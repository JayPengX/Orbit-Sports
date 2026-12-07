// Jay 12-03: LaLiga's games over sat on 轉播, nobody here carries it: known, not on TV.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tvKnown, onTv } from '../public/lib/tv.mjs';

test("a league nobody here carries is known not on TV (never on 轉播 just in case)", () => {
  const e = { league: 'laliga', id: '1', kind: 'match', start: '2026-12-05T20:00:00Z', status: { state: 'post' }, home: { name: 'Barcelona' }, away: { name: 'Girona' } };
  assert.equal(tvKnown(e), true);
  assert.equal(onTv(e), false);
});
