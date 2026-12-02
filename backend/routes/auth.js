
const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const db = require("../config/db");
const { auth } = require("../middleware/auth");

const router = express.Router();

function createToken(user) {
    return jwt.sign(
        {
            id: user.id,
            email: user.email,
            role: user.role
        },
        process.env.JWT_SECRET,
        { expiresIn: "7d" }
    );
}

// REGISTER
router.post("/register", (req, res) => {
    try {
        const { name, email, password, phone, role } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({
                success: false,
                message: "Barcha kerakli maydonlarni to'ldiring"
            });
        }

        if (password.length < 6) {
            return res.status(400).json({
                success: false,
                message: "Parol kamida 6 ta belgidan iborat bo'lsin"
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        if (User.findByEmail(normalizedEmail)) {
            return res.status(409).json({
                success: false,
                message: "Bu email avval ro'yxatdan o'tgan"
            });
        }

        const safeRole = role === "master" ? "master" : "customer";
        const hashedPassword = bcrypt.hashSync(password, 12);

        const user = User.create({
            name: name.trim(),
            email: normalizedEmail,
            password: hashedPassword,
            phone: phone || "",
            role: safeRole
        });

        if (safeRole === "master") {
            db.prepare(`
                INSERT INTO masters (user_id, profession)
                VALUES (?, ?)
            `).run(user.id, "Yangi usta");
        }

        const token = createToken(user);

        res.status(201).json({
            success: true,
            message: "Muvaffaqiyatli ro'yxatdan o'tdingiz",
            token,
            user
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Server xatosi"
        });
    }
});

// LOGIN
router.post("/login", (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: "Email va parolni kiriting"
            });
        }

        const user = User.findByEmail(email.trim().toLowerCase());

        if (!user || !bcrypt.compareSync(password, user.password)) {
            return res.status(401).json({
                success: false,
                message: "Email yoki parol noto'g'ri"
            });
        }

        const token = createToken(user);
        const safeUser = User.findById(user.id);

        res.json({
            success: true,
            message: "Xush kelibsiz!",
            token,
            user: safeUser
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Server xatosi"
        });
    }
});

// CURRENT USER
router.get("/me", auth, (req, res) => {
    const user = User.findById(req.user.id);

    if (!user) {
        return res.status(404).json({
            success: false,
            message: "Foydalanuvchi topilmadi"
        });
    }

    res.json({
        success: true,
        user
    });
});

// UPDATE PROFILE
router.put("/profile", auth, (req, res) => {
    const { name, phone } = req.body;

    if (!name || !name.trim()) {
        return res.status(400).json({
            success: false,
            message: "Ismni kiriting"
        });
    }

    db.prepare(`
        UPDATE users SET name = ?, phone = ?
        WHERE id = ?
    `).run(name.trim(), phone || "", req.user.id);

    res.json({
        success: true,
        message: "Profil yangilandi",
        user: User.findById(req.user.id)
    });
});

module.exports = router;



const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const db = require("../config/db");
const { auth } = require("../middleware/auth");


function createToken(user) {
    return jwt.sign(
        {
            id: user.id,
            email: user.email,
            role: user.role
        },
        process.env.JWT_SECRET,
        { expiresIn: "7d" }
    );
}

// REGISTER
router.post("/register", (req, res) => {
    try {
        const { name, email, password, phone, role } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({
                success: false,
                message: "Barcha kerakli maydonlarni to'ldiring"
            });
        }

        if (password.length < 6) {
            return res.status(400).json({
                success: false,
                message: "Parol kamida 6 ta belgidan iborat bo'lsin"
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        if (User.findByEmail(normalizedEmail)) {
            return res.status(409).json({
                success: false,
                message: "Bu email avval ro'yxatdan o'tgan"
            });
        }

        const safeRole = role === "master" ? "master" : "customer";
        const hashedPassword = bcrypt.hashSync(password, 12);

        const user = User.create({
            name: name.trim(),
            email: normalizedEmail,
            password: hashedPassword,
            phone: phone || "",
            role: safeRole
        });

        if (safeRole === "master") {
            db.prepare(`
                INSERT INTO masters (user_id, profession)
                VALUES (?, ?)
            `).run(user.id, "Yangi usta");
        }

        const token = createToken(user);

        res.status(201).json({
            success: true,
            message: "Muvaffaqiyatli ro'yxatdan o'tdingiz",
            token,
            user
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Server xatosi"
        });
    }
});

// LOGIN
router.post("/login", (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: "Email va parolni kiriting"
            });
        }

        const user = User.findByEmail(email.trim().toLowerCase());

        if (!user || !bcrypt.compareSync(password, user.password)) {
            return res.status(401).json({
                success: false,
                message: "Email yoki parol noto'g'ri"
            });
        }

        const token = createToken(user);
        const safeUser = User.findById(user.id);

        res.json({
            success: true,
            message: "Xush kelibsiz!",
            token,
            user: safeUser
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Server xatosi"
        });
    }
});

// CURRENT USER
router.get("/me", auth, (req, res) => {
    const user = User.findById(req.user.id);

    if (!user) {
        return res.status(404).json({
            success: false,
            message: "Foydalanuvchi topilmadi"
        });
    }

    res.json({
        success: true,
        user
    });
});

// UPDATE PROFILE
router.put("/profile", auth, (req, res) => {
    const { name, phone } = req.body;

    if (!name || !name.trim()) {
        return res.status(400).json({
            success: false,
            message: "Ismni kiriting"
        });
    }

    db.prepare(`
        UPDATE users SET name = ?, phone = ?
        WHERE id = ?
    `).run(name.trim(), phone || "", req.user.id);

    res.json({
        success: true,
        message: "Profil yangilandi",
        user: User.findById(req.user.id)
    });
});

module.exports = router;
