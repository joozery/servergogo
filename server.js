require("dotenv").config();
const express = require("express");
const cors = require("cors");
const cloudinary = require("cloudinary").v2;
const db = require("./db/db.js"); // ✅ เชื่อมต่อฐานข้อมูล
const tripRoutes = require("./routes/tripRoutes.js");
const userRoutes = require("./routes/userRoutes.js");
const countryRoutes = require("./routes/countryRoutes.js"); // ✅ โหลด Routes ของประเทศ

const app = express();
const PORT = process.env.PORT || 5000; // ✅ ใช้ค่าจาก .env หรือ 5000

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ✅ ตั้งค่า Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

// ✅ ตั้งค่า Routes API
app.use("/api/trips", tripRoutes);
app.use("/api/users", userRoutes);
app.use("/api/countries", countryRoutes); // ✅ เพิ่ม Route ของประเทศ

// ✅ หน้าเริ่มต้นของเซิร์ฟเวอร์
app.get("/", (req, res) => {
  res.send("✅ Server is running with Cloudinary!");
});

// ✅ เริ่มต้นเซิร์ฟเวอร์
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});