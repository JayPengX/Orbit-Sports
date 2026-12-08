import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Jay 2026-12-08, a game's page: "Swiping and switching between is not smooth and flicker and
// lag a bit". Each pick went through the live redraw's wait for a still page (holdPlace's
// stillThen): the tap's own touchend counted as moving, so 0.4-0.7 s passed, and a swipe slid
// the old tab in before the new one popped over it. A pick draws at once; only a live redraw waits.
const src = readFileSync(new URL('../public/sheets.js', import.meta.url), 'utf8');
const match = src.slice(src.indexOf('export async function openMatch('), src.indexOf('\nexport', src.indexOf('export async function openMatch(') + 10));

test("a game's page draws a picked tab at once, a live redraw still waits for a still page", () => {
  assert.match(match, /const paint = \(now = false\) => \{/);
  assert.match(match, /if \(s\.place && !now\) s\.place\.stillThen\(draw\);\s*else draw\(\);/);
  // The tab row, the swipe to the tab beside, and the 球隊/球員 and 排名 switches.
  assert.match(match, /segmented\(tabs, view, v => \(\(view = v\), paint\(true\)\)/);
  assert.match(match, /swipeTabs\(s\.body, [^\n]*go: k => \(\(view = k\), paint\(true\)\)/);
  assert.match(match, /statsPart, v => \(\(statsPart = v\), paint\(true\)\)/);
  assert.match(match, /standPart, v => \(\(standPart = v\), paint\(true\)\)/);
  // (A live refresh is not a pick: the 6 s hold's end redraws the waiting way.)
  assert.match(match, /holdTabs = false\), paint\(\)\)/);
});
