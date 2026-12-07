// Jay 12-03: Polymarket's odds in the playoff bracket first. A tie whose game is to come and
// nothing of it decided shows each side's chance where its score will be, a first leg's draw
// at its note's end; never on a predicted tie, one with a winner, a score, or a side still open.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { oddsGame, tieOdds } from '../public/lib/playoffs.mjs';

const atl = { id: '1', name: '老鷹' };
const bos = { id: '2', name: '塞爾提克' };
const game = { id: 'g', status: { state: 'pre' }, home: { id: '1' }, away: { id: '2' } };

test("a tie's game to come: each side's chance in the tie's order, a draw's apart", () => {
  const t = { sides: [atl, bos], next: game, score: {} };
  assert.equal(oddsGame(t), game);
  assert.deepEqual(tieOdds(t, game, { home: 0.4 }), { sides: [40, 60], draw: null });
  // The tie's order, not the game's: Boston first.
  assert.deepEqual(tieOdds({ ...t, sides: [bos, atl] }, game, { home: 0.4 }), { sides: [60, 40], draw: null });
  // Soccer: a game that decides the tie can't stay level (Jay 12-07), its draw's share split
  // between the sides as they stand; a first leg of two keeps its draw apart, the three 100.
  assert.deepEqual(tieOdds(t, game, { home: 0.46, draw: 0.27 }), { sides: [63, 37], draw: null });
  assert.deepEqual(tieOdds({ ...t, kind: 'single' }, game, { home: 0.46, draw: 0.27 }), { sides: [63, 37], draw: null });
  assert.deepEqual(tieOdds({ ...t, kind: 'agg' }, game, { home: 0.46, draw: 0.27 }), { sides: [46, 27], draw: 27 });
  assert.equal(tieOdds(t, game, null), null);
  // Nothing to say: predicted, won, scored, a side open, a game on.
  assert.equal(oddsGame({ ...t, projected: true }), null);
  assert.equal(oddsGame({ ...t, winner: '1' }), null);
  assert.equal(oddsGame({ ...t, score: { 1: 2, 2: 1 } }), null);
  assert.equal(oddsGame({ ...t, sides: [atl, null] }), null);
  assert.equal(oddsGame({ ...t, next: { ...game, status: { state: 'in' } } }), null);
});

test('the bracket reads each game once and paints it on every drawing', () => {
  const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.ok(app.includes('const og = oddsGame(t);'));
  assert.ok(app.includes("if (!got) bracketOdds.set(k, (got = { read: winNow({ ...og, league })"));
  assert.ok(app.includes("slot.classList.add('br-odds')"));
});
