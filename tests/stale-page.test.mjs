// Jay 12-13: the MLS Cup was set (新英格蘭 v 溫哥華) but home, the day and the bracket said 待定 v 待定,
// and its sheet had no 近期交手. ESPN's day page and game page still listed "TBD Home" v "TBD Away";
// its month page had the two and the real time. A day's TBD game is taken from the month page, and
// the sheet counts the two sides' meetings from their schedules when the game page has none.
import test from 'node:test';
import assert from 'node:assert/strict';

globalThis.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
const { behindPage, fresherCopies, meetingsFrom } = await import('../public/lib/espn.mjs');

const tbd = { id: '401938809', kind: 'match', league: 'mls', usDay: '20261218', start: '2026-12-18T20:00Z', status: { state: 'pre' }, home: { id: '131556', name: 'TBD Home' }, away: { id: '131554', name: 'TBD Away' } };
const set = { id: '401938809', kind: 'match', league: 'mls', usDay: '20261218', start: '2026-12-19T02:00Z', status: { state: 'pre' }, home: { id: '9727', name: 'Vancouver Whitecaps' }, away: { id: '189', name: 'New England Revolution' } };

test("a day page's TBD final takes the month page's two sides and time", () => {
  assert.equal(behindPage(tbd), true);
  assert.equal(behindPage(set), false);
  const other = { ...set, id: '1', home: { id: '1', name: 'A' }, away: { id: '2', name: 'B' } };
  const [final, kept] = fresherCopies([tbd, other], [{ ...set, usDay: '20261219' }]);
  assert.equal(final.home.name, 'Vancouver Whitecaps');
  assert.equal(final.away.name, 'New England Revolution');
  assert.equal(final.start, '2026-12-19T02:00Z', 'the real time, not the placeholder');
  assert.equal(final.usDay, '20261218', 'kept on the day it was read for');
  assert.equal(kept, other, 'a known game is never swapped');
  // (A month page just as behind changes nothing.)
  assert.equal(fresherCopies([tbd], [tbd])[0], tbd);
});

const meet = (id, date, home, away) => ({
  id, date,
  competitions: [{ status: { type: { completed: true } }, competitors: [
    { homeAway: 'home', team: { id: home[0], displayName: home[0] }, score: { displayValue: home[1] }, winner: home[1] > away[1] },
    { homeAway: 'away', team: { id: away[0], displayName: away[0] }, score: { displayValue: away[1] }, winner: away[1] > home[1] },
  ] }],
});

test("近期交手 from the two sides' schedules: their meetings, newest first, each once", () => {
  const y2024 = { events: [meet('a', '2024-06-15T23:30Z', ['189', '3'], ['9727', '2']), meet('x', '2024-07-01T23:30Z', ['189', '1'], ['7', '0'])] };
  const y2022 = { events: [meet('b', '2022-06-27T02:30Z', ['9727', '0'], ['189', '0'])] };
  const s = meetingsFrom([y2024, y2022, y2024, null], '189', '9727', Date.parse('2026-12-19'));
  assert.equal(s.h2h.n, 2, 'only the two of them, each once');
  assert.deepEqual(s.h2h.wins, { 189: 1 });
  assert.equal(s.h2h.draws, 1);
  assert.deepEqual(s.games.map(g => g.id), ['a', 'b']);
  assert.equal(s.games[0].home.score, '3');
  assert.equal(meetingsFrom([y2024], '189', '9727', Date.parse('2024-01-01')), null, 'none before the game: none');
});

test('近期交手 reads back five seasons at a time, only until it has the last five', async () => {
  const asked = [];
  const by = { 2024: [meet('a', '2024-06-15T23:30Z', ['189', '3'], ['9727', '2'])], 2022: [meet('b', '2022-06-27T02:30Z', ['9727', '0'], ['189', '0'])], 2019: [meet('c', '2019-07-17T23:30Z', ['189', '4'], ['9727', '0'])], 2018: [meet('d', '2018-05-26T02:00Z', ['9727', '3'], ['189', '3'])], 2017: [meet('e', '2017-08-13T23:00Z', ['189', '1'], ['9727', '0'])] };
  const answer = t => {
    asked.push(t);
    const y = /season=(\d{4})/.exec(t)?.[1];
    return JSON.stringify({ events: by[y] || [] });
  };
  globalThis.fetch = async url => {
    const u = new URL(url);
    if (u.searchParams.get('batch')) return new Response(`${u.searchParams.getAll('u').map((t, i) => JSON.stringify({ i, s: 200, b: answer(t) })).join('\n')}\n`);
    return new Response(answer(u.searchParams.get('url') || String(url)));
  };
  const { meetingsOf } = await import('../public/lib/espn.mjs');
  const s = await meetingsOf('mls', '189', '9727', Date.parse('2026-12-19T02:00Z'));
  assert.deepEqual(s.games.map(g => g.id), ['a', 'b', 'c', 'd', 'e'], 'back to 2017, as ESPN lists them');
  const years = new Set(asked.map(t => /season=(\d{4})/.exec(t)?.[1]));
  assert.ok(years.has('2017') && !years.has('2016'), 'stopped once it had five');
});

// Jay 12-14: NBA's matchup history "should include more, cause most team only play a few against each other".
test("every other sport's 近期交手: a regular-season game's last ten meetings, from the game's own season back", async () => {
  const asked = [];
  // (Four meetings a season, 2023-24 to 2026-27, filed by ESPN under 2024 … 2027.)
  const by = Object.fromEntries([2024, 2025, 2026, 2027].map(y => [y, [0, 1, 2, 3].map(i => meet(`${y}-${i}`, `${y - (i < 2 ? 1 : 0)}-${i < 2 ? '11' : '02'}-1${i}T00:30Z`, ['2', String(90 + i)], ['18', '88']))]));
  globalThis.fetch = async url => {
    const u = new URL(url);
    const answer = t => (asked.push(t), JSON.stringify({ events: by[/season=(\d{4})/.exec(t)?.[1]] || [] }));
    if (u.searchParams.get('batch')) return new Response(`${u.searchParams.getAll('u').map((t, i) => JSON.stringify({ i, s: 200, b: answer(t) })).join('\n')}\n`);
    return new Response(answer(u.searchParams.get('url') || String(url)));
  };
  const { recentMeetings, MEETINGS_MAX } = await import('../public/lib/espn.mjs');
  const game = (type, league = 'nba') => recentMeetings(league, { header: { id: 'g', season: { year: 2027, type }, competitions: [{ date: '2026-12-20T00:30Z', competitors: [{ team: { id: '2' } }, { team: { id: '18' } }] }] } });
  const s = await game(2);
  assert.equal(MEETINGS_MAX, 10);
  assert.equal(s.h2h.n, 10, 'ten, across seasons');
  assert.equal(s.games[0].id, '2027-1', "this season's first (2026-27 is ESPN's 2027, not the calendar's 2026)");
  assert.deepEqual(s.h2h.wins, { 2: 10 });
  assert.equal(await game(3), null, 'a playoff game keeps its series');
  assert.equal(await game(2, 'epl'), null, "football's head-to-head is ESPN's own");
});
