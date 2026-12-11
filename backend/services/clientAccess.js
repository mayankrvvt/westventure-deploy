import { createHash } from "node:crypto";
import Counter from "../models/Counter.js";

export const day = 86400000;
export const expiredMessage = "Your access has expired. Please contact the administrator.";
export const tokenHash = token => createHash("sha256").update(token).digest("hex");
export const validToken = token => typeof token === "string" && /^[a-f0-9]{64}$/.test(token);

export function nextMonth(date) {
  const result = new Date(date);
  const dayOfMonth = result.getUTCDate();
  result.setUTCDate(1);
  result.setUTCMonth(result.getUTCMonth() + 1);
  const lastDay = new Date(Date.UTC(result.getUTCFullYear(), result.getUTCMonth() + 1, 0)).getUTCDate();
  result.setUTCDate(Math.min(lastDay, dayOfMonth));
  return result;
}

export function dateOnly(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(value);
  return Number.isFinite(+date) && date.toISOString().slice(0, 10) === value ? date : null;
}

export function accessStatus(client, now = new Date()) {
  if (client.accessStatus === "Active" && !(client.accessValidUntil > now)) return "Expired";
  return client.accessStatus || "Expired";
}

export function accessError(client) {
  const status = accessStatus(client);
  if (status === "Active") return null;
  if (status === "Expired") return expiredMessage;
  return status === "Suspended"
    ? "Your access is suspended. Please contact the administrator."
    : "Activate your account using your invitation.";
}

export function clientProfile(client) {
  return {
    companyName: client.companyName,
    clientNumber: client.clientNumber,
    services: client.services,
    accessStatus: accessStatus(client),
    accessValidUntil: client.accessValidUntil,
  };
}

export async function allocateNumber(key) {
  const update = options => Counter.findOneAndUpdate(
    { _id: key }, { $inc: { sequence: 1 } }, { new: true, ...options }
  );
  try {
    return (await update({ upsert: true })).sequence;
  } catch (error) {
    if (error.code !== 11000) throw error;
    return (await update()).sequence;
  }
}
