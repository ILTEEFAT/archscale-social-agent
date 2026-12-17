import { GoogleGenAI } from "@google/genai";
import {
  insightsOutputSchema,
  skeletonResponseSchema,
  weeklyExpansionResponseSchema,
  regeneratedCopyOutputSchema,
} from "../schemas/zodSchemas.js";

const getClient = () => {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY is missing in .env");
  }
  return new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
};

const getModelName = () => process.env.GEMINI_MODEL || "gemini-3.1-flash-lite";

// --- Explicit JSON Schemas for Gemini Structured Output ---
const INSIGHTS_JSON_SCHEMA = {
  type: "object",
  properties: {
    topTopics: { type: "array", items: { type: "string" } },
    winningHooks: { type: "array", items: { type: "string" } },
    bestFormats: { type: "array", items: { type: "string" } },
    recommendedTone: { type: "string" },
    summary: { type: "string" },
  },
  required: [
    "topTopics",
    "winningHooks",
    "bestFormats",
    "recommendedTone",
    "summary",
  ],
};

const SKELETON_JSON_SCHEMA = {
  type: "object",
  properties: {
    slots: {
      type: "array",
      items: {
        type: "object",
        properties: {
          dayNumber: { type: "integer" },
          scheduledDate: { type: "string" },
          dayOfWeek: { type: "string" },
          pillar: { type: "string" },
          format: {
            type: "string",
            enum: ["image", "carousel", "reel", "text"],
          },
          topic: { type: "string" },
          hookAngle: { type: "string" },
        },
        required: [
          "dayNumber",
          "scheduledDate",
          "dayOfWeek",
          "pillar",
          "format",
          "topic",
          "hookAngle",
        ],
      },
    },
  },
  required: ["slots"],
};

const WEEKLY_POSTS_JSON_SCHEMA = {
  type: "object",
  properties: {
    posts: {
      type: "array",
      items: {
        type: "object",
        properties: {
          dayNumber: { type: "integer" },
          scheduledDate: { type: "string" },
          dayOfWeek: { type: "string" },
          pillar: { type: "string" },
          format: {
            type: "string",
            enum: ["image", "carousel", "reel", "text"],
          },
          title: { type: "string" },
          hookAngle: { type: "string" },
          caption: { type: "string" },
          hashtags: { type: "array", items: { type: "string" } },
          visualPrompt: { type: "string" },
          reelScript: {
            type: "object",
            nullable: true,
            properties: {
              hook: { type: "string" },
              scenes: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    onScreenText: { type: "string" },
                    voiceover: { type: "string" },
                    durationSec: { type: "number" },
                  },
                  required: ["onScreenText", "voiceover", "durationSec"],
                },
              },
              cta: { type: "string" },
            },
            required: ["hook", "scenes", "cta"],
          },
        },
        required: [
          "dayNumber",
          "scheduledDate",
          "dayOfWeek",
          "pillar",
          "format",
          "title",
          "hookAngle",
          "caption",
          "hashtags",
          "visualPrompt",
        ],
      },
    },
  },
  required: ["posts"],
};

// --- Core Structured Call with Timeout, Zod Validation & Smart Retry ---
const callGeminiStructured = async ({
  prompt,
  jsonSchema,
  zodSchema,
  expectedCount = null,
  maxOutputTokens = 8192,
  maxRetries = 2,
  timeoutMs = 30000,
}) => {
  const ai = getClient();
  const model = getModelName();
  let lastError = "";

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const finalPrompt =
      attempt === 0
        ? prompt
        : `${prompt}\n\nPREVIOUS ATTEMPT FAILED VALIDATION: ${lastError}\nFix the issue and return strictly valid JSON matching the schema.`;

    try {
      const apiPromise = ai.models.generateContent({
        model,
        contents: finalPrompt,
        config: {
          responseMimeType: "application/json",
          responseJsonSchema: jsonSchema,
          maxOutputTokens,
          temperature: 0.6,
        },
      });

      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(
          () =>
            reject(new Error(`Gemini request timed out after ${timeoutMs}ms`)),
          timeoutMs,
        ),
      );

      const response = await Promise.race([apiPromise, timeoutPromise]);

      const finishReason = response?.candidates?.[0]?.finishReason;
      if (finishReason === "MAX_TOKENS") {
        throw new Error("Response truncated (finishReason: MAX_TOKENS)");
      }

      const rawText = response?.text;
      if (!rawText) {
        throw new Error("Empty response from Gemini");
      }

      let parsed;
      try {
        parsed = JSON.parse(rawText);
      } catch (parseErr) {
        throw new Error(`Invalid JSON returned: ${parseErr.message}`);
      }

      const validated = zodSchema.safeParse(parsed);
      if (!validated.success) {
        const issues = validated.error.issues
          .map((i) => `${i.path.join(".")}: ${i.message}`)
          .join("; ");
        throw new Error(`Zod schema mismatch: ${issues}`);
      }

      if (expectedCount !== null) {
        const arr = validated.data.slots || validated.data.posts || [];
        if (arr.length !== expectedCount) {
          throw new Error(`Expected ${expectedCount} items, got ${arr.length}`);
        }
      }

      return validated.data;
    } catch (err) {
      lastError = err.message;
      console.warn(`⚠️ Gemini attempt ${attempt + 1} failed: ${lastError}`);
      if (attempt === maxRetries) {
        const finalErr = new Error(
          `AI generation failed after ${maxRetries + 1} attempts: ${lastError}`,
        );
        finalErr.statusCode = 502;
        throw finalErr;
      }
    }
  }
};

