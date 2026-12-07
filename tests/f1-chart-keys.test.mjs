// Jay 12-06: the F1 charts' keys wrapped (「NOR P1 … VER P4」 three and one); the win chart's
// likeliest not first.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test("a chart's key of two to four in a grid; the win chart's likeliest first", () => {
  const src = readFileSync(new URL('../public/sheets.js', import.meta.url), 'utf8');
  assert.ok(src.includes("class: `rc-chips lc-chips n${Math.min(4, series.length)}`"));
  assert.ok(src.includes("el('div', { class: `rc-chips n${Math.min(4, chips.length)}` }, chips)"));
  assert.ok(src.includes('.forEach((k, r) => (chips[k].style.order = String(r)))'));
  const css = readFileSync(new URL('../public/styles.css', import.meta.url), 'utf8');
  assert.match(css, /\.rc-chips\.n2, \.rc-chips\.n3, \.rc-chips\.n4 \{ display: grid; grid-template-columns: repeat\(2, minmax\(0, 1fr\)\); \}/);
});
