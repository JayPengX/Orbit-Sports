// LaLiga and the NFL are leagues like any other (Jay 11-26: "treated like
// additional and have no league logo"): their own logo, a place in the watch
// order, never folded away or kept off 首頁 for want of TV here.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { LEAGUES, TAIWAN_WATCH, leagueLogo } from '../public/lib/leagues.mjs';

const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');

test('LaLiga, the NFL and TPBL: a logo, a place in the order, no fold; no league gone off the rail', () => {
  for (const k of ['laliga', 'nfl']) assert.match(leagueLogo(k) || '', /espncdn/, k);
  assert.match(leagueLogo('tpbl') || '', /img\/tpbl\.png$/);
  for (const k of ['laliga', 'nfl', 'tpbl']) assert.ok(LEAGUES[k] && TAIWAN_WATCH.includes(k), k);
  assert.ok(TAIWAN_WATCH.indexOf('laliga') < TAIWAN_WATCH.indexOf('bundesliga'));
  assert.doesNotMatch(app, /quietLeague|更多聯賽|moreRail|NO_TV/);
  // (Out of season too: every league on the rail, 中華職棒 after its 台灣大賽.)
  const rail = app.slice(app.indexOf('function scoresRail()'), app.indexOf('function renderScores()'));
  assert.match(rail, /Object\.keys\(SPORTS\)\.flatMap\(sp => leaguesOf\(sp\)\)/);
});

// Jay 11-29: "the same quality as other leagues… data, stats, translation, every aspect, compare them".
test("the NFL's and LaLiga's and TPBL's pieces every league has: names, rounds, tables, leaders, search, tiebreaks", async () => {
  const { roundName } = await import('#kit/sports-espn.mjs');
  const { teamNameZh } = await import('#kit/names.mjs');
  const { LEAGUE_CHANNELS } = await import('#kit/sports-highlights.mjs');
  const { groupZh, posZh } = await import('../public/lib/statnames.mjs');
  const { LEADER_STATS, FOTMOB_LEAGUE } = await import('../public/lib/leaders.mjs');
  const { FORMATS } = await import('../public/lib/playoffs.mjs');
  const { TIEBREAKS } = await import('../public/lib/tiebreak.mjs');
  const { ESPN_LEAGUE_ID, findLeagues } = await import('../public/lib/search.mjs');
  const { PRESTIGE } = await import('../public/lib/picks.mjs');
  const { STANDING_COLUMNS } = await import('../public/lib/espn.mjs');
  assert.equal(teamNameZh('nfl', 'Kansas City Chiefs').full, '堪薩斯酋長');
  assert.equal(teamNameZh('tpbl', 'Taipei Taishin Mars').short, '戰神');
  assert.equal(teamNameZh('laliga', 'Real Betis', 'soccer').full, '皇家貝蒂斯');
  assert.equal(roundName('AFC Championship', 'zh'), '美聯冠軍賽');
  assert.equal(roundName('Super Bowl LX', 'zh'), '超級盃');
  assert.equal(groupZh('NFC West'), '國聯西區');
  assert.equal(posZh('WR', 'football'), '外接手');
  assert.ok(LEADER_STATS.football.length >= 8);
  assert.equal(FOTMOB_LEAGUE.laliga, 87);
  assert.deepEqual(FORMATS.nfl.rounds.map(r => r.key), ['wildcard', 'divisional', 'conference', 'superbowl']);
  for (const k of ['laliga', 'nfl', 'tpbl']) {
    assert.ok(TIEBREAKS[k], `tiebreak ${k}`);
    assert.ok(PRESTIGE[k], `prestige ${k}`);
    assert.ok(LEAGUE_CHANNELS[k], `highlights ${k}`);
  }
  assert.deepEqual([ESPN_LEAGUE_ID.laliga, ESPN_LEAGUE_ID.nfl], ['740', '28']);
  assert.ok(findLeagues('職籃').includes('tpbl'));
  assert.ok(STANDING_COLUMNS.football.includes('PCT'));
});

test("TPBL's table, counted from its season's finished games as every league has one", async () => {
  const { gamesTable } = await import('../public/lib/espn.mjs');
  const { hasStandings } = await import('../public/lib/leagues.mjs');
  const side = (id, score) => ({ id, name: id, short: id, score });
  const g = (h, hs, a, as, start) => ({ start, status: { state: 'post' }, home: side(h, hs), away: side(a, as) });
  const [t] = gamesTable([g('mars', '100', 'dea', '90', '2026-11-01'), g('dea', '95', 'kings', '80', '2026-11-02'), g('mars', '88', 'kings', '90', '2026-11-03')]);
  assert.equal(t.rows.length, 3);
  assert.ok(t.rows.every(r => r.stats.W === '1' && r.stats.L === '1' && r.stats.PCT));
  assert.equal(t.rows.find(r => r.id === 'kings').stats.STRK, 'W1');
  // Last season's games, before the summer: not counted.
  const [u] = gamesTable([g('mars', '1', 'dea', '0', '2026-04-01'), g('dea', '95', 'kings', '80', '2026-11-02')]);
  assert.deepEqual(u.rows.map(r => r.id).sort(), ['dea', 'kings']);
  assert.equal(hasStandings('tpbl'), true);
});

// Jay 11-30: "TPBL has playoff but our app doesn't have it".
test("TPBL's play-offs: each series numbered and standing, the 4 seed's given win, the bracket's rounds", async () => {
  const { tpblPlayoffs } = await import('../public/lib/espn.mjs');
  const { playoffModel } = await import('../public/lib/playoffs.mjs');
  const side = (en, score) => ({ id: en, en, abbr: en.slice(0, 3).toUpperCase(), name: en, score });
  const g = (id, start, state, h, a, hs, as, playoff, best, given) => ({ id, kind: 'match', league: 'tpbl', start, status: { state }, home: side(h, hs), away: side(a, as), playoff, best, ...(given ? { given } : {}) });
  const list = tpblPlayoffs([
    g('r', '2026-03-01T11:00:00Z', 'post', 'Kings', 'DEA', 90, 80),
    g('p2', '2026-05-05T11:00:00Z', 'post', 'Kings', 'DEA', 102, 86, 'playin', 3, 'Kings'),
    g('p3', '2026-05-06T11:00:00Z', 'pre', 'DEA', 'Kings', '', '', 'playin', 3, 'Kings'),
    g('f1', '2026-05-24T11:00:00Z', 'post', 'Dreamers', 'Kings', 90, 91, 'final', 7)
  ]);
  // Kings 2-0 with the given win: the 季後挑戰賽 over, its G3 gone.
  assert.deepEqual(list.map(e => e.id), ['r', 'p2', 'f1']);
  assert.equal(list[1].stage.round.zh, '季後挑戰賽 G2');
  assert.equal(list[1].series.completed, true);
  assert.equal(list[2].series.summary, 'KIN lead series 1-0');
  const model = playoffModel({ league: 'tpbl', events: list.filter(e => e.round) });
  assert.deepEqual(model.rounds.map(r => r.key), ['playin', 'semis', 'final']);
  // While the season's on: the table's 4 v 5, 1 waiting, 2 v 3.
  const rows = ['A', 'B', 'C', 'D', 'E', 'F', 'G'].map(id => ({ id, name: id, stats: {} }));
  const p = playoffModel({ league: 'tpbl', mode: 'projected', groups: [{ rows }] });
  assert.deepEqual(p.rounds[0].ties[0].sides.map(s => s.id), ['D', 'E']);
  assert.deepEqual(p.rounds[1].ties.map(t => t.sides[0].id), ['A', 'B']);
});
