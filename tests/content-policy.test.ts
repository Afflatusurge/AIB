import { test } from 'node:test';
import assert from 'node:assert/strict';
import { canFeature, hasSupportedRating, isWithheld, isHttpUrl } from '../src/lib/content-policy.ts';

test('a CMS feature flag and rating are not sufficient evidence', () => {
  assert.equal(canFeature({}), false);
  assert.equal(hasSupportedRating({ rating: 4.8 }), false);
});
test('documentation can be selected without masquerading as a hands-on score', () => {
  const item = { sourceUrl: 'https://example.com/source', reviewedAt: '2026-09-14', reviewer: 'Editor', evidenceType: 'documentation', rating: 4.8 };
  assert.equal(canFeature(item), true);
  assert.equal(hasSupportedRating(item), false);
  assert.equal(hasSupportedRating({ ...item, evidenceType: 'hands-on', methodologyUrl: 'https://example.com/tests' }), true);
  assert.equal(hasSupportedRating({ ...item, evidenceType: 'hands-on', methodologyUrl: 'javascript:alert(1)' }), false);
});
test('withholding is section scoped and independent of language', () => {
  assert.equal(isWithheld('cases', 'ai-education-course-creator'), true);
  assert.equal(isWithheld('tools', 'ai-education-course-creator'), false);
  assert.equal(isWithheld('cases', 'ai-support-productivity-evidence'), false);
});
test('unsafe sources and incomplete review do not qualify for homepage promotion', () => {
  assert.equal(isHttpUrl('javascript:alert(1)'), false);
  assert.equal(canFeature({ sourceUrl: 'https://example.com', reviewedAt: '2026-09-14' }), false);
  assert.equal(canFeature({ sourceUrl: 'data:text/html,test', reviewedAt: '2026-09-14', reviewer: 'Editor' }), false);
});