// --- Deterministic Date Calculator (never let LLM guess dates) ---
export const buildSlotDates = (durationDays, frequency) => {
  const slots = [];
  const start = new Date();
  start.setDate(start.getDate() + 1); // Start tomorrow

  const dayNames = [
    "Sunday",
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
  ];
  const allowedDays3x = new Set([1, 3, 5]); // Mon, Wed, Fri

  for (let offset = 0; offset < durationDays; offset++) {
    const d = new Date(start);
    d.setDate(start.getDate() + offset);
    const dow = d.getDay();

    const include =
      frequency === "daily" ||
      (frequency === "3x_week" && allowedDays3x.has(dow)) ||
      (frequency === "weekly" && offset % 7 === 0);

    if (include) {
      slots.push({
        dayNumber: offset + 1,
        scheduledDate: d.toISOString().split("T")[0],
        dayOfWeek: dayNames[dow],
      });
    }
  }

  return slots;
};

// --- 1. Analyze Past LinkedIn Posts ---
export const analyzePastPosts = async ({
  brand,
  parsedMetrics,
  pastPostsText,
}) => {
  const prompt = `
You are a senior LinkedIn growth strategist for ${brand.industry} firms.
Analyze the past LinkedIn performance data below for "${brand.name}" (Target Audience: ${brand.targetAudience}, Current Tone: ${brand.tone}).

Parsed Analytics Data (JSON):
${parsedMetrics.length ? JSON.stringify(parsedMetrics, null, 2) : "None uploaded"}

Pasted Past Posts & Notes:
${pastPostsText || "None provided"}

Extract concrete, evidence-led insights:
- topTopics: 3 to 5 specific themes/topics that drove the best engagement.
- winningHooks: 3 to 5 opening hook patterns that clearly worked (or best-fit hooks for this niche if data is sparse).
- bestFormats: 2 to 4 formats that perform best (e.g., "Carousel", "Image Post", "Short Reel", "Text Post").
- recommendedTone: 1 concise phrase describing the ideal brand voice.
- summary: A sharp 2-sentence executive summary of what works and why.
`.trim();

  return callGeminiStructured({
    prompt,
    jsonSchema: INSIGHTS_JSON_SCHEMA,
    zodSchema: insightsOutputSchema,
    maxOutputTokens: 2048,
  });
};

// --- 2. Step A: Generate Lightweight Plan Skeleton ---
export const generatePlanSkeleton = async ({
  brand,
  insights,
  dateSlots,
  contentMix,
}) => {
  const prompt = `
You are a LinkedIn content strategist building a structured content calendar for "${brand.name}".
Brand Profile:
- Industry: ${brand.industry}
- Target Audience: ${brand.targetAudience}
- Brand Tone: ${brand.tone}
- Past-Post Insights: ${insights ? JSON.stringify(insights) : "No prior data; use high-performing LinkedIn best practices for this industry."}

Allowed Formats ONLY: ${JSON.stringify(contentMix)}

Generate EXACTLY ${dateSlots.length} content slots matching these exact dates and dayNumbers:
${JSON.stringify(dateSlots)}

Rules:
- Return exactly ${dateSlots.length} items in the "slots" array in the exact same order.
- Keep "dayNumber", "scheduledDate", and "dayOfWeek" identical to the input.
- Only use formats from ${JSON.stringify(contentMix)}.
- Vary content pillars (e.g., Case Study, Behind-the-Scenes, Educational Tip, Client Transformation, Industry Opinion) so consecutive posts never repeat the same topic.
`.trim();

  return callGeminiStructured({
    prompt,
    jsonSchema: SKELETON_JSON_SCHEMA,
    zodSchema: skeletonResponseSchema,
    expectedCount: dateSlots.length,
    maxOutputTokens: 8192,
  });
};

