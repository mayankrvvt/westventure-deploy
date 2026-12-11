import mongoose from "mongoose";

export const invoiceStatuses = ["Unpaid", "Paid", "Overdue"];

const schema = new mongoose.Schema({
  clientId: { type: mongoose.Schema.Types.ObjectId, ref: "Client", required: true, index: true },
  invoiceNumber: { type: String, required: true, uppercase: true, unique: true },
  date: { type: Date, required: true },
  dueDate: { type: Date, required: true },
  items: [{
    _id: false,
    description: { type: String, required: true },
    quantity: { type: Number, required: true },
    unitCents: { type: Number, required: true },
  }],
  subtotalCents: { type: Number, required: true },
  taxCents: { type: Number, required: true },
  totalCents: { type: Number, required: true },
  notes: { type: String, default: "" },
  status: { type: String, enum: invoiceStatuses, default: "Unpaid" },
  published: { type: Boolean, default: false },
}, { timestamps: true });

export default mongoose.model("Invoice", schema);
