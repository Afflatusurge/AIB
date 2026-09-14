// Quality gate for Daily Briefs.
//
// Philosophy: "Signal, not noise" — a brief with no verifiable entity, a
// fabricated source URL, or a recycled headline hurts trust more than an
// empty day. When in doubt, DROP the brief. Publishing fewer briefs is
// always acceptable; publishing hollow ones is not.
//
// Three layers:
//   1. checkBriefContent()  — sync heuristics: vague/template headlines,
//      missing verifiable entities (proper nouns / numbers), bad URLs.
//   2. isNearDuplicateTitle() — cross-day dedupe against recently
//      published titles (token-overlap similarity, not exact match).
//   3. verifySourceUrl()    — async liveness probe of the source link.
//      Fabricated URLs (the classic failure mode of search-preview models)
//      almost always 404. We fail CLOSED on 404/410 and DNS errors, and
//      fail OPEN on timeouts / bot-blocking (403/429) so flaky networks
//      don't zero out a good run.

import type { StructuredBrief } from './openai-brief.ts';
import { findNewsSourceByUrl } from '../config/news-sources.ts';

export interface QualityVerdict {
  ok: boolean;
  reasons: string[];
}

// ── 1. Content heuristics ────────────────────────────────────

// Headlines that describe a *category of event* instead of an event.
// These are the template-fallback patterns observed in production
// ("Major AI Tool Providers Announce Pricing Changes…", "Recent AI
// Research Offers Practical Solutions…").
const VAGUE_TITLE_PATTERNS: RegExp[] = [
  /\b(major|several|various|multiple|leading|top|key)\s+(ai\s+)?(tool\s+)?(providers?|companies|firms|players|startups|vendors|labs)\b/i,
  /\brecent\s+(ai\s+)?(research|studies|developments?|advances?)\b/i,
  /\b(ai\s+)?(industry|market|sector)\s+(sees|continues|experiences|shows)\b/i,
  /\bpractical\s+solutions?\s+for\b/i,
  /\bnew\s+ai\s+tools?\s+(emerge|arrive|launch)\b/i,
  /\bai\s+(landscape|ecosystem)\b/i,
];

const ROLE_SENSITIVE_PATTERN =
  /\b(attack(?:ed|s|ing)?|hack(?:ed|s|ing)?|breach(?:ed|es|ing)?|sue[ds]?|lawsuit|acquir(?:e|ed|es|ing)|buy(?:s|ing)?|bought|ban(?:ned|s|ning)?|fine[ds]?|investigat(?:e|ed|es|ing|ion))\b/i;

const META_EDITORIAL_PATTERNS: RegExp[] = [
  /\b(?:first|we must|it is important to|this needs to)\s+(?:clarify|make clear|point out)\b/i,
  /(?:先|首先).{0,6}(?:说清楚|讲清楚|澄清|厘清)/,
  /必须.{0,6}(?:说清楚|讲清楚|澄清|厘清)/,
  /需要指出的是/,
  /まず.{0,10}(?:明確に|整理して|確認して)/,
  /明確にしておく必要/,
];

// Placeholder / unusable source hosts.
const BANNED_HOSTS = new Set([
  'example.com', 'example.org', 'example.net', 'localhost',
  'test.com', 'placeholder.com', 'source.com', 'news.com',
]);

// Words that look like proper nouns but aren't verifiable entities.
const ENTITY_STOPWORDS = new Set([
  'ai', 'the', 'a', 'an', 'new', 'major', 'recent', 'this', 'that',
  'for', 'and', 'with', 'from', 'into', 'how', 'why', 'what', 'when',
  'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday',
  'january', 'february', 'march', 'april', 'may', 'june', 'july',
  'august', 'september', 'october', 'november', 'december',
  'tool', 'tools', 'model', 'models', 'agent', 'agents', 'api', 'apis',
  'llm', 'llms', 'gpu', 'gpus', 'startup', 'startups', 'research',
  'pricing', 'update', 'updates', 'launch', 'launches', 'report',
  'developers', 'builders', 'solopreneurs', 'business', 'week', 'today',
]);

/**
 * Does the text contain at least one verifiable entity?
 * Accepts: a number ($20, 40%, 128k, v2.5, 2026) or a proper-noun-ish
 * token (Capitalized / CamelCase / ALL-CAPS ≥2 chars) outside the stopword list.
 */
export function hasVerifiableEntity(text: string): boolean {
  if (!text) return false;

  // Concrete numbers: prices, percentages, versions, quantities.
  if (/(\$|€|¥|£)\s?\d/.test(text)) return true;
  if (/\d+(\.\d+)?\s?(%|percent|million|billion|k\b|x\b)/i.test(text)) return true;
  if (/\bv?\d+(\.\d+)+\b/.test(text)) return true; // versions like 2.5 / v4.1

  // Proper-noun-ish tokens: CamelCase (OpenAI, DeepSeek), ALL CAPS (AWS),
  // or Capitalized words that survive the stopword filter.
  const tokens = text.split(/[^A-Za-z0-9$%.]+/).filter(Boolean);
  for (const tok of tokens) {
    const lower = tok.toLowerCase().replace(/[.,;:!?]+$/, '');
    if (ENTITY_STOPWORDS.has(lower)) continue;
    if (/^[A-Z][a-z]+[A-Z]/.test(tok)) return true;               // CamelCase
    if (/^[A-Z]{2,6}$/.test(tok) && lower !== 'ai') return true;  // acronym
    if (/^[A-Z][a-z]{2,}$/.test(tok)) return true;                // Capitalized
  }
  return false;
}

