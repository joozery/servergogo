import express from "express";
import db from "../db/db.js";

const router = express.Router();

// ✅ ดึงข้อมูลพาร์ทเนอร์ทั้งหมด
router.get("/", (req, res) => {
  db.query("SELECT * FROM partners", (err, results) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(results);
  });
});

// ✅ เพิ่มพาร์ทเนอร์ใหม่
router.post("/", (req, res) => {
  const { name, logo_url } = req.body;
  if (!name || !logo_url) {
    return res.status(400).json({ error: "Name and logo URL are required" });
  }

  db.query(
    "INSERT INTO partners (name, logo_url) VALUES (?, ?)",
    [name, logo_url],
    (err, result) => {
      if (err) return res.status(500).json({ error: err.message });

      res.json({ id: result.insertId, name, logo_url });
    }
  );
});

// ✅ ลบพาร์ทเนอร์
router.delete("/:id", (req, res) => {
  const { id } = req.params;
  db.query("DELETE FROM partners WHERE id = ?", [id], (err, result) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ message: "Partner deleted successfully" });
  });
});

export default router;