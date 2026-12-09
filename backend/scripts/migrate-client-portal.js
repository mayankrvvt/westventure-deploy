import "dotenv/config";
import mongoose from "mongoose";
import Client from "../models/Client.js";
import ClientRecord from "../models/ClientRecord.js";
import Contract from "../models/Contract.js";
import Counter from "../models/Counter.js";
import User from "../models/User.js";

if (!process.env.MONGODB_URI) {
  console.error("MONGODB_URI is required to run the client portal migration.");
  process.exitCode = 1;
} else {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    await Promise.all([
      User.createIndexes(),
      Client.createIndexes(),
      Contract.createIndexes(),
      ClientRecord.createIndexes(),
      Counter.createIndexes(),
    ]);

    const highestClient = await Client.findOne().sort({ clientNumber: -1 }).select("clientNumber").lean();
    const sequence = highestClient?.clientNumber || 0;
    await Counter.updateOne(
      { _id: "client-number" },
      { $max: { sequence } },
      { upsert: true }
    );
    await User.updateMany({sessionVersion:{$exists:false}},{$set:{sessionVersion:0}});
    await Client.updateMany({_id:{$in:await Contract.distinct("clientId")}},{$set:{onboardingStatus:"active"}});
    console.log("Client portal indexes and client-number counter are ready.");
  } catch (error) {
    console.error("Client portal migration failed:", error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}
