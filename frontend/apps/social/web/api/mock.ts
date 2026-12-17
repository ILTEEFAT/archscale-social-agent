import type { Account, Audit, AutoRule, Brand, Comment, Competitor, Format, Frequency, Idea, Plan, PlanLength, Platform, Post, Target } from '../../contracts/index';
import { PLAN_WEEKS } from '../../contracts/index';

/**
 * Sample data for the screens, until the backend exists: one architecture and interior design studio in Indore.
 * Everything here is made up. Nothing is read from a real profile.
 */

let seq = 0;
export const newId = (prefix: string) => `${prefix}_${Date.now().toString(36)}_${(seq++).toString(36)}`;

export const isoDay = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const fromIso = (s: string) => { const [y, m, d] = s.split('-').map(Number); return new Date(y ?? 1970, (m ?? 1) - 1, d ?? 1); };
export const addDays = (d: Date, n: number) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
/** The Monday of the week a day is in. */
export const mondayOf = (d: Date) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); return addDays(x, -((x.getDay() + 6) % 7)); };

export const PILLARS = ['Project stories', 'Design tips', 'Materials & budget', 'Behind the site', 'Client voices'];

export const SAMPLE_BRAND: Brand = {
  name: 'Studio Aangan', tagline: 'Homes that feel like you', website: 'studioaangan.example', phone: '98260 00000', city: 'Indore',
  industry: 'Architecture & interior design', audience: 'Families in Indore, Bhopal and Ujjain building or renovating a home in the next 12 months',
  primary: '#8A4B2D', secondary: '#2F4A3F', accent: '#D9A441',
  headingFont: 'Plus Jakarta Sans', bodyFont: 'Noto Sans',
  voice: ['Warm', 'Clear', 'Practical'], voiceNote: 'Talk like a trusted family architect. Plain words, real budgets in rupees, no jargon. A little Hindi is welcome.',
  pillars: PILLARS, hashtags: ['IndoreInteriors', 'IndoreArchitect', 'HomeDesignIndia', 'StudioAangan'], cta: 'WhatsApp us for a free 20-minute consult',
  logoUrl: null, savedAt: null,
};

export const SAMPLE_ACCOUNTS: Account[] = [
  { platform: 'instagram', connected: true, handle: '@studioaangan' },
  { platform: 'linkedin', connected: true, handle: 'Studio Aangan' },
  { platform: 'facebook', connected: false, handle: '' },
  { platform: 'youtube', connected: false, handle: '' },
  { platform: 'pinterest', connected: false, handle: '' },
  { platform: 'google', connected: false, handle: '' },
];

