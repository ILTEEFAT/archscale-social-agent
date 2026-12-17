import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Alert, Badge, BarChart, Button, Card, Chip, EmptyState, Flex, Heading, Icon, IconButton, ProgressBar, ProgressCircle, Spacer, Spinner, Tabs, Text, TextInput, useToast } from '@archscaleguidestudio/ui';
import { PLATFORM_LABEL, type Audit, type ScorePart } from '../../contracts/index';
import { api, words } from '../api/client';
import { SAMPLE_COMPETITORS, readProfileUrl } from '../api/mock';
import { FormatBadge, Meta, Page, PlatformMark, compact, Panel, Facts } from '../parts';
import { useSocial } from '../store';

const RUN_STEPS = ['Checking the link', 'Reading the public profile', 'Reading the last 30 posts', 'Scoring brand and growth', 'Writing recommendations'];
const scoreTone = (n: number) => (n >= 70 ? 'success' : n >= 50 ? 'warning' : 'error');
const scoreWord = (n: number) => (n >= 70 ? 'Strong' : n >= 50 ? 'Getting there' : 'Needs work');

function ScoreCard({ title, score, parts, words: text }: { title: string; score: number; parts: ScorePart[]; words: string }) {
  return (
    <Panel>
      <Flex align="center" gap="4">
        <ProgressCircle value={score} max={100} size="lg" tone={scoreTone(score)} showValue formatValue={(v) => String(Math.round(v))} aria-label={`${title}: ${score} out of 100`} />
        <div className="soc-grow">
          <Flex align="center" gap="2"><Heading level={3} variant="card-title">{title}</Heading><Badge size="sm" tone={scoreTone(score)}>{scoreWord(score)}</Badge></Flex>
          <Text variant="body-sm" color="secondary">{text}</Text>
        </div>
      </Flex>
      <div className="soc-col" style={{ marginTop: 'var(--as-space-4)' }}>
        {parts.map((p) => (
          <div key={p.label}>
            <ProgressBar label={p.label} value={p.score} max={100} tone={scoreTone(p.score)} size="sm" showValue formatValue={(v) => `${Math.round(v)}/100`} />
            <Meta>{p.note}</Meta>
          </div>
        ))}
      </div>
    </Panel>
  );
}

function Overview({ audit }: { audit: Audit }) {
  return (
    <div className="soc-col" style={{ gap: 'var(--as-space-4)' }}>
      <Panel>
        <Flex align="center" gap="3" wrap>
          <PlatformMark platform={audit.platform} size="md" />
          <div className="soc-grow" style={{ minWidth: '14rem' }}><Flex align="baseline" gap="2" wrap><Text weight="semibold">{audit.name}</Text><Meta>{audit.handle}</Meta></Flex><Text as="div" variant="body-sm" color="secondary">{audit.bio}</Text></div>
          <Facts items={[['Followers', compact(audit.followers)], ['Posts', audit.postCount], ['Engagement', `${audit.engagementRate}%`], ['Posts a week', audit.postsPerWeek]]} />
        </Flex>
      </Panel>
      <div className="soc-grid2">
        <ScoreCard title="Brand score" score={audit.brandScore} parts={audit.brandParts} words="How clearly and consistently your profile shows who you are." />
        <ScoreCard title="Growth score" score={audit.growthScore} parts={audit.growthParts} words="How well your posting is set up to reach new people and bring enquiries." />
      </div>
      <div className="soc-grid2">
        <Panel>
          <Card.Header title="What is working" />
          <ul className="soc-list">{audit.strengths.map((s) => <li key={s}><Text color="success"><Icon name="check" size="sm" /></Text>{s}</li>)}</ul>
        </Panel>
        <Panel>
          <Card.Header title="What is holding you back" />
          <ul className="soc-list">{audit.gaps.map((s) => <li key={s}><Text color="warning"><Icon name="warning" size="sm" /></Text>{s}</li>)}</ul>
        </Panel>
      </div>
    </div>
  );
}

