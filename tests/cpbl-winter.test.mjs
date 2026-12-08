import test from 'node:test';
import assert from 'node:assert/strict';
import { seasonState, seasonWithin } from '../public/lib/leagues.mjs';

const stateOf = (days, bounds, day) => seasonWithin(seasonState(days, day), bounds, day, days);

// Jay 12-07: CPBL's months read with no game in them were taken as unread, so its season's bounds
// alone said it: from New Year, bounds reaching the new season's November read it as in season all
// winter. Read and empty is no game near: on a break inside its bounds, over past them.
test("CPBL's empty months are no game near, never unknown", () => {
  const none = new Set();
  assert.equal(stateOf(none, { from: '2026-03-28', to: '2026-11-30' }, '2026-12-07'), 'over');
  assert.equal(stateOf(none, { from: '2026-03-28', to: '2027-11-30' }, '2027-01-10'), 'break');
  assert.equal(stateOf(new Set(['2027-03-27']), { from: '2026-03-28', to: '2027-11-30' }, '2027-03-20'), 'on');
});
