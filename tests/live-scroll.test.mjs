// Jay 11-29: a live game's sheet went back to the top at every refresh.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test("a game sheet's redraw keeps where it was scrolled (the same view)", () => {
  const src = readFileSync(new URL('../public/sheets.js', import.meta.url), 'utf8');
  const open = src.slice(src.indexOf('export async function openMatch('), src.indexOf('const paintNow = () => {'));
  // (The dialog is what scrolls: the body's scrollTop is always 0, Jay 12-01.)
  assert.match(open, /const y = s\.dialog\.scrollTop;[\s\S]*paintNow\(\);[\s\S]*s\.dialog\.scrollTop = y/);
  assert.doesNotMatch(src, /s\.body\.scrollTop/);
});
