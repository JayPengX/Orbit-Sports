import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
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
  assert.deepEqual(pickFuture(search, FUTURES.epl.title[1]), [{ name: 'Arsenal', pct: 70 }, { name: 'Liverpool', pct: 13 }, { name: 'Manchester City', pct: 8 }, { name: 'Brighton', pct: 3 }, { name: 'Chelsea', pct: 3 }]);
  // A race over (its first 98% and up) says nothing; no event, nothing.
  assert.equal(pickFuture({ events: [{ title: 'EPL: 2027 Champion', markets: [m('Arsenal', 0.99)] }] }, FUTURES.epl.title[1]), null);
  assert.equal(pickFuture({ events: [] }, FUTURES.epl.title[1]), null);
  assert.match(futuresUrl('EPL Champion'), /public-search\?q=EPL%20Champion&events_status=active/);
});

test('each league’s titles as Polymarket writes them, the season left open', () => {
  assert.match('NBA: 2026-27 MVP', FUTURES.nba.awards[0][4]);
  assert.match('NBA: 2026-27 Rookie of the Year', FUTURES.nba.awards[1][4]);
  assert.match('English Premier League: Top Goalscorer 2026-27', FUTURES.epl.awards[0][4]);
  assert.match('LALIGA: 2027 Champion', FUTURES.laliga.title[1]);
  assert.match('UEFA Champions League: 2027 Champion', FUTURES.ucl.title[1]);
  assert.doesNotMatch('Basketball Champions League: 2027 Champion', FUTURES.ucl.title[1]);
  assert.match('Pro Football: 2027 Champion', FUTURES.nfl.title[1]);
});

test('排名 has 奪冠機率 over the table, 數據 獎項機率 over the players, each held while read', () => {
  const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(app, /const odds = f === undefined \? S\.titleOddsCard\(\[\], \[\], league, \{ held: true, final: FUTURES\[league\]\?\.final \}\) : f\?\.title \? S\.titleOddsCard\(f\.title, /);
  assert.match(app, /const awards = f === undefined \? S\.awardOddsCard\(\[\], null, league, \{ held: true \}\) : f\?\.awards\.length \? S\.awardOddsCard\(/);
  const espn = readFileSync(new URL('../public/lib/espn.mjs', import.meta.url), 'utf8');
  assert.match(espn, /getJson\(futuresUrl\(q\), \{ ttl: 30 \* 60_000, trim: FUTURES_TRIM \}\)/);
});
