import { useNavigate } from 'react-router-dom';
import { Badge, Button, Card, Dialog, Flex, Heading, Icon, Spacer, Stat, StatGroup, Text } from '@archscaleguidestudio/ui';
import { postStatus } from '../../contracts/index';
import { USE_MOCK } from '../api/client';
import { Page, PlatformMarks, PostArt, clock, shortDate, Panel } from '../parts';
import { fromIso } from '../api/mock';
import { useSocial } from '../store';

interface Step { id: string; title: string; words: string; done: boolean; state: string; path: string; action: string }

/** Where a studio owner lands: the six steps from audit to published, what is done, and the one thing to do next. */
export function Home() {
  const go = useNavigate();
  const { state, reset } = useSocial();
  const { audit, brand, plan, posts } = state;
  const made = posts.filter((p) => p.ideaId !== null);
  const approved = posts.filter((p) => postStatus(p) === 'approved').length;
  const scheduled = posts.filter((p) => postStatus(p) === 'scheduled');
  const published = posts.filter((p) => postStatus(p) === 'published');

  const steps: Step[] = [
    { id: 'audit', title: 'Audit your profile', words: 'Paste your profile link. See your Brand and Growth scores and what to fix.', done: audit !== null, state: audit ? `Brand ${audit.brandScore} · Growth ${audit.growthScore}` : 'Takes about a minute', path: 'audit', action: audit ? 'See the audit' : 'Run my audit' },
    { id: 'brand', title: 'Set your brand kit', words: 'Logo, colours, fonts and voice. Every post is made from this.', done: brand.savedAt !== null, state: brand.savedAt ? `${brand.name} saved` : 'Sample kit loaded', path: 'brand', action: brand.savedAt ? 'Open the kit' : 'Check my brand kit' },
    { id: 'plan', title: 'Get your content plan', words: '7, 15 or 30 days of ideas in a simple week grid. Edit, move or delete any day.', done: plan?.savedAt != null, state: plan ? `${plan.ideas.length} ideas${plan.savedAt ? ', saved' : ', not saved yet'}` : 'No plan yet', path: 'plan', action: plan ? 'Review the plan' : 'Build my plan' },
    { id: 'studio', title: 'Create the posts', words: 'Posts, carousels and reels made in your brand, with caption and call to action.', done: made.length > 0, state: made.length ? `${made.length} made, ${approved} ready to schedule` : 'Made from your saved plan', path: 'studio', action: made.length ? 'Review the posts' : 'Create posts' },
    { id: 'calendar', title: 'Schedule and publish', words: 'Drag posts onto dates. Choose the apps and the time. They go out on their own.', done: scheduled.length > 0, state: scheduled.length ? `${scheduled.length} scheduled` : 'Nothing scheduled yet', path: 'calendar', action: 'Open the calendar' },
    { id: 'listen', title: 'Reply and learn', words: 'Auto replies send your guide when someone types a keyword. Results show what worked.', done: published.length > 0 && scheduled.length > 0, state: `${published.length} published`, path: 'analytics', action: 'See the results' },
  ];
  const nextIndex = steps.findIndex((s) => !s.done);
  const next = steps[nextIndex === -1 ? steps.length - 1 : nextIndex]!;
  const upcoming = scheduled
    .flatMap((p) => p.targets.filter((t) => t.status === 'scheduled').map((t) => ({ p, t })))
    .sort((a, b) => `${a.t.date}${a.t.time}`.localeCompare(`${b.t.date}${b.t.time}`));
  const seen = new Set<string>();
  const nextUp = upcoming.filter(({ p, t }) => { const k = `${p.id}${t.date}${t.time}`; if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 4);

  return (
    <Page title="Social" help="From an audit of your profile to posts that publish themselves. Follow the steps in order the first time; after that, most weeks you only need the plan and the calendar."
      actions={<>
        {USE_MOCK ? <Badge tone="warning" size="sm">Sample data</Badge> : null}
        <Dialog title="Start the review again?" description="This clears the audit, the plan, the posts and the schedule in this browser, and loads the sample studio again." confirmLabel="Start again" tone="destructive" onConfirm={reset}
          trigger={<Button size="sm" variant="ghost" iconStart={<Icon name="refresh" />}>Start again</Button>} />
      </>}>
      <div className="soc-hero">
        <div className="soc-grow" style={{ minWidth: '16rem' }}>
          <Text variant="overline" color="secondary">{nextIndex === -1 ? 'All six steps are done' : `Step ${nextIndex + 1} of 6 · your next step`}</Text>
          <Heading level={2} variant="page-title">{next.title}</Heading>
          <Text color="secondary">{next.words}</Text>
        </div>
        <Button variant="primary" size="lg" iconEnd={<Icon name="arrow-right" />} onClick={() => go(next.path)}>{next.action}</Button>
      </div>

      <div className="soc-steps">
        {steps.map((s, i) => (
          <Panel key={s.id} className={s.done ? 'soc-step-done' : i === nextIndex ? 'soc-step-now' : ''} selected={i === nextIndex}>
            <div className="soc-col">
              <Flex align="center" gap="2">
                <span className="soc-step-num">{s.done ? <Icon name="check" size="sm" /> : i + 1}</span>
                <Text weight="semibold">{s.title}</Text>
              </Flex>
              <Text variant="body-sm" color="secondary">{s.words}</Text>
              <Flex align="center" gap="2" wrap>
                <Badge size="sm" tone={s.done ? 'success' : i === nextIndex ? 'primary' : 'neutral'}>{s.state}</Badge>
                <Spacer />
                <Button size="sm" variant={i === nextIndex ? 'primary' : 'ghost'} onClick={() => go(s.path)}>{s.action}</Button>
              </Flex>
            </div>
          </Panel>
        ))}
      </div>

      <div className="soc-grid2">
        <Panel>
          <Card.Header title="Going out next" actions={<Button size="sm" variant="ghost" onClick={() => go('calendar')}>Calendar</Button>} />
          {nextUp.length === 0 ? <Text variant="body-sm" color="muted">Nothing is scheduled. Posts you schedule in the calendar show here.</Text> : nextUp.map(({ p, t }) => (
            <div className="soc-row" key={`${p.id}${t.date}${t.time}`}>
              <div style={{ width: 44, flex: 'none' }}><PostArt headline={p.headline} pillar={p.pillar} format="post" art={p.art} brand={brand} /></div>
              <div className="soc-grow"><Text variant="body-sm" weight="semibold" truncate>{p.headline}</Text><Text variant="caption" color="muted">{shortDate(fromIso(t.date))}, {clock(t.time)}</Text></div>
              <PlatformMarks platforms={p.targets.filter((x) => x.date === t.date && x.time === t.time).map((x) => x.platform)} />
            </div>
          ))}
        </Panel>
        <Panel>
          <Card.Header title="Last 7 days" actions={<Button size="sm" variant="ghost" onClick={() => go('analytics')}>Results</Button>} />
          <StatGroup>
            <Stat label="Posts published" value={published.length} />
            <Stat label="People reached" value={published.reduce((n, p) => n + (p.metrics?.reach ?? 0), 0).toLocaleString('en-IN')} delta={{ direction: 'up', value: '55%' }} />
            <Stat label="Enquiries" value={published.reduce((n, p) => n + (p.metrics?.enquiries ?? 0), 0)} delta={{ direction: 'up', value: '7' }} />
          </StatGroup>
        </Panel>
      </div>
    </Page>
  );
}
