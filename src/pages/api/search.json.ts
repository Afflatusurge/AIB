import type { APIRoute } from 'astro';
import { DEPARTMENTS } from '../../data/departments';
import { JOB_HUBS } from '../../data/jobs';
import { TOOLS } from '../../data/tools';
import { getAllUseCases, getUseCaseSlug } from '../../lib/use-cases';

export const prerender = true;

export const GET: APIRoute = async () => {
  const useCases = await getAllUseCases();

  const items = [
    ...useCases.map((entry) => ({
      type: 'Workflow',
      title: entry.data.title,
      subtitle: `${entry.data.impactMetric} · ${entry.data.tagline}`,
      url: `/use-cases/${getUseCaseSlug(entry)}/`,
      keywords: [
        entry.data.department,
        entry.data.jobSlug,
        entry.data.readiness,
        ...entry.data.tools,
        entry.data.before.summary,
        entry.data.after.summary,
      ].join(' '),
    })),
    ...TOOLS.map((tool) => ({
      type: 'Tool',
      title: tool.name,
      subtitle: tool.blurb,
      url: `/tools/${tool.slug}/`,
      keywords: [tool.category, tool.bestFor, ...tool.products].join(' '),
    })),
    ...DEPARTMENTS.map((dept) => ({
      type: 'Department',
      title: `AI Workflows for ${dept.name}`,
      subtitle: dept.tagline,
      url: `/workflows/${dept.id}/`,
      keywords: `${dept.id} ${dept.name} ${dept.description}`,
    })),
    ...JOB_HUBS.map((job) => ({
      type: 'Job Guide',
      title: job.question,
      subtitle: job.description,
      url: `/jobs/${job.slug}/`,
      keywords: `${job.slug} ${job.title} ${job.department}`,
    })),
    {
      type: 'Utility',
      title: 'AI Workflow ROI & Stack Cost Calculator',
      subtitle: 'Estimate realistic net monthly savings, QA overhead, and payback period.',
      url: '/calculator/',
      keywords: 'roi calculator cost savings payback hours automation',
    },
  ];

  return new Response(JSON.stringify(items), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
};
