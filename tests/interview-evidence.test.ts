import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const base = 'public/downloads/interview-evidence/';
const run = (file: string) => spawnSync('python3', [base + 'validate.py', base + 'interviews.json', file], { encoding: 'utf8' });
test('downloadable example passes; invented quotes, unknown sources and duplicate IDs fail', () => {
  assert.equal(run(base + 'evidence.json').status, 0);
  const dir = mkdtempSync(join(tmpdir(), 'aib-evidence-'));
  try {
    for (const mutate of [
      (rows: any[]) => { rows[0].quote = 'Invented willingness to pay'; },
      (rows: any[]) => { rows[0].interview_id = 'missing'; },
      (rows: any[]) => { rows[1].id = rows[0].id; },
      (rows: any[]) => { rows[0].quote = ''; },
    ]) {
      const rows = JSON.parse(readFileSync(base + 'evidence.json', 'utf8'));
      mutate(rows);
      const file = join(dir, 'invalid.json');
      writeFileSync(file, JSON.stringify(rows));
      assert.equal(run(file).status, 1);
    }
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
