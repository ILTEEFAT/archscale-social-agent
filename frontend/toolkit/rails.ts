import type { IconName } from '@archscaleguidestudio/ui';

/**
 * The rails of appV5, in order, and the apps planned on each (the studio's rail plan of 22 Nov 2026: every page in exactly one place, no two with the same name). The shell draws
 * the rails from this list. An app folder whose id is listed here takes that slot; a listed app with no folder yet is
 * shown as "not built yet". An app folder on a rail but not listed here follows the listed ones. An app listed on two
 * rails lives on the first and appears on the second as a shortcut.
 *
 * This file holds names only: no app imports another, and the shell still knows an app only by its `web/app.tsx`.
 */
export interface PlannedApp { readonly id: string; readonly label: string; readonly icon: IconName; readonly description: string }
export interface RailPlan { readonly id: string; readonly label: string; readonly icon: IconName; readonly order: number; readonly apps: readonly PlannedApp[] }

const app = (id: string, label: string, icon: IconName, description: string): PlannedApp => ({ id, label, icon, description });

export const RAILS: readonly RailPlan[] = [
  // Messenger and Notes are in the top bar, Calendar and Stickies in its Quick tools (AppModule.placement), not here.
  { id: 'workspace', label: 'Workspace', icon: 'briefcase', order: 1, apps: [
    app('appointments', 'Appointments', 'schedule', 'Bookings with clients and vendors'),
    app('directory', 'Directory', 'contact', 'Clients, vendors, partners and consultants'),
    app('tasks', 'Tasks', 'task', 'Who does what by when'),
    app('goals', 'Goals', 'target', 'Outcomes, weekly reviews and work commitments'),
    // The Library (decided 12 Dec 2026): Materials (apps/material-library), Content Blocks, Checklists, Role Kits and
    // Suggestions, as tabs (toolkit/library-tabs.tsx). There is one Material Library, and it is here.
    app('checklists', 'Library', 'checklist', 'Materials, Content Blocks, checklists and Role Kits, by subject'),
    // Scoop Box (formerly Forms & surveys) lives on Growth; every app uses its forms, so Workspace has a shortcut (decided 9 Dec 2026).
    app('scoop-box', 'Scoop Box', 'checklist', 'Forms, surveys and quizzes for clients and leads'),
    app('collaboration', 'Collaboration', 'users', 'Working together on shared boards'),
    app('wizboard', 'WizBoard', 'moodboard', 'Boards to think on together: mind maps, diagrams, flows and formulas'),
    app('drive', 'Space Drive', 'folder', 'The studio’s files, with versions and sharing'),
  ] },
  // The studio's core work: its projects. Programme, Design and Site works are the project's three sections (decided
  // 12 Dec 2026); the rail id stays `studio`.
  { id: 'studio', label: 'Programme', icon: 'home', order: 2, apps: [
    app('projects', 'Project Plan', 'project', 'Every project, or order for a business that delivers'),
  ] },
  // Design and Site works follow the project's sections (decided 12 Dec 2026): Concept, Space planning, Design
  // development, Material selections, BOQ & Budgets and GFC drawings in that order, then Style guides and
  // Presentations. Material Library is not here: it is the Library's Materials tab (Workspace).
  { id: 'design', label: 'Design', icon: 'blueprint', order: 3, apps: [
    app('concept', 'Concept', 'moodboard', 'Concept boards, options and client review'),
    app('planning', 'Space planning', 'layers', 'Space planning and layouts'),
    app('design-development', 'Design development', 'blueprint', 'Elevations, joinery, lighting, services and details'),
    app('material-selections', 'Material selections', 'material', 'What goes into each space or element, from the Library’s materials, and its approval'),
    app('boq-estimation', 'BOQ & Budgets', 'calculator', 'Bills of quantities and estimates'),
    app('gfc-drawings', 'GFC drawings', 'measure', 'Good-for-construction drawings, their revisions and issues'),
    app('style-guides', 'Style guides', 'colour', 'Palettes, finishes and the look of a project'),
    app('presentations', 'Presentations', 'presentation', 'Presentations to clients'),
    // Still to be settled (phase 2): where these sit beside the project's sections.
    app('client-approvals', 'Client approvals', 'approve', 'Design approvals from clients'),
    app('submittals', 'Submittals', 'send', 'Submittals for review'),
    app('site-information', 'Site information', 'site', 'What is known about each site'),
  ] },
  { id: 'site-works', label: 'Site works', icon: 'construction', order: 4, apps: [
    app('civil-work', 'Civil work', 'construction', 'Site readiness, civil activities, inspections and handoff'),
    app('finishes-fixtures', 'Finishes & fixtures', 'checklist', 'Site checks against the approved finishes and products'),
    app('furniture-furnishings', 'Furniture & furnishings', 'package', 'Fabrication or supply, delivery, installation and inspection'),
    app('snag-list', 'Snag list', 'checklist', 'Snags found on site and their fixing'),
    app('project-handover', 'Handover', 'award', 'Handing a finished project to the client'),
    app('site-visits', 'Site visits', 'location', 'Visits to site, with what was seen and agreed'),
    app('project-schedules', 'Project schedules', 'gantt', 'Schedules of the work on site'),
    app('transmittals', 'Transmittals', 'send', 'Documents sent and received, with acknowledgements'),
    app('site-updates', 'Site updates', 'camera', 'Progress on site, with photos and notes'),
  ] },
  { id: 'people', label: 'People', icon: 'team', order: 6, apps: [
    app('recruitment', 'TalentDock', 'user', 'Openings, applicants and interviews'),
    app('member-onboarding', 'Onboarding', 'profile', 'Bringing a new member into the studio'),
    app('payroll', 'Payroll', 'currency', 'Salaries, payslips and statutory deductions, from attendance, leave and overtime'),
    // HR Ops sits inline: its Workforce and Performance pages show here directly (apps/hr-ops/web/app.tsx).
    app('hr-ops', 'HR Ops', 'contact', 'Workforce and performance'),
    // SharePort, the studio's intranet, takes the planned Knowledge Hub's place (decided 12 Dec 2026).
    app('shareport', 'SharePort', 'clipboard', 'The studio’s intranet: Notice Board, policies, guides and resources'),
  ] },
  { id: 'finance', label: 'Finance', icon: 'wallet', order: 7, apps: [
    app('ledgerdock', 'LedgerDock', 'wallet', 'Accounting: documents, payments, credit limits, milestones and the books'),
  ] },
  { id: 'sales', label: 'Sales', icon: 'handshake', order: 8, apps: [
    app('pipeflow', 'PipeFlow', 'kanban', 'Leads, sample requests and visits'),
    app('sales', 'Sales', 'catalogue', 'The catalogue and carts'),
    app('samples', 'Samples', 'sample', 'Samples and demos sent out: where each one is, and its return'),
    app('portfolio', 'Portfolio', 'gallery', 'Projects and products, selected and shared with clients as links'),
  ] },
  { id: 'growth', label: 'Growth', icon: 'announcement', order: 9, apps: [
    app('campaigns', 'Campaigns', 'announcement', 'Marketing campaigns'),
    app('tintbox', 'TintBox', 'colour', 'Posts, banners, ebooks and reels in the studio’s brand'),
    app('social', 'Social', 'announcement', 'Audit, plan, make and publish social posts, with auto replies and results'),
    app('scoop-box', 'Scoop Box', 'checklist', 'Forms, surveys and quizzes for clients and leads'),
    app('persona-builder', 'Persona Builder', 'target', 'ArchScale personas and Market Focus: who to build for, and which markets to pursue'),
  ] },
  { id: 'facility', label: 'Facility', icon: 'building', order: 10, apps: [
    app('utility', 'Utility', 'tools', 'Electricity, water and other utilities'),
    app('billing-subscriptions', 'Billing & subscriptions', 'invoice', 'Bills and subscriptions the studio pays'),
    app('insurance-claims', 'Insurance & claims', 'security', 'Policies and claims'),
    app('office-facilities', 'Office & facilities', 'house', 'The office, its upkeep and requests'),
    app('pantry', 'Pantry', 'groceries', 'Pantry stock and orders'),
  ] },
  { id: 'inventory', label: 'Inventory', icon: 'inventory', order: 11, apps: [
    app('inventory', 'Stock', 'package', 'Stock, its movements and where it is kept'),
    app('procurement', 'Procurement', 'cart', 'Purchase requests and orders'),
  ] },
];

/** The rail an app sits on, for its `web/app.tsx` (`rail: railOf('workspace')`). */
export function railOf(id: string): { id: string; label: string; icon: IconName; order: number } {
  const r = RAILS.find((x) => x.id === id);
  if (!r) throw new Error(`There is no rail "${id}" in toolkit/rails.ts.`);
  return { id: r.id, label: r.label, icon: r.icon, order: r.order };
}
