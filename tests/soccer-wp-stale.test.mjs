import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { soccerLine, furthest, mostGoals } from '../public/lib/soccerwp.mjs';
import { scoreAt } from '../public/lib/moments.mjs';
import { pointStamp } from '../public/lib/wpline.mjs';

// Jay 12-03: a soccer game's chance read 59% at 39' and 0-0 while the game stood 3-0: ESPN's
// summary trailed its scoreboard, and the line ran on the summary's minute and score.
test("the soccer line runs on the further on of the summary's read and the scoreboard's", () => {
  const summary = { state: 'in', period: 1, clock: "39'" };
  const board = { state: 'in', period: 2, clock: "70'" };
  assert.equal(furthest(summary, board), board);
  assert.equal(furthest(board, summary), board);
  assert.equal(furthest({ state: 'post' }, board).state, 'post');
  assert.equal(furthest(null, board), board);
  assert.deepEqual(mostGoals({ home: '0', away: '0' }, { home: '3', away: '0' }), { home: 3, away: 0 });
  assert.deepEqual(mostGoals({ home: '', away: null }, { home: '1', away: '2' }), { home: 1, away: 2 });

  const start = '2026-12-03T19:00:00Z';
  const k = Date.parse(start) / 1000;
  const timeline = [{ t: k, n: 1, type: 'kickoff' }, { t: k + 62 * 60, n: 2, type: 'start-2nd-half' }];
  const now = k + 62 * 60 + 25 * 60;
  const stale = soccerLine({ prior: { home: 0.45, draw: 0.27 }, timeline, events: [], status: summary, homeId: 'h', start, score: { home: '0', away: '0' }, now });
  const fresh = soccerLine({ prior: { home: 0.45, draw: 0.27 }, timeline, events: [], status: furthest(summary, board), homeId: 'h', start, score: mostGoals({ home: '0', away: '0' }, { home: '3', away: '0' }), now });
  assert.ok(stale.points.at(-1).home < 0.7);
  assert.ok(fresh.points.at(-1).home > 0.97, String(fresh.points.at(-1).home));
  // Its readout says the minute and score the chance is at, not the summary's trailing moments.
  const at = fresh.points.length - 1;
  assert.deepEqual(scoreAt(fresh.points, at, [], 'h'), [0, 3]);
  assert.equal(pointStamp(timeline.slice(0, 1), 'soccer', fresh.points[at], false), "下半場 70'");
  assert.equal(pointStamp(timeline.slice(0, 1), 'soccer', fresh.points[at], true), "2nd half 70'");
  // The sheet hands it both reads.
  const sheets = readFileSync(new URL('../public/sheets.js', import.meta.url), 'utf8');
  assert.ok(sheets.includes('const status = { ...furthest(d?.status, e.status) };'));
  assert.ok(sheets.includes('const score = mostGoals({ home: d?.home?.score, away: d?.away?.score }, { home: e.home?.score, away: e.away?.score });'));
});
