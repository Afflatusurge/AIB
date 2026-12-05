import { getCollection, type CollectionEntry } from 'astro:content';

export type UseCaseEntry = CollectionEntry<'use-cases'>;

export const READINESS_META = {
  ready_today: {
    label: 'Ready Today',
    shortLabel: 'Ready Today',
    description: 'Works reliably right now with standard subscriptions and minimal configuration.',
    tone: 'emerald',
  },
  needs_setup: {
    label: 'Needs Setup',
    shortLabel: 'Needs Setup',
    description: 'Strong real-world results, but requires API keys, webhooks, or an initial workflow build.',
    tone: 'amber',
  },
  experimental: {
    label: 'Experimental',
    shortLabel: 'Experimental',
    description: 'Promising early pattern that still needs human review before trusting on critical work.',
    tone: 'slate',
  },
} as const;

export const TEAM_SIZE_LABEL = {
  solo: 'Solo Founder',
  small_team: 'Small Team (2–15)',
  smb: 'SMB (15–100)',
} as const;

export const SOURCE_TYPE_LABEL = {
  official_docs: 'Official Docs',
  official_case: 'Official Case Study',
  engineering_blog: 'Engineering Blog',
  hackernews: 'Hacker News',
  reddit: 'Reddit Community',
  x_post: 'X / Practitioner Post',
  community: 'Community Submission',
} as const;

export async function getAllUseCases(): Promise<UseCaseEntry[]> {
  const entries = await getCollection('use-cases');
  return entries.sort((a, b) => {
    if (a.data.featured !== b.data.featured) return a.data.featured ? -1 : 1;
    return b.data.publishedAt.localeCompare(a.data.publishedAt);
  });
}

export function getUseCaseSlug(entry: UseCaseEntry): string {
  return entry.id.replace(/\.md$/, '');
}
