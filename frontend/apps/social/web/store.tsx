import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Account, Audit, AutoRule, Brand, Comment, Competitor, Plan, Post } from '../contracts/index';
import { SAMPLE_ACCOUNTS, SAMPLE_BRAND, SAMPLE_COMMENTS, SAMPLE_RULES, addDays, isoDay, samplePublished } from './api/mock';

/**
 * What the Social screens share while the backend does not exist: the brand kit, the audit, the plan, the posts and
 * their schedule. Kept in this browser (localStorage) so a review can be closed and picked up again. With a backend,
 * each of these becomes a read from web/api/client.ts and this file goes.
 */
export interface SocialState {
  brand: Brand; audit: Audit | null; competitors: Competitor[]; plan: Plan | null; posts: Post[];
  rules: AutoRule[]; accounts: Account[]; comments: Comment[];
  /** Days the demo clock has been moved forward, to watch scheduled posts go out. */
  ahead: number;
}
const KEY = 'social.review.v1';
const fresh = (): SocialState => ({
  brand: SAMPLE_BRAND, audit: null, competitors: [], plan: null, posts: samplePublished(SAMPLE_BRAND, new Date()),
  rules: SAMPLE_RULES, accounts: SAMPLE_ACCOUNTS, comments: SAMPLE_COMMENTS, ahead: 0,
});
function load(): SocialState {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...fresh(), ...(JSON.parse(raw) as Partial<SocialState>) };
  } catch { /* An unreadable save starts again from the sample. */ }
  return fresh();
}

/** Every scheduled target whose time has come is published. In real use the backend's publisher does this. */
function publishDue(posts: Post[], now: Date): Post[] {
  const stamp = `${isoDay(now)}T${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  let changed = false;
  const next = posts.map((p) => {
    if (!p.targets.some((t) => t.status === 'scheduled' && `${t.date}T${t.time}` <= stamp)) return p;
    changed = true;
    const targets = p.targets.map((t) => (t.status === 'scheduled' && `${t.date}T${t.time}` <= stamp ? { ...t, status: 'published' as const } : t));
    const seed = p.headline.length * 37;
    return { ...p, targets, metrics: p.metrics ?? { reach: 1800 + (seed % 5200), likes: 60 + (seed % 240), comments: 4 + (seed % 30), saves: 8 + (seed % 90), enquiries: seed % 6 } };
  });
  return changed ? next : posts;
}

interface SocialStore {
  state: SocialState;
  set: (change: Partial<SocialState> | ((s: SocialState) => Partial<SocialState>)) => void;
  updatePost: (id: string, change: Partial<Post>) => void;
  removePost: (id: string) => void;
  /** The demo's "now": the real time plus the days moved ahead. */
  now: Date;
  reset: () => void;
}
const Ctx = createContext<SocialStore | null>(null);

export function SocialProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<SocialState>(load);
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* A full store only loses the review's memory. */ } }, [state]);
  const set = useCallback<SocialStore['set']>((change) => setState((s) => ({ ...s, ...(typeof change === 'function' ? change(s) : change) })), []);
  const now = useMemo(() => addDays(new Date(), state.ahead), [state.ahead]);
  // Publishing: checked when the screens open, every half minute, and whenever the schedule or the clock changes.
  useEffect(() => {
    const run = () => setState((s) => { const posts = publishDue(s.posts, addDays(new Date(), s.ahead)); return posts === s.posts ? s : { ...s, posts }; });
    run();
    const timer = setInterval(run, 30_000);
    return () => clearInterval(timer);
  }, [state.ahead, state.posts]);
  const store = useMemo<SocialStore>(() => ({
    state, set, now,
    updatePost: (id, change) => setState((s) => ({ ...s, posts: s.posts.map((p) => (p.id === id ? { ...p, ...change } : p)) })),
    removePost: (id) => setState((s) => ({ ...s, posts: s.posts.filter((p) => p.id !== id) })),
    reset: () => setState(fresh()),
  }), [state, set, now]);
  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}
export function useSocial(): SocialStore {
  const store = useContext(Ctx);
  if (!store) throw new Error('useSocial must be used inside SocialProvider.');
  return store;
}
