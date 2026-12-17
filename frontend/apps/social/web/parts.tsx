import { Children, isValidElement, type CSSProperties, type ReactNode } from 'react';
import { Badge, Card, Flex, Heading, Icon, InfoTip, Spacer, Text } from '@archscaleguidestudio/ui';
import { FORMAT_LABEL, PLATFORM_LABEL, type Brand, type Format, type Platform, type PostArt as Art, type PostStatus } from '../contracts/index';
import './social.css';

type Tone = 'primary' | 'secondary' | 'accent' | 'neutral' | 'success' | 'warning' | 'error' | 'info';

/** A page of Social: its title, one line of help, its actions, then the work. */
export function Page({ title, help, actions, children, wide }: { title: string; help?: string; actions?: ReactNode; children: ReactNode; wide?: boolean }) {
  return (
    <div className={wide ? 'soc-page soc-page-wide' : 'soc-page'}>
      <Flex align="center" gap="3" wrap>
        <Heading level={1} variant="section-title">{title}</Heading>
        {help ? <InfoTip>{help}</InfoTip> : null}
        <Spacer />
        {actions}
      </Flex>
      {children}
    </div>
  );
}

/** A card on a page: its header, if the first child is one, then its content with the card's padding. */
export function Panel({ children, className, selected }: { children: ReactNode; className?: string; selected?: boolean }) {
  const list = Children.toArray(children);
  const head = list.filter((c) => isValidElement(c) && c.type === Card.Header);
  const body = list.filter((c) => !(isValidElement(c) && c.type === Card.Header));
  return (
    <Card variant="outlined" padding="md" {...(className ? { className } : {})} {...(selected ? { selected } : {})}>
      {head}
      <Card.Body><div className="soc-col">{body}</div></Card.Body>
    </Card>
  );
}

export const FORMAT_TONE: Record<Format, Tone> = { post: 'info', carousel: 'secondary', reel: 'accent', story: 'warning' };
export const FORMAT_ICON: Record<Format, string> = { post: 'image', carousel: 'lucide:gallery-horizontal-end', reel: 'lucide:clapperboard', story: 'lucide:smartphone' };
export const FormatBadge = ({ format }: { format: Format }) => <Badge size="sm" tone={FORMAT_TONE[format]} icon={<Icon name={FORMAT_ICON[format]} />}>{FORMAT_LABEL[format]}</Badge>;

export const STATUS_TONE: Record<PostStatus, Tone> = { draft: 'neutral', approved: 'accent', scheduled: 'info', published: 'success' };
export const STATUS_LABEL: Record<PostStatus, string> = { draft: 'Draft', approved: 'Approved', scheduled: 'Scheduled', published: 'Published' };
export const StatusBadge = ({ status }: { status: PostStatus }) => <Badge size="sm" tone={STATUS_TONE[status]} dot>{STATUS_LABEL[status]}</Badge>;

/** One colour per content pillar, by its place in the brand kit's list, so the plan reads as a rhythm at a glance. */
const PILLAR_TONES: Tone[] = ['primary', 'secondary', 'accent', 'info', 'success'];
export const pillarTone = (pillar: string, pillars: readonly string[]): Tone => PILLAR_TONES[Math.max(0, pillars.indexOf(pillar)) % PILLAR_TONES.length] ?? 'neutral';

const MARK: Record<Platform, string> = { instagram: 'IG', linkedin: 'in', facebook: 'f', youtube: '▶', pinterest: 'P', google: 'G' };
/** A platform's small mark. The platforms' own logos are not in the icon set, so each is its initials on its colour. */
export function PlatformMark({ platform, size = 'sm', muted }: { platform: Platform; size?: 'sm' | 'md'; muted?: boolean }) {
  return <span className={`soc-mark soc-mark-${platform} soc-mark-${size}${muted ? ' soc-mark-muted' : ''}`} role="img" aria-label={PLATFORM_LABEL[platform]} title={PLATFORM_LABEL[platform]}>{MARK[platform]}</span>;
}
export const PlatformMarks = ({ platforms }: { platforms: readonly Platform[] }) => <span className="soc-marks">{[...new Set(platforms)].map((p) => <PlatformMark key={p} platform={p} />)}</span>;

