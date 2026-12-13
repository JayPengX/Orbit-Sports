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

// Jay 12-13: the standings' 最快第 17 輪 couldn't be found on a team's games (they carry no round): its
// day beside it now, the leader's 17th-round game, counted in its league alone (a club's list holds
// its Champions League and cup games too).
test("a round's day: the leader's n-th league game to come, cups not counted", async () => {
  const { nthGameAhead } = await import('../public/lib/espn.mjs');
  const g = (id, league, day, state = 'pre', extra = {}) => ({ id, league, start: `2026-${day}T15:00Z`, status: { state }, ...extra });
  const club = [g('a', 'epl', '12-06', 'post'), g('b', 'ucl', '12-10'), g('c', 'epl', '12-13'), g('d', 'facup', '12-16'), g('e', 'epl', '12-20'), g('f', 'epl', '12-23', 'pre', { other: 'Club Friendly' }), g('h', 'epl', '12-27')];
  assert.equal(nthGameAhead(club, 'epl', 1).id, 'c');
  assert.equal(nthGameAhead(club, 'epl', 2).id, 'e', 'the cup game between not counted');
  assert.equal(nthGameAhead(club, 'epl', 3).id, 'h', 'a friendly filed under the league not counted');
  assert.equal(nthGameAhead(club, 'epl', 9), null);
  // A league of one competition: every game to come.
  const nba = [g('1', 'nba', '12-13', 'post'), g('2', 'nba', '12-14'), g('3', 'nba', '12-16')];
  assert.equal(nthGameAhead(nba, 'nba', 2).id, '3');
});
