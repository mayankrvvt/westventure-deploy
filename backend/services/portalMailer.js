import nodemailer from "nodemailer";
import { sendHttpMail } from "./httpMail.js";

export async function sendPortalEmail(message) {
  const env = process.env;
  if (env.RESEND_API_KEY) return sendHttpMail(env, message);
  const { SMTP_HOST, SMTP_USER, SMTP_PASS } = env;
  const port = Number(env.SMTP_PORT || 587);
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS || !Number.isInteger(port)) {
    throw new Error("Portal email is not configured.");
  }
  const transport = nodemailer.createTransport({
    host: SMTP_HOST, port, secure: env.SMTP_SECURE === "true" || port === 465,
    auth: { user: SMTP_USER, pass: SMTP_PASS },
    connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 20000,
  });
  return transport.sendMail({ from: env.SMTP_FROM_EMAIL || SMTP_USER, ...message });
}

export function invitationUrl(token) {
  const origin = new URL((process.env.CLIENT_URL || "http://localhost:5173").split(",")[0].trim());
  if (process.env.NODE_ENV === "production" && origin.protocol !== "https:" &&
      !["localhost", "127.0.0.1"].includes(origin.hostname)) throw new Error("HTTPS required");
  return `${origin.origin}/client/accept-invitation#token=${token}`;
}
