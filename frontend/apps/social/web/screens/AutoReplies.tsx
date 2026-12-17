import { useState } from 'react';
import { Badge, Button, EmptyState, Flex, FormField, Icon, IconButton, Modal, SegmentedControl, Select, Spacer, Stat, StatGroup, Switch, Text, TextArea, TextInput, useToast } from '@archscaleguidestudio/ui';
import { PLATFORM_LABEL, type AutoRule, type Platform } from '../../contracts/index';
import { SAMPLE_ASSETS, newId } from '../api/mock';
import { Meta, Page, PlatformMark, Panel, Facts } from '../parts';
import { useSocial } from '../store';

function RuleEditor({ rule, isNew, onSave, onDelete, onClose }: { rule: AutoRule; isNew: boolean; onSave: (r: AutoRule) => void; onDelete: () => void; onClose: () => void }) {
  const [draft, setDraft] = useState(rule);
  const change = <K extends keyof AutoRule>(key: K, value: AutoRule[K]) => setDraft((d) => ({ ...d, [key]: value }));
  const word = draft.keyword.trim().toUpperCase();
  return (
    <Modal open onOpenChange={(o) => { if (!o) onClose(); }} size="lg" title={isNew ? 'New auto reply' : 'Edit auto reply'} unsavedChanges={JSON.stringify(draft) !== JSON.stringify(rule)}
      footer={<>{isNew ? null : <Button variant="destructive" iconStart={<Icon name="delete" />} onClick={onDelete}>Delete</Button>}<Spacer /><Button variant="secondary" onClick={onClose}>Cancel</Button><Button variant="primary" disabled={!word || !draft.reply.trim()} onClick={() => onSave({ ...draft, keyword: word })}>Save auto reply</Button></>}>
      <div className="soc-grid2">
        <div className="soc-col">
          <FormField label="When someone types this word" required helperText="One word works best. Capital or small letters both count."><TextInput autoFocus value={draft.keyword} onChange={(e) => change('keyword', e.target.value.toUpperCase().replace(/\s+/g, ''))} placeholder="BUDGET" /></FormField>
          <FormField label="Where"><SegmentedControl fullWidth size="sm" label="Where" value={draft.trigger} onChange={(v) => change('trigger', v as AutoRule['trigger'])} options={[{ value: 'comment', label: 'In a comment' }, { value: 'dm', label: 'In a message' }]} /></FormField>
          <FormField label="On"><Select value={draft.platform} onChange={(v) => change('platform', v as Platform)} options={(['instagram', 'facebook'] as const).map((p) => ({ value: p, label: PLATFORM_LABEL[p] }))} /></FormField>
          <FormField label="Send them this message" required><TextArea rows={4} autoResize value={draft.reply} onChange={(e) => change('reply', e.target.value)} /></FormField>
          <FormField label="With this file"><Select value={draft.asset || 'none'} onChange={(v) => change('asset', v === 'none' ? '' : v)} options={[{ value: 'none', label: 'No file' }, ...SAMPLE_ASSETS.map((a) => ({ value: a, label: a }))]} /></FormField>
        </div>
        <div className="soc-col">
          <Text variant="label">What the person sees</Text>
          <div className="soc-muted-box soc-col">
            <Meta>{draft.trigger === 'comment' ? 'They comment on your post' : 'They message you'}</Meta>
            <div className="soc-bubble" style={{ alignSelf: 'flex-end' }}><Text variant="body-sm">{word || 'KEYWORD'}</Text></div>
            <Meta>{PLATFORM_LABEL[draft.platform]} sends a private message at once</Meta>
            <div className="soc-bubble soc-bubble-us"><Text variant="body-sm">{draft.reply || 'Your message'}</Text>{draft.asset ? <Flex align="center" gap="1" style={{ marginTop: 'var(--as-space-2)' }}><Icon name="file-pdf" size="sm" /><Text variant="caption" weight="semibold">{draft.asset}</Text></Flex> : null}</div>
          </div>
          <Meta>Each person who gets the file is counted as an enquiry, so you can follow up.</Meta>
        </div>
      </div>
    </Modal>
  );
}

/** Auto replies: someone types a keyword in a comment or a message, and the studio's guide goes to them at once. */
export function AutoReplies() {
  const toast = useToast();
  const { state, set } = useSocial();
  const { rules } = state;
  const [editing, setEditing] = useState<{ rule: AutoRule; isNew: boolean } | null>(null);
  const put = (r: AutoRule) => set((s) => ({ rules: s.rules.some((x) => x.id === r.id) ? s.rules.map((x) => (x.id === r.id ? r : x)) : [...s.rules, r] }));
  const blank = (): AutoRule => ({ id: newId('rule'), keyword: '', trigger: 'comment', platform: 'instagram', reply: 'Namaste! Thank you for your interest. Here is the guide you asked for.', asset: SAMPLE_ASSETS[0] ?? '', active: true, sent: 0, leads: 0 });
  const add = <Button variant="primary" iconStart={<Icon name="add" />} onClick={() => setEditing({ rule: blank(), isNew: true })}>New auto reply</Button>;
  return (
    <Page title="Auto replies" help="Ask people to comment or message a keyword, for example “Comment BUDGET for our price guide”. The moment they do, they get your message and file privately, and you get an enquiry." actions={add}>
      <Panel>
        <StatGroup>
          <Stat label="Active auto replies" value={rules.filter((r) => r.active).length} />
          <Stat label="Files sent, last 30 days" value={rules.reduce((n, r) => n + r.sent, 0)} />
          <Stat label="Enquiries from them" value={rules.reduce((n, r) => n + r.leads, 0)} delta={{ direction: 'up', value: '12' }} />
        </StatGroup>
      </Panel>
      {rules.length === 0 ? <EmptyState bordered icon={<Icon name="automation" />} title="No auto replies yet" description="Make one for your most asked question, such as budget or timeline." action={add} /> : (
        <Panel>
          {rules.map((r) => (
            <div className="soc-row" key={r.id} onDoubleClick={() => setEditing({ rule: r, isNew: false })}>
              <PlatformMark platform={r.platform} size="md" />
              <div className="soc-grow">
                <Flex align="center" gap="2" wrap><Badge tone="primary">{r.keyword}</Badge><Meta>{r.trigger === 'comment' ? 'in a comment' : 'in a message'}</Meta><Icon name="arrow-right" size="sm" /><Icon name="file-pdf" size="sm" /><Text variant="body-sm" weight="semibold">{r.asset || 'Message only'}</Text></Flex>
                <Text variant="body-sm" color="secondary" truncate>{r.reply}</Text>
              </div>
              <Facts items={[['Sent', r.sent], ['Enquiries', r.leads]]} />
              <Switch aria-label={`${r.keyword} is ${r.active ? 'on' : 'off'}`} checked={r.active} onCheckedChange={(v) => { put({ ...r, active: v }); toast.success(v ? `${r.keyword} is on.` : `${r.keyword} is paused.`); }} />
              <IconButton size="sm" variant="ghost" icon={<Icon name="edit" />} label={`Edit ${r.keyword}`} onClick={() => setEditing({ rule: r, isNew: false })} />
            </div>
          ))}
        </Panel>
      )}
      {editing ? <RuleEditor rule={editing.rule} isNew={editing.isNew} onClose={() => setEditing(null)} onSave={(r) => { put(r); setEditing(null); toast.success(`Auto reply for ${r.keyword} saved.`); }}
        onDelete={() => { set((s) => ({ rules: s.rules.filter((x) => x.id !== editing.rule.id) })); setEditing(null); toast.success('Auto reply deleted.'); }} /> : null}
    </Page>
  );
}
