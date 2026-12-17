import express from "express";
import mongoose from "mongoose";
import pLimit from "p-limit";
import { Brand } from "../models/Brand.js";
import { ContentPlan } from "../models/ContentPlan.js";
import { Post } from "../models/Post.js";
import { generatePlanSchema } from "../schemas/zodSchemas.js";
import {
  buildSlotDates,
  generatePlanSkeleton,
  expandWeekPosts,
} from "../services/geminiService.js";

const router = express.Router();

// Split array into chunks of max 7 posts per week
const chunkArray = (arr, size = 7) => {
  const chunks = [];
  for (let i = 0; i < arr.length; i += size) {
    chunks.push(arr.slice(i, i + size));
  }
  return chunks;
};

// POST /api/plans/generate — 2-Step Skeleton + Weekly Expansion Content Plan
router.post("/generate", async (req, res, next) => {
  try {
    const parsed = generatePlanSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        error: parsed.error.issues
          .map((i) => `${i.path.join(".")}: ${i.message}`)
          .join(", "),
      });
    }

    const { brandId, durationDays, frequency, contentMix } = parsed.data;

    if (!mongoose.Types.ObjectId.isValid(brandId)) {
      return res
        .status(400)
        .json({ success: false, error: "Invalid brandId format." });
    }

    const brand = await Brand.findById(brandId);
    if (!brand) {
      return res
        .status(404)
        .json({ success: false, error: "Brand not found." });
    }

    // 1. Deterministic calendar dates
    const dateSlots = buildSlotDates(durationDays, frequency);
    const weekChunksEstimate = Math.ceil(dateSlots.length / 7);

    // 2. Create ContentPlan record
    const plan = await ContentPlan.create({
      brandId: brand._id,
      durationDays,
      frequency,
      contentMix,
      totalWeeks: weekChunksEstimate,
      status: "generating",
    });

    try {
      // 3. Step A — Lightweight Skeleton Call
      const { slots } = await generatePlanSkeleton({
        brand,
        insights: brand.insights,
        dateSlots,
        contentMix,
      });

      const weekChunks = chunkArray(slots, 7);
      const limit = pLimit(2); // Safe concurrency for rate limits

      // 4. Step B — Expand 1 week at a time and save each week to MongoDB immediately
      const weekTasks = weekChunks.map((weekSlots, idx) =>
        limit(async () => {
          const weekIndex = idx + 1;
          const prevSummary =
            idx === 0
              ? "First week"
              : weekChunks[idx - 1].map((s) => s.topic).join("; ");

          const { posts: expandedPosts } = await expandWeekPosts({
            brand,
            insights: brand.insights,
            weekSlots,
            previousWeekSummary: prevSummary,
          });

          const docsToInsert = expandedPosts.map((p) => ({
            planId: plan._id,
            brandId: brand._id,
            weekIndex,
            dayNumber: p.dayNumber,
            scheduledDate: p.scheduledDate,
            dayOfWeek: p.dayOfWeek,
            pillar: p.pillar,
            format: p.format,
            title: p.title,
            hookAngle: p.hookAngle,
            caption: p.caption,
            hashtags: p.hashtags,
            visualPrompt: p.visualPrompt,
            reelScript: p.reelScript || undefined,
            status: "draft",
            isSelected: false,
          }));

          return await Post.insertMany(docsToInsert);
        }),
      );

      const results = await Promise.allSettled(weekTasks);
      const failedWeeks = results.filter((r) => r.status === "rejected");

      const savedPosts = await Post.find({ planId: plan._id }).sort({
        dayNumber: 1,
      });

      if (savedPosts.length === 0) {
        plan.status = "failed";
        await plan.save();
        const reason =
          failedWeeks[0]?.reason?.message || "All weekly expansions failed.";
        const err = new Error(reason);
        err.statusCode = 502;
        throw err;
      }

      plan.totalWeeks = weekChunks.length;
      plan.status = failedWeeks.length > 0 ? "partial_failure" : "completed";
      await plan.save();

      res.status(201).json({
        success: true,
        data: {
          planId: plan._id,
          brandId: brand._id,
          totalWeeks: plan.totalWeeks,
          status: plan.status,
          posts: savedPosts,
        },
      });
    } catch (genErr) {
      plan.status = "failed";
      await plan.save();
      throw genErr;
    }
  } catch (err) {
    next(err);
  }
});

// GET /api/plans/:planId — Fetch a saved plan and its posts
router.get("/:planId", async (req, res, next) => {
  try {
    const { planId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(planId)) {
      return res.status(400).json({ success: false, error: "Invalid planId." });
    }

    const plan = await ContentPlan.findById(planId);
    if (!plan) {
      return res
        .status(404)
        .json({ success: false, error: "Content plan not found." });
    }

    const posts = await Post.find({ planId: plan._id }).sort({ dayNumber: 1 });
    res.json({
      success: true,
      data: {
        planId: plan._id,
        brandId: plan.brandId,
        totalWeeks: plan.totalWeeks,
        status: plan.status,
        posts,
      },
    });
  } catch (err) {
    next(err);
  }
});

export default router;
