import assert from 'node:assert/strict';
import test from 'node:test';
import { selectReleaseQueue, isQuotaFailure, selectSearchSources } from '../src/lib/news/release-budget.ts';
import { listWatchedSources } from '../src/config/news-sources.ts';

test('quota recovery shares the generation budget; quality failures and review items are not retried', () => {
  const item = (id: number, editorial_status: string, rejection_reasons: string[] = []) => ({ id, editorial_status, rejection_reasons });
  const queue = selectReleaseQueue([
    item(1, 'failed', ['quality gate rejected']),
    item(2, 'needs_review'),
    item(3, 'failed', ['credit_balance_exhausted']),
    item(4, 'researched'), item(5, 'researched'), item(6, 'researched'),
  ]);
  assert.deepEqual(queue.map((item) => item.id), [3, 4, 5]);
  assert.equal(isQuotaFailure('429 rate_limit_exceeded'), false);
  assert.equal(isQuotaFailure('429 insufficient_quota'), true);
});

test('company and paid-search budgets hold, with Grok and Seedance counted once', () => {
  const sources = listWatchedSources();
  assert.equal(sources.length, 28);
  const paid = sources.filter((source) => source.adapter === 'web_search');
  assert.ok(paid.length <= 7);
  assert.ok(selectSearchSources(paid, 0).length <= 6);
  assert.equal(new Set([...selectSearchSources(paid, 0), ...selectSearchSources(paid, 12 * 3_600_000)]).size, paid.length);
  assert.equal(sources.filter((source) => source.products?.includes('Grok')).length, 1);
  assert.equal(sources.filter((source) => source.products?.includes('Seedance')).length, 1);
  for (const slug of ['suno', 'higgsfield', 'heygen', 'midjourney', 'black-forest-labs']) {
    assert.ok(sources.some((source) => source.slug === slug));
  }
});
