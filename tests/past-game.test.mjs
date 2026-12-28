// Jay 12-28: a past game's page lacked what one on or to come has ("it doesn't have injured
// roster or that"): its injury report of that night, and (this season's) its table and season
// leaders as they stand; a game of an earlier season keeps neither.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pastInjuries, thisSeason } from '../public/lib/espn.mjs';

test("a past game's injuries: reported before it, and didn't play it", () => {
  const injuries = [
    { team: '20', list: [
      { id: '1', name: 'Out Before', status: 'Out', date: '2026-12-20T18:00Z' },
      { id: '2', name: 'Hurt Later', status: 'Out', date: '2026-12-26T18:00Z' },
      { id: '3', name: 'Played Anyway', status: 'Day-To-Day', date: '2026-12-21T18:00Z' },
      { id: '4', name: 'Game Day Report', status: 'Out', date: '2026-12-22T20:00Z' },
      { id: '5', name: 'No Date', status: 'Out', date: '' }
    ] }
  ];
  // The box score: player 3 played.
  const data = { players: [{ team: '20', tables: [{ rows: [{ id: '3', stats: ['30', '12'] }] }] }], rosters: [] };
  const list = pastInjuries(injuries, data, '2026-12-23T00:30Z')[0].list.map(x => x.name);
  assert.deepEqual(list, ['Out Before', 'Game Day Report']);
  assert.deepEqual(pastInjuries(injuries, data, ''), []);
});

test("this season's game: its league's first kept day or later", () => {
  const bounds = k => (k === 'nba' ? { from: '2026-10-03', to: '2027-06-30' } : null);
  assert.equal(thisSeason({ league: 'nba', start: '2026-12-22T00:30Z' }, bounds), true);
  assert.equal(thisSeason({ league: 'nba', start: '2026-03-01T00:30Z' }, bounds), false);
  assert.equal(thisSeason({ league: 'nba', start: '2026-10-02T16:30Z' }, bounds), true, "Taiwan's day");
  assert.equal(thisSeason({ league: 'epl', start: '2026-12-22T00:30Z' }, bounds), false, 'no bounds: not said');
});
