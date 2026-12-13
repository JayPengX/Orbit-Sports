// Jay 12-14: "皇家馬德里 最快第 7 比賽日確定第一" had lost its day (the round with its day ran past the
// line), and TPBL's "冠軍最快第 23 場才會確定" never had one: "how am I supposed to know when is the
// 23rd". The soonest is said by the leader's game day, the round only without one; a league read
// from its own site (TPBL, CPBL) has the day too, from its season months ahead.
import test from 'node:test';
import assert from 'node:assert/strict';
import { soonestWord } from '../public/lib/title.mjs';

test('the soonest is said by its day, the round or game only without one', () => {
  assert.equal(soonestWord({ day: '1/20', round: '第 7 比賽日', game: 7 }), '最快 1/20');
  assert.equal(soonestWord({ day: '2/28', game: 23 }), '最快 2/28');
  assert.equal(soonestWord({ round: '第 7 比賽日', game: 7 }), '最快第 7 比賽日');
  assert.equal(soonestWord({ game: 23 }), '最快第 23 場');
  assert.equal(soonestWord({ day: 'Jan 20', round: 'matchday 7', en: true }), 'on Jan 20 at the earliest');
  assert.equal(soonestWord({ day: '1/20', bold: x => `<b>${x}</b>` }), '最快 <b>1/20</b>');
});

// The Kings, 8-2 on 12-14 (real TPBL list): their 13th game to come, 2/28, is two months out.
// Here the 20th, ten weeks off: past the three months read for the home page.
test("a TPBL leader's n-th game to come is found on the league's own season, months ahead", async () => {
  const now = Date.now();
  const month = k => { const d = new Date(now + 8 * 3_600_000); return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + k, 1)).toISOString().slice(0, 7); };
  // Two Kings games a week from tomorrow on, one played last week; another side's between.
  const games = {};
  const add = (id, start, home, away, state) => (games[start.slice(0, 7)] ||= []).push({ id, start, home: { en: home, zh: home, short: home }, away: { en: away, zh: away, short: away }, state, ...(state === 'post' ? { homeScore: 90, awayScore: 80 } : {}) });
  add('p1', new Date(now - 7 * 86_400_000).toISOString(), 'New Taipei Kings', 'Taipei Taishin Mars', 'post');
  for (let i = 0; i < 30; i++) {
    const at = now + 86_400_000 + i * 3.5 * 86_400_000;
    add(`k${i}`, new Date(at).toISOString(), i % 2 ? 'Kaohsiung Aquas' : 'New Taipei Kings', i % 2 ? 'New Taipei Kings' : 'Formosa Dreamers', 'pre');
    add(`o${i}`, new Date(at + 3_600_000).toISOString(), 'Taoyuan Pilots', 'Formosa Dreamers', 'pre');
  }
  const answer = u => {
    const ym = /tpbl\/(\d{4}-\d{2})\.json/.exec(u)?.[1];
    return ym ? { s: 200, b: { league: 'tpbl', month: ym, games: games[ym] || [] } } : { s: 404 };
  };
  globalThis.fetch = async input => {
    const url = new URL(String(input?.url || input));
    const us = url.searchParams.getAll('u');
    const body = us.length ? { r: us.map(answer) } : answer(url.searchParams.get('url') || '').b;
    return new Response(JSON.stringify(body), { status: 200, headers: { 'content-type': 'application/json' } });
  };
  const { gamesOf, nthGameAhead } = await import('../public/lib/espn.mjs');
  const list = await gamesOf('tpbl', 'New Taipei Kings', 4);
  assert.ok(list.every(e => e.home.id === 'New Taipei Kings' || e.away.id === 'New Taipei Kings'), "the leader's games only");
  assert.equal(list[0].id, 'p1');
  const far = nthGameAhead(list, 'tpbl', 20);
  assert.equal(far?.id, 'k19', 'its 20th game to come, the one played not counted');
  assert.ok(far.start.slice(0, 7) >= month(2), 'two months out');
});
