// Daily Brief generation — TWO-stage OpenAI pipeline.
//
//   Stage 1 (discovery) — gpt-4.1-mini, Responses API + web search
//     Uses built-in web search to surface 5-8 notable AI / AI-business
//     stories from the last 24 hours. Returns a compact JSON list of
//     { url, title, source_name, published_at, summary }.
//
//   Stage 2 (editor) — gpt-4.1, Chat Completions (json_schema strict)
//     Takes the stage-1 list and, per item, produces the full editorial
//     payload in EN / ZH / JA with category, impact, slug, snippet,
//     commentary, why_it_matters, body_html.
//
// Split rationale: search-preview models are cheap & fresh but mediocre
// writers; gpt-4.1 is a strong editor but has no browsing. Running them
// back-to-back plays to each one's strength.

export interface BriefKeyFact {
  value: string;
  label: string;
}

export interface BriefFactSheet {
  actor: string;
  action: string;
  target: string;
  context: string;
  evidence: string[];
  uncertainty: string;
}

export interface BriefOriginalityCheck {
  status: 'verified' | 'rejected' | 'unavailable';
  source_similarity: number;
  longest_source_match_words: number;
  flags: string[];
  method: 'english_6gram_source_overlap_v1';
}

export interface BriefLangBlock {
  title: string;
  snippet: string;         // 1 sentence (~180 chars max)
  commentary: string;      // 1-2 sentences, editor voice
  why_it_matters: string;  // 1-2 sentences
  what_happened: string;
  key_facts: BriefKeyFact[];
  action_now: string;
  watch_next: string;
  caveat: string;
  body_html: string;       // compact briefing article, 260-420 words
}

export type BriefCategory =
  | 'LLM' | 'Agent' | 'Business' | 'Coding'
  | 'Hardware' | 'Image' | 'Video' | 'Research' | 'Funding';

export type BriefImpact = 'major' | 'notable' | 'routine';

export interface StructuredBrief {
  source_url: string;
  source_name: string;
  published_at: string;   // ISO 8601
  category: BriefCategory;
  impact: BriefImpact;
  slug: string;
  candidate_id?: string;
  content_kind?: 'signal' | 'release' | 'deep_dive';
  source_kind?: string;
  source_reliability?: string;
  source_independent?: boolean;
  verification_status?: string;
  confidence?: string;
  quality_score?: number;
  event_type?: string;
  event_priority?: string;
  source_depth?: 'full_text' | 'summary_only';
  fact_sheet: BriefFactSheet;
  fact_check_status?: 'verified' | 'rejected' | 'unavailable';
  quality_flags?: string[];
  originality_check?: BriefOriginalityCheck;
  editor_model?: string;
  qa_model?: string;
  prompt_version?: string;
  en: BriefLangBlock;
  zh: BriefLangBlock;
  ja: BriefLangBlock;
}

export interface DiscoveredItem {
  url: string;
  title: string;
  source_name: string;
  published_at: string;
  summary: string;     // 2-4 sentence neutral summary, used by the editor
  source_text?: string;
  source_kind?: string;
  source_reliability?: string;
  source_independent?: boolean;
  event_type?: string;
  event_priority?: string;
}

export interface GenerateOptions {
  max?: number;                    // maximum number of briefs (1..12). Default 3.
  excludeUrls?: string[];
  excludeTitles?: string[];
}

export interface WatchedSourceSearch {
  name: string;
  domains: string[];
  products?: string[];
  max?: number;
  maxAgeHours?: number;
}

function env(name: string): string | undefined {
  return (globalThis as any)?.process?.env?.[name]
    ?? (import.meta as any)?.env?.[name];
}

// ─────────────────────────────────────────────────────────────
// Stage 1 — discovery (search preview model)
// ─────────────────────────────────────────────────────────────

