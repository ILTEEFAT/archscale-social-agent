import { useEffect, useState, type DragEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Alert, Badge, Button, CheckboxGroup, Dialog, EmptyState, Flex, FormField, Icon, IconButton, InlineEdit, Modal, ProgressBar, SegmentedControl, Select, Spacer, Spinner, Text, TextArea, TextInput, useToast } from '@archscaleguidestudio/ui';
import { FORMATS, FORMAT_LABEL, FREQUENCY_LABEL, PLAN_LENGTHS, PLAN_WEEKS, type Format, type Frequency, type Idea, type Plan, type PlanLength } from '../../contracts/index';
import { api, words } from '../api/client';
import { newId } from '../api/mock';
import { FormatBadge, Meta, Page, WEEKDAYS, pillarTone, Panel } from '../parts';
import { useSocial } from '../store';

const GEN_STEPS = ['Reading your audit', 'Reading your brand kit', 'Choosing weekly themes', 'Writing an idea for each day'];

/** One idea, opened by double-click: every part can be changed, and the idea can be deleted. */
function IdeaEditor({ idea, pillars, isNew, onSave, onDelete, onClose }: { idea: Idea; pillars: string[]; isNew: boolean; onSave: (idea: Idea) => void; onDelete: () => void; onClose: () => void }) {
  const [draft, setDraft] = useState(idea);
  const change = <K extends keyof Idea>(key: K, value: Idea[K]) => setDraft((d) => ({ ...d, [key]: value }));
  const ok = draft.title.trim().length > 0;
  return (
    <Modal open onOpenChange={(open) => { if (!open) onClose(); }} size="md" title={isNew ? 'New idea' : 'Edit idea'} description={`Week ${idea.week + 1}, ${WEEKDAYS[idea.day]}`}
      unsavedChanges={JSON.stringify(draft) !== JSON.stringify(idea)}
      footer={<>
        {isNew ? null : <Button variant="destructive" iconStart={<Icon name="delete" />} onClick={onDelete}>Delete idea</Button>}
        <Spacer />
        <Button variant="secondary" onClick={onClose}>Cancel</Button>
        <Button variant="primary" disabled={!ok} onClick={() => onSave({ ...draft, title: draft.title.trim() })}>Save idea</Button>
      </>}>
      <div className="soc-col">
        <FormField label="What is the post about?" required><TextInput autoFocus value={draft.title} onChange={(e) => change('title', e.target.value)} /></FormField>
        <FormField label="Opening line" helperText="The first thing people read. It goes on the graphic."><TextInput value={draft.hook} onChange={(e) => change('hook', e.target.value)} /></FormField>
        <div className="soc-grid2">
          <FormField label="Kind of post"><SegmentedControl fullWidth size="sm" label="Kind of post" value={draft.format} onChange={(v) => change('format', v as Format)} options={FORMATS.map((f) => ({ value: f, label: FORMAT_LABEL[f] }))} /></FormField>
          <FormField label="Pillar"><Select value={draft.pillar} onChange={(v) => change('pillar', v)} options={pillars.map((p) => ({ value: p, label: p }))} /></FormField>
        </div>
        <FormField label="Notes for making it" helperText="What to show or say. The post is made from this."><TextArea rows={3} autoResize value={draft.notes} onChange={(e) => change('notes', e.target.value)} /></FormField>
        <FormField label="Call to action"><TextInput value={draft.cta} onChange={(e) => change('cta', e.target.value)} /></FormField>
      </div>
    </Modal>
  );
}

/**
 * The content plan: weekdays across, weeks down. It is the idea of the month, not a dated calendar. Double-click a day
 * to edit it, drag an idea to another day, delete what you do not want, then save and have the posts made.
 */
