const express = require("express");
const bcrypt = require("bcryptjs");
const multer = require("multer");
const cloudinary = require("cloudinary").v2;
const { CloudinaryStorage } = require("multer-storage-cloudinary");
const db = require("../db/db");

const router = express.Router();

// ✅ ตั้งค่า Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

// ✅ ตั้งค่า Multer Storage ให้เก็บไฟล์ไป Cloudinary โดยตรง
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
  console.log("📤 File received from frontend:", req.file); // ตรวจสอบไฟล์ที่อัปโหลดมา
  console.log("📥 Received Data:", req.body);

  if (!name || !email || !password) {
    return res.status(400).json({ error: "All fields are required" });
  }

  try {
    // ✅ เข้ารหัสรหัสผ่าน
    const hashedPassword = await bcrypt.hash(password, 10);

    // ✅ ตรวจสอบว่าไฟล์ถูกอัปโหลดไป Cloudinary แล้วหรือไม่
    const profileImageUrl = req.file ? req.file.path || req.file.url : null;
    console.log("✅ Uploaded image URL:", profileImageUrl);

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
    console.error("❌ Error during user registration:", error);
    res.status(500).json({ error: "Failed to register user" });
  }
});

// ✅ 📌 3. **อัปเดตข้อมูลผู้ใช้**
router.put("/:id", upload.single("profileImage"), async (req, res) => {
  const { id } = req.params;
  const { name, email, role, password } = req.body;
  console.log("🔄 Updating user ID:", id);

  try {
    let profileImageUrl = req.file ? req.file.path || req.file.url : null;

    // ✅ ดึง URL รูปเก่าจากฐานข้อมูล
    db.query("SELECT profile_image FROM admins WHERE id = ?", [id], async (err, result) => {
      if (err) return res.status(500).json({ error: err.message });

      const oldImageUrl = result[0]?.profile_image;
      console.log("🖼️ Old Image URL:", oldImageUrl);

      // ✅ ลบรูปเก่าออกจาก Cloudinary (ถ้ามี)
      if (oldImageUrl) {
        const publicId = oldImageUrl.split("/").pop().split(".")[0];
        console.log("🗑️ Deleting old image:", publicId);
        await cloudinary.uploader.destroy(publicId);
      }

      // ✅ อัปเดตข้อมูลในฐานข้อมูล
      const hashedPassword = password ? bcrypt.hashSync(password, 10) : null;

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
    console.error("❌ Error updating user:", error);
    res.status(500).json({ error: "Failed to update user" });
  }
});

// ✅ 📌 4. **ลบผู้ใช้**
router.delete("/:id", async (req, res) => {
  const { id } = req.params;
  console.log("🗑️ Deleting user ID:", id);

  db.query("SELECT profile_image FROM admins WHERE id = ?", [id], async (err, result) => {
    if (err) return res.status(500).json({ error: err.message });

    const oldImageUrl = result[0]?.profile_image;

    // ✅ ลบรูปจาก Cloudinary (ถ้ามี)
    if (oldImageUrl) {
      const publicId = oldImageUrl.split("/").pop().split(".")[0];
      console.log("🗑️ Deleting image from Cloudinary:", publicId);
      await cloudinary.uploader.destroy(publicId);
    }

    // ✅ ลบข้อมูลผู้ใช้จาก MySQL
    db.query("DELETE FROM admins WHERE id = ?", [id], (err, result) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ message: "User deleted successfully" });
    });
  });
});

module.exports = router;