import test from 'node:test';
import assert from 'node:assert/strict';
import { settleSeries, noteSeriesGames } from '../public/lib/espn.mjs';

// Jay 2026-11-26: MLS's best of three had no 如需 on its game 3, as MLB's have. ESPN's notes say only
// "CLB leads series 1-0" on every game: the games are numbered from a list that holds all three.
const game = (id, day, state, wins) => ({
  id, kind: 'match', league: 'mls', start: `2026-${day}T01:00Z`, status: { state }, note: 'CLB leads series 1-0',
  home: { id: '183', abbr: 'MIA' }, away: { id: '20232', abbr: 'CLB' },
  round: { key: 'round-one', title: 'Eastern Conference Round One', leg: 0, through: [] },
  series: { summary: 'CLB leads series 1-0', completed: false, games: 3, wins },
  stage: { key: 'post', zh: '季後賽', en: 'Playoffs', round: { zh: '東區首輪', en: 'Eastern Conference Round One' }, special: true }
});
test("an MLS series' games are G1 G2 G3, the third （如需） until it's sure", () => {
  const g1 = game('1', '11-22', 'post', { 183: 0, 20232: 1 });
  const g2 = game('2', '11-28', 'pre', { 183: 0, 20232: 1 });
  const g3 = game('3', '12-03', 'pre', { 183: 0, 20232: 1 });
  // One day's list alone numbers nothing (game 3 by itself would read G1).
  assert.equal(settleSeries([g3])[0].stage.round.zh, '東區首輪');
  noteSeriesGames([g3, g1, g2]);
  assert.deepEqual(settleSeries([g1, g2, g3]).map(e => e.stage.round.zh), ['東區首輪 G1', '東區首輪 G2', '東區首輪 G3（如需）']);
  // A list missing games noted after (one day's) never renumbers what's known.
  noteSeriesGames([g3]);
  assert.equal(settleSeries([g3])[0].stage.round.zh, '東區首輪 G3（如需）');
  // 1-1 after game 2: game 3 will be played.
  const level = { 183: 1, 20232: 1 };
  assert.equal(settleSeries([{ ...g3, series: { ...g3.series, wins: level } }])[0].stage.round.zh, '東區首輪 G3');
});

// One word for it on a row's tag and the series' sheet: 如需 (it was 如需要 on the sheet).
test("the series sheet says 如需 as the rows do", async () => {
  const { readFileSync } = await import('node:fs');
  const sheets = readFileSync(new URL('../public/sheets.js', import.meta.url), 'utf8');
  assert.ok(!sheets.includes("'如需要'"));
});

// Jay 11-29: Columbus won G1 and G2, yet the bracket read Miami 0 Columbus 1 with G3 to come (ESPN's
// tally a game behind), then 0-0 while a game was on. The games' own results count too.
test('a series tally a game behind its results: the results win, the series is over', async () => {
  const { buildBracket } = await import('../public/lib/bracket.mjs');
  const side = (id, score, winner) => ({ id, abbr: id, score, winner });
  const g = (id, day, state, h, a, wins) => ({
    id, kind: 'match', league: 'mls', start: `2026-${day}T01:00Z`, status: { state },
    home: h, away: a, round: { key: 'round-one', title: 'Eastern Conference Round One', leg: 0, through: [] },
    series: { completed: false, games: 3, wins }
  });
  const g1 = g('1', '11-22', 'post', side('MIA', '0', false), side('CLB', '3', true), { MIA: 0, CLB: 1 });
  const g2 = g('2', '11-28', 'post', side('CLB', '1', true), side('MIA', '0', false), { MIA: 0, CLB: 1 });
  const g3 = g('3', '12-03', 'pre', side('MIA', '', false), side('CLB', '', false), { MIA: 0, CLB: 1 });
  const tie = buildBracket([g1, g2, g3], 'mls', { bestOf: { 'round-one': 3 } }).flatMap(r => r.ties).find(Boolean);
  assert.deepEqual(tie.score, { MIA: 0, CLB: 2 });
  assert.equal(tie.winner, 'CLB');
  assert.equal(tie.next, null);
});

test("the series' games say it too: G2 won 2-0, G3 not to be played", () => {
  const side = (id, abbr, score, winner) => ({ id, abbr, score, winner });
  const g = (id, day, state, h, a) => ({
    id, kind: 'match', league: 'mls', start: `2026-${day}T01:00Z`, status: { state }, note: '',
    home: h, away: a, round: { key: 'round-one', title: 'Eastern Conference Round One', leg: 0, through: [] },
    series: { summary: 'CLB leads series 1-0', completed: false, games: 3, wins: { 183: 0, 20232: 1 } }
  });
  const g1 = g('x1', '11-22', 'post', side('183', 'MIA', '0', false), side('20232', 'CLB', '3', true));
  const g2 = g('x2', '11-28', 'post', side('20232', 'CLB', '1', true), side('183', 'MIA', '0', false));
  const g3 = g('x3', '12-03', 'pre', side('183', 'MIA', '', false), side('20232', 'CLB', '', false));
  const out = settleSeries([g1, g2, g3]);
  assert.equal(out.find(e => e.id === 'x1').series.summary, 'CLB leads series 1-0');
  assert.equal(out.find(e => e.id === 'x2').series.summary, 'CLB wins series 2-0');
  assert.equal(out.some(e => e.id === 'x3'), false);
});

