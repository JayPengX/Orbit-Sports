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
