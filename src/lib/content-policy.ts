// Editorial decisions apply to every language and every read path, including
// the sitemap. Keep original CMS records intact while evidence is investigated.
export const withheldContent = new Map([
  ['cases/ai-education-course-creator', 'Missing attributable source and inconsistent revenue/hour calculation; reviewed 2026-09-14.'],
]);

export interface EditorialEvidence {
  sourceUrl?: string;
  sourceName?: string;
  evidenceType?: string;
  reviewedAt?: string;
  methodologyUrl?: string;
  reviewer?: string;
}

export function isHttpUrl(value?: string): boolean {
  try { return ['https:', 'http:'].includes(new URL(value || '').protocol); }
  catch { return false; }
}

export function isWithheld(section: string, slug: string): boolean {
  return withheldContent.has(`${section}/${slug}`);
}

export function canFeature(item: EditorialEvidence): boolean {
  return !!item.reviewedAt && !!item.reviewer && isHttpUrl(item.sourceUrl);
}

export function hasSupportedRating(item: EditorialEvidence & { rating?: number }): boolean {
  return item.evidenceType === 'hands-on' && canFeature(item) &&
    isHttpUrl(item.methodologyUrl) && Number.isFinite(item.rating) &&
    Number(item.rating) >= 0 && Number(item.rating) <= 5;
}
