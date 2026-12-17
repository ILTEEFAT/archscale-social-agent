import { useRef, useState } from 'react';
import { Alert, Badge, Button, Chip, DatePicker, Dialog, Flex, FormField, Icon, IconButton, InlineList, LinkButton, Modal, SegmentedControl, Spacer, TagInput, Text, TextArea, TextInput, TimePicker, useToast } from '@archscaleguidestudio/ui';
import { PLATFORM_LABEL, postStatus, type Platform, type Post, type Target } from '../contracts/index';
import { api, words } from './api/client';
import { addDays, bestTime, fromIso, isoDay } from './api/mock';
import { FormatBadge, Meta, PlatformMark, PostArt, StatusBadge, clock, shortDate } from './parts';
import { useSocial } from './store';

type When = { date: string; time: string };
const weekdayOf = (date: string) => (fromIso(date).getDay() + 6) % 7;

/**
 * One post, opened from the studio or the calendar: its graphic, its words and where and when it goes out. Each part
 * is changed, cleared or remade on its own. `startDate` is the day it was dropped on in the calendar, if any.
 */
export function PostEditor({ post, startDate, onClose }: { post: Post; startDate?: string; onClose: () => void }) {
  const toast = useToast();
  const { state, updatePost, removePost, now } = useSocial();
  const { brand, accounts } = state;
  const [draft, setDraft] = useState(post);
  const [rewriting, setRewriting] = useState<string | null>(null);
  const file = useRef<HTMLInputElement>(null);
  const change = <K extends keyof Post>(key: K, value: Post[K]) => setDraft((d) => ({ ...d, [key]: value }));

  // The schedule: published targets are history and stay as they are; the rest is edited here.
  const done = post.targets.filter((t) => t.status === 'published');
  const open = post.targets.filter((t) => t.status !== 'published');
  const tomorrow = isoDay(addDays(now, 1));
  const first: When = open[0] ? { date: open[0].date, time: open[0].time } : { date: startDate ?? tomorrow, time: bestTime(weekdayOf(startDate ?? tomorrow)) };
  const [chosen, setChosen] = useState<Platform[]>(open.length > 0 ? open.map((t) => t.platform) : startDate ? accounts.filter((a) => a.connected).map((a) => a.platform) : []);
  const [mode, setMode] = useState<'same' | 'stagger'>(open.some((t) => t.date !== first.date || t.time !== first.time) ? 'stagger' : 'same');
  const [shared, setShared] = useState<When>(first);
  const [each, setEach] = useState<Partial<Record<Platform, When>>>(Object.fromEntries(open.map((t) => [t.platform, { date: t.date, time: t.time }])));
  const whenOf = (p: Platform, i: number): When => (mode === 'same' ? shared : each[p] ?? { date: isoDay(addDays(fromIso(shared.date), i)), time: shared.time });
  const toggle = (p: Platform) => setChosen((c) => (c.includes(p) ? c.filter((x) => x !== p) : [...c, p]));
  const targets = (): Target[] => [...done, ...chosen.map((platform, i) => ({ platform, ...whenOf(platform, i), status: 'scheduled' as const }))];
  const stamp = `${isoDay(now)}T${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  const past = chosen.some((p, i) => { const w = whenOf(p, i); return `${w.date}T${w.time}` <= stamp; });

  const dirty = JSON.stringify(draft) !== JSON.stringify(post) || JSON.stringify(targets()) !== JSON.stringify(post.targets);
  const status = postStatus(post);
  const locked = status === 'published';

  const save = (how: 'draft' | 'approve' | 'schedule') => {
    if (how === 'schedule' && past) { toast.error('Choose a time that has not passed yet.'); return; }
    const next: Post = { ...draft, approved: how === 'draft' ? draft.approved : true, targets: how === 'schedule' ? targets() : how === 'draft' ? post.targets : [...done] };
    updatePost(post.id, next);
    toast.success(how === 'schedule' ? `Scheduled on ${chosen.length} ${chosen.length === 1 ? 'app' : 'apps'}. It will publish on its own.` : how === 'approve' ? 'Approved. Drag it onto the calendar to schedule it.' : 'Saved.');
    onClose();
  };
  const rewrite = async (how: 'shorter' | 'warmer' | 'hinglish') => {
    setRewriting(how);
    try { change('caption', await api.rewrite(draft.caption, how)); } catch (e) { toast.error(words(e)); }
    setRewriting(null);
  };
  const pickImage = (files: FileList | null) => {
    const f = files?.[0];
    if (!f) return;
    if (!f.type.startsWith('image/')) { toast.error('Choose a picture: PNG or JPG.'); return; }
    const reader = new FileReader();
    reader.onload = () => change('art', { ...draft.art, imageUrl: String(reader.result), removed: false });
    reader.readAsDataURL(f);
  };

  return (
    <Modal open onOpenChange={(o) => { if (!o) onClose(); }} size="xl" title={locked ? 'Published post' : 'Edit post'} unsavedChanges={dirty && !locked}
      headerActions={<Flex gap="2" align="center"><FormatBadge format={post.format} /><StatusBadge status={status} /></Flex>}
      footer={locked ? <><Spacer /><Button variant="secondary" onClick={onClose}>Close</Button></> : <>
        <Dialog title="Delete this post?" description="The graphic, the words and its schedule are removed. The idea stays in your plan." confirmLabel="Delete post" tone="destructive"
          onConfirm={() => { removePost(post.id); toast.success('Post deleted.'); onClose(); }} trigger={<Button variant="destructive" iconStart={<Icon name="delete" />}>Delete post</Button>} />
        <Spacer />
        <Button variant="secondary" onClick={() => save('draft')}>Save</Button>
        {chosen.length > 0 ? <Button variant="primary" iconStart={<Icon name="schedule" />} onClick={() => save('schedule')}>{open.length > 0 ? 'Update schedule' : `Schedule on ${chosen.length} ${chosen.length === 1 ? 'app' : 'apps'}`}</Button>
          : <Button variant="primary" iconStart={<Icon name="check" />} onClick={() => save('approve')}>{post.approved && open.length === 0 ? 'Save approved' : open.length > 0 ? 'Remove from schedule' : 'Approve'}</Button>}
      </>}>
      <div className="soc-editor">
        <div className="soc-col">
          <div style={{ display: 'grid', placeItems: 'center' }}>
            <div style={{ width: post.format === 'reel' || post.format === 'story' ? '64%' : '100%' }}>
              <PostArt headline={draft.headline} pillar={draft.pillar} format={draft.format} art={draft.art} brand={brand} slides={draft.slides.length} />
            </div>
          </div>
          {locked ? null : (
            <>
              <Flex gap="2" wrap>
                {draft.art.removed ? <Button size="sm" variant="secondary" iconStart={<Icon name="undo" />} onClick={() => change('art', { ...draft.art, removed: false })}>Put the graphic back</Button> : <>
                  <Button size="sm" variant="secondary" iconStart={<Icon name="refresh" />} onClick={() => change('art', { ...draft.art, imageUrl: null, style: (draft.art.style + 1) % 3, motif: (draft.art.motif + 1) % 4 })}>New design</Button>
                  <Button size="sm" variant="secondary" iconStart={<Icon name="upload" />} onClick={() => file.current?.click()}>Use my photo</Button>
                  <Button size="sm" variant="ghost" iconStart={<Icon name="delete" />} onClick={() => change('art', { ...draft.art, removed: true })}>Delete graphic</Button>
                </>}
                <input ref={file} type="file" accept="image/*" hidden onChange={(e) => { pickImage(e.target.files); e.target.value = ''; }} />
              </Flex>
              <LinkButton size="sm" variant="ghost" href="/apps/tintbox" iconStart={<Icon name="colour" />} iconEnd={<Icon name="external-link" />}>Fine-tune the design in TintBox</LinkButton>
            </>
          )}
          {draft.format === 'carousel' ? <FormField label={`Slides (${draft.slides.length})`}><InlineList items={draft.slides} itemLabel="Slide" readOnly={locked} onSave={(items) => change('slides', items)} /></FormField> : null}
          {draft.format === 'reel' ? <FormField label="Reel storyboard"><InlineList items={draft.scenes} itemLabel="Scene" readOnly={locked} onSave={(items) => change('scenes', items)} /></FormField> : null}
        </div>

        <div className="soc-col" style={{ gap: 'var(--as-space-4)' }}>
          {locked && post.metrics ? <Alert tone="success" title="This post is out">Reached {post.metrics.reach.toLocaleString('en-IN')} people, {post.metrics.likes} likes, {post.metrics.comments} comments, {post.metrics.enquiries} enquiries.</Alert> : null}
          <FormField label="Words on the graphic" labelAside={locked ? null : <Button size="sm" variant="ghost" onClick={() => change('headline', '')}>Clear</Button>}>
            <TextInput value={draft.headline} readOnly={locked} onChange={(e) => change('headline', e.target.value)} />
          </FormField>
          <FormField label="Caption" labelAside={locked ? null : <Button size="sm" variant="ghost" onClick={() => change('caption', '')}>Clear</Button>}>
            <TextArea value={draft.caption} readOnly={locked} rows={6} autoResize maxRows={12} showCount maxLength={2200} onChange={(e) => change('caption', e.target.value)} />
          </FormField>
          {locked ? null : (
            <Flex gap="2" wrap align="center">
              <Meta>Rewrite with AI:</Meta>
              {([['shorter', 'Shorter'], ['warmer', 'Warmer'], ['hinglish', 'A little Hindi']] as const).map(([how, label]) => <Chip key={how} disabled={rewriting !== null || !draft.caption.trim()} icon={<Icon name={rewriting === how ? 'in-progress' : 'lucide:sparkles'} />} onClick={() => void rewrite(how)}>{label}</Chip>)}
            </Flex>
          )}
          <FormField label="Hashtags"><TagInput value={draft.hashtags} disabled={locked} onChange={(v) => change('hashtags', v.map((t) => t.replace(/^#/, '')))} /></FormField>
          <FormField label="Call to action" labelAside={locked ? null : <Button size="sm" variant="ghost" onClick={() => change('cta', '')}>Clear</Button>}>
            <TextInput value={draft.cta} readOnly={locked} onChange={(e) => change('cta', e.target.value)} />
          </FormField>

          <div className="soc-muted-box soc-col">
            <Flex align="center" gap="2" wrap>
              <Text weight="semibold">Where and when</Text>
              <Spacer />
              {chosen.length > 1 && !locked ? <SegmentedControl size="sm" label="Timing" value={mode} onChange={(v) => setMode(v as 'same' | 'stagger')} options={[{ value: 'same', label: 'Same time everywhere' }, { value: 'stagger', label: 'Stagger' }]} /> : null}
            </Flex>
            {done.map((t) => (
              <Flex key={`${t.platform}${t.date}`} align="center" gap="2"><PlatformMark platform={t.platform} /><Text variant="body-sm">{PLATFORM_LABEL[t.platform]}</Text><Spacer /><Meta>{shortDate(fromIso(t.date))}, {clock(t.time)}</Meta><Badge size="sm" tone="success" dot>Published</Badge></Flex>
            ))}
            {locked ? null : (
              <>
                <Flex gap="2" wrap>
                  {accounts.filter((a) => !done.some((t) => t.platform === a.platform)).map((a) => (
                    <Chip key={a.platform} selected={chosen.includes(a.platform)} disabled={!a.connected} icon={<PlatformMark platform={a.platform} muted={!a.connected} />} onClick={() => toggle(a.platform)} title={a.connected ? undefined : 'Connect this account first, under Connected accounts'}>
                      {PLATFORM_LABEL[a.platform]}{a.connected ? '' : ' (not connected)'}
                    </Chip>
                  ))}
                </Flex>
                {chosen.length === 0 ? <Meta>Choose the apps to post on. You can also approve it now and drag it onto the calendar later.</Meta> : mode === 'same' || chosen.length === 1 ? (
                  <Flex gap="2" wrap align="center">
                    <div style={{ width: '11rem' }}><DatePicker aria-label="Date" value={fromIso(shared.date)} min={now} onChange={(d) => { if (d) setShared((s) => ({ ...s, date: isoDay(d) })); }} /></div>
                    <div style={{ width: '9rem' }}><TimePicker aria-label="Time" hourCycle={12} step={15} value={shared.time} onChange={(t) => { if (t) setShared((s) => ({ ...s, time: t })); }} /></div>
                    <Chip icon={<Icon name="lucide:sparkles" />} onClick={() => setShared((s) => ({ ...s, time: bestTime(weekdayOf(s.date)) }))}>Best time: {clock(bestTime(weekdayOf(shared.date)))}</Chip>
                  </Flex>
                ) : (
                  <div>
                    {chosen.map((p, i) => {
                      const w = whenOf(p, i);
                      const put = (next: When) => setEach((e) => ({ ...e, [p]: next }));
                      return (
                        <div className="soc-target" key={p}>
                          <Flex align="center" gap="2"><PlatformMark platform={p} /><Text variant="body-sm">{PLATFORM_LABEL[p]}</Text></Flex>
                          <DatePicker aria-label={`Date for ${PLATFORM_LABEL[p]}`} size="sm" value={fromIso(w.date)} min={now} onChange={(d) => { if (d) put({ ...w, date: isoDay(d) }); }} />
                          <TimePicker aria-label={`Time for ${PLATFORM_LABEL[p]}`} size="sm" hourCycle={12} step={15} value={w.time} onChange={(t) => { if (t) put({ ...w, time: t }); }} />
                          <IconButton size="sm" variant="ghost" icon={<Icon name="close" />} label={`Do not post on ${PLATFORM_LABEL[p]}`} onClick={() => toggle(p)} />
                        </div>
                      );
                    })}
                  </div>
                )}
                {past ? <Alert tone="warning">That time has already passed. Choose a later one.</Alert> : null}
              </>
            )}
          </div>
        </div>
      </div>
    </Modal>
  );
}