// --- 3. Step B: Expand 1 Week (Max 7 Posts) at a Time ---
export const expandWeekPosts = async ({
  brand,
  insights,
  weekSlots,
  previousWeekSummary,
}) => {
  const prompt = `
You are an expert LinkedIn copywriter and visual creative director for "${brand.name}" (${brand.industry}).
Brand Profile:
- Target Audience: ${brand.targetAudience}
- Tone: ${brand.tone}
- Brand Colors: Primary ${brand.primaryColor}, Secondary ${brand.secondaryColor}
- Past-Post Insights: ${insights ? JSON.stringify(insights) : "None"}
- Previous Week Topics (DO NOT repeat these): ${previousWeekSummary || "First week"}

Expand these EXACT ${weekSlots.length} slots into full, ready-to-publish LinkedIn posts:
${JSON.stringify(weekSlots, null, 2)}

Strict Rules:
1. Return EXACTLY ${weekSlots.length} posts in the "posts" array matching each slot's dayNumber, scheduledDate, dayOfWeek, pillar, and format.
2. "caption": Engaging, scannable LinkedIn copy with a strong opening hook, short paragraphs, and a clear CTA.
3. "hashtags": 3 to 5 relevant niche hashtags (each starting with #).
4. "visualPrompt": Detailed image generation prompt tailored to the post (lighting, composition, architectural/design details) AND ALWAYS end the prompt with: "no text, no letters, no watermark" (because text and logo are added in the editor).
5. "reelScript":
   - If format === "reel", provide a full reelScript with "hook", 5 "scenes" (each with onScreenText, voiceover, durationSec), and "cta".
   - If format !== "reel", set "reelScript" to null.
`.trim();

  return callGeminiStructured({
    prompt,
    jsonSchema: WEEKLY_POSTS_JSON_SCHEMA,
    zodSchema: weeklyExpansionResponseSchema,
    expectedCount: weekSlots.length,
    maxOutputTokens: 16384,
    timeoutMs: 45000,
  });
};
// --- 4. Regenerate Copy for a Single Post ---
const REGENERATE_POST_JSON_SCHEMA = {
  type: "object",
  properties: {
    title: { type: "string" },
    hookAngle: { type: "string" },
    caption: { type: "string" },
    hashtags: { type: "array", items: { type: "string" } },
    visualPrompt: { type: "string" },
    reelScript: {
      type: "object",
      nullable: true,
      properties: {
        hook: { type: "string" },
        scenes: {
          type: "array",
          items: {
            type: "object",
            properties: {
              onScreenText: { type: "string" },
              voiceover: { type: "string" },
              durationSec: { type: "number" },
            },
            required: ["onScreenText", "voiceover", "durationSec"],
          },
        },
        cta: { type: "string" },
      },
      required: ["hook", "scenes", "cta"],
    },
  },
  required: ["title", "hookAngle", "caption", "hashtags", "visualPrompt"],
};

export const regeneratePostCopy = async ({ brand, post, instruction }) => {
  const prompt = `
You are an expert LinkedIn copywriter for "${brand.name}" (${brand.industry}).
Target Audience: ${brand.targetAudience}
Brand Tone: ${brand.tone}

Current Post:
- Format: ${post.format}
- Pillar: ${post.pillar}
- Title: ${post.title}
- Caption: ${post.caption}
- Visual Prompt: ${post.visualPrompt}

User Revision Instruction:
"${instruction}"

Rewrite this post following the user's instruction.
Rules:
1. Keep the format as "${post.format}".
2. "hashtags": 3 to 5 relevant hashtags starting with #.
3. "visualPrompt": Detailed image prompt ending with "no text, no letters, no watermark".
4. "reelScript": Full script with hook, 5 scenes, and cta ONLY if format === "reel", otherwise null.
`.trim();

  return callGeminiStructured({
    prompt,
    jsonSchema: REGENERATE_POST_JSON_SCHEMA,
    zodSchema: regeneratedCopyOutputSchema,
    maxOutputTokens: 4096,
  });
};
