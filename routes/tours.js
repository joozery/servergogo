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
// router.get("/", async (req, res) => {
//   try {
//     const { country_id, end_year } = req.query; // ดึง query parameters

//     let query = `
//       SELECT 
//         t.id, 
//         t.tour_name, 
//         t.country_id, 
//         c.name AS country_name,
//         c.name_th AS country_name_th,
//         c.emoji AS country_emoji,
//         t.price, 
//         t.start_date, 
//         t.end_date, 
//         t.duration, 
//         t.travel_type, 
//         t.locations, 
//         t.image 
//       FROM tours t 
//       LEFT JOIN countries c ON t.country_id = c.id
//       WHERE 1=1 /* Always true, for easier conditional appending */
//     `;

//     const queryParams = []; // เก็บ query parameters สำหรับป้องกัน SQL injection

//     if (country_id) {
//       query += ` AND t.country_id = ?`;
//       queryParams.push(country_id);
//     }

//     if (end_year) {
//       query += ` AND YEAR(t.end_date) = ?`;
//       queryParams.push(end_year);
//     }

//     query += ` ORDER BY t.start_date DESC`; // เพิ่ม ORDER BY ในตอนท้าย

//     const [tours] = await db.promise().query(query, queryParams);

//     res.json({ tours });
//   } catch (error) {
//     res.status(500).json({ error: error.message });
//   }
// });
router.get("/", async (req, res) => {
  try {
    const { country_id, start_year, end_year } = req.body; // ดึง query parameters

    let query = `
      SELECT 
        t.id, 
        t.tour_name, 
        t.country_id, 
        c.name AS country_name,
        c.name_th AS country_name_th,
        c.emoji AS country_emoji,
        t.price, 
        t.start_date, 
        t.end_date, 
        t.duration, 
        t.travel_type, 
        t.locations, 
        t.image 
      FROM tours t 
      LEFT JOIN countries c ON t.country_id = c.id
      WHERE 1=1 /* Always true, for easier conditional appending */
    `;

    const queryParams = []; // เก็บ query parameters สำหรับป้องกัน SQL injection

    if (country_id) {
      query += ` AND t.country_id = ?`;
      queryParams.push(country_id);
    }

    if (start_year) {
      query += ` AND YEAR(t.start_date) = ?`;
      queryParams.push(start_year);
    }

    if (end_year) {
      query += ` AND YEAR(t.end_date) = ?`;
      queryParams.push(end_year);
    }

    query += ` ORDER BY t.start_date DESC`; // เพิ่ม ORDER BY ในตอนท้าย

    const [tours] = await db.promise().query(query, queryParams);

    res.json({ tours });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

//post ไว้ค้นหาส่ง body
router.post("/", async (req, res) => {
  try {
    const { country_id, start_year, end_year } = req.body; // ดึง query parameters

    let query = `
      SELECT 
        t.id, 
        t.tour_name, 
        t.country_id, 
        c.name AS country_name,
        c.name_th AS country_name_th,
        c.emoji AS country_emoji,
        t.price, 
        t.start_date, 
        t.end_date, 
        t.duration, 
        t.travel_type, 
        t.locations, 
        t.image 
      FROM tours t 
      LEFT JOIN countries c ON t.country_id = c.id
      WHERE 1=1 /* Always true, for easier conditional appending */
    `;

    const queryParams = []; // เก็บ query parameters สำหรับป้องกัน SQL injection

    if (country_id) {
      query += ` AND t.country_id = ?`;
      queryParams.push(country_id);
    }

    if (start_year) {
      query += ` AND YEAR(t.start_date) = ?`;
      queryParams.push(start_year);
    }

    if (end_year) {
      query += ` AND YEAR(t.end_date) = ?`;
      queryParams.push(end_year);
    }

    query += ` ORDER BY t.start_date DESC`; // เพิ่ม ORDER BY ในตอนท้าย

    const [tours] = await db.promise().query(query, queryParams);

    res.json({ tours });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

//post ไว้ค้นหาส่ง body
router.post("/recommend", async (req, res) => {
  try {
    const { country_id, start_year, end_year } = req.body; // ดึง query parameters
    const today = new Date();
    const todayString = today.toISOString().split('T')[0];

    let query = `
      SELECT 
        t.id, 
        t.tour_name, 
        t.country_id, 
        c.name AS country_name,
        c.name_th AS country_name_th,
        c.emoji AS country_emoji,
        t.price, 
        t.start_date, 
        t.end_date, 
        t.duration, 
        t.travel_type, 
        t.locations, 
        t.image 
      FROM tours t 
      LEFT JOIN countries c ON t.country_id = c.id
      WHERE t.start_date >= ? /* Filter by start_date */
    `;

    const queryParams = [todayString]; // เก็บ query parameters

    if (country_id) {
      query += ` AND t.country_id = ?`;
      queryParams.push(country_id);
    }

    if (start_year) {
      query += ` AND YEAR(t.start_date) = ?`;
      queryParams.push(start_year);
    }

    if (end_year) {
      query += ` AND YEAR(t.end_date) = ?`;
      queryParams.push(end_year);
    }

    query += ` ORDER BY t.start_date ASC
               LIMIT 10;`;

    const [tours] = await db.promise().query(query, queryParams);

    res.json({ tours });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ✅ ดึงข้อมูลทัวร์แบบ id
router.get("/:tourId", async (req, res) => {
  const { tourId } = req.params;

  try {
    // // ✅ ดึงข้อมูลทัวร์
    // const [tourResults] = await db
    //   .promise()
    //   .query("SELECT * FROM tours WHERE id = ?", [tourId]);
    // if (tourResults.length === 0) {
    //   return res.status(404).json({ error: "Tour not found" });
    // }
    // const tour = tourResults[0];

    // ✅ ดึงข้อมูลทัวร์ พร้อมข้อมูลประเทศ
    const [tourResults] = await db.promise().query(
      `SELECT tours.*, countries.name AS country_name, countries.name_th AS country_name_th, countries.emoji AS country_emoji
         FROM tours
         LEFT JOIN countries ON tours.country_id = countries.id
         WHERE tours.id = ?`,
      [tourId]
    );

    if (tourResults.length === 0) {
      return res.status(404).json({ error: "Tour not found" });
    }
    const tour = tourResults[0];

    // ✅ ดึงข้อมูลวันเดินทาง
    const [tourDays] = await db
      .promise()
      .query("SELECT * FROM tour_days WHERE tour_id = ? ORDER BY day_number", [
        tourId,
      ]);

    // ✅ ดึงข้อมูลตารางเวลา และตรวจสอบ `images`
    for (let i = 0; i < tourDays.length; i++) {
      const [timeSchedules] = await db
        .promise()
        .query("SELECT * FROM time_schedule WHERE tour_day_id = ?", [
          tourDays[i].id,
        ]);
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

// router.post("/", upload.any(), async (req, res) => {
//   console.log("📸 รูปภาพที่ได้รับ:", req.files);

//   const {
//     tour_name,
//     highlight,
//     country_id,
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

//   if (!tour_name || !country_id || !price || !start_date || !end_date) {
//     return res.status(400).json({ error: "Missing required fields" });
//   }

//   try {
//     // ✅ 1. ตรวจสอบว่าได้รับ `image` หรือไม่
//     let tourImageUrl = null;

//     const tourImageFile = req.files.find((file) => file.fieldname === "image");
//     if (tourImageFile) {
//       const result = await cloudinary.uploader.upload(tourImageFile.path, {
//         folder: "tours",
//       });
//       tourImageUrl = result.secure_url;
//     } else {
//       console.log("⚠️ ไม่พบรูป `image` ใน req.files");
//     }

//     // ✅ 2. บันทึกข้อมูลทัวร์ลง MySQL
//     const tourInsertQuery = `
//       INSERT INTO tours (tour_name, highlight, country_id, price, start_date, end_date, duration, travel_type, locations, included, not_included, information, terms_conditions, image)
//       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
//     `;
//     const tourValues = [
//       tour_name,
//       highlight,
//       country_id,
//       price,
//       start_date,
//       end_date,
//       duration,
//       travel_type,
//       locations ? JSON.stringify(locations.split(",")) : null,
//       included,
//       not_included,
//       information,
//       terms_conditions,
//       tourImageUrl,
//     ];

//     const [tourResult] = await db.promise().query(tourInsertQuery, tourValues);
//     const tourId = tourResult.insertId;

//     // ✅ 3. อัปโหลดรูปไปยัง Cloudinary (วันเดินทาง)
//     const imagesByDay = {};
//     for (const file of req.files) {
//       const match = file.fieldname.match(/day_images_(\d+)/);
//       if (match) {
//         const index = match[1];
//         if (!imagesByDay[index]) imagesByDay[index] = [];

//         const result = await cloudinary.uploader.upload(file.path, {
//           folder: "tour_days",
//         });

//         imagesByDay[index].push(result.secure_url);
//       }
//     }

//     console.log("📸 รูปภาพที่อัปโหลด:", imagesByDay);

//     // ✅ 4. บันทึกข้อมูลวันเดินทาง (Tour Days)
//     for (const dayIndex in tourDays) {
//       const day = tourDays[dayIndex];

//       let existingImages = [];
//       if (typeof day.images === "string") {
//         try {
//           existingImages = JSON.parse(day.images);
//         } catch (error) {
//           console.error(
//             "❌ รูปของวันเดินทางไม่ใช่ JSON ที่ถูกต้อง:",
//             day.images
//           );
//         }
//       } else if (Array.isArray(day.images)) {
//         existingImages = day.images;
//       }

//       const imageUrls = [...existingImages, ...(imagesByDay[dayIndex] || [])];

//       // ✅ บันทึกวันเดินทาง
//       const [tourDayResult] = await db.promise().query(
//         `INSERT INTO tour_days (tour_id, day_number, date, location, description, images)
//          VALUES (?, ?, ?, ?, ?, ?)`,
//         [
//           tourId,
//           day.day_number,
//           day.date,
//           day.location,
//           day.description,
//           JSON.stringify(imageUrls),
//         ]
//       );

//       const tourDayId = tourDayResult.insertId; // ✅ ได้ tour_day_id ที่ถูกสร้างใหม่

//       // ✅ 5. บันทึกตารางเวลา (Time Schedule)
//       if (day.time_schedule && day.time_schedule.length > 0) {
//         const timeScheduleInsertQuery = `
//           INSERT INTO time_schedule (tour_id, tour_day_id, time, activity, day_number)
//           VALUES ?
//         `;
//         const timeScheduleValues = day.time_schedule.map(
//           ({ time, activity }) => [
//             tourId,
//             tourDayId,
//             time,
//             activity,
//             day.day_number,
//           ]
//         );

//         await db.promise().query(timeScheduleInsertQuery, [timeScheduleValues]);
//       }
//     }

//     res.json({ tour_id: tourId, message: "บันทึกข้อมูลสำเร็จ!" });
//   } catch (error) {
//     res.status(500).json({ error: error.message });
//   }
// });

router.post("/", upload.any(), async (req, res) => {
  console.log("📸 รูปภาพที่ได้รับ:", req.files);

  const {
    tour_name,
    highlight,
    country_id,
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

  if (!tour_name || !country_id || !price || !start_date || !end_date) {
    return res.status(400).json({ error: "Missing required fields" });
  }

  try {
    let tourImageUrl = null;
    let tourPdfUrl = null; // ✅ เก็บ URL ของ PDF ไฟล์

    // ✅ อัปโหลด `image` ไป Cloudinary (ถ้ามี)
    const tourImageFile = req.files.find((file) => file.fieldname === "image");
    if (tourImageFile) {
      const result = await cloudinary.uploader.upload(tourImageFile.path, {
        folder: "tours",
      });
      tourImageUrl = result.secure_url;
    }

    // ✅ อัปโหลด `pdf_file` ไป Cloudinary (ถ้ามี)
    const tourPdfFile = req.files.find((file) => file.fieldname === "pdf_url");
    if (tourPdfFile) {
      const pdfResult = await cloudinary.uploader.upload(tourPdfFile.path, {
        folder: "tours/pdf",
        resource_type: "raw", // 🔥 บอกให้ Cloudinary จัดเก็บเป็นไฟล์ PDF
      });
      tourPdfUrl = pdfResult.secure_url;
    }

    // ✅ 2. บันทึกข้อมูลทัวร์ลง MySQL
    const tourInsertQuery = `
      INSERT INTO tours (tour_name, highlight, country_id, price, start_date, end_date, duration, travel_type, locations, included, not_included, information, terms_conditions, image, pdf_url)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;
    const tourValues = [
      tour_name,
      highlight,
      country_id,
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
      tourImageUrl,
      tourPdfUrl, // ✅ เพิ่ม PDF URL เข้าไป
    ];

    const [tourResult] = await db.promise().query(tourInsertQuery, tourValues);
    const tourId = tourResult.insertId;

    // ✅ 3. อัปโหลดรูปไปยัง Cloudinary (วันเดินทาง)
    const imagesByDay = {};
    for (const file of req.files) {
      const match = file.fieldname.match(/day_images_(\d+)/);
      if (match) {
        const index = match[1];
        if (!imagesByDay[index]) imagesByDay[index] = [];

        const result = await cloudinary.uploader.upload(file.path, {
          folder: "tour_days",
        });

        imagesByDay[index].push(result.secure_url);
      }
    }

    console.log("📸 รูปภาพที่อัปโหลด:", imagesByDay);

    // ✅ 4. บันทึกข้อมูลวันเดินทาง (Tour Days)
    for (const dayIndex in tourDays) {
      const day = tourDays[dayIndex];

      let existingImages = [];
      if (typeof day.images === "string") {
        try {
          existingImages = JSON.parse(day.images);
        } catch (error) {
          console.error(
            "❌ รูปของวันเดินทางไม่ใช่ JSON ที่ถูกต้อง:",
            day.images
          );
        }
      } else if (Array.isArray(day.images)) {
        existingImages = day.images;
      }

      const imageUrls = [...existingImages, ...(imagesByDay[dayIndex] || [])];

      // ✅ บันทึกวันเดินทาง
      const [tourDayResult] = await db.promise().query(
        `INSERT INTO tour_days (tour_id, day_number, date, location, description, images)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
          tourId,
          day.day_number,
          day.date,
          day.location,
          day.description,
          JSON.stringify(imageUrls),
        ]
      );

      const tourDayId = tourDayResult.insertId; // ✅ ได้ tour_day_id ที่ถูกสร้างใหม่

      // ✅ 5. บันทึกตารางเวลา (Time Schedule)
      if (day.time_schedule && day.time_schedule.length > 0) {
        const timeScheduleInsertQuery = `
          INSERT INTO time_schedule (tour_id, tour_day_id, time, activity, day_number)
          VALUES ?
        `;
        const timeScheduleValues = day.time_schedule.map(
          ({ time, activity }) => [
            tourId,
            tourDayId,
            time,
            activity,
            day.day_number,
          ]
        );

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
// router.put("/:tourId", upload.any(), async (req, res) => {
//   console.log("📸 รูปภาพที่ได้รับ:", req.files);

//   const { tourId } = req.params;
//   const {
//     tour_name,
//     highlight,
//     country_id,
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

//   try {
//     // ✅ 1. ดึงข้อมูล `tour` เก่าจาก MySQL
//     const [existingTour] = await db
//       .promise()
//       .query("SELECT image FROM tours WHERE id = ?", [tourId]);
//     const oldTourImage = existingTour.length > 0 ? existingTour[0].image : null;

//     // ✅ 2. อัปโหลดรูปใหม่ (ถ้ามี)
//     let tourImageUrl = oldTourImage;
//     const tourImageFile = req.files.find((file) => file.fieldname === "image");

//     if (tourImageFile) {
//       // ⏳ อัปโหลดไป Cloudinary
//       const result = await cloudinary.uploader.upload(tourImageFile.path, {
//         folder: "tours",
//       });
//       tourImageUrl = result.secure_url;

//       // ✅ ลบรูปเก่าออกจาก Cloudinary ถ้ามี
//       if (oldTourImage) {
//         const publicId = oldTourImage.split("/").pop().split(".")[0];
//         await cloudinary.uploader.destroy(`tours/${publicId}`);
//       }
//     }

//     // ✅ 3. อัปเดตข้อมูลทัวร์
//     const updateTourQuery = `
//       UPDATE tours
//       SET tour_name = ?, highlight = ?, country_id = ?, price = ?, start_date = ?, end_date = ?, duration = ?, travel_type = ?, locations = ?, included = ?, not_included = ?, information = ?, terms_conditions = ?, image = ?
//       WHERE id = ?
//     `;
//     const updateTourValues = [
//       tour_name,
//       highlight,
//       country_id,
//       price,
//       start_date,
//       end_date,
//       duration,
//       travel_type,
//       locations ? JSON.stringify(locations.split(",")) : null,
//       included,
//       not_included,
//       information,
//       terms_conditions,
//       tourImageUrl,
//       tourId,
//     ];
//     await db.promise().query(updateTourQuery, updateTourValues);

//     // ✅ 4. อัปโหลดรูปใหม่ของวันเดินทางไปยัง Cloudinary
//     const imagesByDay = {};
//     for (const file of req.files) {
//       const match = file.fieldname.match(/day_images_(\d+)/);
//       if (match) {
//         const index = match[1];
//         if (!imagesByDay[index]) imagesByDay[index] = [];

//         const result = await cloudinary.uploader.upload(file.path, {
//           folder: "tour_days",
//         });

//         imagesByDay[index].push(result.secure_url);
//       }
//     }

//     console.log("📸 รูปภาพวันเดินทางที่อัปโหลดใหม่:", imagesByDay);

//     // ✅ 5. อัปเดตข้อมูลวันเดินทาง (`tour_days`)
//     for (const dayIndex in tourDays) {
//       const day = tourDays[dayIndex];

//       // ✅ ถ้า `day.images` เป็น String → แปลงเป็น Array
//       if (typeof day.images === "string") {
//         try {
//           day.images = JSON.parse(day.images);
//         } catch (error) {
//           console.error(
//             "❌ รูปของวันเดินทางไม่ใช่ JSON ที่ถูกต้อง:",
//             day.images
//           );
//         }
//       }

//       // ✅ รวมรูปเดิม + รูปใหม่จาก Cloudinary
//       const imageUrls = [
//         ...(day.images || []),
//         ...(imagesByDay[dayIndex] || []),
//       ];

//       if (day.id) {
//         // ✅ อัปเดตวันเดินทางถ้ามีอยู่แล้ว
//         await db
//           .promise()
//           .query(
//             `UPDATE tour_days SET day_number = ?, date = ?, location = ?, description = ?, images = ? WHERE id = ?`,
//             [
//               day.day_number,
//               day.date,
//               day.location,
//               day.description,
//               JSON.stringify(imageUrls),
//               day.id,
//             ]
//           );
//       } else {
//         // ✅ เพิ่มวันเดินทางใหม่ถ้ายังไม่มี
//         const [tourDayResult] = await db.promise().query(
//           `INSERT INTO tour_days (tour_id, day_number, date, location, description, images)
//            VALUES (?, ?, ?, ?, ?, ?)`,
//           [
//             tourId,
//             day.day_number,
//             day.date,
//             day.location,
//             day.description,
//             JSON.stringify(imageUrls),
//           ]
//         );

//         day.id = tourDayResult.insertId;
//       }

//       // ✅ 6. อัปเดตตารางเวลา (`time_schedule`)
//       if (day.time_schedule && day.time_schedule.length > 0) {
//         // ✅ ลบข้อมูล `time_schedule` เก่าก่อน
//         await db
//           .promise()
//           .query("DELETE FROM time_schedule WHERE tour_day_id = ?", [day.id]);

//         // ✅ เพิ่มข้อมูลใหม่
//         const timeScheduleInsertQuery = `
//           INSERT INTO time_schedule (tour_id, tour_day_id, time, activity, day_number)
//           VALUES ?
//         `;
//         const timeScheduleValues = day.time_schedule.map(
//           ({ time, activity }) => [
//             tourId,
//             day.id,
//             time,
//             activity,
//             day.day_number,
//           ]
//         );

//         await db.promise().query(timeScheduleInsertQuery, [timeScheduleValues]);
//       }
//     }

//     res.json({ message: "อัปเดตข้อมูลสำเร็จ!" });
//   } catch (error) {
//     res.status(500).json({ error: error.message });
//   }
// });
router.put("/:tourId", upload.any(), async (req, res) => {
  const { tourId } = req.params;

  const {
    tour_name,
    highlight,
    country_id,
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
    pdf_url, // ✅ รับค่า pdf_url มาตรวจสอบว่าต้องลบหรือไม่
  } = req.body;

  const tourDays = JSON.parse(req.body.tour_days || "[]");

  if (!tour_name || !country_id || !price || !start_date || !end_date) {
    return res.status(400).json({ error: "Missing required fields" });
  }

  try {
    // ✅ ดึงข้อมูลเก่าของทัวร์
    const [existingTour] = await db
      .promise()
      .query("SELECT image, pdf_url FROM tours WHERE id = ?", [tourId]);
    if (existingTour.length === 0) {
      return res.status(404).json({ error: "Tour not found" });
    }

    let tourImageUrl = existingTour[0].image; // ✅ ใช้รูปเก่าเป็นค่าเริ่มต้น
    let tourPdfUrl = existingTour[0].pdf_url; // ✅ ใช้ PDF เก่าเป็นค่าเริ่มต้น

    // ✅ อัปโหลดรูปใหม่ (ถ้ามี)
    const tourImageFile = req.files.find((file) => file.fieldname === "image");
    if (tourImageFile) {
      const result = await cloudinary.uploader.upload(tourImageFile.path, {
        folder: "tours",
      });
      tourImageUrl = result.secure_url;

      // ✅ ลบรูปเก่าออกจาก Cloudinary (ถ้ามี)
      if (existingTour[0].image) {
        const publicId = existingTour[0].image.split("/").pop().split(".")[0];
        await cloudinary.uploader.destroy(`tours/${publicId}`);
      }
    }

    // ✅ อัปโหลด PDF ใหม่ (ถ้ามี)
    const tourPdfFile = req.files.find((file) => file.fieldname === "pdf_url");
    if (tourPdfFile) {
      // ✅ ลบ PDF เก่าออกจาก Cloudinary (ถ้ามี)
      const pdfResult = await cloudinary.uploader.upload(tourPdfFile.path, {
        folder: "tours/pdf",
        resource_type: "raw", // 🔥 บันทึกเป็นไฟล์ PDF
      });
      tourPdfUrl = pdfResult.secure_url;

      if (existingTour[0].pdf_url) {
        const pdfPublicId = existingTour[0].pdf_url.split("/").pop().split(".")[0];
        await cloudinary.uploader.destroy(`tours/pdf/${pdfPublicId}`, { resource_type: "raw" });
      }
    }

    // ✅ ตรวจสอบว่าต้องลบ PDF หรือไม่
    if (pdf_url === "") {
      tourPdfUrl = null; // ✅ อัปเดตให้ฐานข้อมูลเป็น NULL
    } else {
      // ✅ อัปโหลด PDF ใหม่ (ถ้ามี)
      const tourPdfFile = req.files.find((file) => file.fieldname === "pdf_url");
      if (tourPdfFile) {
        // ✅ ลบ PDF เก่าจาก Cloudinary (ถ้ามี)
        if (existingTour[0].pdf_url) {
          const pdfPublicId = existingTour[0].pdf_url.split("/").pop().split(".")[0];
          await cloudinary.uploader.destroy(`tours/pdf/${pdfPublicId}`, { resource_type: "raw" });
        }

        const pdfResult = await cloudinary.uploader.upload(tourPdfFile.path, {
          folder: "tours/pdf",
          resource_type: "raw",
        });
        tourPdfUrl = pdfResult.secure_url;
      }
    }

    // ✅ อัปเดตข้อมูลทัวร์
    const updateTourQuery = `
      UPDATE tours SET tour_name = ?, highlight = ?, country_id = ?, price = ?, start_date = ?, end_date = ?, duration = ?, travel_type = ?, locations = ?, included = ?, not_included = ?, information = ?, terms_conditions = ?, image = ?, pdf_url = ?
      WHERE id = ?
    `;
    const updateTourValues = [
      tour_name,
      highlight,
      country_id,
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
      tourImageUrl,
      tourPdfUrl, // ✅ เก็บ URL PDF ใหม่ (หรือ NULL ถ้าลบออก)
      tourId,
    ];
    await db.promise().query(updateTourQuery, updateTourValues);

    // ✅ อัปโหลดรูปของวันเดินทาง (ถ้ามี)
    const imagesByDay = {};
    for (const file of req.files) {
      const match = file.fieldname.match(/day_images_(\d+)/);
      if (match) {
        const index = match[1];
        if (!imagesByDay[index]) imagesByDay[index] = [];

        const result = await cloudinary.uploader.upload(file.path, {
          folder: "tour_days",
        });

        imagesByDay[index].push(result.secure_url);
      }
    }

    console.log("📸 รูปภาพที่อัปโหลด:", imagesByDay);

    // ✅ อัปเดตข้อมูลวันเดินทาง
    for (const dayIndex in tourDays) {
      const day = tourDays[dayIndex];

      // ✅ รวมรูปเดิม + รูปใหม่จาก Cloudinary
      const imageUrls = [
        ...(day.images || []),
        ...(imagesByDay[dayIndex] || []),
      ];

      if (day.id) {
        // ✅ อัปเดตข้อมูลถ้าวันนั้นมีอยู่แล้ว
        await db.promise().query(
          `UPDATE tour_days SET day_number = ?, date = ?, location = ?, description = ?, images = ? WHERE id = ?`,
          [day.day_number, day.date, day.location, day.description, JSON.stringify(imageUrls), day.id]
        );
      } else {
        // ✅ เพิ่มข้อมูลใหม่ถ้ายังไม่มี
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

// router.put("/:tourId", upload.any(), async (req, res) => {
//   const { tourId } = req.params;

//   const {
//     tour_name,
//     highlight,
//     country_id,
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
//     pdf_url, // ✅ ค่าที่ส่งมาจากหน้าบ้าน
//   } = req.body;

//   const tourDays = JSON.parse(req.body.tour_days || "[]");

//   if (!tour_name || !country_id || !price || !start_date || !end_date) {
//     return res.status(400).json({ error: "Missing required fields" });
//   }

//   try {
//     // ✅ ดึงข้อมูลเก่าของทัวร์
//     const [existingTour] = await db
//       .promise()
//       .query("SELECT image, pdf_url FROM tours WHERE id = ?", [tourId]);

//     if (existingTour.length === 0) {
//       return res.status(404).json({ error: "Tour not found" });
//     }

//     let tourImageUrl = existingTour[0].image;
//     let tourPdfUrl = existingTour[0].pdf_url;

//     // ✅ อัปโหลดรูปใหม่ (ถ้ามี)
//     const tourImageFile = req.files.find((file) => file.fieldname === "image");
//     if (tourImageFile) {
//       const result = await cloudinary.uploader.upload(tourImageFile.path, {
//         folder: "tours",
//       });
//       tourImageUrl = result.secure_url;

//       // ✅ ลบรูปเก่าออกจาก Cloudinary (ถ้ามี)
//       if (existingTour[0].image) {
//         const publicId = existingTour[0].image.split("/").pop().split(".")[0];
//         await cloudinary.uploader.destroy(`tours/${publicId}`);
//       }
//     }

//     // ✅ ถ้าหน้าบ้านส่ง `pdf_url = ""` ให้ตั้งค่าเป็น `NULL` โดยไม่ต้องลบ Cloudinary
//     if (pdf_url === "") {
//       tourPdfUrl = null; // ✅ อัปเดตให้ฐานข้อมูลเป็น NULL
//     } else {
//       // ✅ อัปโหลด PDF ใหม่ (ถ้ามี)
//       const tourPdfFile = req.files.find(
//         (file) => file.fieldname === "pdf_url"
//       );
//       if (tourPdfFile) {
//         const pdfResult = await cloudinary.uploader.upload(tourPdfFile.path, {
//           folder: "tours/pdf",
//           resource_type: "raw",
//         });
//         tourPdfUrl = pdfResult.secure_url; // ✅ ใช้ URL ใหม่จาก Cloudinary
//       }
//     }

//     // ✅ อัปเดตข้อมูลทัวร์
//     const updateTourQuery = `
//       UPDATE tours 
//       SET 
//         tour_name = ?, highlight = ?, country_id = ?, price = ?, start_date = ?, 
//         end_date = ?, duration = ?, travel_type = ?, locations = ?, included = ?, 
//         not_included = ?, information = ?, terms_conditions = ?, image = ?, 
//         pdf_url = ? 
//       WHERE id = ?
//     `;

//     const updateTourValues = [
//       tour_name,
//       highlight,
//       country_id,
//       price,
//       start_date,
//       end_date,
//       duration,
//       travel_type,
//       locations ? JSON.stringify(locations.split(",")) : null,
//       included,
//       not_included,
//       information,
//       terms_conditions,
//       tourImageUrl,
//       tourPdfUrl, // ✅ เก็บ URL PDF ใหม่ หรือ NULL ถ้าต้องลบออก
//       tourId,
//     ];

//     if (tourPdfUrl) {
//       updateTourValues.push(tourPdfUrl); // ✅ ถ้ามี PDF ให้เพิ่มเข้าไปในค่าอัปเดต
//     }
//     updateTourValues.push(tourId);

//     await db.promise().query(updateTourQuery, updateTourValues);

//     res.json({ message: "อัปเดตข้อมูลสำเร็จ!" });
//   } catch (error) {
//     res.status(500).json({ error: error.message });
//   }
// });

module.exports = router;
