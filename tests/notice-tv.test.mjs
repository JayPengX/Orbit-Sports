// Jay 12-03: 馬刺 v 暴龍's final came, ELTA not carrying it, no team of his in it (the NBA followed
// as a league): a followed league's game is said only when it's on TV here, start and final alike.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test("a followed league's game off TV here: no notice", () => {
  const src = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(src, /if \(!ownGame\(e\) && !onTv\(e\)\) continue;\n\s+const end = resultItem\(e, now\);/);
  assert.match(src, /const followed = isFollowedEvent\(e\) && \(ownGame\(e\) \|\| onTv\(e\)\);/);
});
