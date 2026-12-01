// Jay 12-01: the NFL's pages read in English (Passing Yards, 13/18、194 YDS, "0:11 - 2nd") and its
// plays as a machine's (「（霰彈槍）B.Young 不完整的短右傳球給 C.Hubbard [R.Bain]」).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { statName, leaderValue } from '../public/lib/statnames.mjs';
import { liveLabel } from '../public/lib/live.mjs';
import { footballPlayZh, feedText } from '../public/lib/moments.mjs';

test("the NFL's numbers in Chinese: leaders, box score, team stats", () => {
  for (const l of ['Passing Yards', 'Rushing Yards', 'Receiving Yards', 'Sacks', 'Pass Yards', 'Touchdowns', 'C/ATT', 'YDS', 'TD', 'CAR', 'REC', '1st Downs', '3rd down efficiency', 'Total Yards', 'Red Zone (Made-Att)', 'Possession'])
    assert.match(statName(l, 'zh', { sport: 'football' }), /[一-鿿]/, l);
  assert.equal(leaderValue('31/46, 323 YDS, 1 TD, 2 INT'), '31/46、323 碼、1 達陣、2 被抄截');
  assert.equal(liveLabel({ status: { period: 2, clock: '0:11', short: '0:11 - 2nd' } }, 'football'), '第2節 0:11');
});

test('an NFL play in its own words', () => {
  assert.equal(footballPlayZh('(Shotgun) B.Young pass incomplete short right to C.Hubbard [R.Bain].'), 'B.Young 右側短傳給 C.Hubbard，沒有接到（R.Bain 施壓）。');
  assert.equal(footballPlayZh('(Shotgun) B.Young sacked at TB 14 for -4 yards (C.Kancey).'), 'B.Young 被 C.Kancey 擒殺，損失 4 碼。');
  assert.equal(footballPlayZh('C.McLaughlin 50 yard field goal is No Good, Wide Left, Center-E.Deckers, Holder-R.Dixon.'), 'C.McLaughlin 50 碼射門失敗（偏左）。');
  assert.equal(footballPlayZh('(Shotgun) PENALTY on CAR-M.Freeling, False Start, 5 yards, enforced at TB 32 - No Play.'), 'CAR M.Freeling 搶先起跑犯規，罰 5 碼，該次進攻不算。');
  // (One it doesn't know: null, the translation then.)
  assert.equal(footballPlayZh('Something new happened.'), null);
  assert.equal(feedText('football', { text: 'C.Hubbard left guard to TB 32 for 4 yards (A.Anzalone).' }, false), 'C.Hubbard 從左中路跑陣，推進 4 碼（A.Anzalone 擒抱）。');
});

test("the NFL's team stats and box score heads, whole and in Chinese", async () => {
  const { teamStatRows, boxHead } = await import('../public/lib/statnames.mjs');
  const keys = ['totalYards', 'firstDowns', 'thirdDownEff', 'netPassingYards', 'rushingYards', 'turnovers', 'possessionTime', 'totalPenaltiesYards'];
  const rows = teamStatRows(keys.map(k => ({ key: k, label: k, away: '1', home: '2' })), 'football');
  assert.equal(rows.length, keys.length);
  assert.ok(rows.every(r => /[一-鿿]/.test(r.label)));
  for (const h of ['C/ATT', 'YDS', 'TD', 'CAR', 'REC', 'TOT']) assert.match(boxHead(h, 'zh', { sport: 'football' }), /[一-鿿]/, h);
});

test("an NFL scoring summary's line in Chinese too (12-01: they read 「Ryan Fitzgerald 21 Yd Field Goal」)", () => {
  assert.match(feedText('football', { text: 'Ryan Fitzgerald 21 Yd Field Goal', who: 'Ryan Fitzgerald' }, false), /射門得分/);
  assert.match(feedText('football', { text: 'Mitchell Evans 9 Yd pass from Bryce Young (Ryan Fitzgerald Kick)', who: 'Mitchell Evans' }, false), /接球達陣/);
});

test("an NFL game's every play, read from its drives (its 過程 had only the scores, 12-01)", async () => {
  const { parseSummary } = await import('../public/lib/espn.mjs');
  const play = (id, text) => ({ id, text, period: { number: 1 }, clock: { displayValue: '15:00' }, homeScore: 0, awayScore: 0 });
  const d = parseSummary({ drives: { previous: [{ id: 'd1', team: { id: '29' }, plays: [play('1', 'C.Hubbard left guard to TB 32 for 4 yards (A.Anzalone).'), play('2', '(Shotgun) B.Young pass incomplete short right.')] }] } }, 'nfl');
  assert.equal(d.feed.length, 2);
  assert.equal(d.feed[0].team, '29');
  const { readFileSync } = await import('node:fs');
  assert.match(readFileSync(new URL('../public/sheets.js', import.meta.url), 'utf8'), /sport === 'football' && d\.feed\.length > d\.plays\.length \? d\.feed/);
});

test("a kickoff is the kicking side's play, not the drive's; the NFL's 陣容 by unit (12-01)", async () => {
  const { parseSummary } = await import('../public/lib/espn.mjs');
  const header = { competitions: [{ competitors: [{ id: '29', homeAway: 'away', team: { id: '29' } }, { id: '27', homeAway: 'home', team: { id: '27' } }] }] };
  const d = parseSummary({ header, drives: { previous: [{ id: 'd1', team: { id: '29' }, plays: [{ id: '1', text: 'C.McLaughlin kicks 61 yards from TB 35 to CAR 4.', type: { text: 'Kickoff' }, period: { number: 1 }, clock: { displayValue: '15:00' } }, { id: '2', text: 'C.Hubbard left guard to CAR 31 for 3 yards (Y.Diaby).', type: { text: 'Rush' }, period: { number: 1 }, clock: { displayValue: '14:55' } }] }] } }, 'nfl');
  assert.deepEqual(d.feed.map(p => p.team), ['27', '29']);
  const { readFileSync } = await import('node:fs');
  const src = readFileSync(new URL('../public/sheets.js', import.meta.url), 'utf8');
  assert.match(src, /UNIT = \{ offense: W\('進攻', 'Offense'\), defense: W\('防守', 'Defense'\), specialteam: W\('特勤', 'Special teams'\) \}/);
  assert.match(src, /\(before \|\| LEAGUES\[e\.league\]\?\.sport === 'football'\) && squads/);
});
