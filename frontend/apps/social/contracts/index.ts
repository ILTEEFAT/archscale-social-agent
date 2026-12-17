/**
 * Social: the shapes its screens and its backend share. Screens never build these by hand from a response; the API
 * client (web/api/client.ts) returns them, from sample data today and from `/api/social/v1` once the backend exists.
 */

export const PLATFORMS = ['instagram', 'linkedin', 'facebook', 'youtube', 'pinterest', 'google'] as const;
export type Platform = (typeof PLATFORMS)[number];
export const PLATFORM_LABEL: Record<Platform, string> = {
  instagram: 'Instagram', linkedin: 'LinkedIn', facebook: 'Facebook', youtube: 'YouTube Shorts', pinterest: 'Pinterest', google: 'Google Business',
};

export const FORMATS = ['post', 'carousel', 'reel', 'story'] as const;
export type Format = (typeof FORMATS)[number];
export const FORMAT_LABEL: Record<Format, string> = { post: 'Post', carousel: 'Carousel', reel: 'Reel', story: 'Story' };

export const PLAN_LENGTHS = [7, 15, 30] as const;
export type PlanLength = (typeof PLAN_LENGTHS)[number];
/** A plan is shown as whole weeks, Monday to Sunday: 7 days is one week, 15 days two, 30 days four. */
export const PLAN_WEEKS: Record<PlanLength, number> = { 7: 1, 15: 2, 30: 4 };
export type Frequency = 'daily' | 'five' | 'three';
export const FREQUENCY_LABEL: Record<Frequency, string> = { daily: 'Every day', five: '5 a week', three: '3 a week' };

export interface Brand {
  name: string; tagline: string; website: string; phone: string; city: string; industry: string; audience: string;
  primary: string; secondary: string; accent: string;
  headingFont: string; bodyFont: string;
  voice: string[]; voiceNote: string;
  pillars: string[]; hashtags: string[]; cta: string;
  logoUrl: string | null;
  savedAt: string | null;
}

export interface ScorePart { label: string; score: number; note: string }
export interface AuditedPost { id: string; title: string; format: Format; likes: number; comments: number; saves: number; reach: number; postedOn: string; verdict: 'top' | 'average' | 'weak'; why: string }
export interface Recommendation { id: string; title: string; why: string; impact: 'high' | 'medium'; effort: 'easy' | 'some work' }
export interface Audit {
  profileUrl: string; platform: Platform; handle: string; name: string; bio: string;
  followers: number; following: number; postCount: number; engagementRate: number; postsPerWeek: number;
  brandScore: number; growthScore: number; brandParts: ScorePart[]; growthParts: ScorePart[];
  strengths: string[]; gaps: string[];
  formatMix: { format: string; share: number; engagement: number }[];
  bestTimes: string[]; topics: string[];
  posts: AuditedPost[]; recommendations: Recommendation[];
  ranAt: string;
}
export interface Competitor {
  id: string; handle: string; name: string; followers: number; engagementRate: number; postsPerWeek: number;
  topFormat: Format; themes: string[]; doingWell: string; yourOpening: string;
}

/** One idea in the plan grid: a day of a week, not yet a dated post. */
export interface Idea {
  id: string; week: number; day: number;
  format: Format; pillar: string; title: string; hook: string; notes: string; cta: string;
}
export interface Plan {
  length: PlanLength; frequency: Frequency; formats: Format[];
  themes: string[]; ideas: Idea[];
  generatedAt: string; savedAt: string | null;
}

export type TargetStatus = 'scheduled' | 'published' | 'failed';
/** One place a post goes out: the platform, and its own date and time (so a post can be staggered). */
export interface Target { platform: Platform; date: string; time: string; status: TargetStatus }
export type PostStatus = 'draft' | 'approved' | 'scheduled' | 'published';
export interface PostArt { style: number; motif: number; removed: boolean; imageUrl: string | null }
export interface PostMetrics { reach: number; likes: number; comments: number; saves: number; enquiries: number }
export interface Post {
  id: string; ideaId: string | null; format: Format; pillar: string;
  headline: string; caption: string; hashtags: string[]; cta: string;
  art: PostArt; slides: string[]; scenes: string[];
  approved: boolean; targets: Target[];
  metrics: PostMetrics | null;
}
/** A post's one status, from its parts. */
export function postStatus(p: Post): PostStatus {
  if (p.targets.length > 0 && p.targets.every((t) => t.status === 'published')) return 'published';
  if (p.targets.length > 0) return 'scheduled';
  return p.approved ? 'approved' : 'draft';
}

export interface AutoRule {
  id: string; keyword: string; trigger: 'dm' | 'comment'; platform: Platform;
  reply: string; asset: string; active: boolean; sent: number; leads: number;
}
export interface Account { platform: Platform; connected: boolean; handle: string }
export interface Comment { id: string; platform: Platform; author: string; text: string; postTitle: string; when: string; replied: boolean; intent: 'enquiry' | 'praise' | 'question' }

/** The backend's addresses, under `/api/social/v1`. The names follow the studio's module list (posts, drafts, media, campaigns). */
export const ENDPOINTS = {
  audit: 'POST /audits', competitors: 'POST /competitors/analyse',
  brand: 'PUT /brand', brandLogo: 'POST /media',
  planGenerate: 'POST /plans/generate', planSave: 'PUT /plans/current',
  postsGenerate: 'POST /posts/generate', post: 'PUT /posts/:id', postDelete: 'DELETE /posts/:id', drafts: 'GET /drafts',
  schedule: 'PUT /posts/:id/schedule', campaigns: 'GET /campaigns',
  rules: 'GET /auto-replies', rule: 'PUT /auto-replies/:id',
  analytics: 'GET /analytics', comments: 'GET /comments', accounts: 'GET /accounts',
} as const;
