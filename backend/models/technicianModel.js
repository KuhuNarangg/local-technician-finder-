import mongoose from 'mongoose';

const technicianSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  phone: { type: String, required: true },
  skill: { type: String, enum: ['plumber', 'electrician', 'carpenter', 'other'] },
  expertise: { type: String },
  yearsOfExperience: { type: Number },
  aadharNumber: { type: String },
  profilePicture: { type: String },
  aadharCardImage: { type: String },
  isAvailable: { type: Boolean, default: true },
  assignedRequests: [{
    requestId: { type: mongoose.Schema.Types.ObjectId, ref: 'ServiceRequest' },
    lastAssignment: { type: Date, default: Date.now }
  }]
}, { timestamps: true });

const Technician = mongoose.models.Technician || mongoose.model('Technician', technicianSchema);

export default Technician;