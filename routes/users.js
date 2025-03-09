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
      const cloudinaryRes = await cloudinary.uploader.upload_stream(
        { folder: "users" },
        (error, result) => {
          if (error) return res.status(500).json({ error: "Image upload failed" });
          profileImageUrl = result.secure_url;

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
        }
      );
      cloudinaryRes.end(file.buffer);
    } else {
      db.query(
        "INSERT INTO admins (name, email, password, role, profile_image) VALUES (?, ?, ?, ?, ?)",
        [name, email, hashedPassword, role || "Admin", null],
        (err, result) => {
          if (err) return res.status(500).json({ error: err.message });

          res.json({
            id: result.insertId,
            name,
            email,
            role: role || "Admin",
            profileImage: null,
          });
        }
      );
    }
  } catch (error) {
    res.status(500).json({ error: "Failed to register user" });
  }
});

// ✅ 📌 3. **อัปเดตข้อมูลผู้ใช้**
router.put("/:id", upload.single("profileImage"), async (req, res) => {
  const { id } = req.params;
  const { name, email, role, password } = req.body;
  const file = req.file;

  try {
    let profileImageUrl = null;
    
    if (file) {
      // ✅ ดึง URL รูปภาพเก่าจากฐานข้อมูล
      db.query("SELECT profile_image FROM admins WHERE id = ?", [id], async (err, result) => {
        if (err) return res.status(500).json({ error: err.message });

        const oldImageUrl = result[0]?.profile_image;

        // ✅ ลบรูปภาพเก่าออกจาก Cloudinary
        if (oldImageUrl) {
          const publicId = oldImageUrl.split("/").pop().split(".")[0];
          await cloudinary.uploader.destroy(`users/${publicId}`);
        }

        // ✅ อัปโหลดรูปใหม่
        const cloudinaryRes = await cloudinary.uploader.upload_stream(
          { folder: "users" },
          (error, result) => {
            if (error) return res.status(500).json({ error: "Image upload failed" });
            profileImageUrl = result.secure_url;

            // ✅ อัปเดตข้อมูลในฐานข้อมูล
            const hashedPassword = password ? bcrypt.hashSync(password, 10) : null;

            db.query(
              "UPDATE admins SET name = ?, email = ?, role = ?, profile_image = ?, password = COALESCE(?, password) WHERE id = ?",
              [name, email, role, profileImageUrl, hashedPassword, id],
              (err, result) => {
                if (err) return res.status(500).json({ error: err.message });

                res.json({ message: "User updated successfully" });
              }
            );
          }
        );
        cloudinaryRes.end(file.buffer);
      });
    } else {
      const hashedPassword = password ? bcrypt.hashSync(password, 10) : null;

      db.query(
        "UPDATE admins SET name = ?, email = ?, role = ?, password = COALESCE(?, password) WHERE id = ?",
        [name, email, role, hashedPassword, id],
        (err, result) => {
          if (err) return res.status(500).json({ error: err.message });

          res.json({ message: "User updated successfully" });
        }
      );
    }
  } catch (error) {
    res.status(500).json({ error: "Failed to update user" });
  }
});

// ✅ 📌 4. **ลบผู้ใช้**
router.delete("/:id", (req, res) => {
  const { id } = req.params;

  // ✅ ดึง URL รูปภาพเก่าจากฐานข้อมูลก่อนลบ
  db.query("SELECT profile_image FROM admins WHERE id = ?", [id], async (err, result) => {
    if (err) return res.status(500).json({ error: err.message });

    const oldImageUrl = result[0]?.profile_image;

    // ✅ ลบรูปภาพเก่าบน Cloudinary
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

module.exports = router;