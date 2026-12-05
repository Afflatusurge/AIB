#!/usr/bin/env node
/**
 * One-to-Many Social & Short-Video Asset Generator ("一鱼多吃")
 *
 * Usage:
 *   npm run social:generate <slug>
 *   npm run social:generate -- --all
 *
 * Outputs inside social-kits/<slug>/:
 *   1. x-linkedin-poster.svg   (1200x675 visual editorial card)
 *   2. carousel.html           (4-slide 1080x1350 vertical carousel deck for LinkedIn/X/IG)
 *   3. video-script.md         (45-second vertical short-video spoken script)
 *   4. video-storyboard.json   (Structured timing + scenes ready for Remotion / HeyGen / Kling)
 *   5. social-posts.md         (Value-first X thread + Reddit community draft)
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const USE_CASES_DIR = path.join(ROOT, 'src/content/use-cases');
const OUT_BASE = path.join(ROOT, 'social-kits');

function esc(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function wrapLines(text, maxChars, maxLines) {
  const words = String(text || '').split(/\s+/);
  const lines = [];
  let cur = '';
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w;
    if (next.length <= maxChars) cur = next;
    else {
      if (cur) lines.push(cur);
      cur = w;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (cur && lines.length < maxLines) lines.push(cur);
  return lines;
}

function parseEntry(filePath) {
  const raw = fs.readFileSync(filePath, 'utf8');
  const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
  if (!m) throw new Error(`Missing frontmatter in ${filePath}`);
  const fm = m[1];
  const scalar = (k) => {
    const r = fm.match(new RegExp(`^${k}:\\s*(.+)$`, 'm'));
    return r ? r[1].trim().replace(/^["']|["']$/g, '') : '';
  };
  const nestedScalar = (parent, child) => {
    const block = fm.match(new RegExp(`^${parent}:\\r?\\n([\\s\\S]*?)(?=^[a-zA-Z]|$)`, 'm'));
    if (!block) return '';
    const r = block[1].match(new RegExp(`^\\s+${child}:\\s*(.+)$`, 'm'));
    return r ? r[1].trim().replace(/^["']|["']$/g, '') : '';
  };
  const inlineArr = (k) => {
    const r = fm.match(new RegExp(`^${k}:\\s*\\[([^\\]]*)\\]`, 'm'));
    return r ? r[1].split(',').map((s) => s.trim().replace(/^["']|["']$/g, '')).filter(Boolean) : [];
  };
  const caveatsBlock = fm.match(/^caveats:\r?\n((?:\s+-\s+.+\r?\n?)+)/m);
  const caveats = caveatsBlock
    ? caveatsBlock[1]
        .split(/\r?\n/)
        .map((l) => l.replace(/^\s+-\s+/, '').trim().replace(/^["']|["']$/g, ''))
        .filter(Boolean)
    : [];

  const stepsMatches = [...fm.matchAll(/^\s+-\s+label:\s*(.+)\r?\n\s+detail:\s*(.+)/gm)];
  const steps = stepsMatches.map((s) => ({
    label: s[1].trim().replace(/^["']|["']$/g, ''),
    detail: s[2].trim().replace(/^["']|["']$/g, ''),
  }));

  const slug = path.basename(filePath, '.md');
  return {
    slug,
    url: `https://aiandbusiness.com/use-cases/${slug}/`,
    title: scalar('title'),
    tagline: scalar('tagline'),
    department: scalar('department'),
    readiness: scalar('readiness'),
    tools: inlineArr('tools'),
    impactMetric: scalar('impactMetric'),
    estimatedMonthlyCost: scalar('estimatedMonthlyCost'),
    setupTime: scalar('setupTime'),
    beforeSummary: nestedScalar('before', 'summary'),
    beforeCost: nestedScalar('before', 'timeOrCost'),
    afterSummary: nestedScalar('after', 'summary'),
    afterCost: nestedScalar('after', 'timeOrCost'),
    steps,
    caveats,
    videoHook: scalar('videoHook') || scalar('title'),
    sourceName: scalar('sourceName'),
    sourceUrl: scalar('sourceUrl'),
  };
}

function buildPosterSvg(e) {
  const titleLines = wrapLines(e.title, 34, 3);
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg width="1200" height="675" viewBox="0 0 1200 675" fill="none" xmlns="http://www.w3.org/2000/svg">
  <rect width="1200" height="675" fill="#FAF8F4"/>
  <rect x="32" y="32" width="1136" height="611" rx="24" fill="#FFFFFF" stroke="#161614" stroke-opacity="0.14" stroke-width="1.5"/>
  <rect x="68" y="68" width="40" height="40" rx="10" fill="#161614"/>
  <text x="88" y="94" text-anchor="middle" fill="#FAF8F4" font-family="system-ui, sans-serif" font-size="16" font-weight="800">AB</text>
  <text x="122" y="95" fill="#161614" font-family="Georgia, serif" font-size="24" font-weight="600">AIandBusiness</text>
  <rect x="812" y="70" width="320" height="36" rx="18" fill="#E7F2EE"/>
  <text x="972" y="93" text-anchor="middle" fill="#165B46" font-family="ui-monospace, monospace" font-size="13" font-weight="700">${esc(e.department.toUpperCase())} · ${esc(e.readiness.replace('_', ' ').toUpperCase())}</text>

  ${titleLines
    .map((line, i) => `<text x="68" y="${182 + i * 58}" fill="#161614" font-family="Georgia, serif" font-size="48" font-weight="600">${esc(line)}</text>`)
    .join('\n  ')}

  <rect x="68" y="388" width="496" height="112" rx="16" fill="#FBF6F3" stroke="#B64B28" stroke-opacity="0.25"/>
  <text x="92" y="420" fill="#B64B28" font-family="ui-monospace, monospace" font-size="13" font-weight="700">BEFORE · MANUAL</text>
  <text x="92" y="454" fill="#161614" font-family="system-ui, sans-serif" font-size="22" font-weight="700">${esc(e.beforeCost.slice(0, 38))}</text>
  <text x="92" y="482" fill="#46433D" font-family="system-ui, sans-serif" font-size="15">${esc(e.beforeSummary.slice(0, 56))}…</text>

  <text x="600" y="452" text-anchor="middle" fill="#757068" font-family="system-ui, sans-serif" font-size="30" font-weight="700">→</text>

  <rect x="636" y="388" width="496" height="112" rx="16" fill="#F3F8F6" stroke="#165B46" stroke-opacity="0.30"/>
  <text x="660" y="420" fill="#165B46" font-family="ui-monospace, monospace" font-size="13" font-weight="700">NOW · WITH AI (${esc(e.tools.join(' + ').toUpperCase())})</text>
  <text x="660" y="454" fill="#161614" font-family="system-ui, sans-serif" font-size="22" font-weight="700">${esc(e.afterCost.slice(0, 38))}</text>
  <text x="660" y="482" fill="#46433D" font-family="system-ui, sans-serif" font-size="15">${esc(e.impactMetric.slice(0, 56))}</text>

  <rect x="68" y="534" width="1064" height="68" rx="14" fill="#161614"/>
  <text x="94" y="574" fill="#9ED8C1" font-family="ui-monospace, monospace" font-size="16" font-weight="600">Full step-by-step workflow, caveats &amp; copy-ready prompt (100% free):</text>
  <text x="1106" y="574" text-anchor="end" fill="#FFFFFF" font-family="ui-monospace, monospace" font-size="16" font-weight="700">aiandbusiness.com</text>
</svg>`;
}

function buildCarouselHtml(e) {
  const stepsHtml = e.steps
    .map(
      (s, i) =>
        `<div class="step"><span>0${i + 1}</span><div><strong>${esc(s.label)}</strong><p>${esc(s.detail)}</p></div></div>`
    )
    .join('');

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>Carousel — ${esc(e.title)}</title>
<style>
  body { margin: 0; padding: 32px; background: #1e1d1a; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; display: flex; flex-wrap: wrap; gap: 32px; justify-content: center; }
  .slide { width: 540px; height: 675px; background: #FAF8F4; border-radius: 20px; padding: 44px; box-sizing: border-box; display: flex; flex-direction: column; justify-content: space-between; position: relative; border: 1px solid rgba(22,22,20,.12); }
  .slide.dark { background: #161614; color: #FAF8F4; }
  .kicker { font-family: ui-monospace, monospace; font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: .08em; color: #165B46; }
  .dark .kicker { color: #8FD4B8; }
  h1, h2 { font-family: Georgia, serif; margin: 14px 0; line-height: 1.12; letter-spacing: -.02em; }
  h1 { font-size: 40px; }
  h2 { font-size: 32px; }
  p { font-size: 18px; line-height: 1.55; color: #46433D; margin: 0; }
  .dark p { color: rgba(250,248,244,.8); }
  .box { padding: 20px; border-radius: 14px; margin-bottom: 14px; }
  .box.before { background: #FBF6F3; border: 1px solid rgba(182,75,40,.25); }
  .box.after { background: #F3F8F6; border: 1px solid rgba(22,91,70,.3); }
  .step { display: flex; gap: 14px; background: #fff; border: 1px solid rgba(22,22,20,.1); border-radius: 12px; padding: 14px; margin-bottom: 12px; }
  .step span { font-family: ui-monospace, monospace; background: #165B46; color: #fff; width: 28px; height: 28px; border-radius: 7px; display: grid; place-items: center; font-size: 12px; font-weight: 700; flex-shrink: 0; }
  .step strong { display: block; font-size: 16px; margin-bottom: 3px; }
  .step p { font-size: 14px; }
  .foot { font-family: ui-monospace, monospace; font-size: 12px; color: #757068; display: flex; justify-content: space-between; border-top: 1px solid rgba(22,22,20,.1); padding-top: 16px; }
  .dark .foot { color: rgba(250,248,244,.55); border-color: rgba(250,248,244,.15); }
</style>
</head>
<body>
  <section class="slide">
    <div>
      <span class="kicker">AI Business Workflow · ${esc(e.department)}</span>
      <h1>${esc(e.title)}</h1>
      <p>${esc(e.tagline)}</p>
    </div>
    <div>
      <div class="box after"><strong>Impact:</strong> ${esc(e.impactMetric)}<br/><strong>Stack:</strong> ${esc(e.tools.join(', '))} · ${esc(e.estimatedMonthlyCost)}</div>
      <div class="foot"><span>AIandBusiness.com · 100% Free</span><span>01 / 04</span></div>
    </div>
  </section>

  <section class="slide">
    <div>
      <span class="kicker">Before vs. Now</span>
      <h2>What actually changed</h2>
      <div class="box before"><div class="kicker" style="color:#B64B28">Before (${esc(e.beforeCost)})</div><p style="margin-top:8px">${esc(e.beforeSummary)}</p></div>
      <div class="box after"><div class="kicker">With AI (${esc(e.afterCost)})</div><p style="margin-top:8px">${esc(e.afterSummary)}</p></div>
    </div>
    <div class="foot"><span>Setup time: ${esc(e.setupTime)}</span><span>02 / 04</span></div>
  </section>

  <section class="slide">
    <div>
      <span class="kicker">Exact Execution Pipeline</span>
      <h2>How it works in ${e.steps.length} steps</h2>
      ${stepsHtml}
    </div>
    <div class="foot"><span>Source: ${esc(e.sourceName)}</span><span>03 / 04</span></div>
  </section>

  <section class="slide dark">
    <div>
      <span class="kicker">Honest Caveat + Free Prompt</span>
      <h2>What to watch out for</h2>
      <p style="margin-bottom:24px">${esc(e.caveats[0] || 'Always keep human review on edge cases.')}</p>
      <div class="box" style="background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.15)">
        <div class="kicker">Copy the full prompt free</div>
        <p style="margin-top:8px;font-family:ui-monospace,monospace;font-size:15px">${esc(e.url)}</p>
      </div>
    </div>
    <div class="foot"><span>Zero ads · Zero affiliate links</span><span>04 / 04</span></div>
  </section>
</body>
</html>`;
}

function buildVideoBundle(e) {
  const storyboard = {
    slug: e.slug,
    format: '1080x1920',
    targetDurationSec: 45,
    scenes: [
      {
        scene: 1,
        time: '0:00–0:06',
        visual: `Big editorial title card: "${e.videoHook}"`,
        narration: e.videoHook,
      },
      {
        scene: 2,
        time: '0:06–0:15',
        visual: `Split screen BEFORE (${e.beforeCost}) vs NOW (${e.afterCost})`,
        narration: `Normally, teams spend ${e.beforeCost} doing this by hand: ${e.beforeSummary} Here is the real AI workflow replacing it in ${e.afterCost}.`,
      },
      {
        scene: 3,
        time: '0:15–0:32',
        visual: `Animated 3-node workflow diagram using ${e.tools.join(' + ')}`,
        narration: e.steps.map((s, i) => `Step ${i + 1}: ${s.label}. ${s.detail}`).join(' '),
      },
      {
        scene: 4,
        time: '0:32–0:40',
        visual: 'Terracotta caveat callout box',
        narration: `One honest caveat before you copy this: ${e.caveats[0] || 'always verify edge cases with a human pass.'}`,
      },
      {
        scene: 5,
        time: '0:40–0:45',
        visual: `Clean end card showing ${e.url} (100% free prompt)`,
        narration: `Grab the copy-ready prompt and cost breakdown free—no ads, no paywall—at aiandbusiness.com.`,
      },
    ],
  };

  const scriptMd = `# 45-Second Short Video Script — ${e.title}

- **Target Platforms:** YouTube Shorts / X Video / LinkedIn Video / Reels
- **Source URL:** ${e.url}
- **Tools Featured:** ${e.tools.join(', ')}

${storyboard.scenes
  .map(
    (s) => `## Scene ${s.scene} (${s.time})
- **On-Screen Visual:** ${s.visual}
- **Voiceover:** "${s.narration}"
`
  )
  .join('\n')}
`;

  const socialPostsMd = `# Social Distribution Drafts — ${e.title}

## X (Twitter) Thread Draft

**Tweet 1 (Attach x-linkedin-poster.svg / PNG):**
${e.videoHook}

Before: ${e.beforeCost}
With AI (${e.tools.join(' + ')}): ${e.afterCost}

Here's the exact setup + caveats (no fluff, no affiliate links): 🧵

**Tweet 2 (Workflow):**
${e.steps.map((s, i) => `${i + 1}/ ${s.label} — ${s.detail}`).join('\n')}

**Tweet 3 (Honest Caveat + Free Prompt):**
Real caveat to know first: ${e.caveats[0] || ''}

Full write-up, primary source (${e.sourceName}), and copy-ready prompt free at:
${e.url}

---

## Reddit Value-First Post Draft (e.g., r/solopreneur, r/smallbusiness, r/AI_Agents)

**Title:** Practical breakdown: ${e.title} (Before/Now + caveats + prompt)

Sharing a documented workflow we added to our free non-commercial library:

- **Before:** ${e.beforeSummary} (${e.beforeCost})
- **Now:** ${e.afterSummary} (${e.afterCost})
- **Tools:** ${e.tools.join(', ')} (${e.estimatedMonthlyCost})
- **Biggest caveat:** ${e.caveats[0] || ''}

Full step-by-step workflow and copyable prompt (no signup/paywall/affiliates): ${e.url}
`;

  return { storyboard, scriptMd, socialPostsMd };
}

const args = process.argv.slice(2);
const allFlag = args.includes('--all');
const targetSlug = args.find((a) => !a.startsWith('-'));

const files = allFlag
  ? fs.readdirSync(USE_CASES_DIR).filter((f) => f.endsWith('.md'))
  : targetSlug
    ? [`${targetSlug}.md`]
    : [];

if (!files.length) {
  console.log('Usage:\n  npm run social:generate <slug>\n  npm run social:generate -- --all');
  process.exit(0);
}

for (const file of files) {
  const full = path.join(USE_CASES_DIR, file);
  if (!fs.existsSync(full)) {
    console.error(`Use case not found: ${full}`);
    process.exit(1);
  }
  const entry = parseEntry(full);
  const outDir = path.join(OUT_BASE, entry.slug);
  fs.mkdirSync(outDir, { recursive: true });

  fs.writeFileSync(path.join(outDir, 'x-linkedin-poster.svg'), buildPosterSvg(entry));
  fs.writeFileSync(path.join(outDir, 'carousel.html'), buildCarouselHtml(entry));
  const { storyboard, scriptMd, socialPostsMd } = buildVideoBundle(entry);
  fs.writeFileSync(path.join(outDir, 'video-storyboard.json'), JSON.stringify(storyboard, null, 2));
  fs.writeFileSync(path.join(outDir, 'video-script.md'), scriptMd);
  fs.writeFileSync(path.join(outDir, 'social-posts.md'), socialPostsMd);

  console.log(`✓ Generated social & video kit → social-kits/${entry.slug}/`);
}
