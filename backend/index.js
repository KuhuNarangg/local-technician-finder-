import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import path from "path";
import dotenv from "dotenv";
import jwt from "jsonwebtoken";

import userRoutes from "./routes/userRoute.js";
import technicianRoutes from "./routes/technicianRoutes.js";
import bookingRoutes from "./routes/booking.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5001;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Logger middleware
app.use((req, res, next) => {
  console.log(`➡️ Request: ${req.method} ${req.url}`, {
    body: req.body,
    headers: req.headers,
  });
  next();
});

// JWT Middleware (YOUR EXISTING MIDDLEWARE - EXPORTED FOR ROUTES)
export const authMiddleware = (req, res, next) => {
  const token = req.header('Authorization')?.replace('Bearer ', '');
  if (!token) return res.status(401).json({ error: 'No token provided' });
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded; // Sets req.user with { id, ... }
    next();
  } catch (err) {
    res.status(401).json({ error: 'Invalid token' });
  }
};

// Routes - USE EXPORTED MIDDLEWARE
app.use("/api/users", userRoutes);
app.use("/api/technicians", technicianRoutes);
app.use("/api/booking", authMiddleware, bookingRoutes); // Uses exported middleware

// Debug routes
app.get("/api/debug-routes", (req, res) => {
  try {
    const routes = [
      { path: "/test", methods: ["GET"] },
      { path: "/api/debug-routes", methods: ["GET"] },
    ];

    userRoutes.stack.forEach((layer) => {
      if (layer.route) {
        routes.push({
          path: "/api/users" + layer.route.path,
          methods: Object.keys(layer.route.methods).map((m) => m.toUpperCase()),
        });
      }
    });

    technicianRoutes.stack.forEach((layer) => {
      if (layer.route) {
        routes.push({
          path: "/api/technicians" + layer.route.path,
          methods: Object.keys(layer.route.methods).map((m) => m.toUpperCase()),
        });
      }
    });

    bookingRoutes.stack.forEach((layer) => {
      if (layer.route) {
        routes.push({
          path: "/api/booking" + layer.route.path,
          methods: Object.keys(layer.route.methods).map((m) => m.toUpperCase()),
        });
      }
    });

    res.json({ routes });
  } catch (err) {
    console.error("Debug routes error:", err.message);
    res.status(500).json({ error: "Failed to list routes", details: err.message });
  }
});

// Serve uploads
const __dirname = path.resolve();
app.use("/uploads", express.static(path.join(__dirname, "Uploads")));

// Test route
app.get("/test", (req, res) => res.json({ message: "Backend is running!" }));

// MongoDB connection
mongoose
  .connect(process.env.MONGO_URI || "mongodb://127.0.0.1:27017/technicianFinder", {
    useNewUrlParser: true,
    useUnifiedTopology: true,
  })
  .then(() => console.log("✅ MongoDB connected"))
  .catch((err) => console.error("❌ MongoDB connection error:", err));

app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));