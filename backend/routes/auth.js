
const authMiddleware = require("../middleware/authMiddleware");
const User = require("../model/user");
const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const router = express.Router();

// SIGNUP
router.post("/signup", async (req, res) => {
    try {
        const { name, email, password } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({
                message: "All fields are required"
            });
        }

        if (password.length < 8) {
            return res.status(400).json({
                message: "Password must be at least 8 characters"
            });
        }

        const existingUser = await User.findOne({
            email: email.toLowerCase().trim()
        });

        if (existingUser) {
            return res.status(409).json({
                message: "Email already registered"
            });
        }

        const hashedPassword = await bcrypt.hash(password, 12);

        const user = await User.create({
            name,
            email,
            password: hashedPassword
        });

        res.status(201).json({
            message: "Signup successful",
            user: {
                id: user._id,
                name: user.name,
                email: user.email
            }
        });

    } catch (error) {
        console.error("Signup error:", error.message);
        res.status(500).json({ message: "Signup failed" });
    }
});

// LOGIN
router.post("/login", async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                message: "Email and password are required"
            });
        }

        const user = await User.findOne({
            email: email.toLowerCase().trim()
        });

        if (!user) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        const isMatch = await bcrypt.compare(password, user.password);

        if (!isMatch) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        const token = jwt.sign(
            { userId: user._id },
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_EXPIRES_IN || "1d" }
        );

        res.json({
            message: "Login successful",
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                interests: user.interests
            }
        });

    } catch (error) {
        console.error("Login error:", error.message);
        res.status(500).json({ message: "Login failed" });
    }
});

// SAVE USER PREFERENCES
router.put("/preferences", authMiddleware, async (req, res) => {
    try {
        const { interests } = req.body;

        if (!Array.isArray(interests)) {
            return res.status(400).json({
                message: "Interests must be an array."
            });
        }

        const allowedInterests = [
            "technology", "business", "sports",
            "entertainment", "science", "health"
        ];

        const validInterests = interests.filter(interest =>
            allowedInterests.includes(interest)
        );

        if (validInterests.length !== interests.length) {
            return res.status(400).json({
                message: "Invalid interests provided."
            });
        }

        const user = await User.findByIdAndUpdate(
            req.user.userId,
            { interests: validInterests },
            { returnDocument: "after", runValidators: true }
        ).select("-password");

        if (!user) {
            return res.status(404).json({
                message: "User not found."
            });
        }

        res.json({
            message: "Preferences saved successfully!",
            interests: user.interests
        });

    } catch (error) {
        console.error("Save preferences error:", error);
        res.status(500).json({
            message: "Error saving preferences."
        });
    }
});

// GET USER PREFERENCES
router.get("/preferences", authMiddleware, async (req, res) => {
    try {
        const user = await User.findById(req.user.userId)
            .select("interests");

        if (!user) {
            return res.status(404).json({
                message: "User not found."
            });
        }

        res.json({
            interests: user.interests
        });

    } catch (error) {
        console.error("Fetch preferences error:", error);
        res.status(500).json({
            message: "Error fetching preferences."
        });
    }
});

// ADD BOOKMARK
router.post("/bookmarks", authMiddleware, async (req, res) => {
    try {
        const {
            title,
            description,
            url,
            image,
            source,
            publishedAt
        } = req.body;

        if (!title || !url) {
            return res.status(400).json({
                message: "Article title and URL are required."
            });
        }

        let articleUrl;

        try {
            articleUrl = new URL(url);
        } catch {
            return res.status(400).json({
                message: "Invalid article URL."
            });
        }

        if (!["http:", "https:"].includes(articleUrl.protocol)) {
            return res.status(400).json({
                message: "Only HTTP and HTTPS article URLs are allowed."
            });
        }

        const user = await User.findById(req.user.userId);

        if (!user) {
            return res.status(404).json({
                message: "User not found."
            });
        }

        const alreadySaved = user.savedArticles.some(
            article => article.url === articleUrl.href
        );

        if (alreadySaved) {
            return res.status(409).json({
                message: "Article already bookmarked."
            });
        }

        user.savedArticles.push({
            title,
            description: description || "",
            url: articleUrl.href,
            image: image || "",
            source: source || "Unknown",
            publishedAt: publishedAt || ""
        });

        await user.save();

        res.status(201).json({
            message: "Article bookmarked successfully!",
            bookmarks: user.savedArticles
        });

    } catch (error) {
        console.error("Add bookmark error:", error);
        res.status(500).json({
            message: "Unable to bookmark article."
        });
    }
});

