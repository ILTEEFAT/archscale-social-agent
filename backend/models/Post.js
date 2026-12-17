import mongoose from "mongoose";

const reelSceneSchema = new mongoose.Schema(
  {
    onScreenText: { type: String, default: "" },
    voiceover: { type: String, default: "" },
    durationSec: { type: Number, default: 3 },
  },
  { _id: false },
);

const postSchema = new mongoose.Schema(
  {
    planId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ContentPlan",
      required: true,
      index: true,
    },
    brandId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Brand",
      required: true,
      index: true,
    },
    weekIndex: { type: Number, required: true },
    dayNumber: { type: Number, required: true },
    scheduledDate: { type: String, required: true }, // YYYY-MM-DD
    dayOfWeek: { type: String, default: "" },
    pillar: { type: String, default: "" },
    format: {
      type: String,
      enum: ["image", "carousel", "reel", "text"],
      required: true,
    },
    title: { type: String, required: true },
    hookAngle: { type: String, default: "" },
    caption: { type: String, required: true },
    hashtags: [{ type: String }],
    visualPrompt: { type: String, default: "" },
    reelScript: {
      hook: { type: String, default: "" },
      scenes: [reelSceneSchema],
      cta: { type: String, default: "" },
    },
    isSelected: { type: Boolean, default: false },
    assetUrl: { type: String, default: "" },
    canvasJson: { type: mongoose.Schema.Types.Mixed, default: null },

    // Crash-proof scheduler & state machine fields (ready for Part 4)
    status: {
      type: String,
      enum: [
        "draft",
        "approved",
        "scheduled",
        "publishing",
        "published",
        "failed",
        "needs_reauth",
        "publish_unknown",
      ],
      default: "draft",
    },
    runAt: { type: Date, default: null },
    lockedBy: { type: String, default: null },
    lockedUntil: { type: Date, default: null },
    attempts: { type: Number, default: 0 },
    idempotencyKey: { type: String, unique: true, sparse: true },
    linkedinPostId: { type: String, default: "" },
    lastError: { type: String, default: "" },
  },
  { timestamps: true },
);

// Compound index for the Part 4 atomic scheduler poller
postSchema.index({ status: 1, runAt: 1 });

export const Post = mongoose.model("Post", postSchema);
