import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { leagueFromRosters, teamFromRoster } from '../public/lib/leaders.mjs';

// Jay 12-07: with FotMob refusing (401), football's 數據 had ESPN's 進球 and 助攻 alone, where it
// had a long list. The rest (射門, 射正, 撲救, cards…) ranked from every club's squad.
test("football's 數據 lists beyond goals and assists, from the clubs' squads", () => {
  const p = (id, name, nums) => ({ id, displayName: name, statistics: { splits: { categories: [{ name: 'general', stats: Object.entries(nums).map(([name, value]) => ({ name, value })) }] } } });
  const barca = { team: { id: '83' }, athletes: [p('1', 'Raphinha', { totalShots: 40, shotsOnTarget: 20, appearances: 15 }), p('2', 'Joan García', { saves: 31, appearances: 15 })] };
  const madrid = { team: { id: '86' }, athletes: [{ position: 'F', items: [p('3', 'Kylian Mbappé', { totalShots: 52, shotsOnTarget: 25, yellowCards: 1, appearances: 14 })] }] };
  const stats = leagueFromRosters([barca, null, madrid]);
  const of = key => stats.find(s => s.key === key);
  assert.deepEqual(of('totalShots').list.map(x => [x.full, x.team, x.value]), [['Kylian Mbappé', '86', '52'], ['Raphinha', '83', '40']]);
  assert.equal(of('totalShots').zh, '射門');
  assert.deepEqual(of('saves').list.map(x => x.full), ['Joan García']);
  assert.equal(of('redCards'), undefined, 'a list nobody is on: not shown');
  assert.ok(teamFromRoster(barca).stats.some(s => s.zh === '撲救'), "a club's own page has them too");
  const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(app, /squadLeaders\(league\)\s*\.then\(more => more\.length && leaders\.get\(league\) === d/);
});
