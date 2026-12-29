// The plays that decided a game, each with why. Jay 12-29, three games in a row: "bad key play
// selection": 76ers–Clippers' three that only made it six, Pacers–Lakers' five misses at 108–109
// without the basket that won it, Jazz–Kings' free throws with half a second left.
import test from 'node:test';
import assert from 'node:assert/strict';
import { decidingPlays, whyText, DECIDING_MAX } from '../public/lib/plays.mjs';
import { playMoments } from '../public/lib/moments.mjs';

// [clock, side, away, home, text], a basket where the score moved.
const game = rows => rows.map(([clock, team, away, home, text], i) => {
  const was = rows[i - 1];
  return { id: String(i), periodNum: 4, clock, team, home, away, type: '', text, scoring: !was || was[2] !== away || was[3] !== home };
});
const told = (rows, over = true) => decidingPlays(game(rows), over).map(p => `${p.clock} ${p.away}-${p.home} ${whyText(p.why)}`);

test('a lead held to the end: the go-ahead that stood, how near they came, what ended it (76ers–Clippers)', () => {
  assert.deepEqual(
    told([
      ['5:10', 'h', 102, 104, 'Kobe Sanders makes layup'],
      ['4:42', 'a', 105, 104, 'Tyrese Maxey makes 28-foot three point step back jumpshot'],
      ['3:13', 'a', 112, 106, 'Dominick Barlow makes alley oop layup'],
      ['2:31', 'h', 112, 109, 'Kobe Sanders makes 24-foot running jump shot'],
      ['1:50', 'a', 115, 109, 'VJ Edgecombe makes 26-foot three point jumper'],
      ['1:09', 'h', 115, 109, 'Max Strus misses 25-foot three point jumper'],
      ['44.7', 'h', 117, 113, 'Max Strus makes two point shot'],
      ['12.2', 'h', 117, 114, 'Keaton Wagler makes free throw 2 of 2'],
      ['9.5', 'a', 119, 114, 'Joel Embiid makes free throw 2 of 2'],
      ['6.9', 'h', 119, 114, 'Keaton Wagler misses 26-foot three point jumper'],
      ['2.0', 'h', 119, 117, 'Brook Lopez makes 25-foot three point jumper']
    ]),
    ['4:42 105-104 反超，此後未再落後', '12.2 117-114 追到剩 3 分', '9.5 119-114 鎖定勝局']
  );
});

test('no score in the last minute and a half: the winning basket and the last chance, not every miss (Pacers–Lakers)', () => {
  assert.deepEqual(
    told([
      ['3:59', 'a', 103, 102, 'Aaron Nesmith makes 26-foot three point step back jumpshot'],
      ['3:14', 'h', 103, 105, 'Luka Doncic makes 7-foot running pullup jump shot'],
      ['1:38', 'a', 108, 109, 'Kelly Oubre Jr. makes free throw 2 of 2'],
      ['1:04', 'a', 108, 109, 'Andrew Nembhard misses 32-foot three point jumper'],
      ['44.4', 'h', 108, 109, 'Luka Doncic misses 27-foot three point jumper'],
      ['31.2', 'a', 108, 109, 'Pascal Siakam misses 11-foot fade away jump shot'],
      ['6.0', 'h', 108, 109, 'Austin Reaves misses 27-foot three point jumper'],
      ['5.7', 'h', 108, 109, 'shot clock turnover']
    ]),
    ['3:14 103-105 反超，此後未再落後', '1:38 108-109 追到剩 1 分', '31.2 108-109 超前機會落空']
  );
});

