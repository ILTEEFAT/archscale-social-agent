import { lazy } from 'react';
import type { AppModule } from '@toolkit/app-module';
import { railOf } from '@toolkit/rails';

/**
 * Social, on the Growth rail: the only file the shell reads from this folder. Deleting the folder removes the app;
 * nothing else breaks. The side menu follows the order the work is done in: learn, plan, make, publish, then listen.
 */
const app: AppModule = {
  id: 'social',
  label: 'Social',
  description: 'Audit your profile, plan a month of content, make it in your brand, and publish it on time',
  icon: 'announcement',
  order: 16,
  rail: railOf('growth'),
  pages: [
    { id: 'home', label: 'Start here', icon: 'home', path: '' },
    { id: 'audit', label: 'Audit & competitors', icon: 'target', path: 'audit' },
    { id: 'brand', label: 'Brand kit', icon: 'colour', path: 'brand' },
    { id: 'plan', label: 'Content plan', icon: 'grid', path: 'plan' },
    { id: 'studio', label: 'Create posts', icon: 'brush', path: 'studio' },
    { id: 'calendar', label: 'Calendar & publishing', icon: 'calendar', path: 'calendar' },
    { id: 'replies', label: 'Auto replies', icon: 'automation', path: 'replies' },
    { id: 'analytics', label: 'Results', icon: 'chart-line', path: 'analytics' },
    { id: 'accounts', label: 'Connected accounts', icon: 'link', path: 'accounts' },
  ],
  keywords: ['social', 'instagram', 'linkedin', 'facebook', 'post', 'reel', 'carousel', 'schedule', 'publish', 'calendar', 'audit', 'competitor', 'content plan', 'auto reply', 'dm', 'analytics', 'buffer', 'hootsuite'],
  Routes: lazy(() => import('./SocialRoutes')),
};

export default app;
