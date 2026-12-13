// Jay 12-13: the schedule page's 第 16 輪 came a second after the day, at every open: the season was
// read and counted each time. The count is kept on the phone (fx.rounds): the round is there on the
// first draw, and counted again behind it.
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };

const game = (id, day) => ({ id, kind: 'match', league: 'epl', start: `2026-${day}T15:00:00Z`, status: { state: 'pre' }, home: { id: '1' }, away: { id: '2' } });

test("a football day's round from the phone's kept count, at once", async () => {
  store.set('fx.rounds', JSON.stringify({ 'epl|2026': { at: Date.now(), m: { 760001: 16, 760002: 17 } } }));
  // (Nothing read: the count behind fails here, and the kept rounds stand.)
  globalThis.fetch = async () => { throw new Error('offline'); };
  const { weekOf } = await import('../public/lib/espn.mjs');
  assert.equal(weekOf(game('760001', '12-13')), 16, 'drawn with the day, not after it');
  assert.equal(weekOf(game('760002', '12-20')), 17);
  await new Promise(r => setTimeout(r, 50));
  assert.equal(weekOf(game('760001', '12-13')), 16, 'a failed count behind never takes it away');
});

test('a season counted is kept for the next open', async () => {
  // Another season, never counted on this phone: read (two games of one side, rounds 1 and 2), then kept.
  const ev = (id, date) => ({ id, date, season: { year: 2027, type: 1 }, competitions: [{ competitors: [{ homeAway: 'home', team: { id: '1', displayName: 'A' } }, { homeAway: 'away', team: { id: id === 'x1' ? '2' : '3', displayName: 'B' } }], status: { type: { state: 'pre' } } }], status: { type: { state: 'pre' } } });
  const page = { leagues: [{ season: { year: 2027, startDate: '2027-08-01T00:00Z', endDate: '2028-06-01T00:00Z' } }], events: [ev('x1', '2027-08-14T14:00Z'), ev('x2', '2027-08-21T14:00Z')] };
  globalThis.fetch = async url => new Response(String(url).includes('2027') ? JSON.stringify(page) : '{"events":[]}', { status: 200, headers: { 'content-type': 'application/json' } });
  const { weekOf } = await import('../public/lib/espn.mjs');
  const e = { ...game('x2', '12-20'), start: '2027-08-21T14:00:00Z' };
  assert.equal(weekOf(e), null, 'never counted here: not known yet');
  await new Promise((r, j) => (weekOf(e, r), setTimeout(() => j(new Error('never counted')), 4000)));
  assert.equal(weekOf(e), 2);
  assert.equal(JSON.parse(store.get('fx.rounds'))['epl|2027']?.m?.x2, 2, 'kept on the phone');
});

// Jay 12-13: the round was on the day's schedule only, never on a team's or a player's games. A team's
// game and a player's logged one ({ id, league, date }) say theirs; a game without one says nothing.
test("a team's game and a player's logged game say their round", async () => {
  store.set('fx.rounds', JSON.stringify({ 'epl|2024': { at: Date.now(), m: { 760001: 16 } }, 'ucl|2024': { at: Date.now(), m: { 770001: 6 } } }));
  globalThis.fetch = async () => { throw new Error('offline'); };
  // (A season of its own: the tests above count theirs behind, in the same module.)
  const old = id => ({ ...game(id, '12-14'), start: '2024-12-14T15:00:00Z' });
  const { roundTag } = await import('../public/lib/espn.mjs');
  assert.equal(roundTag(old('760001')), '第 16 輪');
  assert.equal(roundTag(old('760001'), 'en'), 'Matchweek 16');
  assert.equal(roundTag({ id: '760001', league: 'epl', date: '2024-12-14T15:00Z', opp: {} }), '第 16 輪', "a player's game log");
  assert.equal(roundTag({ ...old('770001'), league: 'ucl' }), '第 6 比賽日');
  assert.equal(roundTag({ ...old('760001'), round: 'final' }), '', 'a stage of its own: none');
  assert.equal(roundTag({ id: '1', league: '', date: '2026-12-13' }), '', 'no league: none');
});
