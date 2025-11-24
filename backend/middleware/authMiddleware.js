import jwt from "jsonwebtoken";
import asyncHandler from "express-async-handler";
import Users from "../models/Users.js";
import Technician from "../models/technicianModel.js";

const authMiddleware = asyncHandler(async (req, res, next) => {
  let token;
  
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }
  
  if (!token) {
    res.status(401);
    throw new Error('Not authorized, no token');
  }
  
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // Check if it's a user or technician
    const user = await Users.findById(decoded.id).select('-password');
    const technician = await Technician.findById(decoded.id).select('-password');
    
    if (user) {
      req.user = { id: user._id, name: user.name, email: user.email, role: user.role };
      req.userType = 'user';
    } else if (technician) {
      req.user = { id: technician._id, name: technician.name, email: technician.email };
      req.userType = 'technician';
    } else {
      res.status(401);
      throw new Error('User not found');
    }
    
    next();
  } catch (error) {
    res.status(401);
    throw new Error('Not authorized, token failed');
  }
});

export default authMiddleware;