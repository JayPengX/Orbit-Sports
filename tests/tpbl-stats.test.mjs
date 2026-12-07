import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { tpblStatsPage } from '../public/lib/tpblbox.mjs';
import { parseAthleteLeaders } from '../public/lib/leaders.mjs';

// Jay 12-06: "look much coverage we got for NBA … that's the benchmark": TPBL's league 數據,
// each player's season from its own site (Core's /tpbl/stats.json), ranked as the NBA's.
const P = (id, name, club, g, pts, extra = {}) => ({ id, name, club, face: `https://x/${id}.png`, g, min: 30, pts, reb: 5, ast: 3, stl: 1, blk: 0.5, tpm: 1, fgm: 30, tpmTotal: 8, ftm: 20, fgp: 45, tpp: 35, ftp: 80, ...extra });

test("TPBL's league 數據: its players ranked as the NBA's, each one's face and club", () => {
  const page = tpblStatsPage({ players: [P('1', '洛斯柯', 'aquas', 7, 25.6), P('2', '迪亞洛', 'lioneers', 8, 21.3, { fgp: 63, fgm: 60 }), P('3', '兩場', 'mars', 2, 30)] }, Date.parse('2026-12-07T04:00:00Z'));
  const out = parseAthleteLeaders([page], 'basketball', 'tpbl');
  assert.deepEqual(out.season, { name: '2026-27' });
  const pts = out.stats.find(s => s.key === 'pts');
  // (Two games of eight: short of the games a leader needs, as the NBA's.)
  assert.deepEqual(pts.list.map(x => [x.name, x.value, x.team]), [['洛斯柯', '25.6', 'Kaohsiung Aquas'], ['迪亞洛', '21.3', 'Hsinchu Toplus Lioneers']]);
  assert.equal(pts.list[0].headshot, 'https://x/1.png');
  assert.equal(out.stats.find(s => s.key === 'fg').list[0].name, '迪亞洛');
  assert.equal(tpblStatsPage({ players: [] }), null);
});

test('TPBL has the league 數據 view', () => {
  const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.ok(app.includes("const leagueStats = league => hasLeaders(LEAGUES[league]?.sport, LEAGUES[league]?.espn) || league === 'tpbl';"));
  assert.ok(readFileSync(new URL('../public/lib/espn.mjs', import.meta.url), 'utf8').includes("if (league === 'tpbl') return parseAthleteLeaders([tpblStatsPage("));
});