/** Structural sanity of the claimed source URL (no network). */
export function isPlausibleSourceUrl(url: string): boolean {
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return false;
  }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return false;
  const host = u.hostname.toLowerCase().replace(/^www\./, '');
  if (!host.includes('.')) return false;
  if (BANNED_HOSTS.has(host)) return false;
  return true;
}

export function checkBriefContent(brief: StructuredBrief): QualityVerdict {
  const reasons: string[] = [];
  const title = brief.en?.title || '';
  const snippet = brief.en?.snippet || '';
  const bodyText = (brief.en?.body_html || '').replace(/<[^>]+>/g, ' ');
  const factSheet = brief.fact_sheet;

  if (brief.fact_check_status !== 'verified') {
    reasons.push(`fact check status is ${brief.fact_check_status || 'missing'}`);
  }
  if (brief.quality_flags?.length) {
    reasons.push(...brief.quality_flags.map((flag) => `fact check: ${flag}`));
  }
  if (brief.originality_check?.status !== 'verified') {
    reasons.push(
      `originality check status is ${brief.originality_check?.status || 'missing'}`
    );
  }
  if (brief.originality_check?.flags?.length) {
    reasons.push(
      ...brief.originality_check.flags.map((flag) => `originality: ${flag}`)
    );
  }
  if (!factSheet?.actor || !factSheet?.action || !factSheet?.target) {
    reasons.push('fact sheet missing actor/action/target');
  } else {
    const actor = normalizeRole(factSheet.actor);
    const target = normalizeRole(factSheet.target);
    if (actor && target && actor === target) {
      reasons.push('fact sheet actor and target collapse to the same entity');
    }
    for (const lang of ['en', 'zh', 'ja'] as const) {
      const text = `${brief[lang]?.title || ''} ${brief[lang]?.snippet || ''} ${brief[lang]?.what_happened || ''}`;
      const actorAnchor = entityAnchor(factSheet.actor);
      const targetAnchor = entityAnchor(factSheet.target);
      if (actorAnchor && !text.toLowerCase().includes(actorAnchor)) {
        reasons.push(`${lang} summary omits actor anchor "${actorAnchor}"`);
      }
      if (targetAnchor && !text.toLowerCase().includes(targetAnchor)) {
        reasons.push(`${lang} summary omits target anchor "${targetAnchor}"`);
      }
      if ((brief[lang]?.key_facts || []).length < 2) {
        reasons.push(`${lang} key facts are missing or too sparse`);
      }
    }
  }
  if (
    ROLE_SENSITIVE_PATTERN.test(`${title} ${snippet} ${factSheet?.action || ''}`) &&
    brief.source_depth !== 'full_text'
  ) {
    reasons.push('role-sensitive event requires a full source text pack');
  }
  for (const lang of ['en', 'zh', 'ja'] as const) {
    const editorialText = [
      brief[lang]?.commentary || '',
      brief[lang]?.body_html || '',
    ].join(' ').replace(/<[^>]+>/g, ' ');
    if (META_EDITORIAL_PATTERNS.some((pattern) => pattern.test(editorialText))) {
      reasons.push(`${lang} uses meta-editorial framing instead of stating the fact directly`);
    }
  }

  for (const pattern of VAGUE_TITLE_PATTERNS) {
    if (pattern.test(title)) {
      reasons.push(`vague/template headline (matched ${pattern})`);
      break;
    }
  }

  // The headline OR the snippet must name something checkable; the body
  // must too (a specific headline with a hollow body is still hollow).
  if (!hasVerifiableEntity(`${title} ${snippet}`)) {
    reasons.push('no verifiable entity (company/product/number) in title+snippet');
  }
  if (bodyText.trim() && !hasVerifiableEntity(bodyText)) {
    reasons.push('no verifiable entity in body');
  }

  if (!isPlausibleSourceUrl(brief.source_url)) {
    reasons.push(`implausible source_url: ${brief.source_url}`);
  } else {
    const policy = findNewsSourceByUrl(brief.source_url);
    if (!policy) {
      reasons.push('unapproved source domain');
    } else if (!policy.allowDiscovery || policy.reliability === 'blocked') {
      reasons.push(`source blocked by policy: ${policy.slug}`);
    } else if (policy.reliability === 'C' || policy.kind === 'vendor_marketing') {
      reasons.push(`source requires rejection or manual approval: ${policy.slug}`);
    }
  }

  const publishedAt = new Date(brief.published_at);
  if (Number.isNaN(publishedAt.getTime())) {
    reasons.push('missing or invalid exact source publication date');
  } else if (publishedAt.getTime() > Date.now() + 6 * 60 * 60 * 1000) {
    reasons.push('source publication date is implausibly in the future');
  }

  return { ok: reasons.length === 0, reasons };
}

