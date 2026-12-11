import "dotenv/config";
import mongoose from "mongoose";
import Client, { clientServices } from "../models/Client.js";
import ClientRecord, { hrStatuses, hrTypes } from "../models/ClientRecord.js";
import Counter from "../models/Counter.js";
import Invoice from "../models/Invoice.js";
import PortalService from "../models/PortalService.js";
import User from "../models/User.js";
import { allocateNumber, nextMonth } from "../services/clientAccess.js";

async function migrate() {
  if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI is required.");
  await mongoose.connect(process.env.MONGODB_URI);
  const db = mongoose.connection.db;
  const contracts = db.collection("contracts");
  const hasContracts = await db.listCollections({ name: "contracts" }, { nameOnly: true }).hasNext();
  const dropContracts = process.argv.includes("--drop-contracts");
  const scrubHr = process.argv.includes("--scrub-legacy-hr");

  await Promise.all([User, Client, ClientRecord, Counter, Invoice, PortalService].map(model => model.createIndexes()));
  const highest = await Client.findOne().sort({ clientNumber: -1 }).select("clientNumber").lean();
  await Counter.updateOne({ _id: "client-number" }, { $max: { sequence: highest?.clientNumber || 0 } }, { upsert: true });
  await User.updateMany({ sessionVersion: { $exists: false } }, { $set: { sessionVersion: 0 } });
  const now = new Date();
  const migrationExpiry = nextMonth(now);
  for await (const client of Client.collection.find({ accessStatus: { $exists: false } })) {
    const formerlyActive = client.onboardingStatus === "active" || (hasContracts && await contracts.findOne({ clientId: client._id }));
    const validUntil = formerlyActive ? migrationExpiry : null;
    await Client.collection.updateOne({ _id: client._id, accessStatus: { $exists: false } }, {
      $set: { accessStatus: formerlyActive ? "Active" : "Expired", accessValidUntil: validUntil, accessVersion: 0 },
      $push: { accessHistory: { action: "Migrated", at: now, validUntil } },
    });
  }
  if (dropContracts) await Client.collection.updateMany({}, { $unset: { onboardingStatus: "" } });

  for await (const client of Client.find().select("services").lean().cursor()) {
    for (const name of client.services.filter(name => !clientServices.includes(name))) {
      await PortalService.updateOne({ name }, { $setOnInsert: { name } }, { upsert: true });
    }
  }

  // Legacy HR free text stays hidden until the backed-up records can be scrubbed.
  if (scrubHr) for await (const record of ClientRecord.collection.find({ category: "hr-services", hrNumberMigrated: { $ne: true } })) {
    const title = `EMP-${String(await allocateNumber("employee-number")).padStart(3, "0")}`;
    await ClientRecord.collection.updateOne({ _id: record._id }, {
      $set: {
        title, hrNumberMigrated: true,
        status: hrStatuses.includes(record.status) ? record.status : "Open",
        programType: hrTypes.includes(record.programType) ? record.programType : "Staffing request",
        positions: Number.isInteger(record.positions) && record.positions >= 0 && record.positions <= 500 ? record.positions : 0,
      },
      $unset: { details: "", eventDate: "", amount: "" },
    });
  }

  // The old invoice placeholder has no due date or item breakdown. Import as a draft for admin review.
  for await (const record of ClientRecord.collection.find({ category: "invoices" })) {
    const invoiceNumber = `LEGACY-${String(record._id).toUpperCase()}`;
    const date = record.eventDate || record.createdAt || now;
    const unitCents = Number.isSafeInteger(Math.round(record.amount * 100)) && record.amount >= 0 ? Math.round(record.amount * 100) : 0;
    if (await Invoice.exists({ invoiceNumber })) continue;
    await mongoose.connection.transaction(async session => {
      const parent = await Client.updateOne({ _id: record.clientId }, { $inc: { workspaceRevision: 1 } }, {
        session, timestamps: false,
      });
      if (!parent.matchedCount) return;
      await Invoice.updateOne({ invoiceNumber }, { $setOnInsert: {
        clientId: record.clientId, invoiceNumber, date, dueDate: date,
        items: [{ description: record.title, quantity: 1, unitCents }],
        subtotalCents: unitCents, taxCents: 0, totalCents: unitCents,
        notes: record.details || "", status: ["Paid", "Overdue"].includes(record.status) ? record.status : "Unpaid",
        published: false,
      } }, { upsert: true, session });
    });
  }

  if (hasContracts && dropContracts) await contracts.drop();
  console.log("Portal migration complete.");
}

try {
  await migrate();
} catch (error) {
  console.error("Portal migration failed:", error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
