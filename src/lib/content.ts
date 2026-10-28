import {
  getCaseStudies as getNotionCaseStudies,
  getPageContent,
  getPlaybooks as getNotionPlaybooks,
  getToolReviews as getNotionToolReviews,
  type CaseStudy,
  type CmsContentItem,
  type CmsSection,
  type Lang,
  type Playbook,
  type ToolReview,
} from './notion';
import { supabaseAdmin, getSupabaseUrl } from './supabase';
import { isWithheld } from './content-policy';
import { curatedDocuments } from './curated-content';

export interface ContentDocument<T extends CmsContentItem> {
  item: T;
  bodyHtml: string;
}

interface CmsRow {
  notion_page_id: string;
  payload: Record<string, unknown>;
  body_html?: string;
}

const fallbackLists = {
  tools: getNotionToolReviews,
  cases: getNotionCaseStudies,
  playbooks: getNotionPlaybooks,
} satisfies Record<CmsSection, (lang: Lang) => Promise<CmsContentItem[]>>;

function hydrateItem<T extends CmsContentItem>(row: CmsRow): T {
  return {
    ...row.payload,
    id: row.notion_page_id,
  } as T;
}

async function fallbackList<T extends CmsContentItem>(
  section: CmsSection,
  lang: Lang,
): Promise<T[]> {
  const items = await fallbackLists[section](lang);
  return items.filter((item) => !isWithheld(section, item.slug)) as T[];
}

async function listPublishedContent<T extends CmsContentItem>(
  section: CmsSection,
  lang: Lang,
): Promise<T[]> {
  try {
    const { data, error } = await supabaseAdmin()
      .from('cms_content')
      .select('notion_page_id, payload')
      .eq('section', section)
      .eq('lang', lang)
      .eq('status', 'published')
      .order('featured', { ascending: false })
      .order('published_at', { ascending: false, nullsFirst: false })
      .order('created_at', { ascending: false });

    if (error) throw error;
    return ((data || []) as CmsRow[]).map((row) => hydrateItem<T>(row))
      .filter((item) => !isWithheld(section, item.slug));
  } catch (error: any) {
    console.warn(`[content] Supabase list unavailable (${section}/${lang}):`, error?.message || error);
  }

  // A configured publishing store is authoritative, even during an outage.
  if (getSupabaseUrl()) return [];
  return fallbackList<T>(section, lang);
}

async function getPublishedContentBySlug<T extends CmsContentItem>(
  section: CmsSection,
  lang: Lang,
  slug: string,
): Promise<ContentDocument<T> | null> {
  if (isWithheld(section, slug)) return null;
  try {
    const { data, error } = await supabaseAdmin()
      .from('cms_content')
      .select('notion_page_id, payload, body_html')
      .eq('section', section)
      .eq('lang', lang)
      .eq('slug', slug)
      .eq('status', 'published')
      .maybeSingle();

    if (error) throw error;
    if (data) {
      const row = data as CmsRow;
      return {
        item: hydrateItem<T>(row),
        bodyHtml: row.body_html || '',
      };
    }
  } catch (error: any) {
    console.warn(`[content] Supabase detail unavailable (${section}/${lang}/${slug}):`, error?.message || error);
  }

  if (getSupabaseUrl()) return null;
  const items = await fallbackList<T>(section, lang);
  const item = items.find((candidate) => candidate.slug === slug);
  if (!item) return null;
  return {
    item,
    bodyHtml: await getPageContent(item.id),
  };
}

async function listWithReviewed<T extends CmsContentItem>(section: CmsSection, lang: Lang): Promise<T[]> {
  const reviewed = (await curatedDocuments(section, lang)).map((doc) => doc.item as T);
  const cms = await listPublishedContent<T>(section, lang);
  const slugs = new Set(reviewed.map((item) => item.slug));
  return [...reviewed, ...cms.filter((item) => !slugs.has(item.slug))];
}

async function getWithReviewed<T extends CmsContentItem>(section: CmsSection, lang: Lang, slug: string): Promise<ContentDocument<T> | null> {
  if (isWithheld(section, slug)) return null;
  const reviewed = (await curatedDocuments(section, lang)).find((doc) => doc.item.slug === slug);
  if (reviewed) return reviewed as ContentDocument<T>;
  return getPublishedContentBySlug<T>(section, lang, slug);
}

export function listToolReviews(lang: Lang = 'en'): Promise<ToolReview[]> {
  return listWithReviewed<ToolReview>('tools', lang);
}
export function listCaseStudies(lang: Lang = 'en'): Promise<CaseStudy[]> {
  return listWithReviewed<CaseStudy>('cases', lang);
}
export function listPlaybooks(lang: Lang = 'en'): Promise<Playbook[]> {
  return listWithReviewed<Playbook>('playbooks', lang);
}
export function getToolReviewBySlug(slug: string, lang: Lang): Promise<ContentDocument<ToolReview> | null> {
  return getWithReviewed<ToolReview>('tools', lang, slug);
}
export function getCaseStudyBySlug(slug: string, lang: Lang): Promise<ContentDocument<CaseStudy> | null> {
  return getWithReviewed<CaseStudy>('cases', lang, slug);
}
export function getPlaybookBySlug(slug: string, lang: Lang): Promise<ContentDocument<Playbook> | null> {
  return getWithReviewed<Playbook>('playbooks', lang, slug);
}