// Jay 11-30: the G3s after 2-0 (ESPN "Canceled") read 延期 on 12/3; Dallas's, still "scheduled", too.
test('a series game not needed is gone from the day, canceled or still listed', () => {
  const won = { summary: 'CLB win series 2-0', completed: true, games: 3, wins: { 183: 0, 20232: 2 } };
  // (As ESPN sends it, 12/2: completed, no wins counted, the note saying it.)
  const g3 = { id: 'x3', kind: 'match', league: 'mls', start: '2026-12-03T00:30Z', status: { state: 'post', void: true }, note: 'CIN win series 2-0', home: { id: '18986', abbr: 'NSH' }, away: { id: '18267', abbr: 'CIN' }, round: { key: 'round-one' }, series: { completed: true, games: 3, wins: {} } };
  const dal = { ...g3, id: 'x4', status: { state: 'pre' }, home: { id: '185', abbr: 'POR' }, away: { id: '9723', abbr: 'DAL' }, series: { ...won, wins: { 185: 0, 9723: 2 } } };
  const open = { ...g3, id: 'x5', status: { state: 'pre' }, home: { id: '1', abbr: 'NE' }, away: { id: '2', abbr: 'PHI' }, series: { completed: false, games: 3, wins: { 1: 1, 2: 1 } } };
  assert.deepEqual(settleSeries([g3, dal, open]).map(e => e.id), ['x5']);
});

// Jay 11-30: "you gotta advance them": each conference's 1 (v 8/9) meets 4 v 5's winner, 2 v 7's meets 3 v 6's.
test("MLS's semifinals are made from Round One's winners as soon as they're through", async () => {
  const { mlsAdvance } = await import('../public/lib/playoffs.mjs');
  const team = id => ({ id, name: id, abbr: id });
  const east = ['NSH', 'MIA', 'NE', 'CHI', 'CLT', 'PHI', 'CLB', 'X8', 'CIN', 'E10'].map(team);
  const west = ['VAN', 'DAL', 'SJ', 'STL', 'LAFC', 'HOU', 'POR', 'Y8', 'RSL', 'W10'].map(team);
  const tie = (a, b, winner = null) => ({ sides: [team(a), team(b)], winner, games: [{}] });
  const one = { key: 'round-one', ties: [tie('NE', 'PHI'), tie('DAL', 'POR', 'DAL'), tie('MIA', 'CLB', 'CLB'), tie('NSH', 'CIN', 'CIN'), tie('CHI', 'CLT', 'CLT'), tie('VAN', 'RSL', 'VAN'), tie('STL', 'LAFC'), tie('SJ', 'HOU')] };
  const semis = { key: 'conf-semis', ties: [null, null, null, null] };
  mlsAdvance([one, semis], [{ rows: east }, { rows: west }]);
  const names = t => t.sides.map(s => s?.id || (t.options?.[t.sides.indexOf(s)] || []).map(x => x.id).join('/'));
  assert.deepEqual(semis.ties.map(names), [['CIN', 'CLT'], ['CLB', 'NE/PHI'], ['VAN', 'STL/LAFC'], ['DAL', 'SJ/HOU']]);
  assert.equal(one.ties[0].sides[0].id, 'NSH');
});

// The day's copy from before G2 (pre, "1-0") once the series is won elsewhere: gone too.
test("a G3 from the night before's copy is gone once the series is known won", async () => {
  const { notNeeded, settleSeries: settle } = await import('../public/lib/espn.mjs');
  const side = (id, abbr, score, winner) => ({ id, abbr, score, winner });
  const g2 = { id: 'v2', kind: 'match', league: 'mls', start: '2026-11-28T19:30Z', status: { state: 'post' }, note: 'VAN win series 2-0', home: side('4771', 'RSL', '0', false), away: side('9727', 'VAN', '2', true), round: { key: 'round-one' }, series: { completed: true, games: 3, wins: { 9727: 2, 4771: 0 } } };
  const g3 = { id: 'v3', kind: 'match', league: 'mls', start: '2026-12-03T02:00Z', status: { state: 'post', void: true }, note: 'VAN leads series 1-0', home: side('9727', 'VAN', '', false), away: side('4771', 'RSL', '', false), round: { key: 'round-one' }, series: { completed: false, games: 3, wins: { 9727: 1, 4771: 0 } } };
  assert.equal(notNeeded(g3), false);
  settle([g2]);
  assert.equal(notNeeded(g3), true);
});

