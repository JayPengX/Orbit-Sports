import test from 'node:test';
import assert from 'node:assert/strict';
import { tpblFeed, tpblSummary } from '../public/lib/tpblbox.mjs';
import { foldPlays } from '../public/lib/plays.mjs';
import { feedText } from '../public/lib/moments.mjs';

// Jay 12-06: TPBL "need better coverage of live data (like NBA, MLB)": its plays (Core's box
// carries them, its site's /broadcasts slim) said as an NBA game's 過程, and its leaders.
const P = (q, left, side, pid, name, type, out = '', shot = '', home = 0, away = 0) => ({ q, left, side, pid, name, type, out, shot, home, away });
const plays = [
  // The starting five at the quarter's first moment: not changes.
  P(1, 720, 'home', '1', '德魯', 'Rotation', 'Entering'),
  P(1, 720, 'away', '2', '法拉帝', 'Rotation', 'Entering'),
  // A basket, its assist logged after it.
  P(1, 679.4, 'away', '2', '法拉帝', 'TwoPointer', 'Made', 'HookShot', 0, 0),
  P(1, 674.4, 'away', '3', '魏嘉豪', 'Assist', '', '', 0, 2),
  // An assist logged before its basket.
  P(1, 497.9, 'home', '4', '蔡宸綱', 'Assist', '', '', 0, 2),
  P(1, 496.5, 'home', '1', '德魯', 'ThreePointer', 'Made', 'JumpShot', 0, 2),
  // A turnover, its steal after it.
  P(1, 653, 'home', '1', '德魯', 'Turnover', 'BadPass', '', 3, 2),
  P(1, 651.6, 'away', '2', '法拉帝', 'Steal', '', '', 3, 2),
  // A block before the shot it stopped.
  P(1, 427.3, 'home', '4', '蔡宸綱', 'Block', '', '', 3, 2),
  P(1, 426.8, 'away', '3', '魏嘉豪', 'TwoPointer', 'Missed', 'ReverseLayup', 3, 2),
  // A foul, then two free throws.
  P(1, 379.4, 'away', '3', '魏嘉豪', 'RosterFoul', 'DefensivePersonal', '', 3, 2),
  P(1, 379.4, 'home', '1', '德魯', 'FreeThrow', 'Made', '', 3, 2),
  P(1, 379.4, 'home', '1', '德魯', 'FreeThrow', 'Missed', '', 4, 2),
  // A change: who came on for whom.
  P(1, 379, 'away', '5', '強斯', 'Rotation', 'Leaving', '', 4, 2),
  P(1, 379, 'away', '6', '猛士', 'Rotation', 'Entering', '', 4, 2),
  P(2, 720, 'home', '1', '德魯', 'Rotation', 'Entering', '', 4, 2),
  P(2, 50.2, 'home', '', '', 'Timeout', 'Regular', '', 4, 2)
];
const e = { league: 'tpbl', home: { id: 'Hsinchu Toplus Lioneers', name: '攻城獅' }, away: { id: 'New Taipei CTBC DEA', name: '特攻' }, status: { state: 'post' } };
const box = { home: { lines: [4, 0], players: [{ id: '1', name: '德魯', photo: 'https://x/1.png', pts: 4, reb: 7, ast: 0 }, { id: '4', name: '蔡宸綱', photo: 'https://x/4.png', pts: 0, reb: 1, ast: 1 }] }, away: { lines: [2, 0], players: [{ id: '2', name: '法拉帝', pts: 2, reb: 3, ast: 0 }, { id: '3', name: '魏嘉豪', pts: 0, reb: 0, ast: 1 }] }, plays };

test("a TPBL game's plays read as an NBA game's 過程", () => {
  const feed = tpblFeed(box, e);
  const said = foldPlays(feed).map(p => feedText('basketball', p, false, p.team === e.home.id ? '攻城獅' : p.team === e.away.id ? '特攻' : ''));
  assert.deepEqual(said, [
    '法拉帝 勾射命中（魏嘉豪 助攻）',
    '德魯 三分命中（蔡宸綱 助攻）',
    '德魯 失誤（法拉帝 抄截）',
    '魏嘉豪 上籃被火鍋（蔡宸綱）',
    '德魯 兩罰一中（魏嘉豪 犯規）',
    '猛士 替換 強斯',
    '本節結束',
    '攻城獅 暫停',
    '比賽結束'
  ]);
  // Each with its side, its player's face (the box score's), the score after it, the clock as ESPN's.
  const three = feed.find(p => /3-pt/.test(p.text));
  assert.equal(three.team, e.home.id);
  assert.deepEqual(three.pic, { id: '1', name: '德魯', headshot: 'https://x/1.png' });
  assert.deepEqual([three.home, three.away, three.value, three.scoring], [3, 2, 3, true]);
  assert.equal(three.helpers[0].pic.id, '4');
  assert.equal(feed.find(p => /timeout/.test(p.text)).clock, '50.2');
  assert.equal(feed[0].clock, '11:19');
  assert.deepEqual(tpblFeed({ ...box, plays: [] }, e), []);
});

test("a TPBL game's sheet: its plays, its scores and its leaders", () => {
  const sm = tpblSummary(box, e);
  assert.ok(sm.feed.length > 5);
  assert.deepEqual(sm.plays.map(p => p.value), [2, 3, 1]);
  assert.deepEqual(sm.leaders.filter(l => l.team === e.home.id).map(l => [l.stat, l.name, l.value]), [['Points', '德魯', '4'], ['Rebounds', '德魯', '7'], ['Assists', '蔡宸綱', '1']]);
  assert.equal(sm.leaders.find(l => l.stat === 'Points' && l.team === e.home.id).headshot, 'https://x/1.png');
});
