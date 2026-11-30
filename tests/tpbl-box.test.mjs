// Jay 11-30: a TPBL game's sheet showed only the score and its highlights; TPBL and CPBL "acting like
// an independent child". Its site's box score, as an NBA game's: quarters, players, team numbers.
import test from 'node:test';
import assert from 'node:assert/strict';
import { tpblSummary, tpblBoxUrl } from '../public/lib/tpblbox.mjs';

test("a TPBL game's box score in the NBA's shape", () => {
  const e = { id: 'tpbl-27561', league: 'tpbl', status: { state: 'post' }, home: { id: 'Formosa Dreamers', score: '110' }, away: { id: 'Taoyuan Taiwan Beer Leopards', score: '107' } };
  assert.equal(tpblBoxUrl(e), 'https://asia-baseball.orbit/tpbl/box/27561.json');
  const p = (name, starter, min, pts) => ({ name, no: '1', pos: 'SF', starter, min, pts, fg: '9/16', tp: '3/7', ft: '1/2', reb: 11, oreb: 2, dreb: 9, ast: 4, stl: 0, blk: 1, to: 1, pf: 1, pm: 8 });
  const side = q => ({ lines: q, totals: { field_goals: '41/85', field_goals_percentage: '48.2', rebounds: 54 }, players: [p('替補', false, 10, 4), p('基德', true, 39, 22)] });
  const sm = tpblSummary({ home: side([28, 25, 34, 23]), away: side([26, 28, 20, 33]) }, e);
  assert.deepEqual(sm.home.lines, ['28', '25', '34', '23']);
  const t = sm.players[1].tables[0];
  assert.deepEqual(t.labels.slice(0, 5), ['MIN', 'PTS', 'FG', '3PT', 'FT']);
  // Starters first.
  assert.equal(t.rows[0].name, '基德');
  assert.deepEqual(t.rows[0].stats.slice(0, 3), ['39', '22', '9-16']);
  assert.equal(t.totals[1], '26');
  assert.equal(sm.teamStats.find(x => x.key === 'fieldGoalsMade-fieldGoalsAttempted').home, '41-85');
});

// Jay 11-30: MLB's 季後賽 in November showed a prediction from 2026's final table (ESPN already on 2027).
test("a season ESPN has moved on to before its first game: last season's playoffs", async () => {
  const { readFileSync } = await import('node:fs');
  const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(app, /season\.phase === 'regular' && !\(Date\.parse\(season\.start\) > Date\.now\(\)\)/);
  assert.match(app, /Math\.min\(Date\.parse\(info\?\.season\?\.start \|\| ''\) \|\| Date\.now\(\), Date\.now\(\)\)/);
});

// Jay 11-30: a CPBL game's sheet said "這場的逐局比分和數據暫時讀不到" (CPBL's own box refuses servers):
// its line score from its list's `line` (TheSportsDB's), R H E on the board.
test("a CPBL game with only its line score: runs an inning, hits and errors", async () => {
  const { cpblLineSummary } = await import('../public/lib/cpblbox.mjs');
  const e = { id: 'cpbl-tsdb-1', league: 'cpbl', status: { state: 'post' }, home: { id: 'Wei Chuan Dragons', score: '6' }, away: { id: 'CTBC Brothers', score: '0' }, line: { home: { runs: [0, 0, 1, 0, 0, 0, 0, 5], hits: 12, errors: 0 }, away: { runs: [0, 0, 0, 0, 0, 0, 0, 0, 0], hits: 2, errors: 1 } } };
  const sm = cpblLineSummary(e);
  assert.deepEqual(sm.home.lines, ['0', '0', '1', '0', '0', '0', '0', '5']);
  assert.equal(sm.away.errors, 1);
  assert.deepEqual(sm.teamStats.map(x => [x.key, x.home, x.away]), [['batting.hits', '12', '2'], ['fielding.errors', '0', '1']]);
  const { readFileSync } = await import('node:fs');
  assert.match(readFileSync(new URL('../public/sheets.js', import.meta.url), 'utf8'), /el\('th', \{ text: 'H' \}\), el\('th', \{ text: 'E' \}\)/);
});
