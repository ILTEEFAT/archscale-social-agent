import express from "express";
import mongoose from "mongoose";
import { Post } from "../models/Post.js";
import { Brand } from "../models/Brand.js";
import {
  updatePostSchema,
  regenerateCopySchema,
} from "../schemas/zodSchemas.js";
import { regeneratePostCopy } from "../services/geminiService.js";
import { generateAndSaveVisual } from "../services/imageService.js";

const router = express.Router();

// GET /api/posts/:id — Fetch a single post
router.get("/:id", async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res
        .status(400)
        .json({ success: false, error: "Invalid post ID." });
    }

    const post = await Post.findById(id);
    if (!post) {
      return res.status(404).json({ success: false, error: "Post not found." });
    }

    res.json({ success: true, data: post });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/posts/:id — Edit caption, prompt, reelScript, selection, or status
router.patch("/:id", async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res
        .status(400)
        .json({ success: false, error: "Invalid post ID." });
    }

    const parsed = updatePostSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        error: parsed.error.issues
          .map((i) => `${i.path.join(".")}: ${i.message}`)
          .join(", "),
      });
    }

    const updated = await Post.findByIdAndUpdate(
      id,
      { $set: parsed.data },
      { new: true, runValidators: true },
    );

    if (!updated) {
      return res.status(404).json({ success: false, error: "Post not found." });
    }

    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
});

// POST /api/posts/:id/regenerate-copy — Rewrite a post with Gemini using custom instructions
router.post("/:id/regenerate-copy", async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res
        .status(400)
        .json({ success: false, error: "Invalid post ID." });
    }

    const parsed = regenerateCopySchema.safeParse(req.body || {});
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        error: parsed.error.issues
          .map((i) => `${i.path.join(".")}: ${i.message}`)
          .join(", "),
      });
    }

    const post = await Post.findById(id);
    if (!post) {
      return res.status(404).json({ success: false, error: "Post not found." });
    }

    const brand = await Brand.findById(post.brandId);
    if (!brand) {
      return res
        .status(404)
        .json({ success: false, error: "Associated brand not found." });
    }

    const rewritten = await regeneratePostCopy({
      brand,
      post,
      instruction: parsed.data.instruction,
    });

    post.title = rewritten.title;
    post.hookAngle = rewritten.hookAngle;
    post.caption = rewritten.caption;
    post.hashtags = rewritten.hashtags;
    post.visualPrompt = rewritten.visualPrompt;
    if (post.format === "reel" && rewritten.reelScript) {
      post.reelScript = rewritten.reelScript;
    }

    await post.save();

    res.json({ success: true, data: post });
  } catch (err) {
    next(err);
  }
});

// POST /api/posts/:id/generate-visual — Generate & save clean visual to /uploads/
router.post("/:id/generate-visual", async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res
        .status(400)
        .json({ success: false, error: "Invalid post ID." });
    }

    const post = await Post.findById(id);
    if (!post) {
      return res.status(404).json({ success: false, error: "Post not found." });
    }

    const promptToUse = (
      req.body?.visualPrompt ||
      post.visualPrompt ||
      post.title
    ).trim();
    const { assetUrl, provider } = await generateAndSaveVisual(promptToUse);

    post.visualPrompt = promptToUse;
    post.assetUrl = assetUrl;
    await post.save();

    res.json({
      success: true,
      data: {
        postId: post._id,
        assetUrl: post.assetUrl,
        provider,
        post,
      },
    });
  } catch (err) {
    next(err);
  }
});

export default router;
