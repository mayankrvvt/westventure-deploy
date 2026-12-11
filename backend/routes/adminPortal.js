import { randomBytes } from "node:crypto";
import express from "express";
import mongoose from "mongoose";
import Client, { clientServices } from "../models/Client.js";
import ClientRecord, { hrStatuses, hrTypes } from "../models/ClientRecord.js";
import User from "../models/User.js";
import Invoice from "../models/Invoice.js";
import PortalService from "../models/PortalService.js";
import { requireAdminRole } from "../middleware/roleAuth.js";
import { accessStatus, allocateNumber, clientProfile, dateOnly, day, nextMonth, tokenHash } from "../services/clientAccess.js";
import { invitationUrl, sendPortalEmail } from "../services/portalMailer.js";
import { invoiceFields } from "../services/invoices.js";

const router = express.Router();
router.use(requireAdminRole);
router.param("id", (req, res, next, id) => {
  if (!/^[a-f0-9]{24}$/i.test(id)) return res.status(404).json({ message: "Record not found." });
  next();
});

const invalid = (res, message) => res.status(400).json({ message });
const missing = (res, message = "Client not found.") => res.status(404).json({ message });
const listServices = async () => [...new Set([...clientServices, ...await PortalService.distinct("name")])].sort();

function adminClient(client) {
  return {
    ...clientProfile(client),
    id: String(client._id),
    email: client.userId?.email,
    phone: client.phone,
    invitationExpires: client.invitationExpires,
    accessHistory: client.accessHistory,
  };
}

async function deliverInvitation(res, client, email, url, status = 200) {
  try {
    await sendPortalEmail({
      to: email,
      subject: "Your invitation to the West Ventures client portal",
      text: `Set your password within 7 days to activate your West Ventures account: ${url}`,
    });
    return res.status(status).json({ clientId: client._id, message: "Invitation sent." });
  } catch {
    return res.status(status).json({
      clientId: client._id,
      message: "The invitation was saved, but email delivery could not be confirmed. Create an invitation link to share manually, or check your mail settings and resend.",
    });
  }
}

router.get("/clients", async (req, res, next) => {
  try {
    const clients = await Client.find().select("-accessHistory -reminderSent -reminderClaim")
      .populate("userId", "email").sort({ clientNumber: 1 });
    res.json(clients.map(adminClient));
  } catch (error) { next(error); }
});

router.post("/clients", async (req, res, next) => {
  const delivery = req.body?.delivery ?? "email";
  if (!["email", "manual"].includes(delivery)) return invalid(res, "Choose email or manual delivery.");
  const companyName = typeof req.body?.companyName === "string" ? req.body.companyName.trim() : "";
  const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
  const phone = typeof req.body?.phone === "string" ? req.body.phone.trim() : "";
  if (!companyName || companyName.length > 160 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 ||
      !/^[+()0-9. x-]{7,40}$/i.test(phone) || phone.replace(/\D/g, "").length < 7) {
    return invalid(res, "Enter a valid company name, email and phone number.");
  }
  try {
    const token = randomBytes(32).toString("hex");
    const url = invitationUrl(token);
    const clientNumber = await allocateNumber("client-number");
    const now = new Date();
    const client = await mongoose.connection.transaction(async session => {
      const [user] = await User.create([{ email }], { session });
      const [account] = await Client.create([{
        userId: user._id, companyName, phone, clientNumber, accessStatus: "Invited",
        invitationHash: tokenHash(token), invitationExpires: new Date(+now + 7 * day),
        accessHistory: [{ action: "Invited", at: now, by: req.admin.email }],
      }], { session });
      return account;
    });
    if (delivery === "manual") {
      return res.status(201).json({ clientId: client._id, url, message: "Invitation link created." });
    }
    return await deliverInvitation(res, client, email, url, 201);
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ message: "An account with this email already exists." });
    return next(error);
  }
});

router.post("/clients/:id/invitation", async (req, res, next) => {
  const action = req.body?.action;
  if (!["resend", "revoke", "link"].includes(action)) return invalid(res, "Choose resend, revoke, or create link.");
  try {
    const now = new Date();
    const token = action === "revoke" ? null : randomBytes(32).toString("hex");
    const url = token && invitationUrl(token);
    const client = await Client.findOneAndUpdate(
      { _id: req.params.id, accessStatus: "Invited" },
      {
        ...(token
          ? { $set: { invitationHash: tokenHash(token), invitationExpires: new Date(+now + 7 * day) } }
          : { $unset: { invitationHash: 1, invitationExpires: 1 } }),
        $push: { accessHistory: { action: { resend: "Invitation resent", revoke: "Invitation revoked", link: "Invitation link created" }[action], at: now, by: req.admin.email } },
      },
      { new: true }
    ).populate("userId", "email");
    if (!client) return missing(res, "Invited client not found.");
    if (!token) return res.json({ message: "Invitation revoked." });
    if (action === "link") return res.json({ clientId: client._id, url, message: "New invitation link created." });
    return await deliverInvitation(res, client, client.userId.email, url);
  } catch (error) { return next(error); }
});

