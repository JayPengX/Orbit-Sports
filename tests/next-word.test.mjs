// Jay 12-27: the Knicks' page said 下一場 over their game in its second quarter.
import test from 'node:test';
import assert from 'node:assert/strict';
import { nextWord } from '../public/lib/espn.mjs';

const START = Date.parse('2026-12-27T01:00:00Z');
const game = state => ({ league: 'nba', id: '1', start: '2026-12-27T01:00Z', status: { state } });

test('a game on now is never called the next one', () => {
  assert.equal(nextWord(game('pre'), 'zh', START - 3_600_000), '下一場');
  assert.equal(nextWord(game('pre'), 'zh', START + 5 * 60_000), '轉播中', 'past its hour, the tip still to come');
  assert.equal(nextWord(game('in'), 'zh', START + 45 * 60_000), '正在進行');
  assert.equal(nextWord(game('in'), 'en', START + 45 * 60_000), 'Live now');
});
