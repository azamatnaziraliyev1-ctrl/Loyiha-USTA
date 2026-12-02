
const express = require("express");
const db = require("../config/db");
const { auth } = require("../middleware/auth");

const router = express.Router();

// CREATE ORDER
router.post("/", auth, (req, res) => {
    try {
        const {
            master_id,
            service_id,
            title,
            description,
            address,
            phone,
            order_date
        } = req.body;

        if (!master_id || !title || !address || !phone) {
            return res.status(400).json({
                success: false,
                message: "Buyurtma ma'lumotlarini to'liq kiriting"
            });
        }

        const master = db.prepare(`
            SELECT id, user_id FROM masters
            WHERE id = ? AND available = 1
        `).get(master_id);

        if (!master) {
            return res.status(404).json({
                success: false,
                message: "Usta topilmadi yoki hozir mavjud emas"
            });
        }

        if (master.user_id === req.user.id) {
            return res.status(400).json({
                success: false,
                message: "O'zingizga buyurtma bera olmaysiz"
            });
        }

        const result = db.prepare(`
            INSERT INTO orders (
                customer_id,
                master_id,
                service_id,
                title,
                description,
                address,
                phone,
                order_date
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `).run(
            req.user.id,
            master_id,
            service_id || null,
            title,
            description || "",
            address,
            phone,
            order_date || ""
        );

        res.status(201).json({
            success: true,
            message: "Buyurtma muvaffaqiyatli yuborildi",
            orderId: result.lastInsertRowid
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Buyurtma yaratishda xatolik"
        });
    }
});

// GET MY ORDERS
router.get("/", auth, (req, res) => {
    let orders;

    if (req.user.role === "admin") {
        orders = db.prepare(`
            SELECT
                o.*,
                u.name AS customer_name,
                m_user.name AS master_name
            FROM orders o
            JOIN users u ON u.id = o.customer_id
            JOIN masters m ON m.id = o.master_id
            JOIN users m_user ON m_user.id = m.user_id
            ORDER BY o.id DESC
        `).all();

    } else if (req.user.role === "master") {
        orders = db.prepare(`
            SELECT
                o.*,
                u.name AS customer_name,
                u.phone AS customer_phone
            FROM orders o
            JOIN masters m ON m.id = o.master_id
            JOIN users u ON u.id = o.customer_id
            WHERE m.user_id = ?
            ORDER BY o.id DESC
        `).all(req.user.id);

    } else {
        orders = db.prepare(`
            SELECT
                o.*,
                u.name AS master_name
            FROM orders o
            JOIN masters m ON m.id = o.master_id
            JOIN users u ON u.id = m.user_id
            WHERE o.customer_id = ?
            ORDER BY o.id DESC
        `).all(req.user.id);
    }

    res.json({
        success: true,
        count: orders.length,
        orders
    });
});

// UPDATE ORDER STATUS
router.patch("/:id/status", auth, (req, res) => {
    const { status } = req.body;

    const allowedStatuses = [
        "pending",
        "accepted",
        "completed",
        "cancelled"
    ];

    if (!allowedStatuses.includes(status)) {
        return res.status(400).json({
            success: false,
            message: "Noto'g'ri status"
        });
    }

    const order = db.prepare(`
        SELECT o.*, m.user_id AS master_user_id
        FROM orders o
        JOIN masters m ON m.id = o.master_id
        WHERE o.id = ?
    `).get(req.params.id);

    if (!order) {
        return res.status(404).json({
            success: false,
            message: "Buyurtma topilmadi"
        });
    }

    const isAdmin = req.user.role === "admin";
    const isMaster = order.master_user_id === req.user.id;
    const isCustomer = order.customer_id === req.user.id;

    if (!isAdmin && !isMaster && !isCustomer) {
        return res.status(403).json({
            success: false,
            message: "Bu buyurtmani boshqarishga ruxsat yo'q"
        });
    }

    if (isCustomer && !isAdmin && status !== "cancelled") {
        return res.status(403).json({
            success: false,
            message: "Mijoz faqat buyurtmani bekor qilishi mumkin"
        });
    }

    if (isMaster && !isAdmin && !["accepted", "completed", "cancelled"].includes(status)) {
        return res.status(403).json({
            success: false,
            message: "Usta bu statusni belgilay olmaydi"
        });
    }

    if (order.status === "completed" || order.status === "cancelled") {
        return res.status(400).json({
            success: false,
            message: "Buyurtma allaqachon yakunlangan"
        });
    }

    db.prepare(`
        UPDATE orders SET status = ? WHERE id = ?
    `).run(status, req.params.id);

    res.json({
        success: true,
        message: "Buyurtma statusi yangilandi"
    });
});

// DELETE ORDER - ADMIN ONLY
router.delete("/:id", auth, (req, res) => {
    if (req.user.role !== "admin") {
        return res.status(403).json({
            success: false,
            message: "Faqat administrator o'chira oladi"
        });
    }

    const result = db.prepare(
        "DELETE FROM orders WHERE id = ?"
    ).run(req.params.id);

    if (!result.changes) {
        return res.status(404).json({
            success: false,
            message: "Buyurtma topilmadi"
        });
    }

    res.json({
        success: true,
        message: "Buyurtma o'chirildi"
    });
});

module.exports = router;
