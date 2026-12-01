import express from "express";
import rateLimit from "express-rate-limit";
import { sendContactEmail } from "../services/contactMailer.js";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SINGLE_LINE_FIELDS = ["name", "email", "phone", "subject"];

function validateContactRequest(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: "Please provide your contact details." };
  }

  const values = {
    name: typeof body.name === "string" ? body.name.trim() : "",
    email: typeof body.email === "string" ? body.email.trim() : "",
    phone: typeof body.phone === "string" ? body.phone.trim() : "",
    subject: typeof body.subject === "string" ? body.subject.trim() : "",
    message: typeof body.message === "string" ? body.message.trim() : "",
  };

  if (!values.name || values.name.length > 120) {
    return { error: "Please enter your name (up to 120 characters)." };
  }

  if (
    values.email.length > 254 ||
    !EMAIL_PATTERN.test(values.email)
  ) {
    return { error: "Please enter a valid email address." };
  }

  if (values.phone.length > 40) {
    return { error: "Phone number must be 40 characters or fewer." };
  }

  if (!values.subject || values.subject.length > 200) {
    return { error: "Please enter a subject (up to 200 characters)." };
  }

  if (!values.message || values.message.length > 5000) {
    return { error: "Please enter a message (up to 5000 characters)." };
  }

  for (const field of SINGLE_LINE_FIELDS) {
    if (/[\r\n]/.test(values[field])) {
      return { error: "Please check the contact details and try again." };
    }
  }

  return { data: values };
}

export function createContactRouter({
  sendEmail = sendContactEmail,
  limit = 5,
  windowMs = 15 * 60 * 1000,
} = {}) {
  const router = express.Router();
  const contactLimiter = rateLimit({
    windowMs,
    limit,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      message: "Too many messages were submitted. Please try again later.",
    },
  });

  router.post("/", contactLimiter, async (req, res) => {
    const result = validateContactRequest(req.body);

    if (result.error) {
      return res.status(400).json({ message: result.error });
    }

    try {
      await sendEmail(result.data);

      return res.status(200).json({
        message: "Your message was sent successfully.",
      });
    } catch (error) {
      console.error("Contact inquiry email delivery failed.", {
        code: error?.code || "EMAIL_DELIVERY_FAILED",
        name: error?.name || "Error",
      });

      return res.status(503).json({
        message:
          "We couldn't send your message right now. Please try again shortly.",
      });
    }
  });

  return router;
}

export default createContactRouter();