router.patch("/clients/:id/access", async (req, res, next) => {
  const { action, date, note = "" } = req.body || {};
  if (!["extend", "reactivate", "suspend"].includes(action) || typeof note !== "string" || note.length > 500) {
    return invalid(res, "Choose a valid access action and enter up to 500 characters for the note.");
  }
  try {
    const client = await Client.findById(req.params.id);
    if (!client) return missing(res);
    const now = new Date();
    const status = accessStatus(client, now);
    if ((action === "extend" && status !== "Active") ||
        (action === "reactivate" && !["Expired", "Suspended"].includes(status)) ||
        (action === "suspend" && !["Active", "Expired"].includes(status))) {
      return invalid(res, "This action is unavailable for the client's current access status.");
    }
    const base = status === "Active" ? client.accessValidUntil : now;
    const customDay = date ? dateOnly(date) : null;
    const validUntil = action === "suspend" ? client.accessValidUntil
      : date ? customDay && new Date(+customDay + day - 1) : nextMonth(base);
    if (action !== "suspend" && !(validUntil > base)) {
      return invalid(res, "Choose an access date after the current access period.");
    }
    // A concurrent status/date change must be reviewed before applying another action.
    const compare = {
      _id: client._id, accessStatus: client.accessStatus,
      accessValidUntil: client.accessValidUntil ?? null, accessVersion: client.accessVersion,
    };
    const history = { action: {extend:"Extended", reactivate:"Reactivated", suspend:"Suspended"}[action],
      at: now, by: req.admin.email, validUntil, note: note.trim() };
    const updated = await Client.updateOne(compare, {
      $set: { accessStatus: action === "suspend" ? "Suspended" : "Active", accessValidUntil: validUntil, reminderSent: [] },
      $unset: { reminderClaim: 1 },
      ...(action !== "extend" ? { $inc: { accessVersion: 1 } } : {}),
      $push: { accessHistory: { $each: [
        ...(status === "Expired" && client.accessStatus === "Active"
          ? [{ action: "Expired", at: client.accessValidUntil, validUntil: client.accessValidUntil }] : []),
        history,
      ] } },
    });
    if (!updated.matchedCount) return res.status(409).json({ message: "Access changed. Refresh the client and try again." });
    return res.json({ message: `Access ${history.action.toLowerCase()}.` });
  } catch (error) { return next(error); }
});

router.get("/services", async (req, res, next) => {
  try { res.json(await listServices()); } catch (error) { next(error); }
});

router.post("/services", async (req, res, next) => {
  const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";
  if (!name || name.length > 100) return invalid(res, "Enter a service name up to 100 characters.");
  try {
    if (!clientServices.includes(name)) await PortalService.updateOne({ name }, { $setOnInsert: { name } }, { upsert: true });
    return res.status(201).json(await listServices());
  } catch (error) { return next(error); }
});

router.patch("/clients/:id/services", async (req, res, next) => {
  try {
    const { services } = req.body || {};
    const catalog = await listServices();
    if (!Array.isArray(services) || services.some(service => !catalog.includes(service))) {
      return invalid(res, "Choose services from the catalog.");
    }
    const update = await Client.updateOne({ _id: req.params.id }, { $set: { services: [...new Set(services)] } });
    if (!update.matchedCount) return missing(res);
    return res.json({ message: "Services saved." });
  } catch (error) { return next(error); }
});

router.get("/clients/:id", async (req, res, next) => {
  try {
    const client = await Client.findById(req.params.id).populate("userId", "email");
    if (!client) return missing(res);
    const [records, invoices] = await Promise.all([
      ClientRecord.find({ clientId: client._id }).sort({ createdAt: -1 }).lean(),
      Invoice.find({ clientId: client._id }).sort({ date: -1 }).lean(),
    ]);
    const safeRecords = records.map(record => {
      if (record.category !== "hr-services") return record;
      const { _id, category, title, status, programType, positions } = record;
      return { _id, category, title: /^EMP-\d+$/.test(title) ? title : undefined,
        status: hrStatuses.includes(status) ? status : "Open",
        programType: hrTypes.includes(programType) ? programType : "Staffing request", positions };
    });
    return res.json({ client: adminClient(client), records: safeRecords, invoices });
  } catch (error) { return next(error); }
});

