// A logo is drawn inside a <picture> (the kit's logoPicture), so a size set on `.tile > .logo` alone
// reaches none of them: 熱門球隊's sat at 28 px in a tile made for 38 (Jay 2026-12-31).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../public/styles.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(m => [m[1].trim(), m[2]]);

test('a size is never set on a logo as a tile’s own child alone', () => {
  const missed = rules.filter(([sel, body]) => /(^|[^-])width:/.test(body) && /> ?(:is\()?\.logo(?![-\w])/.test(sel) && !/\.logo-wrap > \.logo|> \.logo:first-child|> \.logo:last-child/.test(sel));
  assert.deepEqual(missed.map(([sel]) => sel), []);
});

test('the logos’ scale: none small again', () => {
  const size = sel => Number(rules.find(([s]) => s === sel)?.[1].match(/width: (\d+)px/)?.[1]);
  assert.ok(size('.logo.xs') >= 24 && size('.logo.sm') >= 30 && size('.logo') >= 34 && size('.logo.lg') >= 64 && size('.logo.xl') >= 84);
  assert.ok(size('.side .logo:not(.round):not(.logo-fallback):not(.logo-flag)') >= 32);
});
