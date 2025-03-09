const express = require("express");
const router = express.Router();
const db = require("../database");
const { upload } = require("../cloudinaryConfig");

// 📌 **1. ดึงรายการทัวร์ทั้งหมด**
router.get("/", async (req, res) => {
  try {
    const [tours] = await db.query("SELECT * FROM tours ORDER BY created_at DESC");
    res.json(tours);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch tours" });
  }
});

// 📌 **2. ดึงข้อมูลทัวร์ตาม ID**
router.get("/:id", async (req, res) => {
  try {
    const [tour] = await db.query("SELECT * FROM tours WHERE id = ?", [req.params.id]);
    if (tour.length === 0) {
      return res.status(404).json({ error: "Tour not found" });
    }
    res.json(tour[0]);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch tour" });
  }
});

// 📌 **3. สร้างทัวร์ใหม่ (พร้อมอัปโหลดไฟล์)**
router.post("/", upload.fields([{ name: "gallery" }, { name: "pdf_file" }]), async (req, res) => {
  try {
    const {
      tour_name,
      country_th,
      country_en,
      price,
      highlight,
      start_date,
      end_date,
      duration,
      travel_type,
      locations,
      included,
      not_included,
      information,
      terms_conditions
    } = req.body;

    const galleryUrls = req.files["gallery"]?.map((file) => file.path) || [];
    const pdfUrl = req.files["pdf_file"]?.[0]?.path || null;

    const sql = `
      INSERT INTO tours (
        tour_name, country_th, country_en, price, gallery, highlight, 
        start_date, end_date, duration, travel_type, locations, 
        included, not_included, information, pdf_url, terms_conditions
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    await db.query(sql, [
      tour_name, country_th, country_en, price, JSON.stringify(galleryUrls),
      highlight, start_date, end_date, duration, travel_type, JSON.stringify(locations),
      included, not_included, information, pdfUrl, terms_conditions
    ]);

    res.json({ success: true, message: "Tour added successfully" });

  } catch (error) {
    res.status(500).json({ error: "Failed to add tour" });
  }
});

// 📌 **4. แก้ไขข้อมูลทัวร์**
router.put("/:id", upload.fields([{ name: "gallery" }, { name: "pdf_file" }]), async (req, res) => {
  try {
    const { id } = req.params;
    const {
      tour_name, country_th, country_en, price, highlight,
      start_date, end_date, duration, travel_type, locations,
      included, not_included, information, terms_conditions
    } = req.body;

    const galleryUrls = req.files["gallery"]?.map((file) => file.path) || [];
    const pdfUrl = req.files["pdf_file"]?.[0]?.path || null;

    const sql = `
      UPDATE tours SET 
        tour_name = ?, country_th = ?, country_en = ?, price = ?, gallery = ?, 
        highlight = ?, start_date = ?, end_date = ?, duration = ?, travel_type = ?, 
        locations = ?, included = ?, not_included = ?, information = ?, 
        pdf_url = ?, terms_conditions = ? 
      WHERE id = ?
    `;

    await db.query(sql, [
      tour_name, country_th, country_en, price, JSON.stringify(galleryUrls),
      highlight, start_date, end_date, duration, travel_type, JSON.stringify(locations),
      included, not_included, information, pdfUrl, terms_conditions, id
    ]);

    res.json({ success: true, message: "Tour updated successfully" });

  } catch (error) {
    res.status(500).json({ error: "Failed to update tour" });
  }
});

// 📌 **5. ลบทัวร์**
router.delete("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    await db.query("DELETE FROM tours WHERE id = ?", [id]);
    res.json({ success: true, message: "Tour deleted successfully" });
  } catch (error) {
    res.status(500).json({ error: "Failed to delete tour" });
  }
});

module.exports = router;