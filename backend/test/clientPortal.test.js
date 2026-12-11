import assert from "node:assert/strict";
import test from "node:test";
import { createInvoicePdf } from "../services/invoicePdf.js";
import { nextMonth } from "../services/clientAccess.js";
import { invoiceFields } from "../services/invoices.js";
import { hashPassword, verifyPassword } from "../services/passwords.js";

test("password hashes are salted and verify only the matching password", async () => {
  const firstHash = await hashPassword("client-password-123");
  const secondHash = await hashPassword("client-password-123");

  assert.notEqual(firstHash, secondHash);
  assert.equal(await verifyPassword("client-password-123", firstHash), true);
  assert.equal(await verifyPassword("incorrect-password", firstHash), false);
  assert.equal(await verifyPassword("client-password-123", "plaintext"), false);
});

test("invoice totals use integer cents and a PDF can be produced", async () => {
  const invoice = invoiceFields({
    invoiceNumber: "INV-001", date: "2026-12-01", dueDate: "2026-12-15",
    items: [{ description: "Staffing services", quantity: 3, unitPrice: "4.25" }],
    tax: "1.05", published: true,
  });
  assert.equal(invoice.totalCents, 1380);
  const pdf = await createInvoicePdf(invoice, { clientNumber: 8, companyName: "Example Immigration" });
  assert.match(pdf.toString("ascii"), /^%PDF-/);
  assert.match(pdf.toString("ascii"), /FontFile2/);
});

test("one calendar month clamps to the last day of a shorter month", () => {
  assert.equal(nextMonth(new Date("2027-01-31T12:00:00Z")).toISOString(), "2027-02-28T12:00:00.000Z");
});
