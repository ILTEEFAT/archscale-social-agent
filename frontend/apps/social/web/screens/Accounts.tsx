import { useState } from 'react';
import { Badge, Button, Flex, Text, useToast } from '@archscaleguidestudio/ui';
import { PLATFORM_LABEL, type Platform } from '../../contracts/index';
import { api, words } from '../api/client';
import { Meta, Page, PlatformMark, Panel } from '../parts';
import { useSocial } from '../store';

const WHY: Record<Platform, string> = {
  instagram: 'Posts, carousels, reels and stories. Auto replies to comments and messages.',
  linkedin: 'Posts and carousels from your company page. Good for builders and commercial clients.',
  facebook: 'Posts and reels from your page. Auto replies to comments and messages.',
  youtube: 'Reels go out as Shorts.',
  pinterest: 'Project photos as pins. People planning a home search here.',
  google: 'Updates on your Google Business profile, seen by people searching nearby.',
};

/** The apps Social can post to. Connecting opens the app's own sign-in; Social never sees the password. */
export function Accounts() {
  const toast = useToast();
  const { state, set } = useSocial();
  const [busy, setBusy] = useState<Platform | null>(null);
  const connect = async (platform: Platform) => {
    setBusy(platform);
    try {
      await api.connect(platform);
      set((s) => ({ accounts: s.accounts.map((a) => (a.platform === platform ? { ...a, connected: true, handle: platform === 'instagram' ? '@studioaangan' : s.brand.name } : a)) }));
      toast.success(`${PLATFORM_LABEL[platform]} is connected. You can schedule posts to it now.`);
    } catch (e) { toast.error(words(e)); }
    setBusy(null);
  };
  return (
    <Page title="Connected accounts" help="Connect the apps you want to post to. You sign in on the app's own page and can disconnect at any time. A post can go to several apps at once, or at a different time on each.">
      <Panel>
        <div className="soc-rows">
        {state.accounts.map((a) => (
            <div key={a.platform} className="soc-row">
              <PlatformMark platform={a.platform} size="md" muted={!a.connected} />
              <div className="soc-grow"><Flex align="center" gap="2" wrap><Text weight="semibold">{PLATFORM_LABEL[a.platform]}</Text>{a.connected ? <Badge size="sm" tone="success" dot>Connected</Badge> : null}</Flex><Meta>{a.connected ? a.handle : WHY[a.platform]}</Meta></div>
              {a.connected ? <Button size="sm" variant="ghost" onClick={() => { set((s) => ({ accounts: s.accounts.map((x) => (x.platform === a.platform ? { ...x, connected: false, handle: '' } : x)) })); toast.info(`${PLATFORM_LABEL[a.platform]} disconnected.`); }}>Disconnect</Button>
                : <Button size="sm" variant="secondary" loading={busy === a.platform} onClick={() => void connect(a.platform)}>Connect</Button>}
            </div>
        ))}
        </div>
      </Panel>
    </Page>
  );
}
