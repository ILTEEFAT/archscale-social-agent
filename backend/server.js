import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import path from "path";
import mongoose from "mongoose";
import { fileURLToPath } from "url";
import { connectDB } from "./config/db.js";
import { notFound, errorHandler } from "./middleware/errorHandler.js";
import brandRoutes from "./routes/brandRoutes.js";
import planRoutes from "./routes/planRoutes.js";
import postRoutes from "./routes/postRoutes.js";
import socialV1Routes from "./routes/socialV1Routes.js";

dotenv.config();

const app = express();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true }));

// Serve uploaded logos/files statically
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// Health Check Route
app.get("/api/health", (req, res) => {
  const dbState =
    mongoose.connection.readyState === 1 ? "connected" : "disconnected";
  res.json({
    success: true,
    status: "ok",
    db: dbState,
    model: process.env.GEMINI_MODEL || "not_set",
  });
});

// Checkpoint 1 Routes
app.use("/api", brandRoutes);
app.use("/api/plans", planRoutes);
app.use("/api/posts", postRoutes);
app.use("/api/social/v1", socialV1Routes);
// Error Handlers (always last)
app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
  });
});
