import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tpblBracket } from '../public/lib/playoffs.mjs';

test('TPBL finals stay live in June and retain their season after the August rollover', () => {
  const game = { start: '2031-06-10T11:00Z', status: { state: 'in' }, round: { key: 'final' }, series: { completed: false } };
  const groups = [{ rows: [] }];
  const june = Date.parse(game.start);
  assert.equal(tpblBracket([game], groups, june).mode, 'live');
  game.status.state = 'post';
  game.series.completed = true;
  assert.equal(tpblBracket([game], groups, june + 7200000).mode, 'last');
  const summer = tpblBracket([game], groups, Date.parse('2031-07-31T16:00Z'));
  assert.equal(summer.season, '2030-31');
  assert.equal(summer.groups, null);
  assert.equal(summer.mode, 'last');
});
