import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FUTURES, pickFuture, futuresUrl } from '../public/lib/futures.mjs';

// Jay 2026-12-07: "introduce odds to normal leaderboard so we know for example the odd of
// EPL … you don't have to show all teams cause probably only a few got the chance … and
// maybe also include MVP or whatever boot odds in 數據 tab".
const m = (g, p, more = {}) => ({ groupItemTitle: g, outcomePrices: JSON.stringify([String(p), String(1 - p)]), active: true, closed: false, volumeNum: 100, ...more });
const search = { events: [
  { title: 'EPL: Team to qualify for the 2027-28 UEFA Champions League', markets: [m('Arsenal', 0.99)] },
  { title: 'EPL: 2027 Champion', endDate: '2027-06-01', markets: [m('Arsenal', 0.695), m('Team A', 0.5), m('Other', 0.5), m('Liverpool', 0.1275), m('Manchester City', 0.083), m('Brighton', 0.0315), m('Chelsea', 0.03), m('Fulham', 0.012), m('Spurs', 0.2, { closed: true }), m('Leeds', 0.1, { volumeNum: 0 })] }
] };

test('the title’s few with a chance: likeliest first, no empty places, closed or untraded ones', () => {
  assert.deepEqual(pickFuture(search, FUTURES.epl.title[1]), [{ name: 'Arsenal', pct: 70 }, { name: 'Liverpool', pct: 13 }, { name: 'Manchester City', pct: 8 }, { name: 'Brighton', pct: 3 }, { name: 'Chelsea', pct: 3 }, { name: 'Fulham', pct: 1 }]);
  // A race over (its first 98% and up) says nothing; no event, nothing.
  assert.equal(pickFuture({ events: [{ title: 'EPL: 2027 Champion', markets: [m('Arsenal', 0.99)] }] }, FUTURES.epl.title[1]), null);
  assert.equal(pickFuture({ events: [] }, FUTURES.epl.title[1]), null);
  assert.match(futuresUrl('EPL Champion'), /public-search\?q=EPL%20Champion&events_status=active/);
});

// Jay 12-08: "If you decide to show it show 6 not 5" (two to a row, the fifth alone).
test('an even count, six at most: the next one in when it has a chance at all, else one fewer', () => {
  const ev = ps => ({ events: [{ title: 'EPL: 2027 Champion', markets: ps.map((p, i) => m(`Club ${i}x`, p)) }] });
  assert.equal(pickFuture(ev([0.3, 0.2, 0.15, 0.1, 0.08, 0.05, 0.04, 0.03]), FUTURES.epl.title[1]).length, 6);
  assert.equal(pickFuture(ev([0.5, 0.2, 0.1, 0.05, 0.03, 0.004]), FUTURES.epl.title[1]).length, 4);
  assert.equal(pickFuture(ev([0.5, 0.2, 0.1, 0.05, 0.03, 0.01]), FUTURES.epl.title[1]).length, 6);
  assert.equal(pickFuture(ev([0.9, 0.05]), FUTURES.epl.title[1]).length, 2);
});

