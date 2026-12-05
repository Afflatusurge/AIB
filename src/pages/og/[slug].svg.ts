import type { APIRoute, GetStaticPaths } from 'astro';
import { DEPARTMENT_MAP } from '../../data/departments';
import { TOOLS, TOOL_MAP } from '../../data/tools';
import { getAllUseCases, getUseCaseSlug, READINESS_META } from '../../lib/use-cases';

export const prerender = true;

interface OgPayload {
  [key: string]: string | undefined;
  kicker: string;
  title: string;
  subtitle: string;
  beforeText?: string;
  afterText?: string;
  impact?: string;
  badge?: string;
}

export const getStaticPaths: GetStaticPaths = async () => {
  const useCases = await getAllUseCases();

  const paths: { params: { slug: string }; props: OgPayload }[] = [
    {
      params: { slug: 'home' },
      props: {
        kicker: '100% FREE · NO ADS · NO AFFILIATES',
        title: 'Real ways businesses use AI—with workflows, costs, and caveats attached.',
        subtitle: `${useCases.length} verified business workflows · ${TOOLS.length} AI tools tracked · Copy-ready prompts`,
        impact: 'aiandbusiness.com',
      },
    },
    {
      params: { slug: 'calculator' },
      props: {
        kicker: 'FREE INTERACTIVE UTILITY',
        title: 'AI Workflow ROI & Stack Cost Calculator',
        subtitle: 'Model realistic hours saved, human QA review overhead, monthly AI spend, and payback period.',
        impact: 'Zero signup · Shareable URL',
      },
    },
  ];

  for (const entry of useCases) {
    const slug = getUseCaseSlug(entry);
    const dept = DEPARTMENT_MAP[entry.data.department];
    const readiness = READINESS_META[entry.data.readiness];
    const toolNames = entry.data.tools
      .map((s) => TOOL_MAP[s]?.name.split(' (')[0] || s)
      .join(' + ');

    paths.push({
      params: { slug },
      props: {
        kicker: `${dept.name.toUpperCase()} · ${readiness.label.toUpperCase()}`,
        title: entry.data.title,
        subtitle: entry.data.tagline,
        beforeText: entry.data.before.timeOrCost,
        afterText: entry.data.after.timeOrCost,
        impact: entry.data.impactMetric,
        badge: toolNames,
      },
    });
  }

  for (const tool of TOOLS) {
    paths.push({
      params: { slug: `tool-${tool.slug}` },
      props: {
        kicker: 'TOOLS RADAR · INDEPENDENT PROFILE',
        title: `${tool.name} for Business Workflows`,
        subtitle: tool.blurb,
        impact: tool.pricingModel,
        badge: tool.products.slice(0, 3).join(' · '),
      },
    });
  }

  return paths;
};

function esc(str: string): string {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function wrapLines(text: string, maxChars: number, maxLines: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';
  let consumedWords = 0;

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxChars) {
      current = candidate;
      consumedWords++;
    } else if (lines.length < maxLines - 1) {
      if (current) lines.push(current);
      current = word;
      consumedWords++;
    } else {
      break;
    }
  }
  if (current && lines.length < maxLines) lines.push(current);

  if (consumedWords < words.length && lines.length > 0) {
    const lastIdx = lines.length - 1;
    lines[lastIdx] = `${lines[lastIdx].replace(/[.,;:\-–—]+$/, '')}…`;
  }
  return lines;
}

export const GET: APIRoute = ({ props }) => {
  const p = props as OgPayload;
  const titleLines = wrapLines(p.title, 40, 3);
  const subLines = wrapLines(p.subtitle, 74, 2);

  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg width="1200" height="630" viewBox="0 0 1200 630" fill="none" xmlns="http://www.w3.org/2000/svg">
  <rect width="1200" height="630" fill="#FAF8F4"/>
  <rect x="28" y="28" width="1144" height="574" rx="22" fill="#FFFFFF" stroke="#161614" stroke-opacity="0.14" stroke-width="1.5"/>

  <!-- Top Brand Strip -->
  <rect x="64" y="64" width="38" height="38" rx="9" fill="#161614"/>
  <text x="83" y="89" text-anchor="middle" fill="#FAF8F4" font-family="system-ui, -apple-system, sans-serif" font-size="16" font-weight="800">AB</text>
  <text x="116" y="90" fill="#161614" font-family="Georgia, serif" font-size="24" font-weight="600">AIandBusiness</text>

  <rect x="760" y="66" width="376" height="34" rx="17" fill="#E7F2EE"/>
  <text x="948" y="88" text-anchor="middle" fill="#165B46" font-family="ui-monospace, monospace" font-size="13" font-weight="600">${esc(p.kicker.slice(0, 42))}</text>

  <!-- Headline -->
  ${titleLines
    .map(
      (line, idx) =>
        `<text x="64" y="${174 + idx * 54}" fill="#161614" font-family="Georgia, serif" font-size="44" font-weight="600" letter-spacing="-0.6">${esc(line)}</text>`
    )
    .join('\n  ')}

  <!-- Subtitle -->
  ${subLines
    .map(
      (line, idx) =>
        `<text x="64" y="${366 + idx * 30}" fill="#46433D" font-family="system-ui, -apple-system, sans-serif" font-size="21">${esc(line)}</text>`
    )
    .join('\n  ')}

  <!-- Before / Now Strip or Impact Pill -->
  ${
    p.beforeText && p.afterText
      ? `
  <rect x="64" y="446" width="510" height="84" rx="14" fill="#FBF6F3" stroke="#B64B28" stroke-opacity="0.25"/>
  <text x="86" y="476" fill="#B64B28" font-family="ui-monospace, monospace" font-size="12" font-weight="700">BEFORE · MANUAL</text>
  <text x="86" y="508" fill="#161614" font-family="system-ui, sans-serif" font-size="20" font-weight="600">${esc(p.beforeText.slice(0, 42))}</text>

  <text x="600" y="497" text-anchor="middle" fill="#757068" font-family="system-ui, sans-serif" font-size="26" font-weight="700">→</text>

  <rect x="626" y="446" width="510" height="84" rx="14" fill="#F3F8F6" stroke="#165B46" stroke-opacity="0.30"/>
  <text x="648" y="476" fill="#165B46" font-family="ui-monospace, monospace" font-size="12" font-weight="700">NOW · WITH AI</text>
  <text x="648" y="508" fill="#161614" font-family="system-ui, sans-serif" font-size="20" font-weight="600">${esc(p.afterText.slice(0, 42))}</text>
  `
      : `
  <rect x="64" y="458" width="1072" height="68" rx="14" fill="#F3F8F6" stroke="#165B46" stroke-opacity="0.24"/>
  <text x="90" y="500" fill="#165B46" font-family="ui-monospace, monospace" font-size="20" font-weight="600">${esc((p.impact || 'aiandbusiness.com').slice(0, 74))}</text>
  `
  }

  <!-- Bottom Meta -->
  <text x="64" y="576" fill="#757068" font-family="ui-monospace, monospace" font-size="15">aiandbusiness.com · Free · No Ads · No Affiliate Links</text>
  ${
    p.badge
      ? `<text x="1136" y="576" text-anchor="end" fill="#165B46" font-family="ui-monospace, monospace" font-size="15" font-weight="600">${esc(p.badge.slice(0, 44))}</text>`
      : ''
  }
</svg>`;

  return new Response(svg, {
    headers: {
      'Content-Type': 'image/svg+xml; charset=utf-8',
      'Cache-Control': 'public, max-age=86400',
    },
  });
};
