// Jay 11-30: the NFL's scores read in English ("Jacory Croskey-Merritt Rushing Touchdown", a pass
// touchdown as "Fumble Recovery · Own"), no face to tap. Said in Chinese from ESPN's words.
import test from 'node:test';
import assert from 'node:assert/strict';
import { playText } from '../public/lib/moments.mjs';

test("an NFL score in Chinese, from its words, not ESPN's play type", () => {
  const zh = (text, type = 'x', more = {}) => playText('football', { text, type, ...more }, false, '');
  assert.equal(zh('Jacory Croskey-Merritt 5 Yd Rush (Drew Stevens Kick)', 'Rushing Touchdown'), 'Jacory Croskey-Merritt 跑陣達陣（5 碼）');
  assert.equal(zh('Tyler Allgeier 13 Yd pass from Josh Johnson  (Chad Ryland Kick)', 'Fumble Recovery (Own)'), 'Tyler Allgeier 接球達陣（13 碼・Johnson 傳球）');
  assert.equal(zh('Drew Stevens 52 Yd Field Goal'), 'Drew Stevens 射門得分（52 碼）');
  assert.equal(zh('Jordan Magee 24 Yd Fumble Return (Drew Stevens Kick)', 'Kickoff'), 'Jordan Magee 掉球回攻達陣（24 碼）');
  // The passer a face of their own (helpers): not said twice.
  assert.equal(zh('Trey McBride 6 Yd pass from Kedon Slovis (Chad Ryland Kick)', 'x', { who: 'T. McBride', helpers: [{ name: 'K. Slovis' }] }), 'T. McBride 接球達陣（6 碼）');
});
