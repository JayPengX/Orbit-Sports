// Jay 12-06: F1's 過程 on now had its oldest on top; every sport's has its newest; over, in order.
// And 「已 86 分」 said as 「已進行 1 小時 26 分」.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test("F1's 過程 newest first while on; a session's time said in hours and minutes", () => {
  const src = readFileSync(new URL('../public/sheets.js', import.meta.url), 'utf8');
  assert.match(src, /\(over \? list : \[\.\.\.list\]\.reverse\(\)\)\.map\(row\)/);
  const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(app, /已進行 \$\{mins >= 60/);
  assert.doesNotMatch(app, /開始 · 已 \$\{mins\} 分/);
});
