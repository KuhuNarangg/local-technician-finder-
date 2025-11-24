import express from "express";
import {
  createServiceRequest,
  getRequests,
  respondToRequest,
} from "../controllers/serviceRequestController.js";
import { protect } from "../middleware/authMiddleware.js";
import { protectTechnician } from "../middleware/technicianAuth.js";
import { allowUserOrTechnician } from "../middleware/allowUserOrTechnician.js";

const router = express.Router();

router.post("/", protect, createServiceRequest);
router.get("/", allowUserOrTechnician, getRequests);
router.post("/:id/respond", protectTechnician, respondToRequest);

export default router;