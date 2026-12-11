import { randomBytes } from "node:crypto";
import mongoose from "mongoose";
import {adminAccounts} from "../services/adminAccounts.js";
import AdminCredential from "../models/AdminCredential.js";
import express from "express";
import rateLimit from "express-rate-limit";
import jwt from "jsonwebtoken";
import Client from "../models/Client.js";
import { accessError, clientProfile, nextMonth, tokenHash, validToken } from "../services/clientAccess.js";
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

function issueToken(userId, version, accessVersion) {
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is not configured.");
  }
  return jwt.sign({ sub: String(userId), role: "client", version, accessVersion }, process.env.JWT_SECRET, {
    expiresIn: "8h",
  });
}

router.post("/client/accept-invitation", authLimiter, async (req, res, next) => {
  const { token, password } = req.body || {};
  if (!validToken(token) || typeof password !== "string" || password.length < 10 || password.length > 128) {
    return res.status(400).json({ message: "Enter a valid invitation and a password of 10 to 128 characters." });
  }

  try {
    const invitationHash = tokenHash(token);
    const passwordHash = await hashPassword(password);
    const accepted = await mongoose.connection.transaction(async session => {
      const now = new Date();
      const validUntil = nextMonth(now);
      const client = await Client.findOneAndUpdate(
        { invitationHash, invitationExpires: { $gt: now }, accessStatus: "Invited" },
        {
          $set: { accessStatus: "Active", accessValidUntil: validUntil },
          $unset: { invitationHash: 1, invitationExpires: 1 },
          $push: { accessHistory: { action: "Activated", at: now, validUntil } },
        },
        { session }
      );
      if (!client) return false;
      const user = await User.updateOne({ _id: client.userId }, {
        $set: { passwordHash }, $inc: { sessionVersion: 1 },
        $unset: { passwordResetHash: 1, passwordResetExpires: 1 },
      }, { session });
      if (!user.matchedCount) throw new Error("Invitation user is missing");
      return true;
    });
    if (!accepted) return res.status(400).json({ message: "This invitation has expired, was revoked, or was already used." });
    return res.json({ message: "Account activated. Please sign in." });
  } catch (error) {
    return next(error);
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
    const denial = accessError(client);
    if (denial) return res.status(403).json({ message: denial });
    return res.json({
      token: issueToken(user._id, user.sessionVersion, client.accessVersion),
      client: clientProfile(client),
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
      const account = await Model.findOneAndUpdate(internal ? {_id:email} : {email, passwordHash:{$exists:true}},
        {$set:{passwordResetHash:tokenHash(token), passwordResetExpires:new Date(Date.now()+1800000)}},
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
        passwordResetHash:tokenHash(token), passwordResetExpires:{$gt:new Date()}
      }, {$set:{passwordHash:await hashPassword(password)}, $inc:{sessionVersion:1},
          $unset:{passwordResetHash:1,passwordResetExpires:1}});
      if (!account) return res.status(400).json({message:"This link has expired or was already used."});
      return res.json({message:"Password updated. Please sign in again."});
    } catch {return res.status(500).json({message:"Unable to update the password."});}
  });
}

router.get("/client/profile", requireClient, (req, res) => res.json(clientProfile(req.client)));

export default router;
