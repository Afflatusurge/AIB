import type { APIRoute } from 'astro';
import { listPublishedBriefs, type Lang } from '../lib/supabase';

const SITE_URL = (import.meta.env.SITE_URL || 'https://aiandbusiness.com').replace(/\/+$/, '');
export const prerender = false;

const META: Record<Lang, { title: string; description: string; language: string }> = {
  en: { title: 'AIandBusiness Daily Brief', description: 'A free daily AI brief for solo builders. A few updates a day that matter, each linked to its source.', language: 'en-us' },
  zh: { title: 'AIandBusiness 每日简报', description: '免费的每日 AI 简报：每天只挑几条真正影响一人公司的更新，每条附原始来源。', language: 'zh-cn' },
  ja: { title: 'AIandBusiness デイリーブリーフ', description: 'ソロビルダー向けの無料デイリーAIブリーフ。一次ソース付き。', language: 'ja' },
};

export const GET: APIRoute = async ({ url }) => {
  const param = url.searchParams.get('lang');
  const lang: Lang = param === 'zh' || param === 'ja' ? param : 'en';
  const meta = META[lang];
  const dailyBriefs = await listPublishedBriefs(lang, 60);

  const allContent = dailyBriefs.map((brief) => ({
    title: brief.title,
    description: [brief.snippet, brief.whyItMatters].filter(Boolean).join(' — '),
    link: `${SITE_URL}/${lang}/daily/${brief.slug || brief.id}/`,
    pubDate: new Date(brief.date),
    category: brief.category || 'Daily Brief',
  }));

  const rssContent = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:content="http://purl.org/rss/1.0/modules/content/">
  <channel>
    <title>${escapeXml(meta.title)}</title>
    <link>${SITE_URL}/${lang}/daily/</link>
    <description>${escapeXml(meta.description)}</description>
    <language>${meta.language}</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
    <image>
      <url>${SITE_URL}/icon-512.png</url>
      <title>${escapeXml(meta.title)}</title>
      <link>${SITE_URL}/${lang}/</link>
    </image>
    ${allContent
      .map(
        (item) => `
    <item>
      <title>${escapeXml(item.title)}</title>
      <description>${escapeXml(item.description)}</description>
      <link>${item.link}</link>
      <guid isPermaLink="true">${item.link}</guid>
      <pubDate>${item.pubDate.toUTCString()}</pubDate>
      <category>${escapeXml(item.category)}</category>
    </item>
    `
      )
      .join('')}
  </channel>
</rss>`;

  return new Response(rssContent, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=3600',
    },
  });
};

function escapeXml(str: string): string {
  if (!str) return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}
