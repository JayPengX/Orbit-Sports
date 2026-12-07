// Jay 12-06: the win chart's 「Verstappen 升到第 3・從第 9」 said where, never why.
import test from 'node:test';
import assert from 'node:assert/strict';
import { climbWhy, raceMoments } from '../public/lib/moments.mjs';
import { liveRaceEvents } from '../public/lib/f1.mjs';

test("a climb says how: passed on the road, the cars ahead stopping, out", () => {
  assert.equal(climbWhy([3, 2, 0], false), '：超車 3、2 人進站');
  assert.equal(climbWhy([0, 4, 0], false), '：前面 4 人進站');
  assert.equal(climbWhy([1, 0, 1], true), ': passed 1, 1 out');
  assert.equal(climbWhy(undefined, false), '');
  const pts = Array.from({ length: 12 }, (_, i) => ({ lap: i, c: [i < 5 ? 0.1 : 0.6, 0.5] }));
  const m = raceMoments(pts, ['Verstappen', 'Piastri'], [], [{ i: 8, kind: 'climb', k: 0, from: 9, to: 3, i0: 4, how: [4, 2, 0] }], false);
  assert.ok(m.some(x => x.text === 'Verstappen 升到第 3 · 從第 9：超車 4、2 人進站'), JSON.stringify(m));
});

test('live: a climb read from the feed carries its how', () => {
  const feed = {
    cars: [{ no: '1', name: 'Max Verstappen' }, { no: '4', name: 'Lando Norris' }, { no: '16', name: 'Charles Leclerc' }],
    places: { 1: [0, 3, 3, 2, 1], 4: [0, 1, 1, 3, 3], 16: [0, 2, 2, 1, 2] },
    stops: { 4: [[3, 22.1]] }
  };
  const climb = liveRaceEvents(feed, ['Verstappen', 'Norris']).find(e => e[1] === 'climb');
  assert.deepEqual(climb, [4, 'climb', 0, 3, 1, 3, [1, 1, 0]]);
});
