import { dateOnly } from "./clientAccess.js";
import { invoiceStatuses } from "../models/Invoice.js";

function money(value) {
  if (!["number", "string"].includes(typeof value) || !/^\d{1,7}(\.\d{1,2})?$/.test(String(value))) return null;
  return Math.round(Number(value) * 100);
}

export function invoiceFields(body = {}) {
  const { invoiceNumber, items, notes = "", status = "Unpaid", published = false } = body || {};
  const date = dateOnly(body?.date);
  const dueDate = dateOnly(body?.dueDate);
  const taxCents = money(body?.tax);
  if (typeof invoiceNumber !== "string" || !/^[a-z0-9][a-z0-9_-]{0,39}$/i.test(invoiceNumber) ||
      !date || !dueDate || dueDate < date || taxCents === null || !Array.isArray(items) ||
      items.length < 1 || items.length > 100 || typeof notes !== "string" || notes.length > 4000 ||
      !invoiceStatuses.includes(status) || typeof published !== "boolean") return null;

  const lines = [];
  for (const item of items) {
    const description = typeof item?.description === "string" ? item.description.trim() : "";
    const quantity = Number(item?.quantity);
    const unitCents = money(item?.unitPrice);
    if (!description || description.length > 200 || !Number.isInteger(quantity) ||
        quantity < 1 || quantity > 10000 || unitCents === null) return null;
    lines.push({ description, quantity, unitCents });
  }

  const subtotalCents = lines.reduce((sum, line) => sum + line.quantity * line.unitCents, 0);
  return {
    invoiceNumber, date, dueDate, items: lines, subtotalCents, taxCents,
    totalCents: subtotalCents + taxCents, notes: notes.trim(), status, published,
  };
}