test('leads traded late: the last swap, the one that stood, the answer, the points that ended it (Jazz–Kings)', () => {
  const rows = [
    ['2:10', 'h', 111, 113, 'Darius Acuff Jr. makes driving layup'],
    ['1:52', 'a', 114, 113, 'Ace Bailey makes 26-foot three point jumper'],
    ['1:41', 'h', 114, 115, 'Darius Acuff Jr. makes driving layup'],
    ['1:19', 'a', 116, 115, 'Ace Bailey makes two point shot'],
    ['48.5', 'a', 118, 115, 'Keyonte George makes 6-foot two point shot'],
    ['33.7', 'h', 118, 115, 'Precious Achiuwa misses 25-foot three point jumper'],
    ['28.6', 'h', 118, 117, 'Zach LaVine makes layup'],
    ['4.6', 'a', 118, 117, 'Keyonte George misses 27-foot three point step back jumpshot'],
    ['2.5', 'a', 120, 117, 'Cam Thomas makes free throw 2 of 2'],
    ['0.9', 'h', 120, 117, 'Malik Monk out of bounds bad pass turnover'],
    ['0.5', 'a', 122, 117, 'Cam Thomas makes free throw 2 of 2']
  ];
  assert.deepEqual(told(rows), ['1:52 114-113 反超', '1:41 114-115 反超', '1:19 116-115 反超，此後未再落後', '28.6 118-117 追到剩 1 分', '2.5 120-117 鎖定勝局']);
  assert.equal(told(rows).length, DECIDING_MAX);
  // On now: nothing said to have stood or ended it.
  assert.ok(!told(rows.slice(0, 6), false).some(t => /此後|鎖定|致勝/.test(t)));
  // A game the leader saw out has none.
  assert.deepEqual(told(rows.map(([c, t, a, h, x]) => [c, t, a + 12, h, x])), []);
});

test("the NFL: the lead changes, the ball lost and the last kick, never basketball's runs (Chargers–Dolphins)", () => {
  const pts = [];
  const add = (v, n, clock, team, away, home, type, text, scoring = false) => pts.push({ home: v, n, play: { id: String(pts.length), clock, team, away, home, type, text, scoring } });
  add(0.5, 1, '15:00', 'a', 0, 0, 'Kickoff', 'D.Carlson kicks 65 yards from MIA 35 to LAC 0.');
  add(0.46, 1, '7:38', 'a', 3, 0, 'Field Goal Good', 'C.Dicker 26 yard field goal is GOOD, Center-J.Harris.', true);
  add(0.4, 3, '0:20', 'a', 6, 0, 'Field Goal Good', 'C.Dicker 27 yard field goal is GOOD, Center-J.Harris.', true);
  add(0.4, 4, '10:09', 'a', 6, 0, 'Rush', 'O.Hampton left guard to MIA 7 for 3 yards (D.Trader).');
  add(0.52, 4, '7:58', 'h', 6, 0, 'Pass Reception', '(Shotgun) M.Willis pass deep right to C.Douglas to LAC 19 for 71 yards (E.Molden).');
  add(0.7, 4, '6:21', 'h', 6, 7, 'Rushing Touchdown', 'K.Allen up the middle for 8 yards, TOUCHDOWN. D.Carlson extra point is GOOD, Center-T.Addington.', true);
  add(0.27, 4, '1:56', 'h', 6, 7, 'Pass Interception Return', '(Shotgun) M.Willis pass short middle intended for C.Douglas INTERCEPTED by J.Eboigbe (D.James) at MIA 24.');
  add(0.03, 4, '1:35', 'a', 9, 7, 'Field Goal Good', 'C.Dicker 30 yard field goal is GOOD, Center-J.Harris.', true);
  add(0.19, 4, '0:23', 'h', 9, 7, 'Pass Incompletion', '(Shotgun) M.Willis pass incomplete deep right to G.Dulcich.');
  add(0, 4, '0:20', 'h', 9, 7, 'Field Goal Missed', 'D.Carlson 58 yard field goal is No Good, Hit Right Upright, Center-T.Addington.');
  add(0, 4, '0:00', '', 9, 7, 'End of Game', 'END GAME');
  const list = playMoments(pts, 'football', { home: { id: 'h', name: '海豚' }, away: { id: 'a', name: '閃電' }, en: false });
  assert.deepEqual(list.map(m => `${m.side} ${m.text}`), ['home C.Douglas 71 碼接球', 'home K.Allen 8 碼跑陣達陣 · 反超', 'away J.Eboigbe 抄截', 'away C.Dicker 30 碼射門得分 · 致勝分', 'away D.Carlson 58 碼射門失敗 · 超前機會落空']);
});
