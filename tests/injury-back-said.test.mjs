// Jay 12-03: a player's injury card "look better" (右腹部 / 明天回歸 / 對鵜鶘 出賽存疑 / 昨天更新).
// Its 回歸 line read the other way from the report's line for the same day (back tomorrow, and
// questionable tomorrow); that day's report line says it, once. The card: the status on the
// title's line, then a line each with its day in grey, no rule or column of days.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { injuryFacts, backDay, backSaidBetter } from '../public/lib/injurynote.mjs';

test("the day he's due back said by the report's line for it, not a 回歸 beside it", () => {
  // Coby White, 12-07: back 12-08 (ESPN's US date, our next morning), questionable for that game.
  const white = injuryFacts("White (back) is listed as questionable for Monday's game in Toronto.", { date: '2026-12-07T05:10Z', today: '2026-12-07' });
  assert.equal(backSaidBetter(backDay('2026-12-07'), white), true);
  // Luguentz Dort: back 12-09, the report about 12-05's game: both lines stay.
  const dort = injuryFacts("Dort (shoulder) won't return to Friday's game against the 76ers.", { date: '2026-12-05T03:00Z', today: '2026-12-07' });
  assert.equal(backSaidBetter(backDay('2026-12-08'), dort), false);
  assert.equal(backSaidBetter('', white), false);

  const sheets = readFileSync(new URL('../public/sheets.js', import.meta.url), 'utf8');
  const card = sheets.slice(sheets.indexOf('function injuryCard('), sheets.indexOf('// A team\'s card: the most serious first'));
  assert.ok(card.includes('!backSaidBetter(inj.back ? backDay(inj.back, localDate) : \'\', facts)'));
  assert.ok(card.includes("el('div', { class: 'player-inj-head' }, [fitLine(el('strong'"), 'the status on the title\'s line');
  const css = readFileSync(new URL('../public/styles.css', import.meta.url), 'utf8');
  assert.ok(!css.includes('.player-inj-facts'), 'no rule and column of days');
});
