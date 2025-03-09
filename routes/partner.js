const express = require("express");
const db = require("../db/db");
const multer = require("multer");
const { v2: cloudinary } = require("cloudinary");
const { CloudinaryStorage } = require("multer-storage-cloudinary");

const router = express.Router();

// ✅ ตั้งค่า Multer + Cloudinary
const storage = new CloudinaryStorage({
  cloudinary,
  params: {
    folder: "partners",
    allowed_formats: ["jpg", "jpeg", "png", "webp"],
  },
});
const upload = multer({ storage });

// ✅ ดึงข้อมูลพาร์ทเนอร์ทั้งหมด
router.get("/", (req, res) => {
  db.query("SELECT * FROM partners", (err, results) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(results);
  });
});

// ✅ อัปโหลดรูปไปยัง Cloudinary และบันทึกลง MySQL
router.post("/", upload.single("file"), (req, res) => {
  const { name } = req.body;
  const file = req.file;

  if (!name || !file) {
    return res.status(400).json({ error: "Brand name and logo are required" });
  }

  const imageUrl = file.path; // ✅ URL รูปจาก Cloudinary

  db.query(
    "INSERT INTO partners (name, logo) VALUES (?, ?)",
    [name, imageUrl],
    (err, dbResult) => {
      if (err) return res.status(500).json({ error: err.message });

      res.json({ id: dbResult.insertId, name, logo: imageUrl });
    }
  );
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