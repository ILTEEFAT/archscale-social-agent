import type {
  Audit,
  Brand,
  Competitor,
  Format,
  Frequency,
  Idea,
  Plan,
  PlanLength,
  Platform,
  Post,
} from "../../contracts/index";
import {
  readProfileUrl,
  sampleAudit,
  sampleCompetitor,
  samplePlan,
  samplePost,
} from "./mock";

/**
 * Every call the screens make goes through this file.
 *
 * USE_MOCK = true: the screens run on sample data with short waits, so the whole flow can be clicked through with no
 * backend. Set it to false and each function calls the backend at API_BASE instead; no screen changes.
 */
export const USE_MOCK = false;
const API_BASE =
  (import.meta.env.VITE_SOCIAL_API_URL as string | undefined) ||
  "/api/social/v1";

const wait = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));
export const words = (e: unknown) =>
  e instanceof Error ? e.message : "Something went wrong. Please try again.";

async function call<T>(
  method: string,
  path: string,
  body?: unknown,
): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method,
      credentials: "include",
      ...(body === undefined
        ? {}
        : {
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
          }),
    });
  } catch {
    throw new Error("The Social backend is not running yet.");
  }
  const json = (await res.json().catch(() => null)) as {
    data?: T;
    message?: string;
  } | null;
  if (!res.ok || !json || json.data === undefined)
    throw new Error(json?.message || `The request failed (${res.status}).`);
  return json.data;
}

export const api = {
  /** POST /audits: reads a public profile and scores it. */
  async audit(profileUrl: string, brand: Brand): Promise<Audit> {
    const read = readProfileUrl(profileUrl);
    if (!read)
      throw new Error(
        "That does not look like a profile link. Paste the full address, for example instagram.com/yourstudio.",
      );
    if (!USE_MOCK) return call("POST", "/audits", { profileUrl });
    await wait(3600);
    return sampleAudit(profileUrl, read.platform, read.handle, brand);
  },
  /** POST /competitors/analyse */
  async competitor(handle: string, index: number): Promise<Competitor> {
    if (handle.trim().length < 3)
      throw new Error("Type a handle or paste a profile link.");
    if (!USE_MOCK) return call("POST", "/competitors/analyse", { handle });
    await wait(1400);
    return sampleCompetitor(handle, index);
  },
  /** PUT /brand */
  async saveBrand(brand: Brand): Promise<Brand> {
    if (!brand.name.trim())
      throw new Error("Give your studio a name before saving.");
    if (!USE_MOCK) return call("PUT", "/brand", brand);
    await wait(700);
    return { ...brand, savedAt: new Date().toISOString() };
  },
  /** POST /plans/generate */
  async generatePlan(
    length: PlanLength,
    frequency: Frequency,
    formats: Format[],
    brand: Brand,
  ): Promise<Plan> {
    if (formats.length === 0)
      throw new Error("Choose at least one kind of content.");
    if (!USE_MOCK)
      return call("POST", "/plans/generate", { length, frequency, formats });
    await wait(2600);
    return samplePlan(length, frequency, formats, brand);
  },
  /** PUT /plans/current */
  async savePlan(plan: Plan): Promise<Plan> {
    if (!USE_MOCK) return call("PUT", "/plans/current", plan);
    await wait(500);
    return { ...plan, savedAt: new Date().toISOString() };
  },
  /** POST /posts/generate, one idea at a time so the screen can show each post as it arrives. */
  async makePost(idea: Idea, brand: Brand, index: number): Promise<Post> {
    if (!USE_MOCK) return call("POST", "/posts/generate", { ideaId: idea.id });
    await wait(420);
    return samplePost(idea, brand, index);
  },
  /** POST /posts/:id/rewrite */
  async rewrite(
    text: string,
    how: "shorter" | "warmer" | "hinglish",
  ): Promise<string> {
    if (!USE_MOCK) return call("POST", "/posts/rewrite", { text, how });
    await wait(700);
    const lines = text.split("\n").filter((l) => l.trim());
    if (how === "shorter") return lines.slice(0, 2).join("\n\n");
    if (how === "warmer")
      return `${text.trim()}\n\nBuilding or renovating this year? We would love to hear your plans.`;
    return `${lines[0] ?? ""}\n\nGhar sirf deewarein nahi hota. ${lines.slice(1).join(" ")}`;
  },
  /** POST /accounts/:platform/connect: in real use this opens the platform's own sign-in. */
  async connect(_platform: Platform): Promise<void> {
    if (!USE_MOCK) return call("POST", `/accounts/${_platform}/connect`);
    await wait(900);
  },
};
