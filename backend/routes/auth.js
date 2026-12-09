import { createHash, randomBytes } from "node:crypto";
import {adminAccounts} from "../services/adminAccounts.js";
import AdminCredential from "../models/AdminCredential.js";
import { agreementId, contractTerms } from "../services/agreement.js";
import express from "express";
import rateLimit from "express-rate-limit";
import jwt from "jsonwebtoken";
import Client, { clientServices } from "../models/Client.js";
import Contract from "../models/Contract.js";
import Counter from "../models/Counter.js";
import User from "../models/User.js";
import { requireClient } from "../middleware/roleAuth.js";
import { sendPasswordResetEmail } from "../services/passwordResetMailer.js";
import { hashPassword, verifyPassword } from "../services/passwords.js";

const router = express.Router();
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { message: "Too many attempts. Please try again later." },
});
const resetLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { message: "Too many reset attempts. Please try again later." },
});

function issueToken(userId, version) {
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is not configured.");
  }
  return jwt.sign({ sub: String(userId), role: "client", version }, process.env.JWT_SECRET, {
    expiresIn: "8h",
  });
}

function resetTokenHash(token) {
  return createHash("sha256").update(token).digest("hex");
}

async function allocateClientNumber() {
  try {
    const counter = await Counter.findOneAndUpdate(
      { _id: "client-number" },
      { $inc: { sequence: 1 } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    return counter.sequence;
  } catch (error) {
    if (error.code !== 11000) throw error;
    const counter = await Counter.findOneAndUpdate(
      { _id: "client-number" },
      { $inc: { sequence: 1 } },
      { new: true }
    );
    return counter.sequence;
  }
}

router.post("/client/signup", authLimiter, async (req, res) => {
  try {
    if (!process.env.JWT_SECRET) {
      return res.status(500).json({ message: "Client authentication is not configured." });
    }

    const {
      companyName,
      contactPerson,
      email,
      phone,
      password,
      services = [],
    } = req.body || {};
    const normalizedEmail = String(email || "").trim().toLowerCase();
    const company = typeof companyName === "string" ? companyName.trim() : "";
    const contact = typeof contactPerson === "string" ? contactPerson.trim() : "";
    const telephone = typeof phone === "string" ? phone.trim() : "";
    const validServices =
      Array.isArray(services) && services.every((service) => clientServices.includes(service));

    if (
      !company ||
      company.length > 160 ||
      !contact ||
      contact.length > 120 ||
      !emailPattern.test(normalizedEmail) ||
      normalizedEmail.length > 254 ||
      !/^[+()0-9. x-]+$/i.test(telephone) || telephone.replace(/\D/g,"").length < 7 ||
      telephone.length > 40 ||
      typeof password !== "string" ||
      password.length < 10 ||
      password.length > 128 ||
      !validServices
    ) {
      return res.status(400).json({
        message: "Enter valid company, contact, email, phone, password, and services.",
      });
    }

    const user = await User.create({
      email: normalizedEmail,
      passwordHash: await hashPassword(password),
    });

    try {
      const client = await Client.create({
        userId: user._id,
        companyName: company,
        contactPerson: contact,
        phone: telephone,
        clientNumber: await allocateClientNumber(),
        services: [...new Set(services)],
      });

      return res.status(201).json({
        token: issueToken(user._id, user.sessionVersion),
        client: {
          companyName: client.companyName,
          clientNumber: client.clientNumber,
          services: client.services,
          signed: false,
        },
      });
    } catch (error) {
      await User.deleteOne({ _id: user._id });
      throw error;
    }
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: "An account with this email already exists." });
    }
    console.error("Client signup error:", error);
    return res.status(500).json({ message: "Unable to create the client account." });
  }
});

