import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seasonPhase } from '../public/lib/espn.mjs';

const board = (type, events) => ({ leagues: [{ season: { type: { type, name: type === 2 ? 'Regular Season' : 'Postseason' } } }], events: events.map(t => ({ season: { type: t } })) });

test("a season ESPN leaves at 'Regular Season' after its playoffs is in its postseason (MLB 11-12: the World Series its latest game, its bracket drawn as a prediction)", () => {
  assert.equal(seasonPhase(board(2, [3])), 'post');
  // The regular season's own games, or none: as ESPN says.
  assert.equal(seasonPhase(board(2, [2, 2])), 'regular');
  assert.equal(seasonPhase(board(2, [])), 'regular');
  assert.equal(seasonPhase(board(2, [2, 3])), 'regular');
  assert.equal(seasonPhase(board(3, [])), 'post');
});

test("MLS's last stage, named only 'MLS Cup' with its own type id, is its postseason (Jay 12-19: last season's bracket shown in its place)", () => {
  const mls = { leagues: [{ season: { type: { id: '17', type: 13830, name: 'MLS Cup', abbreviation: 'MLS Cup' } } }], events: [{ season: { type: 13830 } }] };
  assert.equal(seasonPhase(mls), 'post');
});

test("a season is done once its final stage's games are all over, never before (Jay 12-19: MLS first on the rail the day of its final)", async () => {
  const { seasonDone } = await import('../public/lib/espn.mjs');
  const final = state => ({ leagues: [{ season: { type: { type: 13830, name: 'MLS Cup' } } }], events: [{ status: { type: { state, completed: state === 'post' } } }] });
  assert.equal(seasonDone(final('post')), true);
  assert.equal(seasonDone(final('in')), false);
  assert.equal(seasonDone(final('pre')), false);
  // An earlier round over, or no game on the board: not done.
  assert.equal(seasonDone({ leagues: [{ season: { type: { type: 3, name: 'Postseason' } } }], events: [{ status: { type: { state: 'post', completed: true } } }] }), false);
  assert.equal(seasonDone({ leagues: [{ season: { type: { name: 'MLS Cup' } } }], events: [] }), false);
});
