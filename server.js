require("dotenv").config();
const express = require("express");
const cors = require("cors");
const cloudinary = require("cloudinary").v2;
const db = require("./db/db.js"); // ✅ เชื่อมต่อฐานข้อมูล
const tripRoutes = require("./routes/trip.js");
const userRoutes = require("./routes/user");
const countryRoutes = require("./routes/country.js");
const partnerRoutes = require("./routes/partner.js");

const app = express();
const PORT = process.env.PORT || 5055;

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
app.use("/api/user", userRoutes);
app.use("/api/countries", countryRoutes);
app.use("/api/partners", partnerRoutes); 


// ✅ หน้าเริ่มต้นของเซิร์ฟเวอร์
app.get("/", (req, res) => {
  res.send("✅ Server is running with Cloudinary!");
});

// ✅ เริ่มต้นเซิร์ฟเวอร์
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});