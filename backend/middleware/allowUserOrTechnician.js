import jwt from "jsonwebtoken";
import Users from "../models/Users.js";
import Technician from "../models/technicianModel.js";

export const allowUserOrTechnician = async (req, res, next) => {
  let token;
  if (req.headers.authorization && req.headers.authorization.startsWith("Bearer")) {
    try {
      token = req.headers.authorization.split(" ")[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      const user = await Users.findById(decoded.id).select("-password");
      if (user) {
        req.user = user;
        req.userType = user.role || "user"; // Use role field, default to "user"
        return next();
      }

      const tech = await Technician.findById(decoded.id).select("-password");
      if (tech) {
        req.technician = tech;
        req.userType = "technician"; // Technicians are always "technician"
        return next();
      }

      return res.status(401).json({ message: "Not authorized" });
    } catch (err) {
      console.error(err);
      return res.status(401).json({ message: "Token failed" });
    }
  } else {
    return res.status(401).json({ message: "Not authorized, no token" });
  }
};