// Jay 12-09: "make sure those market look up keep working year after year".
test('each league’s titles as Polymarket writes them, any season, however the year is written', () => {
  const hit = (m, t) => assert.ok(m.test(t), t);
  const miss = (m, t) => assert.ok(!m.test(t), t);
  hit(FUTURES.nba.awards[0][4], 'NBA: 2026-27 MVP');
  hit(FUTURES.nba.awards[0][4], 'NBA: 2031-32 MVP');
  miss(FUTURES.nba.awards[0][4], 'NBA: 2026 NBA Cup MVP');
  hit(FUTURES.nba.awards[1][4], 'NBA: 2026-27 Rookie of the Year');
  hit(FUTURES.epl.awards[0][4], 'English Premier League: Top Goalscorer 2026-27');
  hit(FUTURES.epl.title[1], 'EPL: 2027 Champion');
  hit(FUTURES.epl.title[1], 'Premier League 2028/29 Champion');
  miss(FUTURES.epl.title[1], 'EPL: Team to qualify for the 2027-28 UEFA Champions League');
  hit(FUTURES.laliga.title[1], 'LALIGA: 2027 Champion');
  hit(FUTURES.ucl.title[1], 'UEFA Champions League: 2027 Champion');
  miss(FUTURES.ucl.title[1], 'Basketball Champions League: 2027 Champion');
  hit(FUTURES.mlb.title[1], 'MLB World Series Champion 2027');
  hit(FUTURES.mlb.title[1], 'MLB: 2030 World Series Champion');
  hit(FUTURES.nfl.title[1], 'Pro Football: 2027 Champion');
  miss(FUTURES.nfl.title[1], 'Pro Football: 2027 Champion Winning Conference');
  miss(FUTURES.nfl.title[1], 'Pro Football: NFC East Champion');
  hit(FUTURES.mls.title[1], 'MLS Cup Winner 2026');
  // (A title with no season in it is never a season's market.)
  miss(FUTURES.mlb.title[1], 'MLB World Series Champion');
});

// MLB's 2027 market opened before the 2026 World Series was played.
test('two seasons open at once: the one ending first; one past its end a week and unsettled, never', () => {
  const now = Date.parse('2026-10-20T00:00:00Z');
  const ev = (title, endDate, p) => ({ title, endDate, markets: [m('Dodgers', p), m('Brewers', 0.1)] });
  const both = { events: [ev('MLB World Series Champion 2027', '2027-11-01T03:59:00Z', 0.18), ev('MLB World Series Champion 2026', '2026-11-02T03:59:00Z', 0.55)] };
  assert.equal(pickFuture(both, FUTURES.mlb.title[1], { now })[0].pct, 55);
  // (The 2026 one settled and closed: next season's.)
  both.events[1].closed = true;
  assert.equal(pickFuture(both, FUTURES.mlb.title[1], { now })[0].pct, 18);
  // (Its end long past, still open: waiting to be settled, passed over.)
  both.events[1].closed = false;
  assert.equal(pickFuture(both, FUTURES.mlb.title[1], { now: Date.parse('2026-11-20T00:00:00Z') })[0].pct, 18);
});

test("who goes down: each league's 'Teams relegated' market from its tag's list, a team all but sure kept (Jay 12-20)", async () => {
  const { RELEGATED, pickFuture } = await import('../public/lib/futures.mjs');
  const m = (name, p) => ({ groupItemTitle: name, outcomePrices: JSON.stringify([String(p), String(1 - p)]), volumeNum: 10 });
  const list = [
    { title: 'Premier League: 17th Place (Relegation Survivor) 2026-27', endDate: '2027-07-01T03:59:00Z', markets: [m('Fulham', 0.5)] },
    { title: 'Premier League: Teams relegated (2026-27)', endDate: '2027-07-01T03:59:00Z', markets: [m('Ipswich Town', 0.99), m('Coventry City', 0.515), m('Crystal Palace', 0.39), m('Manchester City', 0.442), m('Fulham', 0.26), m('Sunderland', 0.315), m('Arsenal', 0.0035)] }
  ];
  const got = pickFuture(list, RELEGATED.epl[1], { decided: false, now: Date.parse('2026-12-20T00:00Z') });
  assert.deepEqual(got.map(x => x.name), ['Ipswich Town', 'Coventry City', 'Manchester City', 'Crystal Palace', 'Sunderland', 'Fulham']);
  assert.equal(got[0].pct, 99);
  // Every big league's own title read, never another's.
  assert.ok(RELEGATED.laliga[1].test('LaLiga: Teams relegated (2026-27)'));
  assert.ok(RELEGATED.bundesliga[1].test('Bundesliga: Teams relegated (2027-28)'));
  assert.deepEqual(['epl', 'laliga', 'seriea', 'bundesliga', 'ligue1', 'scotland'].map(k => RELEGATED[k][2]), [3, 3, 3, 2, 2, 1]);
  assert.ok(!RELEGATED.epl[1].test('UEFA Nations League A: Teams relegated (2026-27)'));
});
