import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import cloudinary from "cloudinary";
import db from "./db/db.js";
import tripRoutes from "./routes/trip.js";
import userRoutes from "./routes/user.js";
import countryRoutes from "./routes/country.js";
import partnerRoutes from "./routes/partner.js";

// ✅ โหลด environment variables
dotenv.config();

// ✅ ตั้งค่า Cloudinary
cloudinary.v2.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const app = express();
const PORT = process.env.PORT || 5055;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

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