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

// ✅ ตั้งค่า Multer + Cloudinary
const storage = new CloudinaryStorage({
  cloudinary,
  params: {
    folder: "tours",
    allowed_formats: ["jpg", "jpeg", "png", "webp", "pdf"],
  },
});
const upload = multer({ storage });

// ✅ ดึงข้อมูลทัวร์ทั้งหมด
router.get("/:tourId", async (req, res) => {
  const { tourId } = req.params;

  try {
    // ✅ ดึงข้อมูลทัวร์
    const [tourResults] = await db.promise().query("SELECT * FROM tours WHERE id = ?", [tourId]);
    if (tourResults.length === 0) {
      return res.status(404).json({ error: "Tour not found" });
    }
    const tour = tourResults[0];

    // ✅ ดึงข้อมูลวันเดินทาง
    const [tourDays] = await db.promise().query("SELECT * FROM tour_days WHERE tour_id = ? ORDER BY day_number", [tourId]);

    // ✅ ดึงข้อมูลตารางเวลา และตรวจสอบ `images`
    for (let i = 0; i < tourDays.length; i++) {
      const [timeSchedules] = await db.promise().query("SELECT * FROM time_schedule WHERE tour_day_id = ?", [tourDays[i].id]);
      tourDays[i].time_schedule = timeSchedules;

      // ✅ แปลง `images` เป็น Array (ถ้ายังไม่ใช่)
      if (typeof tourDays[i].images === "string") {
        try {
          tourDays[i].images = JSON.parse(tourDays[i].images); // ✅ แปลงเป็น JSON Array
        } catch (error) {
          tourDays[i].images = tourDays[i].images ? [tourDays[i].images] : []; // ✅ ถ้า error ให้ใส่เป็น Array
        }
      } else if (!Array.isArray(tourDays[i].images)) {
        tourDays[i].images = [];
      }
    }

    res.json({ tour, tour_days: tourDays });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});



// ✅ อัปโหลดรูป & PDF ไปยัง Cloudinary และบันทึกลง MySQL
router.post("/", upload.any(), async (req, res) => {
  console.log("📸 รูปภาพที่ได้รับ:", req.files);

  const {
    tour_name,
    country_th,
    country_en,
    price,
    start_date,
    end_date,
    duration,
    travel_type,
    locations,
    included,
    not_included,
    information,
    terms_conditions,
  } = req.body;

  const tourDays = JSON.parse(req.body.tour_days || "[]");

  if (!tour_name || !country_en || !price || !start_date || !end_date) {
    return res.status(400).json({ error: "Missing required fields" });
  }

  try {
    // ✅ 1. บันทึกข้อมูลทัวร์ลง MySQL
    const tourInsertQuery = `
      INSERT INTO tours (tour_name, country_th, country_en, price, start_date, end_date, duration, travel_type, locations, included, not_included, information, terms_conditions)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;
    const tourValues = [
      tour_name,
      country_th,
      country_en,
      price,
      start_date,
      end_date,
      duration,
      travel_type,
      locations ? JSON.stringify(locations.split(",")) : null,
      included,
      not_included,
      information,
      terms_conditions,
    ];

    const [tourResult] = await db.promise().query(tourInsertQuery, tourValues);
    const tourId = tourResult.insertId;

    // ✅ 2. อัปโหลดรูปไปยัง Cloudinary
    const imagesByDay = {};
    for (const file of req.files) {
      const match = file.fieldname.match(/day_images_(\d+)/);
      if (match) {
        const index = match[1];
        if (!imagesByDay[index]) imagesByDay[index] = [];

        // ⏳ อัปโหลดไป Cloudinary
        const result = await cloudinary.uploader.upload(file.path, {
          folder: "tour_days",
        });

        imagesByDay[index].push(result.secure_url); // ✅ ใช้ URL จริงจาก Cloudinary
      }
    }

    console.log("📸 รูปภาพที่อัปโหลด:", imagesByDay);

    // ✅ 3. บันทึกข้อมูลวันเดินทาง (Tour Days)
    for (const dayIndex in tourDays) {
      const day = tourDays[dayIndex];

      // ✅ รวมรูปเดิม + รูปใหม่จาก Cloudinary
      const imageUrls = [
        ...(day.images || []),
        ...(imagesByDay[dayIndex] || []),
      ];

      await db.promise().query(
        `INSERT INTO tour_days (tour_id, day_number, date, location, description, images)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [tourId, day.day_number, day.date, day.location, day.description, JSON.stringify(imageUrls)]
      );
    }

    res.json({ tour_id: tourId, message: "บันทึกข้อมูลสำเร็จ!" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});


// ✅ ลบทัวร์
router.delete("/:id", (req, res) => {
  const { id } = req.params;
  db.query("DELETE FROM tours WHERE id = ?", [id], (err, result) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ message: "Tour deleted successfully" });
  });
});