function normalizeRole(value: string): string {
  return value
    .toLowerCase()
    .replace(/\b(models?|agents?|systems?|platform|infrastructure|company|team)\b/g, ' ')
    .replace(/[^a-z0-9\u3400-\u9fff]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function entityAnchor(value: string): string {
  const tokens = value
    .split(/[^A-Za-z0-9.-]+/)
    .map((token) => token.trim())
    .filter(Boolean)
    .filter((token) => !/^(the|a|an|model|models|agent|agents|system|systems|company|team|infrastructure)$/i.test(token));
  if (tokens.length === 0) return '';
  return tokens.slice(0, 2).join(' ').toLowerCase();
}

// ── 2. Cross-day title dedupe ────────────────────────────────

function titleTokens(title: string): Set<string> {
  return new Set(
    title
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length > 2 && !ENTITY_STOPWORDS.has(w))
  );
}

/** Jaccard similarity of significant title tokens. */
export function titleSimilarity(a: string, b: string): number {
  const ta = titleTokens(a);
  const tb = titleTokens(b);
  if (ta.size === 0 || tb.size === 0) return 0;
  let inter = 0;
  for (const w of ta) if (tb.has(w)) inter++;
  return inter / (ta.size + tb.size - inter);
}

export function isNearDuplicateTitle(
  title: string,
  recentTitles: string[],
  threshold = 0.6
): string | null {
  for (const prev of recentTitles) {
    if (titleSimilarity(title, prev) >= threshold) return prev;
  }
  return null;
}

// ── 3. Source URL liveness ───────────────────────────────────

/**
 * Probe the source URL. Returns { ok, status } where ok=false means
 * "confidently dead" (404/410, unresolvable host). Bot walls (403/429),
 * method rejections (405) and timeouts count as ok — we only want to
 * catch fabricated links, not fight WAFs.
 */
export async function verifySourceUrl(
  url: string,
  timeoutMs = 6000
): Promise<{ ok: boolean; status?: number; error?: string }> {
  if (!isPlausibleSourceUrl(url)) return { ok: false, error: 'implausible url' };

  const probe = async (method: 'HEAD' | 'GET') => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      return await fetch(url, {
        method,
        redirect: 'follow',
        signal: controller.signal,
        headers: {
          'User-Agent':
            'Mozilla/5.0 (compatible; AIandBusinessBot/1.0; +https://aiandbusiness.com)',
          Accept: 'text/html,application/xhtml+xml,*/*;q=0.8',
        },
      });
    } finally {
      clearTimeout(timer);
    }
  };

  try {
    let resp = await probe('HEAD');
    // Some servers reject HEAD outright — retry once with GET.
    if (resp.status === 405 || resp.status === 501) resp = await probe('GET');

    if (resp.status === 404 || resp.status === 410) {
      return { ok: false, status: resp.status };
    }
    return { ok: true, status: resp.status };
  } catch (err: any) {
    const msg = String(err?.message || err);
    // AbortError / generic network flake → fail open (don't punish slow sites).
    if (/abort/i.test(msg)) return { ok: true, error: 'timeout (fail-open)' };
    // DNS failure → the host doesn't exist → confidently dead.
    if (/ENOTFOUND|EAI_AGAIN|getaddrinfo/i.test(msg)) return { ok: false, error: msg };
    return { ok: true, error: `${msg} (fail-open)` };
  }
}

// ── Combined gate ────────────────────────────────────────────

export interface GateResult {
  brief: StructuredBrief;
  ok: boolean;
  reasons: string[];
}

export async function runQualityGate(
  briefs: StructuredBrief[],
  recentTitles: string[]
): Promise<GateResult[]> {
  const results: GateResult[] = [];
  const acceptedTitles: string[] = [];

  for (const brief of briefs) {
    const reasons: string[] = [];

    const content = checkBriefContent(brief);
    reasons.push(...content.reasons);

    const dupOf = isNearDuplicateTitle(
      brief.en?.title || '',
      [...recentTitles, ...acceptedTitles]
    );
    if (dupOf) reasons.push(`near-duplicate of recent title: "${dupOf}"`);

    // Only spend a network round-trip if the cheap checks passed.
    if (reasons.length === 0) {
      const live = await verifySourceUrl(brief.source_url);
      if (!live.ok) {
        reasons.push(
          `source_url dead (status=${live.status ?? 'n/a'}${live.error ? `, ${live.error}` : ''}): ${brief.source_url}`
        );
      }
    }

    const ok = reasons.length === 0;
    if (ok) acceptedTitles.push(brief.en?.title || '');
    results.push({ brief, ok, reasons });
  }

  return results;
}
