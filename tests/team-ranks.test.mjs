// 數據 球隊: every team's own numbers ranked in its league, one shape for
// ESPN's (basketball, baseball); football's from Core's file: football-file.test.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { parseTeamStats, teamRanks, ranked } from '../public/lib/teamstats.mjs';

const nbaTeam = (id, name, pts, opp) => ({
  team: { id, abbreviation: name.slice(0, 3).toUpperCase(), displayName: name, shortDisplayName: name, logo: `${id}.png` },
  categories: [
    { name: 'offensive', splitId: '0', values: [pts, 45], totals: [pts.toFixed(1), '45.0'] },
    { name: 'offensive', splitId: '900', values: [opp, 44], totals: [opp.toFixed(1), '44.0'] }
  ]
});

test("ESPN's teams: each stat ranked here, lower-is-better ones the right way, ties level", () => {
  const raw = {
    requestedSeason: { year: 2027, displayName: '2026-27' },
    categories: [{ name: 'offensive', names: ['avgPoints', 'fieldGoalPct'] }],
    teams: [nbaTeam('9', 'Warriors', 117.6, 119.4), nbaTeam('13', 'Lakers', 121.2, 110.1), nbaTeam('2', 'Celtics', 117.6, 111.75)]
  };
  const d = parseTeamStats(raw, 'basketball');
  assert.equal(d.season.name, '2026-27');
  const pts = d.stats.find(s => s.zh === '得分');
  assert.deepEqual(pts.list.map(x => [x.id, x.value, x.rank]), [['13', '121.2', 1], ['9', '117.6', 2], ['2', '117.6', 2]]);
  const against = d.stats.find(s => s.zh === '失分');
  assert.equal(against.low, true);
  assert.deepEqual(against.list.map(x => x.id), ['13', '2', '9']);
  const mine = teamRanks(d, x => x.id === '9');
  assert.deepEqual(mine.map(r => [r.stat.zh, r.rank, r.of]), [['得分', 2, 3], ['失分', 3, 3], ['投籃命中率', 1, 3], ['對手命中率', 1, 3]]);
  assert.equal(parseTeamStats({ teams: [] }, 'basketball'), null);
  assert.equal(parseTeamStats(raw, 'racing'), null);
});

test('ranked: level on the number, level in the list', () => {
  assert.deepEqual(ranked([{ n: 5 }, { n: 5 }, { n: 3 }]).map(x => x.rank), [1, 1, 3]);
});
