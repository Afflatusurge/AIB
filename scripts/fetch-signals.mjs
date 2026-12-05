#!/usr/bin/env node
/**
 * Zero-API-cost local signal harvester for AIandBusiness.com 3.0
 *
 * Fetches fresh candidate business workflows and official tool releases from:
 *   1. Hacker News Algolia API (Show HN / practical AI workflow threads)
 *   2. Public Reddit JSON feeds (r/solopreneur, r/SaaS, r/AI_Agents, r/smallbusiness)
 *   3. Official AI tool RSS feeds (OpenAI, Google AI, Midjourney, NVIDIA)
 *
 * Output: inbox/signals-latest.json (ready for local oMLX / Hermes Agent / Claude Code / Gemini screening)
 */
import fs from 'node:fs';
import path from 'node:path';

const OUT_DIR = path.join(process.cwd(), 'inbox');
const OUT_FILE = path.join(OUT_DIR, 'signals-latest.json');

async function fetchJson(url) {
  const res = await fetch(url, {
    headers: { 'User-Agent': 'AIandBusiness-SignalScout/3.0 (non-commercial research)' },
    signal: AbortSignal.timeout(12000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res.json();
}

async function fetchText(url) {
  const res = await fetch(url, {
    headers: { 'User-Agent': 'AIandBusiness-SignalScout/3.0 (non-commercial research)' },
    signal: AbortSignal.timeout(12000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res.text();
}

async function harvestHN() {
  const weekAgo = Math.floor(Date.now() / 1000) - 7 * 86400;
  const url = `https://hn.algolia.com/api/v1/search?query=AI+workflow+OR+agent+OR+Claude+Code&tags=story&numericFilters=created_at_i>${weekAgo},points>25&hitsPerPage=15`;
  const data = await fetchJson(url);
  return (data.hits || []).map((h) => ({
    source: 'hackernews',
    title: h.title,
    url: h.url || `https://news.ycombinator.com/item?id=${h.objectID}`,
    discussionUrl: `https://news.ycombinator.com/item?id=${h.objectID}`,
    score: h.points || 0,
    publishedAt: h.created_at,
  }));
}

async function harvestReddit() {
  const subs = ['AI_Agents', 'solopreneur', 'SaaS', 'smallbusiness'];
  const items = [];
  for (const sub of subs) {
    try {
      const data = await fetchJson(`https://www.reddit.com/r/${sub}/top.json?t=week&limit=8`);
      for (const child of data?.data?.children || []) {
        const p = child.data;
        if (!p || p.stickied || (p.ups || 0) < 15) continue;
        items.push({
          source: `reddit/r/${sub}`,
          title: p.title,
          url: `https://www.reddit.com${p.permalink}`,
          score: p.ups || 0,
          publishedAt: new Date((p.created_utc || 0) * 1000).toISOString(),
          excerpt: String(p.selftext || '').slice(0, 360),
        });
      }
    } catch (err) {
      console.warn(`[warn] reddit/r/${sub}: ${err.message}`);
    }
  }
  return items;
}

async function harvestOfficialRss() {
  const feeds = [
    { name: 'openai', url: 'https://openai.com/news/rss.xml' },
    { name: 'google-ai', url: 'https://blog.google/technology/ai/rss/' },
    { name: 'midjourney', url: 'https://updates.midjourney.com/rss/' },
    { name: 'nvidia', url: 'https://blogs.nvidia.com/feed/' },
  ];
  const items = [];
  for (const feed of feeds) {
    try {
      const xml = await fetchText(feed.url);
      const matches = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].slice(0, 5);
      for (const m of matches) {
        const block = m[1];
        const title = (block.match(/<title>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/title>/) || [])[1]?.trim() || '';
        const link = (block.match(/<link>([\s\S]*?)<\/link>/) || [])[1]?.trim() || '';
        const pubDate = (block.match(/<pubDate>([\s\S]*?)<\/pubDate>/) || [])[1]?.trim() || '';
        if (title && link) {
          items.push({ source: `official/${feed.name}`, title, url: link, publishedAt: pubDate });
        }
      }
    } catch (err) {
      console.warn(`[warn] rss/${feed.name}: ${err.message}`);
    }
  }
  return items;
}

async function main() {
  const [hn, reddit, rss] = await Promise.all([
    harvestHN().catch((e) => { console.warn('[warn] HN:', e.message); return []; }),
    harvestReddit(),
    harvestOfficialRss(),
  ]);

  const seen = new Set();
  const all = [...hn, ...reddit, ...rss].filter((item) => {
    if (!item.url || seen.has(item.url)) return false;
    seen.add(item.url);
    return true;
  });

  fs.mkdirSync(OUT_DIR, { recursive: true });
  fs.writeFileSync(
    OUT_FILE,
    JSON.stringify({ fetchedAt: new Date().toISOString(), count: all.length, candidates: all }, null, 2)
  );
  console.log(`✓ Saved ${all.length} free public signals → inbox/signals-latest.json`);
}

main();