router.post("/client/login", authLimiter, async (req, res) => {
  try {
    const email = String(req.body?.email || "").trim().toLowerCase();
    const password = req.body?.password;
    if (!emailPattern.test(email) || typeof password !== "string") {
      return res.status(400).json({ message: "Enter a valid email and password." });
    }

    const user = await User.findOne({ email }).select("+passwordHash");
    if (
      typeof password !== "string" ||
      password.length > 128 ||
      !user ||
      user.role !== "client" ||
      !(await verifyPassword(password, user.passwordHash))
    ) {
      return res.status(401).json({ message: "Invalid email or password." });
    }

    const client = await Client.findOne({ userId: user._id });
    if (!client) {
      return res.status(403).json({ message: "This account does not have client access." });
    }
    const signed = Boolean(await Contract.exists({ clientId: client._id }));
    return res.json({
      token: issueToken(user._id, user.sessionVersion),
      client: {
        companyName: client.companyName,
        clientNumber: client.clientNumber,
        services: client.services,
        signed,
      },
    });
  } catch (error) {
    console.error("Client login error:", error);
    return res.status(500).json({ message: "Unable to process client sign-in." });
  }
});

for (const role of ["client", "admin"]) {
  const internal = role === "admin";
  const Model = internal ? AdminCredential : User;
  const notice = "If an account exists for this email, password reset instructions have been sent.";
  router.post(`/${role}/forgot-password`, resetLimiter, async (req, res) => {
    const email = String(req.body?.email || "").trim().toLowerCase();
    if (!emailPattern.test(email)) return res.status(400).json({message:"Enter a valid email."});
    res.json({message:notice});
    try {
      if (internal && !adminAccounts().has(email)) return;
      const token = randomBytes(32).toString("hex");
      const account = await Model.findOneAndUpdate(internal ? {_id:email} : {email},
        {$set:{passwordResetHash:resetTokenHash(token), passwordResetExpires:new Date(Date.now()+1800000)}},
        {upsert:internal, new:true});
      if (!account) return;
      const origin = new URL((process.env.CLIENT_URL || "http://localhost:5173").split(",")[0].trim());
      if (process.env.NODE_ENV === "production" && origin.protocol !== "https:" && !["localhost","127.0.0.1"].includes(origin.hostname)) throw new Error("HTTPS required");
      await sendPasswordResetEmail({email, resetUrl:`${origin.origin}/${role}/reset-password#token=${token}`});
    } catch { console.error("Password reset delivery failed. Check email delivery and CLIENT_URL."); }
  });
  router.post(`/${role}/reset-password`, resetLimiter, async (req,res) => {
    const {token,password} = req.body || {};
    if (typeof token !== "string" || !/^[a-f0-9]{64}$/.test(token) || typeof password !== "string" || password.length<10 || password.length>128)
      return res.status(400).json({message:"Enter a valid reset link and a password of 10 to 128 characters."});
    try {
      const account = await Model.findOneAndUpdate({
        ...(internal ? {_id:{$in:[...adminAccounts().keys()]}} : {}),
        passwordResetHash:resetTokenHash(token), passwordResetExpires:{$gt:new Date()}
      }, {$set:{passwordHash:await hashPassword(password)}, $inc:{sessionVersion:1},
          $unset:{passwordResetHash:1,passwordResetExpires:1}});
      if (!account) return res.status(400).json({message:"This link has expired or was already used."});
      return res.json({message:"Password updated. Please sign in again."});
    } catch {return res.status(500).json({message:"Unable to update the password."});}
  });
}

router.get("/client/profile", requireClient, async (req, res) => {
  try {
    const contract = await Contract.findOne({ clientId: req.client._id }).select("signedAt services status");
    return res.json({
      companyName: req.client.companyName,
      clientNumber: req.client.clientNumber,
      services: req.client.services,
      agreement: contract ? null : {id:agreementId(req.client), terms:contractTerms},
      onboardingStatus: req.client.onboardingStatus,
      signed: Boolean(contract),
      contract: contract
        ? { signedAt: contract.signedAt, services: contract.services, status: contract.status }
        : null,
    });
  } catch (error) {
    console.error("Client profile error:", error);
    return res.status(500).json({ message: "Unable to load the client profile." });
  }
});

export default router;
