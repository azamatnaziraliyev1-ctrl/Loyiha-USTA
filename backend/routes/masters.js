
const express = require("express");
const db = require("../config/db");
const { auth } = require("../middleware/auth");

const router = express.Router();

// GET ALL MASTERS + SEARCH + FILTER
router.get("/", (req, res) => {
    try {
        const { search, city, profession, sort } = req.query;

        let sql = `
            SELECT
                m.*,
                u.name,
                u.email,
                u.phone
            FROM masters m
            JOIN users u ON u.id = m.user_id
            WHERE 1 = 1
        `;

        const params = [];

        if (search) {
            sql += `
                AND (
                    u.name LIKE ?
                    OR m.profession LIKE ?
                    OR m.description LIKE ?
                )
            `;

            const value = `%${search}%`;
            params.push(value, value, value);
        }

        if (city) {
            sql += " AND m.city LIKE ?";
            params.push(`%${city}%`);
        }

        if (profession) {
            sql += " AND m.profession LIKE ?";
            params.push(`%${profession}%`);
        }

        if (sort === "rating") {
            sql += " ORDER BY m.rating DESC";
        } else if (sort === "price") {
            sql += " ORDER BY m.price ASC";
        } else if (sort === "experience") {
            sql += " ORDER BY m.experience DESC";
        } else {
            sql += " ORDER BY m.id DESC";
        }

        const masters = db.prepare(sql).all(...params);

        res.json({
            success: true,
            count: masters.length,
            masters
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Ustalarni yuklashda xatolik"
        });
    }
});

// GET SINGLE MASTER
router.get("/:id", (req, res) => {
    const master = db.prepare(`
        SELECT
            m.*,
            u.name,
            u.email,
            u.phone
        FROM masters m
        JOIN users u ON u.id = m.user_id
        WHERE m.id = ?
    `).get(req.params.id);

    if (!master) {
        return res.status(404).json({
            success: false,
            message: "Usta topilmadi"
        });
    }

    res.json({
        success: true,
        master
    });
});

// UPDATE MASTER PROFILE
router.put("/profile/update", auth, (req, res) => {
    const master = db.prepare(
        "SELECT * FROM masters WHERE user_id = ?"
    ).get(req.user.id);

    if (!master) {
        return res.status(404).json({
            success: false,
            message: "Usta profili topilmadi"
        });
    }

    const {
        profession,
        description,
        city,
        experience,
        price,
        image
    } = req.body;

    db.prepare(`
        UPDATE masters
        SET profession = ?,
            description = ?,
            city = ?,
            experience = ?,
            price = ?,
            image = ?
        WHERE user_id = ?
    `).run(
        profession || master.profession,
        description ?? master.description,
        city ?? master.city,
        Math.max(0, Number(experience ?? master.experience) || 0),
        Math.max(0, Number(price ?? master.price) || 0),
        image ?? master.image,
        req.user.id
    );

    res.json({
        success: true,
        message: "Usta profili yangilandi"
    });
});

// ADD FAVORITE
router.post("/:id/favorite", auth, (req, res) => {
    const masterId = Number(req.params.id);

    const master = db.prepare(
        "SELECT id FROM masters WHERE id = ?"
    ).get(masterId);

    if (!master) {
        return res.status(404).json({
            success: false,
            message: "Usta topilmadi"
        });
    }

    try {
        db.prepare(`
            INSERT INTO favorites (user_id, master_id)
            VALUES (?, ?)
        `).run(req.user.id, masterId);

        res.status(201).json({
            success: true,
            message: "Sevimlilarga qo'shildi"
        });

    } catch (error) {
        if (error.code === "SQLITE_CONSTRAINT_UNIQUE") {
            return res.status(409).json({
                success: false,
                message: "Bu usta sevimlilarda mavjud"
            });
        }

        res.status(500).json({
            success: false,
            message: "Xatolik yuz berdi"
        });
    }
});

// REMOVE FAVORITE
router.delete("/:id/favorite", auth, (req, res) => {
    db.prepare(`
        DELETE FROM favorites
        WHERE user_id = ? AND master_id = ?
    `).run(req.user.id, req.params.id);

    res.json({
        success: true,
        message: "Sevimlilardan o'chirildi"
    });
});

// GET FAVORITES
router.get("/user/favorites/list", auth, (req, res) => {
    const favorites = db.prepare(`
        SELECT
            m.*,
            u.name,
            u.phone
        FROM favorites f
        JOIN masters m ON m.id = f.master_id
        JOIN users u ON u.id = m.user_id
        WHERE f.user_id = ?
    `).all(req.user.id);

    res.json({
        success: true,
        favorites
    });
});

module.exports = router;
