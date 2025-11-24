import Users from "../models/Users.js";
import ServiceRequest from "../models/ServiceRequest.js";

// @desc Get user profile
export const getUserProfile = async (req, res) => {
  try {
    const user = await Users.findById(req.user._id).select("-password");
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }
    res.json(user);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
};

// @desc Update user profile
export const updateUserProfile = async (req, res) => {
  try {
    const { name, phone, address } = req.body;
    const user = await Users.findById(req.user._id);

    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    user.name = name || user.name;
    user.phone = phone || user.phone;
    user.address = address || user.address;

    const updatedUser = await user.save();
    res.json(updatedUser);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
};

// @desc Get user bookings and rating
export const getUserStats = async (req, res) => {
  try {
    // Placeholder: Replace with real booking logic
    const bookingsCount = 3;
    const averageRating = 4.5;

    res.json({ bookingsCount, averageRating });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
};

// @desc Get all service requests for the logged-in user (with technician info)
export const getUserServiceRequests = async (req, res) => {
  try {
    const requests = await ServiceRequest.find({ user: req.user._id })
      .populate("assignedTechnician", "name profilePicture phone")
      .sort({ createdAt: -1 });
    res.json(requests);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
};