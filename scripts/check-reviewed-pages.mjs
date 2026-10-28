import assert from 'node:assert/strict';
import { load } from 'cheerio';

const base = process.argv[2] || 'http://127.0.0.1:4321';
const articles = [
  ['tools', 'choose-ai-app-builder'],
  ['cases', 'ai-support-productivity-evidence'],
  ['playbooks', 'interview-to-evidence'],
];
for (const lang of ['en', 'zh', 'ja']) {
  for (const [section, slug] of articles) {
    const path = `/${lang}/${section}/${slug}/`;
    const response = await fetch(new URL(path, base));
    assert.equal(response.status, 200, path);
    const $ = load(await response.text());
    assert.equal($('h1').length, 1, `${path}: article heading`);
    assert.ok($('article h2').length >= 3, `${path}: rendered Markdown body`);
    for (const link of $('a[href^="#"]').toArray()) {
      const id = $(link).attr('href').slice(1);
      assert.ok($('[id]').toArray().some(el => $(el).attr('id') === id), `${path}: anchor ${id}`);
    }
    for (const link of $('a[href^="/downloads/"]').toArray()) {
      const result = await fetch(new URL($(link).attr('href'), base));
      assert.equal(result.status, 200, `${path}: download`);
      assert.ok((await result.text()).length > 50, `${path}: nonempty download`);
    }
    console.log(`PASS ${path}`);
  }
  const removed = await fetch(new URL(`/${lang}/cases/ai-education-course-creator/`, base));
  assert.equal(removed.status, 404, `${lang}: withheld article`);
}
console.log('PASS all 9 articles, anchors, linked downloads, and 3 withheld routes');
