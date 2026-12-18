
const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");

require("dotenv").config({ path: __dirname + "/.env" });

const app = express();

const PORT = process.env.PORT || 5000;

// MIDDLEWARE
app.use(cors({
    origin: process.env.FRONTEND_URL || true
}));

app.use(express.json({ limit: "10kb" }));

// AUTH ROUTES
const authRoutes = require("./routes/auth");
app.use("/api/auth", authRoutes);

// HOME / HEALTH CHECK
app.get("/", (req, res) => {
    res.json({
        message: "Newsly Backend is running successfully!",
        status: "OK"
    });
});

// FETCH CATEGORY-WISE NEWS
app.get("/api/news", async (req, res) => {
    try {
        const allowedCategories = [
            "technology",
            "business",
            "sports",
            "entertainment",
            "science",
            "health"
        ];

        const requestedCategory = req.query.category || "technology";

        const category = allowedCategories.includes(requestedCategory)
            ? requestedCategory
            : "technology";

        const url =
            `https://newsapi.org/v2/top-headlines?country=us&category=${category}&apiKey=${process.env.NEWS_API_KEY}`;

        const response = await fetch(url);
        const data = await response.json();

        if (!response.ok) {
            return res.status(response.status).json(data);
        }

        res.json(data);

    } catch (error) {
        console.error("Fetch news error:", error);

        res.status(500).json({
            message: "Failed to fetch news."
        });
    }
});

// SEARCH NEWS
app.get("/api/news/search", async (req, res) => {
    try {
        const query = req.query.q;

        if (!query || !query.trim()) {
            return res.status(400).json({
                message: "Search query is required."
            });
        }

        const url =
            `https://newsapi.org/v2/everything?q=${encodeURIComponent(query)}&language=en&sortBy=publishedAt&apiKey=${process.env.NEWS_API_KEY}`;

        const response = await fetch(url);
        const data = await response.json();

        if (!response.ok) {
            return res.status(response.status).json(data);
        }

        res.json(data);

    } catch (error) {
        console.error("Search news error:", error);

        res.status(500).json({
            message: "Failed to search news."
        });
    }
});

// START SERVER AFTER DATABASE CONNECTION
async function startServer() {
    try {
        if (!process.env.MONGO_URI) {
            throw new Error("MONGO_URI is missing from environment variables.");
        }

        if (!process.env.JWT_SECRET) {
            throw new Error("JWT_SECRET is missing from environment variables.");
        }

        if (!process.env.NEWS_API_KEY) {
            throw new Error("NEWS_API_KEY is missing from environment variables.");
        }

        await mongoose.connect(process.env.MONGO_URI);

        console.log("MongoDB Connected Successfully!");

        app.listen(PORT, "0.0.0.0", () => {
            console.log(`Newsly server running on port ${PORT}`);
        });

    } catch (error) {
        console.error("Server startup failed:", error.message);
        process.exit(1);
    }
}

startServer();