const DISCOVERY_SYSTEM = `You are a news-scout for "AI and Business", a daily publication for independent builders and small-team founders.

Use the web search tool to find the most important AI / AI-business news from the last 24 hours. Focus on things that actually change what an indie builder could do this week: foundational model launches, pricing / access changes, new agent or coding tools, meaningful funding or acquisitions, credible research with near-term practical impact. Skip press-release filler, rumor posts, and minor point updates.

RULES
- Every item MUST have a real URL returned by the web search. Never fabricate URLs, titles, numbers, or quotes.
- Every item MUST name at least one specific company, product, or model (e.g. "OpenAI", "Claude", "Cursor") in its title, and its summary MUST contain at least one concrete fact (a price, a number, a version, a date, a named feature).
- NEVER write roundup-style or generic headlines such as "Major AI Tool Providers Announce Pricing Changes" or "Recent AI Research Offers Practical Solutions". One story = one named actor + one concrete event.
- If you cannot find enough qualifying stories, return FEWER items. An empty or short list is a valid, correct answer; padded generic items are not.
- Do not include template company names or placeholder entities such as XYZ, ABC, DEF, MNO, or JKL.
- Prefer primary sources (company blog, official announcement) over aggregators, and reputable press (Bloomberg, Reuters, Ars Technica, The Information, The Verge) over low-quality blogs.
- If you cannot find a credible source for a story, drop it.
- If an article is older than 48 hours, drop it even if it looks relevant.
- Keep summaries strictly factual — no opinion, no marketing adjectives.
- Make the event direction explicit in every summary: who acted, what they did, and who or what was affected. Never use an ambiguous phrase such as "the OpenAI attack" when it could mean either an attack by OpenAI or an attack on OpenAI.

OUTPUT FORMAT — CRITICAL
Your entire response must be a single JSON object and nothing else.
- No prose before or after.
- No markdown code fences.
- No headings, no commentary, no disclaimers.
- Your output is fed directly into JSON.parse(); any non-JSON text will break the pipeline.

Schema:
{
  "items": [
    {
      "url":          "https://...",
      "title":        "concise, accurate headline",
      "source_name":  "publisher name",
      "published_at": "exact ISO 8601 source publication timestamp",
      "summary":      "2-4 sentences, neutral, factual"
    }
  ]
}

If an exact publication date is unavailable, DROP the item. Never substitute today's date.
Keep each summary under ~500 characters. Do not add any extra fields.`;

function buildDiscoveryUser(opts: GenerateOptions): string {
  const target = Math.min(Math.max(opts.max ?? 3, 1), 12);
  const today = new Date().toISOString().slice(0, 10);
  const lines: string[] = [
    `Today is ${today} (UTC).`,
    `Find up to ${target} distinct stories from the last 24 hours that matter to solo operators / indie builders.`,
    `Return fewer items, including zero, when the source, exact publication date, or practical value is uncertain.`,
    `Use the web search tool aggressively — do NOT rely on prior knowledge.`,
  ];
  if (opts.excludeUrls?.length) {
    lines.push('', 'Already ingested — do NOT cover these URLs:', ...opts.excludeUrls.slice(0, 40).map(u => `- ${u}`));
  }
  if (opts.excludeTitles?.length) {
    lines.push('', 'Already covered headlines (avoid near-duplicates):', ...opts.excludeTitles.slice(0, 40).map(t => `- ${t}`));
  }
  return lines.join('\n');
}

async function runDiscoverySearch(userPrompt: string, label: string): Promise<DiscoveredItem[]> {
  const apiKey = env('OPENAI_API_KEY');
  if (!apiKey) throw new Error('OPENAI_API_KEY missing');
  const configured = env('OPENAI_SEARCH_MODEL');
  // Old deployment env values must not keep selecting retired search models.
  const model = !configured || /search-preview$/.test(configured) ? 'gpt-4.1-mini' : configured;
  const resp = await fetch('https://api.openai.com/v1/responses', {
    method: 'POST',
    signal: AbortSignal.timeout(60000),
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      tools: [{ type: 'web_search', search_context_size: 'low' }],
      tool_choice: 'required',
      max_tool_calls: 1,
      max_output_tokens: 3000,
      input: [
        { role: 'system', content: DISCOVERY_SYSTEM },
        { role: 'user', content: userPrompt },
      ],
    }),
  });
  if (!resp.ok) {
    const text = await resp.text();
    throw new Error(`[${label}] ${model} error ${resp.status}: ${text.slice(0, 600)}`);
  }
  const json: any = await resp.json();
  if (json.status !== 'completed') throw new Error(`[${label}] incomplete search response`);
  if (!json.output?.some((item: any) => item.type === 'web_search_call' && item.status === 'completed')) {
    throw new Error(`[${label}] search was not executed`);
  }
  console.info('[discovery] usage', { label, model, usage: json.usage });
  const raw = (json.output || []).flatMap((item: any) => item.content || [])
    .filter((part: any) => part.type === 'output_text').map((part: any) => part.text).join('');
  if (!raw) throw new Error(`[${label}] empty response`);
  const items = extractItems(raw);
  if (items === null) {
    throw new Error(`[${label}] non-JSON response: ${String(raw).slice(0, 400)}`);
  }
  return items.map(normalizeDiscovered).filter(Boolean) as DiscoveredItem[];
}

