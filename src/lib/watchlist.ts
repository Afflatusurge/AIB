import { listWatchedSources } from '../config/news-sources';
import { toolSlugForBrief } from './watchlist-match';
export { toolSlugForBrief };
import { WATCH_CATEGORIES, WATCH_TOOLS, type WatchCategory } from '../config/watchlist';
import { getServiceRoleKey, listPublishedBriefs, supabaseAdmin, type BriefView, type Lang } from './supabase';

export interface WatchTool {
  slug: string;
  name: string;
  products: string[];
  category: WatchCategory;
  blurb: string;
  homepage: string;
  newsroom: string;
  lastCheckedAt: string | null;
  latestBrief: BriefView | null;
  briefCount: number;
}

export interface WatchlistData {
  tools: WatchTool[];
  groups: { id: WatchCategory; label: string; tools: WatchTool[] }[];
  recent: (BriefView & { toolSlug: string; toolName: string })[];
  lastCheckedAt: string | null;
}

async function loadMonitorStatus(): Promise<Map<string, string | null>> {
  const status = new Map<string, string | null>();
  // Monitoring timestamps live behind RLS; skip quietly when the server key
  // is not configured (e.g. local preview).
  if (!getServiceRoleKey()) return status;
  try {
    const { data, error } = await supabaseAdmin()
      .from('news_sources')
      .select('slug, last_success_at')
      .eq('enabled', true);
    if (error) throw error;
    for (const row of data || []) status.set(row.slug, row.last_success_at);
  } catch (error) {
    console.error('[watchlist] monitor status unavailable:', error);
  }
  return status;
}

export async function getWatchlist(lang: Lang, briefs?: BriefView[]): Promise<WatchlistData> {
  const [allBriefs, status] = await Promise.all([
    briefs ? Promise.resolve(briefs) : listPublishedBriefs(lang, 200),
    loadMonitorStatus(),
  ]);

  const byTool = new Map<string, BriefView[]>();
  const recent: WatchlistData['recent'] = [];
  const sources = listWatchedSources();
  const nameBySlug = new Map(sources.map((s) => [s.slug, s.name]));

  for (const brief of allBriefs) {
    const slug = toolSlugForBrief(brief);
    if (!slug) continue;
    if (!byTool.has(slug)) byTool.set(slug, []);
    byTool.get(slug)!.push(brief);
    recent.push({ ...brief, toolSlug: slug, toolName: nameBySlug.get(slug) || slug });
  }

  const tools: WatchTool[] = sources
    .filter((source) => WATCH_TOOLS[source.slug])
    .map((source) => {
      const meta = WATCH_TOOLS[source.slug];
      const list = byTool.get(source.slug) || [];
      return {
        slug: source.slug,
        name: source.name,
        products: source.products || [],
        category: meta.category,
        blurb: meta.blurb[lang],
        homepage: meta.homepage,
        newsroom: source.pageUrl && !/\.xml($|\?)/.test(source.pageUrl) ? source.pageUrl : meta.homepage,
        lastCheckedAt: status.get(source.slug) ?? null,
        latestBrief: list[0] || null,
        briefCount: list.length,
      };
    });

  const groups = WATCH_CATEGORIES.map((category) => ({
    id: category.id,
    label: category.label[lang],
    tools: tools
      .filter((tool) => tool.category === category.id)
      .sort((a, b) => (b.latestBrief?.date || '').localeCompare(a.latestBrief?.date || '')),
  })).filter((group) => group.tools.length > 0);

  const checked = tools.map((t) => t.lastCheckedAt).filter(Boolean) as string[];
  return {
    tools,
    groups,
    recent: recent.sort((a, b) => b.date.localeCompare(a.date)),
    lastCheckedAt: checked.sort().at(-1) || null,
  };
}
