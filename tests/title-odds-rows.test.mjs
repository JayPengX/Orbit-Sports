// Jay 12-08: 奪冠機率 as five columns broke 巴黎聖日耳曼 and 拜仁慕尼黑 over two lines and set the
// chances out of line: the name whole on one line, the chance at its row's end. (Two to a row since
// Jay 12-07: a row each stood half the screen over the table; the names short MLS's own.)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('奪冠機率: two teams a row at most on a phone, each name on one line, every chance at the same end', () => {
  const css = readFileSync(new URL('../public/styles.css', import.meta.url), 'utf8');
  const rule = sel => (css.match(new RegExp(`(?:^|\\n)${sel.replace('.', '\\.')} \\{([^}]*)\\}`)) || [])[1] || '';
  assert.match(rule('.fo-strip'), /repeat\(2, /, 'two columns, never five');
  assert.match(rule('.fo-team'), /grid-template-columns: auto minmax\(0, 1fr\) auto/, 'logo, name, chance');
  assert.match(rule('.fo-name'), /white-space: nowrap/);
  assert.ok(!readFileSync(new URL('../public/sheets.js', import.meta.url), 'utf8').includes("'fo-strip', style: `--n:"));
});
