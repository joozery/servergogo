const express = require("express");
const db = require("../db/db"); // เชื่อมต่อ MySQL
const cloudinary = require("cloudinary").v2;
const multer = require("multer");

const router = express.Router();

// ✅ ตั้งค่า Multer สำหรับอัปโหลดไฟล์
const storage = multer.memoryStorage();
const upload = multer({ storage });

// ✅ ดึงข้อมูลพาร์ทเนอร์ทั้งหมด
router.get("/", (req, res) => {
  db.query("SELECT * FROM partners", (err, results) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(results);
  });
});

// ✅ อัปโหลดรูปไปยัง Cloudinary และบันทึกลงฐานข้อมูล
router.post("/", upload.single("file"), async (req, res) => {
  const { name } = req.body;
  const file = req.file;

  if (!name || !file) {
    return res.status(400).json({ error: "Brand name and logo are required" });
  }

  try {
    // ✅ อัปโหลดไปยัง Cloudinary
    const result = await cloudinary.uploader.upload_stream(
      { folder: "partners" }, // 📂 เก็บไฟล์ในโฟลเดอร์ "partners"
      async (error, cloudinaryResult) => {
        if (error) return res.status(500).json({ error: "Cloudinary Upload Failed" });

        // ✅ บันทึกลง MySQL
        db.query(
          "INSERT INTO partners (name, logo) VALUES (?, ?)",
          [name, cloudinaryResult.secure_url],
          (err, dbResult) => {
            if (err) return res.status(500).json({ error: err.message });

            res.json({ id: dbResult.insertId, name, logo: cloudinaryResult.secure_url });
          }
        );
      }
    );

    result.end(file.buffer);
  } catch (error) {
    res.status(500).json({ error: "Upload failed" });
  }
});

// ✅ ลบพาร์ทเนอร์
router.delete("/:id", (req, res) => {
  const { id } = req.params;
  db.query("DELETE FROM partners WHERE id = ?", [id], (err, result) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ message: "Partner deleted successfully" });
  });
});

module.exports = router;