// Jay 12-08: 奪冠機率 as five columns broke 巴黎聖日耳曼 and 拜仁慕尼黑 over two lines and set the
// chances out of line; a row each now, the name whole on one line, the chance at the row's end.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('奪冠機率: a row a team, its name on one line, every chance at the same end', () => {
  const css = readFileSync(new URL('../public/styles.css', import.meta.url), 'utf8');
  const rule = sel => (css.match(new RegExp(`(?:^|\\n)${sel.replace('.', '\\.')} \\{([^}]*)\\}`)) || [])[1] || '';
  assert.doesNotMatch(rule('.fo-strip'), /repeat\(/, 'not columns');
  assert.match(rule('.fo-team'), /grid-template-columns: auto minmax\(0, 1fr\) auto/, 'logo, name, chance');
  assert.match(rule('.fo-name'), /white-space: nowrap/);
  assert.ok(!readFileSync(new URL('../public/sheets.js', import.meta.url), 'utf8').includes("'fo-strip', style: `--n:"));
});
