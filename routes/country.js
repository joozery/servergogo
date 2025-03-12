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
  const { name, name_th, emoji } = req.body;

  if (!name || !name_th || !emoji) {
    return res.status(400).json({ error: "Both name and emoji are required" });
  }

  db.query(
    "INSERT INTO countries (name,name_th, emoji) VALUES (?, ?, ?)",
    [name, name_th, emoji],
    (err, result) => {
      if (err) {
        console.error("Insert Error:", err);
        return res.status(500).json({ error: "Failed to add country" });
      }

      res.status(201).json({ id: result.insertId, name,name_th, emoji });
    }
  );
});

// ✅ อัปเดตข้อมูลประเทศ
router.put("/:id", (req, res) => {
  const { id } = req.params;
  const { name, name_th, emoji } = req.body;

  if (!name || !name_th || !emoji) {
    return res.status(400).json({ error: "Both name and emoji are required" });
  }

  // 🔹 เช็คว่ามีประเทศนี้อยู่ในฐานข้อมูลหรือไม่
  db.query("SELECT * FROM countries WHERE id = ?", [id], (err, results) => {
    if (err) {
      console.error("Database Error:", err);
      return res.status(500).json({ error: "Internal Server Error" });
    }

    if (results.length === 0) {
      return res.status(404).json({ error: "Country not found" });
    }

    // 🔹 อัปเดตข้อมูลประเทศ
    db.query(
      "UPDATE countries SET name = ?, name_th = ?, emoji = ? WHERE id = ?",
      [name, name_th, emoji, id],
      (err, result) => {
        if (err) {
          console.error("Update Error:", err);
          return res.status(500).json({ error: "Failed to update country" });
        }

        res.json({ id, name, name_th, emoji, message: "Country updated successfully" });
      }
    );
  });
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
