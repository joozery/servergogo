const mysql = require("mysql2");

// 📌 ตั้งค่าการเชื่อมต่อ MySQL
const db = mysql.createConnection({
    host: "145.223.21.117",
    user: "debian-sys-maint",
    password: "Str0ngP@ssw0rd!",
    database: "gogo"
});

db.connect((err) => {
    if (err) throw err;
    console.log("✅ Connected to MySQL Database!");
});

module.exports = db;