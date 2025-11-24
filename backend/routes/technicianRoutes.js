import express from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import multer from 'multer';
import path from 'path';
import Technician from '../models/technicianModel.js';

const router = express.Router();

// Multer setup for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'Uploads/');
  },
  filename: (req, file, cb) => {
    cb(null, `${Date.now()}-${file.originalname}`);
  }
});
const upload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only images are allowed'), false);
    }
  }
});

// JWT Middleware
const authMiddleware = (req, res, next) => {
  const token = req.header('Authorization')?.replace('Bearer ', '');
  if (!token) return res.status(401).json({ error: 'No token provided' });
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    res.status(401).json({ error: 'Invalid token' });
  }
};

// Technician Signup
router.post('/signup', upload.fields([
  { name: 'profilePicture', maxCount: 1 },
  { name: 'aadharCardImage', maxCount: 1 }
]), async (req, res) => {
  try {
    const { name, email, password, phone, skill, expertise, yearsOfExperience, aadharNumber } = req.body;
    if (!name || !email || !password || !phone || !skill) {
      return res.status(400).json({ error: 'Required fields missing' });
    }

    const normalizedSkill = skill.toLowerCase();
    const existingTechnician = await Technician.findOne({ email });
    if (existingTechnician) return res.status(400).json({ error: 'Email already exists' });

    const hashedPassword = await bcrypt.hash(password, 10);
    const technician = new Technician({
      name,
      email,
      password: hashedPassword,
      phone,
      skill: normalizedSkill,
      expertise,
      yearsOfExperience: yearsOfExperience ? Number(yearsOfExperience) : undefined,
      aadharNumber,
      profilePicture: req.files && req.files.profilePicture ? `/Uploads/${req.files.profilePicture[0].filename}` : 'null',
      aadharCardImage: req.files && req.files.aadharCardImage ? `/Uploads/${req.files.aadharCardImage[0].filename}` : 'null',
      isAvailable: true,
      assignedRequests: []
    });
    await technician.save();

    const token = jwt.sign({ id: technician._id, role: 'technician' }, process.env.JWT_SECRET, { expiresIn: '1d' });
    res.json({ 
      message: 'Technician registered', 
      token, 
      technicianId: technician._id,
      name: technician.name,
      email: technician.email,
      phone: technician.phone,
      skill: technician.skill,
      expertise: technician.expertise,
      yearsOfExperience: technician.yearsOfExperience,
      profilePicture: technician.profilePicture,
      aadharCardImage: technician.aadharCardImage
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Technician Login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }
    const technician = await Technician.findOne({ email });
    if (!technician) return res.status(400).json({ error: 'Invalid email or password' });

    const isMatch = await bcrypt.compare(password, technician.password);
    if (!isMatch) return res.status(400).json({ error: 'Invalid email or password' });

    const token = jwt.sign({ id: technician._id, role: 'technician' }, process.env.JWT_SECRET, { expiresIn: '1d' });
    res.json({ 
      message: 'Login successful', 
      token, 
      technicianId: technician._id,
      name: technician.name,
      email: technician.email,
      phone: technician.phone,
      skill: technician.skill,
      expertise: technician.expertise,
      yearsOfExperience: technician.yearsOfExperience,
      profilePicture: technician.profilePicture,
      aadharCardImage: technician.aadharCardImage
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get Technician Profile
router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const technician = await Technician.findById(req.params.id).select('-password');
    if (!technician) return res.status(404).json({ error: 'Technician not found' });
    if (req.user.id !== req.params.id) return res.status(403).json({ error: 'Unauthorized' });
    res.json(technician);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update Technician Profile
router.put('/:id', authMiddleware, upload.fields([
  { name: 'profilePicture', maxCount: 1 },
  { name: 'aadharCardImage', maxCount: 1 }
]), async (req, res) => {
  try {
    const { skill, expertise, yearsOfExperience } = req.body;
    if (req.user.id !== req.params.id) return res.status(403).json({ error: 'Unauthorized' });

    const updateData = {
      skill: skill ? skill.toLowerCase() : undefined,
      expertise,
      yearsOfExperience: yearsOfExperience ? Number(yearsOfExperience) : undefined,
    };
    if (req.files && req.files.profilePicture) {
      updateData.profilePicture = `/Uploads/${req.files.profilePicture[0].filename}`;
    }
    if (req.files && req.files.aadharCardImage) {
      updateData.aadharCardImage = `/Uploads/${req.files.aadharCardImage[0].filename}`;
    }

    const technician = await Technician.findByIdAndUpdate(req.params.id, updateData, {
      new: true,
      runValidators: true,
    }).select('-password');
    if (!technician) return res.status(404).json({ error: 'Technician not found' });

    res.json(technician);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;