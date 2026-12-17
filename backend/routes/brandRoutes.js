import express from "express";
import multer from "multer";
import path from "path";
import mongoose from "mongoose";
import { Brand } from "../models/Brand.js";
import { createBrandSchema } from "../schemas/zodSchemas.js";
import { parseAnalyticsFile } from "../services/analyticsParser.js";
import { analyzePastPosts } from "../services/geminiService.js";

const router = express.Router();

// Disk storage for brand logos (saved to /uploads, URL stored in MongoDB)
const logoStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, "uploads/"),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const safeName = `${Date.now()}-${Math.round(Math.random() * 1e6)}${ext}`;
    cb(null, safeName);
  },
});

const uploadLogo = multer({
  storage: logoStorage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (req, file, cb) => {
    const allowed = ["image/png", "image/jpeg", "image/webp", "image/svg+xml"];
    if (allowed.includes(file.mimetype)) return cb(null, true);
    const err = new Error(
      "Only PNG, JPG, WEBP, or SVG logo files are allowed.",
    );
    err.statusCode = 400;
    cb(err);
  },
});

// Memory storage for LinkedIn Analytics exports (.xlsx / .xls / .csv)
const uploadAnalytics = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if ([".xlsx", ".xls", ".csv"].includes(ext)) return cb(null, true);
    const err = new Error(
      "Only .xlsx, .xls, or .csv analytics files are allowed.",
    );
    err.statusCode = 400;
    cb(err);
  },
});

// POST /api/brands — Create Brand Profile + optional logo upload
router.post("/brands", uploadLogo.single("logo"), async (req, res, next) => {
  try {
    const parsed = createBrandSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        error: parsed.error.issues
          .map((i) => `${i.path.join(".")}: ${i.message}`)
          .join(", "),
      });
    }

    const baseUrl =
      process.env.BASE_URL || `http://localhost:${process.env.PORT || 5000}`;
    const logoUrl = req.file ? `${baseUrl}/uploads/${req.file.filename}` : "";

    const brand = await Brand.create({
      ...parsed.data,
      logoUrl,
    });

    res.status(201).json({
      success: true,
      data: brand,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/brands — List saved brands (helpful for testing & UI reload)
router.get("/brands", async (req, res, next) => {
  try {
    const brands = await Brand.find().sort({ createdAt: -1 }).limit(20);
    res.json({ success: true, data: brands });
  } catch (err) {
    next(err);
  }
});

// POST /api/analyze-posts — Parse LinkedIn .xlsx/.xls/.csv and/or pasted posts -> Gemini insights
router.post(
  "/analyze-posts",
  uploadAnalytics.single("analyticsFile"),
  async (req, res, next) => {
    try {
      const { brandId, pastPostsText = "" } = req.body;

      if (!brandId || !mongoose.Types.ObjectId.isValid(brandId)) {
        return res
          .status(400)
          .json({ success: false, error: "Valid brandId is required." });
      }

      if (!req.file && !pastPostsText.trim()) {
        return res.status(400).json({
          success: false,
          error:
            "Please upload an analytics file (.xlsx/.xls/.csv) or paste past LinkedIn posts.",
        });
      }

      const brand = await Brand.findById(brandId);
      if (!brand) {
        return res
          .status(404)
          .json({ success: false, error: "Brand not found." });
      }

      let parsedMetrics = [];
      if (req.file) {
        parsedMetrics = parseAnalyticsFile(req.file.buffer);
      }

      const insights = await analyzePastPosts({
        brand,
        parsedMetrics,
        pastPostsText: pastPostsText.trim(),
      });

      const pastedCount = pastPostsText.trim()
        ? pastPostsText
            .trim()
            .split(/\n\s*\n/)
            .filter(Boolean).length
        : 0;
      const parsedPostCount = parsedMetrics.length || pastedCount;

      const savedInsights = {
        ...insights,
        parsedPostCount,
        analyzedAt: new Date(),
      };

      brand.insights = savedInsights;
      await brand.save();

      res.json({
        success: true,
        data: {
          ...insights,
          parsedPostCount,
        },
      });
    } catch (err) {
      next(err);
    }
  },
);

export default router;
