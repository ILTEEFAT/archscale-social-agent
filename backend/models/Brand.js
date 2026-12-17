import mongoose from "mongoose";

const insightsSchema = new mongoose.Schema(
  {
    topTopics: [{ type: String }],
    winningHooks: [{ type: String }],
    bestFormats: [{ type: String }],
    recommendedTone: { type: String, default: "" },
    summary: { type: String, default: "" },
    parsedPostCount: { type: Number, default: 0 },
    analyzedAt: { type: Date },
  },
  { _id: false },
);

const brandSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    industry: { type: String, required: true, trim: true },
    targetAudience: { type: String, required: true, trim: true },
    tone: { type: String, required: true, trim: true },
    primaryColor: { type: String, default: "#1E293B" },
    secondaryColor: { type: String, default: "#3B82F6" },
    logoUrl: { type: String, default: "" },
    timezone: { type: String, default: "Asia/Kolkata" },
    insights: { type: insightsSchema, default: null },
    linkedinAuth: {
      encryptedAccessToken: { type: String, default: "" },
      personUrn: { type: String, default: "" },
      expiresAt: { type: Date, default: null },
    },
  },
  { timestamps: true },
);

export const Brand = mongoose.model("Brand", brandSchema);
