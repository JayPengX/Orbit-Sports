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

// Jay's 12-28 game, Jazz–Kings on a dark card: two purples nobody could tell apart.
test('two sides of one hue: the second takes its other colour, unless one is clearly the lighter', async () => {
  const { sideColors, contrast } = await import('../public/lib/wpline.mjs');
  const rgb = c => [1, 3, 5].map(i => parseInt(c.replace(/^(?!#)/, '#').slice(i, i + 2), 16));
  const { home, away } = sideColors({ color: '5a2d81', alt: '6a7a82' }, { color: '6a00c2', alt: '79a3dc', shirt: '7a10e0' }, '#1c1c1e');
  assert.equal(away, '79a3dc');
  assert.ok(home && contrast(rgb(home), rgb('#1c1c1e')) >= 3);
});
