import type { CmsContentItem, CmsSection, Lang } from './notion';

interface ArticleModule {
  frontmatter: Record<string, unknown>;
  compiledContent: () => Promise<string> | string;
}

// Reviewed, version-controlled articles. Notion remains the source for existing
// entries. These articles have distinct slugs and cannot revive a CMS draft.
const modules = import.meta.glob<ArticleModule>('../content/reviewed/*/*.md', { eager: true });

export async function curatedDocuments(section: CmsSection, lang: Lang) {
  return Promise.all(Object.values(modules)
    .filter(({ frontmatter: m }) => m.section === section && m.lang === lang && m.status === 'published')
    .map(async (article) => ({
      item: {
        rating: 0, pricing: '', category: '', url: '', industry: '', revenue: '', tags: '',
        outcome: '', bestFor: '', useWhen: '',
        ...article.frontmatter,
        id: `reviewed:${section}:${lang}:${article.frontmatter.slug}`,
      } as unknown as CmsContentItem,
      bodyHtml: await article.compiledContent(),
    })));
}
