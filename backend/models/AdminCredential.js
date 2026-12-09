import mongoose from "mongoose";

// Only the configured internal mailbox may use this credential.
export default mongoose.model("AdminCredential", new mongoose.Schema({
  _id: String, passwordHash: String, sessionVersion: { type: Number, default: 0 },
  passwordResetHash: String, passwordResetExpires: Date
}));
