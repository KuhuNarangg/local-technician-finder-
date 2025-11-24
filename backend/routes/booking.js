import express from "express";
import ServiceRequest from "../models/ServiceRequest.js";
import Technician from "../models/technicianModel.js";
import jwt from "jsonwebtoken";
import cron from "node-cron";

const router = express.Router();

// ------------------------------------------------------------------
// Inline auth middleware (same logic you already use in index.js)
const authMiddleware = (req, res, next) => {
  const token = req.header("Authorization")?.replace("Bearer ", "");
  if (!token) return res.status(401).json({ error: "No token provided" });
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;               // { id: "...", ... }
    next();
  } catch (err) {
    res.status(401).json({ error: "Invalid token" });
  }
};

// ------------------------------------------------------------------
// Helper – find first available technician for a skill
async function findAvailableTechnician(skill) {
  return await Technician.findOne({ skill, isAvailable: true });
}

// ------------------------------------------------------------------
// CREATE REQUEST (user side) – already working, kept for reference
router.post("/create", authMiddleware, async (req, res) => {
  try {
    const {
      serviceType, // <-- frontend sends "electrician"
      details,
      date,
      time,
      address,
      name,
      phone,
      note,
    } = req.body;
    const userId = req.user.id;

    if (!serviceType || !details || !date || !time || !address || !name || !phone) {
      return res.status(400).json({ error: "All required fields must be supplied" });
    }

    const technician = await findAvailableTechnician(serviceType);

    const requestData = {
      user: userId,
      technicianType: serviceType,          // model field name
      details,
      date,
      time,
      address,
      name,
      phone,
      note: note || "",
      status: technician ? "Pending" : "No Technician Available",
      assignedTechnician: technician ? technician._id : null,
      assignedAt: technician ? new Date() : null,
      technician: technician
        ? {
            id: technician._id,
            name: technician.name,
            phone: technician.phone,
            profilePic: technician.profilePicture,
          }
        : null,
    };

    const request = new ServiceRequest(requestData);
    if (technician) {
      technician.isAvailable = false;
      technician.assignedRequests.push({ requestId: request._id, lastAssignment: new Date() });
      await technician.save();
    }
    await request.save();

    res.status(201).json({ message: "Request created", request });
  } catch (err) {
    console.error("Create error:", err);
    if (err.name === "ValidationError") {
      return res.status(400).json({ error: "Validation failed", details: err.message });
    }
    res.status(500).json({ error: err.message });
  }
});

// ------------------------------------------------------------------
// GET USER BOOKINGS (already used by BookingForm)
router.get("/user", authMiddleware, async (req, res) => {
  try {
    const requests = await ServiceRequest.find({ user: req.user.id })
      .populate("assignedTechnician", "name phone profilePicture")
      .sort({ createdAt: -1 });
    res.json(requests);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ------------------------------------------------------------------
// TECHNICIAN – PENDING REQUESTS (new)
router.get("/technician/pending", authMiddleware, async (req, res) => {
  try {
    const pending = await ServiceRequest.find({
      assignedTechnician: req.user.id,
      status: "Pending",
    })
      .populate("user", "name phone")   // optional – customer info
      .sort({ createdAt: -1 });

    res.json(pending);
  } catch (err) {
    console.error("Technician pending error:", err);
    res.status(500).json({ error: err.message });
  }
});

// ------------------------------------------------------------------
// TECHNICIAN – ACCEPT
router.post("/:id/accept", authMiddleware, async (req, res) => {
  try {
    const request = await ServiceRequest.findById(req.params.id);
    if (!request || request.status !== "Pending") {
      return res.status(400).json({ error: "Invalid request" });
    }
    if (request.assignedTechnician.toString() !== req.user.id) {
      return res.status(403).json({ error: "Not authorized" });
    }

    request.status = "Accepted";
    await request.save();
    res.json({ message: "Accepted", request });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ------------------------------------------------------------------
// TECHNICIAN – REJECT
router.post("/:id/reject", authMiddleware, async (req, res) => {
  try {
    const request = await ServiceRequest.findById(req.params.id);
    if (!request || request.status !== "Pending") {
      return res.status(400).json({ error: "Invalid request" });
    }
    if (request.assignedTechnician.toString() !== req.user.id) {
      return res.status(403).json({ error: "Not authorized" });
    }

    // free the technician
    await Technician.findByIdAndUpdate(req.user.id, { isAvailable: true });

    request.status = "No Technician Available";
    request.assignedTechnician = null;
    request.technician = null;
    await request.save();

    res.json({ message: "Rejected", request });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ------------------------------------------------------------------
// OPTIONAL – cron to expire stale pending requests (every 5 min)
cron.schedule("*/5 * * * *", async () => {
  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
  const expired = await ServiceRequest.find({
    status: "Pending",
    assignedAt: { $lt: oneHourAgo },
  });
  for (const r of expired) {
    r.status = "No Technician Available";
    r.assignedTechnician = null;
    r.technician = null;
    await r.save();
    await Technician.findByIdAndUpdate(r.assignedTechnician, { isAvailable: true });
  }
});

export default router;