export function PlanScreen() {
  const toast = useToast();
  const go = useNavigate();
  const { state, set } = useSocial();
  const { plan, brand, audit, posts } = state;
  const [length, setLength] = useState<PlanLength>(plan?.length ?? 30);
  const [frequency, setFrequency] = useState<Frequency>(plan?.frequency ?? 'five');
  const [formats, setFormats] = useState<Format[]>(plan?.formats ?? ['post', 'carousel', 'reel']);
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<{ idea: Idea; isNew: boolean } | null>(null);
  const [dragging, setDragging] = useState<string | null>(null);
  const [over, setOver] = useState<string | null>(null);

  useEffect(() => {
    if (!busy) return;
    setStep(0);
    const timer = setInterval(() => setStep((n) => Math.min(n + 1, GEN_STEPS.length - 1)), 650);
    return () => clearInterval(timer);
  }, [busy]);

  const setPlan = (change: (p: Plan) => Plan) => set((s) => (s.plan ? { plan: { ...change(s.plan), savedAt: null } } : {}));
  const generate = async () => {
    setBusy(true); setError(null);
    try { set({ plan: await api.generatePlan(length, frequency, formats, brand) }); }
    catch (e) { setError(words(e)); }
    setBusy(false);
  };
  const save = async (): Promise<Plan | null> => {
    if (!plan) return null;
    setSaving(true);
    try { const saved = await api.savePlan(plan); set({ plan: saved }); toast.success('Plan saved.'); setSaving(false); return saved; }
    catch (e) { toast.error(words(e)); setSaving(false); return null; }
  };
  const remove = (idea: Idea) => {
    setPlan((p) => ({ ...p, ideas: p.ideas.filter((i) => i.id !== idea.id) }));
    setEditing(null);
    toast({ title: 'Idea deleted', description: idea.title, action: { label: 'Undo', onClick: () => setPlan((p) => ({ ...p, ideas: [...p.ideas.filter((i) => !(i.week === idea.week && i.day === idea.day)), idea] })) } });
  };
  /** Dropping on an empty day moves the idea there; dropping on another idea swaps the two. */
  const drop = (week: number, day: number) => {
    setOver(null);
    const id = dragging;
    setDragging(null);
    if (!id) return;
    setPlan((p) => {
      const moved = p.ideas.find((i) => i.id === id);
      if (!moved || (moved.week === week && moved.day === day)) return p;
      return { ...p, ideas: p.ideas.map((i) => (i.id === id ? { ...i, week, day } : i.week === week && i.day === day ? { ...i, week: moved.week, day: moved.day } : i)) };
    });
  };
  const allow = (e: DragEvent, key: string) => { if (dragging) { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; if (over !== key) setOver(key); } };

  const weeks = plan ? PLAN_WEEKS[plan.length] : 0;
  const made = new Set(posts.map((p) => p.ideaId));
  const toMake = plan ? plan.ideas.filter((i) => !made.has(i.id)) : [];
  const counts = plan ? FORMATS.map((f) => ({ f, n: plan.ideas.filter((i) => i.format === f).length })).filter((x) => x.n > 0) : [];

  return (
    <Page wide title="Content plan" help="A plan of ideas for the coming weeks, built from your audit and brand kit. It shows the rhythm of the month, not exact dates; dates and times come later, in the calendar."
      actions={plan && !busy ? <>
        <Meta>{plan.savedAt ? 'Saved' : 'Changes not saved'}</Meta>
        <Button variant="secondary" loading={saving} disabled={plan.savedAt !== null} iconStart={<Icon name="save" />} onClick={() => void save()}>Save plan</Button>
        <Button variant="primary" disabled={toMake.length === 0} iconStart={<Icon name="lucide:sparkles" />} onClick={() => { void (plan.savedAt ? Promise.resolve(plan) : save()).then((p) => { if (p) go('../studio?make=1'); }); }}>
          {toMake.length === 0 ? 'All posts are made' : `Create ${toMake.length} posts`}
        </Button>
      </> : null}>
      <Panel>
        <div className="soc-controls">
          <div style={{ width: '17rem' }}><FormField label="How far ahead?"><SegmentedControl fullWidth label="Plan length" value={String(length)} onChange={(v) => setLength(Number(v) as PlanLength)} options={PLAN_LENGTHS.map((n) => ({ value: String(n), label: `${n} days` }))} /></FormField></div>
          <div style={{ width: '19rem' }}><FormField label="How often?"><SegmentedControl fullWidth label="Posting rhythm" value={frequency} onChange={(v) => setFrequency(v as Frequency)} options={(Object.keys(FREQUENCY_LABEL) as Frequency[]).map((f) => ({ value: f, label: FREQUENCY_LABEL[f] }))} /></FormField></div>
          <div style={{ width: '24rem' }}><FormField label="What to make"><CheckboxGroup orientation="horizontal" value={formats} onChange={(v) => setFormats(v as Format[])} options={FORMATS.map((f) => ({ value: f, label: f === 'story' ? 'Stories' : `${FORMAT_LABEL[f]}s` }))} /></FormField></div>
          <span style={{ flex: 1 }} />
          {plan ? (
            <Dialog title="Make a new plan?" description="This replaces the ideas below, including your edits. Posts already made are kept." confirmLabel="Make a new plan" onConfirm={() => void generate()}
              trigger={<Button variant="secondary" loading={busy} iconStart={<Icon name="refresh" />}>Make a new plan</Button>} />
          ) : <Button variant="primary" size="lg" loading={busy} iconStart={<Icon name="lucide:sparkles" />} onClick={() => void generate()}>Build my plan</Button>}
        </div>
        {!audit && !plan ? <div style={{ marginTop: 'var(--as-space-3)' }}><Alert tone="info" actions={<Button size="sm" variant="secondary" onClick={() => go('../audit')}>Run the audit</Button>}>You have not run an audit yet. The plan still works, but it is sharper when it knows what your audience responds to.</Alert></div> : null}
      </Panel>
      {error ? <Alert tone="error" title="The plan could not be made" dismissible onDismiss={() => setError(null)}>{error}</Alert> : null}

      {busy ? (
        <Panel>
          <div className="soc-col" style={{ maxWidth: '30rem' }}>
            <Flex align="center" gap="3"><Spinner size="sm" /><Text weight="semibold">Building {PLAN_WEEKS[length]} {PLAN_WEEKS[length] === 1 ? 'week' : 'weeks'} of ideas</Text></Flex>
            <ProgressBar value={step + 1} max={GEN_STEPS.length} tone="primary" aria-label="Plan progress" />
            <Text variant="body-sm" color="secondary">{GEN_STEPS[step]}…</Text>
          </div>
        </Panel>
      ) : !plan ? (
        <EmptyState bordered icon={<Icon name="grid" />} title="No plan yet" description="Choose how far ahead and how often, then build your plan. You get one idea per posting day, laid out week by week, and you can change any of them." />
      ) : (
        <>
          <Flex gap="3" wrap align="center">
            <Text variant="body-sm" color="secondary"><Icon name="info" size="sm" /> Double-click a day to edit it. Drag an idea to move it. Hover for delete.</Text>
            <Spacer />
            {counts.map(({ f, n }) => <Badge key={f} tone="neutral" size="sm">{n} {FORMAT_LABEL[f].toLowerCase()}{n === 1 ? '' : 's'}</Badge>)}
            {brand.pillars.map((p) => <Flex key={p} align="center" gap="1" className={`soc-tone-${pillarTone(p, brand.pillars)}`}><span className="soc-dot" /><Meta>{p}</Meta></Flex>)}
          </Flex>
          <div className="soc-scroll">
            <div className="soc-plan" role="grid" aria-label="Content plan">
              <div />
              {WEEKDAYS.map((d) => <div key={d} className="soc-plan-head" role="columnheader">{d}</div>)}
              {Array.from({ length: weeks }, (_, week) => (
                <div key={week} style={{ display: 'contents' }} role="row">
                  <div className="soc-plan-week" role="rowheader">
                    <Text variant="overline" color="secondary">Week {week + 1}</Text>
                    <InlineEdit label={`Theme of week ${week + 1}`} value={plan.themes[week] ?? ''} placeholder="Add a theme" onSave={(v) => setPlan((p) => { const themes = [...p.themes]; themes[week] = v; return { ...p, themes }; })} />
                  </div>
                  {WEEKDAYS.map((dayName, day) => {
                    const idea = plan.ideas.find((i) => i.week === week && i.day === day);
                    const key = `${week}-${day}`;
                    return (
                      <div key={key} role="gridcell" className={`soc-cell${over === key ? ' soc-cell-over' : ''}`} onDragOver={(e) => allow(e, key)} onDragLeave={() => setOver((o) => (o === key ? null : o))} onDrop={(e) => { e.preventDefault(); drop(week, day); }}>
                        {idea ? (
                          <div className={`soc-idea soc-tone-${pillarTone(idea.pillar, brand.pillars)}${dragging === idea.id ? ' soc-idea-dragging' : ''}`} tabIndex={0} draggable
                            aria-label={`Week ${week + 1}, ${dayName}: ${idea.title}. Press Enter to edit.`}
                            onDragStart={(e) => { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', idea.id); setDragging(idea.id); }} onDragEnd={() => { setDragging(null); setOver(null); }}
                            onDoubleClick={() => setEditing({ idea, isNew: false })} onKeyDown={(e) => { if (e.key === 'Enter') setEditing({ idea, isNew: false }); if (e.key === 'Delete') remove(idea); }}>
                            <Flex align="center" gap="1"><FormatBadge format={idea.format} />{made.has(idea.id) ? <Badge size="sm" tone="success">Made</Badge> : null}</Flex>
                            <span className="soc-idea-title">{idea.title}</span>
                            <span className="soc-idea-hook">{idea.hook}</span>
                            <span className="soc-idea-tools">
                              <IconButton size="sm" variant="ghost" icon={<Icon name="edit" />} label="Edit idea" onClick={() => setEditing({ idea, isNew: false })} />
                              <IconButton size="sm" variant="ghost" icon={<Icon name="delete" />} label="Delete idea" onClick={() => remove(idea)} />
                            </span>
                          </div>
                        ) : (
                          <button type="button" className="soc-cell-add" aria-label={`Add an idea on week ${week + 1}, ${dayName}`}
                            onClick={() => setEditing({ isNew: true, idea: { id: newId('idea'), week, day, format: 'post', pillar: brand.pillars[0] ?? 'General', title: '', hook: '', notes: '', cta: brand.cta } })}>
                            <span><Icon name="add" size="sm" /> Add idea</span>
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
          <div className="soc-hero">
            <div className="soc-grow" style={{ minWidth: '16rem' }}>
              <Text weight="semibold">{toMake.length === 0 ? 'Every idea in this plan has been made into a post.' : `Happy with the plan? ${toMake.length} ideas are ready to be made into posts.`}</Text>
              <Text variant="body-sm" color="secondary">Each one gets a graphic in your brand, a caption, hashtags and a call to action. You review and edit them before anything is scheduled.</Text>
            </div>
            {toMake.length === 0 ? <Button variant="primary" onClick={() => go('../studio')}>Review the posts</Button> : (
              <Button variant="primary" size="lg" iconStart={<Icon name="lucide:sparkles" />} onClick={() => { void (plan.savedAt ? Promise.resolve(plan) : save()).then((p) => { if (p) go('../studio?make=1'); }); }}>Save and create {toMake.length} posts</Button>
            )}
          </div>
        </>
      )}

      {editing ? (
        <IdeaEditor idea={editing.idea} isNew={editing.isNew} pillars={brand.pillars.includes(editing.idea.pillar) ? brand.pillars : [...brand.pillars, editing.idea.pillar]} onClose={() => setEditing(null)} onDelete={() => remove(editing.idea)}
          onSave={(idea) => { setPlan((p) => ({ ...p, ideas: [...p.ideas.filter((i) => i.id !== idea.id), idea] })); setEditing(null); }} />
      ) : null}
    </Page>
  );
}
