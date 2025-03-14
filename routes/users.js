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
    folder: "users",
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

// ✅ 📌 3. **อัปเดตข้อมูลผู้ใช้**
router.put("/:id", upload.single("profileImage"), async (req, res) => {
  const { id } = req.params;
  const { name, email, role, password } = req.body;
  const profileImageUrl = req.file ? req.file.path : null;

  try {
    // ✅ ดึงข้อมูลผู้ใช้เก่าก่อนอัปเดต
    db.query("SELECT profile_image FROM admins WHERE id = ?", [id], async (err, result) => {
      if (err) return res.status(500).json({ error: err.message });

      const oldImageUrl = result[0]?.profile_image;

      // ✅ ลบรูปเก่าจาก Cloudinary ถ้ามี
      if (oldImageUrl && profileImageUrl) {
        const publicId = oldImageUrl.split("/").pop().split(".")[0];
        await cloudinary.uploader.destroy(`users/${publicId}`);
      }

      // ✅ เข้ารหัสรหัสผ่านใหม่ (ถ้ามี)
      const hashedPassword = password ? await bcrypt.hash(password, 10) : null;

      // ✅ อัปเดตข้อมูลในฐานข้อมูล
      db.query(
        "UPDATE admins SET name = ?, email = ?, role = ?, profile_image = COALESCE(?, profile_image), password = COALESCE(?, password) WHERE id = ?",
        [name, email, role, profileImageUrl, hashedPassword, id],
        (err, result) => {
          if (err) return res.status(500).json({ error: err.message });

          res.json({ message: "User updated successfully", profileImage: profileImageUrl });
        }
      );
    });
  } catch (error) {
    res.status(500).json({ error: "Failed to update user" });
  }
});

// ✅ 📌 4. **ลบผู้ใช้**
router.delete("/:id", async (req, res) => {
  const { id } = req.params;

  // ✅ ดึง URL รูปเก่าจากฐานข้อมูลก่อนลบ
  db.query("SELECT profile_image FROM admins WHERE id = ?", [id], async (err, result) => {
    if (err) return res.status(500).json({ error: err.message });

    const oldImageUrl = result[0]?.profile_image;

    // ✅ ลบรูปภาพจาก Cloudinary ถ้ามี
    if (oldImageUrl) {
      const publicId = oldImageUrl.split("/").pop().split(".")[0];
      await cloudinary.uploader.destroy(`users/${publicId}`);
    }

    // ✅ ลบผู้ใช้จากฐานข้อมูล
    db.query("DELETE FROM admins WHERE id = ?", [id], (err, result) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ message: "User deleted successfully" });
    });
  });
});

// ✅ 📌 3. **เข้าสู่ระบบ (LOGIN)**
router.post("/login", (req, res) => {
  const { email, password } = req.body;

  db.query("SELECT * FROM admins WHERE email = ?", [email], async (err, results) => {
    if (err) return res.status(500).json({ error: err.message });

    if (results.length === 0) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    const user = results[0];
    const passwordMatch = await bcrypt.compare(password, user.password);

    if (!passwordMatch) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    // ✅ สร้าง Token JWT
    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      process.env.JWT_SECRET || "your_secret_key",
      { expiresIn: "1h" }
    );

    res.json({ token, user });
  });
});

module.exports = router;