// 首頁 on an iPad on its side (Jay 2026-11-06, "kind of ugly ain't it?"):
// the sections were dealt into three columns by height, each a different
// length with holes under them, and a quiet day's two sections sat in two of
// three columns with a third of the screen empty. On q-w3 首頁 is a board now
// (ui.js homeBoard, styles.css .home-board): the day in a main column, my
// leagues and teams in a side column, the lead pieces paired. Checked in a
// real page (Chromium) where one is here; the phone keeps cols.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const ui = readFileSync(new URL('../public/ui.js', import.meta.url), 'utf8');
const css = readFileSync(new URL('../public/styles.css', import.meta.url), 'utf8');
let chromium = null;
try {
  ({ chromium } = createRequire(import.meta.url)('playwright'));
} catch {}

const fnSrc = (() => {
  const a = ui.indexOf('export function homeBoard(');
  const b = ui.indexOf('// Like cards of a list', a);
  return ui.slice(a, b).replaceAll('export ', '');
})();
const boardCss = (() => {
  const a = css.indexOf('/* A rail of cards in a column');
  const b = css.indexOf('/* A list of games as tiles side by side');
  return css.slice(a, b);
})();

const layout = async (page, { width, lead, low = [], side }) =>
  page.evaluate(
    ({ fnSrc, width, lead, low, side }) => {
      const el = (tag, o = {}, kids = []) => {
        const n = document.createElement(tag);
        if (o.class) n.className = o.class;
        n.append(...kids.filter(Boolean));
        return n;
      };
      const { homeBoard, settleBoard } = new Function('el', `${fnSrc}; return { homeBoard, settleBoard };`)(el);
      // A section: its title, then a card (h: the card's height); a lead game: a card alone.
      const sec = h => {
        const n = el('section', { class: 'q-section' }, [el('div', { class: 'q-section-head' }), el('div', { class: 'q-card' })]);
        n.firstChild.style.height = '40px';
        n.lastChild.style.minHeight = `${h}px`;
        return n;
      };
      const heroCard = h => {
        const n = el('div', { class: 'q-hero-card' });
        n.style.minHeight = `${h}px`;
        return n;
      };
      const rail = n => {
        const s = sec(0);
        s.lastChild.replaceWith(el('div', { class: 'q-rail' }, Array.from({ length: n }, () => el('div', { class: 'q-card' }))));
        [...s.lastChild.children].forEach(c => (c.style.height = '200px'));
        return s;
      };
      const l = lead.map((h, i) => (i === 0 ? heroCard(h) : sec(h)));
      const w = low.map(rail);
      const s = side.map(sec);
      const wrap = document.getElementById('wrap');
      wrap.style.width = `${width}px`;
      const board = homeBoard(l, s, new Set(l), w);
      wrap.replaceChildren(board);
      settleBoard(board);
      const rect = n => n.getBoundingClientRect();
      const b = rect(board);
      const cardOf = n => (n.classList.contains('q-hero-card') ? n : n.lastChild);
      return {
        board: b.width,
        wide: board.classList.contains('wide'),
        dropped: s.slice(1).some(n => n.parentElement.classList.contains('hb-low')),
        under: s.slice(1).map(n => ({ inMain: n.parentElement.classList.contains('hb-main'), left: Math.round(rect(n).left - b.left), top: Math.round(rect(n).top - b.top) })),
        tracks: [...l, ...s.slice(0, 1)].map(n => ({ left: Math.round(rect(n).left - b.left), width: Math.round(rect(n).width) })),
        cards: [...l, ...s.slice(0, 1)].map(n => ({ top: Math.round(rect(cardOf(n)).top - b.top), bottom: Math.round(rect(cardOf(n)).bottom - b.top) })),
        low: w.flatMap(x => [...x.querySelector('.q-rail').children].map(c => ({ left: Math.round(rect(c).left - b.left), width: Math.round(rect(c).width) })))
      };
    },
    { fnSrc, width, lead, low, side }
  );