function PostsTab({ audit }: { audit: Audit }) {
  const tone = { top: 'success', average: 'neutral', weak: 'error' } as const;
  const word = { top: 'Top post', average: 'Average', weak: 'Weak' } as const;
  return (
    <div className="soc-col" style={{ gap: 'var(--as-space-4)' }}>
      <div className="soc-grid2">
        <Panel>
          <Card.Header title="Engagement by kind of post" description="Reels and carousels earn far more than single photos, but you post few of them." />
          <BarChart data={audit.formatMix} xKey="format" series={[{ key: 'engagement', label: 'Engagement %' }]} height={220} showValues valueFormatter={(v) => `${v}%`} />
        </Panel>
        <Panel>
          <Card.Header title="Content analysis" />
          <div className="soc-col">
            <div><Text variant="label">Topics your audience responds to</Text><Flex gap="2" wrap style={{ marginTop: 'var(--as-space-1)' }}>{audit.topics.map((t) => <Badge key={t} tone="secondary">{t}</Badge>)}</Flex></div>
            <div><Text variant="label">Best times to post (IST)</Text><Flex gap="2" wrap style={{ marginTop: 'var(--as-space-1)' }}>{audit.bestTimes.map((t) => <Badge key={t} tone="info" icon={<Icon name="clock" />}>{t}</Badge>)}</Flex></div>
            <div><Text variant="label">What you post now</Text>
              {audit.formatMix.map((f) => <ProgressBar key={f.format} label={f.format} value={f.share} max={100} size="sm" showValue formatValue={(v) => `${Math.round(v)}%`} tone="neutral" />)}
            </div>
          </div>
        </Panel>
      </div>
      <Panel>
        <Card.Header title="Post by post" description="Your recent posts, and why each did well or did not." />
        {audit.posts.map((p) => (
          <div className="soc-row" key={p.id}>
            <div className="soc-grow">
              <Flex align="center" gap="2" wrap><Text weight="semibold">{p.title}</Text><FormatBadge format={p.format} /><Badge size="sm" tone={tone[p.verdict]}>{word[p.verdict]}</Badge></Flex>
              <Text variant="body-sm" color="secondary">{p.why}</Text>
            </div>
            <Facts items={[['Reach', compact(p.reach)], ['Likes', p.likes], ['Comments', p.comments], ['Saves', p.saves]]} />
          </div>
        ))}
      </Panel>
    </div>
  );
}

