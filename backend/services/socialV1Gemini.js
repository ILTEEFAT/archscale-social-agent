import { GoogleGenAI } from "@google/genai";

const getAI = () => new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
const getModel = () => process.env.GEMINI_MODEL || "gemini-2.5-flash";

const callJson = async (prompt, maxOutputTokens = 4096) => {
  const ai = getAI();
  const res = await ai.models.generateContent({
    model: getModel(),
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      maxOutputTokens,
      temperature: 0.7,
    },
  });

  const text = res.text?.trim();
  if (!text) throw new Error("Empty response from Gemini.");
  return JSON.parse(text);
};

export const parseProfileUrl = (raw) => {
  const cleaned = String(raw || "")
    .trim()
    .replace(/^https?:\/\//i, "")
    .replace(/^www\./i, "");
  let platform = "instagram";
  if (/linkedin\.com/i.test(cleaned)) platform = "linkedin";
  else if (/facebook\.com|fb\.com/i.test(cleaned)) platform = "facebook";
  else if (/youtube\.com|youtu\.be/i.test(cleaned)) platform = "youtube";
  else if (/pinterest\./i.test(cleaned)) platform = "pinterest";
  else if (/google\./i.test(cleaned)) platform = "google";

  const parts = cleaned.split("/").filter(Boolean);
  const rawHandle =
    parts[parts.length - 1] || cleaned.replace(/^@/, "") || "studio";
  const handle = rawHandle.startsWith("@")
    ? rawHandle
    : `@${rawHandle.split("?")[0]}`;
  return { platform, handle };
};

export const generateAuditV1 = async ({ profileUrl, brand }) => {
  const { platform, handle } = parseProfileUrl(profileUrl);
  const cleanHandle = handle.replace("@", "");
  const isOwnBrand =
    brand?.name &&
    cleanHandle
      .toLowerCase()
      .includes(brand.name.toLowerCase().replace(/\s+/g, "").slice(0, 6));

  const targetName = isOwnBrand ? brand.name : cleanHandle;
  const targetContext = isOwnBrand
    ? `Studio Name: ${brand.name}\nIndustry: ${brand.industry || "Architecture & Interior Design"}\nCity: ${brand.city || "India"}`
    : `Public profile handle: ${handle} on ${platform}. Infer the actual brand/creator name, industry, and realistic public-scale metrics for ${handle}. Do NOT use "${brand?.name || "Studio Aakar"}" unless the handle matches.`;

  const prompt = `
You are a senior social media strategist auditing a ${platform} profile.
Profile URL: ${profileUrl}
Handle: ${handle}
${targetContext}

Generate realistic, varied metrics and scores specifically for ${targetName} (do NOT use placeholder numbers like 4200, 74, or 62).
Return ONLY valid JSON matching this schema:
{
  "name": "<actual display name for this profile>",
  "bio": "<1-2 sentence realistic bio for this profile>",
  "followers": <realistic integer>,
  "following": <realistic integer>,
  "postCount": <realistic integer>,
  "engagementRate": <realistic number like 2.8>,
  "postsPerWeek": <realistic number like 3.5>,
  "brandScore": <integer 45-95>,
  "growthScore": <integer 40-92>,
  "brandParts": [
    { "label": "Visual consistency", "score": <integer 0-100>, "note": "<specific note>" },
    { "label": "Voice & positioning", "score": <integer 0-100>, "note": "<specific note>" },
    { "label": "Bio & CTA clarity", "score": <integer 0-100>, "note": "<specific note>" }
  ],
  "growthParts": [
    { "label": "Posting cadence", "score": <integer 0-100>, "note": "<specific note>" },
    { "label": "Hook strength", "score": <integer 0-100>, "note": "<specific note>" },
    { "label": "Format mix", "score": <integer 0-100>, "note": "<specific note>" }
  ],
  "strengths": ["<strength 1>", "<strength 2>", "<strength 3>"],
  "gaps": ["<gap 1>", "<gap 2>", "<gap 3>"],
  "formatMix": [
    { "format": "Post", "share": <int>, "engagement": <number> },
    { "format": "Carousel", "share": <int>, "engagement": <number> },
    { "format": "Reel", "share": <int>, "engagement": <number> }
  ],
  "bestTimes": ["<day time>", "<day time>", "<day time>"],
  "topics": ["<topic 1>", "<topic 2>", "<topic 3>", "<topic 4>"],
  "posts": [
    { "id": "ap1", "title": "<post title>", "format": "carousel", "likes": <int>, "comments": <int>, "saves": <int>, "reach": <int>, "postedOn": "2026-12-10", "verdict": "top", "why": "<why it worked>" },
    { "id": "ap2", "title": "<post title>", "format": "reel", "likes": <int>, "comments": <int>, "saves": <int>, "reach": <int>, "postedOn": "2026-12-06", "verdict": "average", "why": "<what was average>" },
    { "id": "ap3", "title": "<post title>", "format": "post", "likes": <int>, "comments": <int>, "saves": <int>, "reach": <int>, "postedOn": "2026-12-01", "verdict": "weak", "why": "<why it underperformed>" }
  ],
  "recommendations": [
    { "id": "rec1", "title": "<actionable recommendation>", "why": "<why this matters>", "impact": "high", "effort": "easy" },
    { "id": "rec2", "title": "<actionable recommendation>", "why": "<why this matters>", "impact": "high", "effort": "some work" },
    { "id": "rec3", "title": "<actionable recommendation>", "why": "<why this matters>", "impact": "medium", "effort": "easy" }
  ]
}
Rules: format must be "post"|"carousel"|"reel"|"story". verdict must be "top"|"average"|"weak". impact must be "high"|"medium". effort must be "easy"|"some work".
`.trim();

  const data = await callJson(prompt, 4096);
  return {
    ...data,
    profileUrl,
    platform,
    handle,
    ranAt: new Date().toISOString(),
  };
};
export const generateCompetitorV1 = async ({ handle, brand }) => {
  const cleanHandle = handle.trim().startsWith("@")
    ? handle.trim()
    : `@${handle.trim().split("/").pop()}`;
  const prompt = `
Analyze a competitor social profile "${cleanHandle}" in the "${brand?.industry || "Architecture & Interior Design"}" space.
Return ONLY valid JSON:
{
  "name": "Studio display name",
  "followers": 12500,
  "engagementRate": 4.1,
  "postsPerWeek": 4,
  "topFormat": "carousel",
  "themes": ["Theme 1", "Theme 2", "Theme 3"],
  "doingWell": "1-2 sentences on what they do well",
  "yourOpening": "1-2 sentences on the gap our studio can exploit"
}
Rules: topFormat must be "post"|"carousel"|"reel"|"story".
`.trim();

  const data = await callJson(prompt, 1024);
  return {
    id: `comp-${Date.now()}`,
    handle: cleanHandle,
    ...data,
  };
};

export const generatePlanV1 = async ({ length, frequency, formats, brand }) => {
  const weeks = length === 7 ? 1 : length === 15 ? 2 : 4;
  const daysPerWeek =
    frequency === "daily"
      ? [0, 1, 2, 3, 4, 5, 6]
      : frequency === "five"
        ? [0, 1, 2, 3, 4]
        : [0, 2, 4];

  const prompt = `
Create a ${length}-day (${weeks} week) social media content plan for "${brand?.name || "Studio Aakar"}" (${brand?.industry || "Architecture & Interior Design"}).
Target Audience: ${brand?.audience || "Luxury residential clients and developers"}
Pillars: ${(brand?.pillars || ["Case Studies", "Design Process", "Material Craft", "Client Education"]).join(", ")}
Allowed Formats ONLY: ${formats.join(", ")}
Weeks: 0 to ${weeks - 1}.
Days to fill in EACH week (0=Mon .. 6=Sun): ${daysPerWeek.join(", ")}.

Return ONLY valid JSON:
{
  "themes": ["Week 1 theme", ... (${weeks} items)],
  "ideas": [
    {
      "id": "idea-w0-d0",
      "week": 0,
      "day": 0,
      "format": "${formats[0]}",
      "pillar": "Pillar name",
      "title": "Short punchy post title",
      "hook": "Opening hook line",
      "notes": "Brief creative direction",
      "cta": "${brand?.cta || "DM us to discuss your project"}"
    }
  ]
}
Generate exactly ${weeks * daysPerWeek.length} ideas covering every (week, day) pair above.
`.trim();

  const data = await callJson(prompt, 6144);
  return {
    length,
    frequency,
    formats,
    themes:
      data.themes ||
      Array.from({ length: weeks }, (_, i) => `Week ${i + 1} Focus`),
    ideas: (data.ideas || []).map((idea, idx) => ({
      ...idea,
      id: idea.id || `idea-${Date.now()}-${idx}`,
      format: formats.includes(idea.format) ? idea.format : formats[0],
    })),
    generatedAt: new Date().toISOString(),
    savedAt: null,
  };
};

export const generatePostFromIdeaV1 = async ({ idea, brand }) => {
  const prompt = `
Turn this content idea into a ready-to-publish ${idea.format} for "${brand?.name || "Studio Aakar"}".
Idea Title: ${idea.title}
Hook: ${idea.hook}
Pillar: ${idea.pillar}
Notes: ${idea.notes}
CTA: ${idea.cta || brand?.cta || "Book a consultation"}
Voice: ${(brand?.voice || ["Authoritative", "Warm"]).join(", ")}

Return ONLY valid JSON:
{
  "headline": "Short bold graphic headline (max 8 words)",
  "caption": "Engaging multi-line caption",
  "hashtags": ["#Tag1", "#Tag2", "#Tag3", "#Tag4"],
  "cta": "Clear call to action",
  "visualPrompt": "Photorealistic architectural visual prompt, no text, no letters, no watermark",
  "slides": ${idea.format === "carousel" ? '["Slide 1 text", "Slide 2 text", "Slide 3 text", "Slide 4 text"]' : "[]"},
  "scenes": ${idea.format === "reel" ? '["Scene 1: ...", "Scene 2: ...", "Scene 3: ...", "Scene 4: ..."]' : "[]"}
}
`.trim();

  return callJson(prompt, 2048);
};

export const rewriteCopyV1 = async ({ text, how }) => {
  const styleGuide =
    how === "shorter"
      ? "Make it significantly shorter, punchier, and scannable (max 2 short paragraphs)."
      : how === "warmer"
        ? "Make it warmer, more conversational, and human while keeping it professional."
        : "Rewrite in natural, modern Indian Hinglish (English + light conversational Hindi in Latin script).";

  const prompt = `
Rewrite the following social media caption.
Instruction: ${styleGuide}

Original Caption:
"""
${text}
"""

Return ONLY valid JSON: { "rewritten": "your rewritten caption here" }
`.trim();

  const data = await callJson(prompt, 1024);
  return data.rewritten || text;
};