export async function discoverNews(opts: GenerateOptions = {}): Promise<DiscoveredItem[]> {
  return runDiscoverySearch(buildDiscoveryUser(opts), 'discover');
}

/**
 * Search fallback for a must-watch official source whose site blocks
 * server-side crawlers. Returned URLs are still restricted to the configured
 * official domains and pass through the normal date, URL, and quality gates.
 */
export async function discoverWatchedSource(
  source: WatchedSourceSearch
): Promise<DiscoveredItem[]> {
  const max = Math.min(Math.max(source.max ?? 6, 1), 12);
  const maxAgeHours = Math.min(Math.max(source.maxAgeHours ?? 72, 6), 168);
  const prompt = [
    `Today is ${new Date().toISOString()} (UTC).`,
    `Search only for official release announcements from ${source.name}.`,
    `Allowed official domains: ${source.domains.join(', ')}.`,
    `Watch products: ${source.products?.length ? source.products.join(', ') : source.name}.`,
    `Find up to ${max} model launches, major versions, general availability changes, API changes, pricing changes, license changes, or deprecations published in the last ${maxAgeHours} hours.`,
    `Every URL must be on one of the allowed official domains. Return the exact source publication timestamp; if unavailable, drop the item.`,
    `Do not return partnerships, company news, hiring, opinions, rumors, or customer stories.`,
    `Return fewer items, including zero, rather than broadening the domain or inventing a date.`,
  ].join('\n');
  const items = await runDiscoverySearch(prompt, `watch:${source.name}`);
  return items.filter((item) => {
    try {
      const host = new URL(item.url).hostname.toLowerCase().replace(/^www\./, '');
      return source.domains.some((domain) => host === domain || host.endsWith(`.${domain}`));
    } catch {
      return false;
    }
  });
}

/**
 * Extract the `items` array from the model's discovery output.
 *
 * Search-preview models occasionally (a) wrap output in markdown fences,
 * (b) prepend a short lead-in, or (c) — most disruptively — truncate the
 * JSON mid-object because of token limits. This helper tries, in order:
 *
 *   1. raw JSON.parse                      (clean response)
 *   2. ```json ... ``` fence contents
 *   3. first `{` through last `}` slice    (lead-in / trailing prose)
 *   4. salvage: walk the items[] array and keep every complete {…} item,
 *      silently dropping a trailing incomplete one
 *
 * Returns the items array, or null if nothing could be parsed.
 */
function extractItems(raw: string): any[] | null {
  const s = String(raw).trim();

  const tryParseObj = (txt: string): any[] | null => {
    try {
      const obj = JSON.parse(txt);
      if (Array.isArray(obj?.items)) return obj.items;
    } catch {}
    return null;
  };

  // 1) raw
  const a = tryParseObj(s);
  if (a) return a;

  // 2) fenced
  const fence = s.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fence?.[1]) {
    const b = tryParseObj(fence[1].trim());
    if (b) return b;
  }

  // 3) first { … last }
  const first = s.indexOf('{');
  const last = s.lastIndexOf('}');
  if (first !== -1 && last > first) {
    const c = tryParseObj(s.slice(first, last + 1));
    if (c) return c;
  }

  // 4) salvage from truncation
  return salvageItems(s);
}

/**
 * Walk forward from `"items":[`, brace-matching each object so we can keep
 * the complete ones and drop a final truncated tail. Respects JSON string
 * escaping (so `"}"` inside a value doesn't fool the counter).
 */
function salvageItems(s: string): any[] | null {
  const keyIdx = s.indexOf('"items"');
  if (keyIdx === -1) return null;
  const arrStart = s.indexOf('[', keyIdx);
  if (arrStart === -1) return null;

  const items: any[] = [];
  let i = arrStart + 1;
  const n = s.length;

  while (i < n) {
    // skip whitespace / commas
    while (i < n && (s[i] === ' ' || s[i] === '\t' || s[i] === '\n' || s[i] === '\r' || s[i] === ',')) i++;
    if (i >= n) break;
    if (s[i] === ']') break;
    if (s[i] !== '{') break;

    const objStart = i;
    let depth = 0;
    let inStr = false;
    let escape = false;
    let objEnd = -1;
    for (; i < n; i++) {
      const c = s[i];
      if (escape) { escape = false; continue; }
      if (inStr) {
        if (c === '\\') { escape = true; }
        else if (c === '"') { inStr = false; }
        continue;
      }
      if (c === '"') { inStr = true; continue; }
      if (c === '{') { depth++; continue; }
      if (c === '}') {
        depth--;
        if (depth === 0) { objEnd = i + 1; i++; break; }
      }
    }
    if (objEnd === -1) break; // truncated mid-object — stop here
    try {
      items.push(JSON.parse(s.slice(objStart, objEnd)));
    } catch {
      break;
    }
  }

  return items.length > 0 ? items : null;
}

