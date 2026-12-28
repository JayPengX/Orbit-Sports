// Jay 12-03: LaLiga's games over sat on 轉播 though no service of the person's carried it: known, not on TV.
// Jay 12-28: LaLiga streams on DAZN in Taiwan (every game of 2026-27) and the app didn't say so.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tvKnown, onTv, tvOf, watchOf, servicePref, servicesOf } from '../public/lib/tv.mjs';

const liga = { league: 'laliga', id: '1', kind: 'match', start: '2026-12-05T20:00:00Z', status: { state: 'post' }, home: { name: 'Barcelona' }, away: { name: 'Girona' } };

test('LaLiga is on DAZN: listed on its page always, on TV for someone with DAZN', t => {
  t.after(() => servicePref(() => servicesOf()));
  // The game's page lists every Taiwan option, whatever the person has.
  assert.deepEqual(tvOf(liga).map(b => b.svc), ['dazn']);
  // Without DAZN among their services: known, not on (never on 轉播 just in case).
  assert.equal(tvKnown(liga), true);
  assert.equal(onTv(liga), false);
  servicePref(() => servicesOf(['dazn']));
  assert.equal(tvKnown(liga), true);
  assert.equal(onTv(liga), true);
  assert.equal(watchOf(liga).svc, 'dazn');
});

test("Hami's ELTA channels never carry the Premier League or the Champions League (no rights)", async t => {
  const { streamingFor } = await import('../public/lib/broadcast.mjs');
  const ch = { svc: 'elta', exact: true, ch: 101, short: { zh: '愛爾達1台', en: 'ELTA 1' } };
  assert.deepEqual(streamingFor({ league: 'epl' }, [ch], null), []);
  assert.deepEqual(streamingFor({ league: 'ucl' }, [ch], null), []);
  assert.deepEqual(streamingFor({ league: 'seriea' }, [ch], null).map(b => b.svc), ['hami']);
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

test('first run suggests only three services and preserves explicit choices', async () => {
  const { servicesOf } = await import('../public/lib/tv.mjs');
  assert.deepEqual(servicesOf(), ['elta', 'netflix', 'youtube']);
  assert.deepEqual(servicesOf(['hami', 'leaguepass']), ['hami', 'leaguepass']);
  assert.deepEqual(servicesOf([]), []);
});

test('Hami TV Sports and CPBLTV all-games have different 2026 home club coverage', async t => {
  const { servicePref, servicesOf, watchOf } = await import('../public/lib/tv.mjs');
  t.after(() => servicePref(() => servicesOf()));
  const game = en => ({ league: 'cpbl', kind: 'match', status: { state: 'pre' }, start: '2026-07-25T09:00Z', home: { en, name: en }, away: { name: 'Fubon Guardians' } });
  servicePref(() => ['hami']);
  for (const en of ['TSG Hawks', 'Uni-President Lions', 'Wei Chuan Dragons', 'Fubon Guardians']) assert.equal(watchOf(game(en)).svc, 'hami');
  for (const en of ['CTBC Brothers', 'Rakuten Monkeys']) assert.equal(onTv(game(en)), false);
  assert.equal(onTv({ ...game('TSG Hawks'), start: '2027-04-03T09:00Z' }), false);
  servicePref(() => ['cpbltv']);
  assert.equal(watchOf(game('Rakuten Monkeys')).svc, 'cpbltv');
  assert.equal(watchOf(game('TSG Hawks')).svc, 'cpbltv');
});
