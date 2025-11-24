import multer from "multer";
import path from "path";
import fs from "fs";

// Make sure 'uploads' folder exists
const uploadDir = "uploads/";
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir);
}

// Storage setup
const storage = multer.diskStorage({
  destination(req, file, cb) {
    cb(null, uploadDir); // saves in /uploads
  },
  filename(req, file, cb) {
    // Avoid spaces and preserve extension
    const ext = path.extname(file.originalname);
    const name = path.basename(file.originalname, ext).replace(/\s+/g, "-");
    cb(null, `${Date.now()}-${name}${ext}`);
  },
});

// File filter - only images
const fileFilter = (req, file, cb) => {
  const allowed = /jpeg|jpg|png/;
  const extname = allowed.test(path.extname(file.originalname).toLowerCase());
  const mimetype = allowed.test(file.mimetype);

  if (extname && mimetype) {
    cb(null, true);
  } else {
    cb(new Error("Only image files (jpeg, jpg, png) are allowed"));
  }
};

// Export multer instance
const upload = multer({ storage, fileFilter });

export default upload;