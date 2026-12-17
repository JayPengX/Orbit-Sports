// Jay 12-17: the 轉播 tab's lead game had both clubs' rows grey (black in dark) while 首頁's are each
// on its club's colour: app.js drew it with heroGame and never painted it (look.paintHero).
// Every lead card app.js draws is painted.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('every lead game card is painted in its clubs\' colours', async () => {
  const src = await readFile(new URL('../public/app.js', import.meta.url), 'utf8');
  const calls = [...src.matchAll(/heroGame\(/g)].map(m => {
    const line = src.slice(src.lastIndexOf('\n', m.index) + 1, src.indexOf('\n', m.index));
    return { line, painted: /look\.paintHero\(\s*$/.test(src.slice(0, m.index)) };
  });
  assert.ok(calls.length >= 3, 'app.js draws lead cards');
  for (const c of calls) assert.ok(c.painted, `not painted: ${c.line.trim()}`);
});

test('a finished lead game marks its winner by the bright score alone, no 勝 word', async () => {
  // (Jay 12-17: "the 勝 text is so ugly, remove it": the loser's side is already dimmed.)
  const cards = await readFile(new URL('../public/cards.js', import.meta.url), 'utf8');
  assert.doesNotMatch(cards, /hc-result/);
});
