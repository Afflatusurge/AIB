import test from 'node:test';
import assert from 'node:assert/strict';
import { toolSlugForBrief } from '../src/lib/watchlist-match.ts';

test('maps official domains to watched tools', () => {
  assert.equal(toolSlugForBrief({ sourceUrl: 'https://openai.com/index/x', title: 'Anything' }), 'openai');
  assert.equal(toolSlugForBrief({ sourceUrl: 'https://blogs.nvidia.com/blog/x', title: 'x' }), 'nvidia');
});

test('falls back to product names in the title', () => {
  assert.equal(toolSlugForBrief({ sourceUrl: 'https://techcrunch.com/a', title: 'Anthropic ships Claude Code update' }), 'anthropic');
  assert.equal(toolSlugForBrief({ sourceUrl: 'https://techcrunch.com/a', title: 'Cursor 3 arrives' }), 'cursor');
  assert.equal(toolSlugForBrief({ sourceUrl: 'https://techcrunch.com/a', title: 'Gemini 4 发布' }), 'google-ai');
});

test('does not match generic words', () => {
  assert.equal(toolSlugForBrief({ sourceUrl: 'https://techcrunch.com/a', title: 'Move the cursor with an agent' }), null);
  assert.equal(toolSlugForBrief({ sourceUrl: '', title: 'Startup raises Series A' }), null);
});
