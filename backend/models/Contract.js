import mongoose from "mongoose";
import { clientServices } from "./Client.js";

const contractSchema = new mongoose.Schema(
  {
    clientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Client",
      required: true,
      unique: true,
    },
    companyName: String,
    clientNumber: Number,
    signedAt: {
      type: Date,
      required: true,
    },
    signerName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    signature: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    ipAddress: {
      type: String,
      maxlength: 64,
      default: "",
    },
    services: [
      {
        type: String,
        enum: clientServices,
      },
    ],
    terms: {
      type: String,
      required: true,
    },
    status: {
      type: String,
      enum: ["signed"],
      default: "signed",
    },
  },
  { timestamps: true }
);

export default mongoose.model("Contract", contractSchema);
