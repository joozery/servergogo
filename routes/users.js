const express = require("express");
const bcrypt = require("bcryptjs");
const multer = require("multer");
const { v2: cloudinary } = require("cloudinary");
const { CloudinaryStorage } = require("multer-storage-cloudinary");
const db = require("../db/db");

const router = express.Router();

// ✅ ตั้งค่า Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

// ✅ ตั้งค่า Multer Storage ให้เก็บไฟล์ไป Cloudinary
const storage = new CloudinaryStorage({
  cloudinary,
  params: {
    folder: "users", // 📌 เปลี่ยนชื่อโฟลเดอร์ได้
    allowed_formats: ["jpg", "jpeg", "png", "webp"],
  },
});
const upload = multer({ storage });

// ✅ 📌 1. **ดึงผู้ใช้ทั้งหมด**
router.get("/", (req, res) => {
  db.query("SELECT * FROM admins", (err, results) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ admins: results });
  });
});

// ✅ 📌 2. **เพิ่มผู้ใช้ใหม่ (รองรับรูปภาพ)**
router.post("/register", upload.single("profileImage"), async (req, res) => {
  const { name, email, password, role } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ error: "All fields are required" });
  }

  try {
    // ✅ เข้ารหัสรหัสผ่าน
    const hashedPassword = await bcrypt.hash(password, 10);
    
    // ✅ ตรวจสอบว่าไฟล์ถูกอัปโหลดไป Cloudinary
    const profileImageUrl = req.file ? req.file.path : null;

    // ✅ บันทึกลง MySQL
    db.query(
      "INSERT INTO admins (name, email, password, role, profile_image) VALUES (?, ?, ?, ?, ?)",
      [name, email, hashedPassword, role || "Admin", profileImageUrl],
      (err, result) => {
        if (err) return res.status(500).json({ error: err.message });

        res.json({
          id: result.insertId,
          name,
          email,
          role: role || "Admin",
          profileImage: profileImageUrl,
        });
      }
    );
  } catch (error) {
    res.status(500).json({ error: "Failed to register user" });
  }
});

module.exports = router;