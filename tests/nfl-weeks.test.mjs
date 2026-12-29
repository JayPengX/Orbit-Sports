// The NFL's weeks and its days not set yet; a Taiwan league's day read; Jay 12-29.
import test from 'node:test';
import assert from 'node:assert/strict';
import { weekOf, roundLabel, roundTag, flexDays, nflWeekOf, parseScoreboard, scoreboard } from '../public/lib/espn.mjs';

const side = (id, homeAway) => ({ homeAway, team: { id, displayName: id }, records: [] });
const game = (type, week, more = {}) => ({ events: [{ id: '1', date: '2027-01-10T05:00Z', season: { year: 2026, type }, week: { number: week }, status: { type: { state: 'pre', name: 'STATUS_SCHEDULED' } }, competitions: [{ timeValid: false, competitors: [side('2', 'home'), side('20', 'away')], notes: [{ headline: 'Flex Game: 1/9 or 1/10' }], ...more }] }] });

test('an NFL regular-season game says its week, ESPN’s own; preseason and playoffs none', () => {
  const [e] = parseScoreboard(game(2, 18), 'nfl');
  assert.equal(weekOf(e), 18);
  assert.equal(roundTag(e, 'zh'), '第 18 週');
  assert.equal(roundLabel('nfl', 18, 18, 'en'), 'Week 18');
  for (const type of [1, 3]) assert.equal(weekOf(parseScoreboard(game(type, 1), 'nfl')[0]), null);
  assert.equal(parseScoreboard(game(2, 18), 'nba')[0].week, undefined);
});

test('a flex game’s days are Taiwan’s, and Netflix’s kickoffs know their week before their sides', () => {
  const [e] = parseScoreboard(game(2, 18), 'nfl');
  assert.deepEqual(flexDays(e), ['2027-01-10', '2027-01-11']);
  assert.deepEqual(flexDays({ ...e, timeTbd: false }), []);
  const at = s => nflWeekOf(Date.parse(s));
  assert.deepEqual([at('2026-09-11T00:35Z'), at('2026-12-25T18:00Z'), at('2027-01-09T18:00Z'), at('2027-01-17T18:00Z'), at('2025-09-05T00:20Z')], [1, 16, 18, null, 1]);
});

test('a Taiwan league’s day is read as its season’s, never a crash taken for a day without games', async () => {
  for (const league of ['tpbl', 'cpbl']) await scoreboard(league, ['20270110']).then(x => assert.ok(Array.isArray(x)), err => assert.ok(!(err instanceof ReferenceError), String(err)));
});