// Jay 11-30: MLS's semifinals said nothing of their format and couldn't be opened, as the NBA's can:
// the round says 單場淘汰, and a tie of two known sides gets its game (the better seed at home, its
// time 待定), so its card opens the usual sheet.
test("a single-game round's tie of known sides has its game, time 待定", async () => {
  const { playoffModel } = await import('../public/lib/playoffs.mjs');
  const { readFileSync } = await import('node:fs');
  assert.match(readFileSync(new URL('../public/app.js', import.meta.url), 'utf8'), /'單場淘汰'/);
  const team = (id, seed) => ({ id, name: id, abbr: id, seed });
  const game = (id, h, a, hs, as) => ({ id, kind: 'match', league: 'mls', start: '2026-11-22T01:00Z', status: { state: 'post' }, home: { ...team(h), score: hs, winner: hs > as }, away: { ...team(a), score: as, winner: as > hs }, round: { key: 'round-one', title: 'Eastern Conference Round One' }, series: { games: 3, wins: {} } });
  const east = ['NSH', 'MIA', 'NE', 'CHI', 'CLT', 'PHI', 'CLB', 'X8', 'CIN', 'E10'].map(id => ({ id, name: id }));
  const west = ['VAN', 'DAL', 'SJ', 'STL', 'LAFC', 'HOU', 'POR', 'Y8', 'RSL', 'W10'].map(id => ({ id, name: id }));
  const events = [game('1', 'NSH', 'CIN', 0, 1), game('2', 'CIN', 'NSH', 1, 0), game('3', 'CHI', 'CLT', 1, 2), game('4', 'CLT', 'CHI', 2, 1)];
  const m = playoffModel({ league: 'mls', mode: 'live', events, groups: [{ rows: east }, { rows: west }], now: Date.parse('2026-12-01T00:00:00Z') });
  const semi = m.rounds.find(r => r.key === 'conf-semis').ties.find(t => t?.sides?.every(Boolean));
  assert.equal(semi.next.timeTbd, true);
  assert.equal(semi.next.daySpan, '12/6–12/7');
  // (CLT the 5 seed, CIN the 9: CLT at home.)
  assert.equal(semi.next.home.id, 'CLT');
});

// Jay 12-01: 下一輪 listed only the one tie of known sides: every tie of the round has its game, a
// place still being played for as its two (A/B), the house only where the seeds settle it.
test("a single-game round lists every tie, an undecided side as —", async () => {
  const { playoffModel } = await import('../public/lib/playoffs.mjs');
  const team = (id, seed) => ({ id, name: id, abbr: id, seed });
  const game = (id, h, a, hs, as, state = 'post') => ({ id, kind: 'match', league: 'mls', start: '2026-11-22T01:00Z', status: { state }, home: { ...team(h), score: hs, winner: hs > as }, away: { ...team(a), score: as, winner: as > hs }, round: { key: 'round-one', title: 'Eastern Conference Round One' }, series: { games: 3, wins: {} } });
  const east = ['NSH', 'MIA', 'NE', 'CHI', 'CLT', 'PHI', 'CLB', 'X8', 'CIN', 'E10'].map(id => ({ id, name: id }));
  const west = ['VAN', 'DAL', 'SJ', 'STL', 'LAFC', 'HOU', 'POR', 'Y8', 'RSL', 'W10'].map(id => ({ id, name: id }));
  // (NSH v CIN through to CIN; CHI v CLT still on, 1-1; MIA v X8 and NE v CLB still on.)
  const events = [game('1', 'NSH', 'CIN', 0, 1), game('2', 'CIN', 'NSH', 1, 0), game('3', 'CHI', 'CLT', 1, 2), game('4', 'CLT', 'CHI', 1, 2), game('5', 'MIA', 'X8', 2, 0), game('6', 'NE', 'CLB', 2, 0)];
  const m = playoffModel({ league: 'mls', mode: 'live', events, groups: [{ rows: east }, { rows: west }], now: Date.parse('2026-12-01T00:00:00Z') });
  const east2 = m.rounds.find(r => r.key === 'conf-semis').ties.filter(t => t?.next);
  assert.ok(east2.length >= 2, String(east2.length));
  const open = east2.find(t => t.next.home.tbd || t.next.away.tbd);
  assert.ok(open, 'a tie with a side undecided has its game');
  // (Said as the bracket says it, the two who could take it: Jay 12-01.)
  assert.match([open.next.home, open.next.away].find(x => x.tbd).short, /^\w+\/\w+$/);
});

