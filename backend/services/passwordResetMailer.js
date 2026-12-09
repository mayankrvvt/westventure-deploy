import {sendHttpMail} from "./httpMail.js";
import nodemailer from "nodemailer";

export function createPasswordResetMailer({
  createTransport = nodemailer.createTransport,
  env = process.env,
} = {}) {
  return async function sendPasswordResetEmail({ email, resetUrl }) {
    if (env.RESEND_API_KEY) return sendHttpMail(env,{
      to:email,subject:"Reset your West Ventures portal password",
      text:"Use this link within 30 minutes to reset your password: "+resetUrl
    });
    const { SMTP_HOST, SMTP_USER, SMTP_PASS } = env;
    const port = Number(env.SMTP_PORT || 587);
    if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS || !Number.isInteger(port)) {
      const error = new Error("Password reset email is not configured.");
      error.code = "EMAIL_NOT_CONFIGURED";
      throw error;
    }

    const transporter = createTransport({
      host: SMTP_HOST,
      port,
      secure: env.SMTP_SECURE === "true" || port === 465,
      auth: { user: SMTP_USER, pass: SMTP_PASS },
    });
    await transporter.sendMail({
      from: env.SMTP_FROM_EMAIL || SMTP_USER,
      to: email,
      subject: "Reset your West Ventures portal password",
      text: `Use this link within 30 minutes to reset your password: ${resetUrl}`,
    });
  };
}

export const sendPasswordResetEmail = createPasswordResetMailer();
