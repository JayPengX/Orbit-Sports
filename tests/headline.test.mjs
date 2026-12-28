// 賽事's 焦點賽事 (Jay 12-28): the same game for everyone, one that stands out, its reason said; else none.
import test from 'node:test';
import assert from 'node:assert/strict';
import { headline, headlineWords } from '../public/lib/headline.mjs';

const NOW = Date.parse('2026-12-28T00:30:00Z');
const side = (id, name, score = '') => ({ id, name, en: name, short: name, score });
const game = (id, away, home, state = 'pre', extra = {}) => ({ league: 'nba', id, kind: 'match', start: '2026-12-28T02:00Z', status: { state }, away, home, ...extra });
const conf = (group, ids) => Object.fromEntries(ids.map((id, i) => [id, { pos: i + 1, n: 15, group, gp: 31 }]));
const ids = p => Array.from({ length: 15 }, (_, i) => `${p}${i + 1}`);
const tables = { nba: { ...conf('西區', ids('w')), ...conf('東區', ids('e')) } };

const top = game('top', side('w4', 'Grizzlies'), side('w2', 'Lakers'));
const famous = game('famous', side('w5', 'Wolves'), side('w9', 'Warriors'));
const plain = game('plain', side('e9', 'Nets'), side('e8', 'Knicks'), 'in');

test('two sides near the top lead the day, and the card says so', () => {
  const h = headline([plain, famous, top], { tables, now: NOW });
  assert.equal(h.event.id, 'top');
  assert.equal(headlineWords(h, [top.away, top.home], { tables }), '西區第 4 名對第 2 名');
  assert.equal(headlineWords(h, [side('e1', 'A'), side('w2', 'B')], { tables }), '東區第 1 名對西區第 2 名');
});

test('no game that stands out: no headline, one famous club or a game on now is not enough', () => {
  assert.equal(headline([plain, famous], { tables, now: NOW }), null);
  // A group of four's 2nd v 3rd, and places two games in: not the top of anything yet.
  const four = Object.fromEntries(['a', 'b', 'c', 'd'].map((id, i) => [id, { pos: i + 1, n: 4, gp: 9 }]));
  assert.equal(headline([{ ...top, league: 'nationsleague', away: side('b', 'B'), home: side('c', 'C') }], { tables: { nationsleague: four }, now: NOW }), null);
  const early = { nba: Object.fromEntries(Object.entries(tables.nba).map(([k, r]) => [k, { ...r, gp: 2 }])) };
  assert.equal(headline([top], { tables: early, now: NOW }), null);
});

test('a game over gives way to one still to come that stands out, and leads when none is left', () => {
  const over = game('over', side('w1', 'Spurs', '99'), side('e1', 'Celtics', '101'), 'post');
  assert.equal(headline([over, top], { tables, now: NOW }).event.id, 'top');
  assert.equal(headline([over, plain], { tables, now: NOW }).event.id, 'over');
});

test('a close last quarter stands out; a final outranks a meeting at the top', () => {
  const tight = game('tight', side('e9', 'Nets', '98'), side('e8', 'Knicks', '96'), 'in', { status: { state: 'in', period: 4 } });
  assert.equal(headline([tight, famous], { tables, now: NOW }).reason, 'tight');
  const final = game('final', side('w7', 'A'), side('e7', 'B'), 'pre', { stage: { key: 'final' } });
  assert.equal(headline([top, final], { tables, now: NOW }).event.id, 'final');
});