// Jay 12-01: an undecided side drawn with a blank shield: both its clubs' logos in the badge's place.
test("an undecided side's badge is its two clubs' logos", async () => {
  const { readFileSync } = await import('node:fs');
  const ui = readFileSync(new URL('../public/ui.js', import.meta.url), 'utf8');
  assert.match(ui, /side\?\.tbd && side\.options\?\.length === 2 \? el\('span', \{ class: `logo logo-pair/);
  assert.match(readFileSync(new URL('../public/styles.css', import.meta.url), 'utf8'), /\.logo-pair > :last-child/);
});

// Jay 12-01: an undecided game's 陣容 showed 概況: it had no page to draw tabs from. An empty one's,
// and no lookups for the undecided side's made-up id.
test("an undecided game's page is an empty game's, its undecided side never looked up", async () => {
  const { readFileSync } = await import('node:fs');
  const src = readFileSync(new URL('../public/sheets.js', import.meta.url), 'utf8');
  assert.match(src, /data = e\.tbd \? \{ \.\.\.parseSummary\(\{\}, e\.league\), status: e\.status \}/);
  assert.match(src, /x\.tbd \? \[\] : roster\(e\.league, x\.id\)/);
});

// Jay 12-03: no 下一輪 apart: the play-offs' games not listed yet go on the schedule (the final while
// its conference finals are on, both places their two who could take it, no home mark); a game the
// league lists with a TBD side shows that side's two.
test("the final's game drawn while its conference finals are on, on the schedule", async () => {
  const { playoffModel } = await import('../public/lib/playoffs.mjs');
  const { readFileSync } = await import('node:fs');
  const team = (id, seed) => ({ id, name: id, abbr: id, seed });
  const game = (id, h, a, key, start, state = 'pre', hs = '', as = '') => ({ id, kind: 'match', league: 'mls', start, status: { state }, home: { ...team(h), score: hs, winner: state === 'post' && hs > as }, away: { ...team(a), score: as, winner: state === 'post' && as > hs }, round: { key }, series: { games: key === 'round-one' ? 3 : 1, wins: {} } });
  const east = ['NSH', 'MIA', 'NE', 'CHI', 'CLT', 'PHI', 'CLB', 'X8', 'CIN', 'E10'].map(id => ({ id, name: id }));
  const west = ['VAN', 'DAL', 'SJ', 'STL', 'LAFC', 'HOU', 'POR', 'Y8', 'RSL', 'W10'].map(id => ({ id, name: id }));
  const events = [game('cf1', 'NE', 'CLT', 'conf-finals', '2026-12-12T23:30Z'), game('cf2', 'VAN', 'STL', 'conf-finals', '2026-12-13T02:00Z')];
  const m = playoffModel({ league: 'mls', mode: 'live', events, groups: [{ rows: east }, { rows: west }], now: Date.parse('2026-12-07T00:00:00Z') });
  const fin = m.rounds.find(r => r.key === 'final').ties[0];
  assert.ok(fin?.next?.tbd, 'the final has its game');
  assert.equal(fin.next.neutral, true);
  assert.deepEqual([fin.next.home, fin.next.away].map(x => x.tbd), [true, true]);
  const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.doesNotMatch(app, /nextRoundCard/);
  assert.match(app, /function bracketGames\(league\)/);
  assert.match(readFileSync(new URL('../public/ui.js', import.meta.url), 'utf8'), /e = ctx\.withOptions\?\.\(e\) \|\| e;/);
});

test("a two-team name breaks only between the two (12-03: 休士 / 頓迪納摩)", async () => {
  const { readFileSync } = await import('node:fs');
  const src = readFileSync(new URL('../public/sheets.js', import.meta.url), 'utf8');
  assert.match(src, /el\('span', \{\}, sideWords\(s\)\)/);
  assert.match(readFileSync(new URL('../public/ui.js', import.meta.url), 'utf8'), /export const sideWords = side =>/);
});

test("a bracket card of one game opens that game (12-03)", async () => {
  const { readFileSync } = await import('node:fs');
  assert.match(readFileSync(new URL('../public/app.js', import.meta.url), 'utf8'), /t\.pending \? \(ahead\.length === 1 \? openEvent\(ahead\[0\]\)/);
});

test("a place still played for has no seed, its logos in the logos' column (12-03)", async () => {
  const { readFileSync } = await import('node:fs');
  const css = readFileSync(new URL('../public/styles.css', import.meta.url), 'utf8');
  assert.doesNotMatch(css, /\.br-maybe \{ grid-column: 1 \/ 5/);
  assert.doesNotMatch(readFileSync(new URL('../public/app.js', import.meta.url), 'utf8'), /'br-side maybe' \}, \[\n\s+el\('span', \{ class: 'br-seed num', text: seed/);
});
