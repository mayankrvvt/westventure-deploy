import express from "express";
import mongoose from "mongoose";
import ClientRecord, { hrStatuses, hrTypes } from "../models/ClientRecord.js";
import Invoice from "../models/Invoice.js";
import { requireClient } from "../middleware/roleAuth.js";
import { clientProfile } from "../services/clientAccess.js";
import { createInvoicePdf } from "../services/invoicePdf.js";
import { dashboardRecords } from "../services/publicRecord.js";

const router = express.Router();
router.get("/dashboard", requireClient, async (req, res, next) => {
  try {
    const [records, invoices] = await Promise.all([
      ClientRecord.find({ clientId: req.client._id, category: { $ne: "invoices" } }).sort({ createdAt: -1 }).lean(),
      Invoice.find({ clientId: req.client._id, published: true }).select("-clientId").sort({ date: -1 }).lean(),
    ]);
    const general = await dashboardRecords(records.filter(record => record.category !== "hr-services"), req.client);
    const hr = records.filter(record => record.category === "hr-services" && /^EMP-\d+$/.test(record.title))
      .map(({ _id, category, title, status, programType, positions }) => ({
        _id, category, title, positions,
        status: hrStatuses.includes(status) ? status : "Open",
        programType: hrTypes.includes(programType) ? programType : "Staffing request",
      }));
    res.json({ ...clientProfile(req.client), records: [...general, ...hr], invoices });
  } catch (error) {
    next(error);
  }
});

router.get("/invoices/:id/pdf", requireClient, async (req, res, next) => {
  try {
    const invoice = mongoose.isValidObjectId(req.params.id) && await Invoice.findOne({
      _id: req.params.id, clientId: req.client._id, published: true,
    }).lean();
    if (!invoice) return res.status(404).json({ message: "Invoice not found." });
    const pdf = await createInvoicePdf(invoice, req.client);
    return res.type("application/pdf").attachment(`invoice-${invoice.invoiceNumber}.pdf`).send(pdf);
  } catch (error) {
    return next(error);
  }
});

export default router;
