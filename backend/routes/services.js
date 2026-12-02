
const express = require("express");
const db = require("../config/db");
const { auth, adminOnly } = require("../middleware/auth");

const router = express.Router();

// GET SERVICES
router.get("/", (req, res) => {
    const services = db.prepare(
        "SELECT * FROM services ORDER BY id DESC"
    ).all();

    res.json({
        success: true,
        count: services.length,
        services
    });
});

// GET SINGLE SERVICE
router.get("/:id", (req, res) => {
    const service = db.prepare(
        "SELECT * FROM services WHERE id = ?"
    ).get(req.params.id);

    if (!service) {
        return res.status(404).json({
            success: false,
            message: "Xizmat topilmadi"
        });
    }

    res.json({
        success: true,
        service
    });
});

// CREATE SERVICE - ADMIN
router.post("/", auth, adminOnly, (req, res) => {
    const { name, description, icon, image } = req.body;

    if (!name || !name.trim()) {
        return res.status(400).json({
            success: false,
            message: "Xizmat nomini kiriting"
        });
    }

    const result = db.prepare(`
        INSERT INTO services (name, description, icon, image)
        VALUES (?, ?, ?, ?)
    `).run(
        name.trim(),
        description || "",
        icon || "🔧",
        image || ""
    );

    res.status(201).json({
        success: true,
        message: "Xizmat qo'shildi",
        id: result.lastInsertRowid
    });
});

// UPDATE SERVICE - ADMIN
router.put("/:id", auth, adminOnly, (req, res) => {
    const { name, description, icon, image } = req.body;

    const result = db.prepare(`
        UPDATE services
        SET name = ?, description = ?, icon = ?, image = ?
        WHERE id = ?
    `).run(
        name,
        description || "",
        icon || "🔧",
        image || "",
        req.params.id
    );

    if (!result.changes) {
        return res.status(404).json({
            success: false,
            message: "Xizmat topilmadi"
        });
    }

    res.json({
        success: true,
        message: "Xizmat yangilandi"
    });
});

// DELETE SERVICE - ADMIN
router.delete("/:id", auth, adminOnly, (req, res) => {
    const result = db.prepare(
        "DELETE FROM services WHERE id = ?"
    ).run(req.params.id);

    if (!result.changes) {
        return res.status(404).json({
            success: false,
            message: "Xizmat topilmadi"
        });
    }

    res.json({
        success: true,
        message: "Xizmat o'chirildi"
    });
});

module.exports = router;

require("dotenv").config();

const express = require("express");
const cors = require("cors");
const bcrypt = require("bcryptjs");

const db = require("./config/db");

const authRoutes = require("./routes/auth");
const masterRoutes = require("./routes/masters");
const serviceRoutes = require("./routes/services");
const orderRoutes = require("./routes/orders");

const User = require("./models/User");

const app = express();

app.use(cors());
app.use(express.json({ limit: "5mb" }));
app.use(express.urlencoded({ extended: true }));

// DEFAULT SERVICES
const defaultServices = [
    ["Santexnik", "Suv quvurlari va sanitariya ishlari", "🚰"],
    ["Elektrik", "Elektr tarmoqlari va montaj", "⚡"],
    ["Usta quruvchi", "Qurilish va ta'mirlash", "🏗️"],
    ["Duradgor", "Yog'och va mebel ishlari", "🪚"],
    ["Bo'yoqchi", "Devor va shift bo'yash", "🎨"],
    ["Konditsioner ustasi", "Konditsioner o'rnatish va ta'mirlash", "❄️"],
    ["Maishiy texnika", "Uy texnikalarini ta'mirlash", "🔧"],
    ["Payvandchi", "Metall konstruksiya va payvandlash", "🔥"]
];

const insertService = db.prepare(`
    INSERT INTO services (name, description, icon)
    VALUES (?, ?, ?)
`);

const countServices = db.prepare(
    "SELECT COUNT(*) AS total FROM services"
).get().total;

if (countServices === 0) {
    const insertMany = db.transaction((services) => {
        for (const service of services) {
            insertService.run(...service);
        }
    });

    insertMany(defaultServices);
}

// CREATE ADMIN FROM ENV
if (process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD) {
    const existingAdmin = User.findByEmail(
        process.env.ADMIN_EMAIL.trim().toLowerCase()
    );

    if (!existingAdmin) {
        const adminPassword = bcrypt.hashSync(
            process.env.ADMIN_PASSWORD,
            12
        );

        User.create({
            name: process.env.ADMIN_NAME || "Administrator",
            email: process.env.ADMIN_EMAIL.trim().toLowerCase(),
            password: adminPassword,
            phone: "",
            role: "admin"
        });

        console.log("Admin account created");
    }
}

// HOME
app.get("/", (req, res) => {
    res.json({
        success: true,
        message: "USTATop API ishlayapti!",
        version: "1.0.0"
    });
});

// HEALTH CHECK
app.get("/api/health", (req, res) => {
    res.json({
        success: true,
        database: "connected",
        server: "running"
    });
});

// API ROUTES
app.use("/api/auth", authRoutes);
app.use("/api/masters", masterRoutes);
app.use("/api/services", serviceRoutes);
app.use("/api/orders", orderRoutes);

// 404
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: "API manzili topilmadi"
    });
});

// ERROR HANDLER
app.use((error, req, res, next) => {
    console.error(error);

    res.status(500).json({
        success: false,
        message: "Ichki server xatosi"
    });
});

// START SERVER
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log("--------------------------------");
    console.log(" USTATop BACKEND IS RUNNING");
    console.log(` http://localhost:${PORT}`);
    console.log("--------------------------------");
});
