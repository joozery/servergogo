const express = require("express");
const db = require("../db/db"); // เชื่อมต่อ DB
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
    folder: "tour_days",
    allowed_formats: ["jpg", "jpeg", "png", "webp"],
  },
});
const upload = multer({ storage });

// ✅ 1. ดึงแผนทัวร์ทั้งหมดของ `tour_id`
// router.get("/:tour_id", (req, res) => {
//   const { tour_id } = req.params;
//   db.query(
//     "SELECT * FROM tour_days WHERE tour_id = ?",
//     [tour_id],
//     (err, results) => {
//       if (err) return res.status(500).json({ error: err.message });
//       res.json(results);
//     }
//   );
// });
router.get("/:tour_id", (req, res) => {
  const { tour_id } = req.params;

  const sql = `
    SELECT 
      td.id AS tour_day_id, 
      td.tour_id, 
      td.day_number, 
      td.date, 
      td.description, 
      td.images, 
      COALESCE(
        JSON_ARRAYAGG(
          JSON_OBJECT('time', ts.time, 'activity', ts.activity)
        ), 
        '[]'
      ) AS time_schedule
    FROM tour_days td
    LEFT JOIN time_schedule ts ON td.id = ts.tour_day_id
    WHERE td.tour_id = ?
    GROUP BY td.id
    ORDER BY td.day_number;
  `;

  db.query(sql, [tour_id], (err, results) => {
    if (err) return res.status(500).json({ error: err.message });

    // ✅ แปลง images ให้เป็น JSON (ถ้ามี)
    const formattedResults = results.map(row => ({
      ...row,
      images: row.images ? JSON.parse(row.images) : [],
      time_schedule: JSON.parse(row.time_schedule) // ✅ แปลง `time_schedule` เป็น JSON
    }));

    res.json(formattedResults);
  });
});


// ✅ 2. เพิ่มแผนทัวร์ใหม่ พร้อมอัปโหลดรูปภาพ
// router.post("/", upload.array("images", 5), (req, res) => {
//   const { tour_id, day_number, date, description } = req.body;

//   if (!tour_id || !day_number) {
//     return res.status(400).json({ error: "tour_id และ day_number เป็นข้อมูลที่จำเป็น" });
//   }

//   // ✅ ดึง URL ของรูปที่อัปโหลดไป Cloudinary
//   const imageUrls = req.files ? req.files.map(file => file.path) : [];

//   // ✅ เพิ่มข้อมูลลง MySQL
//   db.query(
//     `INSERT INTO tour_days (tour_id, day_number, date, description, images)
//      VALUES (?, ?, ?, ?, ?)`,
//     [tour_id, day_number, date || null, description || "", JSON.stringify(imageUrls)],
//     (err, dbResult) => {
//       if (err) return res.status(500).json({ error: err.message });

//       res.json({ id: dbResult.insertId, message: "เพิ่มแผนทัวร์สำเร็จ!" });
//     }
//   );
// });

