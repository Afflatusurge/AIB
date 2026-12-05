import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const mediaItemSchema = z.object({
  type: z.enum(['image', 'video']),
  src: z.string().min(1),
  alt: z.string().min(4),
  caption: z.string().optional(),
  poster: z.string().optional(),
});

const workflowStepSchema = z.object({
  label: z.string().min(2),
  detail: z.string().min(4),
  tool: z.string().optional(),
});

const useCases = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/use-cases' }),
  schema: z.object({
    title: z.string().min(12).max(120),
    tagline: z.string().min(20).max(220),
    department: z.enum([
      'marketing',
      'sales',
      'support',
      'operations',
      'finance',
      'engineering',
    ]),
    jobSlug: z.string().min(3),
    readiness: z.enum(['ready_today', 'needs_setup', 'experimental']),
    teamSize: z.enum(['solo', 'small_team', 'smb']),
    tools: z.array(z.string().min(2)).min(1).max(6),
    impactMetric: z.string().min(4).max(70),
    estimatedMonthlyCost: z.string().min(2).max(60),
    setupTime: z.string().min(2).max(40),
    before: z.object({
      summary: z.string().min(12).max(200),
      timeOrCost: z.string().min(3).max(60),
      steps: z.array(z.string().min(3)).min(2).max(4),
    }),
    after: z.object({
      summary: z.string().min(12).max(200),
      timeOrCost: z.string().min(3).max(60),
      steps: z.array(workflowStepSchema).min(2).max(5),
    }),
    caveats: z.array(z.string().min(12)).min(1).max(4),
    promptTitle: z.string().min(6).max(100),
    promptTemplate: z.string().min(40),
    sourceName: z.string().min(2),
    sourceUrl: z.string().url(),
    sourceType: z.enum([
      'official_docs',
      'official_case',
      'engineering_blog',
      'hackernews',
      'reddit',
      'x_post',
      'community',
    ]),
    publishedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    updatedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    featured: z.boolean().default(false),
    media: z.array(mediaItemSchema).default([]),
    videoHook: z.string().optional(),
  }),
});

export const collections = {
  'use-cases': useCases,
};
