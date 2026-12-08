import test from 'node:test';
import assert from 'node:assert/strict';
import { tieOdds } from '../public/lib/playoffs.mjs';

const game = { id: 'g', status: { state: 'pre' }, home: { id: '1' }, away: { id: '2' } };
const t = { sides: [{ id: '1' }, { id: '2' }], next: game, score: {} };

test('a game that decides the tie has no draw; a first leg of two keeps it', () => {
  assert.equal(tieOdds(t, game, { home: 0.5, draw: 0.3 }).draw, null);
  assert.deepEqual(tieOdds(t, game, { home: 0.5, draw: 0.3 }).sides, [71, 29]);
  assert.equal(tieOdds({ ...t, kind: 'agg' }, game, { home: 0.5, draw: 0.3 }).draw, 30);
});

