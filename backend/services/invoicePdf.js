import PDFDocument from "pdfkit";
import { fileURLToPath } from "node:url";

const font = fileURLToPath(new URL("../fonts/DejaVuSans.ttf", import.meta.url));
const money = cents => new Intl.NumberFormat("en-CA", { style: "currency", currency: "CAD" }).format(cents / 100);
const date = value => new Date(value).toISOString().slice(0, 10);

export async function createInvoicePdf(invoice, client) {
  const doc = new PDFDocument({ size: "A4", margin: 52, info: { Title: `Invoice ${invoice.invoiceNumber}` } });
  const chunks = [];
  const complete = new Promise((resolve, reject) => {
    doc.on("data", chunk => chunks.push(chunk));
    doc.once("end", () => resolve(Buffer.concat(chunks)));
    doc.once("error", reject);
  });
  // The website uses a text wordmark for its branding.
  doc.font(font).fontSize(19).fillColor("#8a5b00").text("WEST VENTURES");
  doc.fontSize(10).fillColor("#222222").text("West Ventures Marketing Inc.");
  doc.text("BC, Canada | westventures.ca | sales@westventures.ca");
  doc.moveDown(1.5).fontSize(22).text(`Invoice ${invoice.invoiceNumber}`);
  doc.moveDown(0.5).fontSize(11).text(`Bill to ${client.companyName}  |  CL-${String(client.clientNumber).padStart(4, "0")}`);
  doc.text(`Issued ${date(invoice.date)}  |  Due ${date(invoice.dueDate)}  |  ${invoice.status}`);
  doc.moveDown().fontSize(12).text("Line items (CAD)");
  for (const item of invoice.items) {
    if (doc.y > 695) doc.addPage();
    doc.moveDown(0.6).fontSize(11).text(item.description);
    doc.fontSize(10).text(`${item.quantity} × ${money(item.unitCents)} = ${money(item.quantity * item.unitCents)}`, { align: "right" });
  }
  if (doc.y > 675) doc.addPage();
  doc.moveDown().text(`Subtotal  ${money(invoice.subtotalCents)}`, { align: "right" });
  doc.text(`Tax  ${money(invoice.taxCents)}`, { align: "right" });
  doc.fontSize(14).text(`Total CAD  ${money(invoice.totalCents)}`, { align: "right" });
  if (invoice.notes) doc.moveDown().fontSize(11).text("Notes").fontSize(10).text(invoice.notes);
  doc.end();
  return complete;
}
