import type { APIRoute } from 'astro';
import { getAllUseCases, getUseCaseSlug } from '../lib/use-cases';

export const prerender = true;

const SITE_URL = (import.meta.env.SITE_URL || 'https://aiandbusiness.com').replace(/\/+$/, '');

function escapeXml(str: string): string {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export const GET: APIRoute = async () => {
  const useCases = await getAllUseCases();

  const rss = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>AIandBusiness — Verified AI Business Workflows</title>
    <link>${SITE_URL}/</link>
    <description>An independent, free library of real AI business workflows, Before/Now breakdowns, caveats, and copy-ready prompts. Zero ads, zero affiliate links.</description>
    <language>en-us</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
    ${useCases
      .map((entry) => {
        const slug = getUseCaseSlug(entry);
        const link = `${SITE_URL}/use-cases/${slug}/`;
        const desc = `${entry.data.tagline} — Impact: ${entry.data.impactMetric}. Before: ${entry.data.before.timeOrCost} → Now: ${entry.data.after.timeOrCost}.`;
        return `
    <item>
      <title>${escapeXml(entry.data.title)}</title>
      <description>${escapeXml(desc)}</description>
      <link>${link}</link>
      <guid isPermaLink="true">${link}</guid>
      <pubDate>${new Date(`${entry.data.publishedAt}T12:00:00Z`).toUTCString()}</pubDate>
      <category>${escapeXml(entry.data.department)}</category>
    </item>`;
      })
      .join('')}
  </channel>
</rss>`;

  return new Response(rss, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
};
