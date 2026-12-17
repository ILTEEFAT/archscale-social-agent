import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Alert, Button, Card, Chip, ColourField, Flex, FormField, Icon, SegmentedControl, Select, TagInput, Text, TextArea, TextInput, UploadZone, useToast } from '@archscaleguidestudio/ui';
import type { Brand, Format } from '../../contracts/index';
import { api, words } from '../api/client';
import { Meta, Page, PostArt, Panel } from '../parts';
import { useSocial } from '../store';

const FONTS = ['Plus Jakarta Sans', 'Noto Sans', 'Georgia', 'Playfair Display', 'Poppins', 'Montserrat', 'Lora'].map((f) => ({ value: f, label: f }));
const VOICES = ['Warm', 'Clear', 'Practical', 'Authoritative', 'Story-driven', 'Educational', 'Minimal luxury', 'Friendly', 'Bold'];
const PREVIEW: { format: Format; headline: string; pillar: string }[] = [
  { format: 'post', headline: 'Same flat. 75 days apart.', pillar: 'Project stories' },
  { format: 'carousel', headline: 'Where does ₹12 lakh go in a 2BHK?', pillar: 'Materials & budget' },
  { format: 'reel', headline: 'A house built around a neem tree.', pillar: 'Project stories' },
];

/** The brand kit: what every post is made from. The preview on the right follows each change as it is made. */
export function BrandKit() {
  const toast = useToast();
  const go = useNavigate();
  const { state, set } = useSocial();
  const [kit, setKit] = useState<Brand>(state.brand);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [show, setShow] = useState('0');
  const dirty = JSON.stringify(kit) !== JSON.stringify(state.brand);
  const logoUrl = useRef<string | null>(null);
  useEffect(() => () => { if (logoUrl.current) URL.revokeObjectURL(logoUrl.current); }, []);
  const change = <K extends keyof Brand>(key: K, value: Brand[K]) => setKit((k) => ({ ...k, [key]: value }));

  const pickLogo = (files: File[]) => {
    const file = files[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) { toast.error('Choose a picture: PNG, JPG or SVG.'); return; }
    // Read as a data address so the logo survives a reload during the review.
    const reader = new FileReader();
    reader.onload = () => change('logoUrl', String(reader.result));
    reader.readAsDataURL(file);
  };
  const save = async () => {
    setBusy(true); setError(null);
    try {
      const saved = await api.saveBrand(kit);
      setKit(saved); set({ brand: saved });
      toast.success('Brand kit saved. New posts will use it.');
    } catch (e) { setError(words(e)); }
    setBusy(false);
  };
  const sample = PREVIEW[Number(show)] ?? PREVIEW[0]!;

  return (
    <Page title="Brand kit" help="Your logo, colours, fonts and voice. Every graphic and caption is made from this, so set it once and your feed looks like one studio."
      actions={<>
        {dirty ? <Meta>Changes not saved</Meta> : kit.savedAt ? <Meta>Saved</Meta> : null}
        <Button variant="primary" loading={busy} disabled={!dirty && kit.savedAt !== null} iconStart={<Icon name="save" />} onClick={() => void save()}>Save brand kit</Button>
      </>}>
      {error ? <Alert tone="error" title="The brand kit was not saved" dismissible onDismiss={() => setError(null)}>{error}</Alert> : null}
      <div className="soc-split">
        <div className="soc-main">
          <Panel>
            <Card.Header title="Studio" />
            <div className="soc-grid2">
              <FormField label="Studio name" required><TextInput value={kit.name} onChange={(e) => change('name', e.target.value)} /></FormField>
              <FormField label="Tagline"><TextInput value={kit.tagline} onChange={(e) => change('tagline', e.target.value)} /></FormField>
              <FormField label="Website"><TextInput value={kit.website} onChange={(e) => change('website', e.target.value)} iconStart={<Icon name="globe" />} /></FormField>
              <FormField label="WhatsApp number" helperText="Used in calls to action."><TextInput value={kit.phone} onChange={(e) => change('phone', e.target.value)} prefix="+91" inputMode="tel" /></FormField>
              <FormField label="What you do"><TextInput value={kit.industry} placeholder="Architecture & interior design" onChange={(e) => change('industry', e.target.value)} /></FormField>
              <FormField label="City"><TextInput value={kit.city} onChange={(e) => change('city', e.target.value)} /></FormField>
            </div>
            <div style={{ marginTop: 'var(--as-space-3)' }}>
              <FormField label="Who you want to reach"><TextArea value={kit.audience} rows={2} autoResize onChange={(e) => change('audience', e.target.value)} /></FormField>
            </div>
          </Panel>

          <Panel>
            <Card.Header title="Logo, colours and fonts" />
            <div className="soc-col">
              <Flex gap="4" align="center" wrap>
                {kit.logoUrl ? <img src={kit.logoUrl} alt="Your logo" style={{ width: 72, height: 72, objectFit: 'contain', borderRadius: 'var(--as-radius-md)', border: '1px solid var(--as-color-border)', background: '#fff' }} /> : null}
                <div className="soc-grow" style={{ minWidth: '14rem' }}>
                  <UploadZone compact icon="upload" accept="image/*" title={kit.logoUrl ? 'Drop a new logo here' : 'Drop your logo here'} hint="PNG, JPG or SVG. A square logo works best." browseLabel="Choose a file" onFiles={pickLogo} />
                </div>
                {kit.logoUrl ? <Button size="sm" variant="ghost" iconStart={<Icon name="delete" />} onClick={() => change('logoUrl', null)}>Remove logo</Button> : null}
              </Flex>
              <div className="soc-grid3">
                <ColourField label="Main colour" value={kit.primary} onChange={(v) => change('primary', v)} />
                <ColourField label="Second colour" value={kit.secondary} onChange={(v) => change('secondary', v)} />
                <ColourField label="Highlight" value={kit.accent} onChange={(v) => change('accent', v)} />
              </div>
              <div className="soc-grid2">
                <FormField label="Heading font"><Select options={FONTS} value={kit.headingFont} onChange={(v) => change('headingFont', v)} /></FormField>
                <FormField label="Text font"><Select options={FONTS} value={kit.bodyFont} onChange={(v) => change('bodyFont', v)} /></FormField>
              </div>
            </div>
          </Panel>

          <Panel>
            <Card.Header title="Voice and content" />
            <div className="soc-col">
              <FormField label="How should you sound?" helperText="Choose up to three.">
                <Flex gap="2" wrap>{VOICES.map((v) => {
                  const on = kit.voice.includes(v);
                  return <Chip key={v} selected={on} disabled={!on && kit.voice.length >= 3} onClick={() => change('voice', on ? kit.voice.filter((x) => x !== v) : [...kit.voice, v])}>{v}</Chip>;
                })}</Flex>
              </FormField>
              <FormField label="Anything else about your voice"><TextArea value={kit.voiceNote} rows={2} autoResize onChange={(e) => change('voiceNote', e.target.value)} /></FormField>
              <FormField label="Content pillars" helperText="The four or five subjects you post about. The plan rotates through them."><TagInput value={kit.pillars} onChange={(v) => change('pillars', v)} maxTags={6} /></FormField>
              <FormField label="Hashtags you always use"><TagInput value={kit.hashtags} onChange={(v) => change('hashtags', v.map((t) => t.replace(/^#/, '')))} /></FormField>
              <FormField label="Your usual call to action"><TextInput value={kit.cta} onChange={(e) => change('cta', e.target.value)} /></FormField>
            </div>
          </Panel>
          <Flex gap="2" justify="end">
            <Button variant="secondary" onClick={() => go('../audit')}>Back to the audit</Button>
            <Button variant="primary" iconEnd={<Icon name="arrow-right" />} onClick={() => { if (dirty || !kit.savedAt) void save().then(() => go('../plan')); else go('../plan'); }}>{dirty || !kit.savedAt ? 'Save and build my plan' : 'Build my plan'}</Button>
          </Flex>
        </div>

        <div className="soc-side">
          <Panel>
            <Card.Header title="How your posts will look" />
            <div className="soc-col">
              <SegmentedControl fullWidth size="sm" label="Preview" value={show} onChange={setShow} options={[{ value: '0', label: 'Post' }, { value: '1', label: 'Carousel' }, { value: '2', label: 'Reel' }]} />
              <div style={{ display: 'grid', placeItems: 'center' }}>
                <div style={{ width: sample.format === 'reel' ? '62%' : '100%' }}>
                  <PostArt headline={sample.headline} pillar={sample.pillar} format={sample.format} art={{ style: Number(show), motif: Number(show), removed: false, imageUrl: null }} brand={kit} slides={5} />
                </div>
              </div>
              <Text variant="body-sm" color="secondary">{sample.headline} {kit.cta ? `${kit.cta}.` : ''}</Text>
              <Text variant="caption" color="link">{kit.hashtags.map((h) => `#${h}`).join(' ')}</Text>
            </div>
          </Panel>
        </div>
      </div>
    </Page>
  );
}
