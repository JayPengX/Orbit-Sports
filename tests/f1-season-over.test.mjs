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
