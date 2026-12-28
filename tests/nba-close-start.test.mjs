// Jay 12-03: an NBA game's closing stretch, "smarter start": Thunder–Lakers was listed from
// Dončić's basket at 1:48 and four empty trips, before what decided it. A game over starts its
// last period's stretch where it was last level or the loser ahead; live, as before.
// Jay 12-28: twelve rows of 76ers–快艇's last two minutes, most of them changing nothing (a three
// missed six down, free throws with the lead at six): only the plays that decided it, a handful.
import test from 'node:test';
import assert from 'node:assert/strict';
import { clutchPlays, CLUTCH_MAX } from '../public/lib/plays.mjs';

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

test('a game over: its closing stretch from where it was last level, only what decided it', () => {
  const over = clutchPlays(feed, secs, true);
  // SGA's tie, Kessler's go-ahead, SGA's miss, Caruso's turnover, Grimes' dunk to four; the
  // leader's turnover inside two points gives way, the turnover four down with 1.5 left never counts.
  assert.deepEqual(over.map(p => p.clock), ['40.1', '29.4', '24.9', '10.0', '5.0']);
  // Live: from the first basket in the last two minutes, the same few.
  const live = clutchPlays(feed, secs, false);
  assert.ok(live.length <= CLUTCH_MAX);
  assert.ok(live.some(p => p.clock === '40.1') && live.some(p => p.clock === '29.4'));
  // A winner ahead all through the last two minutes: from its first basket there.
  const led = feed.map(p => ({ ...p, home: p.home + 2 }));
  assert.equal(clutchPlays(led, secs, true)[0].clock, '1:48');
  // The loser ahead late: from the loser's last lead.
  const back = [...feed.slice(0, 8), P('35.0', O, 113, 115, true, 'Chet Holmgren makes layup'), P('20.0', L, 116, 115, true, 'Luka Doncic makes 26-foot three point jumper')];
  assert.equal(clutchPlays(back, secs, true)[0].clock, '35.0');
});

test('a lead of four to six held to the end: only the plays inside one possession', () => {
  const H = 'phi';
  const A = 'lac';
  const Q = (clock, team, home, away, scoring, text) => ({ periodNum: 4, clock, team, home, away, scoring, text, type: '' });
  const g = [
    Q('2:30', H, 115, 111, true, 'Joel Embiid makes 10-foot jumper'),
    Q('1:09', A, 115, 111, false, 'Max Strus misses 26-foot three point jumper'),
    Q('51.9', H, 117, 111, true, 'Joel Embiid makes free throw 2 of 2'),
    Q('49.2', A, 117, 111, false, 'Aaron Gordon misses 25-foot three point jumper'),
    Q('44.7', A, 117, 113, true, 'Max Strus makes driving layup'),
    Q('22.9', H, 117, 113, false, 'VJ Edgecombe bad pass turnover'),
    Q('12.2', A, 117, 114, true, 'Kevin Wagler makes free throw 2 of 2'),
    Q('9.5', H, 119, 114, true, 'Joel Embiid makes free throw 2 of 2'),
    Q('6.9', A, 119, 114, false, 'Kevin Wagler misses 27-foot three point jumper'),
    Q('2.0', A, 119, 117, true, 'Brook Lopez makes 25-foot three point jumper'),
    Q('0.0', A, 119, 117, false, 'Max Strus misses 30-foot three point jumper')
  ];
  const list = clutchPlays(g, secs, true);
  assert.ok(list.length <= CLUTCH_MAX);
  assert.deepEqual(list.map(p => p.clock), ['12.2', '9.5', '2.0', '0.0']);
});
