// Jay 11-29: Miami's card said 愛爾達・重播 under its Apple TV game.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test("a followed card's replay says Apple TV for an Apple TV game", () => {
  const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  const fn = app.slice(app.indexOf('function withAgain('), app.indexOf('// An opponent on a followed card'));
  assert.match(fn, /r\.apple \? \(en \? 'Apple TV · replay' : 'Apple TV・重播'\)/);
});
