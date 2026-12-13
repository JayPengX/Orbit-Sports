// A team's and a player's sheet on an iPad or a computer (Jay 2026-11-06,
// "What the fuck", "Unbelievable", "Unbelievable again"): 本場 a sliver in
// the middle with its tiles stacked, 賽程 half empty or a narrow column,
// 排名 narrow, 陣容 opened on 中場 with the keeper in it, the Brewers' W5
// beside chips that end 敗勝.
import test from 'node:test';
import assert from 'node:assert/strict';
import { streakOf } from '../public/lib/espn.mjs';

test('連勝敗 is the run at the end of the games the form chips are from', () => {
  assert.equal(streakOf(['W', 'W', 'W', 'L', 'W']), 'W1');
  assert.equal(streakOf(['L', 'W', 'W', 'W', 'W', 'W']), 'W5');
  assert.equal(streakOf(['W', 'L', 'L']), 'L2');
  assert.equal(streakOf(['W', 'D']), 'D1');
  assert.equal(streakOf([]), '');
});
