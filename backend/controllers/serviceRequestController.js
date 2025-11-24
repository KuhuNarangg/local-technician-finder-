import asyncHandler from "express-async-handler";
import ServiceRequest from "../models/ServiceRequest.js";
import Technician from "../models/technicianModel.js";

const assignTechnician = async (technicianType, excludedIds = []) => {
  return await Technician.findOne({
    skill: technicianType,
    _id: { $nin: excludedIds },
    isAvailable: true,
  });
};

const createServiceRequest = asyncHandler(async (req, res) => {
  const { technicianType, details, date, time, note, address, name, phone } = req.body;
  const userId = req.user.id; // From auth middleware

  if (!technicianType || !details || !date || !time || !address || !name || !phone) {
    res.status(400);
    throw new Error("All required fields must be provided");
  }

  // Find available technician
  const technician = await assignTechnician(technicianType);

  const serviceRequest = new ServiceRequest({
    user: userId,
    technicianType,
    details,
    date,
    time,
    note,
    address,
    name,
    phone,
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
  });

  // Update technician if assigned
  if (technician) {
    technician.isAvailable = false;
    technician.assignedRequests.push({
      requestId: serviceRequest._id,
      lastAssignment: new Date(),
    });
    await technician.save();
  }

  const savedRequest = await serviceRequest.save();
  
  res.status(201).json({
    message: "Service request created successfully",
    request: savedRequest,
  });
});

const respondToRequest = asyncHandler(async (req, res) => {
  const { status } = req.body;
  const requestId = req.params.id;
  const technicianId = req.user.id;

  if (!["Accepted", "Rejected"].includes(status)) {
    res.status(400);
    throw new Error("Invalid status");
  }

  const request = await ServiceRequest.findById(requestId).populate('assignedTechnician');
  
  if (!request || request.assignedTechnician._id.toString() !== technicianId) {
    res.status(403);
    throw new Error("Not authorized");
  }

  if (status === "Accepted") {
    request.status = "Accepted";
    // Keep technician unavailable
  } else if (status === "Rejected") {
    request.status = "No Technician Available";
    request.assignedTechnician = null;
    request.technician = null;
    
    // Make technician available again
    const technician = await Technician.findById(technicianId);
    technician.isAvailable = true;
    await technician.save();
  }

  await request.save();
  res.json({ message: `Request ${status.toLowerCase()}d` });
});

export { createServiceRequest, respondToRequest };