function normalizeDiscovered(x: any): DiscoveredItem | null {
  if (!x || typeof x !== 'object') return null;
  if (!x.url || !x.title) return null;
  const publishedAt = toIso(x.published_at);
  if (!publishedAt) return null;
  return {
    url: String(x.url).trim(),
    title: String(x.title).trim(),
    source_name: String(x.source_name || '').trim() || 'Unknown',
    published_at: publishedAt,
    summary: String(x.summary || '').trim(),
  };
}

// ─────────────────────────────────────────────────────────────
// Stage 2 — editor (gpt-4.1 with strict JSON schema)
// ─────────────────────────────────────────────────────────────

const EDITOR_SYSTEM = `You are the editor of "AI and Business", a daily publication for solo operators, indie builders, and small-team founders.

You will receive a list of news items discovered earlier. For each item, first establish a language-neutral fact sheet, then produce a structured trilingual Daily Brief entry (en / zh / ja) plus editorial metadata.

EDITORIAL VOICE
- Calm, analytical, concrete. Never hype. Avoid empty marketing words.
- Tie everything back to: what this changes for a solo operator, what decision or experiment it unlocks, or why they can ignore it.
- No emojis. No "stay tuned". No "exciting". No filler lead-ins.
- Write the English edition as original reporting and analysis built from the fact sheet. Do not translate, lightly paraphrase, imitate, or preserve the sentence structure of the supplied source.
- Do not reuse a source sentence or a distinctive phrase. Quotes are allowed only when essential, short, clearly attributed, and supported by the source pack.
- Reorganize the evidence around the reader's decision: conclusion, evidence, mechanism, consequence, and action. Specificity and editorial judgment should create the voice, not decorative variation or generic transitions.
- Avoid formulaic AI-writing habits: repeated section openings, symmetrical filler, vague "this highlights" conclusions, and claims that merely restate the headline.
- State the fact directly. Never narrate the editorial process or announce that something "must be clarified", "should be made clear", or "needs to be pointed out".
- Section headings must name the event, mechanism, evidence, or consequence. Ban meta-headings such as "First clarify the direction", "先把事件方向说清楚", "必须说清楚", "需要指出的是", and equivalent phrases in any language.
- Do not repeat the same framing in commentary and the first body section. Commentary should deliver the conclusion; the first section should add evidence or mechanism.
- Do not invent facts, company names, numbers, or features that aren't supported by the provided summary.
- When source_text is provided, treat it as the authoritative source pack. Do not add facts that are absent from summary or source_text.
- source_kind "official_release" confirms that a release happened, but performance and benchmark claims remain vendor claims. State that limitation plainly.
- Never use placeholder company names such as XYZ, ABC, DEF, MNO, or JKL.
- Keep the specific named entities (company, product, model, price, number) from the source item in the title and body. Never generalize "OpenAI cuts GPT-4.1 price 30%" into "AI providers adjust pricing". If an item's summary contains no specific entity at all, SKIP that item entirely instead of writing around the gap.
- Before writing prose, explicitly identify actor → action → target. Preserve that direction in every title, snippet, fact, and language. "A attacked B" must never become "A was attacked".
- Treat headlines containing "attack", "hack", "lawsuit", "acquisition", "ban", "fine", or "investigation" as role-sensitive. If the provided evidence does not unambiguously establish who acted on whom, SKIP the item.
- Translate from the same fact sheet. Do not independently reinterpret the event in Chinese or Japanese.

FIELDS (per brief)
- source_url:   exactly the url provided.
- source_name:  exactly the source_name provided (or refined if clearly wrong).
- published_at: exactly the published_at provided.
- category:     one of LLM, Agent, Business, Coding, Hardware, Image, Video, Research, Funding.
- impact:       "major" (changes indie-builder decisions this week) | "notable" (moves market, not urgent) | "routine" (use sparingly).
- slug:         url-safe, lowercase, hyphen-separated, <= 70 chars, derived from the English title.
- fact_sheet:   language-neutral actor, action, target, context, evidence, and uncertainty.
- en / zh / ja: each an object with title, snippet, commentary, why_it_matters,
  what_happened, key_facts, action_now, watch_next, caveat, body_html.

FIELD RULES
- title:          <= 80 chars, concise, accurate.
- snippet:        one sentence, <= 180 chars. Summarize what happened.
- commentary:     1-2 sentences, editor voice.
- why_it_matters: 1-2 sentences, addressed to indie builders / small teams.
- what_happened:  1-2 dense sentences that preserve actor → action → target.
- key_facts:      2-4 compact facts. Each has a short value (number, entity, or relationship) and a one-sentence label. Only include facts supported by the source pack.
- action_now:     one practical action for an independent builder or small team.
- watch_next:     one concrete unresolved signal to monitor.
- caveat:         the most important limitation, uncertainty, or source bias.
- body_html:      260-420 words of valid HTML (or an equivalent information density in Chinese/Japanese). Lead with the conclusion, then use 3-5 short <h2> sections covering what happened, evidence, mechanism or consequence, and practical judgment. Use <ul> only when it improves scanning. No <script>, inline styles, images, or external links inside the body.

LANGUAGE
- en: natural American English written directly from the shared fact sheet, never translated from zh/ja and never sentence-by-sentence paraphrased from the source.
- zh: 简体中文. Product / company / model names stay in Latin spelling.
- ja: 自然な日本語. Product / company / model names stay in Latin spelling.

Return ONLY the structured JSON described by the schema.`;

