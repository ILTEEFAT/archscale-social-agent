import { useMemo, useState, type DragEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Badge, Button, ButtonGroup, Chip, Flex, Icon, IconButton, SegmentedControl, Spacer, Text, Tooltip, useToast } from '@archscaleguidestudio/ui';
import { PLATFORM_LABEL, postStatus, type Platform, type Post, type Target } from '../../contracts/index';
import { addDays, bestTime, fromIso, isoDay, mondayOf } from '../api/mock';
import { PostEditor } from '../PostEditor';
import { FormatBadge, Meta, Page, PlatformMark, PlatformMarks, PostArt, WEEKDAYS, clock, shortDate } from '../parts';
import { useSocial } from '../store';

/** One card on the calendar: a post at one date and time, on one or more apps. A staggered post has several. */
interface Slot { key: string; post: Post; date: string; time: string; platforms: Platform[]; published: boolean }
/** What is being dragged: a post from the tray, or a slot already on the calendar. */
type Drag = { postId: string; from: { date: string; time: string } | null };

function slotsOf(posts: Post[], only: Platform | 'all'): Slot[] {
  const slots: Slot[] = [];
  for (const post of posts) {
    const groups = new Map<string, Target[]>();
    for (const t of post.targets) {
      if (only !== 'all' && t.platform !== only) continue;
      const k = `${t.date}T${t.time}`;
      groups.set(k, [...(groups.get(k) ?? []), t]);
    }
    for (const [k, list] of groups) slots.push({ key: `${post.id}@${k}`, post, date: list[0]!.date, time: list[0]!.time, platforms: list.map((t) => t.platform), published: list.every((t) => t.status === 'published') });
  }
  return slots.sort((a, b) => a.time.localeCompare(b.time));
}

/**
 * The real calendar: dates and times. Approved posts wait in the tray on the left; drag one onto a day to schedule it,
 * drag a scheduled one to another day to move it, and open any card to change its apps, its time or its content.
 * A post goes out on its own when its time comes and then shows as Published.
 */