router.delete("/clients/:id", async (req, res, next) => {
  const confirmation = req.body?.confirmation;
  if (typeof confirmation !== "string" || !/^CL-\d{4,}$/.test(confirmation)) {
    return invalid(res, "Enter the client number to confirm permanent deletion.");
  }
  try {
    const result = await mongoose.connection.transaction(async session => {
      const client = await Client.findById(req.params.id).session(session);
      if (!client) return "missing";
      const number = `CL-${String(client.clientNumber).padStart(4, "0")}`;
      if (confirmation !== number) return "mismatch";
      const scope = { clientId: client._id };
      // Lock the client before deleting related data so concurrent creates cannot leave orphans.
      await Client.deleteOne({ _id: client._id }, { session });
      await User.deleteOne({ _id: client.userId }, { session });
      await ClientRecord.deleteMany(scope, { session });
      await Invoice.deleteMany(scope, { session });
      await mongoose.connection.db.collection("contracts").deleteMany(scope, { session });
      return "deleted";
    });
    if (result === "missing") return missing(res);
    if (result === "mismatch") return invalid(res, "The confirmation must match this client's number.");
    return res.json({ message: "Client and portal records permanently deleted." });
  } catch (error) { return next(error); }
});

async function createForClient(Model, clientId, values) {
  return mongoose.connection.transaction(async session => {
    // Write to the same client document as deletion, then insert the child in this transaction.
    const parent = await Client.updateOne({ _id: clientId }, { $inc: { workspaceRevision: 1 } }, {
      session, timestamps: false,
    });
    if (!parent.matchedCount) return null;
    const [record] = await Model.create([{ clientId, ...values }], { session });
    return record;
  });
}

function recordFields(body, category, existing = {}) {
  const { title = existing.title, details = existing.details || "", status = existing.status || "Open",
    eventDate = existing.eventDate?.toISOString().slice(0, 10) || null,
    programType = existing.programType || "", positions = existing.positions || 0 } = body || {};
  if (category === "hr-services") {
    const count = Number(positions);
    if (!hrStatuses.includes(status) || !hrTypes.includes(programType) ||
        !Number.isInteger(count) || count < 0 || count > 500 ||
        (programType === "Staffing request" && count < 1)) return null;
    return { status, programType, positions: count };
  }
  const date = eventDate ? dateOnly(eventDate) : null;
  if (!["leads", "calendar", "reports"].includes(category) ||
      typeof title !== "string" || !title.trim() || title.length > 180 ||
      typeof details !== "string" || details.length > 4000 ||
      typeof status !== "string" || !status.trim() || status.length > 60 ||
      ((eventDate || category === "calendar") && !date)) return null;
  return { title: title.trim(), details: details.trim(), status: status.trim(), eventDate: date };
}

router.post("/clients/:id/records", async (req, res, next) => {
  const category = req.body?.category;
  const values = recordFields(req.body, category);
  if (!values) return invalid(res, "Check the record fields and date.");
  try {
    if (category === "hr-services") {
      values.title = `EMP-${String(await allocateNumber("employee-number")).padStart(3, "0")}`;
      values.hrNumberMigrated = true;
    }
    const record = await createForClient(ClientRecord, req.params.id, { category, ...values });
    if (!record) return missing(res);
    return res.status(201).json({ record });
  } catch (error) { return next(error); }
});

router.patch("/records/:id", async (req, res, next) => {
  try {
    const record = await ClientRecord.findById(req.params.id);
    if (!record) return missing(res, "Record not found.");
    const values = recordFields(req.body, record.category, record);
    if (!values) return invalid(res, "Check the record fields and date.");
    if (record.category === "hr-services") {
      if (!/^EMP-\d+$/.test(record.title)) return invalid(res, "Run the portal migration before editing this record.");
      Object.assign(values, { details: "", eventDate: null, amount: null });
    }
    record.set(values);
    return res.json({ record: await record.save() });
  } catch (error) { return next(error); }
});

router.delete("/records/:id", async (req, res, next) => {
  try {
    if (!await ClientRecord.findByIdAndDelete(req.params.id)) return missing(res, "Record not found.");
    return res.json({ message: "Record deleted." });
  } catch (error) { return next(error); }
});

router.post("/clients/:id/invoices", async (req, res, next) => {
  const fields = invoiceFields(req.body);
  if (!fields) return invalid(res, "Check the invoice number, dates, line items and tax.");
  try {
    const invoice = await createForClient(Invoice, req.params.id, fields);
    if (!invoice) return missing(res);
    return res.status(201).json({ invoice, message: invoice.published ? "Invoice published." : "Invoice saved as a draft." });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ message: "This invoice number already exists." });
    return next(error);
  }
});

router.patch("/invoices/:id", async (req, res, next) => {
  const fields = invoiceFields(req.body);
  if (!fields) return invalid(res, "Check the invoice number, dates, line items and tax.");
  try {
    const invoice = await Invoice.findByIdAndUpdate(req.params.id, { $set: fields }, { new: true, runValidators: true });
    if (!invoice) return missing(res, "Invoice not found.");
    return res.json({ invoice, message: "Invoice updated." });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ message: "This invoice number already exists." });
    return next(error);
  }
});

export default router;
