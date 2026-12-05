export type DepartmentId =
  | 'marketing'
  | 'sales'
  | 'support'
  | 'operations'
  | 'finance'
  | 'engineering';

export interface DepartmentMeta {
  id: DepartmentId;
  name: string;
  shortName: string;
  tagline: string;
  description: string;
  accent: string;
  accentSoft: string;
}

export const DEPARTMENTS: DepartmentMeta[] = [
  {
    id: 'marketing',
    name: 'Marketing & Content',
    shortName: 'Marketing',
    tagline: 'Research, repurposing, localization, and creative production without agency bloat.',
    description:
      'Real AI marketing workflows used by solo founders and lean teams for video localization, visual brand assets, SEO briefs, and audience research.',
    accent: '#9A3D22',
    accentSoft: 'rgba(154, 61, 34, 0.08)',
  },
  {
    id: 'sales',
    name: 'Sales & Lead Gen',
    shortName: 'Sales',
    tagline: 'Account research, qualification briefs, and personalized outbound grounded in real signals.',
    description:
      'Verified AI workflows for B2B account enrichment, call preparation, proposal drafting, and CRM hygiene.',
    accent: '#1E5B47',
    accentSoft: 'rgba(30, 91, 71, 0.08)',
  },
  {
    id: 'support',
    name: 'Customer Support',
    shortName: 'Support',
    tagline: 'Faster triage, documentation-backed answers, and clean human escalation.',
    description:
      'Practical customer support automation patterns: ticket routing, help-center drafting, voice agents, and quality auditing.',
    accent: '#1D4E7A',
    accentSoft: 'rgba(29, 78, 122, 0.08)',
  },
  {
    id: 'operations',
    name: 'Operations & Admin',
    shortName: 'Operations',
    tagline: 'SOP generation, vendor coordination, meeting synthesis, and recurring back-office work.',
    description:
      'How small teams use AI agents to automate weekly reporting, document extraction, onboarding checklists, and cross-tool workflows.',
    accent: '#6B4E1B',
    accentSoft: 'rgba(107, 78, 27, 0.08)',
  },
  {
    id: 'finance',
    name: 'Finance & Legal',
    shortName: 'Finance',
    tagline: 'Invoice parsing, contract review checklists, bookkeeping prep, and spend monitoring.',
    description:
      'Auditable AI workflows for receipt reconciliation, SaaS contract red-flag screening, and monthly close preparation.',
    accent: '#4F3B78',
    accentSoft: 'rgba(79, 59, 120, 0.08)',
  },
  {
    id: 'engineering',
    name: 'Product & Engineering',
    shortName: 'Engineering',
    tagline: 'Shipping internal tools, automating QA, triaging bugs, and maintaining codebases solo.',
    description:
      'Real production patterns for coding agents, automated PR reviews, prototype-to-production apps, and customer feedback synthesis.',
    accent: '#2B4C3F',
    accentSoft: 'rgba(43, 76, 63, 0.08)',
  },
];

export const DEPARTMENT_MAP: Record<DepartmentId, DepartmentMeta> = Object.fromEntries(
  DEPARTMENTS.map((d) => [d.id, d])
) as Record<DepartmentId, DepartmentMeta>;
