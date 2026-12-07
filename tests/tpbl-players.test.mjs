import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { tpblSummary, tpblAthlete, tpblRoster, tpblRosterUrl, tpblPlayerUrl, tpblClub, broadPos } from '../public/lib/tpblbox.mjs';

// Jay 12-06: TPBL "need better coverage … 陣容, player image … NBA and MLB … the benchmark". A box
// score row its player's id and face (his page opens from it), a player's page and a club's 陣容 from
// the league's own site, in the shapes ESPN's are read in.
test("TPBL's players: box score faces and ids, a player's page, a club's 陣容", () => {
  const side = id => ({ lines: [20, 20, 20, 20], totals: {}, players: [{ id, photo: `https://assets.tpbl.basketball/${id}.png`, name: '克雷格', no: '3', pos: 'PG', starter: true, min: 30, pts: 20 }] });
  const e = { id: 'tpbl-1', home: { id: 'New Taipei Kings', score: '80' }, away: { id: 'Hsinchu Toplus Lioneers', score: '78' } };
  const d = tpblSummary({ home: side('5948'), away: side('14982') }, e);
  const row = d.players[1].tables[0].rows[0];
  assert.deepEqual([row.id, row.headshot], ['5948', 'https://assets.tpbl.basketball/5948.png']);
  assert.equal(tpblPlayerUrl('5948'), 'https://asia-baseball.orbit/tpbl/player/5948.json');
  assert.equal(tpblPlayerUrl(''), null);
  assert.equal(tpblClub('Hsinchu Toplus Lioneers'), 'lioneers');
  assert.equal(tpblRosterUrl('New Taipei CTBC DEA'), 'https://asia-baseball.orbit/tpbl/roster/dea.json');
  assert.equal(tpblRosterUrl('Somebody'), null);
  const p = { id: '5948', name: '克雷格', en: 'Craig', no: '3', pos: 'PG/SG', club: 'kings', born: '1994-03-01', height: 191, weight: 88, photo: 'https://assets.tpbl.basketball/md.png', gp: 6, avg: { pts: 19, reb: 5.2, ast: 4.5, stl: 2, blk: 0.5, min: 32.4, fg: 42.2, tp: 31.4, ft: null } };
  const a = tpblAthlete(p, { zhOf: () => ({ full: '新北國王', short: '國王' }), now: Date.parse('2026-12-07T10:00Z') });
  assert.deepEqual([a.name, a.headshot, a.jersey, a.position, a.team, a.teamShort, a.teamId, a.age, a.height], ['克雷格', 'https://assets.tpbl.basketball/md.png', '3', '控衛／得分後衛', '新北國王', '國王', 'New Taipei Kings', 32, '191 cm']);
  assert.equal(a.stats.title, '本季 · 6 場');
  assert.deepEqual(a.stats.list.map(x => [x.label, x.value]), [['PTS', '19.0'], ['REB', '5.2'], ['AST', '4.5'], ['STL', '2.0'], ['BLK', '0.5'], ['MIN', '32.4'], ['FG%', '42.2'], ['3P%', '31.4']]);
  assert.equal(tpblAthlete({ ...p, avg: null, gp: 0 }).stats.list.length, 0);
  // A club's 陣容 in the NBA's groups (G, F, C, G-F, F-C), not one for each pairing.
  assert.deepEqual(['PG/SG', 'SG/SF', 'PF/C', 'SF/PF', 'C'].map(broadPos), ['G', 'G-F', 'F-C', 'F', 'C']);
  const r = tpblRoster({ players: [{ id: '1', name: '甲', no: '5', pos: 'PG/SG', born: '2004-01-02', face: 'https://assets.tpbl.basketball/s.png' }] }, Date.parse('2026-12-07T10:00Z'));
  assert.deepEqual(r[0].players[0], { id: '1', name: '甲', jersey: '5', pos: 'G', age: 22, headshot: 'https://assets.tpbl.basketball/s.png', injured: false });
  // Wired: ESPN's readers answer TPBL from these; a TPBL club's page has 陣容.
  const espn = readFileSync(new URL('../public/lib/espn.mjs', import.meta.url), 'utf8');
  assert.ok(espn.includes("if (league === 'tpbl') return tpblAthlete(await getJson(tpblPlayerUrl(id)"));
  assert.ok(espn.includes("if (league === 'tpbl') return tpblRoster(await getJson(tpblRosterUrl(id)"));
  assert.ok(readFileSync(new URL('../public/sheets.js', import.meta.url), 'utf8').includes("if ((espn && !outside) || league === 'tpbl') views.push(['roster'"));
});
