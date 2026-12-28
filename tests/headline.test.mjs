// 賽事's 焦點賽事 (Jay 12-28): "it's dominated by NBA", "a day full of NBA will still be out placed by a
// TPBL game of first and second". Each game counted against its own league, by how much that's watched.
import test from 'node:test';
import assert from 'node:assert/strict';
import { headline, headlineWords as words, howOften, bigness } from '../public/lib/headline.mjs';

const headlineWords = (...a) => words(...a).replaceAll('\u00a0', ' ');
const side = (id, name = id) => ({ id, name, en: name, short: name, score: '' });
const game = (league, away, home, extra = {}) => ({ league, id: `${league}-${away.id}-${home.id}`, kind: 'match', start: '2026-12-28T02:00Z', status: { state: 'pre' }, away, home, ...extra });
// A league's table: `n` sides, first to last, in `groups` groups taken in turn.
const table = (p, n, groups = ['']) => Object.fromEntries(Array.from({ length: n }, (_, i) => [`${p}${i + 1}`, { pos: Math.floor(i / groups.length) + 1, n: n / groups.length, group: groups[i % groups.length], gp: 30, rate: 1 - i / n }]));
const tables = { nba: table('n', 30, ['西區', '東區']), tpbl: table('t', 7), epl: table('e', 20), laliga: table('l', 20) };
const at = (l, p) => (a, b, extra) => game(l, side(`${p}${a}`), side(`${p}${b}`), extra);
const [nba, tpbl, epl] = [at('nba', 'n'), at('tpbl', 't'), at('epl', 'e')];
const pick = list => headline(list, { tables });

test("TPBL's first against second never beats a good NBA game, and alone doesn't make a day", () => {
  assert.equal(pick([tpbl(1, 2), nba(3, 5), nba(20, 25)]).event.league, 'nba');
  assert.ok(bigness(tpbl(1, 2), { tables }).score < bigness(nba(3, 5), { tables }).score);
  assert.equal(pick([tpbl(1, 2), nba(20, 25)]), null, 'an ordinary NBA night beside it: no headline, never TPBL by default');
});

test("the NBA's size doesn't win it the day: the same places are rarer in a smaller league's week", () => {
  assert.ok(howOften(epl(1, 4), tables) > 3 * howOften(nba(2, 6), tables));
  assert.equal(pick([nba(2, 6), nba(4, 7), nba(9, 10), epl(1, 4)]).event.league, 'epl');
  assert.ok(howOften(nba(14, 16), tables) < 1, 'a middling NBA game: every day');
});

test('a rivalry and a final lead whatever the tables say; the card says which, and the places', () => {
  const t = { ...tables, laliga: { 86: tables.laliga.l1, 83: tables.laliga.l2, ...tables.laliga } };
  const clasico = game('laliga', side('83', 'Barcelona'), side('86', 'Real Madrid'));
  const h = headline([nba(1, 3), clasico], { tables: t });
  assert.equal(h.event, clasico);
  assert.match(headlineWords(h, [clasico.away, clasico.home], { tables: t }), /^西班牙國家德比 · 第 1 名對上第 2 名$/);
  const final = nba(15, 18, { note: 'NBA Cup Championship' });
  assert.equal(pick([nba(1, 3), final]).event, final);
});

test("Derby County's name is no derby", () => {
  assert.deepEqual(bigness({ ...game('facup', side('a', 'Derby County'), side('b', 'Norwich City')), name: 'Derby County at Norwich City' }, {}).why, []);
});

test('billed as a contest: the lower side takes on the higher, places by conference', () => {
  const h = pick([nba(5, 1)]);
  assert.equal(headlineWords(h, [h.event.away, h.event.home], { tables }), '西區四強卡位戰 · 第 3 名挑戰榜首');
  const x = pick([nba(2, 1)]);
  assert.equal(headlineWords(x, [x.event.away, x.event.home], { tables }), '龍頭對決 · 東區第 1 名對上西區第 1 名');
  assert.equal(headlineWords(x, [x.event.away, x.event.home], { tables, lang: 'en' }), 'Leaders collide · 東區 1st v 西區 1st');
});

test('a good side against one well below it still says why', () => {
  const h = { event: epl(9, 1), why: [] };
  assert.equal(headlineWords(h, [h.event.away, h.event.home], { tables }), '爆冷警報 · 第 9 名挑戰榜首');
  const low = { event: epl(10, 8), why: [] };
  assert.equal(headlineWords(low, [low.event.away, low.event.home], { tables }), '積分爭奪戰 · 第 10 名挑戰第 8 名', 'no upset between two mid-table sides');
  assert.equal(headlineWords(h, [h.event.away, h.event.home], { tables: {} }), '', 'no table: nothing said');
});

test('the day keeps its game while it is played; one over gives way only to another big one to come', () => {
  const big = nba(1, 2, { status: { state: 'in', period: 4 }, home: { ...side('n2'), score: '60' }, away: { ...side('n1'), score: '99' } });
  assert.equal(pick([big, nba(3, 5)]).event, big, 'a rout under way');
  const over = { ...big, status: { state: 'post' } };
  assert.equal(pick([over, nba(3, 5)]).event.id, 'nba-n3-n5');
  assert.equal(pick([over, nba(20, 25)]).event, over);
});

test('no word on a side not known yet, a preseason game, or a table a few games old', () => {
  assert.equal(bigness(nba(1, 2, { home: side('-1', 'TBD') }), { tables }).score, 0);
  assert.equal(bigness(nba(1, 2, { stage: { key: 'pre' } }), { tables }).score, 0);
  const early = { nba: Object.fromEntries(Object.entries(tables.nba).map(([k, r]) => [k, { ...r, gp: 1 }])) };
  assert.equal(headline([nba(1, 2)], { tables: early }), null);
});

test("a game on America's big network says nothing American: a featured game, and the places when known", () => {
  const h = { event: nba(14, 16, { tv: 'ESPN' }), why: ['slot'] };
  const said = headlineWords(h, [h.event.away, h.event.home], { tables });
  assert.doesNotMatch(said, /全美|黃金/);
  assert.match(said, /^精選對戰 · /);
  assert.equal(headlineWords(h, [h.event.away, h.event.home], { tables: {} }), '精選對戰', 'no table: the billing alone');
  assert.doesNotMatch(headlineWords(h, [h.event.away, h.event.home], { tables, lang: 'en' }), /US/);
});
