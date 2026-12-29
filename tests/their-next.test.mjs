// 追蹤's hero is the soonest of theirs, whichever sport (Jay 12-29: a popular team followed put its
// own sport's next game there, over the one tonight), and every team followed is read, not the first 12.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { theirNext } from '../public/lib/follows.mjs';

const g = (id, start, state = 'pre') => ({ id, start, status: { state } });

test('the soonest game, whatever its sport or the order they came in', () => {
  const list = [g('mlb', '2027-03-26T02:00:00Z'), g('nba', '2026-12-30T03:30:00Z'), g('cpbl', '2026-12-29T10:35:00Z')];
  assert.equal(theirNext(list).id, 'cpbl');
  assert.equal(theirNext([...list].reverse()).id, 'cpbl');
  assert.equal(theirNext([]), null);
});

test('one on now first; at the same moment, their own team before a league’s pick', () => {
  const own = e => e.id === 'mine';
  assert.equal(theirNext([g('soon', '2026-12-29T10:00:00Z'), g('on', '2026-12-29T09:00:00Z', 'in')]).id, 'on');
  assert.equal(theirNext([g('pick', '2026-12-29T10:00:00Z'), g('mine', '2026-12-29T10:00:00Z')], own).id, 'mine');
  assert.equal(theirNext([g('pick', '2026-12-29T09:00:00Z', 'in'), g('mine', '2026-12-29T09:30:00Z', 'in')], own).id, 'mine');
  assert.equal(theirNext([g('pick', '2026-12-29T09:59:00+00:00'), g('mine', '2026-12-29T18:30:00+08:00')], own).id, 'pick', 'by the moment, not the text');
});

test('a follow keeps today and tomorrow while they are read again; every team is read', () => {
  const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  const changed = app.slice(app.indexOf('function changed() {'), app.indexOf('const OPENED_KEY'));
  assert.match(changed, /nearDays\(\)\) loadDay\(d\)/);
  assert.match(app.slice(app.indexOf('function repaintDay')).slice(0, 900), /'following'.*renderFollowing/);
  assert.doesNotMatch(app.slice(app.indexOf('async function loadFollowedTeams')).slice(0, 400), /slice\(0, 12\)/);
});
