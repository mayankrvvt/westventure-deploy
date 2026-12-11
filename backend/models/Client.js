import mongoose from "mongoose";

export const clientServices = [
  "Staffing",
  "Campus Talent",
  "Lead Generation",
  "Brand Programs",
];

const clientSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    companyName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160,
    },
    contactPerson: {
      type: String,
      trim: true,
      maxlength: 120,
    },
    phone: {
      type: String,
      required: true,
      trim: true,
      maxlength: 40,
    },
    clientNumber: {
      type: Number,
      required: true,
      unique: true,
      min: 1,
    },
    services: [{ type: String, trim: true, maxlength: 100 }],
    accessStatus: {
      type: String, enum: ["Invited", "Active", "Expired", "Suspended"], required: true,
    },
    accessValidUntil: Date,
    accessVersion: { type: Number, default: 0 },
    workspaceRevision: { type: Number, default: 0 },
    invitationHash: { type: String, select: false },
    invitationExpires: Date,
    reminderSent: { type: [String], default: [] },
    reminderClaim: { key: String, until: Date },
    accessHistory: [{
      _id: false,
      action: String,
      at: Date,
      by: String,
      validUntil: Date,
      note: { type: String, maxlength: 500 },
    }],
  },
  { timestamps: true }
);

clientSchema.index({ invitationHash: 1 }, { unique: true, sparse: true });
clientSchema.index({ accessStatus: 1, accessValidUntil: 1 });

export default mongoose.model("Client", clientSchema);
