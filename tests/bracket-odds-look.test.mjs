import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { tieOdds } from '../public/lib/playoffs.mjs';

// Jay 2026-12-07: "the bracket probability need to load with the skeleton not popping in
// after, and the draw is text wrap and in playoff I believe there is no draw … so remove draw
// when draw can't be possible and show the number more stylish … but the number may still be
// too big".
const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
const css = readFileSync(new URL('../public/styles.css', import.meta.url), 'utf8');
const game = { id: 'g', status: { state: 'pre' }, home: { id: '1' }, away: { id: '2' } };
const t = { sides: [{ id: '1' }, { id: '2' }], next: game, score: {} };

test('a game that decides the tie has no draw; a first leg of two keeps it', () => {
  assert.equal(tieOdds(t, game, { home: 0.5, draw: 0.3 }).draw, null);
  assert.deepEqual(tieOdds(t, game, { home: 0.5, draw: 0.3 }).sides, [71, 29]);
  assert.equal(tieOdds({ ...t, kind: 'agg' }, game, { home: 0.5, draw: 0.3 }).draw, 30);
});

test('a shimmer holds each odds place while read; the figure small, the likelier stressed', () => {
  assert.match(app, /else slots\.forEach\(slot => slot\?\.classList\.add\('q-skel', 'br-odds-hold'\)\), got\.read\.then\(\(\) => paint\(got\.odds\)\);/);
  assert.match(app, /slot\.classList\.toggle\('fav', o\.sides\[i\] > o\.sides\[1 - i\]\);/);
  // (The draw its own place at the note's end, never cut off with the note's words.)
  assert.match(app, /n\.classList\.add\('has-draw'\), n\.append\(el\('span', \{ class: 'br-draw num' \}/);
  assert.doesNotMatch(app, /n\.textContent = `\$\{n\.textContent\} · /);
  assert.match(css, /\.br-score\.br-odds-hold \{ display: inline-block; width: 38px; height: 20px;/);
  assert.match(css, /\.br-score\.br-odds \{ font-size: 13px;/);
});
