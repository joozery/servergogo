const express = require("express");
const router = express.Router();

// ✅ ตัวอย่าง API Route
router.get("/", (req, res) => {
  res.send("📍 Trip API is working!");
});

module.exports = router; // ✅ ต้องใช้ module.exports