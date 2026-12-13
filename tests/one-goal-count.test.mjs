// Jay 11-29: Haaland 10 in 數據's leaders, 9 on his 26-27 英超 card, 15 in 歷年數據.
import test from 'node:test';
import assert from 'node:assert/strict';
import { freshSeasonRow } from '../public/lib/leaders.mjs';

test("a league season row a game behind takes the league leaders' newer goals; other competitions untouched", () => {
  const rows = [
    { name: '2026 Community Shield', cells: [{ label: 'G', value: '0' }] },
    { name: '2026-27 English Premier League', cells: [{ label: 'G', value: '9' }, { label: 'A', value: '0' }] }
  ];
  const ranks = [{ stat: { key: 'totalGoals' }, value: '10' }, { stat: { key: 'goalAssists' }, value: '0' }];
  assert.equal(freshSeasonRow(rows, ranks, 'Premier League'), true);
  assert.equal(rows[1].cells[0].value, '10');
  assert.equal(rows[0].cells[0].value, '0');
  // Never lowered.
  assert.equal(freshSeasonRow(rows, [{ stat: { key: 'totalGoals' }, value: '8' }], 'Premier League'), false);
});
