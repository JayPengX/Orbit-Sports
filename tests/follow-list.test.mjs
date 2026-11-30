// Jay 11-30: "I followed quite a lot of teams, redesign so it's easier to see all of them": 追蹤's
// 球隊 is one card a league, a row a team (no longer a big card each).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test("追蹤's teams: a row each, grouped by league", () => {
  const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../public/styles.css', import.meta.url), 'utf8');
  assert.match(app, /section\(L\(\{ zh: '球隊', en: 'Teams' \}\), teamList\(teams\)\)/);
  assert.doesNotMatch(app, /function teamCard\(/);
  assert.match(css, /^\.tfc-row \{[^}]*min-height: 60px/m);
});
