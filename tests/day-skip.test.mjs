// Jay 11-27, Sports slower since the new leagues: a day read asked every league, a game or not.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test("a day's read skips a league not theirs with no game near that day; every league's days read once 首頁 is up", () => {
  const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  const fn = app.slice(app.indexOf('async function readDay('), app.indexOf('const dates = espnDaysOf(date);', app.indexOf('async function readDay(')));
  assert.match(fn, /mine\.has\(k\) \|\| !LEAGUES\[k\]\.espn \? null : leagueDays\(k\)/);
  assert.match(fn, /days\.has\(date\) \|\| days\.has\(addDays\(date, 1\)\) \|\| days\.has\(addDays\(date, -1\)\)/);
  assert.match(app, /\$\('loading'\)\.hidden = true;\n[\s\S]{0,300}Object\.keys\(LEAGUES\)\.filter\(k => LEAGUES\[k\]\.espn\)\.forEach\(k => leagueDays\(k\)\)/);
});
