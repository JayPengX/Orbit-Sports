// Jay 11-29, before the last race: the champion known and 2nd locked, the card should be about
// the fight for 3rd (Russell, Hamilton, Norris) and how the race settles it; the teams' too.
import test from 'node:test';
import assert from 'node:assert/strict';
import { openPlace, holdWith } from '../public/lib/f1.mjs';

test("the first place still open, everyone who can take it, and what its holder needs in the last race", () => {
  const drivers = [427, 316, 282, 275, 274, 256, 182];
  const f = openPlace(drivers, { races: 1, sprints: 0 });
  assert.deepEqual(f, { place: 3, rows: [2, 3, 4] });
  assert.equal(holdWith(drivers, f), 1);
  // Two races left: 2nd is open again.
  assert.equal(openPlace(drivers, { races: 2, sprints: 0 }).place, 2);
  // Teams: two cars a race (43 points at most).
  const teams = [700, 560, 470, 440, 300];
  assert.deepEqual(openPlace(teams, { races: 1, sprints: 0 }, true), { place: 3, rows: [2, 3] });
});

test('a locked place in the table is never greyed', async () => {
  const { readFileSync } = await import('node:fs');
  const sheets = readFileSync(new URL('../public/sheets.js', import.meta.url), 'utf8');
  assert.ok(sheets.includes("out.has(r.id) && !settled.has(r.id) ? 'out' : ''"));
});

// Jay 11-30: "you can just say if he is in front": the holder keeps the place by finishing ahead of the chasers.
test('the last race: the holder ahead on points keeps it by finishing ahead; level, more points wins', async () => {
  const { lastRaceFight } = await import('../public/lib/f1.mjs');
  assert.deepEqual(lastRaceFight([427, 300, 282, 275, 274], { place: 3, rows: [2, 3, 4] }), { lead: 2, chasers: [3, 4], level: false });
  assert.equal(lastRaceFight([800, 600, 456, 456], { place: 3, rows: [2, 3] }).level, true);
});

// Jay 12-06, the last race on: the title settled before it, the card stayed on the champion. The
// place still open is read from the table before the race, its rows as the race stands.
test('live: the open place from before the race, its rows in the order as it stands', async () => {
  const { openPlaceNow } = await import('../public/lib/f1.mjs');
  const before = [427, 316, 282, 275, 274, 256];
  const keys = ['ant', 'ver', 'rus', 'ham', 'nor', 'lec'];
  // As it stands: Norris third on the road, Hamilton out.
  const now = ['ant', 'ver', 'nor', 'rus', 'lec', 'ham'];
  assert.deepEqual(openPlaceNow(before, keys, now, { races: 1, sprints: 0 }), { place: 3, rows: [2, 3, 5] });
  // (No race left after this one, read the old way: nothing open, the card on the champion.)
  assert.equal(openPlace(before, { races: 0, sprints: 0 }), null);
  const { readFileSync } = await import('node:fs');
  const sheets = readFileSync(new URL('../public/sheets.js', import.meta.url), 'utf8');
  assert.ok(sheets.includes('const left = pre.left;'));
  assert.ok(!sheets.includes('const left = live ? null : d.left;'));
});
