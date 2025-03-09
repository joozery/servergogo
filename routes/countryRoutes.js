import express from "express";
import db from "../db/db.js";

const router = express.Router();

// ✅ ดึงข้อมูลประเทศทั้งหมด
router.get("/", (req, res) => {
  db.query("SELECT * FROM countries", (err, results) => {
    if (err) return res.status(500).json({ error: err.message });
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
      if (err) return res.status(500).json({ error: err.message });

      res.json({ id: result.insertId, name, emoji });
    }
  );
});

// ✅ ลบประเทศ
router.delete("/:id", (req, res) => {
  const { id } = req.params;
  db.query("DELETE FROM countries WHERE id = ?", [id], (err, result) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ message: "Country deleted successfully" });
  });
});

export default router;