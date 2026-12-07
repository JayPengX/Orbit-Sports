import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FUTURES } from '../public/lib/futures.mjs';

const read = f => readFileSync(new URL(`../public/${f}`, import.meta.url), 'utf8');

// Jay 12-07: 排名's 奪冠機率 stood a row a team, half the screen, stuck to the table, with a
// "Polymarket" tag; 數據's 金靴 left the card's right half empty; MLS's first place is another prize.
test('the odds cards: two teams a row, apart from the table, no source named, 總冠軍 for play-offs', () => {
  const sheets = read('sheets.js');
  const css = read('styles.css');
  assert.doesNotMatch(sheets, /text: 'Polymarket'/);
  assert.match(css, /\.fo-strip \{ display: grid; grid-template-columns: repeat\(2, minmax\(0, 1fr\)\);/);
  assert.match(css, /\.fo-title \{ margin-bottom: 12px; \}/);
  assert.match(css, /\.fo-one \.fo-person \.leader-text > span \{ display: flex;/);
  assert.match(sheets, /final \? \(en \? 'Championship odds' : '總冠軍機率'\)/);
  assert.match(sheets, /one \? \(en \? `\$\{one\.en\} odds` : `\$\{one\.zh\}機率`\)/);
  assert.deepEqual(Object.keys(FUTURES).filter(k => FUTURES[k].final).sort(), ['mlb', 'mls', 'nba', 'nfl']);
  assert.match(read('app.js'), /S\.titleOddsCard\(f\.title, now\.flatMap\(g => g\.rows \|\| \[\]\), league, \{ final: FUTURES\[league\]\?\.final \}\)/);
});