/** What the address says about itself: the platform and the handle. Nothing is fetched. */
export function readProfileUrl(raw: string): { platform: Platform; handle: string } | null {
  const text = raw.trim();
  if (!text) return null;
  const hosts: [RegExp, Platform][] = [[/instagram\.com/i, 'instagram'], [/linkedin\.com/i, 'linkedin'], [/facebook\.com|fb\.com/i, 'facebook'], [/youtube\.com|youtu\.be/i, 'youtube'], [/pinterest\./i, 'pinterest'], [/g\.page|google\.com\/maps|business\.google/i, 'google']];
  const hit = hosts.find(([re]) => re.test(text));
  if (!hit) return /^@[\w.]{2,}$/.test(text) ? { platform: 'instagram', handle: text } : null;
  const tail = text.replace(/^https?:\/\//i, '').replace(/[?#].*$/, '').split('/').filter(Boolean).slice(1).filter((p) => !['in', 'company', 'channel', 'c'].includes(p));
  const handle = tail[0]?.replace(/^@/, '');
  return handle ? { platform: hit[1], handle: `@${handle}` } : null;
}

export function sampleAudit(profileUrl: string, platform: Platform, handle: string, brand: Brand): Audit {
  const today = new Date();
  const ago = (n: number) => isoDay(addDays(today, -n));
  return {
    profileUrl, platform, handle, name: brand.name, bio: `${brand.industry} · ${brand.city} · ${brand.tagline}`,
    followers: 4820, following: 612, postCount: 214, engagementRate: 2.1, postsPerWeek: 1.4,
    brandScore: 62, growthScore: 48,
    brandParts: [
      { label: 'Profile & bio', score: 70, note: 'Clear about what you do. No city or phone in the bio, so local families cannot tell you are near them.' },
      { label: 'Visual consistency', score: 55, note: 'Three different fonts and five colours in the last 12 posts. The feed does not look like one studio.' },
      { label: 'Voice', score: 68, note: 'Captions are warm, but half of them are one line. People do not learn why to choose you.' },
      { label: 'Call to action', score: 40, note: 'Only 3 of the last 30 posts ask people to do something.' },
    ],
    growthParts: [
      { label: 'Posting rhythm', score: 35, note: 'About 1.4 posts a week, with two gaps of 10 days. Studios growing fastest post 4 to 5 times.' },
      { label: 'Format mix', score: 45, note: '82% single photos. Reels reach four times more people for you, but you made only two.' },
      { label: 'Engagement', score: 58, note: '2.1% engagement. Healthy for your size is 3% or more.' },
      { label: 'Enquiries from social', score: 50, note: 'No link in bio and no WhatsApp button, so interest has nowhere to go.' },
    ],
    strengths: ['Before and after posts get three times your usual saves', 'Site photos with the team get the most comments', 'Your project photography is strong'],
    gaps: ['No regular rhythm', 'Almost no reels or carousels', 'Budgets and timelines are never mentioned, though people ask in comments', 'No call to action'],
    formatMix: [
      { format: 'Photo', share: 82, engagement: 1.6 }, { format: 'Carousel', share: 11, engagement: 3.9 }, { format: 'Reel', share: 5, engagement: 6.2 }, { format: 'Story', share: 2, engagement: 1.1 },
    ],
    bestTimes: ['Tue 7:30 PM', 'Thu 8:00 PM', 'Sat 11:00 AM', 'Sun 10:30 AM'],
    topics: ['Before & after', 'Modular kitchens', 'Budget breakdowns', 'Site progress', 'Vastu questions'],
    posts: [
      { id: 'ap1', title: 'Before & after: 3BHK in Vijay Nagar', format: 'carousel', likes: 412, comments: 38, saves: 121, reach: 9800, postedOn: ago(9), verdict: 'top', why: 'Shows a clear change, and people saved it for their own home.' },
      { id: 'ap2', title: 'Site day: slab casting at the Rau villa', format: 'reel', likes: 356, comments: 44, saves: 32, reach: 14200, postedOn: ago(16), verdict: 'top', why: 'Real site, real people. Reels are shown to people who do not follow you yet.' },
      { id: 'ap3', title: 'Kitchen for a family of six', format: 'post', likes: 188, comments: 21, saves: 64, reach: 4100, postedOn: ago(23), verdict: 'average', why: 'Good photo, but the caption does not say the budget or the time it took.' },
      { id: 'ap4', title: 'Happy Diwali from the team', format: 'post', likes: 96, comments: 4, saves: 1, reach: 1900, postedOn: ago(41), verdict: 'weak', why: 'Greetings get likes from friends, not enquiries.' },
      { id: 'ap5', title: 'Render: living room option B', format: 'post', likes: 74, comments: 2, saves: 6, reach: 1500, postedOn: ago(30), verdict: 'weak', why: 'A render with no story. Nothing to react to.' },
      { id: 'ap6', title: 'Why we love lime plaster', format: 'post', likes: 141, comments: 12, saves: 48, reach: 3300, postedOn: ago(36), verdict: 'average', why: 'People saved it. It would do better as a carousel with costs.' },
    ],
    recommendations: [
      { id: 'r1', title: 'Post 5 times a week on a fixed rhythm', why: 'Rhythm is your biggest gap. A plan removes the daily “what do I post” question.', impact: 'high', effort: 'easy' },
      { id: 'r2', title: 'Two reels a week from site visits', why: 'Your reels reach four times more people than photos.', impact: 'high', effort: 'some work' },
      { id: 'r3', title: 'One budget breakdown carousel a week', why: 'Budget questions are your most common comment, and competitors are not answering them.', impact: 'high', effort: 'easy' },
      { id: 'r4', title: 'End every post with one clear next step', why: 'Only 1 in 10 posts asks for anything. Use “WhatsApp us” with your number.', impact: 'medium', effort: 'easy' },
      { id: 'r5', title: 'One look for every post', why: 'Use your brand kit: one heading font, your three colours, logo in the same corner.', impact: 'medium', effort: 'easy' },
      { id: 'r6', title: 'Add city, phone and a link to the bio', why: 'Local families should see “Indore” and a way to reach you in two seconds.', impact: 'medium', effort: 'easy' },
    ],
    ranAt: new Date().toISOString(),
  };
}

const COMPETITOR_BANK: Omit<Competitor, 'id' | 'handle' | 'name'>[] = [
  { followers: 18400, engagementRate: 3.4, postsPerWeek: 5.5, topFormat: 'reel', themes: ['Home tours', 'Client reactions', 'Festive makeovers'], doingWell: 'A 30-second home tour reel every Friday, always with the client on camera.', yourOpening: 'They never talk about cost. A weekly budget breakdown would set you apart.' },
  { followers: 9200, engagementRate: 2.8, postsPerWeek: 4, topFormat: 'carousel', themes: ['Design tips', 'Material guides', 'Vastu'], doingWell: 'Carousels people save: “7 mistakes in a modular kitchen”.', yourOpening: 'Their tips are generic. Yours can show real Indore projects and prices.' },
  { followers: 31500, engagementRate: 1.9, postsPerWeek: 7, topFormat: 'post', themes: ['Luxury villas', 'Renders', 'Awards'], doingWell: 'Posts every single day and looks very polished.', yourOpening: 'Low engagement and no people in the feed. Warmth and site stories are your edge.' },
];
export function sampleCompetitor(raw: string, index: number): Competitor {
  const handle = raw.trim().replace(/^https?:\/\/(www\.)?instagram\.com\//i, '').replace(/\/.*$/, '').replace(/^@/, '') || 'studio';
  const bank = COMPETITOR_BANK[index % COMPETITOR_BANK.length] ?? COMPETITOR_BANK[0]!;
  const name = handle.replace(/[._]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  return { id: newId('comp'), handle: `@${handle}`, name, ...bank };
}
export const SAMPLE_COMPETITORS = ['@vastukala.designs', '@malwa.interiors'];

interface IdeaSeed { format: Format; pillar: string; title: string; hook: string; notes: string }
const IDEA_BANK: IdeaSeed[] = [
  { format: 'carousel', pillar: 'Project stories', title: 'Before & after: 3BHK in Vijay Nagar', hook: 'Same flat. 75 days apart.', notes: 'Six slides: old living room, new living room, kitchen, the one wall we moved, budget, client quote.' },
  { format: 'reel', pillar: 'Behind the site', title: 'A morning on site at the Rau villa', hook: 'What does an architect actually do on site at 7 AM?', notes: '20 seconds. Slab check, a word with the contractor, chai with the team.' },
  { format: 'post', pillar: 'Design tips', title: 'One mistake in every Indian kitchen', hook: 'Your kitchen platform is probably 2 inches too low.', notes: 'Right platform height by the cook’s height, with a simple sketch.' },
  { format: 'carousel', pillar: 'Materials & budget', title: 'What a ₹12 lakh interior really includes', hook: 'Where does ₹12 lakh go in a 2BHK?', notes: 'Honest split: kitchen, wardrobes, false ceiling, lighting, paint, loose furniture.' },
  { format: 'post', pillar: 'Client voices', title: 'The Sharma family, one year later', hook: '“We host every festival at home now.”', notes: 'Client photo in the living room, one quote, one line about the brief.' },
  { format: 'reel', pillar: 'Project stories', title: '30-second tour: courtyard house in Ujjain', hook: 'A house built around a neem tree.', notes: 'Walk from gate to courtyard to terrace. Text on screen, no voiceover.' },
  { format: 'story', pillar: 'Behind the site', title: 'Poll: marble or vitrified tiles?', hook: 'Help us settle a site debate.', notes: 'Poll sticker. Share the result tomorrow with a tip.' },
  { format: 'carousel', pillar: 'Design tips', title: '5 Vastu questions clients always ask', hook: 'Does the kitchen really have to face south-east?', notes: 'Plain answers, one per slide. Respectful, practical.' },
  { format: 'post', pillar: 'Materials & budget', title: 'Lime plaster vs paint for Malwa summers', hook: 'One of these keeps your walls 3°C cooler.', notes: 'Cost per square foot for both, and where each makes sense.' },
  { format: 'reel', pillar: 'Design tips', title: 'Make a small living room feel bigger', hook: 'Three changes, zero demolition.', notes: 'Mirror placement, low furniture, one light colour. Before and after clips.' },
  { format: 'post', pillar: 'Project stories', title: 'A pooja room that glows at dawn', hook: 'We turned the east window into the mandir’s backdrop.', notes: 'One strong photo, a short story of the brief.' },
  { format: 'carousel', pillar: 'Materials & budget', title: 'Modular kitchen: plywood, MDF or HDHMR?', hook: 'The board you choose decides if your kitchen lasts 5 years or 15.', notes: 'A simple comparison table, then our pick for Indore’s climate.' },
  { format: 'reel', pillar: 'Behind the site', title: 'How we check waterproofing before monsoon', hook: 'Do this pond test before the first rain.', notes: 'Terrace flooded for 48 hours, then the ceiling below.' },
  { format: 'post', pillar: 'Client voices', title: 'A WhatsApp message that made our week', hook: '“Papa has not left the balcony since Sunday.”', notes: 'Screenshot style, name hidden, with the balcony photo.' },
  { format: 'story', pillar: 'Design tips', title: 'Ask us anything: home renovation', hook: 'Renovating this year? Ask away.', notes: 'Question sticker. Answer the best five as a carousel next week.' },
  { format: 'carousel', pillar: 'Project stories', title: 'A 900 sq ft home for a family of six', hook: 'Six people, two bedrooms, zero clutter.', notes: 'Storage tricks slide by slide: bed drawers, loft, folding dining.' },
  { format: 'post', pillar: 'Design tips', title: 'Where to put switches so you stop walking back', hook: 'The two-way switch nobody plans for.', notes: 'A bedroom plan with switch points marked.' },
  { format: 'reel', pillar: 'Materials & budget', title: 'Inside our material library', hook: 'Touch before you choose.', notes: 'Quick cuts: laminates, stone, fabric swatches, hardware.' },
  { format: 'carousel', pillar: 'Materials & budget', title: 'How long does a home interior take?', hook: 'The honest timeline: 75 to 90 days.', notes: 'Week by week: design, approvals, factory, site, handover.' },
  { format: 'post', pillar: 'Behind the site', title: 'Meet Ramesh ji, our site supervisor', hook: '22 years, 140 homes, one notebook.', notes: 'Portrait on site, three lines about him.' },
  { format: 'reel', pillar: 'Client voices', title: 'Handing over the keys', hook: 'The moment we work 90 days for.', notes: 'Family walking in for the first time. Real reactions.' },
  { format: 'post', pillar: 'Design tips', title: 'Lighting a bedroom in three layers', hook: 'One tube light is why your bedroom feels like an office.', notes: 'Ambient, task and accent, with a simple diagram.' },
  { format: 'carousel', pillar: 'Design tips', title: '7 questions to ask before hiring a designer', hook: 'Ask these before you pay any advance.', notes: 'Scope, drawings, site visits, warranty, payment stages.' },
  { format: 'story', pillar: 'Project stories', title: 'This or that: two elevations', hook: 'Which facade would you build?', notes: 'Two renders side by side with a slider poll.' },
  { format: 'post', pillar: 'Materials & budget', title: 'What ₹1 lakh changes in a bathroom', hook: 'A small budget, used in the right three places.', notes: 'Fittings, lighting, one feature wall.' },
  { format: 'reel', pillar: 'Project stories', title: 'From sketch to site: a staircase', hook: 'This staircase started on a paper napkin.', notes: 'Sketch, 3D, fabrication, final shot.' },
  { format: 'post', pillar: 'Client voices', title: 'Why the Jains chose a courtyard', hook: '“We wanted to see the sky from the kitchen.”', notes: 'Client quote over the courtyard photo.' },
  { format: 'carousel', pillar: 'Behind the site', title: 'A day in our studio', hook: 'Nine people, forty drawings, one deadline.', notes: 'Team at work, the material wall, the model table.' },
];
const THEMES = ['Show the work', 'Answer the budget question', 'Open the site gates', 'Let clients speak'];
/** Which weekdays (0 = Monday) get an idea for each rhythm: evenings on weekdays, a morning at the weekend. */
const DAYS_FOR: Record<Frequency, number[]> = { daily: [0, 1, 2, 3, 4, 5, 6], five: [0, 1, 3, 4, 5], three: [1, 3, 5] };

export function samplePlan(length: PlanLength, frequency: Frequency, formats: Format[], brand: Brand): Plan {
  const weeks = PLAN_WEEKS[length];
  const allowed = IDEA_BANK.filter((i) => formats.includes(i.format));
  const bank = allowed.length > 0 ? allowed : IDEA_BANK;
  const ideas: Idea[] = [];
  let n = 0;
  for (let week = 0; week < weeks; week++) {
    for (const day of DAYS_FOR[frequency]) {
      const seed = bank[n % bank.length]!;
      n++;
      ideas.push({ id: newId('idea'), week, day, ...seed, cta: brand.cta });
    }
  }
  return { length, frequency, formats, themes: THEMES.slice(0, weeks), ideas, generatedAt: new Date().toISOString(), savedAt: null };
}

const BODY: Record<string, string> = {
  'Project stories': 'Every home starts with how a family lives, not with a catalogue. Here is how this one came together, and what we would do the same way again.',
  'Design tips': 'A small decision on paper saves a big cost on site. Save this for when you plan your own home.',
  'Materials & budget': 'We believe in telling you the numbers before you ask. Prices are for Indore, this season, and will vary with your site.',
  'Behind the site': 'Good design is finished on site, not on screen. This is the part of our work most people never see.',
  'Client voices': 'The best review is a family that loves coming home. Shared with their permission.',
};
const tagOf = (text: string) => text.replace(/[^A-Za-z0-9 ]/g, ' ').split(' ').filter(Boolean).map((w) => w[0]!.toUpperCase() + w.slice(1)).join('');

/** One idea made into a post in the studio's brand: the words for the graphic, the caption, hashtags and call to action. */
export function samplePost(idea: Idea, brand: Brand, index: number): Post {
  const slides = idea.format === 'carousel' ? [idea.hook, ...idea.notes.split(/[:,.]/).map((s) => s.trim()).filter((s) => s.length > 3).slice(1, 5).map((s) => s[0]!.toUpperCase() + s.slice(1)), brand.cta] : [];
  const scenes = idea.format === 'reel' ? ['0–3s  Hook on screen: ' + idea.hook, '3–12s  ' + idea.notes, '12–18s  The result, slow pan', '18–20s  Logo and “' + brand.cta + '”'] : [];
  return {
    id: newId('post'), ideaId: idea.id, format: idea.format, pillar: idea.pillar,
    headline: idea.hook, caption: `${idea.hook}\n\n${idea.title}. ${BODY[idea.pillar] ?? ''}\n\n${brand.name}, ${brand.city}.`,
    hashtags: [...brand.hashtags.slice(0, 3), tagOf(idea.pillar)], cta: idea.cta || brand.cta,
    art: { style: index % 3, motif: index % 4, removed: false, imageUrl: null }, slides, scenes,
    approved: false, targets: [], metrics: null,
  };
}

/** Last week's posts, already out, so the calendar and the numbers have something to show. */
export function samplePublished(brand: Brand, today: Date): Post[] {
  const last = addDays(mondayOf(today), -7);
  const rows: [number, number, string, Platform[], Post['metrics']][] = [
    [0, 1, '19:30', ['instagram', 'linkedin'], { reach: 9800, likes: 412, comments: 38, saves: 121, enquiries: 6 }],
    [3, 3, '20:00', ['instagram'], { reach: 6100, likes: 233, comments: 19, saves: 164, enquiries: 9 }],
    [1, 5, '11:00', ['instagram'], { reach: 14200, likes: 356, comments: 44, saves: 32, enquiries: 4 }],
    [4, 6, '10:30', ['instagram', 'linkedin'], { reach: 3900, likes: 171, comments: 27, saves: 22, enquiries: 3 }],
  ];
  return rows.map(([bank, day, time, platforms, metrics], i) => {
    const seed = IDEA_BANK[bank]!;
    const idea: Idea = { id: newId('idea'), week: 0, day, ...seed, cta: brand.cta };
    const date = isoDay(addDays(last, day));
    const targets: Target[] = platforms.map((platform) => ({ platform, date, time, status: 'published' }));
    return { ...samplePost(idea, brand, i + 1), ideaId: null, approved: true, targets, metrics };
  });
}

export const SAMPLE_RULES: AutoRule[] = [
  { id: 'rule1', keyword: 'BUDGET', trigger: 'comment', platform: 'instagram', reply: 'Namaste! Here is our 2BHK interior budget guide. Tell us your flat size and we will share a rough estimate.', asset: 'Interior-budget-guide-2026.pdf', active: true, sent: 148, leads: 31 },
  { id: 'rule2', keyword: 'KITCHEN', trigger: 'dm', platform: 'instagram', reply: 'Thank you for writing in. Sharing our modular kitchen checklist. Would you like a call this week?', asset: 'Modular-kitchen-checklist.pdf', active: true, sent: 86, leads: 17 },
  { id: 'rule3', keyword: 'VASTU', trigger: 'comment', platform: 'facebook', reply: 'Sending you our simple Vastu guide for new homes.', asset: 'Vastu-basics.pdf', active: false, sent: 0, leads: 0 },
];
export const SAMPLE_ASSETS = ['Interior-budget-guide-2026.pdf', 'Modular-kitchen-checklist.pdf', 'Vastu-basics.pdf', 'Studio-Aangan-portfolio.pdf', 'Material-price-list.pdf'];

export const SAMPLE_COMMENTS: Comment[] = [
  { id: 'c1', platform: 'instagram', author: 'neha.builds', text: 'What would this cost for a 1400 sq ft flat in Nipania?', postTitle: 'Before & after: 3BHK in Vijay Nagar', when: '2 hours ago', replied: false, intent: 'enquiry' },
  { id: 'c2', platform: 'instagram', author: 'rohit_jain87', text: 'BUDGET', postTitle: 'What a ₹12 lakh interior really includes', when: '5 hours ago', replied: true, intent: 'enquiry' },
  { id: 'c3', platform: 'linkedin', author: 'Anita Verma', text: 'Beautiful use of the courtyard. Who did the stone work?', postTitle: 'Before & after: 3BHK in Vijay Nagar', when: 'Yesterday', replied: false, intent: 'question' },
  { id: 'c4', platform: 'instagram', author: 'the.malwa.home', text: 'This is exactly what our living room needs!', postTitle: 'A morning on site at the Rau villa', when: 'Yesterday', replied: false, intent: 'praise' },
  { id: 'c5', platform: 'instagram', author: 'kapil.agrawal', text: 'Do you take projects in Dewas?', postTitle: 'The Sharma family, one year later', when: '2 days ago', replied: false, intent: 'enquiry' },
];

/** Reach and enquiries for the last eight weeks. */
export const SAMPLE_TREND = [
  { week: 'W1', reach: 6200, engagement: 190, enquiries: 3 }, { week: 'W2', reach: 5400, engagement: 160, enquiries: 2 }, { week: 'W3', reach: 8100, engagement: 260, enquiries: 5 },
  { week: 'W4', reach: 7300, engagement: 240, enquiries: 4 }, { week: 'W5', reach: 12400, engagement: 410, enquiries: 8 }, { week: 'W6', reach: 15800, engagement: 520, enquiries: 11 },
  { week: 'W7', reach: 21900, engagement: 760, enquiries: 15 }, { week: 'W8', reach: 34000, engagement: 1126, enquiries: 22 },
];
export const SAMPLE_BY_PLATFORM = [
  { platform: 'Instagram', reach: 27400, enquiries: 17 }, { platform: 'LinkedIn', reach: 6600, enquiries: 5 },
];

/** The best time to post on a weekday (0 = Monday): evenings in the week, late morning at the weekend. */
export const bestTime = (day: number) => (day === 5 ? '11:00' : day === 6 ? '10:30' : day === 1 ? '19:30' : '20:00');
