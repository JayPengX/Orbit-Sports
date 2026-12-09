import test from 'node:test';
import assert from 'node:assert/strict';
import { byStakes, stakesOf, bySeason, seasonState } from '../public/lib/leagues.mjs';

test("賽事's leagues after the followed ones: what's at stake, then how watchable in Taiwan", () => {
  // sports/bounds.json on 2026-10-25, 中華職棒's 台灣大賽 its last week.
  const bounds = { mlb: { from: '2026-02-21', to: '2026-11-12' }, cpbl: { from: '2026-03-28', to: '2026-11-08' }, nba: { from: '2026-10-04', to: '2027-06-26' }, epl: { from: '2026-08-22', to: '2027-05-30' }, seriea: { from: '2026-08-23', to: '2027-05-31' }, ucl: { from: '2026-09-09', to: '2027-06-01' }, mls: { from: '2026-02-22', to: '2026-12-31' } };
  const order = byStakes(['seriea', 'mls', 'nba', 'ucl', 'epl', 'mlb', 'cpbl'], k => bounds[k] || null, '2026-10-26');
  // (11-30: interest first; MLS's run-in lifts it a tier, after Taiwan's most followed.)
  assert.deepEqual(order, ['cpbl', 'mlb', 'nba', 'epl', 'ucl', 'mls', 'seriea']);
  assert.equal(stakesOf(null, '2026-10-26'), 0);
  // A cup: only its last rounds count (the FA Cup's days, two seasons long, read as past half).
  assert.deepEqual(byStakes(['facup', 'epl'], k => ({ facup: { from: '2025-11-01', to: '2027-05-16' }, epl: bounds.epl })[k], '2026-10-26'), ['epl', 'facup']);
});

test('leagues in season first, on a break next, finished last (Jay 2026-10-28: 中華職棒 over, still on top)', () => {
  const day = '2026-10-28';
  const days = {
    cpbl: ['2026-10-20', '2026-10-25'],
    mlb: ['2026-10-27', '2026-10-28', '2026-10-29'],
    nationsleague: ['2026-11-13', '2026-11-14'],
    epl: ['2026-10-31', '2026-11-01'],
    ucl: ['2026-11-04']
  };
  const stateOf = k => seasonState(days[k] || null, day);
  assert.equal(stateOf('cpbl'), 'over');
  assert.equal(stateOf('mlb'), 'on');
  assert.equal(stateOf('nationsleague'), 'break');
  assert.equal(stateOf('nba'), 'on'); // not read yet: left where it is
  // Followed first (cpbl, nationsleague, epl), then by stakes; season beats both, order kept inside.
  assert.deepEqual(bySeason(['cpbl', 'nationsleague', 'epl', 'mlb', 'nba', 'ucl'], stateOf), ['epl', 'mlb', 'nba', 'ucl', 'nationsleague', 'cpbl']);
  // Past its last possible day a league has nothing at stake.
  assert.equal(stakesOf({ from: '2026-03-01', to: '2026-10-25' }, day), 0);
});

// Jay 11-30: TPBL and the NFL ahead of the football leagues in season; interest first, in tiers.
test('TPBL after the big football leagues, the NFL after them all but the cups', () => {
  const bounds = { tpbl: { from: '2026-10-17', to: '2027-05-16' }, nfl: { from: '2026-09-10', to: '2027-02-14' }, mls: { from: '2026-02-22', to: '2026-12-18' } };
  const order = byStakes(['nfl', 'tpbl', 'laliga', 'seriea', 'epl', 'mls'], k => bounds[k] || { from: '2026-08-15', to: '2027-05-30' }, '2026-11-30');
  // (MLS's play-offs, its last quarter, a tier up: beside the big leagues.)
  assert.deepEqual(order, ['epl', 'mls', 'laliga', 'seriea', 'tpbl', 'nfl']);
});

test("TPBL under the big football leagues, its play-offs too (Jay 12-01)", () => {
  const bounds = { tpbl: { from: '2026-10-17', to: '2027-05-16' }, ligue1: { from: '2026-08-15', to: '2027-06-30' }, uel: { from: '2026-09-17', to: '2027-05-20' } };
  const order = byStakes(['tpbl', 'ligue1', 'uel'], k => bounds[k], '2027-03-28');
  assert.ok(order.indexOf('ligue1') < order.indexOf('tpbl'), order.join(' '));
});

// Jay 12-05: F1's last weekend (its list day the Friday) read as over on its Saturday and Sunday.
test("a race weekend is in season to its race day", () => {
  assert.equal(seasonState(['2026-11-27', '2026-12-04'], '2026-12-06'), 'over');
  const days = ['2026-11-27', '2026-12-04'].flatMap(d => [d, d.replace(/\d\d$/, x => String(Number(x) + 1).padStart(2, '0')), d.replace(/\d\d$/, x => String(Number(x) + 2).padStart(2, '0'))]);
  assert.equal(seasonState(days, '2026-12-06'), 'on');
});

