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
// router.get("/", (req, res) => {
//   db.query("SELECT * FROM tours", (err, results) => {
//     if (err) return res.status(500).json({ error: err.message });
//     res.json(results);
//   });
// });
router.get("/:tourId", async (req, res) => {
  const tourId = req.params.tourId;

  // try {
  //   // ✅ 1. ดึงข้อมูลทัวร์
  //   const [tourResult] = await db.promise().query("SELECT * FROM tours WHERE id = ?", [tourId]);
  //   if (tourResult.length === 0) return res.status(404).json({ error: "ไม่พบข้อมูลทัวร์" });

  //   // ✅ 2. ดึงข้อมูลวันเดินทางที่เกี่ยวข้อง
  //   const [daysResult] = await db.promise().query("SELECT * FROM tour_days WHERE tour_id = ?", [tourId]);

  //   // ✅ 3. ดึงข้อมูลตารางเวลาแต่ละวัน
  //   for (let i = 0; i < daysResult.length; i++) {
  //     const [timeSchedules] = await db.promise().query("SELECT * FROM time_schedule WHERE tour_day_id = ?", [daysResult[i].id]);
  //     daysResult[i].time_schedule = timeSchedules;
  //   }

  //   // ✅ ส่งข้อมูลกลับไปที่ Frontend
  //   res.json({ tour: tourResult[0], tour_days: daysResult });
  // } catch (error) {
  //   res.status(500).json({ error: error.message });
  // }
  try {
    // ✅ 1. ดึงข้อมูลทัวร์
    const [tourResult] = await db.promise().query("SELECT * FROM tours WHERE id = ?", [tourId]);
    if (tourResult.length === 0) return res.status(404).json({ error: "ไม่พบข้อมูลทัวร์" });

    // ✅ 2. ดึงข้อมูลวันเดินทางที่เกี่ยวข้อง
    const [daysResult] = await db.promise().query("SELECT * FROM tour_days WHERE tour_id = ?", [tourId]);

    // ✅ 3. ดึงข้อมูลตารางเวลา + รูปภาพของแต่ละวัน
    for (let i = 0; i < daysResult.length; i++) {
      const [timeSchedules] = await db.promise().query("SELECT * FROM time_schedule WHERE tour_day_id = ?", [daysResult[i].id]);
      daysResult[i].time_schedule = timeSchedules || []; // ✅ ตรวจสอบว่ามีข้อมูลหรือไม่

      // ✅ ตรวจสอบว่า images มีค่าไหม
      try {
        daysResult[i].images = daysResult[i].images ? JSON.parse(daysResult[i].images) : [];
      } catch (error) {
        daysResult[i].images = []; // ✅ ถ้า JSON.parse() พัง ให้ใช้ array ว่างแทน
      }
    }

    res.json({ tour: tourResult[0], tour_days: daysResult });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ✅ อัปโหลดรูป & PDF ไปยัง Cloudinary และบันทึกลง MySQL
// router.post(
//   "/",
//   upload.fields([{ name: "image" }, { name: "pdf_file" }]),
//   (req, res) => {
//     const {
//       tour_name,
//       country_th,
//       country_en,
//       price,
//       highlight,
//       start_date,
//       end_date,
//       duration,
//       travel_type,
//       locations,
//       included,
//       not_included,
//       information,
//       terms_conditions,
//     } = req.body;

//     if (!tour_name || !country_en || !price || !start_date || !end_date) {
//       return res.status(400).json({ error: "Missing required fields" });
//     }

//     // ✅ จัดเก็บรูปเดียว
//     const imageUrl = req.files["image"] ? req.files["image"][0].path : null;

//     // ✅ จัดเก็บ PDF ไฟล์
//     const pdfUrl = req.files["pdf_file"] ? req.files["pdf_file"][0].path : null;

//     // ✅ บันทึกข้อมูลลง MySQL
//     db.query(
//       `INSERT INTO tours (tour_name, country_th, country_en, price, image, highlight, start_date, end_date, duration, travel_type, locations, included, not_included, information, pdf_url, terms_conditions)
//      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
//       [
//         tour_name,
//         country_th,
//         country_en,
//         price,
//         imageUrl,
//         highlight,
//         start_date,
//         end_date,
//         duration,
//         travel_type,
//         locations ? JSON.stringify(locations.split(",")) : null,
//         included,
//         not_included,
//         information,
//         pdfUrl,
//         terms_conditions,
//       ],
//       (err, dbResult) => {
//         if (err) return res.status(500).json({ error: err.message });

//         res.json({
//           id: dbResult.insertId,
//           message: "Tour added successfully!",
//         });
//       }
//     );
//   }
// );
// ✅ API: เพิ่มข้อมูลทัวร์, วันเดินทาง และตารางเวลา
// router.post("/", upload.fields([{ name: "image" }, { name: "pdf_file" }]), async (req, res) => {
//   const {
//     tour_name,
//     country_th,
//     country_en,
//     price,
//     start_date,
//     end_date,
//     duration,
//     travel_type,
//     locations,
//     included,
//     not_included,
//     information,
//     terms_conditions,
//   } = req.body;

//   const tourDays = JSON.parse(req.body.tour_days || "[]"); // ✅ แปลง JSON string เป็น Object

//   if (!tour_name || !country_en || !price || !start_date || !end_date) {
//     return res.status(400).json({ error: "Missing required fields" });
//   }

//   // ✅ ดึง URL ของรูปและไฟล์ PDF
//   const imageUrl = req.files["image"] ? req.files["image"][0].path : null;
//   const pdfUrl = req.files["pdf_file"] ? req.files["pdf_file"][0].path : null;

//   try {
//     // ✅ 1. บันทึกข้อมูลทัวร์ลง MySQL
//     const tourInsertQuery = `
//       INSERT INTO tours (tour_name, country_th, country_en, price, image, start_date, end_date, duration, travel_type, locations, included, not_included, information, pdf_url, terms_conditions)
//       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
//     `;
//     const tourValues = [
//       tour_name,
//       country_th,
//       country_en,
//       price,
//       imageUrl,
//       start_date,
//       end_date,
//       duration,
//       travel_type,
//       locations ? JSON.stringify(locations.split(",")) : null,
//       included,
//       not_included,
//       information,
//       pdfUrl,
//       terms_conditions,
//     ];
    
//     const [tourResult] = await db.promise().query(tourInsertQuery, tourValues);
//     const tourId = tourResult.insertId; // ✅ ได้ tour_id ที่ถูกสร้างใหม่

//     // ✅ 2. บันทึกข้อมูลวันเดินทาง (Tour Days)
//     for (const dayIndex in tourDays) {
//       const day = tourDays[dayIndex];

//       // ✅ ดึง URL ของรูปที่อัปโหลด (สูงสุด 4 รูป)
//       const imageFiles = req.files[`day_images_${dayIndex}`] || []; // ✅ เปลี่ยนเป็น `day_images_x` (ไม่มี [])
//       const imageUrls = imageFiles.slice(0, 4).map((file) => file.path); // จำกัดที่ 4 รูป

//       const tourDayInsertQuery = `
//         INSERT INTO tour_days (tour_id, day_number, date, location, description, images)
//         VALUES (?, ?, ?, ?, ?, ?)
//       `;
//       const tourDayValues = [tourId, day.day_number, day.date, day.location, day.description, JSON.stringify(imageUrls)];

//       const [tourDayResult] = await db.promise().query(tourDayInsertQuery, tourDayValues);
//       const tourDayId = tourDayResult.insertId; // ✅ ได้ tour_day_id ที่ถูกสร้างใหม่

//       // ✅ 3. บันทึกข้อมูลตารางเวลา (Time Schedule)
//       if (day.time_schedule && day.time_schedule.length > 0) {
//         const timeScheduleInsertQuery = `
//           INSERT INTO time_schedule (tour_id, tour_day_id, time, activity, day_number)
//           VALUES ?
//         `;
//         const timeScheduleValues = day.time_schedule.map(({ time, activity }) => [
//           tourId,
//           tourDayId,
//           time,
//           activity,
//           day.day_number,
//         ]);

//         await db.promise().query(timeScheduleInsertQuery, [timeScheduleValues]);
//       }
//     }

//     res.json({ tour_id: tourId, message: "บันทึกข้อมูลสำเร็จ!" });
//   } catch (error) {
//     res.status(500).json({ error: error.message });
//   }
// });
router.post("/", upload.any(), async (req, res) => {
  console.log("📸 รูปภาพที่ได้รับ:", req.files); // ✅ Debug เช็คไฟล์ที่ถูกส่งมา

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

  // ✅ ดึง URL ของรูปและไฟล์ PDF
  const imageUrl = req.files.find((file) => file.fieldname === "image")?.path || null;
  const pdfUrl = req.files.find((file) => file.fieldname === "pdf_file")?.path || null;

  try {
    // ✅ 1. บันทึกข้อมูลทัวร์ลง MySQL
    const tourInsertQuery = `
      INSERT INTO tours (tour_name, country_th, country_en, price, image, start_date, end_date, duration, travel_type, locations, included, not_included, information, pdf_url, terms_conditions)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;
    const tourValues = [
      tour_name,
      country_th,
      country_en,
      price,
      imageUrl,
      start_date,
      end_date,
      duration,
      travel_type,
      locations ? JSON.stringify(locations.split(",")) : null,
      included,
      not_included,
      information,
      pdfUrl,
      terms_conditions,
    ];

    const [tourResult] = await db.promise().query(tourInsertQuery, tourValues);
    const tourId = tourResult.insertId; // ✅ ได้ tour_id ที่ถูกสร้างใหม่

    // ✅ 2. ดึงรูปภาพของแต่ละวันจาก `req.files`
    const imagesByDay = {};
    req.files.forEach((file) => {
      const match = file.fieldname.match(/day_images_(\d+)/); // ✅ ดึงเลข index ออกมา
      if (match) {
        const index = match[1];
        if (!imagesByDay[index]) imagesByDay[index] = [];
        imagesByDay[index].push(file.path);
      }
    });

    console.log("📸 รูปภาพแยกตามวัน:", imagesByDay); // ✅ Debug

    // ✅ 3. บันทึกข้อมูลวันเดินทาง (Tour Days)
    for (const dayIndex in tourDays) {
      const day = tourDays[dayIndex];

      // ✅ จำกัดอัปโหลดสูงสุด 4 รูป
      const imageUrls = imagesByDay[dayIndex] ? imagesByDay[dayIndex].slice(0, 4) : [];

      const tourDayInsertQuery = `
        INSERT INTO tour_days (tour_id, day_number, date, location, description, images)
        VALUES (?, ?, ?, ?, ?, ?)
      `;
      const tourDayValues = [
        tourId,
        day.day_number,
        day.date,
        day.location,
        day.description,
        JSON.stringify(imageUrls),
      ];

      const [tourDayResult] = await db.promise().query(tourDayInsertQuery, tourDayValues);
      const tourDayId = tourDayResult.insertId; // ✅ ได้ tour_day_id ที่ถูกสร้างใหม่

      // ✅ 4. บันทึกข้อมูลตารางเวลา (Time Schedule)
      if (day.time_schedule && day.time_schedule.length > 0) {
        const timeScheduleInsertQuery = `
          INSERT INTO time_schedule (tour_id, tour_day_id, time, activity, day_number)
          VALUES ?
        `;
        const timeScheduleValues = day.time_schedule.map(({ time, activity }) => [
          tourId,
          tourDayId,
          time,
          activity,
          day.day_number,
        ]);

        await db.promise().query(timeScheduleInsertQuery, [timeScheduleValues]);
      }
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
// router.put(
//   "/:id",
//   upload.fields([{ name: "image" }, { name: "pdf_file" }]),
//   (req, res) => {
//     const { id } = req.params;
//     const {
//       tour_name,
//       country_th,
//       country_en,
//       price,
//       highlight,
//       start_date,
//       end_date,
//       duration,
//       travel_type,
//       locations,
//       included,
//       not_included,
//       information,
//       terms_conditions,
//     } = req.body;

//     if (!tour_name || !country_en || !price || !start_date || !end_date) {
//       return res.status(400).json({ error: "Missing required fields" });
//     }

//     // ✅ อัปเดตแกลเลอรี่รูปภาพ (ถ้ามีอัปโหลดใหม่)
//     // const galleryUrls = req.files["gallery"]
//     //   ? req.files["gallery"].map((file) => file.path)
//     //   : null;

//     // ✅ จัดเก็บรูปเดียว
//     const imageUrl = req.files["image"] ? req.files["image"][0].path : null;

//     // ✅ อัปเดต PDF ไฟล์ (ถ้ามีอัปโหลดใหม่)
//     const pdfUrl = req.files["pdf_file"] ? req.files["pdf_file"][0].path : null;

//     // ✅ คำสั่ง SQL สำหรับอัปเดต
//     const sql = `UPDATE tours SET 
//         tour_name = ?, country_th = ?, country_en = ?, price = ?, 
//         gallery = COALESCE(?, gallery), 
//         highlight = ?, start_date = ?, end_date = ?, duration = ?, 
//         travel_type = ?, locations = ?, included = ?, 
//         not_included = ?, information = ?, 
//         pdf_url = COALESCE(?, pdf_url), 
//         terms_conditions = ? 
//       WHERE id = ?`;

//     db.query(
//       sql,
//       [
//         tour_name,
//         country_th,
//         country_en,
//         price,
//         // galleryUrls ? JSON.stringify(galleryUrls) : null,
//         imageUrl,
//         highlight,
//         start_date,
//         end_date,
//         duration,
//         travel_type,
//         locations ? JSON.stringify(locations.split(",")) : null,
//         included,
//         not_included,
//         information,
//         pdfUrl ? pdfUrl : null,
//         terms_conditions,
//         id,
//       ],
//       (err, result) => {
//         if (err) return res.status(500).json({ error: err.message });
//         res.json({ message: "Tour updated successfully!" });
//       }
//     );
//   }
// );

// router.put(
//   "/:id",
//   upload.fields([{ name: "image" }, { name: "pdf_file" }]),
//   (req, res) => {
//     const { id } = req.params;
//     const {
//       tour_name,
//       country_th,
//       country_en,
//       price,
//       highlight,
//       start_date,
//       end_date,
//       duration,
//       travel_type,
//       locations,
//       included,
//       not_included,
//       information,
//       terms_conditions,
//     } = req.body;

//     if (!tour_name || !country_en || !price || !start_date || !end_date) {
//       return res.status(400).json({ error: "Missing required fields" });
//     }

//     // ✅ ตรวจสอบว่ามีไฟล์อัปโหลดใหม่หรือไม่
//     const imageUrl = req.files["image"] ? req.files["image"][0].path : null;
//     const pdfUrl = req.files["pdf_file"] ? req.files["pdf_file"][0].path : null;

//     // ✅ โหลดค่าปัจจุบันจากฐานข้อมูล
//     const getExistingData = `SELECT image, pdf_url FROM tours WHERE id = ?`;
//     db.query(getExistingData, [id], (err, results) => {
//       if (err) return res.status(500).json({ error: err.message });

//       if (results.length === 0) {
//         return res.status(404).json({ error: "Tour not found" });
//       }

//       // ✅ ใช้ค่าปัจจุบันถ้าไม่มีไฟล์ใหม่
//       const existingImage = results[0].image;
//       const existingPdf = results[0].pdf_url;

//       const finalImageUrl = imageUrl || existingImage;
//       const finalPdfUrl = pdfUrl || existingPdf;

//       // ✅ คำสั่ง SQL สำหรับอัปเดต
//       const sql = `
//         UPDATE tours SET 
//           tour_name = ?, country_th = ?, country_en = ?, price = ?, 
//           image = ?, 
//           highlight = ?, start_date = ?, end_date = ?, duration = ?, 
//           travel_type = ?, locations = ?, included = ?, 
//           not_included = ?, information = ?, 
//           pdf_url = ?, 
//           terms_conditions = ? 
//         WHERE id = ?`;

//       db.query(
//         sql,
//         [
//           tour_name,
//           country_th,
//           country_en,
//           price,
//           finalImageUrl, // ✅ ใช้ไฟล์ใหม่ หรือค่าเดิม
//           highlight,
//           start_date,
//           end_date,
//           duration,
//           travel_type,
//           locations ? JSON.stringify(locations.split(",")) : null,
//           included,
//           not_included,
//           information,
//           finalPdfUrl, // ✅ ใช้ไฟล์ใหม่ หรือค่าเดิม
//           terms_conditions,
//           id,
//         ],
//         (err, result) => {
//           if (err) return res.status(500).json({ error: err.message });
//           res.json({ message: "Tour updated successfully!" });
//         }
//       );
//     });
//   }
// );
// router.put("/:tourId", upload.fields([{ name: "image" }, { name: "pdf_file" }]), async (req, res) => {
//   const tourId = req.params.tourId;
//   const {
//     tour_name,
//     country_th,
//     country_en,
//     price,
//     start_date,
//     end_date,
//     duration,
//     travel_type,
//     locations,
//     included,
//     not_included,
//     information,
//     terms_conditions,
//   } = req.body;

//   const tourDays = JSON.parse(req.body.tour_days || "[]");
//   const imageUrl = req.files["image"] ? req.files["image"][0].path : null;
//   const pdfUrl = req.files["pdf_file"] ? req.files["pdf_file"][0].path : null;

//   try {
//     // ✅ อัปเดตข้อมูลทัวร์
//     const updateTourQuery = `
//       UPDATE tours SET tour_name = ?, country_th = ?, country_en = ?, price = ?, image = ?, start_date = ?, end_date = ?, duration = ?, travel_type = ?, locations = ?, included = ?, not_included = ?, information = ?, pdf_url = ?, terms_conditions = ?
//       WHERE id = ?
//     `;
//     const updateTourValues = [
//       tour_name, country_th, country_en, price, imageUrl, start_date, end_date, duration, travel_type,
//       locations, included, not_included, information, pdfUrl, terms_conditions, tourId
//     ];
//     await db.promise().query(updateTourQuery, updateTourValues);

//     // ✅ ลบวันเดินทางเก่า และ ตารางเวลาเก่า
//     await db.promise().query("DELETE FROM time_schedule WHERE tour_id = ?", [tourId]);
//     await db.promise().query("DELETE FROM tour_days WHERE tour_id = ?", [tourId]);

//     // ✅ เพิ่มวันเดินทางใหม่
//     for (const day of tourDays) {
//       const [result] = await db.promise().query(
//         `INSERT INTO tour_days (tour_id, day_number, date, location, description) VALUES (?, ?, ?, ?, ?)`,
//         [tourId, day.day_number, day.date, day.location, day.description]
//       );

//       const tourDayId = result.insertId; // ✅ ได้ tour_day_id ใหม่

//       // ✅ เพิ่มตารางเวลาใหม่
//       if (day.time_schedule && day.time_schedule.length > 0) {
//         const timeScheduleInsertQuery = `
//           INSERT INTO time_schedule (tour_id, tour_day_id, time, activity) VALUES ?
//         `;
//         const timeScheduleValues = day.time_schedule.map(({ time, activity }) => [
//           tourId, tourDayId, time, activity
//         ]);

//         await db.promise().query(timeScheduleInsertQuery, [timeScheduleValues]);
//       }
//     }

//     res.json({ message: "อัปเดตข้อมูลสำเร็จ!" });
//   } catch (error) {
//     res.status(500).json({ error: error.message });
//   }
// });

router.put("/:tourId", upload.fields([{ name: "image" }, { name: "pdf_file" }, { name: "day_images" }]), async (req, res) => {
  const tourId = req.params.tourId;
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

  const imageUrl = req.files["image"] ? req.files["image"][0].path : null;
  const pdfUrl = req.files["pdf_file"] ? req.files["pdf_file"][0].path : null;

  try {
    // ✅ อัปเดตข้อมูลทัวร์
    const updateTourQuery = `
      UPDATE tours SET tour_name = ?, country_th = ?, country_en = ?, price = ?, image = ?, start_date = ?, end_date = ?, duration = ?, travel_type = ?, locations = ?, included = ?, not_included = ?, information = ?, pdf_url = ?, terms_conditions = ?
      WHERE id = ?
    `;
    const updateTourValues = [
      tour_name, country_th, country_en, price, imageUrl, start_date, end_date, duration, travel_type,
      locations, included, not_included, information, pdfUrl, terms_conditions, tourId
    ];
    await db.promise().query(updateTourQuery, updateTourValues);

    // ✅ ลบวันเดินทางเก่า และ ตารางเวลาเก่า
    await db.promise().query("DELETE FROM time_schedule WHERE tour_id = ?", [tourId]);
    await db.promise().query("DELETE FROM tour_days WHERE tour_id = ?", [tourId]);

    // ✅ เพิ่มวันเดินทางใหม่
    for (const dayIndex in tourDays) {
      const day = tourDays[dayIndex];

      // ✅ ดึง URL ของรูปที่อัปโหลด (สูงสุด 4 รูป)
      const imageFiles = req.files[`day_images_${dayIndex}`] || [];
      const imageUrls = imageFiles.slice(0, 4).map((file) => file.path); // จำกัดที่ 4 รูป

      const [result] = await db.promise().query(
        `INSERT INTO tour_days (tour_id, day_number, date, location, description, images) VALUES (?, ?, ?, ?, ?, ?)`,
        [tourId, day.day_number, day.date, day.location, day.description, JSON.stringify(imageUrls)]
      );

      const tourDayId = result.insertId; // ✅ ได้ tour_day_id ใหม่

      // ✅ เพิ่มตารางเวลาใหม่
      if (day.time_schedule && day.time_schedule.length > 0) {
        const timeScheduleInsertQuery = `
          INSERT INTO time_schedule (tour_id, tour_day_id, time, activity) VALUES ?
        `;
        const timeScheduleValues = day.time_schedule.map(({ time, activity }) => [
          tourId, tourDayId, time, activity
        ]);

        await db.promise().query(timeScheduleInsertQuery, [timeScheduleValues]);
      }
    }

    res.json({ message: "อัปเดตข้อมูลสำเร็จ!" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});




module.exports = router;
