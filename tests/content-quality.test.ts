import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { TOOLS } from '../src/data/tools.ts';
import { DEPARTMENTS } from '../src/data/departments.ts';
import { JOB_HUBS, MIN_CASES_FOR_INDEX } from '../src/data/jobs.ts';

test('content validator passes with zero errors', () => {
  const out = execFileSync('node', ['scripts/validate-content.mjs'], { encoding: 'utf8' });
  assert.match(out, /Content validation passed/);
});

test('all 28 tools have clean HTTPS non-affiliate URLs', () => {
  assert.equal(TOOLS.length, 28);
  const slugs = new Set<string>();
  for (const tool of TOOLS) {
    assert.ok(!slugs.has(tool.slug), `Duplicate tool slug: ${tool.slug}`);
    slugs.add(tool.slug);
    assert.ok(tool.homepage.startsWith('https://'), `Tool ${tool.slug} homepage must be https`);
    assert.ok(tool.changelogUrl.startsWith('https://'), `Tool ${tool.slug} changelog must be https`);
    assert.ok(!/[?&](ref|via|aff|affiliate)=/i.test(tool.homepage), `No affiliate links allowed: ${tool.slug}`);
  }
});

test('every department and job hub has at least MIN_CASES_FOR_INDEX verified use cases', () => {
  const dir = path.join(process.cwd(), 'src/content/use-cases');
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.md'));
  const contents = files.map((f) => fs.readFileSync(path.join(dir, f), 'utf8'));

  for (const dept of DEPARTMENTS) {
    const count = contents.filter((c) => new RegExp(`^department:\\s*["']?${dept.id}["']?`, 'm').test(c)).length;
    assert.ok(count >= MIN_CASES_FOR_INDEX, `Department ${dept.id} has only ${count} cases`);
  }

  for (const job of JOB_HUBS) {
    const count = contents.filter((c) => new RegExp(`^jobSlug:\\s*["']?${job.slug}["']?`, 'm').test(c)).length;
    assert.ok(count >= MIN_CASES_FOR_INDEX, `Job hub ${job.slug} has only ${count} cases`);
  }
});