const langBlockSchema = {
  type: 'object',
  additionalProperties: false,
  properties: {
    title: { type: 'string' },
    snippet: { type: 'string' },
    commentary: { type: 'string' },
    why_it_matters: { type: 'string' },
    what_happened: { type: 'string' },
    key_facts: {
      type: 'array',
      minItems: 2,
      maxItems: 4,
      items: {
        type: 'object',
        additionalProperties: false,
        properties: {
          value: { type: 'string' },
          label: { type: 'string' },
        },
        required: ['value', 'label'],
      },
    },
    action_now: { type: 'string' },
    watch_next: { type: 'string' },
    caveat: { type: 'string' },
    body_html: { type: 'string' },
  },
  required: [
    'title', 'snippet', 'commentary', 'why_it_matters', 'what_happened',
    'key_facts', 'action_now', 'watch_next', 'caveat', 'body_html',
  ],
};

const factSheetSchema = {
  type: 'object',
  additionalProperties: false,
  properties: {
    actor: { type: 'string' },
    action: { type: 'string' },
    target: { type: 'string' },
    context: { type: 'string' },
    evidence: {
      type: 'array',
      minItems: 1,
      maxItems: 6,
      items: { type: 'string' },
    },
    uncertainty: { type: 'string' },
  },
  required: ['actor', 'action', 'target', 'context', 'evidence', 'uncertainty'],
};

const briefsBatchSchema = {
  type: 'object',
  additionalProperties: false,
  properties: {
    briefs: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        properties: {
          source_url: { type: 'string' },
          source_name: { type: 'string' },
          published_at: { type: 'string' },
          category: {
            type: 'string',
            enum: ['LLM', 'Agent', 'Business', 'Coding', 'Hardware', 'Image', 'Video', 'Research', 'Funding'],
          },
          impact: {
            type: 'string',
            enum: ['major', 'notable', 'routine'],
          },
          slug: { type: 'string' },
          fact_sheet: factSheetSchema,
          en: langBlockSchema,
          zh: langBlockSchema,
          ja: langBlockSchema,
        },
        required: [
          'source_url', 'source_name', 'published_at', 'category', 'impact',
          'slug', 'fact_sheet', 'en', 'zh', 'ja',
        ],
      },
    },
  },
  required: ['briefs'],
};

