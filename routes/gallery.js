const express = require("express");
const db = require("../db/db");
const multer = require("multer");
const { v2: cloudinary } = require("cloudinary");
const { CloudinaryStorage } = require("multer-storage-cloudinary");

const router = express.Router();

// ✅ ตั้งค่า Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

// ✅ ตั้งค่า Multer Storage
const storage = new CloudinaryStorage({
  cloudinary,
  params: {
    folder: "gallery",
    allowed_formats: ["jpg", "jpeg", "png", "webp"],
  },
});
const upload = multer({ storage });

// ✅ 📌 1. **ดึงรูปทั้งหมด พร้อมข้อมูลหมวดหมู่**
router.get("/", (req, res) => {
  const sql = `
    SELECT g.id, g.category_id, c.name AS category_name, c.name_th AS category_name_th, c.emoji, g.title_th, g.image_url, g.created_at 
    FROM gallery g 
    JOIN countries c ON g.category_id = c.id
    ORDER BY g.created_at DESC
  `;

  db.query(sql, (err, results) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(results);
  });
});

//ไว้เรียกหน้า Details
router.get("/:id", (req, res) => {
  const { id } = req.params; // ✅ ดึงค่าจาก URL parameter

  const sql = `
    SELECT g.id, g.category_id, c.name AS category_name, c.name_th AS category_name_th, c.emoji, 
           g.title_th, g.image_url, g.created_at 
    FROM gallery g 
    JOIN countries c ON g.category_id = c.id
    WHERE g.category_id = ?
    ORDER BY g.created_at DESC
  `;

  db.query(sql, [id], (err, results) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(results);
  });
});


// ✅ 📌 2. **อัปโหลดหลายรูป พร้อมชื่อภาษาไทย**
router.post("/upload", upload.array("images", 20), (req, res) => {
  const { category_id, title_th } = req.body;

  if (!category_id || !title_th) {
    return res.status(400).json({ error: "Missing required fields: category_id or title_th" });
  }

  if (!req.files || req.files.length === 0) {
    return res.status(400).json({ error: "No images uploaded" });
  }

  const imageUrls = req.files.map((file) => file.path);
  const values = imageUrls.map((url) => [category_id, title_th, url]);

  db.query(
    "INSERT INTO gallery (category_id, title_th, image_url) VALUES ?",
    [values],
    (err, result) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ message: "Images uploaded successfully", images: imageUrls });
    }
  );
});

// ✅ 📌 3. **ลบรูปภาพ**
router.delete("/:id", (req, res) => {
  const { id } = req.params;

  db.query("SELECT image_url FROM gallery WHERE id = ?", [id], async (err, result) => {
    if (err) return res.status(500).json({ error: err.message });

    const imageUrl = result[0]?.image_url;
    if (!imageUrl) return res.status(404).json({ error: "Image not found" });

    // ✅ ลบจาก Cloudinary
    const publicId = imageUrl.split("/").pop().split(".")[0];
    await cloudinary.uploader.destroy(`gallery/${publicId}`);

    // ✅ ลบจาก MySQL
    db.query("DELETE FROM gallery WHERE id = ?", [id], (err) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ message: "Image deleted successfully" });
    });
  });
});

module.exports = router;