import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Jay 2026-12-07: "Make 賽程 an easy switch between upcoming and finish game,
// and the UI should have some design has it become a tab with two micro tab".
const src = readFileSync(new URL('../public/sheets.js', import.meta.url), 'utf8');
const at = src.indexOf("if (view === 'games') {", src.indexOf('export async function openTeam('));
const games = src.slice(at, src.indexOf("if (view === 'roster')", at));

test('a team’s 賽程: 接下來 and 已結束 a switch, one list at a time', () => {
  assert.match(src, /let gamesPart = 'next';/);
  assert.match(games, /if \(upcoming\.length && results\.length\) \{/);
  assert.match(games, /segmented\(\[\['next', W\('接下來', 'Coming up'\)\], \['done', W\('已結束', 'Results'\)\]\], part, v => \(\(gamesPart = v\), kept\.delete\('games'\), paint\(\)\), 'match-part'\)/);
  assert.match(games, /part === 'next' \? ahead\(\) : done\(\)/);
  // (Never both lists one under the other again.)
  assert.doesNotMatch(games, /upcoming\.length \? block\([^\n]*\n[^\n]*results\.length \? block\(/);
});

test('the iPad’s two columns hold for the one list under the switch', () => {
  const css = readFileSync(new URL('../public/styles.css', import.meta.url), 'utf8');
  assert.doesNotMatch(css, /\.team-next:only-child/);
  assert.match(css, /\.team-tab\.tt-games:not\(:has\(> \.team-next \+ \.team-next\)\) > \.team-next :is\(/);
});
