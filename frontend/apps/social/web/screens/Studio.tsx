import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Alert, Button, EmptyState, Flex, Icon, IconButton, InlineEdit, ProgressBar, SegmentedControl, Spacer, Spinner, Text, useToast } from '@archscaleguidestudio/ui';
import { postStatus, type Post, type PostStatus } from '../../contracts/index';
import { api, words } from '../api/client';
import { PostEditor } from '../PostEditor';
import { FormatBadge, Meta, Page, PlatformMarks, PostArt, StatusBadge, Panel } from '../parts';
import { useSocial } from '../store';

type Show = 'all' | PostStatus;

/**
 * Create posts: every idea left in the saved plan is made into a post in the brand kit, one after another, and shown
 * for review. A graphic, a caption, hashtags and a call to action each; nothing is scheduled from here without a look.
 */
export function Studio() {
  const toast = useToast();
  const go = useNavigate();
  const [params, setParams] = useSearchParams();
  const { state, set, updatePost, removePost } = useSocial();
  const { plan, posts, brand } = state;
  const [progress, setProgress] = useState<{ done: number; total: number; title: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [show, setShow] = useState<Show>('all');
  const [editing, setEditing] = useState<string | null>(null);
  const [fresh, setFresh] = useState<Set<string>>(new Set());
  const running = useRef(false);

  const made = new Set(posts.map((p) => p.ideaId));
  const toMake = plan ? plan.ideas.filter((i) => !made.has(i.id)).sort((a, b) => a.week - b.week || a.day - b.day) : [];

  const makeAll = async () => {
    if (running.current || toMake.length === 0) return;
    running.current = true;
    setError(null);
    const list = toMake;
    try {
      for (let i = 0; i < list.length; i++) {
        const idea = list[i]!;
        setProgress({ done: i, total: list.length, title: idea.title });
        const post = await api.makePost(idea, brand, posts.length + i);
        set((s) => ({ posts: [...s.posts, post] }));
        setFresh((f) => new Set(f).add(post.id));
      }
      toast.success(`${list.length} posts are ready to review.`);
    } catch (e) { setError(words(e)); }
    setProgress(null);
    running.current = false;
  };
  // Arriving from the plan's "Create posts" starts the making at once.
  const asked = params.get('make') === '1';
  useEffect(() => {
    if (!asked) return;
    setParams({}, { replace: true });
    void makeAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [asked]);

  const mine = posts.filter((p) => p.ideaId !== null || postStatus(p) !== 'published');
  const count = (s: PostStatus) => mine.filter((p) => postStatus(p) === s).length;
  const shown = mine.filter((p) => show === 'all' || postStatus(p) === show);
  const drafts = mine.filter((p) => postStatus(p) === 'draft');
  const approved = count('approved');
  const editingPost = posts.find((p) => p.id === editing);

  const remove = (p: Post) => {
    removePost(p.id);
    toast({ title: 'Post deleted', description: p.headline, action: { label: 'Undo', onClick: () => set((s) => ({ posts: [...s.posts, p] })) } });
  };

  return (
    <Page wide title="Create posts" help="Your plan's ideas made into posts, carousels and reels in your brand kit. Double-click a post to change its graphic or its words, delete what you do not want, and approve the rest for the calendar."
      actions={progress ? null : <>
        {toMake.length > 0 ? <Button variant={mine.length === 0 ? 'primary' : 'secondary'} iconStart={<Icon name="lucide:sparkles" />} onClick={() => void makeAll()}>Create {toMake.length} {mine.length === 0 ? 'posts' : 'more'}</Button> : null}
        {drafts.length > 0 ? <Button variant="secondary" iconStart={<Icon name="check-double" />} onClick={() => { set((s) => ({ posts: s.posts.map((p) => (postStatus(p) === 'draft' ? { ...p, approved: true } : p)) })); toast.success(`${drafts.length} posts approved.`); }}>Approve all {drafts.length}</Button> : null}
        {approved > 0 ? <Button variant="primary" iconEnd={<Icon name="arrow-right" />} onClick={() => go('../calendar')}>Schedule {approved} in the calendar</Button> : null}
      </>}>
      {error ? <Alert tone="error" title="Some posts could not be made" dismissible onDismiss={() => setError(null)} actions={<Button size="sm" variant="secondary" onClick={() => void makeAll()}>Try again</Button>}>{error} The posts already made are kept.</Alert> : null}

      {progress ? (
        <Panel>
          <div className="soc-col">
            <Flex align="center" gap="3"><Spinner size="sm" /><Text weight="semibold">Making post {progress.done + 1} of {progress.total} in your brand kit</Text><Spacer /><Meta>{progress.title}</Meta></Flex>
            <ProgressBar value={progress.done} max={progress.total} tone="primary" aria-label="Posts made" />
          </div>
        </Panel>
      ) : null}

      {mine.length === 0 && !progress ? (
        !plan ? <EmptyState bordered icon={<Icon name="brush" />} title="Nothing to make yet" description="Posts are made from your content plan. Build and save a plan first." action={<Button variant="primary" onClick={() => go('../plan')}>Go to the plan</Button>} />
          : <EmptyState bordered icon={<Icon name="brush" />} title={`${toMake.length} ideas are waiting`} description={`Each idea becomes a post with a graphic in ${brand.name}'s colours and fonts, a caption, hashtags and a call to action.`} action={<Button variant="primary" iconStart={<Icon name="lucide:sparkles" />} onClick={() => void makeAll()}>Create {toMake.length} posts</Button>} />
      ) : mine.length > 0 ? (
        <>
          <Flex gap="3" wrap align="center">
            <SegmentedControl size="sm" label="Show" value={show} onChange={(v) => setShow(v as Show)} options={[
              { value: 'all', label: 'All', count: mine.length }, { value: 'draft', label: 'To review', count: count('draft') }, { value: 'approved', label: 'Approved', count: approved },
              { value: 'scheduled', label: 'Scheduled', count: count('scheduled') }, { value: 'published', label: 'Published', count: count('published') },
            ]} />
            <Spacer />
            <Meta>Double-click a post to edit it</Meta>
          </Flex>
          {shown.length === 0 ? <EmptyState size="sm" title="No posts here" description="Choose another filter." /> : (
            <div className="soc-posts">
              {shown.map((p) => {
                const status = postStatus(p);
                return (
                  <div key={p.id} className={`soc-post${fresh.has(p.id) ? ' soc-pop' : ''}`} onDoubleClick={() => setEditing(p.id)}>
                    <Flex align="center" gap="2"><FormatBadge format={p.format} /><StatusBadge status={status} /><Spacer /><PlatformMarks platforms={p.targets.map((t) => t.platform)} /></Flex>
                    <button type="button" className="soc-post-art" aria-label={`Edit ${p.headline}`} onClick={() => setEditing(p.id)}>
                      <PostArt headline={p.headline} pillar={p.pillar} format={p.format} art={p.art} brand={brand} slides={p.slides.length} />
                    </button>
                    {status === 'published' ? <Text weight="semibold">{p.headline}</Text> : <InlineEdit label="Words on the graphic" value={p.headline} onSave={(v) => updatePost(p.id, { headline: v })} renderValue={(v) => <Text weight="semibold">{v}</Text>} />}
                    <span className="soc-caption">{p.caption || 'No caption'}</span>
                    <span className="soc-tags">{p.hashtags.map((h) => `#${h}`).join(' ')}</span>
                    <Text variant="body-sm"><Icon name="arrow-right" size="sm" /> {p.cta || 'No call to action'}</Text>
                    <Flex align="center" gap="1">
                      {status === 'draft' ? <Button variant="primary" size="sm" iconStart={<Icon name="check" />} onClick={() => updatePost(p.id, { approved: true })}>Approve</Button>
                        : status === 'approved' ? <Button size="sm" variant="secondary" onClick={() => updatePost(p.id, { approved: false })}>Back to draft</Button> : null}
                      <Spacer />
                      <IconButton size="sm" variant="ghost" icon={<Icon name="edit" />} label="Edit post" onClick={() => setEditing(p.id)} />
                      {status === 'published' ? null : <IconButton size="sm" variant="ghost" icon={<Icon name="delete" />} label="Delete post" onClick={() => remove(p)} />}
                    </Flex>
                  </div>
                );
              })}
            </div>
          )}
        </>
      ) : null}
      {editingPost ? <PostEditor post={editingPost} onClose={() => setEditing(null)} /> : null}
    </Page>
  );
}