const MOTIFS: ReactNode[] = [
  // A house front with an arched door.
  <g key="0"><path d="M10 92V44L50 14l40 30v48" /><path d="M38 92V66a12 12 0 0 1 24 0v26" /><path d="M20 56h12v14H20zM68 56h12v14H68zM4 92h92" /></g>,
  // A living room: window, sofa, floor lamp.
  <g key="1"><path d="M14 18h34v34H14zM31 18v34M14 35h34" /><path d="M20 92V74a6 6 0 0 1 6-6h36a6 6 0 0 1 6 6v18M14 80h60v12H14z" /><path d="M84 92V40M74 40h20l-5-16H79z" /></g>,
  // A floor plan.
  <g key="2"><path d="M10 12h80v76H10zM10 50h34M56 50h34M52 12v24M52 64v24" /><path d="M44 50a12 12 0 0 1 12-12M52 64a12 12 0 0 0-12 12" /></g>,
  // Three arches and a stair.
  <g key="3"><path d="M8 92V52a12 12 0 0 1 24 0v40M36 92V44a12 12 0 0 1 24 0v48M64 92V36a12 12 0 0 1 24 0v56" /><path d="M4 92h92" /></g>,
];

function Logo({ brand }: { brand: Brand }) {
  if (brand.logoUrl) return <img className="soc-art-logo" src={brand.logoUrl} alt="" />;
  const letters = brand.name.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
  return <span className="soc-art-logo soc-art-monogram">{letters || 'A'}</span>;
}

export interface ArtProps { headline: string; pillar: string; format: Format; art: Art; brand: Brand; slides?: number; className?: string; style?: CSSProperties }
/**
 * A post's graphic, drawn from the brand kit: its colours, fonts, logo and the words that go on the picture. Change the
 * brand kit and every graphic follows. In the full product this is a TintBox design made by the Graphic Engine; this
 * drawing stands in for it so the flow can be reviewed.
 */
export function PostArt({ headline, pillar, format, art, brand, slides, className, style }: ArtProps) {
  const tall = format === 'reel' || format === 'story';
  const vars = { '--soc-primary': brand.primary, '--soc-secondary': brand.secondary, '--soc-accent': brand.accent, '--soc-heading-font': `"${brand.headingFont}"`, ...style } as CSSProperties;
  if (art.removed) {
    return <div className={`soc-art soc-art-none ${tall ? 'soc-art-tall' : ''} ${className ?? ''}`} style={vars}><Icon name="image-off" /><span>No graphic</span></div>;
  }
  return (
    <div className={`soc-art soc-art-s${art.imageUrl ? 'img' : art.style % 3} ${tall ? 'soc-art-tall' : ''} ${className ?? ''}`} style={vars} role="img" aria-label={`Graphic: ${headline}`}>
      {art.imageUrl ? <img className="soc-art-photo" src={art.imageUrl} alt="" /> : (
        <svg className="soc-art-motif" viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{MOTIFS[art.motif % MOTIFS.length]}</svg>
      )}
      <div className="soc-art-top"><Logo brand={brand} /><span className="soc-art-pillar">{pillar}</span></div>
      <div className="soc-art-words">
        <span className="soc-art-headline">{headline}</span>
        <span className="soc-art-foot">{brand.name}{brand.website ? ` · ${brand.website}` : ''}</span>
      </div>
      {format === 'reel' ? <span className="soc-art-play" aria-hidden="true"><Icon name="play" /></span> : null}
      {format === 'carousel' && slides ? <span className="soc-art-count">1/{slides}</span> : null}
    </div>
  );
}

/** A line of small grey facts. */
export const Meta = ({ children }: { children: ReactNode }) => <Text variant="caption" color="muted">{children}</Text>;

export const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;
/** 19:30 as 7:30 PM. */
export function clock(time: string): string {
  const [h, m] = time.split(':').map(Number);
  const hour = h ?? 0;
  return `${hour % 12 === 0 ? 12 : hour % 12}:${String(m ?? 0).padStart(2, '0')} ${hour < 12 ? 'AM' : 'PM'}`;
}
export const shortDate = (d: Date) => d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
export const compact = (n: number) => (n >= 100000 ? `${(n / 100000).toFixed(1)} L` : n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(n));

/** A few small numbers in a row, each under its label. */
export function Facts({ items }: { items: readonly (readonly [string, ReactNode])[] }) {
  return (
    <dl className="soc-facts">
      {items.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
    </dl>
  );
}
