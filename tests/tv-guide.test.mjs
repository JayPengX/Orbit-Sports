// Each service's 節目表 (lib/tv-guide.mjs, Jay 12-29).
import test from 'node:test';
import assert from 'node:assert/strict';
import { hamiShows, gameShows } from '../public/lib/tv-guide.mjs';
import { SERVICES } from '../public/lib/tv.mjs';
import { SERVICE_HOME, eltaChannel } from '../public/lib/broadcast.mjs';

const at = '2026-12-30T03:30:00Z';
const show = (league, ...chs) => ({ league, start: Date.parse(at), end: Date.parse(at) + 9e6, teams: [], title: '', channels: chs.map(ch => ({ ch })) });

test("Hami's guide is ELTA's on the channels it carries, never the Premier League", () => {
  const out = hamiShows([show('nba', 101, 544), show('nba', 544), show('epl', 101)]);
  assert.equal(out.length, 1);
  assert.deepEqual(out[0].channels.map(c => c.ch), [101]);
  assert.match(out[0].channels[0].link.url, /hamivideo\.hinet\.net\/channel\//);
});

test('a game both lists name on Hami is there once', () => {
  const e = { league: 'nba', id: '1', start: at, status: { state: 'pre' } };
  const tvOf = () => [{ ...eltaChannel(101), at: Date.parse(at), exact: true }, { svc: 'hami', nba: true, exact: true }];
  assert.equal(gameShows('hami', [e], tvOf, []).length, 1);
  assert.equal(gameShows('hami', [e], tvOf, [show('nba', 101)]).length, 0);
});

test("a service's guide has only its games, those over or off gone", () => {
  const e = (league, state) => ({ league, start: at, status: { state } });
  const tvOf = () => [{ svc: 'dazn', exact: true }];
  assert.deepEqual(gameShows('dazn', [e('laliga', 'pre'), e('laliga', 'post'), e('epl', 'pre')], tvOf).map(x => x.league), ['laliga']);
});

test('every service opens somewhere', () => {
  for (const [id] of SERVICES) assert.match(SERVICE_HOME[id]?.url || '', /^https:/, id);
});
