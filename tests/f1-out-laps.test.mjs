// Jay 12-06: Lindblad, out on the first lap of Abu Dhabi, read 未起跑 on the live board.
import test from 'node:test';
import assert from 'node:assert/strict';
import { outLaps } from '../public/lib/f1.mjs';

test('a car out with no lap done: 未起跑 only when it never ran', () => {
  assert.equal(outLaps({ laps: 0, lastSectors: ['', '', ''], segStatus: [2049, 2049, 0], speeds: { i1: { v: 0 } } }, false), '第 1 圈');
  assert.equal(outLaps({ laps: 0, lastSectors: [], segStatus: [], sectors: [], speeds: { i1: { v: 0 } }, speed: { v: 0 } }, false), '未起跑');
  assert.equal(outLaps({ laps: 0, speeds: { i1: { v: 271 } } }, true), 'Lap 1');
  assert.equal(outLaps({ laps: 12 }, false), '12 圈');
});
