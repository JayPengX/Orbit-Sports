// The record of each day's 推薦 (lib/pickrecord.mjs). Jay 12-29: 賽事's 12/28 marked three NBA
// games 推薦 that no service of his carried (緯來's 灰狼 v 勇士, 灰熊 v 湖人 and 籃網 v 尼克,
// chosen for twenty minutes while the broadcaster settings defaulted to every service) beside
// the one ELTA aired (76人 v 快艇): the record only grew, so a choice that moved stayed.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join, written, without, idsOf, chosenOf, tvOf, same } from '../public/lib/pickrecord.mjs';

// A made-up day: games 1–4, only game 3 on a service of the person's.
const before = written(['*1', '*2', '*3', '*4'], 1000);
const after = written(['*3'], 2000);

test('a newer list of a day stands whole over an older one, whichever side it comes from', () => {
  assert.deepEqual(chosenOf(join(before, after)), ['3']);
  assert.deepEqual(chosenOf(join(after, before)), ['3']);
  // The Pass's old copy laid over the phone's new one doesn't bring the old picks back.
  assert.deepEqual(join(after, before), after);
});

test('a list written before the stamps (union of every id) gives way to any stamped one', () => {
  const old = ['*1', '*2', '*3', '*4'];
  assert.deepEqual(chosenOf(join(old, after)), ['3']);
  assert.deepEqual(chosenOf(join(after, old)), ['3']);
});

test('two lists of the same time are one with every id of either, chosen when either chose it', () => {
  assert.deepEqual(join(['1', '*2'], ['*1', '3']), ['*1', '*2', '3']);
  assert.deepEqual(idsOf(join(written(['1'], 5), written(['*2'], 5))), ['1', '*2']);
});

test('the stamp is never read as a game', () => {
  assert.deepEqual(tvOf(after), ['3']);
  assert.deepEqual(chosenOf(after), ['3']);
  assert.ok(!tvOf(before).some(x => x.startsWith('@')));
});

test('games known not to have been on TV are taken out, written newer so the old copy gives way', () => {
  const old = ['*401910205', '*401910198', '*401910204', '*401910206'];
  const fixed = without(old, new Set(['401910198', '401910204', '401910206']), 3000);
  assert.deepEqual(chosenOf(fixed), ['401910205']);
  assert.deepEqual(chosenOf(join(old, fixed)), ['401910205']);
  assert.deepEqual(chosenOf(join(fixed, old)), ['401910205']);
  // (Taken out of a stamped list: newer than it, even with a clock behind.)
  assert.ok(same(join(after, without(after, new Set(['3']), 10)), without(after, new Set(['3']), 10)));
});
