// Jay 12-06: on the live board 「+5 秒」 and 「調查中」 covered the driver's name, and read as one
// thing or two. The stewards' tags go on a line under the name; a penalty said as one; a probe
// beside a penalty is another incident.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test("the stewards' tags under the name, in plain words", () => {
  const src = readFileSync(new URL('../public/sheets.js', import.meta.url), 'utf8');
  assert.ok(src.includes("stewards: stewardPills(b.stewards?.[c.no])"));
  assert.ok(!src.includes("dropPill(c.no), ...stewardPills"));
  assert.ok(src.includes("el('span', { class: 'f1-sub tw-stewards' }, stewards)"));
  assert.ok(src.includes('`罰 ${parseInt(k)} 秒`') && src.includes("'另案調查中'"));
  const css = readFileSync(new URL('../public/styles.css', import.meta.url), 'utf8');
  assert.match(css, /\.f1-field li\.tower \.f1-who \{ display: grid;/);
});