// Jay 12-08: F1, MLS and MLB followed sat behind 歐國聯 at 賽事's end; MLS read over, its
// conference finals a week off not yet in the night's list.
test('the leagues followed stay together in front; a league short of its last day is never over', async () => {
  const { railOrder, seasonWithin } = await import('../public/lib/leagues.mjs');
  const state = { f1: 'over', mls: 'over', mlb: 'break', nba: 'on', epl: 'on', nationsleague: 'break', cpbl: 'over' };
  const order = railOrder(['f1', 'mls', 'mlb'], ['nba', 'epl', 'nationsleague', 'cpbl'], k => state[k]);
  assert.deepEqual(order.slice(0, 3).sort(), ['f1', 'mlb', 'mls'], order.join(' '));
  assert.ok(order.indexOf('mls') < order.indexOf('nba') && order.indexOf('f1') < order.indexOf('nationsleague'));
  assert.deepEqual(order.slice(3), ['nba', 'epl', 'nationsleague', 'cpbl'], 'the rest: in season first');
  // MLS on 12-08: its list's last game 12-07, its season to 12-31: in its play-offs, in season (Jay
  // 12-08: "it's in playoff"); a league idle for weeks with its season still to run, a break.
  const mlsDays = ['2026-12-06', '2026-12-07'];
  assert.equal(seasonWithin(seasonState(mlsDays, '2026-12-08'), { from: '2026-02-22', to: '2026-12-31' }, '2026-12-08', mlsDays), 'on');
  assert.equal(seasonWithin('over', { from: '2026-09-25', to: '2027-06-12' }, '2026-12-08', ['2026-11-18']), 'break', '歐國聯 between windows');
  assert.equal(seasonWithin('over', { from: '2026-03-06', to: '2026-12-04' }, '2026-12-08', ['2026-12-04']), 'over', 'F1 past its last day');
  // Among the leagues followed: play-offs first, never the order they were followed in.
  const { byStakesMine } = await import('../public/lib/leagues.mjs');
  const bounds = { epl: { from: '2026-08-22', to: '2027-05-30' }, mlb: { from: '2026-02-21', to: '2027-12-11' }, mls: { from: '2026-02-22', to: '2026-12-31' }, f1: { from: '2026-03-06', to: '2026-12-04' } };
  const mine = byStakesMine(['epl', 'mlb', 'mls', 'f1'], k => bounds[k], '2026-12-08');
  assert.equal(mine[0], 'mls', mine.join(' '));
  const st = { epl: 'on', mls: 'on', mlb: 'break', f1: 'over' };
  assert.deepEqual(railOrder(mine, ['nba'], k => st[k] || 'on'), ['mls', 'epl', 'mlb', 'f1', 'nba']);
  assert.equal(seasonWithin('over', { from: '2026-03-28', to: '2026-11-08' }, '2026-12-08'), 'over', '中華職棒 past its last day: over');
  assert.equal(seasonWithin('over', null, '2026-12-08'), 'over');
});

// Jay 12-09: MLB's 總冠軍機率 in December, "tag it as next season before next season actually started".
test('between seasons: inside a gap over two months, after the last game with none listed, before the first', async () => {
  const { offSeason } = await import('../public/lib/leagues.mjs');
  const mlb = new Set(['2026-09-28', '2026-10-30', '2026-11-01', '2027-02-20', '2027-03-26', '2027-03-28']);
  assert.deepEqual(offSeason(mlb, '2026-12-09'), { opens: '2027-02-20' });
  assert.deepEqual(offSeason(mlb, '2026-11-05'), { opens: '2027-02-20' }, 'the World Series just over, next season listed');
  assert.equal(offSeason(mlb, '2027-03-27'), false);
  // (A winter break or a World Cup pause is still the season: 25 days, 52 days.)
  assert.equal(offSeason(new Set(['2026-12-20', '2027-01-14']), '2027-01-01'), false);
  assert.equal(offSeason(new Set(['2026-05-25', '2026-07-16']), '2026-06-20'), false);
  // (Over, next not listed; a play-off round not listed yet while the season can still run, never.)
  assert.deepEqual(offSeason(new Set(['2026-11-01']), '2026-12-09'), { opens: null });
  assert.equal(offSeason(new Set(['2026-11-30']), '2026-12-03', { from: '2026-02-20', to: '2026-12-10' }), false);
  // (Before the first game listed; nothing read, nothing said.)
  assert.deepEqual(offSeason(new Set(['2027-02-20']), '2026-12-09'), { opens: '2027-02-20' });
  assert.equal(offSeason(null, '2026-12-09'), false);
});
