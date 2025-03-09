const express = require("express");
const router = express.Router();

// ✅ ตัวอย่าง route
router.get("/", (req, res) => {
  res.send("Trips API is working!");
});

module.exports = router; // ✅ ต้องมี