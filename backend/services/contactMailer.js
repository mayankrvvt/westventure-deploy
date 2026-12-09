import {sendHttpMail} from "./httpMail.js";
import nodemailer from "nodemailer";

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, (character) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };

    return entities[character];
  });
}

export function createContactMailer({
  createTransport = nodemailer.createTransport,
  env = process.env,
} = {}) {
  return async function sendContactEmail({ name, email, phone, subject, message }) {
    if (env.RESEND_API_KEY) return sendHttpMail(env,{
      to:env.CONTACT_TO_EMAIL || "sales@westventures.ca",reply_to:email,
      subject:"New Contact Us Inquiry – West Ventures",
      text:[name,email,phone,subject,message].join("\n")
    });
    const { SMTP_HOST, SMTP_USER, SMTP_PASS } = env;
    const port = Number(env.SMTP_PORT || 587);

    if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS || !Number.isInteger(port)) {
      const error = new Error("Contact email delivery is not configured.");
      error.code = "EMAIL_NOT_CONFIGURED";
      throw error;
    }

    const fromAddress = env.SMTP_FROM_EMAIL || SMTP_USER;
    const toAddress = env.CONTACT_TO_EMAIL || "sales@westventures.ca";
    const transporter = createTransport({
      host: SMTP_HOST,
      port,
      secure: env.SMTP_SECURE === "true" || port === 465,
      auth: {
        user: SMTP_USER,
        pass: SMTP_PASS,
      },
    });
    const safeMessage = escapeHtml(message).replace(/\r?\n/g, "<br>");

    await transporter.sendMail({
      from: {
        name: "West Ventures Website",
        address: fromAddress,
      },
      to: toAddress,
      replyTo: {
        name,
        address: email,
      },
      subject: "New Contact Us Inquiry – West Ventures",
      text: [
        "New contact form inquiry",
        "",
        `Name: ${name}`,
        `Email: ${email}`,
        `Phone: ${phone || "Not provided"}`,
        `Subject: ${subject}`,
        "",
        "Message:",
        message,
      ].join("\n"),
      html: `
        <h2>New contact form inquiry</h2>
        <table cellpadding="6" cellspacing="0" role="presentation">
          <tr><th align="left">Name</th><td>${escapeHtml(name)}</td></tr>
          <tr><th align="left">Email</th><td>${escapeHtml(email)}</td></tr>
          <tr><th align="left">Phone</th><td>${escapeHtml(phone || "Not provided")}</td></tr>
          <tr><th align="left">Subject</th><td>${escapeHtml(subject)}</td></tr>
        </table>
        <h3>Message</h3>
        <p>${safeMessage}</p>
      `,
    });
  };
}

export const sendContactEmail = createContactMailer();