export function CalendarScreen() {
  const toast = useToast();
  const go = useNavigate();
  const { state, set, now, updatePost } = useSocial();
  const { posts, brand, accounts, plan, ahead } = state;
  const [view, setView] = useState<'week' | 'month'>('week');
  const [anchor, setAnchor] = useState(() => isoDay(mondayOf(now)));
  const [only, setOnly] = useState<Platform | 'all'>('all');
  const [drag, setDrag] = useState<Drag | null>(null);
  const [over, setOver] = useState<string | null>(null);
  const [editing, setEditing] = useState<{ id: string; startDate?: string } | null>(null);

  const today = isoDay(now);
  const connected = accounts.filter((a) => a.connected).map((a) => a.platform);
  const slots = useMemo(() => slotsOf(posts, only), [posts, only]);
  const ready = posts.filter((p) => postStatus(p) === 'approved');
  const drafts = posts.filter((p) => postStatus(p) === 'draft').length;
  const scheduledCount = posts.filter((p) => postStatus(p) === 'scheduled').length;

  const start = fromIso(anchor);
  const days = view === 'week' ? Array.from({ length: 7 }, (_, i) => addDays(start, i)) : (() => {
    const first = mondayOf(new Date(start.getFullYear(), start.getMonth(), 1));
    const last = new Date(start.getFullYear(), start.getMonth() + 1, 0);
    const count = Math.ceil(((last.getTime() - first.getTime()) / 86400000 + 1) / 7) * 7;
    return Array.from({ length: count }, (_, i) => addDays(first, i));
  })();
  const step = (n: number) => setAnchor(view === 'week' ? isoDay(addDays(start, 7 * n)) : isoDay(new Date(start.getFullYear(), start.getMonth() + n, 1)));
  const title = view === 'week' ? `${shortDate(start)} – ${shortDate(addDays(start, 6))} ${addDays(start, 6).getFullYear()}` : start.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });

  /** A time on that day that has not passed: the day's best time, or the next full hour today. */
  const timeFor = (date: string, wanted?: string) => {
    const best = wanted ?? bestTime((fromIso(date).getDay() + 6) % 7);
    if (date !== today) return best;
    const nextHour = `${String(Math.min(now.getHours() + 1, 23)).padStart(2, '0')}:00`;
    return best > nextHour ? best : nextHour;
  };
  const dropOn = (date: string) => {
    setOver(null);
    const d = drag;
    setDrag(null);
    if (!d) return;
    const post = posts.find((p) => p.id === d.postId);
    if (!post) return;
    if (date < today) { toast.error('That day has passed. Drop it on today or later.'); return; }
    if (d.from) {
      if (d.from.date === date) return;
      const time = timeFor(date, d.from.time);
      updatePost(post.id, { targets: post.targets.map((t) => (t.date === d.from!.date && t.time === d.from!.time && t.status === 'scheduled' ? { ...t, date, time } : t)) });
      toast.success(`Moved to ${shortDate(fromIso(date))}, ${clock(time)}.`);
      return;
    }
    if (connected.length === 0) { toast.error('Connect an account first, under Connected accounts.'); return; }
    const time = timeFor(date);
    updatePost(post.id, { approved: true, targets: [...post.targets, ...connected.map((platform) => ({ platform, date, time, status: 'scheduled' as const }))] });
    toast({ tone: 'success', title: `Scheduled for ${shortDate(fromIso(date))}, ${clock(time)}`, description: `On ${connected.map((p) => PLATFORM_LABEL[p]).join(' and ')}. Open it to change the apps or the time.`, action: { label: 'Change', onClick: () => setEditing({ id: post.id }) } });
  };
  const allow = (e: DragEvent, date: string) => { if (drag) { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; if (over !== date) setOver(date); } };
  const dayProps = (date: string) => ({ onDragOver: (e: DragEvent) => allow(e, date), onDragLeave: () => setOver((o) => (o === date ? null : o)), onDrop: (e: DragEvent) => { e.preventDefault(); dropOn(date); } });
  const dragProps = (d: Drag, on: boolean) => (on ? { draggable: true, onDragStart: (e: DragEvent) => { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', d.postId); setDrag(d); }, onDragEnd: () => { setDrag(null); setOver(null); } } : {});

  /** Every approved post placed where the plan put it: its week and weekday, from next Monday, at that day's best time. */
  const scheduleAll = () => {
    if (connected.length === 0) { toast.error('Connect an account first, under Connected accounts.'); return; }
    const base = mondayOf(addDays(now, 7));
    const ideas = new Map((plan?.ideas ?? []).map((i) => [i.id, i]));
    let loose = 0;
    set((s) => ({ posts: s.posts.map((p) => {
      if (postStatus(p) !== 'approved') return p;
      const idea = p.ideaId ? ideas.get(p.ideaId) : undefined;
      const offset = idea ? idea.week * 7 + idea.day : loose++;
      const date = isoDay(addDays(base, offset));
      return { ...p, targets: [...p.targets, ...connected.map((platform) => ({ platform, date, time: bestTime(offset % 7), status: 'scheduled' as const }))] };
    }) }));
    setAnchor(isoDay(base));
    toast.success(`${ready.length} posts scheduled from ${shortDate(base)}, each at its day's best time.`);
  };
  const editingPost = editing ? posts.find((p) => p.id === editing.id) : undefined;

  return (
    <Page wide title="Calendar & publishing" help="Drag an approved post onto a day to schedule it. It is set for that day's best time on your connected accounts; open it to choose other apps, another time, or to stagger the apps. Posts publish on their own when their time comes."
      actions={<>
        <Tooltip content="For the review only: moves the clock one day ahead so you can watch scheduled posts become Published.">
          <Button size="sm" variant="ghost" iconStart={<Icon name="lucide:fast-forward" />} onClick={() => { set((s) => ({ ahead: s.ahead + 1 })); setAnchor(isoDay(mondayOf(addDays(now, 1)))); toast.info('The clock moved one day ahead. Posts whose time has come are now Published.'); }}>Demo: skip a day{ahead > 0 ? ` (+${ahead})` : ''}</Button>
        </Tooltip>
        {ready.length > 1 ? <Button variant="primary" iconStart={<Icon name="lucide:sparkles" />} onClick={scheduleAll}>Schedule all {ready.length} at best times</Button> : null}
      </>}>
      <Flex gap="3" wrap align="center">
        <ButtonGroup attached>
          <IconButton variant="secondary" size="sm" icon={<Icon name="chevron-left" />} label={view === 'week' ? 'Previous week' : 'Previous month'} onClick={() => step(-1)} />
          <Button variant="secondary" size="sm" onClick={() => setAnchor(isoDay(mondayOf(now)))}>Today</Button>
          <IconButton variant="secondary" size="sm" icon={<Icon name="chevron-right" />} label={view === 'week' ? 'Next week' : 'Next month'} onClick={() => step(1)} />
        </ButtonGroup>
        <Text weight="semibold">{title}</Text>
        <SegmentedControl size="sm" label="View" value={view} onChange={(v) => setView(v as 'week' | 'month')} options={[{ value: 'week', label: 'Week' }, { value: 'month', label: 'Month' }]} />
        <Spacer />
        <Chip selected={only === 'all'} onClick={() => setOnly('all')}>All apps</Chip>
        {accounts.filter((a) => a.connected).map((a) => <Chip key={a.platform} selected={only === a.platform} icon={<PlatformMark platform={a.platform} />} onClick={() => setOnly(a.platform)}>{PLATFORM_LABEL[a.platform]}</Chip>)}
        <Badge tone="info" dot>{scheduledCount} scheduled</Badge>
      </Flex>

      <div className="soc-cal-wrap">
        <aside className="soc-tray" aria-label="Ready to schedule">
          <Flex align="center" gap="2"><Text weight="semibold">Ready to schedule</Text><Spacer /><Badge size="sm" tone="accent">{ready.length}</Badge></Flex>
          {ready.length === 0 ? (
            <>
              <Meta>{drafts > 0 ? `${drafts} posts are waiting for your approval.` : 'Approved posts wait here until you drag them onto a day.'}</Meta>
              <Button size="sm" variant="secondary" onClick={() => go('../studio')}>{drafts > 0 ? 'Review posts' : 'Create posts'}</Button>
            </>
          ) : <Meta>Drag a post onto a day.</Meta>}
          {ready.map((p) => (
            <div key={p.id} className="soc-slot soc-st-approved" tabIndex={0} role="button" aria-label={`${p.headline}. Press Enter to schedule.`} {...dragProps({ postId: p.id, from: null }, true)}
              onDoubleClick={() => setEditing({ id: p.id })} onKeyDown={(e) => { if (e.key === 'Enter') setEditing({ id: p.id }); }}>
              <div className="soc-slot-top"><Icon name="drag" size="sm" /><FormatBadge format={p.format} /></div>
              <PostArt headline={p.headline} pillar={p.pillar} format={p.format === 'reel' || p.format === 'story' ? 'post' : p.format} art={p.art} brand={brand} />
            </div>
          ))}
        </aside>

        {view === 'week' ? (
          <div className="soc-week">
            {days.map((d, i) => {
              const date = isoDay(d);
              const list = slots.filter((s) => s.date === date);
              return (
                <section key={date} className={`soc-day${date === today ? ' soc-day-today' : date < today ? ' soc-day-past' : ''}${over === date ? ' soc-day-over' : ''}`} aria-label={d.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })} {...dayProps(date)}>
                  <div className="soc-day-head"><span className="soc-day-num">{d.getDate()}</span><span>{WEEKDAYS[i]}</span><Spacer />{list.length > 0 ? <Badge size="sm" tone="neutral">{list.length}</Badge> : null}</div>
                  <div className="soc-day-body">
                    {list.map((s) => (
                      <div key={s.key} className={`soc-slot ${s.published ? 'soc-st-published soc-slot-published' : 'soc-st-scheduled'}`} tabIndex={0} role="button" aria-label={`${clock(s.time)}: ${s.post.headline}`}
                        {...dragProps({ postId: s.post.id, from: { date: s.date, time: s.time } }, !s.published)} onClick={() => setEditing({ id: s.post.id })} onKeyDown={(e) => { if (e.key === 'Enter') setEditing({ id: s.post.id }); }}>
                        <div className="soc-slot-top"><PlatformMarks platforms={s.platforms} /><span>{clock(s.time)}</span><Spacer />{s.published ? <Text color="success"><Icon name="check-double" size="sm" label="Published" /></Text> : <Text color="info"><Icon name="clock" size="sm" label="Scheduled" /></Text>}</div>
                        <PostArt headline={s.post.headline} pillar={s.post.pillar} format={s.post.format} art={s.post.art} brand={brand} slides={s.post.slides.length} />
                        <span className="soc-slot-title">{s.post.caption.split('\n')[0]}</span>
                        <Badge size="sm" tone={s.published ? 'success' : 'info'}>{s.published ? 'Published' : 'Scheduled'}</Badge>
                      </div>
                    ))}
                    {list.length === 0 && date >= today && drag ? <Meta>Drop here</Meta> : null}
                  </div>
                </section>
              );
            })}
          </div>
        ) : (
          <div className="soc-month">
            {WEEKDAYS.map((w) => <div key={w} className="soc-month-head">{w}</div>)}
            {days.map((d) => {
              const date = isoDay(d);
              const list = slots.filter((s) => s.date === date);
              return (
                <div key={date} className={`soc-mday${d.getMonth() !== start.getMonth() ? ' soc-mday-out' : ''}${date === today ? ' soc-mday-today' : ''}${over === date ? ' soc-day-over' : ''}`} {...dayProps(date)}>
                  <span className="soc-mday-num">{d.getDate()}</span>
                  {list.slice(0, 3).map((s) => (
                    <button type="button" key={s.key} className={`soc-chip ${s.published ? 'soc-st-published' : 'soc-st-scheduled'}`} title={`${clock(s.time)} · ${s.post.headline}`}
                      {...dragProps({ postId: s.post.id, from: { date: s.date, time: s.time } }, !s.published)} onClick={() => setEditing({ id: s.post.id })}>
                      <PlatformMarks platforms={s.platforms} /><span className="soc-chip-text">{clock(s.time).replace(':00', '')} {s.post.headline}</span>
                    </button>
                  ))}
                  {list.length > 3 ? <Meta>+{list.length - 3} more</Meta> : null}
                </div>
              );
            })}
          </div>
        )}
      </div>
      {editingPost ? <PostEditor post={editingPost} {...(editing?.startDate ? { startDate: editing.startDate } : {})} onClose={() => setEditing(null)} /> : null}
    </Page>
  );
}
