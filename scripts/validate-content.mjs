#!/usr/bin/env node
/**
 * Strict editorial quality gate for src/content/use-cases/*.md
 * Blocks broken slugs, unverified URLs, unknown tool slugs, AI slop phrases, and missing caveats/prompts.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const USE_CASES_DIR = path.join(ROOT, 'src/content/use-cases');
const TOOLS_FILE = path.join(ROOT, 'src/data/tools.ts');
const JOBS_FILE = path.join(ROOT, 'src/data/jobs.ts');

const VALID_DEPARTMENTS = new Set(['marketing', 'sales', 'support', 'operations', 'finance', 'engineering']);
const VALID_READINESS = new Set(['ready_today', 'needs_setup', 'experimental']);
const VALID_TEAM_SIZES = new Set(['solo', 'small_team', 'smb']);

const BANNED_PHRASES = [
  'game-changer',
  'game changer',
  'revolutionize',
  'in today\'s fast-paced',
  'in the ever-evolving',
  'unleash the power',
  'delve into',
  'submitted by from search gap',
  'replaced a $200k',
  '10x overnight',
];

const AFFILIATE_PATTERNS = [/[?&](ref|via|aff|affiliate|partner_id)=/i];

function extractSlugsFromTs(filePath, key = 'slug') {
  const src = fs.readFileSync(filePath, 'utf8');
  const matches = [...src.matchAll(new RegExp(`${key}:\\s*['"]([a-z0-9-]+)['"]`, 'g'))];
  return new Set(matches.map((m) => m[1]));
}

function parseFrontmatter(raw) {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
  if (!match) return null;
  return { fmRaw: match[1], body: match[2].trim() };
}

function extractScalar(fm, key) {
  const m = fm.match(new RegExp(`^${key}:\\s*(.+)$`, 'm'));
  if (!m) return '';
  return m[1].trim().replace(/^["']|["']$/g, '');
}

function extractInlineArray(fm, key) {
  const m = fm.match(new RegExp(`^${key}:\\s*\\[([^\\]]*)\\]`, 'm'));
  if (!m) return [];
  return m[1]
    .split(',')
    .map((s) => s.trim().replace(/^["']|["']$/g, ''))
    .filter(Boolean);
}

const validTools = extractSlugsFromTs(TOOLS_FILE, 'slug');
const validJobs = extractSlugsFromTs(JOBS_FILE, 'slug');

const files = fs.readdirSync(USE_CASES_DIR).filter((f) => f.endsWith('.md')).sort();
if (!files.length) {
  console.error('FAIL: No use-case markdown files found in src/content/use-cases');
  process.exit(1);
}

let errors = 0;

for (const file of files) {
  const slug = file.replace(/\.md$/, '');
  const fullPath = path.join(USE_CASES_DIR, file);
  const raw = fs.readFileSync(fullPath, 'utf8');
  const fileErrors = [];

  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug.length < 8 || slug.length > 85) {
    fileErrors.push(`Invalid slug "${slug}" (must be clean lowercase kebab-case, 8–85 chars)`);
  }

  const parsed = parseFrontmatter(raw);
  if (!parsed) {
    fileErrors.push('Missing YAML frontmatter block');
  } else {
    const { fmRaw, body } = parsed;
    const title = extractScalar(fmRaw, 'title');
    const dept = extractScalar(fmRaw, 'department');
    const jobSlug = extractScalar(fmRaw, 'jobSlug');
    const readiness = extractScalar(fmRaw, 'readiness');
    const teamSize = extractScalar(fmRaw, 'teamSize');
    const sourceUrl = extractScalar(fmRaw, 'sourceUrl');
    const tools = extractInlineArray(fmRaw, 'tools');

    if (title.length < 12) fileErrors.push('title is missing or too short');
    if (!VALID_DEPARTMENTS.has(dept)) fileErrors.push(`Invalid department "${dept}"`);
    if (!validJobs.has(jobSlug)) fileErrors.push(`Unknown jobSlug "${jobSlug}" (not in src/data/jobs.ts)`);
    if (!VALID_READINESS.has(readiness)) fileErrors.push(`Invalid readiness "${readiness}"`);
    if (!VALID_TEAM_SIZES.has(teamSize)) fileErrors.push(`Invalid teamSize "${teamSize}"`);

    if (!tools.length) {
      fileErrors.push('tools array must contain at least 1 valid tool slug');
    } else {
      for (const t of tools) {
        if (!validTools.has(t)) fileErrors.push(`Unknown tool slug "${t}" (not in src/data/tools.ts)`);
      }
    }

    if (!sourceUrl.startsWith('https://') || /example\.com|localhost/i.test(sourceUrl)) {
      fileErrors.push(`sourceUrl must be a real https:// URL (got "${sourceUrl}")`);
    }
    for (const pat of AFFILIATE_PATTERNS) {
      if (pat.test(raw)) fileErrors.push(`Potential affiliate query parameter detected (${pat})`);
    }
    if (/http:\/\//i.test(raw)) {
      fileErrors.push('Insecure http:// URL found; use https:// only');
    }
    if (!fmRaw.includes('caveats:')) {
      fileErrors.push('Missing required caveats section');
    }
    if (!fmRaw.includes('promptTemplate:') || !/\[[^\[\]\n]{2,90}\]/.test(fmRaw)) {
      fileErrors.push('promptTemplate must exist and include at least one [bracketed placeholder]');
    }

    const words = body.split(/\s+/).filter(Boolean).length;
    if (words < 90) {
      fileErrors.push(`Body too thin (${words} words; minimum 90 words)`);
    }

    const lowerAll = raw.toLowerCase();
    for (const phrase of BANNED_PHRASES) {
      if (lowerAll.includes(phrase)) {
        fileErrors.push(`Banned AI-hype / leaked phrase detected: "${phrase}"`);
      }
    }
  }

  if (fileErrors.length) {
    errors += fileErrors.length;
    console.error(`\n✗ ${file}`);
    for (const err of fileErrors) console.error(`  - ${err}`);
  }
}

if (errors > 0) {
  console.error(`\nContent validation FAILED with ${errors} error(s) across ${files.length} files.`);
  process.exit(1);
}

console.log(`✓ Content validation passed: ${files.length} verified use cases, 0 errors.`);
