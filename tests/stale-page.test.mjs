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

test('近期交手 reads back five seasons at a time, only until it has the last ten (Jay 12-14), and a club\'s every competition', async () => {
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
  assert.ok(asked.every(t => t.includes('/soccer/all/teams/189/')), 'every competition, not the league\'s alone');
  // Ten found: no further back.
  asked.length = 0;
  for (let y = 2017; y <= 2026; y++) by[y] = [...(by[y] || []), meet(`m${y}`, `${y}-04-01T00:00Z`, ['190', '1'], ['9728', '1'])];
  const ten = await meetingsOf('mls', '190', '9728', Date.parse('2026-12-19T02:00Z'));
  assert.equal(ten.h2h.n, 10);
  const years = new Set(asked.map(t => /season=(\d{4})/.exec(t)?.[1]));
  assert.ok(years.has('2017') && !years.has('2016'), 'stopped once it had ten');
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

// Jay 12-14: "soccer only provide match up history up to last 5".
test("soccer's 近期交手 the last ten: ESPN's five, then the clubs' older meetings, a friendly never, a shootout a draw", async () => {
  const by = { 2024: [meet('o1', '2024-10-01T19:00Z', ['359', '2'], ['363', '0']), { ...meet('f1', '2024-07-20T19:00Z', ['359', '1'], ['363', '3']), league: { name: 'Club Friendly' } }], 2023: [meet('o2', '2023-10-01T19:00Z', ['363', '1'], ['359', '1']), meet('o3', '2023-04-01T19:00Z', ['359', '3'], ['363', '1'])], 2022: [meet('o4', '2022-10-01T19:00Z', ['363', '2'], ['359', '2'])] };
  by[2022][0].competitions[0].competitors[0].winner = true; // a shootout 363 won
  const asked = [];
  globalThis.fetch = async url => {
    const u = new URL(url);
    const answer = t => (asked.push(t), JSON.stringify({ events: by[/season=(\d{4})/.exec(t)?.[1]] || [] }));
    if (u.searchParams.get('batch')) return new Response(`${u.searchParams.getAll('u').map((t, i) => JSON.stringify({ i, s: 200, b: answer(t) })).join('\n')}\n`);
    return new Response(answer(u.searchParams.get('url') || String(url)));
  };
  const { soccerMeetings } = await import('../public/lib/espn.mjs');
  const g = (id, date, h, a) => ({ id, date, home: { id: h[0], score: h[1] }, away: { id: a[0], score: a[1] } });
  const espn5 = ['2026-09', '2026-03', '2025-12', '2025-08', '2025-02'].map((d, i) => g(`e${i}`, `${d}-01T19:00Z`, ['359', '1'], ['363', '0']));
  // (One of ESPN's five a preseason friendly, as its own list has them: Arsenal–Spurs in Hong Kong, 2025-07.)
  espn5[3] = { ...espn5[3], friendly: true };
  const data = { header: { id: 'now', season: { year: 2026 }, competitions: [{ date: '2026-12-20T17:30Z', competitors: [{ team: { id: '359' } }, { team: { id: '363' } }] }] } };
  // (ESPN's own list as parseSummary makes it: a tally, no kind; behind a season series the way ESPN may put one.)
  const sm = { series: [{ summary: '', events: [], games: [], wins: {} }, { summary: '', events: [], games: espn5, h2h: { n: 5, wins: { 359: 5 }, draws: 0 } }] };
  const s = (await soccerMeetings('epl', data, sm)).series[1];
  assert.deepEqual(s.games.map(x => x.id), ['e0', 'e1', 'e2', 'e4', 'o1', 'o2', 'o3', 'o4'], "ESPN's five, then the older ones; never a friendly, either's");
  assert.deepEqual(s.h2h, { n: 8, wins: { 359: 6 }, draws: 2 }, 'the shootout a draw');
  assert.equal(s.games.at(-1).pens, true);
  assert.ok(asked.length && asked.every(t => t.includes('/soccer/all/')));
  // Fewer than five from ESPN: they've met no more; nothing read.
  asked.length = 0;
  const few = { series: [{ ...sm.series[1], games: espn5.slice(0, 3) }] };
  assert.equal(await soccerMeetings('epl', data, few), few);
  assert.equal(asked.length, 0);
  // Fewer, one a friendly: nothing read, the friendly gone and the count made again.
  const withFriendly = { series: [{ ...sm.series[1], games: espn5.slice(2, 4), h2h: { n: 2, wins: { 359: 2 }, draws: 0 } }] };
  const kept = (await soccerMeetings('epl', data, withFriendly)).series[0];
  assert.deepEqual([kept.games.map(x => x.id), kept.h2h], [['e2'], { n: 1, wins: { 359: 1 }, draws: 0 }]);
  assert.equal(asked.length, 0);
  const { isFriendly } = await import('../public/lib/espn.mjs');
  assert.ok(isFriendly({ uid: 's:600~l:19834~e:735610' }) && isFriendly({ league: { slug: 'friendly.emirates_cup' } }) && !isFriendly({ league: { slug: 'eng.league_cup', id: '3920' } }));
});

// Jay 12-18: the 2026 MLS Cup showed five meetings back to 2017, "such an old data": ESPN's own five, and
// nothing older found in nine seasons, where the clubs had met ten times since 2012.
test("soccer's 近期交手 reaches back far enough for two clubs that meet once a year or less", async () => {
  const at = { 2024: '06-15', 2022: '06-27', 2019: '07-17', 2018: '05-26', 2017: '08-13', 2016: '06-18', 2015: '06-27', 2014: '03-22', 2013: '06-16', 2012: '05-12' };
  const by = Object.fromEntries(Object.entries(at).map(([y, d]) => [y, [meet(`v${y}`, `${y}-${d}T23:00Z`, ['189', '1'], ['9727', '0'])]]));
  const asked = [];
  globalThis.fetch = async url => {
    const u = new URL(url);
    const answer = t => (asked.push(t), JSON.stringify({ events: by[/season=(\d{4})/.exec(t)?.[1]] || [] }));
    if (u.searchParams.get('batch')) return new Response(`${u.searchParams.getAll('u').map((t, i) => JSON.stringify({ i, s: 200, b: answer(t) })).join('\n')}\n`);
    return new Response(answer(u.searchParams.get('url') || String(url)));
  };
  const { soccerMeetings } = await import('../public/lib/espn.mjs');
  const g = y => ({ id: `v${y}`, date: `${y}-${at[y]}T23:00Z`, home: { id: '189', score: '1' }, away: { id: '9727', score: '0' } });
  const espn5 = [2024, 2022, 2019, 2018, 2017].map(g);
  const data = { header: { id: 'cup', season: { year: 2026 }, competitions: [{ date: '2026-12-19T02:00Z', competitors: [{ team: { id: '9727' } }, { team: { id: '189' } }] }] } };
  const s = (await soccerMeetings('mls', data, { series: [{ summary: '', events: [], games: espn5, h2h: { n: 5, wins: { 189: 5 }, draws: 0 } }] })).series[0];
  assert.equal(s.games.length, 10, 'ten, back to 2012');
  assert.equal(s.games.at(-1).id, 'v2012');
  // (No more than three rounds of reads: the sheet waits on them.)
  assert.ok(new Set(asked.map(t => /season=(\d{4})/.exec(t)?.[1])).size <= 18);
});

// Jay 12-14: a meeting opens to its sheet "only up to what we currently support", "also the season".
test('a past meeting opens only in a league the app has, inside the season it keeps', async () => {
  const { meetingOpens } = await import('../public/lib/meetings.mjs');
  const { meetingLeague } = await import('../public/lib/espn.mjs');
  // Which league: ESPN's slug (a club's schedule) or the id in its uid (ESPN's own head-to-head).
  assert.equal(meetingLeague({ league: { slug: 'eng.1', id: '700' } }), 'epl');
  assert.equal(meetingLeague({ uid: 's:600~l:775~e:401' }), 'ucl');
  assert.equal(meetingLeague({ league: { slug: 'eng.league_cup', id: '3920' } }), null, 'the Carabao Cup: not one the app has');
  const bounds = k => ({ epl: { from: '2026-08-14', to: '2027-05-30' }, ucl: { from: '2026-07-01', to: '2027-06-01' } })[k] || null;
  assert.equal(meetingOpens({ league: 'epl', date: '2026-10-04T14:00Z' }, bounds), true, "this season's");
  assert.equal(meetingOpens({ league: 'epl', date: '2026-03-01T16:30Z' }, bounds), false, "last season's: not kept");
  assert.equal(meetingOpens({ league: 'epl', date: '2026-08-13T23:30Z' }, bounds), true, "the season's first day in Taiwan (14 Aug 07:30)");
  assert.equal(meetingOpens({ league: null, date: '2026-10-04T14:00Z' }, bounds), false, 'a cup the app hasn\'t');
  assert.equal(meetingOpens({ league: 'mls', date: '2019-10-04T14:00Z' }, bounds), true, 'no bounds known: as the date strip, any');
});

// Jay 12-14: "What about fucking baseball you can't ignore any sport": CPBL's and TPBL's 近期交手 too.
test("CPBL's and TPBL's 近期交手: their own month lists back from the game, the last ten, a called-off game never", async () => {
  const { asiaMeetings } = await import('../public/lib/espn.mjs');
  const asked = [];
  const team = (en, zh) => ({ en, zh });
  const [lions, brothers, hawks] = [team('Uni-President Lions', '統一7-ELEVEn獅'), team('CTBC Brothers', '中信兄弟'), team('TSG Hawks', '台鋼雄鷹')];
  // Four meetings a month, March to October 2026; one called off; one a tie; a game of others.
  const month = ym => {
    asked.push(ym);
    const [y, m] = ym.split('-').map(Number);
    if (y !== 2026 || m < 3 || m > 10) return [];
    return [1, 8, 15, 22].map(d => ({ id: `${ym}-${d}`, start: `${ym}-${String(d).padStart(2, '0')}T10:35:00Z`, home: d === 8 ? brothers : lions, away: d === 8 ? lions : brothers, homeScore: d === 15 ? 3 : 5, awayScore: 3, state: ym === '2026-10' && d === 22 ? 'void' : 'post' })).concat([{ id: `${ym}-x`, start: `${ym}-02T10:35:00Z`, home: lions, away: hawks, homeScore: 1, awayScore: 0, state: 'post' }]);
  };
  const s = await asiaMeetings('cpbl', 'Uni-President Lions', 'CTBC Brothers', Date.parse('2026-10-25T10:35:00Z'), { monthOf: async ym => month(ym) });
  assert.equal(s.h2h.n, 10);
  assert.deepEqual(s.games.slice(0, 3).map(g => g.id), ['2026-10-15', '2026-10-8', '2026-10-1'], 'the newest first; the called-off one and the other sides never');
  assert.equal(s.games[0].home.score, '3');
  assert.ok(s.h2h.draws >= 2, 'a tie a draw');
  assert.deepEqual(asked, ['2026-10', '2026-09', '2026-08', '2026-07', '2026-06', '2026-05'], 'six months read, enough for ten');
  assert.equal(s.games[0].league, 'cpbl');
  assert.equal(await asiaMeetings('cpbl', 'Uni-President Lions', 'TSG Hawks', Date.parse('2020-01-01'), { monthOf: async () => [] }), null);
  assert.equal(await asiaMeetings('nba', 'a', 'b'), null, "ESPN's leagues read their own way");
});