export async function editBriefs(items: DiscoveredItem[]): Promise<StructuredBrief[]> {
  if (items.length === 0) return [];
  const apiKey = env('OPENAI_API_KEY');
  if (!apiKey) throw new Error('OPENAI_API_KEY missing');
  const model = env('OPENAI_EDITOR_MODEL') || 'gpt-4.1';

  const body = {
    model,
    temperature: 0.3,
    response_format: {
      type: 'json_schema',
      json_schema: {
        name: 'DailyBriefsBatch',
        strict: true,
        schema: briefsBatchSchema,
      },
    },
    messages: [
      { role: 'system', content: EDITOR_SYSTEM },
      {
        role: 'user',
        content: JSON.stringify({
          note: 'For each item below, generate a full brief (en/zh/ja) per the schema.',
          items,
        }),
      },
    ],
  };

  const resp = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify(body),
  });
  if (!resp.ok) {
    const text = await resp.text();
    throw new Error(`[editor] ${model} error ${resp.status}: ${text.slice(0, 600)}`);
  }
  const json: any = await resp.json();
  const raw = json?.choices?.[0]?.message?.content || '';
  if (!raw) throw new Error('[editor] empty response');
  let parsed: any;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error(`[editor] non-JSON response: ${String(raw).slice(0, 400)}`);
  }
  const briefs = Array.isArray(parsed?.briefs) ? parsed.briefs : [];
  const normalized = briefs.map(normalizeStructured).filter(Boolean) as StructuredBrief[];
  const itemByUrl = new Map(items.map((item) => [item.url, item]));
  for (const brief of normalized) {
    const source = itemByUrl.get(brief.source_url);
    brief.source_depth = source?.source_text?.trim() ? 'full_text' : 'summary_only';
    brief.source_kind = source?.source_kind;
    brief.source_reliability = source?.source_reliability;
    brief.source_independent = source?.source_independent;
    brief.event_type = source?.event_type;
    brief.event_priority = source?.event_priority;
    brief.editor_model = model;
    brief.prompt_version = 'brief-v5.1-direct-style';
  }

  try {
    const verified = await verifyEditedBriefs(items, normalized);
    return applyOriginalityChecks(items, verified);
  } catch (error: any) {
    const message = String(error?.message || error).slice(0, 240);
    return applyOriginalityChecks(items, normalized.map((brief) => ({
      ...brief,
      fact_check_status: 'unavailable',
      quality_flags: [`fact_check_unavailable: ${message}`],
    })));
  }
}

const FACT_CHECK_SYSTEM = `You are the publication fact-checker for AI and Business.

Compare every generated brief with its supplied source item. Focus on semantic roles, not writing style.

REJECT when any of these is true:
- actor/action/target is reversed, blurred, or contradicted;
- a title, snippet, key fact, number, model name, or causal claim is unsupported;
- English, Simplified Chinese, and Japanese describe different events;
- a role-sensitive event is ambiguous in the evidence;
- the generated fact sheet overstates what the source pack establishes.
- the English prose closely follows the source's sentence order or distinctive phrasing instead of independently synthesizing the facts;
- the prose is dominated by generic, reusable editorial filler rather than specific evidence and a concrete judgment.
- commentary or headings use meta-editorial framing ("must be clarified", "先说清楚", "需要指出的是") instead of stating the event directly, especially when the same framing is repeated.

Use source_text as the authority when present. When only a headline and short summary are supplied, approve only if the event direction and material claims are still explicit. Do not repair prose silently: reject it and list the issue.

Return one result per source URL using the required JSON schema.`;

const factCheckBatchSchema = {
  type: 'object',
  additionalProperties: false,
  properties: {
    results: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        properties: {
          source_url: { type: 'string' },
          approved: { type: 'boolean' },
          actor: { type: 'string' },
          action: { type: 'string' },
          target: { type: 'string' },
          context: { type: 'string' },
          evidence: {
            type: 'array',
            maxItems: 6,
            items: { type: 'string' },
          },
          uncertainty: { type: 'string' },
          issues: {
            type: 'array',
            maxItems: 8,
            items: { type: 'string' },
          },
        },
        required: [
          'source_url', 'approved', 'actor', 'action', 'target', 'context',
          'evidence', 'uncertainty', 'issues',
        ],
      },
    },
  },
  required: ['results'],
};

function compactQaBrief(brief: StructuredBrief) {
  const language = (block: BriefLangBlock) => ({
    title: block.title,
    snippet: block.snippet,
    what_happened: block.what_happened,
    key_facts: block.key_facts,
    body_html: block.body_html.slice(0, 5000),
  });
  return {
    source_url: brief.source_url,
    fact_sheet: brief.fact_sheet,
    en: language(brief.en),
    zh: language(brief.zh),
    ja: language(brief.ja),
  };
}

