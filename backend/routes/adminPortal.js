import express from "express";
import Client from "../models/Client.js";
import ClientRecord from "../models/ClientRecord.js";
import Contract from "../models/Contract.js";
import { requireAdminRole } from "../middleware/roleAuth.js";
import { createContractPdf } from "../services/contractPdf.js";

const router = express.Router();
const categories = ["leads", "calendar", "reports", "invoices", "hr-services"];
const allowedUpdates = ["title", "details", "status", "positions", "eventDate", "amount", "programType"];

function validRecordFields(body) {
  for (const key of ["title","status","programType","details"]) {
    if (key in body && typeof body[key] !== "string") return false;
  }
  if ("status" in body && !body.status.trim()) return false;
  if (body.eventDate && (typeof body.eventDate !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(body.eventDate) ||
      !Number.isFinite(Date.parse(body.eventDate)) ||
      new Date(body.eventDate).toISOString().slice(0,10)!==body.eventDate)) return false;
  if (body.positions != null && (!Number.isInteger(Number(body.positions)) || Number(body.positions)<0 || Number(body.positions)>500)) return false;
  if (body.programType==="Staffing request" && !(Number(body.positions)>0)) return false;
  if (body.amount != null && body.amount!=="" && (!Number.isFinite(Number(body.amount)) || Number(body.amount)<0)) return false;
  return true;
}

router.use(requireAdminRole);
router.use((req,res,next)=>{
  if (["POST","PATCH"].includes(req.method) && (!req.body || !validRecordFields(req.body)))
    return res.status(400).json({message:"Check the record fields, date, amount and position count."});
  next();
});

router.get("/contracts", async (req, res) => {
  try {
    const contracts = await Contract.find().sort({ signedAt: -1 }).lean();
    const clients = await Client.find({ _id: { $in: contracts.map((item) => item.clientId) } })
      .select("companyName clientNumber services")
      .lean();
    const clientById = new Map(clients.map((client) => [String(client._id), client]));
    return res.json(
      contracts.map((contract) => {
        const client = clientById.get(String(contract.clientId));
        return {
          id: String(contract._id),
          clientId: String(contract.clientId),
          clientNumber: client?.clientNumber,
          companyName: contract.companyName || client?.companyName,
          services: contract.services,
          signedAt: contract.signedAt,
          status: contract.status,
        };
      })
    );
  } catch (error) {
    console.error("Admin signed contracts error:", error);
    return res.status(500).json({ message: "Unable to load signed contracts." });
  }
});

router.get("/contracts/:id/pdf", async (req, res) => {
  try {
    const contract = await Contract.findById(req.params.id).lean();
    if (!contract) {
      return res.status(404).json({ message: "Signed contract not found." });
    }
    const client = await Client.findById(contract.clientId).select("companyName clientNumber");
    if (!client) {
      return res.status(404).json({ message: "Client not found." });
    }
    const pdf = await createContractPdf({
      clientNumber: client.clientNumber,
      companyName: contract.companyName || client.companyName,
      contract,
    });
    res.set({
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="client-${client.clientNumber}-contract.pdf"`,
      "Content-Length": pdf.length,
    });
    return res.send(pdf);
  } catch (error) {
    console.error("Admin contract PDF error:", error);
    return res.status(500).json({ message: "Unable to create the signed contract PDF." });
  }
});

router.get("/clients", async (req, res) => {
  try {
    const clients = await Client.find()
      .select("companyName clientNumber services onboardingStatus")
      .sort({ clientNumber: 1 })
      .lean();
    return res.json(
      clients.map((client) => ({
        id: String(client._id),
        companyName: client.companyName,
        clientNumber: client.clientNumber,
        services: client.services,
        onboardingStatus: client.onboardingStatus,
      }))
    );
  } catch (error) {
    console.error("Admin client list error:", error);
    return res.status(500).json({ message: "Unable to load client workspaces." });
  }
});

router.get("/clients/:id", async (req, res) => {
  try {
    const client = await Client.findById(req.params.id).lean();
    if (!client) {
      return res.status(404).json({ message: "Client not found." });
    }
    const [contract, records] = await Promise.all([
      Contract.findOne({ clientId: client._id }).lean(),
      ClientRecord.find({ clientId: client._id }).sort({ createdAt: -1 }).lean(),
    ]);
    return res.json({
      client: {
        id: String(client._id),
        companyName: client.companyName,
        clientNumber: client.clientNumber,
        services: client.services,
        onboardingStatus: client.onboardingStatus,
      },
      contract: contract
        ? { id: String(contract._id), signedAt: contract.signedAt, status: contract.status }
        : null,
      records,
    });
  } catch (error) {
    console.error("Admin client details error:", error);
    return res.status(400).json({ message: "Unable to load this client." });
  }
});

router.post("/clients/:id/records", async (req, res) => {
  const { category } = req.body || {};
  const title = String(req.body?.title || "").trim();
  if (!categories.includes(category) || !title || title.length > 180) {
    return res.status(400).json({ message: "Choose a valid section and provide a title." });
  }
  try {
    const client = await Client.findById(req.params.id);
    if (!client) {
      return res.status(404).json({ message: "Client not found." });
    }
    const record = await ClientRecord.create({
      clientId: client._id,
      category,
      title,
      details: String(req.body.details || "").trim(),
      status: String(req.body.status || "Open").trim(),
      positions: Number(req.body.positions || 0),
      eventDate: req.body.eventDate || null,
      amount: req.body.amount === "" || req.body.amount == null ? null : Number(req.body.amount),
      programType: String(req.body.programType || "").trim(),
    });
    return res.status(201).json({ record });
  } catch (error) {
    console.error("Admin create client record error:", error);
    return res.status(400).json({ message: "Unable to create the client record." });
  }
});

router.patch("/records/:id", async (req, res) => {
  const updates = {};
  for (const key of allowedUpdates) {
    if (req.body?.[key] !== undefined) updates[key] = req.body[key];
  }
  if (Object.keys(updates).length === 0) {
    return res.status(400).json({ message: "Provide at least one valid field to update." });
  }
  try {
    const record = await ClientRecord.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    });
    if (!record) {
      return res.status(404).json({ message: "Client record not found." });
    }
    return res.json({ record });
  } catch (error) {
    console.error("Admin update client record error:", error);
    return res.status(400).json({ message: "Unable to update the client record." });
  }
});

router.delete("/records/:id", async (req, res) => {
  try {
    const record = await ClientRecord.findByIdAndDelete(req.params.id);
    if (!record) {
      return res.status(404).json({ message: "Client record not found." });
    }
    return res.json({ message: "Client record deleted." });
  } catch (error) {
    console.error("Admin delete client record error:", error);
    return res.status(400).json({ message: "Unable to delete the client record." });
  }
});

export default router;
