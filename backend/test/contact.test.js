import assert from "node:assert/strict";
import { once } from "node:events";
import express from "express";
import test from "node:test";

import { createContactRouter } from "../routes/contact.js";
import { createContactMailer } from "../services/contactMailer.js";

const validRequest = {
  name: "Taylor Example",
  email: "taylor@example.com",
  phone: "+1 555 0100",
  subject: "Partnership inquiry",
  message: "Hello,\nI would like to learn more.",
};

async function withContactServer(routerOptions, run) {
  const app = express();
  app.use(express.json());
  app.use("/api/contact", createContactRouter(routerOptions));

  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");

  try {
    const address = server.address();
    await run(`http://127.0.0.1:${address.port}/api/contact`);
  } finally {
    server.close();
    await once(server, "close");
  }
}

async function postContact(url, payload) {
  return fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

test("valid contact submissions are sent through the email handler", async () => {
  let received;

  await withContactServer(
    {
      sendEmail: async (data) => {
        received = data;
      },
    },
    async (url) => {
      const response = await postContact(url, {
        ...validRequest,
        name: "  Taylor Example  ",
      });

      assert.equal(response.status, 200);
      assert.deepEqual(await response.json(), {
        message: "Your message was sent successfully.",
      });
    }
  );

  assert.deepEqual(received, validRequest);
});

test("missing required fields and malformed emails are rejected", async () => {
  let sendCount = 0;

  await withContactServer(
    {
      sendEmail: async () => {
        sendCount += 1;
      },
    },
    async (url) => {
      for (const payload of [
        { ...validRequest, name: "" },
        { ...validRequest, email: "not-an-email" },
        { ...validRequest, subject: "" },
        { ...validRequest, message: "" },
      ]) {
        const response = await postContact(url, payload);
        assert.equal(response.status, 400);
      }
    }
  );

  assert.equal(sendCount, 0);
});

test("email delivery errors return a safe message without exposing internals", async () => {
  const originalConsoleError = console.error;
  console.error = () => {};

  try {
    await withContactServer(
      {
        sendEmail: async () => {
          throw Object.assign(new Error("private SMTP detail"), {
            code: "EAUTH",
          });
        },
      },
      async (url) => {
        const response = await postContact(url, validRequest);
        const body = await response.json();

        assert.equal(response.status, 503);
        assert.match(body.message, /try again shortly/i);
        assert.doesNotMatch(JSON.stringify(body), /private SMTP detail|EAUTH/);
      }
    );
  } finally {
    console.error = originalConsoleError;
  }
});

test("contact requests are rate limited", async () => {
  await withContactServer(
    {
      limit: 1,
      windowMs: 60_000,
      sendEmail: async () => {},
    },
    async (url) => {
      assert.equal((await postContact(url, validRequest)).status, 200);
      assert.equal((await postContact(url, validRequest)).status, 429);
    }
  );
});

test("email uses the sales recipient, visitor Reply-To, and escaped message content", async () => {
  let transportOptions;
  let mailOptions;
  const sendContactEmail = createContactMailer({
    env: {
      SMTP_HOST: "smtp.example.com",
      SMTP_PORT: "587",
      SMTP_USER: "mailer@example.com",
      SMTP_PASS: "private-password",
    },
    createTransport: (options) => {
      transportOptions = options;
      return {
        sendMail: async (options) => {
          mailOptions = options;
        },
      };
    },
  });

  await sendContactEmail({
    ...validRequest,
    message: "<script>alert('x')</script>",
  });

  assert.deepEqual(transportOptions, {
    host: "smtp.example.com",
    port: 587,
    secure: false,
    auth: {
      user: "mailer@example.com",
      pass: "private-password",
    },
  });
  assert.equal(mailOptions.to, "sales@westventures.ca");
  assert.deepEqual(mailOptions.replyTo, {
    name: validRequest.name,
    address: validRequest.email,
  });
  assert.equal(
    mailOptions.subject,
    "New Contact Us Inquiry – West Ventures"
  );
  assert.match(mailOptions.text, /Phone: \+1 555 0100/);
  assert.match(
    mailOptions.html,
    /&lt;script&gt;alert\(&#39;x&#39;\)&lt;\/script&gt;/
  );
  assert.doesNotMatch(mailOptions.html, /<script>/);
});

test("missing SMTP settings fail rather than reporting a successful send", async () => {
  const sendContactEmail = createContactMailer({
    env: {},
    createTransport: () => {
      throw new Error("Transport should not be created.");
    },
  });

  await assert.rejects(sendContactEmail(validRequest), {
    code: "EMAIL_NOT_CONFIGURED",
  });
});
