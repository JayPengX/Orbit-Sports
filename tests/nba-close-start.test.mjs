// Jay 12-03: an NBA game's closing stretch, "smarter start": Thunder–Lakers was listed from
// Dončić's basket at 1:48 and four empty trips, before what decided it (SGA tying it with 40
// seconds left, Kessler's layup back, the stops, Grimes' dunk). A game over starts its last
// period's stretch where it was last level or the loser ahead; live, as before.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../public/sheets.js', import.meta.url), 'utf8');
const body = src.slice(src.indexOf('const MISS = '), src.indexOf('// A count as dots'));
const clutchPlays = new Function(`${body}; return clutchPlays;`)();
const secs = c => {
  const [m, x] = String(c || '').split(':');
  return x == null ? Number(m) || 0 : Number(m) * 60 + (Number(x) || 0);
};
const L = 'lal';
const O = 'okc';
// [clock, team, home (LAL), away (OKC), scoring, text]
const P = (clock, team, home, away, scoring, text) => ({ periodNum: 4, clock, team, home, away, scoring, text, type: '' });
const feed = [
  P('2:56', L, 111, 107, true, 'Austin Reaves makes 12-foot pullup jump shot'),
  P('2:11', O, 111, 111, true, 'Ajay Mitchell makes running layup'),
  P('1:48', L, 113, 111, true, 'Luka Doncic makes two point shot'),
  P('1:36', O, 113, 111, false, 'Alex Caruso offensive foul turnover'),
  P('1:24', L, 113, 111, false, 'Walker Kessler traveling turnover'),
  P('1:07', O, 113, 111, false, 'Alex Caruso misses 24-foot three point jumper'),
  P('50.7', L, 113, 111, false, 'Matisse Thybulle misses 23-foot three point jumper'),
  P('40.1', O, 113, 113, true, 'Shai Gilgeous-Alexander makes 13-foot pullup jump shot'),
  P('29.4', L, 115, 113, true, 'Walker Kessler makes 3-foot layup'),
  P('24.9', O, 115, 113, false, 'Shai Gilgeous-Alexander misses 21-foot step back jumpshot'),
  P('12.5', L, 115, 113, false, 'Matisse Thybulle lost ball turnover'),
  P('10.0', O, 115, 113, false, 'Alex Caruso out of bounds lost ball turnover'),
  P('5.0', L, 117, 113, true, 'Quentin Grimes makes 1-foot dunk'),
  P('1.5', O, 117, 113, false, 'Isaiah Hartenstein back court turnover')
];

test("a game over: its closing stretch from where it was last level", () => {
  const over = clutchPlays(feed, secs, true);
  assert.equal(over[0].clock, '40.1');
  assert.deepEqual(over.map(p => p.clock), ['40.1', '29.4', '24.9', '12.5', '10.0', '5.0', '1.5']);
  // Live, the same from the first basket in the last two minutes.
  assert.equal(clutchPlays(feed, secs, false)[0].clock, '1:48');
  // A winner ahead all through the last two minutes: from its first basket there.
  const led = feed.map(p => ({ ...p, home: p.home + 2 }));
  assert.equal(clutchPlays(led, secs, true)[0].clock, '1:48');
  // The loser ahead late: from the loser's last lead.
  const back = [...feed.slice(0, 8), P('35.0', O, 113, 115, true, 'Chet Holmgren makes layup'), P('20.0', L, 116, 115, true, 'Luka Doncic makes 26-foot three point jumper')];
  assert.equal(clutchPlays(back, secs, true)[0].clock, '35.0');
  assert.ok(src.includes("clutchPlays(foldPlays(sm.feed || []), secs, (sm.status || e.status)?.state === 'post')"));
});
