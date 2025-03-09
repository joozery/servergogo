require("dotenv").config();
const express = require("express");
const cors = require("cors");
const cloudinary = require("cloudinary").v2;
const db = require("./db/db.js"); // ✅ เชื่อมต่อ MySQL
const partnerRoutes = require("./routes/partner"); // ✅ โหลด Routes ของ Partner Brands
const countryRoutes = require("./routes/country"); // ✅ โหลดเส้นทาง API
const userRoutes = require("./routes/users"); // ✅ ต้องเพิ่มเส้น API นี้
const galleryRoutes = require("./routes/gallery");
const tourRoutes = require("./routes/tours"); // ✅ เพิ่ม API Tours
const tourDaysRoutes = require("./routes/tourdays"); 


const app = express();
const PORT = process.env.PORT || 5060; // ✅ ใช้พอร์ตจาก Heroku หรือค่าเริ่มต้น

app.use(cors());
app.use(express.json());

// ✅ ตั้งค่า Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

// ✅ เช็คให้แน่ใจว่ามี route API
app.use("/api/partners", partnerRoutes); // ✅ API Partner
app.use("/api/countries", countryRoutes); // ✅ ใช้ API สำหรับ Country
app.use("/api/users", userRoutes); // ✅ ตรวจสอบว่ามีการเพิ่มตรงนี้
app.use("/api/gallery", galleryRoutes);
app.use("/api/tours", tourRoutes); // ✅ เพิ่ม API Tours
app.use("/api/tourdays", tourDaysRoutes); // ✅ ใช้ `/api/tourdays` แทน `/api/tour-days`


// ✅ หน้าเริ่มต้นของเซิร์ฟเวอร์
app.get("/", (req, res) => {
  res.send("✅ Server is running with Cloudinary!");
});

app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});