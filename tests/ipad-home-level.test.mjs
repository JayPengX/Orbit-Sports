// Jay 12-03, an iPad: 首頁 "unbalanced, ugly". Upright, the lead game atop a column sat level
// with the title beside it, not its card; on its side, one game under 更多賽事 was a row
// stretched across the page. Now the lead card drops level with the card beside it (as on the
// board), and a lone game on a wide page is a tile, as two or more are (the phone keeps its row).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const ui = readFileSync(new URL('../public/ui.js', import.meta.url), 'utf8');
const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
const css = readFileSync(new URL('../public/styles.css', import.meta.url), 'utf8');
let chromium = null;
try {
  ({ chromium } = createRequire(import.meta.url)('playwright'));
} catch {}

test('a lone game is a row on a phone, a tile on a wide page', () => {
  assert.ok(app.includes('const kitRail = (games, opts = {}) => (games.length === 1 && !screenFit().wide ? '));
});

test('upright columns: the lead card level with the card under the title beside it', async t => {
  const cols = ui.slice(ui.indexOf('export function cols('), ui.indexOf('// 首頁 on a tablet on its side'));
  assert.ok(cols.includes('headRoom(flow)'), 'the title room measured on the columns');
  const rule = css.split('\n').find(l => l.includes('.q-hero-card:first-child { margin-top: var(--hb-head'));
  assert.ok(rule, 'the lead card dropped by it');
  if (!chromium) return t.skip('no Chromium here');
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 820, height: 1180 } });
    await page.setContent(`<style>body{margin:0} ${rule} .q-flow-col{display:block} .q-section-head{height:44px;margin:0 0 10px}</style>
      <div class="q-flow tab-flow q-flow-laid" style="display:grid;grid-template-columns:1fr 1fr;--hb-head:54px">
        <div class="q-flow-col"><div class="q-hero-card" id="hero" style="height:300px"></div></div>
        <div class="q-flow-col"><section class="q-section"><div class="q-section-head"></div><div class="q-card" id="card" style="height:200px"></div></section></div>
      </div>`);
    const [hero, card] = await page.evaluate(() => ['hero', 'card'].map(id => document.getElementById(id).getBoundingClientRect().top));
    assert.equal(hero, card);
    // Columns with no title atop any: nothing moves.
    await page.evaluate(() => document.querySelector('.q-section-head').parentElement.prepend(document.createElement('p')));
    await page.evaluate(() => document.querySelector('.q-section').replaceWith(document.getElementById('card')));
    assert.equal(await page.evaluate(() => document.getElementById('hero').getBoundingClientRect().top), 0);
  } finally {
    await browser.close();
  }
});
