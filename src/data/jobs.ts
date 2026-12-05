import type { DepartmentId } from './departments';

export const MIN_CASES_FOR_INDEX = 3;

export interface JobHubMeta {
  slug: string;
  question: string;
  title: string;
  description: string;
  department: DepartmentId;
}

export const JOB_HUBS: JobHubMeta[] = [
  {
    slug: 'automate-customer-support',
    question: 'How do small teams automate customer support with AI?',
    title: 'Automate Customer Support with AI',
    description:
      'Verified workflows for ticket triage, docs-grounded reply drafting, and multilingual voice support—with real accuracy caveats.',
    department: 'support',
  },
  {
    slug: 'ai-lead-research-and-outbound',
    question: 'How do founders automate B2B lead research and sales prep?',
    title: 'AI Lead Research & Sales Preparation',
    description:
      'Real workflows for account dossiers, trigger-event tracking, and proposal drafting without generic spam.',
    department: 'sales',
  },
  {
    slug: 'scale-visual-and-video-content',
    question: 'How do lean marketing teams produce localized video and brand visuals with AI?',
    title: 'Scale Video Localization & Brand Visuals with AI',
    description:
      'Practical production pipelines for product demos, multilingual dubbing, and consistent brand assets.',
    department: 'marketing',
  },
  {
    slug: 'automate-back-office-operations',
    question: 'Which back-office and admin workflows can AI automate reliably today?',
    title: 'Automate Back-Office Operations & Admin',
    description:
      'Document extraction, meeting-to-SOP pipelines, and recurring vendor/reporting workflows that run with low oversight.',
    department: 'operations',
  },
  {
    slug: 'automate-finance-and-contract-review',
    question: 'How do small businesses use AI for bookkeeping prep and contract checks?',
    title: 'AI for Finance Prep & Contract Screening',
    description:
      'Auditable workflows for invoice extraction, expense categorization, and first-pass vendor contract risk checks.',
    department: 'finance',
  },
  {
    slug: 'ship-software-faster-with-coding-agents',
    question: 'How do solo builders and lean teams ship software faster with AI coding agents?',
    title: 'Ship Software & Internal Tools with Coding Agents',
    description:
      'Production-tested setups for automated PR review, internal tool prototypes, legacy migrations, and bug triage.',
    department: 'engineering',
  },
];

export const JOB_HUB_MAP: Record<string, JobHubMeta> = Object.fromEntries(
  JOB_HUBS.map((j) => [j.slug, j])
);