function Competitors({ audit }: { audit: Audit }) {
  const toast = useToast();
  const { state, set } = useSocial();
  const [handle, setHandle] = useState('');
  const [busy, setBusy] = useState(false);
  const add = async (raw: string) => {
    setBusy(true);
    try {
      const c = await api.competitor(raw, state.competitors.length);
      set((s) => ({ competitors: [...s.competitors.filter((x) => x.handle !== c.handle), c] }));
      setHandle('');
    } catch (e) { toast.error(words(e)); }
    setBusy(false);
  };
  const rows = [{ id: 'you', name: `${audit.name} (you)`, handle: audit.handle, followers: audit.followers, engagementRate: audit.engagementRate, postsPerWeek: audit.postsPerWeek, you: true }, ...state.competitors.map((c) => ({ ...c, you: false }))];
  const maxFollowers = Math.max(...rows.map((r) => r.followers));
  return (
    <div className="soc-col" style={{ gap: 'var(--as-space-4)' }}>
      <Panel>
        <Card.Header title="Who are you compared with?" description="Add two or three studios your clients also look at. We read their public Instagram posts only." />
        <Flex gap="2" wrap align="center">
          <div style={{ flex: '1 1 16rem', maxWidth: '26rem' }}>
            <TextInput aria-label="Competitor handle or link" placeholder="@studio.handle or instagram.com/…" value={handle} onChange={(e) => setHandle(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && handle.trim()) void add(handle); }} iconStart={<Icon name="search" />} />
          </div>
          <Button variant="secondary" loading={busy} disabled={!handle.trim()} onClick={() => void add(handle)}>Analyse</Button>
          {SAMPLE_COMPETITORS.filter((h) => !state.competitors.some((c) => c.handle === h)).map((h) => <Chip key={h} onClick={() => void add(h)} icon={<Icon name="add" />}>{h}</Chip>)}
        </Flex>
      </Panel>
      {state.competitors.length === 0 ? (
        <EmptyState bordered icon={<Icon name="users" />} title="No competitors yet" description="Add one above, or tap a suggested studio, to see how you compare and where your opening is." />
      ) : (
        <>
          <Panel>
            <Card.Header title="Side by side" />
            {rows.map((r) => (
              <div className="soc-row" key={r.id}>
                <div style={{ flex: '0 0 13rem', minWidth: 0 }}><Text weight={r.you ? 'bold' : 'semibold'} truncate>{r.name}</Text><Meta>{r.handle}</Meta></div>
                <div className="soc-grow"><ProgressBar label="Followers" value={r.followers} max={maxFollowers} size="sm" tone={r.you ? 'primary' : 'neutral'} showValue formatValue={(v) => compact(v)} /></div>
                <Facts items={[['Engagement', `${r.engagementRate}%`], ['Posts a week', r.postsPerWeek]]} />
                {r.you ? <span style={{ width: 32 }} /> : <IconButton size="sm" variant="ghost" icon={<Icon name="close" />} label={`Remove ${r.name}`} onClick={() => set((s) => ({ competitors: s.competitors.filter((c) => c.id !== r.id) }))} />}
              </div>
            ))}
          </Panel>
          <div className="soc-grid2">
            {state.competitors.map((c) => (
              <Panel key={c.id} >
                <Card.Header title={c.name} description={`${c.handle} · mostly posts`} actions={<FormatBadge format={c.topFormat} />} />
                <div className="soc-col">
                  <Flex gap="2" wrap>{c.themes.map((t) => <Badge key={t} size="sm" tone="neutral">{t}</Badge>)}</Flex>
                  <div><Text variant="label">What they do well</Text><Text variant="body-sm" color="secondary">{c.doingWell}</Text></div>
                  <Alert tone="success" title="Your opening" hideIcon>{c.yourOpening}</Alert>
                </div>
              </Panel>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function Actions({ audit }: { audit: Audit }) {
  const go = useNavigate();
  return (
    <div className="soc-col" style={{ gap: 'var(--as-space-4)' }}>
      <Panel>
        <Card.Header title="What to do, in order" description="The plan in the next step is built from these." />
        {audit.recommendations.map((r, i) => (
          <div className="soc-row" key={r.id}>
            <span className="soc-step-num">{i + 1}</span>
            <div className="soc-grow"><Text weight="semibold">{r.title}</Text><Text variant="body-sm" color="secondary">{r.why}</Text></div>
            <Badge size="sm" tone={r.impact === 'high' ? 'success' : 'info'}>{r.impact === 'high' ? 'High impact' : 'Medium impact'}</Badge>
            <Badge size="sm" tone="neutral">{r.effort === 'easy' ? 'Easy' : 'Some work'}</Badge>
          </div>
        ))}
      </Panel>
      <div className="soc-hero">
        <div className="soc-grow" style={{ minWidth: '16rem' }}>
          <Heading level={2} variant="subsection-title">Turn this into a plan</Heading>
          <Text color="secondary">Check your brand kit, then get 7, 15 or 30 days of ideas built from this audit.</Text>
        </div>
        <Button variant="secondary" onClick={() => go('../brand')}>Check brand kit</Button>
        <Button variant="primary" iconEnd={<Icon name="arrow-right" />} onClick={() => go('../plan')}>Build my plan</Button>
      </div>
    </div>
  );
}

/** Module 1: the audit of the studio's own profile, its posts, its competitors, and what to do about it. */
export function AuditScreen() {
  const toast = useToast();
  const { state, set } = useSocial();
  const { audit, accounts, brand } = state;
  const [url, setUrl] = useState(audit?.profileUrl ?? '');
  const [running, setRunning] = useState(false);
  const [step, setStep] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState('overview');
  const read = readProfileUrl(url);

  useEffect(() => {
    if (!running) return;
    setStep(0);
    const timer = setInterval(() => setStep((n) => Math.min(n + 1, RUN_STEPS.length - 1)), 700);
    return () => clearInterval(timer);
  }, [running]);

  const run = async (link: string) => {
    setError(null); setRunning(true);
    try {
      const result = await api.audit(link, brand);
      set({ audit: result });
      setTab('overview');
      toast.success('Your audit is ready.');
    } catch (e) { setError(words(e)); }
    setRunning(false);
  };
  const connected = accounts.filter((a) => a.connected);

  return (
    <Page title="Audit & competitors" help="Paste a public profile link, or use an account you have connected. The audit reads the profile and its recent posts, scores them, compares you with other studios, and tells you what to do next."
      actions={audit && !running ? <Meta>Last run {new Date(audit.ranAt).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}</Meta> : null}>
      <Panel>
        <div className="soc-col">
          <Text weight="semibold">{audit ? 'Audit another profile, or run it again' : 'Which profile should we look at?'}</Text>
          <Flex gap="2" wrap align="center">
            <div style={{ flex: '1 1 18rem', maxWidth: '34rem' }}>
              <TextInput size="lg" aria-label="Profile link" placeholder="Paste your profile link, for example instagram.com/yourstudio" value={url} disabled={running}
                onChange={(e) => { setUrl(e.target.value); setError(null); }} onKeyDown={(e) => { if (e.key === 'Enter' && url.trim()) void run(url); }}
                iconStart={read ? <PlatformMark platform={read.platform} /> : <Icon name="link" />} clearable onClear={() => setUrl('')} />
            </div>
            <Button variant="primary" size="lg" loading={running} disabled={!url.trim()} iconStart={<Icon name="lucide:sparkles" />} onClick={() => void run(url)}>{audit ? 'Run again' : 'Run my audit'}</Button>
          </Flex>
          {read ? <Meta>{PLATFORM_LABEL[read.platform]} profile {read.handle}</Meta> : url.trim() ? <Meta>Works with Instagram, LinkedIn, Facebook, YouTube, Pinterest and Google Business links.</Meta> : null}
          {connected.length > 0 && !running ? (
            <Flex gap="2" wrap align="center">
              <Meta>Or use a connected account:</Meta>
              {connected.map((a) => <Chip key={a.platform} icon={<PlatformMark platform={a.platform} />} onClick={() => { const link = `${a.platform}.com/${a.handle.replace(/^@/, '').replace(/\s+/g, '').toLowerCase()}`; setUrl(link); void run(link); }}>{a.handle}</Chip>)}
            </Flex>
          ) : null}
          {error ? <Alert tone="error" title="The audit could not run" dismissible onDismiss={() => setError(null)}>{error}</Alert> : null}
        </div>
      </Panel>

      {running ? (
        <Panel>
          <div className="soc-col" style={{ maxWidth: '30rem' }}>
            <Flex align="center" gap="3"><Spinner size="sm" /><Text weight="semibold">Auditing your profile</Text></Flex>
            <ProgressBar value={step + 1} max={RUN_STEPS.length} tone="primary" aria-label="Audit progress" />
            <ul className="soc-list">{RUN_STEPS.map((s, i) => (
              <li key={s}><Text color={i < step ? 'success' : i === step ? 'primary' : 'disabled'}><Icon name={i < step ? 'check' : i === step ? 'in-progress' : 'clock'} size="sm" /></Text><Text variant="body-sm" color={i <= step ? 'primary' : 'muted'}>{s}</Text></li>
            ))}</ul>
          </div>
        </Panel>
      ) : audit ? (
        <>
          <Tabs value={tab} onChange={setTab} label="Audit sections" items={[
            { id: 'overview', label: 'Scores' },
            { id: 'posts', label: 'Posts & content', count: audit.posts.length },
            { id: 'competitors', label: 'Competitors', count: state.competitors.length },
            { id: 'actions', label: 'What to do', count: audit.recommendations.length },
          ]} />
          {tab === 'overview' ? <Overview audit={audit} /> : tab === 'posts' ? <PostsTab audit={audit} /> : tab === 'competitors' ? <Competitors audit={audit} /> : <Actions audit={audit} />}
          {tab !== 'actions' ? <Flex><Spacer /><Button variant="secondary" iconEnd={<Icon name="arrow-right" />} onClick={() => setTab(tab === 'overview' ? 'posts' : tab === 'posts' ? 'competitors' : 'actions')}>{tab === 'overview' ? 'Next: posts & content' : tab === 'posts' ? 'Next: competitors' : 'Next: what to do'}</Button></Flex> : null}
        </>
      ) : (
        <EmptyState bordered icon={<Icon name="target" />} title="No audit yet" description="Paste your profile link above. In about a minute you get a Brand score, a Growth score, a post-by-post review and a short list of what to fix." />
      )}
    </Page>
  );
}
