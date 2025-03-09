require("dotenv").config();
const express = require("express");
const cors = require("cors");
const cloudinary = require("cloudinary").v2;
const db = require("./db/db.js"); // ✅ โหลดฐานข้อมูล
const tripRoutes = require("./routes/tripRoutes.js");
const userRoutes = require("./routes/userRoutes.js");
const countryRoutes = require("./routes/countryRoutes.js"); // ✅ โหลด Route ประเทศ

const app = express();
const PORT = process.env.PORT || 5000; // ✅ ใช้พอร์ต 5000 หรือค่าจาก .env

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ✅ ตั้งค่า Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

// ✅ ตรวจสอบว่า route ที่เพิ่มมาเป็น middleware function ที่ถูกต้อง
app.use("/api/trips", tripRoutes);
app.use("/api/users", userRoutes);
app.use("/api/countries", countryRoutes);

// ✅ ตรวจสอบการทำงานของเซิร์ฟเวอร์
app.get("/", (req, res) => {
  res.send("✅ Server is running successfully!");
});

// ✅ Start Server
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});