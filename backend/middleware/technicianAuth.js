import jwt from "jsonwebtoken";
import Technician from "../models/technicianModel.js";

export const protectTechnician = async (req, res, next) => {
  let token;
  if (req.headers.authorization && req.headers.authorization.startsWith("Bearer")) {
    try {
      token = req.headers.authorization.split(" ")[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const tech = await Technician.findById(decoded.id).select("-password");
      if (!tech) return res.status(401).json({ message: "Not authorized" });
      req.technician = tech;
      next();
    } catch (err) {
      console.error(err);
      res.status(401).json({ message: "Token failed" });
    }
  } else {
    res.status(401).json({ message: "Not authorized, no token" });
  }
};