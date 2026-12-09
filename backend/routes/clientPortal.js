import express from "express";
import ClientRecord from "../models/ClientRecord.js";
import Contract from "../models/Contract.js";
import { requireClient } from "../middleware/roleAuth.js";

const router = express.Router();
import { agreementId, contractTerms } from "../services/agreement.js";
import { dashboardRecords } from "../services/publicRecord.js";

router.get("/dashboard", requireClient, async (req, res) => {
  try {
    if (!(await Contract.exists({ clientId: req.client._id }))) {
      return res.status(403).json({ message: "Sign your service agreement to access the dashboard." });
    }
    const records = await ClientRecord.find({ clientId: req.client._id }).sort({ createdAt: -1 }).lean();
    return res.json({
      clientNumber: req.client.clientNumber,
      services: req.client.services,
      records: await dashboardRecords(records, req.client),
    });
  } catch (error) {
    console.error("Client dashboard error:", error);
    return res.status(500).json({ message: "Unable to load the client dashboard." });
  }
});

router.post("/contract", requireClient, async (req, res) => {
  const signerName = typeof req.body?.signerName === "string" ? req.body.signerName.trim() : "";
  const signature = typeof req.body?.signature === "string" ? req.body.signature.trim() : "";
  if (req.body?.accepted !== true || !signerName || signerName.length > 120 || !signature || signature.length > 120) {
    return res.status(400).json({ message: "Accept the agreement and provide your name and signature." });
  }

  try {
    if (req.body.agreementId !== agreementId(req.client))
      return res.status(409).json({message:"The agreement has changed. Reload and review it before signing."});
    const contract = await Contract.create({
      companyName: req.client.companyName, clientNumber: req.client.clientNumber,
      clientId: req.client._id,
      signedAt: new Date(),
      signerName,
      signature,
      ipAddress: String(req.ip || "").slice(0, 64),
      services: req.client.services,
      terms: contractTerms,
    });
    req.client.onboardingStatus = "active";
    await req.client.save().catch(() => console.error("Reconcile onboarding status with the migration."));
    return res.status(201).json({
      message: "Contract signed successfully.",
      signedAt: contract.signedAt,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: "A contract has already been signed for this account." });
    }
    console.error("Client contract signing error:", error);
    return res.status(500).json({ message: "Unable to save the signed contract." });
  }
});

router.post("/onboarding/complete", requireClient, async (req, res) => {
  try {
    const signed = await Contract.exists({ clientId: req.client._id });
    if (!signed) {
      return res.status(409).json({ message: "Sign the service agreement before continuing." });
    }
    req.client.onboardingStatus = "active";
    await req.client.save();
    return res.json({ message: "Onboarding complete." });
  } catch (error) {
    console.error("Client onboarding completion error:", error);
    return res.status(500).json({ message: "Unable to complete onboarding." });
  }
});

router.post("/staffing-requests", requireClient, async (req, res) => {
  const role = typeof req.body?.role === "string" ? req.body.role.trim() : "";
  const positions = Number(req.body?.positions);
  const details = typeof req.body?.details === "string" ? req.body.details.trim() : "";
  if (details.length > 4000 || !role || role.length > 180 || !Number.isInteger(positions) || positions < 1 || positions > 500) {
    return res.status(400).json({ message: "Enter a role and a valid number of positions." });
  }
  try {
    if (!(await Contract.exists({ clientId: req.client._id }))) {
      return res.status(403).json({ message: "Sign your service agreement before requesting staff." });
    }
    if (!req.client.services.includes("Staffing")) {
      return res.status(403).json({ message: "Staffing is not included in your contracted services." });
    }
    const record = await ClientRecord.create({
      clientId: req.client._id,
      category: "hr-services",
      title: role,
      details,
      positions,
      status: "Requested",
      programType: "Staffing request",
    });
    return res.status(201).json({ record: (await dashboardRecords([record],req.client))[0] });
  } catch (error) {
    console.error("Staffing request error:", error);
    return res.status(500).json({ message: "Unable to submit the staffing request." });
  }
});

export default router;
