import mongoose from "mongoose";

const contentPlanSchema = new mongoose.Schema(
  {
    brandId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Brand",
      required: true,
      index: true,
    },
    durationDays: { type: Number, enum: [30, 60, 90], required: true },
    frequency: {
      type: String,
      enum: ["daily", "3x_week", "weekly"],
      required: true,
    },
    contentMix: [{ type: String, enum: ["image", "carousel", "reel", "text"] }],
    totalWeeks: { type: Number, required: true },
    status: {
      type: String,
      enum: ["generating", "completed", "partial_failure", "failed"],
      default: "generating",
    },
  },
  { timestamps: true },
);

export const ContentPlan = mongoose.model("ContentPlan", contentPlanSchema);