router.post("/", upload.array("images", 5), (req, res) => {
  const { tour_id, day_number, date, location, description, time_schedule } = req.body;

  if (!tour_id || !day_number) {
    return res.status(400).json({ error: "tour_id และ day_number เป็นข้อมูลที่จำเป็น" });
  }

  // ✅ ตรวจสอบว่า `tour_id` และ `day_number` มีอยู่แล้วหรือไม่
  db.query(
    `SELECT id FROM tour_days WHERE tour_id = ? AND day_number = ?`,
    [tour_id, day_number],
    (err, results) => {
      if (err) return res.status(500).json({ error: err.message });

      if (results.length > 0) {
        return res.status(400).json({ error: "tour_id และ day_number นี้มีอยู่แล้วในระบบ" });
      }

      // ✅ ดึง URL ของรูปที่อัปโหลดไป Cloudinary
      const imageUrls = req.files ? req.files.map((file) => file.path) : [];

      // ✅ เพิ่มข้อมูลลง MySQL
      db.query(
        `INSERT INTO tour_days (tour_id, day_number, date, location, description, images)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
          tour_id,
          day_number,
          date || null,
          location,
          description || "",
          JSON.stringify(imageUrls),
        ],
        (err) => {
          if (err) return res.status(500).json({ error: err.message });

          // ✅ ค้นหา `id` ของ `tour_days` ที่เพิ่งเพิ่มไป
          db.query(
            `SELECT id FROM tour_days WHERE tour_id = ? AND day_number = ?`,
            [tour_id, day_number],
            (err, dayResult) => {
              if (err) return res.status(500).json({ error: err.message });

              if (dayResult.length === 0) {
                return res.status(400).json({ error: "ไม่พบข้อมูล tour_day_id" });
              }

              const tourDayId = dayResult[0].id; // ✅ ใช้ id ของ `tour_days`

              // ✅ เพิ่ม `time_schedule` หากมี
              if (time_schedule) {
                try {
                  const timeData = JSON.parse(time_schedule); // รับข้อมูล JSON จาก Postman
                  const values = timeData.map(({ time, activity }) => [
                    tourDayId, // ✅ ใช้ id ที่ดึงมาจากฐานข้อมูล
                    time,
                    activity,
                  ]);

                  db.query(
                    `INSERT INTO time_schedule (tour_day_id, time, activity) VALUES ?`,
                    [values],
                    (err) => {
                      if (err) return res.status(500).json({ error: err.message });
                      res.json({ id: tourDayId, message: "เพิ่มแผนทัวร์สำเร็จ!" });
                    }
                  );
                } catch (error) {
                  return res.status(400).json({ error: "รูปแบบ time_schedule ไม่ถูกต้อง" });
                }
              } else {
                res.json({ id: tourDayId, message: "เพิ่มแผนทัวร์สำเร็จ!" });
              }
            }
          );
        }
      );
    }
  );
});


// ✅ 3. อัปเดตแผนทัวร์ (รองรับอัปโหลดรูปใหม่)
// router.put("/:id", upload.array("images", 5), (req, res) => {
//   const { id } = req.params;
//   const { day_number, date, description } = req.body;

//   // ✅ ดึง URL ของรูปที่อัปโหลดไป Cloudinary
//   const imageUrls = req.files ? req.files.map(file => file.path) : [];

//   db.query(
//     `UPDATE tour_days SET
//      day_number = ?,
//      date = ?,
//      description = ?,
//      images = ?
//      WHERE id = ?`,
//     [day_number, date || null, description || "", JSON.stringify(imageUrls), id],
//     (err) => {
//       if (err) return res.status(500).json({ error: err.message });
//       res.json({ message: "อัปเดตแผนทัวร์สำเร็จ!" });
//     }
//   );
// });

router.put("/:id", upload.array("images", 5), (req, res) => {
  const { id } = req.params;
  const { day_number, date, description, time_schedule } = req.body;

  // ✅ ดึง URL ของรูปที่อัปโหลดไป Cloudinary
  const imageUrls = req.files ? req.files.map((file) => file.path) : [];

  db.query(
    `UPDATE tour_days SET 
     day_number = ?, 
     date = ?, 
     description = ?, 
     images = ?
     WHERE id = ?`,
    [
      day_number,
      date || null,
      description || "",
      JSON.stringify(imageUrls),
      id,
    ],
    (err) => {
      if (err) return res.status(500).json({ error: err.message });

      // ✅ ลบ `time_schedule` เก่าก่อนเพิ่มใหม่
      db.query(
        `DELETE FROM time_schedule WHERE tour_day_id = ?`,
        [id],
        (err) => {
          if (err) return res.status(500).json({ error: err.message });

          if (time_schedule) {
            const timeData = JSON.parse(time_schedule);
            const values = timeData.map(({ time, activity }) => [
              id,
              time,
              activity,
            ]);

            db.query(
              `INSERT INTO time_schedule (tour_day_id, time, activity) VALUES ?`,
              [values],
              (err) => {
                if (err) return res.status(500).json({ error: err.message });
                res.json({ message: "อัปเดตแผนทัวร์สำเร็จ!" });
              }
            );
          } else {
            res.json({ message: "อัปเดตแผนทัวร์สำเร็จ!" });
          }
        }
      );
    }
  );
});

// ✅ 4. ลบแผนทัวร์
router.delete("/:id", (req, res) => {
  const { id } = req.params;
  db.query("DELETE FROM tour_days WHERE id = ?", [id], (err) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ message: "ลบแผนทัวร์สำเร็จ!" });
  });
});

// ✅ เพิ่มเส้นทางหลักของ API เพื่อแสดงข้อความว่า API ทำงานได้
router.get("/", (req, res) => {
  res.json({ message: "✅ API TourDays ทำงานได้!" });
});

module.exports = router;
