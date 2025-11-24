import mongoose from "mongoose";

const serviceRequestSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  technicianType: { type: String, required: true },        // e.g. "electrician"
  details: { type: String, required: true },
  date: { type: Date, required: true },
  time: { type: String, required: true },
  address: { type: String, required: true },
  name: { type: String, required: true },
  phone: { type: String, required: true },
  note: { type: String, default: "" },

  status: {
    type: String,
    enum: ["Pending", "Accepted", "Completed", "No Technician Available"],
    default: "Pending",
  },
  assignedTechnician: { type: mongoose.Schema.Types.ObjectId, ref: "Technician" },
  assignedAt: { type: Date },
  technician: {
    id: { type: mongoose.Schema.Types.ObjectId, ref: "Technician" },
    name: String,
    phone: String,
    profilePic: String,
  },
}, { timestamps: true });

export default mongoose.model("ServiceRequest", serviceRequestSchema);