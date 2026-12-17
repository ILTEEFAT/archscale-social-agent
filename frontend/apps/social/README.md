# Social

Where a studio audits its social profile, gets a content plan, has the posts made in its brand, schedules them across
its accounts and sees what came of it. On the Growth rail, at `/apps/social`.

**Stage S1: the screens only.** Every screen is built with the shared kit (`@archscaleguidestudio/ui`) and runs on
sample data, so the whole flow can be clicked through and reviewed. There is no backend, no database and no platform
manifest yet; nothing is read from or posted to a real account.

## The flow, and the side menu

| Page | What happens there |
|---|---|
| Start here | The six steps, what is done, and the one thing to do next. |
| Audit & competitors | Paste a profile link or use a connected account. Brand score, Growth score, a post-by-post review, content analysis, competitors side by side, and what to do in order. One module: the competitor view is a tab of the audit, because both answer "what should I post". |
| Brand kit | Logo, colours, fonts, voice, pillars, hashtags, call to action, with a live preview of a post. |
| Content plan | 7, 15 or 30 days of ideas as weekdays across and weeks down. Not dated. Double-click a day to edit, drag to move or swap, delete, add, rename a week's theme, save. |
| Create posts | Each remaining idea made into a post, carousel or reel in the brand kit: graphic, caption, hashtags, call to action. Edit or delete the graphic and each piece of copy on its own, then approve. |
| Calendar & publishing | Real dates. Drag approved posts from the tray onto a day, drag scheduled ones to another day, choose apps, date and time, same time everywhere or staggered. Posts publish when their time comes and show as Published. |
| Auto replies | A keyword in a comment or message sends a message and a file privately. |
| Results | Posting numbers and the comments that need an answer. |
| Connected accounts | Instagram, LinkedIn, Facebook, YouTube Shorts, Pinterest, Google Business. |

## Where things are

- `web/app.tsx`: the only file the shell reads. `web/SocialRoutes.tsx`: the addresses.
- `contracts/index.ts`: the shapes shared with the backend to come, and its endpoint names (`ENDPOINTS`).
- `web/api/client.ts`: every call the screens make. `USE_MOCK = true` runs on `web/api/mock.ts`; set it to `false` and
  the same functions call `/api/social/v1` (or `VITE_SOCIAL_API_URL`). No screen changes.
- `web/store.tsx`: what the screens share during the review, kept in the browser (localStorage). It also stands in for
  the publisher: a scheduled target whose time has come is marked published. With a backend this file goes.
- `web/parts.tsx`, `web/social.css`: the few shared pieces the kit does not have (the plan grid, the publishing
  calendar with post thumbnails, platform marks, a post's graphic).
- `web/PostEditor.tsx`: one post's graphic, words and schedule, opened from Create posts and from the calendar.

## Still to build

- **The backend** (`api/`, `db/`, `platform/manifest.json`) on `toolkit/app-backend.ts`: audits (Google AI Studio),
  competitor reading (Apify), plan and post writing, the scheduler and the publishers for each platform, auto replies
  through the platforms' messaging APIs, and analytics.
- **Real graphics.** A post's graphic here is a drawing made from the brand kit so the flow can be reviewed. In the
  product each one should be a TintBox design made through `toolkit/graphic.ts` (the Graphic Engine), so "Fine-tune the
  design in TintBox" opens that design. TintBox's README already names Social as the app that schedules and posts.
- **The brand kit's source.** Organisation and TintBox already hold a studio brand; Social should read it rather than
  keep a second copy.
- **Media library** (Space Drive) for the studio's own photos and the files auto replies send.
- Keyboard moves in the plan grid and the calendar (today: Enter opens, Delete removes; moving is by drag or the editor).
