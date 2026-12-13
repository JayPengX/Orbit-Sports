import { test } from 'node:test';
import assert from 'node:assert/strict';
import { teamFromRoster, statKind } from '../public/lib/leaders.mjs';

// Jay 2026-12-07: "Only got one row for 數據領先 this is quite a subtle bug
// that appear every now and then". With no list of its own, each club came
// from ESPN's Champions League top lists, which held no Arsenal scorer: the
// card keeps only stats both sides have, and 助攻 was left alone.
const roster = {
  team: { id: '359', displayName: 'Arsenal' },
  season: { year: 2026, displayName: '2026-27 UEFA Champions League' },
  athletes: [
    ['1', 'Bukayo Saka', 3, 2, 6],
    ['2', 'Viktor Gyökeres', 4, 0, 6],
    ['3', 'Declan Rice', 1, 3, 6],
    ['4', 'David Raya', 0, 0, 6]
  ].map(([id, displayName, g, a, ap]) => ({ id, displayName, statistics: { splits: { categories: [{ name: 'general', stats: [{ name: 'appearances', value: ap }] }, { name: 'offensive', stats: [{ name: 'totalGoals', value: g }, { name: 'goalAssists', value: a }] }] } } }))
};

test('a club’s leaders from its own squad: every scorer, goals and assists both', () => {
  const t = teamFromRoster(roster);
  assert.deepEqual(t.stats.map(s => s.key), ['goalsLeaders', 'assistsLeaders']);
  assert.deepEqual(t.stats[0].list.map(x => [x.full, x.value]), [['Viktor Gyökeres', '4'], ['Bukayo Saka', '3'], ['Declan Rice', '1']]);
  assert.deepEqual(t.stats[1].list.map(x => x.full), ['Declan Rice', 'Bukayo Saka']);
  assert.equal(t.season.name, '2026-27');
  // (Grouped by position, as some of ESPN's rosters are.)
  assert.equal(teamFromRoster({ team: roster.team, athletes: [{ position: 'F', items: roster.athletes }] }).stats.length, 2);
  assert.equal(teamFromRoster({ athletes: [] }), null);
});

test('no football file: the squad before the league’s short lists; one stat however each source names it', () => {
  assert.equal(statKind('totalGoals'), statKind('goalsLeaders'));
  assert.equal(statKind('goalAssists'), statKind('assistsLeaders'));
});
