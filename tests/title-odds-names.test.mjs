// 奪冠機率's names are never cut (Jay 2026-12-14: "巴黎聖日…" at 390): a long one shrinks to fit
// (the kit's .q-fit-wrap), and wraps onto a second line only past that, at its word (巴黎 / 聖日耳曼,
// never 巴黎聖 / 日耳曼: nameWords); every name one size
// (.q-fit-same). Checked in a real
// page (Chromium) where one is here, at 320 and 390, with the kit's own fitting.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { nameWords } from '../public/lib/title.mjs';

const root = new URL('../', import.meta.url);
const kit = new URL('../../Orbit-Core/kit/', import.meta.url);
let chromium = null;
try {
  ({ chromium } = createRequire(import.meta.url)('playwright'));
} catch {}
const team = (name, pct) => `<button class="fo-team" type="button"><span class="logo sm"></span><span class="fo-name q-fit-wrap">${nameWords(name).join('\u200b')}</span><b class="fo-pct num">${pct}<small>%</small></b></button>`;
const html = w => `<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="/kit/orbit.css"><link rel="stylesheet" href="/app/public/styles.css"></head><body><div style="width:${w - 32}px;padding:16px"><div class="q-card pad fx-card fo-card fo-title"><div class="fo-strip q-fit-same" data-fit-min="0.9">${[['巴塞隆納', 23], ['皇家馬德里', 20], ['巴黎聖日耳曼', 14], ['兵工廠', 13], ['拜仁慕尼黑', 9], ['曼城', 6]].map(x => team(...x)).join('')}</div></div></div>
<script type="module">import { fitNames } from '/kit/orbit.mjs'; fitNames(); window.fitted = true;</script></body></html>`;

test('a long team name on 奪冠機率 is shown whole', { skip: !chromium && 'no playwright' }, async () => {
  const browser = await chromium.launch();
  try {
    for (const w of [320, 390]) {
      const p = await browser.newPage({ viewport: { width: w, height: 700 } });
      await p.route('http://t.test/**', route => {
        const path = new URL(route.request().url()).pathname;
        if (path === '/') return route.fulfill({ contentType: 'text/html; charset=utf-8', body: html(w) });
        const file = path.startsWith('/kit/') ? new URL(path.slice(5), kit) : new URL(path.slice(5), root);
        try {
          return route.fulfill({ contentType: path.endsWith('.css') ? 'text/css' : 'text/javascript', body: readFileSync(file) });
        } catch {
          return route.fulfill({ status: 404, body: '' });
        }
      });
      await p.goto('http://t.test/');
      await p.waitForFunction(() => window.fitted, null, { timeout: 15_000 });
      const names = await p.evaluate(() => [...document.querySelectorAll('.fo-name')].map(n => ({ t: n.textContent.replace(/\u200b/g, ''), cut: n.scrollWidth > n.clientWidth + 1 || n.scrollHeight > n.clientHeight + 1, lines: Math.round(n.getBoundingClientRect().height / parseFloat(getComputedStyle(n).lineHeight)), size: getComputedStyle(n).fontSize })));
      for (const n of names) assert.equal(n.cut, false, `${n.t} shown whole at ${w}`);
      // (Where a name wraps, its second line starts at its word.)
      const lines = await p.evaluate(() => [...document.querySelectorAll('.fo-name')].map(n => {
        const r = document.createRange();
        const tops = [];
        for (const t of [...n.childNodes].filter(c => c.nodeType === 3)) for (let i = 0; i < t.length; i++) r.setStart(t, i), r.setEnd(t, i + 1), t.data[i] !== '\u200b' && tops.push([t.data[i], Math.round(r.getBoundingClientRect().top)]);
        const out = [];
        for (const [c, top] of tops) out.length && out.at(-1).top === top ? (out.at(-1).text += c) : out.push({ top, text: c });
        return out.map(l => l.text);
      }));
      for (const l of lines.filter(l => l.length > 1)) assert.deepEqual(l, nameWords(l.join('')), `${l.join('')} wraps at its word at ${w}`);
      if (w === 320) assert.ok(lines.some(l => l.join('') === '巴黎聖日耳曼' && l.length === 2), 'the long one wraps at 320');
      assert.equal(new Set(names.map(n => n.size)).size, 1, `one size at ${w}`);
      await p.close();
    }
  } finally {
    await browser.close();
  }
});
