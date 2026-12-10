// A game's time (完賽, 19:30) is level with its two sides, not with the
// middle of the whole row (Jay 2026-12-10, iPad: 完賽 sat a line low, the
// series line and the tags under the sides pulling it down). Checked in a
// real page (Chromium) where one is here, with the app's own styles: a
// phone's list row and an iPad's card stretched to its neighbour's height.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const css = readFileSync(new URL('../public/styles.css', import.meta.url), 'utf8');
let chromium = null;
try {
  ({ chromium } = createRequire(import.meta.url)('playwright'));
} catch {}

const side = (name, score) => `<div class="side"><img class="logo" alt=""><span class="side-name">${name}</span><span class="side-score">${score}</span></div>`;
const row = id => `<button class="event-row" type="button" id="${id}">
  <div class="event-meta"><div class="event-status post">完賽</div></div>
  <div class="event-sides">${side('新英格蘭', 2)}${side('費城', 1)}
    <small class="series-line">三戰兩勝・新英格蘭 系列賽 1-0 領先</small>
    <div class="ev-tags"><span class="row-mark"><span>推薦</span></span><span class="q-tag">東區首輪 G3</span></div></div></button>`;

test('完賽 sits level with the two sides, on a phone and in an iPad card', { skip: !chromium && 'no browser here' }, async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1000, height: 800 } });
    await page.setContent(`<style>${css}</style><body style="margin:0;font:16px sans-serif">
      <div class="q-card list" style="width:390px">${row('phone')}</div>
      <div class="q-card list game-grid" style="width:900px;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));align-items:stretch;gap:12px">
        ${row('card')}<div style="height:260px"></div></div></body>`);
    for (const id of ['phone', 'card']) {
      const m = await page.evaluate(id => {
        const r = document.getElementById(id);
        const box = el => el.getBoundingClientRect();
        const [a, b] = [...r.querySelectorAll('.side')].map(box);
        const t = box(r.querySelector('.event-status'));
        return { status: t.top + t.height / 2, sides: (a.top + b.bottom) / 2, gap: b.top - a.bottom };
      }, id);
      assert.ok(Math.abs(m.status - m.sides) <= 2, `${id}: 完賽 at ${m.status.toFixed(1)}, the sides' middle at ${m.sides.toFixed(1)}`);
      assert.ok(m.gap <= 8, `${id}: the two sides stay together (${m.gap.toFixed(1)}px apart)`);
    }
  } finally {
    await browser.close();
  }
});
