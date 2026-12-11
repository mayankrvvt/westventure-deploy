import { accessError } from "../services/clientAccess.js";
import {adminAccounts} from "../services/adminAccounts.js";
import User from "../models/User.js";
import AdminCredential from "../models/AdminCredential.js";
import jwt from "jsonwebtoken";
import Client from "../models/Client.js";

function readSession(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";

  if (!token || !process.env.JWT_SECRET) {
    return res.status(401).json({ message: "Authentication required." });
  }

  try {
    req.session = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ["HS256"] });
    return next();
  } catch {
    return res.status(401).json({ message: "Invalid or expired session." });
  }
}

export function requireClient(req, res, next) {
  readSession(req, res, async () => {
    if (req.session.role !== "client" || !req.session.sub) {
      return res.status(403).json({ message: "Client access required." });
    }

    try {
      const user = await User.findById(req.session.sub).select("role sessionVersion");
      if (!user || user.role !== "client" || user.sessionVersion !== req.session.version)
        return res.status(401).json({ message: "Please sign in again." });
      const client = await Client.findOne({ userId: req.session.sub });
      if (!client) {
        return res.status(403).json({ message: "Client account not found." });
      }

      const denial = accessError(client);
      if (denial) return res.status(403).json({ message: denial });
      if (req.session.accessVersion !== client.accessVersion)
        return res.status(401).json({ message: "Please sign in again." });

      req.client = client;
      return next();
    } catch (error) {
      return next(error);
    }
  });
}

export function requireAdminRole(req, res, next) {
  readSession(req, res, async () => {
    if (req.session.role !== "admin") {
      return res.status(403).json({ message: "Admin access required." });
    }
    const email = req.session.email?.trim().toLowerCase();
    if (!email || !adminAccounts().has(email))
      return res.status(403).json({ message: "Admin access required." });
    try {
      const admin = await AdminCredential.findById(email);
      if (req.session.version !== (admin?.sessionVersion || 0))
        return res.status(401).json({ message: "Please sign in again." });
    } catch (error) { return next(error); }
    req.admin = req.session;
    return next();
  });
}
