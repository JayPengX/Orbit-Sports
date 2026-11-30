// Apple Sports' row: a game to come or on, in a league Apple Sports carries, on an iPhone only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { appleSportsOf } from '../public/lib/broadcast.mjs';

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15';
const game = (league, state = 'pre', more = {}) => ({ league, status: { state, ...more } });

test('Apple Sports: an NBA game to come or on, on an iPhone, opens its App Store page', () => {
  for (const state of ['pre', 'in']) assert.match(appleSportsOf(game('nba', state), IPHONE).app, /^itms-apps:\/\/.*id6446788829$/);
  assert.equal(appleSportsOf(game('nba', 'post'), IPHONE), null);
  assert.equal(appleSportsOf(game('nba', 'pre', { void: true }), IPHONE), null);
  assert.equal(appleSportsOf(game('cpbl'), IPHONE), null);
  assert.equal(appleSportsOf(game('tpbl'), IPHONE), null);
  assert.equal(appleSportsOf(game('nba'), 'Mozilla/5.0 (iPad; CPU OS 18_0 like Mac OS X)'), null);
  assert.equal(appleSportsOf(game('nba'), 'Mozilla/5.0 (Linux; Android 14)'), null);
});

test("Apple Sports' row is on the game sheet, between 轉播 and 比賽資訊, and on a race weekend's", () => {
  const src = readFileSync(new URL('../public/sheets.js', import.meta.url), 'utf8');
  assert.match(src, /'tv', 'apple', 'info'\]/);
  assert.match(src, /apple: appleSportsRow\(e\)/);
  assert.match(src, /twCard\(e\.league, e\), appleSportsRow\(e\)/);
});
