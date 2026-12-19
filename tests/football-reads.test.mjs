import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pack } from './fixtures/football-pack.mjs';

// What the app reads for football's 數據 and a cup club's own league, no
// FotMob in any of it (it locked its API, 2026-12-09): Core's file, ESPN's
// two lists without it, and the club's own league's table from ESPN.
const answers = [];
const seen = [];
globalThis.fetch = async input => {
  const url = String(input?.url || input);
  const target = /[?&]url=([^&]+)/.exec(url) ? decodeURIComponent(/[?&]url=([^&]+)/.exec(url)[1]) : url;
  seen.push(target);
  const hit = answers.find(([re]) => re.test(target));
  return hit ? new Response(JSON.stringify(hit[1]), { status: 200, headers: { 'content-type': 'application/json' } }) : new Response('{}', { status: 404 });
};
const { leagueLeaders, teamLeaders, leagueTeamStats, teamStatRanks, clubAbroad, cupBadges } = await import('../public/lib/espn.mjs');

test("a league's and a club's football 數據 from Core's file; ESPN's two lists where there's none; never FotMob", async () => {
  answers.push([/sports\/epl\/stats\.json$/, pack]);
  answers.push([/soccer\/esp\.1\/statistics/, { season: { displayName: '2026-27 LALIGA' }, stats: [{ name: 'goalsLeaders', leaders: [{ value: 14, displayValue: 'Matches: 15, Goals: 14', athlete: { id: '231388', displayName: 'Kylian Mbappé', shortName: 'K. Mbappé' }, team: { id: '86' } }] }] }]);
  const epl = await leagueLeaders('epl');
  assert.equal(epl.stats[0].key, 'totalGoals');
  assert.ok(epl.stats.length >= 8);
  const ars = await teamLeaders('epl', '359');
  assert.deepEqual(ars.stats[0].list.map(x => x.full), ['Bukayo Saka', 'Declan Rice']);
  const ranks = await teamStatRanks('epl', '331');
  assert.equal(ranks.ranks.find(r => r.stat.key === 'cleanSheets').rank, 1);
  assert.equal((await leagueTeamStats('epl')).stats.length, 15);
  const liga = await leagueLeaders('laliga');
  assert.deepEqual(liga.stats.map(s => s.key), ['goalsLeaders']);
  assert.equal(liga.stats[0].list[0].full, 'Kylian Mbappé');
  assert.equal(seen.some(u => /fotmob/i.test(u)), false);
});

test("a cup club's own league that isn't ours (Braga's Liga Portugal): ESPN's table and the club's games there; none when ESPN has only last season's", async () => {
  const side = (id, name) => ({ id, team: { id, displayName: name, shortDisplayName: name, abbreviation: name.slice(0, 3).toUpperCase() } });
  const entry = (id, name, pts) => ({ team: { id, displayName: name, shortDisplayName: name, abbreviation: name.slice(0, 3).toUpperCase() }, stats: [{ abbreviation: 'GP', displayValue: '13' }, { abbreviation: 'W', displayValue: '9' }, { abbreviation: 'D', displayValue: '2' }, { abbreviation: 'L', displayValue: '2' }, { abbreviation: 'P', displayValue: pts }] });
  answers.push([/soccer\/por\.1\/standings/, { season: { year: 2026, endDate: '2027-07-01T03:59Z' }, children: [{ name: '2026-2027 Portuguese Liga', standings: { entries: [entry('1929', 'Benfica', '33'), entry('2994', 'Braga', '29')] } }] }]);
  answers.push([/soccer\/sui\.1\/standings/, { season: { year: 2025, endDate: '2026-06-01T03:59Z' }, children: [{ standings: { entries: [entry('7672', 'FC Lugano', '50')] } }] }]);
  const game = (id, slug, name, date, home, away) => ({ id, date, league: { slug, name }, competitions: [{ date, status: { type: { state: 'pre', completed: false } }, competitors: [{ homeAway: 'home', ...side(...home) }, { homeAway: 'away', ...side(...away) }] }] });
  answers.push([/soccer\/all\/teams\/2994\/schedule\?fixture=true/, { events: [game('9', 'por.1', 'Portuguese Primeira Liga', '2026-12-20T20:00Z', ['2994', 'Braga'], ['1929', 'Benfica']), game('8', 'uefa.europa.conf', 'UEFA Conference League', '2026-12-18T20:00Z', ['2994', 'Braga'], ['152', 'FC Twente'])] }]);
  answers.push([/soccer\/all\/teams\/2994\/schedule$/, { events: [] }]);
  const home = { key: null, slug: 'por.1', name: 'Portuguese Primeira Liga', logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/14.png' };
  const d = await clubAbroad('uecl', { id: '2994', name: '布拉加', logo: '' }, home, 'zh', Date.parse('2026-12-13T00:00Z'));
  assert.deepEqual([d.league.name, d.league.dark], ['葡超', 'https://a.espncdn.com/i/leaguelogos/soccer/500-dark/14.png']);
  assert.deepEqual([d.place.pos, d.place.row.name, d.place.row.stats.P], [2, '布拉加', '29']);
  assert.equal(d.group.rows.length, 2);
  assert.deepEqual(d.games.map(g => [g.id, g.abroad, g.other]), [['9', true, '葡超']]);
  assert.equal(await clubAbroad('uecl', { id: '7672', name: 'FC Lugano' }, { key: null, slug: 'sui.1', name: 'Swiss Super League' }, 'zh', Date.parse('2026-12-13T00:00Z')), null, "last season's table: none");
  assert.equal(await clubAbroad('uecl', { id: '1', name: 'X' }, { key: 'laliga', slug: 'esp.1' }), null, 'a league of ours: its own page');
  // (A league's guest from outside ours, a friendly's, its own league too: Brøndby from MLS, Jay 12-19.)
  assert.ok((await clubAbroad('epl', { id: '359' }, home))?.group.rows.length, "a league's friendly guest");
});

test("a cup's badges from its file, once a session", async () => {
  answers.push([/sports\/facup\/stats\.json$/, { ...pack, league: 'facup', clubs: { 9: ['Oxford City', 'Oxford City'] }, badges: { 9: 'https://r2.thesportsdb.com/o.png' } }]);
  assert.equal(await cupBadges('facup'), true);
  assert.equal(await cupBadges('epl'), false, 'not a cup');
});
