// Jay 12-13: the 2026 season over (Abu Dhabi run 12/6), 排名 still said 冠軍最快英國站才會確定:
// next season's calendar, on F1's list from November, was counted as races still to run. Only the
// table's season counts (that of the last race run); with none left the champion is said.
import test from 'node:test';
import assert from 'node:assert/strict';
import { racesToRun } from '../public/lib/f1.mjs';
import { standingsRace } from '../public/lib/title.mjs';

const weekend = (name, day, state, sprint = false) => ({
  name, start: `${day}T10:00:00Z`,
  sessions: [...(sprint ? [{ abbr: 'SR', start: `${day}T10:00:00Z`, status: { state } }] : []), { abbr: 'Race', start: `${day}T13:00:00Z`, status: { state } }]
});
const y2026 = state => [weekend('Qatar Grand Prix', '2026-11-29', state[0], true), weekend('Abu Dhabi Grand Prix', '2026-12-06', state[1])];
const y2027 = [weekend('Australian Grand Prix', '2027-03-14', 'pre'), weekend('British Grand Prix', '2027-07-04', 'pre', true)];

test("a season over: nothing left to run, next season's calendar not counted", () => {
  const left = racesToRun([...y2026(['post', 'post']), ...y2027], Date.parse('2026-12-13T00:22:00Z'));
  assert.deepEqual(left, { races: 0, sprints: 0, list: [], season: 2026 });
  const table = { rows: [{ id: 'ant', athlete: true, stats: { PTS: '442' } }, { id: 'ver', athlete: true, stats: { PTS: '341' } }, { id: 'rus', athlete: true, stats: { PTS: '294' } }] };
  const race = standingsRace(table, 'racing', { left });
  assert.equal(race.title.done, true, 'the champion said, not when it could be settled');
  assert.equal(race.title.leader.id, 'ant');
  // January, 2027 not begun: still 2026's table, still over.
  assert.equal(racesToRun([...y2026(['post', 'post']), ...y2027], Date.parse('2027-01-10T00:00:00Z')).races, 0);
});

test("a season on: its own weekends left, next season's not", () => {
  const left = racesToRun([...y2026(['pre', 'pre']), ...y2027], Date.parse('2026-11-20T00:00:00Z'));
  assert.deepEqual(left, { races: 2, sprints: 1, list: [{ name: 'Qatar Grand Prix', sprint: true }, { name: 'Abu Dhabi Grand Prix', sprint: false }], season: 2026 });
  // The next season once its first race is run: its own.
  const run = [...y2026(['post', 'post']), { ...y2027[0], sessions: [{ abbr: 'Race', start: '2027-03-14T13:00:00Z', status: { state: 'post' } }] }, y2027[1]];
  assert.equal(racesToRun(run, Date.parse('2027-03-20T00:00:00Z')).races, 1);
  assert.equal(racesToRun(run, Date.parse('2027-03-20T00:00:00Z')).season, 2027);
});

// Jay 12-13: next season's opener (巴林站, 2027) showed 冠軍之爭 "Kimi Antonelli 奪冠", 2026's table.
// A weekend of another season than the table's has no fight; the new season's first sprint run makes
// the table its own (its Saturday, not Sunday's race).
test("next season's weekend is another season; its first sprint begins it", async () => {
  const { weekendSeason } = await import('../public/lib/f1.mjs');
  const over = racesToRun([...y2026(['post', 'post']), ...y2027], Date.parse('2026-12-13T00:22:00Z'));
  assert.notEqual(weekendSeason(y2027[0]), over.season, "the opener isn't the table's season");
  assert.equal(weekendSeason(y2026(['post', 'post'])[1]), over.season, "the season's last weekend is");
  const sprintRun = [...y2026(['post', 'post']), { ...weekend('Bahrain Grand Prix', '2027-03-13', 'pre', true), sessions: [{ abbr: 'SR', start: '2027-03-13T10:00:00Z', status: { state: 'post' } }, { abbr: 'Race', start: '2027-03-14T15:00:00Z', status: { state: 'pre' } }] }, y2027[1]];
  const begun = racesToRun(sprintRun, Date.parse('2027-03-13T12:00:00Z'));
  assert.equal(begun.season, 2027);
  assert.equal(begun.races, 2);
});

// Jay 12-13: next season's 一練, months off, listed its entrants 1 Russell … 22 Bottas as if placed.
test("a session to come lists who's entered, numbered only once it's an order (run, or a grid)", async () => {
  const { fieldIsOrder } = await import('../public/lib/f1.mjs');
  const s = (abbr, state, field = []) => ({ abbr, status: { state }, field });
  assert.equal(fieldIsOrder(s('FP1', 'pre')), false);
  assert.equal(fieldIsOrder(s('Race', 'pre'), [s('Qual', 'pre')]), false, 'no grid before qualifying');
  assert.equal(fieldIsOrder(s('Race', 'pre'), [s('Qual', 'post', [{ id: '1' }])]), true, 'the grid once qualifying is run');
  assert.equal(fieldIsOrder(s('SR', 'pre'), [s('SQ', 'post', [{ id: '1' }])]), true);
  assert.equal(fieldIsOrder(s('FP1', 'in')), true);
  assert.equal(fieldIsOrder(s('Qual', 'post')), true);
});

// The new season's first race run, ESPN still serving last year's table: that table is last season's
// final one, no title race worked out on its points; once the new table comes, it's this season's.
test("a table a season behind the races is last season's", async () => {
  const { tableBehind } = await import('../public/lib/f1.mjs');
  const run = [...y2026(['post', 'post']), { ...y2027[0], sessions: [{ abbr: 'Race', start: '2027-03-14T13:00:00Z', status: { state: 'post' } }] }, y2027[1]];
  const left = racesToRun(run, Date.parse('2027-03-14T16:00:00Z'));
  assert.equal(tableBehind(2026, left), true);
  assert.equal(tableBehind(2027, left), false);
  assert.equal(tableBehind(2026, racesToRun([...y2026(['post', 'post']), ...y2027], Date.parse('2026-12-13T00:00:00Z'))), false, 'the season over, its own table');
  assert.equal(tableBehind(null, left), false, 'a table without its year: as it is');
});