async function verifyEditedBriefs(
  items: DiscoveredItem[],
  briefs: StructuredBrief[]
): Promise<StructuredBrief[]> {
  if (briefs.length === 0) return [];
  const apiKey = env('OPENAI_API_KEY');
  if (!apiKey) throw new Error('OPENAI_API_KEY missing');
  const model = env('OPENAI_QA_MODEL') || env('OPENAI_EDITOR_MODEL') || 'gpt-4.1';

  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0,
      response_format: {
        type: 'json_schema',
        json_schema: {
          name: 'DailyBriefFactCheck',
          strict: true,
          schema: factCheckBatchSchema,
        },
      },
      messages: [
        { role: 'system', content: FACT_CHECK_SYSTEM },
        {
          role: 'user',
          content: JSON.stringify({
            source_items: items.map((item) => ({
              url: item.url,
              title: item.title,
              source_name: item.source_name,
              published_at: item.published_at,
              summary: item.summary,
              source_text: item.source_text?.slice(0, 14000) || '',
            })),
            generated_briefs: briefs.map(compactQaBrief),
          }),
        },
      ],
    }),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`[fact-check] ${model} error ${response.status}: ${text.slice(0, 500)}`);
  }
  const json: any = await response.json();
  const raw = json?.choices?.[0]?.message?.content || '';
  if (!raw) throw new Error('[fact-check] empty response');
  const parsed = JSON.parse(raw);
  const results = Array.isArray(parsed?.results) ? parsed.results : [];
  const resultByUrl = new Map(results.map((result: any) => [String(result.source_url), result]));

  return briefs.map((brief) => {
    const result: any = resultByUrl.get(brief.source_url);
    if (!result) {
      return {
        ...brief,
        qa_model: model,
        fact_check_status: 'unavailable' as const,
        quality_flags: ['fact_check_result_missing'],
      };
    }
    const issues = Array.isArray(result.issues)
      ? result.issues.map((issue: unknown) => String(issue).slice(0, 240))
      : [];
    return {
      ...brief,
      qa_model: model,
      fact_check_status: result.approved ? 'verified' as const : 'rejected' as const,
      quality_flags: issues,
      fact_sheet: {
        actor: String(result.actor || brief.fact_sheet.actor).trim(),
        action: String(result.action || brief.fact_sheet.action).trim(),
        target: String(result.target || brief.fact_sheet.target).trim(),
        context: String(result.context || brief.fact_sheet.context).trim(),
        evidence: Array.isArray(result.evidence)
          ? result.evidence.map((item: unknown) => String(item).trim()).filter(Boolean)
          : brief.fact_sheet.evidence,
        uncertainty: String(result.uncertainty || brief.fact_sheet.uncertainty).trim(),
      },
    };
  });
}

