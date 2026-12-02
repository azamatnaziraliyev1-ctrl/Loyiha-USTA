
const db = require("../config/db");

class User {
    static create({ name, email, password, phone, role = "customer" }) {
        const result = db.prepare(`
            INSERT INTO users (name, email, password, phone, role)
            VALUES (?, ?, ?, ?, ?)
        `).run(name, email, password, phone, role);

        return this.findById(result.lastInsertRowid);
    }

    static findByEmail(email) {
        return db.prepare(
            "SELECT * FROM users WHERE email = ?"
        ).get(email);
    }

    static findById(id) {
        return db.prepare(`
            SELECT id, name, email, phone, role, created_at
            FROM users WHERE id = ?
        `).get(id);
    }

    static getAll() {
        return db.prepare(`
            SELECT id, name, email, phone, role, created_at
            FROM users ORDER BY id DESC
        `).all();
    }
}

module.exports = User;
