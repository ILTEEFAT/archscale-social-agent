import fs from "fs/promises";
import path from "path";
import { GoogleGenAI } from "@google/genai";

const ensureCleanPrompt = (prompt) => {
  const base = String(
    prompt || "Modern minimalist architecture photography",
  ).trim();
  return /no text/i.test(base)
    ? base
    : `${base}, no text, no letters, no watermark`;
};

const saveBufferToUploads = async (buffer, ext = "png") => {
  const fileName = `post-${Date.now()}-${Math.round(Math.random() * 1e6)}.${ext}`;
  const uploadsDir = path.resolve("uploads");
  await fs.mkdir(uploadsDir, { recursive: true });
  const filePath = path.join(uploadsDir, fileName);
  await fs.writeFile(filePath, buffer);

  const baseUrl =
    process.env.BASE_URL || `http://localhost:${process.env.PORT || 5000}`;
  return `${baseUrl}/uploads/${fileName}`;
};

// Primary: Gemini Imagen (if GEMINI_IMAGE_MODEL is configured in .env)
const tryGeminiImagen = async (prompt) => {
  if (!process.env.GEMINI_API_KEY || !process.env.GEMINI_IMAGE_MODEL)
    return null;

  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  const response = await ai.models.generateImages({
    model: process.env.GEMINI_IMAGE_MODEL,
    prompt,
    config: {
      numberOfImages: 1,
      aspectRatio: "1:1",
    },
  });

  const base64 = response?.generatedImages?.[0]?.image?.imageBytes;
  if (!base64) return null;
  return Buffer.from(base64, "base64");
};

// Fallback 1: Pollinations (shortened & sanitized URL to prevent 400 errors)
const tryPollinationsImage = async (prompt) => {
  const shortPrompt = prompt
    .replace(/[^a-zA-Z0-9,\s-]/g, "")
    .trim()
    .slice(0, 180);

  const encoded = encodeURIComponent(shortPrompt);
  const url = `https://image.pollinations.ai/prompt/${encoded}?width=1024&height=1024&nologo=true`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 25000);

  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { "User-Agent": "ArchScale-Social-Agent/1.0" },
    });
    if (!res.ok) {
      throw new Error(`Pollinations returned ${res.status}`);
    }
    const contentType = res.headers.get("content-type") || "";
    if (!contentType.startsWith("image/")) {
      throw new Error(`Unexpected content-type: ${contentType}`);
    }
    const arrayBuffer = await res.arrayBuffer();
    return Buffer.from(arrayBuffer);
  } finally {
    clearTimeout(timer);
  }
};

// Fallback 2: Guaranteed high-res architectural photo via Picsum (saved locally, zero CORS issues)
const fetchPicsumFallback = async () => {
  const url = `https://picsum.photos/1080/1080`;
  const res = await fetch(url, { redirect: "follow" });
  if (!res.ok) {
    throw new Error(`Picsum fallback returned ${res.status}`);
  }
  const arrayBuffer = await res.arrayBuffer();
  return Buffer.from(arrayBuffer);
};

export const generateAndSaveVisual = async (rawPrompt) => {
  const prompt = ensureCleanPrompt(rawPrompt);

  try {
    const geminiBuffer = await tryGeminiImagen(prompt);
    if (geminiBuffer) {
      const assetUrl = await saveBufferToUploads(geminiBuffer, "png");
      return { assetUrl, provider: "gemini-imagen" };
    }
  } catch (err) {
    console.warn(`⚠️ Gemini Imagen skipped (${err.message}).`);
  }

  try {
    const pollinationsBuffer = await tryPollinationsImage(prompt);
    const assetUrl = await saveBufferToUploads(pollinationsBuffer, "jpg");
    return { assetUrl, provider: "pollinations-local" };
  } catch (err) {
    console.warn(
      `⚠️ Pollinations failed (${err.message}). Using Picsum local fallback...`,
    );
  }

  const fallbackBuffer = await fetchPicsumFallback();
  const assetUrl = await saveBufferToUploads(fallbackBuffer, "jpg");
  return { assetUrl, provider: "picsum-local-fallback" };
};
