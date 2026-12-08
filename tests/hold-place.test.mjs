// Jay 12-03: a live game's sheet (and F1's) kept moving under the reader every few seconds: a sheet
// holds what's at the top of the screen where it was while what's in it changes, a redraw waiting
// till the page is still.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('every Sports sheet holds its place; the live redraws wait for a still page', () => {
  const ui = readFileSync(new URL('../public/ui.js', import.meta.url), 'utf8');
  assert.match(ui, /export function holdPlace\(scroller\)/);
  assert.match(ui, /const place = typeof MutationObserver === 'function' \? holdPlace\(s\.el\) : null;/);
  const sheets = readFileSync(new URL('../public/sheets.js', import.meta.url), 'utf8');
  // (A tab picked is drawn at once, `now`: tests/sheet-tab-instant.test.mjs; a live redraw still waits.)
  assert.match(sheets, /if \(s\.place && !now\) s\.place\.stillThen\(draw\);/);
  assert.match(sheets, /if \(s\.place\) s\.place\.stillThen\(redraw\);/);
});
