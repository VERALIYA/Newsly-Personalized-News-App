
const mongoose = require("mongoose");

const savedArticleSchema = new mongoose.Schema({
    title: { type: String, required: true },
    description: { type: String, default: "" },
    url: { type: String, required: true },
    image: { type: String, default: "" },
    source: { type: String, default: "Unknown" },
    publishedAt: { type: String, default: "" },
    savedAt: { type: Date, default: Date.now }
}, { _id: true });

const readingHistorySchema = new mongoose.Schema({
    title: { type: String, required: true },
    description: { type: String, default: "" },
    url: { type: String, required: true },
    image: { type: String, default: "" },
    source: { type: String, default: "Unknown" },
    publishedAt: { type: String, default: "" },
    readAt: { type: Date, default: Date.now }
}, { _id: true });

const userSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true
    },
    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
    },
    password: {
        type: String,
        required: true
    },
    interests: {
        type: [String],
        default: ["technology"]
    },
    savedArticles: {
        type: [savedArticleSchema],
        default: []
    },
    readingHistory: {
        type: [readingHistorySchema],
        default: []
    }
}, {
    timestamps: true
});

const User = mongoose.model("User", userSchema);

module.exports = User;
