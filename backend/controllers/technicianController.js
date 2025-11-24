// controllers/technicianController.js
import asyncHandler from "express-async-handler";
import bcrypt from "bcryptjs"; // Add bcryptjs
import Technician from "../models/technicianModel.js";
import generateToken from "../generateToken.js";

// @desc Register technician
// @route POST /api/technicians/signup
// @access Public
const registerTechnician = asyncHandler(async (req, res) => {
  const {
    name,
    email,
    password,
    phone,
    skill,
    expertise,
    yearsOfExperience,
    aadharNumber,
  } = req.body;

  if (!name || !email || !password) {
    res.status(400);
    throw new Error("Name, email, and password are required");
  }

  // Check if technician already exists
  const technicianExists = await Technician.findOne({ email });
  if (technicianExists) {
    res.status(400);
    throw new Error("Technician already exists");
  }

  // Hash password
  const salt = await bcrypt.genSalt(10);
  const hashedPassword = await bcrypt.hash(password, salt);

  // Create new technician
  const technician = await Technician.create({
    name,
    email,
    password: hashedPassword,
    phone,
    skill,
    expertise,
    yearsOfExperience,
    aadharNumber,
    profilePicture: req.files?.profilePicture
      ? req.files.profilePicture[0].path
      : req.body.profilePicture || "",
    aadharCardImage: req.files?.aadharCardImage
      ? req.files.aadharCardImage[0].path
      : req.body.aadharCardImage || "",
  });

  if (technician) {
    if (!process.env.JWT_SECRET) {
      console.error("JWT_SECRET is not defined");
      res.status(500);
      throw new Error("Server configuration error");
    }

    res.status(201).json({
      _id: technician._id,
      name: technician.name,
      email: technician.email,
      phone: technician.phone,
      skill: technician.skill,
      expertise: technician.expertise,
      yearsOfExperience: technician.yearsOfExperience,
      aadharNumber: technician.aadharNumber,
      profilePicture: technician.profilePicture,
      aadharCardImage: technician.aadharCardImage,
      token: generateToken(technician._id),
    });
  } else {
    res.status(400);
    throw new Error("Invalid technician data");
  }
});

// @desc Authenticate technician
// @route POST /api/technicians/login
// @access Public
const authTechnician = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    res.status(400);
    throw new Error("Email and password are required");
  }

  const technician = await Technician.findOne({ email });

  if (technician && (await technician.matchPassword(password))) {
    if (!process.env.JWT_SECRET) {
      console.error("JWT_SECRET is not defined");
      res.status(500);
      throw new Error("Server configuration error");
    }

    res.json({
      _id: technician._id,
      name: technician.name,
      email: technician.email,
      phone: technician.phone,
      skill: technician.skill,
      expertise: technician.expertise,
      yearsOfExperience: technician.yearsOfExperience,
      aadharNumber: technician.aadharNumber,
      profilePicture: technician.profilePicture,
      aadharCardImage: technician.aadharCardImage,
      token: generateToken(technician._id),
    });
  } else {
    res.status(401);
    throw new Error("Invalid email or password");
  }
});

// @desc Get technician profile
// @route GET /api/technicians/profile
// @access Private
const getTechnicianProfile = asyncHandler(async (req, res) => {
  const technician = await Technician.findById(req.technician._id);

  if (technician) {
    res.json({
      _id: technician._id,
      name: technician.name,
      email: technician.email,
      phone: technician.phone,
      skill: technician.skill,
      expertise: technician.expertise,
      yearsOfExperience: technician.yearsOfExperience,
      aadharNumber: technician.aadharNumber,
      profilePicture: technician.profilePicture,
      aadharCardImage: technician.aadharCardImage,
    });
  } else {
    res.status(404);
    throw new Error("Technician not found");
  }
});

// @desc Update technician profile
// @route PUT /api/technicians/profile
// @access Private
const updateTechnicianProfile = asyncHandler(async (req, res) => {
  const technician = await Technician.findById(req.technician._id);

  if (technician) {
    // Update only fields provided in request
    if ("name" in req.body) technician.name = req.body.name;
    if ("email" in req.body) technician.email = req.body.email;
    if ("phone" in req.body) technician.phone = req.body.phone;
    if ("skill" in req.body) technician.skill = req.body.skill;
    if ("expertise" in req.body) technician.expertise = req.body.expertise;
    if ("yearsOfExperience" in req.body) technician.yearsOfExperience = req.body.yearsOfExperience;
    if ("aadharNumber" in req.body) technician.aadharNumber = req.body.aadharNumber;

    // Handle uploaded images
    if (req.files?.profilePicture) {
      technician.profilePicture = req.files.profilePicture[0].path;
    }
    if (req.files?.aadharCardImage) {
      technician.aadharCardImage = req.files.aadharCardImage[0].path;
    }

    // Update password if provided
    if ("password" in req.body && req.body.password !== "") {
      const salt = await bcrypt.genSalt(10);
      technician.password = await bcrypt.hash(req.body.password, salt);
    }

    const updatedTechnician = await technician.save();

    res.json({
      _id: updatedTechnician._id,
      name: updatedTechnician.name,
      email: updatedTechnician.email,
      phone: updatedTechnician.phone,
      skill: updatedTechnician.skill,
      expertise: updatedTechnician.expertise,
      yearsOfExperience: updatedTechnician.yearsOfExperience,
      aadharNumber: updatedTechnician.aadharNumber,
      profilePicture: updatedTechnician.profilePicture,
      aadharCardImage: updatedTechnician.aadharCardImage,
      token: generateToken(updatedTechnician._id),
    });
  } else {
    res.status(404);
    throw new Error("Technician not found");
  }
});

export {
  registerTechnician,
  authTechnician,
  getTechnicianProfile,
  updateTechnicianProfile,
};