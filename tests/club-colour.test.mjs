// A card on a club's colour (look.js onClub, 12-29): white words on the colour deepened in its own
// hue, a yellow too light for them left as it is with dark ones; gold mixed with black was brown.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = f => readFileSync(new URL(`../public/${f}`, import.meta.url), 'utf8');

test("no club's card or row mixes its colour with black", () => {
  const css = read('styles.css');
  for (const m of css.matchAll(/[^\n]*(?:\.tft|\.hc-side)[^{]*\{([^}]*)\}/g)) assert.doesNotMatch(m[1], /var\(--tc[^;]*#000/, m[0].slice(0, 80));
  assert.match(read('look.js'), /contrast\(color, '#ffffff'\) < 2\.25/);
});
