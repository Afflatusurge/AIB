import { findNewsSourceByUrl, listWatchedSources } from '../config/news-sources.ts';

interface BriefLike {
  sourceUrl: string;
  title: string;
}

const GENERIC_TERMS = new Set([
  'Agent', 'Avatar', 'Video Agent', 'Frames', 'Canvas', 'Magic Fill', 'Dubbing', 'Scribe',
  'Uni', 'Ray', 'Gen', 'Doubao', 'CUDA', 'Rubin', 'Blackwell', 'Meta AI', 'Z.ai',
]);

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const NAME_MATCHERS = listWatchedSources().map((source) => {
  const terms = [source.name, source.entity, ...(source.products || [])]
    .filter((term): term is string => !!term && term.length >= 4 && !GENERIC_TERMS.has(term))
    .flatMap((term) => term.split(' / '));
  const pattern = new RegExp(`(^|[^A-Za-z0-9])(${terms.map(escapeRegExp).join('|')})([^A-Za-z0-9]|$)`);
  return { slug: source.slug, pattern };
});

/**
 * Map a brief to a watched tool: first by the official domain that published
 * the source, then by a case-sensitive product/company name in the title.
 */
export function toolSlugForBrief(brief: BriefLike): string | null {
  if (brief.sourceUrl) {
    const source = findNewsSourceByUrl(brief.sourceUrl);
    if (source?.mustWatch) return source.slug;
  }
  const title = brief.title || '';
  return NAME_MATCHERS.find((matcher) => matcher.pattern.test(title))?.slug || null;
}

