// A day whose games are all picks (推薦) on a tablet: each game still a card
// on its own grey, like any other day's (Jay 2026-12-10, iPad, MLS 12/3: three
// picks drawn with no card at all). A list of picks only drops the pick's
// tint (styles.css), and that took the card's grey with it. Checked in a
// real page (Chromium) where one is here, with the app's own styles.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const css = readFileSync(new URL('../public/styles.css', import.meta.url), 'utf8');
let chromium = null;
try {
  ({ chromium } = createRequire(import.meta.url)('playwright'));
} catch {}

const row = picked => `<button class="event-row${picked ? ' picked' : ''}" type="button"><div class="event-meta">完賽</div><div class="event-sides"><div class="side">新英格蘭</div><div class="side">費城</div></div></button>`;

test('a tablet day of picks only: every game on its card, as on a day of a few', { skip: !chromium && 'no browser here' }, async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1100, height: 600 } });
    await page.setContent(`<html class="q-wide q-w3" style="--q-surface:rgb(28, 28, 30);--q-fill-4:rgb(44, 44, 46)"><style>${css}</style><body>
      <div class="q-card list game-grid" id="all">${row(1)}${row(1)}${row(1)}</div>
      <div class="q-card list game-grid" id="few">${row(1)}${row(0)}${row(0)}</div></body></html>`);
    const bg = sel => page.$$eval(sel, rows => rows.map(r => getComputedStyle(r).backgroundColor));
    assert.deepEqual(await bg('#all > .event-row'), ['rgb(28, 28, 30)', 'rgb(28, 28, 30)', 'rgb(28, 28, 30)'], 'all picks: each on the card grey');
    assert.deepEqual(await bg('#few > .event-row'), ['rgb(28, 28, 30)', 'rgb(28, 28, 30)', 'rgb(28, 28, 30)'], 'one pick of three: the same cards');
  } finally {
    await browser.close();
  }
});
