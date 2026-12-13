// Jay 12-13: an NBA team's 接下來 stopped at 1/9 (its 15th game), a Premier League club's ran to
// March. The list is paged, never cut: the rest is a tap away (再看 15 場) to the season's last game.
import test from 'node:test';
import assert from 'node:assert/strict';
import { aheadPage, AHEAD_STEP } from '../public/lib/espn.mjs';

test("a team's games to come: the first 15, then 15 more a tap, to the season's last", () => {
  // An NBA side's 50 left: one every two and a half days to mid-April.
  const games = Array.from({ length: 50 }, (_, i) => ({ id: String(i), start: new Date(Date.parse('2026-12-14T00:00Z') + i * 2.5 * 86_400_000).toISOString() }));
  let shown = AHEAD_STEP;
  let page = aheadPage(games, shown);
  assert.equal(page.rows.length, 15);
  assert.equal(page.more, 15, 'more to come is offered');
  while (page.more) page = aheadPage(games, (shown += AHEAD_STEP));
  assert.equal(page.rows.length, 50);
  assert.equal(page.rows.at(-1).start.slice(0, 7), '2027-04', 'the season reached its end');
  // A short list: all of it, nothing offered.
  assert.deepEqual(aheadPage(games.slice(0, 9)), { rows: games.slice(0, 9), more: 0 });
  // The last tap offers only what's left.
  assert.equal(aheadPage(games, 45).more, 5);
});

