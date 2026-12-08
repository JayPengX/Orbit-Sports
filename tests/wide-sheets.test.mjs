// A team's and a player's sheet on an iPad or a computer (Jay 2026-11-06,
// "What the fuck", "Unbelievable", "Unbelievable again"): 本場 a sliver in
// the middle with its tiles stacked, 賽程 half empty or a narrow column,
// 排名 narrow, 陣容 opened on 中場 with the keeper in it, the Brewers' W5
// beside chips that end 敗勝.
import test from 'node:test';
import assert from 'node:assert/strict';
import { streakOf, squadFixed } from '../public/lib/espn.mjs';

test('連勝敗 is the run at the end of the games the form chips are from', () => {
  assert.equal(streakOf(['W', 'W', 'W', 'L', 'W']), 'W1');
  assert.equal(streakOf(['L', 'W', 'W', 'W', 'W', 'W']), 'W5');
  assert.equal(streakOf(['W', 'L', 'L']), 'L2');
  assert.equal(streakOf(['W', 'D']), 'D1');
  assert.equal(streakOf([]), '');
});

test("a footballer's role and age from FotMob's squad where ESPN's is wrong (Nashville's Joe Willis)", () => {
  const groups = [{ name: '', players: [
    { id: '156217', name: 'Joe Willis', jersey: '1', pos: 'M', age: 25 },
    { id: '1', name: 'Andy Nájar', jersey: '31', pos: 'D', age: 33 },
    { id: '2', name: 'Famara Camara', jersey: '26', pos: 'M', age: null },
    { id: '3', name: 'Nobody Here', jersey: '77', pos: 'F', age: 20 }
  ] }];
  const squad = [
    { name: 'Joe Willis', shirt: 1, role: 'G', age: 38 },
    { name: 'Andy Najar', shirt: 31, role: 'D', age: 33 },
    { name: 'F. Camara', shirt: 26, role: 'M', age: 22 }
  ];
  const [g] = squadFixed(groups, squad);
  assert.deepEqual(g.players.map(p => [p.name, p.pos, p.age]), [
    ['Joe Willis', 'G', 38],
    ['Andy Nájar', 'D', 33],
    ['Famara Camara', 'M', 22],
    ['Nobody Here', 'F', 20]
  ]);
  assert.equal(squadFixed(groups, null), groups);
  // The accents ESPN left off as FotMob spells them, never taken off one ESPN has (Andy Nájar stays).
  const [u] = squadFixed([{ name: '', players: [{ id: '9', name: 'Benjamin Sesko', jersey: '30', pos: 'F', age: 23 }, { id: '8', name: 'Kobbie Mainoo', jersey: '37', pos: 'M', age: 21 }] }], [{ name: 'Benjamin Šeško', shirt: 30, role: 'F', age: 23 }, { name: 'Kobbie Mainoo', shirt: 37 }]);
  assert.deepEqual(u.players.map(p => p.name), ['Benjamin Šeško', 'Kobbie Mainoo']);
});
