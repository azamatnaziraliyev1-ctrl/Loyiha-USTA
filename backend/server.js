require("dotenv").config();

const express = require("express");
const cors = require("cors");
const path = require("path");

const app = express();

const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// API ROUTES
app.use("/api/auth", require("./routes/auth"));
app.use("/api/masters", require("./routes/masters"));
app.use("/api/services", require("./routes/services"));
app.use("/api/orders", require("./routes/orders"));

// HEALTH CHECK
app.get("/api", (req, res) => {
    res.json({
        success: true,
        message: "USTATop API ishlayapti",
        version: "1.0.0"
    });
});

// FRONTEND
app.use(express.static(path.join(__dirname, "..")));

app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "../index.html"));
});

// ERROR HANDLER
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: "Sahifa yoki API topilmadi"
    });
});

app.listen(PORT, () => {
    console.log("--------------------------------");
    console.log(" USTATop SERVER IS RUNNING");
    console.log(` http://localhost:${PORT}`);
    console.log("--------------------------------");
});