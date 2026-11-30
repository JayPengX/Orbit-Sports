// LaLiga and the NFL are leagues like any other (Jay 11-26: "treated like
// additional and have no league logo"): their own logo, a place in the watch
// order, never folded away or kept off 首頁 for want of TV here.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { LEAGUES, TAIWAN_WATCH, leagueLogo } from '../public/lib/leagues.mjs';

const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');

test('LaLiga, the NFL and TPBL: a logo, a place in the order, no fold; no league gone off the rail', () => {
  for (const k of ['laliga', 'nfl']) assert.match(leagueLogo(k) || '', /espncdn/, k);
  assert.match(leagueLogo('tpbl') || '', /img\/tpbl\.png$/);
  for (const k of ['laliga', 'nfl', 'tpbl']) assert.ok(LEAGUES[k] && TAIWAN_WATCH.includes(k), k);
  assert.ok(TAIWAN_WATCH.indexOf('laliga') < TAIWAN_WATCH.indexOf('bundesliga'));
  assert.doesNotMatch(app, /quietLeague|更多聯賽|moreRail|NO_TV/);
  // (Out of season too: every league on the rail, 中華職棒 after its 台灣大賽.)
  const rail = app.slice(app.indexOf('function scoresRail()'), app.indexOf('function renderScores()'));
  assert.match(rail, /Object\.keys\(SPORTS\)\.flatMap\(sp => leaguesOf\(sp\)\)/);
});
