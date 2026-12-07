import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { liveTable } from '../public/lib/title.mjs';

// Jay 12-06: "We need live leaderboard for F1 as well like those in NBA and soccer": the standings
// stood still through a race. A race on now: its points as the cars run, each driver's place on its row.
test("F1's 排名 live through a race: points by the running order, place and move on each row", () => {
  const d = (id, en, pts) => ({ id, name: en, en, athlete: true, stats: { PTS: String(pts) } });
  const drivers = { name: '車手', rows: [d('1', 'Lando Norris', 400), d('2', 'Max Verstappen', 390), d('3', 'Oscar Piastri', 380), d('4', 'Kimi Antonelli', 200)] };
  const teams = { name: '車隊', rows: [{ id: 'm', name: 'McLaren', en: 'McLaren', stats: { PTS: '780' } }, { id: 'r', name: 'Red Bull', en: 'Red Bull', stats: { PTS: '600' } }, { id: 'me', name: 'Mercedes', en: 'Mercedes', stats: { PTS: '400' } }] };
  const race = { abbr: 'Race', start: '2026-12-06T13:00Z', status: { state: 'in' } };
  const ev = { id: 'w', name: 'Abu Dhabi GP', kind: 'field', start: race.start, sessions: [race] };
  // F1's names in full ("Andrea Kimi Antonelli"), its team names its own ("Red Bull Racing").
  const cars = [
    { name: 'Max Verstappen', team: 'Red Bull Racing', pos: 1 },
    { name: 'Oscar Piastri', team: 'McLaren', pos: 2 },
    { name: 'Andrea Kimi Antonelli', team: 'Mercedes', pos: 3 },
    { name: 'Lando Norris', team: 'McLaren', pos: 18, out: true }
  ];
  const orderOf = (e, x) => (e.id === 'w' && x.abbr === 'Race' ? cars : null);
  const out = liveTable([drivers, teams], [ev], 'racing', { live: true, orderOf, teamOf: () => '' });
  assert.equal(out.live, 1);
  assert.deepEqual(out[0].rows.map(r => [r.id, r.stats.PTS, r.live?.pos, r.moved || 0]), [
    ['2', '415', 1, 1],
    ['1', '400', 0, -1],
    ['3', '398', 2, 0],
    ['4', '215', 3, 0]
  ]);
  assert.deepEqual(out[1].rows.map(r => [r.id, r.stats.PTS, r.live?.add]), [['m', '798', 18], ['r', '625', 25], ['me', '415', 15]]);
  // Not looked at live (a team's page, the title fight): the table as it stands.
  assert.deepEqual(liveTable([drivers], [ev], 'racing', { orderOf }).map(g => g.rows.map(r => r.stats.PTS)), [['400', '390', '380', '200']]);
  // Wired: 排名 asks F1's feed, the poll draws it again, the row says the place.
  const sheets = readFileSync(new URL('../public/sheets.js', import.meta.url), 'utf8');
  assert.ok(sheets.includes("orderOf: live && sport === 'racing' ? raceOrderNow : null"));
  assert.ok(sheets.includes('`P${r.live.pos}`'));
  const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.ok(app.includes("(on.sessionKey === 'Race' || on.sessionKey === 'SR') && state.tab === 'matches' && state.scores.league === 'f1' && state.scores.view === 'table') renderScores();"));
});
