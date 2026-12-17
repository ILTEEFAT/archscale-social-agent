import { z } from "zod";

// --- Route Input Schemas ---
export const createBrandSchema = z.object({
  name: z.string().trim().min(1, "Company name is required"),
  industry: z.string().trim().min(1, "Industry is required"),
  targetAudience: z.string().trim().min(1, "Target audience is required"),
  tone: z.string().trim().min(1, "Brand tone is required"),
  primaryColor: z.string().trim().optional().default("#1E293B"),
  secondaryColor: z.string().trim().optional().default("#3B82F6"),
});

export const generatePlanSchema = z.object({
  brandId: z.string().trim().min(1, "brandId is required"),
  durationDays: z.coerce.number().refine((v) => [30, 60, 90].includes(v), {
    message: "durationDays must be 30, 60, or 90",
  }),
  frequency: z.enum(["daily", "3x_week", "weekly"]),
  contentMix: z
    .array(z.enum(["image", "carousel", "reel", "text"]))
    .min(1, "Select at least one content format"),
});

// --- Gemini AI Output Validation Schemas ---
export const insightsOutputSchema = z.object({
  topTopics: z.array(z.string()).min(1),
  winningHooks: z.array(z.string()).min(1),
  bestFormats: z.array(z.string()).min(1),
  recommendedTone: z.string().min(1),
  summary: z.string().min(1),
});

export const skeletonSlotSchema = z.object({
  dayNumber: z.number().int().positive(),
  scheduledDate: z.string().min(8),
  dayOfWeek: z.string().min(2),
  pillar: z.string().min(1),
  format: z.enum(["image", "carousel", "reel", "text"]),
  topic: z.string().min(1),
  hookAngle: z.string().min(1),
});

export const skeletonResponseSchema = z.object({
  slots: z.array(skeletonSlotSchema).min(1),
});

export const reelScriptSchema = z
  .object({
    hook: z.string(),
    scenes: z.array(
      z.object({
        onScreenText: z.string(),
        voiceover: z.string(),
        durationSec: z.number(),
      }),
    ),
    cta: z.string(),
  })
  .nullable()
  .optional();

export const expandedPostSchema = z.object({
  dayNumber: z.number().int().positive(),
  scheduledDate: z.string().min(8),
  dayOfWeek: z.string().min(2),
  pillar: z.string().min(1),
  format: z.enum(["image", "carousel", "reel", "text"]),
  title: z.string().min(1),
  hookAngle: z.string().min(1),
  caption: z.string().min(1),
  hashtags: z.array(z.string()),
  visualPrompt: z.string(),
  reelScript: reelScriptSchema,
});

export const weeklyExpansionResponseSchema = z.object({
  posts: z.array(expandedPostSchema).min(1),
});
// --- Checkpoint 2: Post Update & Copy Regeneration Schemas ---
export const updatePostSchema = z
  .object({
    title: z.string().trim().min(1).optional(),
    hookAngle: z.string().trim().optional(),
    caption: z.string().trim().min(1).optional(),
    hashtags: z.array(z.string().trim()).optional(),
    visualPrompt: z.string().trim().optional(),
    reelScript: reelScriptSchema,
    isSelected: z.boolean().optional(),
    scheduledDate: z.string().min(8).optional(),
    status: z.enum(["draft", "approved", "scheduled"]).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "Provide at least one field to update",
  });

export const regenerateCopySchema = z.object({
  instruction: z
    .string()
    .trim()
    .optional()
    .default("Make it sharper, more engaging, and less generic."),
});

export const regeneratedCopyOutputSchema = z.object({
  title: z.string().min(1),
  hookAngle: z.string().min(1),
  caption: z.string().min(1),
  hashtags: z.array(z.string()),
  visualPrompt: z.string().min(1),
  reelScript: reelScriptSchema,
});
