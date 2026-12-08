import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FUTURES } from '../public/lib/futures.mjs';

// Jay 12-07: MLS's first place is another prize: where the play-offs decide the title, its odds are 總冠軍's.
test('總冠軍 odds where the play-offs decide the title: MLB, MLS, NBA, NFL', () => {
  assert.deepEqual(Object.keys(FUTURES).filter(k => FUTURES[k].final).sort(), ['mlb', 'mls', 'nba', 'nfl']);
});
