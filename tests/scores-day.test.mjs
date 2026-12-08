import test from 'node:test';
import assert from 'node:assert/strict';
import { chosenOf } from '../public/lib/strip.mjs';

test('a chosen day is kept; today is null (today, whichever day that is now)', () => {
  assert.equal(chosenOf('2026-11-06', '2026-11-04'), '2026-11-06');
  assert.equal(chosenOf('2026-11-04', '2026-11-04'), null);
  assert.equal(chosenOf(null, '2026-11-04'), null);
});