// ✅ แก้ไขข้อมูลทัวร์ (รองรับการอัปโหลดไฟล์ใหม่)
router.put("/:tourId", upload.any(), async (req, res) => {
  console.log("📸 รูปภาพที่ได้รับ:", req.files);

  const { tourId } = req.params;

  const {
    tour_name,
    country_th,
    country_en,
    price,
    start_date,
    end_date,
    duration,
    travel_type,
    locations,
    included,
    not_included,
    information,
    terms_conditions,
  } = req.body;

  const tourDays = JSON.parse(req.body.tour_days || "[]");

  if (!tour_name || !country_en || !price || !start_date || !end_date) {
    return res.status(400).json({ error: "Missing required fields" });
  }

  try {
    // ✅ 1. อัปเดตข้อมูลทัวร์หลัก
    const updateTourQuery = `
      UPDATE tours SET tour_name = ?, country_th = ?, country_en = ?, price = ?, start_date = ?, end_date = ?, duration = ?, travel_type = ?, locations = ?, included = ?, not_included = ?, information = ?, terms_conditions = ?
      WHERE id = ?
    `;
    const updateTourValues = [
      tour_name,
      country_th,
      country_en,
      price,
      start_date,
      end_date,
      duration,
      travel_type,
      locations ? JSON.stringify(locations.split(",")) : null,
      included,
      not_included,
      information,
      terms_conditions,
      tourId,
    ];
    await db.promise().query(updateTourQuery, updateTourValues);

    // ✅ 2. อัปโหลดรูปใหม่ไปยัง Cloudinary
    const imagesByDay = {};
    for (const file of req.files) {
      const match = file.fieldname.match(/day_images_(\d+)/);
      if (match) {
        const index = match[1];
        if (!imagesByDay[index]) imagesByDay[index] = [];

        // ⏳ อัปโหลดไป Cloudinary
        const result = await cloudinary.uploader.upload(file.path, {
          folder: "tour_days",
        });

        imagesByDay[index].push(result.secure_url); // ✅ ใช้ URL จริงจาก Cloudinary
      }
    }

    console.log("📸 รูปภาพที่อัปโหลด:", imagesByDay);

    // ✅ 3. อัปเดตข้อมูลวันเดินทาง (Tour Days)
    for (const dayIndex in tourDays) {
      const day = tourDays[dayIndex];

      // ✅ รวมรูปเดิม + รูปใหม่จาก Cloudinary
      const imageUrls = [
        ...(day.images || []),
        ...(imagesByDay[dayIndex] || []),
      ];

      // 🔥 เช็คว่า `tour_day_id` มีอยู่แล้วหรือยัง
      if (day.id) {
        // ✅ อัปเดตข้อมูลถ้าวันนั้นมีอยู่แล้ว
        await db.promise().query(
          `UPDATE tour_days SET day_number = ?, date = ?, location = ?, description = ?, images = ? WHERE id = ?`,
          [day.day_number, day.date, day.location, day.description, JSON.stringify(imageUrls), day.id]
        );
      } else {
        // ✅ เพิ่มข้อมูลใหม่ถ้าวันนั้นยังไม่มี
        await db.promise().query(
          `INSERT INTO tour_days (tour_id, day_number, date, location, description, images)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [tourId, day.day_number, day.date, day.location, day.description, JSON.stringify(imageUrls)]
        );
      }
    }

    res.json({ message: "อัปเดตข้อมูลสำเร็จ!" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
