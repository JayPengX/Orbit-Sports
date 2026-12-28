// Jay 12-03: LaLiga's games over sat on 轉播, nobody here carries it: known, not on TV.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tvKnown, onTv } from '../public/lib/tv.mjs';

test("a league nobody here carries is known not on TV (never on 轉播 just in case)", () => {
  const e = { league: 'laliga', id: '1', kind: 'match', start: '2026-12-05T20:00:00Z', status: { state: 'post' }, home: { name: 'Barcelona' }, away: { name: 'Girona' } };
  assert.equal(tvKnown(e), true);
  assert.equal(onTv(e), false);
});

test('only Netflix NFL games qualify for Taiwan recommendations', async () => {
  const { leagueChoices } = await import('../public/lib/picks.mjs');
  const { watchOf } = await import('../public/lib/tv.mjs');
  const game = { league: 'nfl', id: '1', kind: 'match', start: '2026-12-25T21:30Z', status: { state: 'pre' }, home: { name: 'Denver Broncos' }, away: { name: 'Buffalo Bills' } };
  const other = { ...game, id: '2', tv: 'Prime Video' };
  assert.equal(tvKnown(other), true);
  assert.equal(onTv(other), false);
  assert.equal(watchOf(game).svc, 'netflix');
  const options = { watched: ['nfl'], onTv, tvKnown };
  assert.deepEqual([...leagueChoices([game, other], options)], ['nfl:1']);
  assert.equal(leagueChoices([other], options).size, 0);
  assert.equal(leagueChoices([{ ...other, status: { state: 'in' } }], { ...options, kept: { get: () => 'nfl:2' } }).size, 0);
  const later = { ...game, start: '2027-01-10T01:00Z' };
  assert.equal(onTv(later), false);
  assert.equal(onTv({ ...later, tv: 'Local · Netflix' }), true);
  assert.equal(onTv({ ...later, league: 'laliga', tv: 'Netflix' }), false);
  assert.equal(onTv({ ...game, timeTbd: true }), false);
});

test('a change of services updates picks and watch links without hiding game details', async t => {
  const { servicePref, servicesOf, tvOf, watchOf } = await import('../public/lib/tv.mjs');
  const e = { league: 'nfl', id: '3', kind: 'match', start: '2026-12-25T18:00Z', status: { state: 'pre' }, tv: 'Netflix' };
  let saved = servicesOf(['dazn', 'unknown']);
  servicePref(() => saved);
  t.after(() => servicePref(() => servicesOf()));
  assert.deepEqual(saved, ['dazn']);
  assert.equal(onTv(e), false);
  assert.equal(tvKnown(e), true);
  assert.deepEqual(tvOf(e).map(b => b.svc), ['netflix', 'gamepass']);
  saved = ['gamepass'];
  assert.equal(watchOf(e).svc, 'gamepass');
  assert.equal(onTv({ ...e, tv: 'CBS' }), true);
  saved = servicesOf([]);
  assert.equal(watchOf(e), null);
  assert.equal(tvKnown({ league: 'epl' }), true);
  saved = ['netflix'];
  assert.equal(watchOf(e).svc, 'netflix');
  assert.equal(onTv({ ...e, tv: 'CBS' }), false);
});

test('NBA League Pass is an independent selection even without a local broadcast', async t => {
  const { servicePref, servicesOf, watchOf } = await import('../public/lib/tv.mjs');
  const e = { league: 'nba', id: '9', kind: 'match', start: '2027-01-05T02:00Z', status: { state: 'pre' }, home: { name: 'Boston Celtics' }, away: { name: 'Miami Heat' } };
  t.after(() => servicePref(() => servicesOf()));
  servicePref(() => ['hami']);
  assert.equal(onTv(e), false);
  servicePref(() => ['leaguepass']);
  assert.equal(tvKnown(e), true);
  assert.equal(watchOf(e).svc, 'leaguepass');
  assert.equal(onTv({ ...e, league: 'nfl' }), false);
  servicePref(() => servicesOf([]));
  assert.equal(onTv(e), false);
});