// GET ALL BOOKMARKS
router.get("/bookmarks", authMiddleware, async (req, res) => {
    try {
        const user = await User.findById(req.user.userId)
            .select("savedArticles");

        if (!user) {
            return res.status(404).json({
                message: "User not found."
            });
        }

        res.json({
            bookmarks: user.savedArticles
        });

    } catch (error) {
        console.error("Fetch bookmarks error:", error);
        res.status(500).json({
            message: "Unable to fetch bookmarks."
        });
    }
});

// DELETE BOOKMARK
router.delete("/bookmarks/:articleId", authMiddleware, async (req, res) => {
    try {
        const user = await User.findById(req.user.userId);

        if (!user) {
            return res.status(404).json({
                message: "User not found."
            });
        }

        const article = user.savedArticles.id(req.params.articleId);

        if (!article) {
            return res.status(404).json({
                message: "Bookmark not found."
            });
        }

        article.deleteOne();
        await user.save();

        res.json({
            message: "Bookmark removed successfully!",
            bookmarks: user.savedArticles
        });

    } catch (error) {
        console.error("Delete bookmark error:", error);
        res.status(500).json({
            message: "Unable to remove bookmark."
        });
    }
});

// ADD ARTICLE TO READING HISTORY
router.post("/reading-history", authMiddleware, async (req, res) => {
    try {
        const {
            title,
            description,
            url,
            image,
            source,
            publishedAt
        } = req.body;

        if (!title || !url) {
            return res.status(400).json({
                message: "Article title and URL are required."
            });
        }

        let articleUrl;

        try {
            articleUrl = new URL(url);
        } catch {
            return res.status(400).json({
                message: "Invalid article URL."
            });
        }

        if (!["http:", "https:"].includes(articleUrl.protocol)) {
            return res.status(400).json({
                message: "Invalid article URL protocol."
            });
        }

        const user = await User.findById(req.user.userId);

        if (!user) {
            return res.status(404).json({
                message: "User not found."
            });
        }

        // Remove previous entry for the same article
        user.readingHistory = user.readingHistory.filter(
            article => article.url !== articleUrl.href
        );

        // Add article at the beginning
        user.readingHistory.unshift({
            title,
            description: description || "",
            url: articleUrl.href,
            image: image || "",
            source: source || "Unknown",
            publishedAt: publishedAt || "",
            readAt: new Date()
        });

        // Keep only the latest 50 articles
        user.readingHistory = user.readingHistory.slice(0, 50);

        await user.save();

        res.status(201).json({
            message: "Reading history updated successfully!",
            readingHistory: user.readingHistory
        });

    } catch (error) {
        console.error("Add reading history error:", error);
        res.status(500).json({
            message: "Unable to update reading history."
        });
    }
});

// GET READING HISTORY
router.get("/reading-history", authMiddleware, async (req, res) => {
    try {
        const user = await User.findById(req.user.userId)
            .select("readingHistory");

        if (!user) {
            return res.status(404).json({
                message: "User not found."
            });
        }

        res.json({
            readingHistory: user.readingHistory
        });

    } catch (error) {
        console.error("Fetch reading history error:", error);
        res.status(500).json({
            message: "Unable to fetch reading history."
        });
    }
});

// DELETE ARTICLE FROM READING HISTORY
router.delete("/reading-history/:articleId", authMiddleware, async (req, res) => {
    try {
        const user = await User.findById(req.user.userId);

        if (!user) {
            return res.status(404).json({
                message: "User not found."
            });
        }

        const article = user.readingHistory.id(req.params.articleId);

        if (!article) {
            return res.status(404).json({
                message: "Article not found in reading history."
            });
        }

        article.deleteOne();
        await user.save();

        res.json({
            message: "Article removed from reading history.",
            readingHistory: user.readingHistory
        });

    } catch (error) {
        console.error("Delete reading history error:", error);
        res.status(500).json({
            message: "Unable to delete reading history."
        });
    }
});

module.exports = router;
