// Jay 12-13: 本季數據領先 jumped in. Held while read with two rows a side for football, the real card
// came with FotMob's eight and pushed the page a screen down. Held as its league's last card was,
// else the card's most.
import test from 'node:test';
import assert from 'node:assert/strict';
import { leadRows, LEAD_ROWS } from '../public/lib/leaders.mjs';

test('a held 本季數據領先 is as tall as the card that comes', () => {
  assert.equal(leadRows('epl'), LEAD_ROWS, 'football: the card\'s most, as the real one has');
  assert.equal(LEAD_ROWS, 8);
  assert.equal(leadRows('nba'), 8);
  leadRows('laliga', 3);
  assert.equal(leadRows('laliga'), 3, 'a league whose card had three: held at three');
  leadRows('mls', 12);
  assert.equal(leadRows('mls'), 8, 'never past the card\'s most');
  assert.equal(leadRows('epl'), 8, 'another league untouched');
});
