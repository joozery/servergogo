const express = require("express");
const db = require("../db/db.js");

const router = express.Router();

// ✅ ดึงข้อมูลประเทศทั้งหมด
router.get("/", (req, res) => {
  db.query("SELECT * FROM countries", (err, results) => {
    if (err) {
      console.error("Database Error:", err);
      return res.status(500).json({ error: "Internal Server Error" });
    }
    res.json(results);
  });
});

// ✅ เพิ่มประเทศพร้อม Emoji
router.post("/", (req, res) => {
  const { name, emoji } = req.body;

  if (!name || !emoji) {
    return res.status(400).json({ error: "Both name and emoji are required" });
  }

  db.query(
    "INSERT INTO countries (name, emoji) VALUES (?, ?)",
    [name, emoji],
    (err, result) => {
      if (err) {
        console.error("Insert Error:", err);
        return res.status(500).json({ error: "Failed to add country" });
      }

      res.status(201).json({ id: result.insertId, name, emoji });
    }
  );
});

// ✅ ลบประเทศ
router.delete("/:id", (req, res) => {
  const { id } = req.params;

  db.query("DELETE FROM countries WHERE id = ?", [id], (err, result) => {
    if (err) {
      console.error("Delete Error:", err);
      return res.status(500).json({ error: "Failed to delete country" });
    }

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "Country not found" });
    }

    res.json({ message: "Country deleted successfully" });
  });
});

module.exports = router; // ✅ ใช้ module.exports ให้แน่ใจว่าใช้งานกับ server.js ได้