import { useState } from 'react';
import { AreaChart, Badge, BarChart, Button, Card, EmptyState, Flex, Icon, MetricCard, Sparkline, Spacer, Tabs, Text, TextInput, useToast } from '@archscaleguidestudio/ui';
import { postStatus, type Comment } from '../../contracts/index';
import { SAMPLE_BY_PLATFORM, SAMPLE_TREND, fromIso } from '../api/mock';
import { FormatBadge, Meta, Page, PlatformMark, PlatformMarks, PostArt, compact, shortDate, Panel, Facts } from '../parts';
import { useSocial } from '../store';

const INTENT = { enquiry: { label: 'Enquiry', tone: 'success' }, question: { label: 'Question', tone: 'info' }, praise: { label: 'Praise', tone: 'neutral' } } as const;

function CommentRow({ c, onReply }: { c: Comment; onReply: (text: string) => void }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState(c.intent === 'enquiry' ? 'Thank you for asking! Sending you the details on message.' : 'Thank you so much!');
  return (
    <div className="soc-row" style={{ alignItems: 'flex-start' }}>
      <PlatformMark platform={c.platform} size="md" />
      <div className="soc-grow soc-col" style={{ gap: 'var(--as-space-1)' }}>
        <Flex align="center" gap="2" wrap><Text weight="semibold">{c.author}</Text><Badge size="sm" tone={INTENT[c.intent].tone}>{INTENT[c.intent].label}</Badge><Meta>{c.when} · on “{c.postTitle}”</Meta></Flex>
        <Text variant="body-sm">{c.text}</Text>
        {open ? (
          <Flex gap="2" align="center">
            <div className="soc-grow"><TextInput aria-label={`Reply to ${c.author}`} autoFocus value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && text.trim()) { onReply(text); setOpen(false); } }} /></div>
            <Button variant="primary" size="sm" disabled={!text.trim()} iconStart={<Icon name="send" />} onClick={() => { onReply(text); setOpen(false); }}>Reply</Button>
          </Flex>
        ) : null}
      </div>
      {c.replied ? <Badge size="sm" tone="success" icon={<Icon name="check" />}>Replied</Badge> : open ? null : <Button size="sm" variant="secondary" iconStart={<Icon name="reply" />} onClick={() => setOpen(true)}>Reply</Button>}
    </div>
  );
}

/** Results: what went out, what it reached, and the comments that need an answer. */
export function Analytics() {
  const toast = useToast();
  const { state, set } = useSocial();
  const { posts, comments, brand } = state;
  const [tab, setTab] = useState('posting');
  const out = posts.filter((p) => postStatus(p) === 'published' && p.metrics).sort((a, b) => (b.metrics?.reach ?? 0) - (a.metrics?.reach ?? 0));
  const sum = (k: 'reach' | 'likes' | 'comments' | 'saves' | 'enquiries') => out.reduce((n, p) => n + (p.metrics?.[k] ?? 0), 0);
  const waiting = comments.filter((c) => !c.replied).length;

  return (
    <Page title="Results" help="How your posts are doing and who is talking to you. Enquiries are people who messaged, used an auto reply keyword or tapped your WhatsApp link.">
      <Tabs value={tab} onChange={setTab} label="Results sections" items={[{ id: 'posting', label: 'Posting' }, { id: 'comments', label: 'Comments', count: waiting }]} />
      {tab === 'posting' ? (
        <>
          <div className="soc-grid3">
            <MetricCard label="People reached" value={compact(sum('reach'))} delta={{ direction: 'up', value: '55%' }} helper="vs the week before" sparkline={<Sparkline data={SAMPLE_TREND.map((t) => t.reach)} tone="primary" variant="area" fullWidth label="Reach over eight weeks" />} />
            <MetricCard label="Likes, comments and saves" value={compact(sum('likes') + sum('comments') + sum('saves'))} delta={{ direction: 'up', value: '48%' }} helper="vs the week before" sparkline={<Sparkline data={SAMPLE_TREND.map((t) => t.engagement)} tone="secondary" variant="area" fullWidth label="Engagement over eight weeks" />} />
            <MetricCard label="Enquiries" value={sum('enquiries')} delta={{ direction: 'up', value: '7' }} helper="vs the week before" sparkline={<Sparkline data={SAMPLE_TREND.map((t) => t.enquiries)} tone="success" variant="area" fullWidth label="Enquiries over eight weeks" />} />
            <MetricCard label="Posts published" value={out.length} helper="in the last 7 days" />
          </div>
          <div className="soc-grid2">
            <Panel>
              <Card.Header title="Reach, week by week" description="Since you started posting on a plan." />
              <AreaChart data={SAMPLE_TREND} xKey="week" series={[{ key: 'reach', label: 'People reached' }]} height={240} valueFormatter={(v) => compact(v)} />
            </Panel>
            <Panel>
              <Card.Header title="By app" description="Last 7 days." />
              <BarChart data={SAMPLE_BY_PLATFORM} xKey="platform" series={[{ key: 'reach', label: 'People reached' }]} height={240} showValues valueFormatter={(v) => compact(v)} />
            </Panel>
          </div>
          <Panel>
            <Card.Header title="Your posts, best first" />
            {out.length === 0 ? <EmptyState size="sm" title="Nothing published yet" description="Published posts and their numbers show here." /> : out.map((p, i) => (
              <div className="soc-row" key={p.id}>
                <div style={{ width: 56, flex: 'none' }}><PostArt headline={p.headline} pillar={p.pillar} format="post" art={p.art} brand={brand} /></div>
                <div className="soc-grow">
                  <Flex align="center" gap="2" wrap><Text weight="semibold" truncate>{p.headline}</Text><FormatBadge format={p.format} />{i === 0 ? <Badge size="sm" tone="success" icon={<Icon name="star" />}>Best this week</Badge> : null}</Flex>
                  <Flex align="center" gap="2"><PlatformMarks platforms={p.targets.map((t) => t.platform)} /><Meta>{p.targets[0] ? shortDate(fromIso(p.targets[0].date)) : ''} · {p.pillar}</Meta></Flex>
                </div>
                <Facts items={[['Reach', compact(p.metrics?.reach ?? 0)], ['Likes', p.metrics?.likes ?? 0], ['Comments', p.metrics?.comments ?? 0], ['Saves', p.metrics?.saves ?? 0], ['Enquiries', p.metrics?.enquiries ?? 0]]} />
              </div>
            ))}
          </Panel>
        </>
      ) : (
        <Panel>
          <Card.Header title="Comments to answer" description="Enquiries first. A reply within an hour doubles the chance of a call." actions={<><Spacer /><Badge tone={waiting ? 'warning' : 'success'}>{waiting ? `${waiting} waiting` : 'All answered'}</Badge></>} />
          {[...comments].sort((a, b) => Number(a.replied) - Number(b.replied) || Number(b.intent === 'enquiry') - Number(a.intent === 'enquiry')).map((c) => (
            <CommentRow key={c.id} c={c} onReply={() => { set((s) => ({ comments: s.comments.map((x) => (x.id === c.id ? { ...x, replied: true } : x)) })); toast.success(`Reply sent to ${c.author}.`); }} />
          ))}
        </Panel>
      )}
    </Page>
  );
}