test('the board: three even tracks, every edge lined up, the lead game its own height', { skip: !chromium && 'no browser here' }, async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
    await page.setContent(`<style>.q-rail{display:grid}${boardCss}</style><div id="wrap"></div>`);
    await page.evaluate(() => document.documentElement.classList.add('q-wide'));
    // Jay's iPad (11/7): 下一場 beside 我的比賽, 我的聯賽 to the side, 更多賽事's two cards under.
    const busy = await layout(page, { width: 1040, lead: [380, 430], low: [2], side: [320] });
    const [a, b, c] = busy.tracks;
    assert.ok(Math.abs(a.width - b.width) <= 1 && Math.abs(b.width - c.width) <= 1, `even tracks ${JSON.stringify(busy.tracks)}`);
    assert.ok(Math.abs(b.left - (a.left + a.width) - (c.left - (b.left + b.width))) <= 1, 'one gap');
    assert.equal(busy.cards[0].top, busy.cards[1].top, 'the lead game level with 我的比賽’s card, not its title');
    assert.equal(busy.cards[1].top, busy.cards[2].top, 'and with 我的聯賽’s');
    // (Never stretched to a longer list beside it: its sides the same bands whatever the day; Jay 2026-11-06 "One is fat, they should look alike".)
    assert.equal(busy.cards[0].bottom - busy.cards[0].top, 380, 'the lead game its own height beside a taller 我的比賽');
    // 更多賽事's cards on the same tracks as the cards above.
    for (const [i, x] of busy.low.entries()) {
      assert.ok(Math.abs(x.left - busy.tracks[i].left) <= 1 && Math.abs(x.width - busy.tracks[i].width) <= 1, `更多賽事 card ${i} on track ${i}`);
    }
    // 我的聯賽 short: 更多賽事 runs across all three, under it too.
    assert.ok(busy.wide, 'across all three when the side is short');
    // A long side (my leagues and my teams) beside one lead game: my teams goes under it, not a screen of nothing.
    const long = await layout(page, { width: 1040, lead: [400], side: [500, 400] });
    assert.ok(long.dropped, '我的球隊 under the lead game');
    // A quiet day (one game, my leagues): the game two tracks wide, my leagues the third.
    const quiet = await layout(page, { width: 1040, lead: [380], side: [320] });
    assert.ok(Math.abs(quiet.tracks[0].width - (2 * quiet.tracks[1].width + 20)) <= 2, 'the lone game two tracks wide');
  } finally {
    await browser.close();
  }
});

// Jay's iPad on its side, 2026-11-11 ("Broke"): a day with only 下一場 and
// nothing to the side drew the lone card a phone's width (auto margins in a
// grid shrink it to its content), and one row of 我的比賽 beside 下一場 was
// stretched into a tall empty box.
test('a lone lead game is its own width (up to 720px), centred; a short list beside it keeps its own height', { skip: !chromium && 'no browser here' }, async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
    await page.setContent(`<style>.q-rail{display:grid}${boardCss}</style><div id="wrap"></div>`);
    await page.evaluate(() => document.documentElement.classList.add('q-wide'));
    const lone = await layout(page, { width: 1040, lead: [380], side: [] });
    assert.equal(lone.tracks[0].width, 720, 'the lone 下一場 720px wide, never shrunk to its content');
    assert.equal(lone.tracks[0].left, (1040 - 720) / 2, 'centred');
    // One row of 我的比賽 (60px) beside 下一場 (380px): its card its own height.
    const short = await layout(page, { width: 1040, lead: [380, 60], side: [] });
    assert.ok(short.cards[1].bottom - short.cards[1].top < 120, `one row, no tall empty box: ${JSON.stringify(short.cards)}`);
    assert.equal(short.cards[0].top, short.cards[1].top, 'its card still level with the lead game');
    // A list nearly as tall: level with the lead game at the foot, as before (Jay 2026-11-06).
    const near = await layout(page, { width: 1040, lead: [380, 330], side: [] });
    assert.equal(near.cards[0].bottom, near.cards[1].bottom, 'a list nearly as tall stretched level');
  } finally {
    await browser.close();
  }
});

// Jay's iPad on its side, 12-18 ("iPad is still the UI's weakness"): the lead
// game beside 推薦's long list stood over a hole as tall as itself, 我的球隊
// under 我的比賽 in the side. Now 我的球隊 goes under the lead game, in its track.
test('a lead game far shorter than the list beside it has 我的球隊 under it, not a hole', { skip: !chromium && 'no browser here' }, async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
    await page.setContent(`<style>.q-rail{display:grid}${boardCss}</style><div id="wrap"></div>`);
    await page.evaluate(() => document.documentElement.classList.add('q-wide'));
    const day = await layout(page, { width: 1040, lead: [540, 940], side: [700, 360] });
    const [teams] = day.under;
    assert.ok(teams.inMain, `我的球隊 under the lead game: ${JSON.stringify(day)}`);
    assert.equal(teams.left, day.tracks[0].left, 'in the lead game’s track');
    assert.ok(teams.top > day.cards[0].bottom && teams.top - day.cards[0].bottom < 60, 'right under it');
    assert.equal(day.cards[1].top, day.cards[0].top, 'the list still level with the lead game');
    // A list about as tall as the lead game: nothing moves under it.
    const even = await layout(page, { width: 1040, lead: [540, 560], side: [700, 360] });
    assert.ok(!even.under[0].inMain, 'no hole, nothing under the lead game');
  } finally {
    await browser.close();
  }
});
