// Jay 11-27: with 填滿空檔 on and none of their own games, one filled game sat alone in a small row,
// where it off gave the day's big card and its picks. Fill only games on TV here, only around theirs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('填滿空檔 fills around their own games only, and only with games on TV here', () => {
  const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  const line = app.split('\n').find(l => l.includes('const fillPool = () =>'));
  assert.match(line, /rank\(filtered\(mine\), 1, pctx, past\)\[0\]\.length/);
  assert.match(line, /\.filter\(onTv\)/);
});
