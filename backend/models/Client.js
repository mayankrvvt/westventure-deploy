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
      required: true,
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
    services: [
      {
        type: String,
        enum: clientServices,
      },
    ],
    onboardingStatus: {
      type: String,
      enum: ["pending_contract", "active"],
      default: "pending_contract",
    },
  },
  { timestamps: true }
);

export default mongoose.model("Client", clientSchema);
