import mongoose from "mongoose";

export const hrStatuses = ["Open", "Requested", "In progress", "Shared", "Placed", "Completed", "On hold"];
export const hrTypes = ["Staffing request", "Candidate shared", "Candidate placed", "Campus talent program"];

const clientRecordSchema = new mongoose.Schema(
  {
    clientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Client",
      required: true,
      index: true,
    },
    category: {
      type: String,
      enum: ["leads", "calendar", "reports", "invoices", "hr-services"],
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 180,
    },
    details: {
      type: String,
      trim: true,
      maxlength: 4000,
      default: "",
    },
    status: {
      type: String,
      trim: true,
      maxlength: 60,
      default: "Open",
    },
    hrNumberMigrated: { type: Boolean },
    positions: {
      type: Number,
      min: 0, max: 500, validate: Number.isInteger,
      default: 0,
    },
    eventDate: {
      type: Date,
      default: null,
    },
    amount: {
      type: Number,
      min: 0, validate: value => value == null || Number.isFinite(value),
      default: null,
    },
    programType: {
      type: String,
      trim: true,
      maxlength: 80,
      default: "",
    },
  },
  { timestamps: true }
);

export default mongoose.model("ClientRecord", clientRecordSchema);
