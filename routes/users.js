const express = require("express");
const bcrypt = require("bcryptjs");
const multer = require("multer");
const cloudinary = require("cloudinary").v2;
const db = require("../db/db");

const router = express.Router();

// ✅ ตั้งค่า Multer (อัปโหลดไฟล์ไปยัง Cloudinary)
const storage = multer.memoryStorage();
const upload = multer({ storage });

// ✅ ตั้งค่า Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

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
  const file = req.file;

  if (!name || !email || !password) {
    return res.status(400).json({ error: "All fields are required" });
  }

  try {
    // ✅ เข้ารหัสรหัสผ่าน
    const hashedPassword = await bcrypt.hash(password, 10);

    // ✅ อัปโหลดรูปภาพไป Cloudinary (ถ้ามี)
    let profileImageUrl = null;
    if (file) {
      const cloudinaryRes = await new Promise((resolve, reject) => {
        const uploadStream = cloudinary.uploader.upload_stream(
          { folder: "users" },
          (error, result) => (error ? reject(error) : resolve(result))
        );
        uploadStream.end(file.buffer);
      });
      profileImageUrl = cloudinaryRes.secure_url;
    }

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

// ✅ 📌 3. **อัปเดตข้อมูลผู้ใช้**
router.put("/:id", upload.single("profileImage"), async (req, res) => {
  const { id } = req.params;
  const { name, email, role } = req.body;
  const file = req.file;

  try {
    let profileImageUrl = null;
    if (file) {
      const cloudinaryRes = await new Promise((resolve, reject) => {
        const uploadStream = cloudinary.uploader.upload_stream(
          { folder: "users" },
          (error, result) => (error ? reject(error) : resolve(result))
        );
        uploadStream.end(file.buffer);
      });
      profileImageUrl = cloudinaryRes.secure_url;
    }

    db.query(
      "UPDATE admins SET name = ?, email = ?, role = ?, profile_image = COALESCE(?, profile_image) WHERE id = ?",
      [name, email, role, profileImageUrl, id],
      (err, result) => {
        if (err) return res.status(500).json({ error: err.message });

        res.json({ message: "User updated successfully" });
      }
    );
  } catch (error) {
    res.status(500).json({ error: "Failed to update user" });
  }
});

// ✅ 📌 4. **ลบผู้ใช้**
router.delete("/:id", (req, res) => {
  const { id } = req.params;
  db.query("DELETE FROM admins WHERE id = ?", [id], (err, result) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ message: "User deleted successfully" });
  });
});

module.exports = router;