function stripHtmlForOriginality(value: string): string {
  return String(value || '')
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&(?:nbsp|amp|quot|apos|lt|gt);/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function englishTokens(value: string): string[] {
  return (stripHtmlForOriginality(value).toLowerCase().match(/[a-z0-9]+(?:['’-][a-z0-9]+)?/g) || [])
    .map((token) => token.replace('’', "'"));
}

function shingleKey(tokens: string[], start: number, size: number): string {
  return tokens.slice(start, start + size).join(' ');
}

function longestSharedTokenRun(generated: string[], source: string[]): number {
  if (generated.length === 0 || source.length === 0) return 0;
  let previous = new Uint16Array(source.length + 1);
  let longest = 0;
  for (let i = 1; i <= generated.length; i++) {
    const current = new Uint16Array(source.length + 1);
    for (let j = 1; j <= source.length; j++) {
      if (generated[i - 1] === source[j - 1]) {
        current[j] = previous[j - 1] + 1;
        if (current[j] > longest) longest = current[j];
      }
    }
    previous = current;
  }
  return longest;
}

/**
 * Deterministic source-overlap check for the English reading edition.
 *
 * This is intentionally a publication-quality guard, not an "AI detector":
 * it measures exact source reuse that editors can reproduce and audit.
 */
export function checkEnglishSourceOriginality(
  generatedHtml: string,
  sourceMaterial: string
): BriefOriginalityCheck {
  const generated = englishTokens(generatedHtml);
  const source = englishTokens(sourceMaterial);
  const method = 'english_6gram_source_overlap_v1' as const;

  if (generated.length < 80 || source.length < 25) {
    return {
      status: 'unavailable',
      source_similarity: 0,
      longest_source_match_words: 0,
      flags: ['insufficient_text_for_originality_check'],
      method,
    };
  }

  const shingleSize = 6;
  const sourceShingles = new Set<string>();
  for (let i = 0; i <= source.length - shingleSize; i++) {
    sourceShingles.add(shingleKey(source, i, shingleSize));
  }

  let matched = 0;
  let generatedShingles = 0;
  for (let i = 0; i <= generated.length - shingleSize; i++) {
    generatedShingles++;
    if (sourceShingles.has(shingleKey(generated, i, shingleSize))) matched++;
  }

  const sourceSimilarity = generatedShingles > 0 ? matched / generatedShingles : 0;
  const longestSourceMatchWords = longestSharedTokenRun(generated, source);
  const flags: string[] = [];
  if (sourceSimilarity > 0.18) {
    flags.push(`source_6gram_overlap_high:${sourceSimilarity.toFixed(3)}`);
  }
  if (longestSourceMatchWords >= 18) {
    flags.push(`long_exact_source_phrase:${longestSourceMatchWords}_words`);
  }

  return {
    status: flags.length === 0 ? 'verified' : 'rejected',
    source_similarity: Number(sourceSimilarity.toFixed(4)),
    longest_source_match_words: longestSourceMatchWords,
    flags,
    method,
  };
}

function applyOriginalityChecks(
  items: DiscoveredItem[],
  briefs: StructuredBrief[]
): StructuredBrief[] {
  const itemByUrl = new Map(items.map((item) => [item.url, item]));
  return briefs.map((brief) => {
    const source = itemByUrl.get(brief.source_url);
    const sourceMaterial = source?.source_text?.trim() || [
      source?.title || '',
      source?.summary || '',
    ].filter(Boolean).join('\n\n');
    return {
      ...brief,
      originality_check: checkEnglishSourceOriginality(
        brief.en?.body_html || '',
        sourceMaterial
      ),
    };
  });
}

// ─────────────────────────────────────────────────────────────
// Orchestrator — single entry used by the cron ingest.
// ─────────────────────────────────────────────────────────────

export async function generateDailyBriefs(opts: GenerateOptions = {}): Promise<StructuredBrief[]> {
  const discovered = await discoverNews(opts);
  if (discovered.length === 0) return [];
  // Cap editor input to requested max (discovery may over-deliver).
  const cap = Math.min(Math.max(opts.max ?? 3, 1), 12);
  const feed = discovered.slice(0, cap);
  return await editBriefs(feed);
}

// ─────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────

function slugify(s: string): string {
  return (s || '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 70);
}

function normalizeStructured(b: any): StructuredBrief | null {
  if (!b || typeof b !== 'object') return null;
  if (!b.source_url || !b.en?.title) return null;
  const publishedAt = toIso(b.published_at);
  if (!publishedAt) return null;

  return {
    source_url: String(b.source_url).trim(),
    source_name: String(b.source_name || '').trim() || 'Unknown',
    published_at: publishedAt,
    category: (['LLM', 'Agent', 'Business', 'Coding', 'Hardware', 'Image', 'Video', 'Research', 'Funding']
      .includes(b.category) ? b.category : 'LLM') as BriefCategory,
    impact: (['major', 'notable', 'routine'].includes(b.impact) ? b.impact : 'notable') as BriefImpact,
    slug: slugify(b.slug || b.en?.title || '') || `brief-${Date.now()}`,
    fact_sheet: normalizeFactSheet(b.fact_sheet),
    en: normalizeLang(b.en),
    zh: normalizeLang(b.zh),
    ja: normalizeLang(b.ja),
  };
}

function normalizeLang(block: any): BriefLangBlock {
  return {
    title: String(block?.title || '').trim(),
    snippet: String(block?.snippet || '').trim(),
    commentary: String(block?.commentary || '').trim(),
    why_it_matters: String(block?.why_it_matters || '').trim(),
    what_happened: String(block?.what_happened || block?.snippet || '').trim(),
    key_facts: Array.isArray(block?.key_facts)
      ? block.key_facts
          .map((fact: any) => ({
            value: String(fact?.value || '').trim(),
            label: String(fact?.label || '').trim(),
          }))
          .filter((fact: BriefKeyFact) => fact.value && fact.label)
          .slice(0, 4)
      : [],
    action_now: String(block?.action_now || block?.why_it_matters || '').trim(),
    watch_next: String(block?.watch_next || '').trim(),
    caveat: String(block?.caveat || '').trim(),
    body_html: String(block?.body_html || ''),
  };
}

function normalizeFactSheet(value: any): BriefFactSheet {
  return {
    actor: String(value?.actor || '').trim(),
    action: String(value?.action || '').trim(),
    target: String(value?.target || '').trim(),
    context: String(value?.context || '').trim(),
    evidence: Array.isArray(value?.evidence)
      ? value.evidence.map((item: unknown) => String(item).trim()).filter(Boolean).slice(0, 6)
      : [],
    uncertainty: String(value?.uncertainty || '').trim(),
  };
}

function toIso(v: unknown): string | null {
  if (!v) return null;
  const d = new Date(String(v));
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString();
}
