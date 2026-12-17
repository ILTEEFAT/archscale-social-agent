import express from "express";
import { getOrCreateWorkspace } from "../models/SocialWorkspace.js";
import {
  generateAuditV1,
  generateCompetitorV1,
  generatePlanV1,
  generatePostFromIdeaV1,
  rewriteCopyV1,
} from "../services/socialV1Gemini.js";
import { generateAndSaveVisual } from "../services/imageService.js";

const router = express.Router();

// 1. PUT /api/social/v1/brand
router.put("/brand", async (req, res, next) => {
  try {
    const brand = req.body;
    if (!brand?.name?.trim()) {
      return res
        .status(400)
        .json({ message: "Give your studio a name before saving." });
    }

    const ws = await getOrCreateWorkspace();
    ws.brand = { ...brand, savedAt: new Date().toISOString() };
    ws.markModified("brand");
    await ws.save();

    res.json({ data: ws.brand });
  } catch (err) {
    next(err);
  }
});

// 2. POST /api/social/v1/audits
router.post("/audits", async (req, res, next) => {
  try {
    const { profileUrl } = req.body || {};
    if (!profileUrl?.trim()) {
      return res.status(400).json({ message: "Please provide a profileUrl." });
    }

    const ws = await getOrCreateWorkspace();
    const audit = await generateAuditV1({ profileUrl, brand: ws.brand });

    ws.audit = audit;
    ws.markModified("audit");
    await ws.save();

    res.json({ data: audit });
  } catch (err) {
    next(err);
  }
});

// 3. POST /api/social/v1/competitors/analyse
router.post("/competitors/analyse", async (req, res, next) => {
  try {
    const { handle } = req.body || {};
    if (!handle?.trim()) {
      return res
        .status(400)
        .json({ message: "Type a handle or paste a profile link." });
    }

    const ws = await getOrCreateWorkspace();
    const competitor = await generateCompetitorV1({ handle, brand: ws.brand });

    ws.competitors = [...(ws.competitors || []), competitor];
    ws.markModified("competitors");
    await ws.save();

    res.json({ data: competitor });
  } catch (err) {
    next(err);
  }
});

// 4. POST /api/social/v1/plans/generate
router.post("/plans/generate", async (req, res, next) => {
  try {
    const {
      length = 7,
      frequency = "three",
      formats = ["post", "carousel", "reel"],
    } = req.body || {};
    if (!Array.isArray(formats) || formats.length === 0) {
      return res
        .status(400)
        .json({ message: "Choose at least one kind of content." });
    }

    const ws = await getOrCreateWorkspace();
    const plan = await generatePlanV1({
      length,
      frequency,
      formats,
      brand: ws.brand,
    });

    ws.plan = plan;
    ws.markModified("plan");
    await ws.save();

    res.json({ data: plan });
  } catch (err) {
    next(err);
  }
});

// 5. PUT /api/social/v1/plans/current
router.put("/plans/current", async (req, res, next) => {
  try {
    const plan = req.body;
    if (!plan) {
      return res.status(400).json({ message: "Plan payload is required." });
    }

    const ws = await getOrCreateWorkspace();
    ws.plan = { ...plan, savedAt: new Date().toISOString() };
    ws.markModified("plan");
    await ws.save();

    res.json({ data: ws.plan });
  } catch (err) {
    next(err);
  }
});

// 6. POST /api/social/v1/posts/generate
router.post("/posts/generate", async (req, res, next) => {
  try {
    const { ideaId } = req.body || {};
    const ws = await getOrCreateWorkspace();

    const idea = ws.plan?.ideas?.find((i) => i.id === ideaId) || {
      id: ideaId || `idea-${Date.now()}`,
      format: "post",
      pillar: "Case Studies",
      title: "Architecture Design Insight",
      hook: "How thoughtful design transforms everyday living",
      notes: "Highlight material craft and natural light",
      cta: ws.brand?.cta || "DM us to discuss your project",
    };

    const generated = await generatePostFromIdeaV1({ idea, brand: ws.brand });

    let imageUrl = null;
    try {
      const visual = await generateAndSaveVisual(
        generated.visualPrompt || generated.headline,
      );
      imageUrl = visual.assetUrl;
    } catch (imgErr) {
      console.warn(
        `⚠️ Visual generation skipped for ${idea.id}: ${imgErr.message}`,
      );
    }

    const post = {
      id: `post-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      ideaId: idea.id,
      format: idea.format,
      pillar: idea.pillar,
      headline: generated.headline,
      caption: generated.caption,
      hashtags: (generated.hashtags || []).map((h) =>
        String(h).replace(/^#+/, ""),
      ),
      cta: generated.cta || idea.cta || "",
      art: {
        style: Math.floor(Math.random() * 4),
        motif: Math.floor(Math.random() * 4),
        removed: false,
        imageUrl,
      },
      slides: idea.format === "carousel" ? generated.slides || [] : [],
      scenes: idea.format === "reel" ? generated.scenes || [] : [],
      approved: false,
      targets: [],
      metrics: null,
    };

    ws.posts = [...(ws.posts || []), post];
    ws.markModified("posts");
    await ws.save();

    res.json({ data: post });
  } catch (err) {
    next(err);
  }
});

// 7. POST /api/social/v1/posts/rewrite
router.post("/posts/rewrite", async (req, res, next) => {
  try {
    const { text, how = "shorter" } = req.body || {};
    if (!text?.trim()) {
      return res.status(400).json({ message: "Text is required to rewrite." });
    }

    const rewritten = await rewriteCopyV1({ text, how });
    res.json({ data: rewritten });
  } catch (err) {
    next(err);
  }
});

// 8. POST /api/social/v1/accounts/:platform/connect
router.post("/accounts/:platform/connect", async (req, res, next) => {
  try {
    const { platform } = req.params;
    const ws = await getOrCreateWorkspace();

    const existing = (ws.accounts || []).filter((a) => a.platform !== platform);
    ws.accounts = [
      ...existing,
      {
        platform,
        connected: true,
        handle: `@${(ws.brand?.name || "studioaakar").toLowerCase().replace(/\s+/g, "")}`,
      },
    ];
    ws.markModified("accounts");
    await ws.save();

    res.json({ data: { platform, connected: true } });
  } catch (err) {
    next(err);
  }
});

export default router;
