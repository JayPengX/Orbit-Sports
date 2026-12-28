// Where a game is on: ELTA's own schedule matched game by game, NBA.com's
// Taiwan schedule for the NBA beyond it, Apple TV's MLS, the commentary, and
// the kit's Chinese team names.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseElta, broadcastsFor, eltaListed, eltaLeague, eltaPrograms, zhLike, eltaVodOf, eltaVodsOf, parseEltaIndex, eltaPages, eltaVodUrl, eltaVodApp, eltaEpisode, eltaSessionEpisode, inReplay, episodeLabel, episodeEnglish, eltaDays, eltaAudio, eltaChannel, eltaAppUrl, eltaWatchUrl, nbaEltaGames, broadcastsOf, hasAudio, twSource, eltaStart, camPlayer, roundOff, eltaGuess } from '../public/lib/broadcast.mjs';
import { teamNameZh } from '#kit/names.mjs';

const elta = day => parseElta(JSON.parse(readFileSync(new URL(`./fixtures/elta-${day}.json`, import.meta.url), 'utf8')));
const programs = elta('2026-09-30');
const nba = (id, start, away, home) => ({ id, league: 'nba', kind: 'match', start, status: { state: 'pre' }, away: { name: away }, home: { name: home } });
const sides = e => [e.home, e.away].flatMap(s => Object.values(teamNameZh('nba', s.name) || {}));
const on = (e, list, more = {}) => broadcastsFor(e, list, { sides: sides(e), ...more });

test("ELTA's schedule: live programs only, by league, the sides from the title", () => {
  assert.ok(programs.length > 100);
  assert.ok(programs.every(p => p.league && p.ch && p.start));
  const hou = programs.find(p => p.league === 'nba' && p.teams.includes('火箭'));
  assert.deepEqual(hou.teams, ['火箭', '獨行俠']);
  assert.equal(hou.ch, 101);
  assert.ok(!/LIVE|10\/9/.test(hou.title));
  assert.deepEqual(eltaDays(programs), { from: '2026-09-27', to: '2026-10-15' });
});

test("ELTA's league names as it writes them: UEL, UECL, and 蘇超 with no English name", () => {
  const oct = elta('2026-10-01');
  const leagues = new Set(oct.map(p => p.league));
  for (const k of ['uel', 'uecl', 'scotland', 'ucl', 'epl', 'mlb', 'cpbl', 'nba', 'f1']) assert.ok(leagues.has(k), k);
  // Only Orbit Sports' leagues: not the Asian Games, BWF, WTT…
  assert.ok([...leagues].every(k => broadcastsOf(k).length), [...leagues].join());
});

test('an NBA game ELTA carries shows its channel; the others on that day no ELTA', () => {
  const hou = nba('1', '2026-10-09T12:00Z', 'Houston Rockets', 'Dallas Mavericks');
  const mem = nba('2', '2026-10-10T00:00Z', 'Memphis Grizzlies', 'Chicago Bulls');
  const [ch] = on(hou, programs, { others: [hou, mem] });
  assert.equal(ch.zh, 'ELTA.tv 體育1台');
  assert.equal(ch.url, 'https://eltaott.tv/channel/play/101/1');
  assert.equal(ch.exact, true);
  assert.deepEqual(on(mem, programs, { others: [hou, mem] }), []);
  // In the list's days with no program of it: not on ELTA.
  assert.deepEqual(on(nba('3', '2026-10-02T23:30Z', 'Boston Celtics', 'New York Knicks'), programs), []);
});

test('a program without the sides: the only game near it gets it; among several it is one of them, to be named', () => {
  const lal = nba('4', '2026-10-07T02:00Z', 'Los Angeles Lakers', 'Golden State Warriors');
  const den = nba('5', '2026-10-07T01:00Z', 'Denver Nuggets', 'Utah Jazz');
  assert.equal(eltaPrograms(programs, lal, sides(lal), [lal, den]).length, 1);
  const a = nba('6', '2026-10-05T23:00Z', 'Memphis Grizzlies', 'Atlanta Hawks');
  const b = nba('7', '2026-10-05T23:00Z', 'Phoenix Suns', 'Detroit Pistons');
  const [tba] = on(a, programs, { others: [a, b] });
  assert.ok(tba?.note, 'marked as one of the games then');
});

// SYNTHETIC: the shape of NBA.com's scheduleLeagueV2_32.json (Taiwan), made
// up for this test (cdn.nba.com refuses this container): two ELTA games on
// one Taiwan day, one game on another broadcaster.
const ELTA_TV = { broadcasterId: 9001, broadcasterDisplay: 'ELTA', broadcasterAbbreviation: 'ELTA' };
const game = (gameId, gameDateTimeUTC, away, home, intl) => ({ gameId, gameDateTimeUTC, awayTeam: { teamId: away, teamTricode: 'AAA' }, homeTeam: { teamId: home, teamTricode: 'HHH' }, broadcasters: { nationalTvBroadcasters: [], intlTvBroadcasters: intl, intlOttBroadcasters: [] } });
const SYNTHETIC_NBA = {
  leagueSchedule: {
    seasonYear: '2026-27',
    gameDates: [
      {
        gameDate: '11/20/2026 00:00:00',
        games: [
          game('0022600201', '2026-11-20T00:00:00Z', 1610612738, 1610612748, [ELTA_TV]),
          game('0022600202', '2026-11-20T03:00:00Z', 1610612747, 1610612744, [ELTA_TV]),
          game('0022600203', '2026-11-20T01:00:00Z', 1610612752, 1610612741, [{ broadcasterId: 1, broadcasterDisplay: 'Other TV' }])
        ]
      }
    ]
  }
};

test("NBA.com's Taiwan schedule: ELTA's games only, the same from the deploy's list or NBA.com's file", () => {
  const games = nbaEltaGames(SYNTHETIC_NBA);
  assert.deepEqual(games.map(g => g.id), ['0022600201', '0022600202']);
  assert.deepEqual(games[0], { id: '0022600201', start: Date.parse('2026-11-20T00:00:00Z'), home: 1610612748, away: 1610612738 });
  // The Worker's answer ({ games }) reads the same.
  assert.deepEqual(nbaEltaGames({ games: games.map(g => ({ ...g, start: new Date(g.start).toISOString() })) }), games);
  assert.deepEqual(nbaEltaGames(null), []);
});

test("beyond ELTA's list: an NBA game on ELTA by NBA.com's schedule (two that day), its channel ELTA's usual one (a guess, said so)", () => {
  const games = nbaEltaGames(SYNTHETIC_NBA);
  const ids = (away, home) => ({ games, ids: { away, home } });
  const bos = nba('8', '2026-11-20T00:10Z', 'Boston Celtics', 'Miami Heat');
  const lal = nba('9', '2026-11-20T03:00Z', 'Los Angeles Lakers', 'Golden State Warriors');
  const nyk = nba('10', '2026-11-20T01:00Z', 'New York Knicks', 'Chicago Bulls');
  const [first] = on(bos, programs, { nba: ids(1610612738, 1610612748) });
  assert.equal(first.svc, 'elta');
  assert.equal(first.exact, true);
  // Its channel guessed from ELTA's list (every NBA game on 愛爾達1台), said to be a guess.
  assert.equal(first.ch, 101);
  assert.equal(first.guess, true);
  assert.ok(!first.note);
  assert.equal(twSource([first]), '依愛爾達往例預估');
  // No NBA game in ELTA's list to go by: no channel, ELTA's sports schedule in its app.
  const [bare] = on(bos, programs.filter(p => p.league !== 'nba'), { nba: ids(1610612738, 1610612748) });
  assert.equal(bare.ch, undefined);
  assert.equal(bare.app, 'eltatv://schedule/live');
  assert.equal(on(lal, programs, { nba: ids(1610612747, 1610612744) })[0]?.svc, 'elta');
  // Another broadcaster's game, the same teams the other way round, or no schedule yet: no ELTA.
  assert.deepEqual(on(nyk, programs, { nba: ids(1610612752, 1610612741) }), []);
  assert.deepEqual(on(bos, programs, { nba: ids(1610612748, 1610612738) }), []);
  assert.deepEqual(on(bos, programs, { nba: { games: null, ids: { away: 1610612738, home: 1610612748 } } }), []);
  assert.deepEqual(on(bos, programs), []);
});

test('Chinese names match however ELTA shortens them', () => {
  assert.deepEqual(teamNameZh('mlb', 'Pittsburgh Pirates'), { full: '匹茲堡海盜', short: '海盜' });
  assert.equal(teamNameZh('epl', 'Manchester City', 'soccer').short, '曼城');
  assert.equal(teamNameZh('cpbl', 'Uni Lions').short, '統一獅');
  assert.equal(teamNameZh('nba', 'Nobody FC'), null);
});

test('ESPN words in Chinese: pitches, series, injuries, groups, positions, leaders, weather', async () => {
  const m = await import('../public/lib/statnames.mjs');
  assert.equal(m.pitchZh('Strike 2 Foul'), '界外（2 好）');
  assert.equal(m.pitchZh('Pitch 3 : Ball 2'), '第 3 球：壞球（2 壞）');
  assert.equal(m.seriesLineZh('NYY win series 2-0', a => ({ NYY: '洋基' })[a]), '洋基 以 2-0 贏得系列賽');
  assert.equal(m.injuryZh('15-Day-IL'), '15 天傷兵名單');
  assert.equal(m.groupZh('American League'), '美國聯盟');
  assert.equal(m.groupZh('AL East'), '美聯東區');
  assert.equal(m.standingZh('1st in English Premier League'), '英超第 1 名');
  // A club's own league outside ours, in Taiwan's words; one with none, set apart (Jay 12-19: "Danish Superliga第 5 名").
  assert.equal(m.standingZh('5th in Danish Superliga'), '丹超第 5 名');
  assert.equal(m.standingZh('4th in Austrian Bundesliga'), '奧地利甲級第 4 名');
  assert.equal(m.standingZh('7th in Foo League'), 'Foo League 第 7 名');
  assert.equal(m.posZh('G', 'soccer'), '門將');
  assert.equal(m.posZh('G', 'basketball'), '後衛');
  assert.equal(m.leaderValue('Matches: 5, Goals: 5'), '出賽 5、進球 5');
  assert.equal(m.weatherZh('65°'), '18°C');
  assert.equal(m.fixedWord('Final'), '決賽');
  assert.equal(m.dateText('', '30/9/1997'), '1997年9月30日');
});

test('Apple TV: every MLS game, a link its app opens; MLB only on ELTA', () => {
  const game = league => ({ id: '1', league, kind: 'match', start: '2026-09-25T23:10:00Z', status: { state: 'pre' }, away: { name: 'A' }, home: { name: 'B' } });
  const [mls] = broadcastsFor(game('mls'), programs);
  assert.equal(mls.svc, 'appletv');
  assert.equal(mls.exact, true);
  assert.match(mls.url, /^https:\/\/tv\.apple\.com\/tw\/channel\/mls\//);
  assert.ok(!broadcastsOf('mlb').some(b => b.svc === 'appletv'));
});

test("ELTA's commentary and ads from its titles; delayed and Kids showings left out", () => {
  assert.deepEqual(eltaAudio('道奇 VS 巨人 例行賽 9/28(原音) LIVE', 540), { audio: 'en', adFree: true });
  assert.deepEqual(eltaAudio('巴林站 正賽(英文解說原音無廣告) LIVE', 544), { audio: 'en', adFree: true });
  assert.deepEqual(eltaAudio('巴林站 排位賽(中文解說無廣告) LIVE', 545), { audio: 'zh', adFree: true });
  assert.deepEqual(eltaAudio('味全 VS 富邦 例行賽 9/28(雙語/無廣告) LIVE', 544, 'cpbl'), { audio: 'local', adFree: true });
  assert.ok(hasAudio({ audio: 'local' }, 'zh') && !hasAudio({ audio: 'local' }, 'en'));
  assert.deepEqual(eltaAudio('英格蘭 VS 西班牙 第1輪(雙語) LIVE', 544, 'nationsleague'), { audio: 'dual', adFree: true });
  assert.deepEqual(eltaAudio('統一 VS 味全 例行賽 10/1(無廣告/副聲道現場原音) LIVE', 545), { audio: 'venue', adFree: true });
  // A 體育台 unmarked: 雙語, with ads; one marked 原音 is English; a MAX one unmarked is Chinese.
  assert.deepEqual(eltaAudio('巴林站 正賽 LIVE', 105), { audio: 'dual', adFree: false });
  assert.deepEqual(eltaAudio('巴林站 正賽 LIVE', 545), { audio: 'zh', adFree: true });
  // CPBL: Chinese on a 體育台; its 雙語 is two Chinese crews (國台語, the club's), no English.
  assert.deepEqual(eltaAudio('味全 VS 富邦 例行賽 LIVE', 101, 'cpbl'), { audio: 'zh', adFree: false });
  assert.deepEqual(eltaAudio('海盜 VS 老虎 例行賽 9/27(原音) LIVE', 110), { audio: 'en', adFree: false });
  const oct = elta('2026-10-01');
  assert.ok(!oct.some(p => /^Kids|D-$/.test(p.title)), 'no Kids, no D-LIVE');
  assert.ok(oct.some(p => p.ch === 544 && p.audio === 'en'));
});

test('雙語 is Chinese with the original on the second track: it suits both, and wins on no ads', () => {
  assert.ok(hasAudio({ audio: 'dual' }, 'zh') && hasAudio({ audio: 'dual' }, 'en'));
  assert.ok(hasAudio({ audio: 'venue' }, 'zh') && !hasAudio({ audio: 'venue' }, 'en'));
  assert.ok(!hasAudio({ audio: 'zh' }, 'en') && !hasAudio({ audio: 'en' }, 'zh'));
  // CPBL 9/28, 味全 vs 富邦: 體育3台 (Chinese, ads) and MAX5 (雙語, no ads).
  const cpbl = { id: 'c1', league: 'cpbl', kind: 'match', start: '2026-09-28T09:05:00Z', status: { state: 'pre' }, away: { name: '味全龍' }, home: { name: '富邦悍將' } };
  const chs = prefer => broadcastsFor(cpbl, programs, { sides: ['味全', '富邦'], prefer }).filter(b => b.svc === 'elta').map(b => b.ch);
  assert.deepEqual(chs('zh'), [544, 110]);
  assert.deepEqual(chs('en'), [544, 110]);
});

test("a race's channels: MAX (no ads) before the 體育台 whatever the commentary, then the person's commentary", () => {
  const oct = elta('2026-10-01');
  const f1 = (k, start) => ({ id: `600060990~${k}`, league: 'f1', kind: 'field', sessionKey: k, start, status: { state: 'pre' } });
  const chs = (e, prefer) => broadcastsFor(e, oct, { prefer }).map(b => b.ch);
  // Bahrain (at Sepang): the race on MAX5 原音, MAX6 中文 without ads, 體育2台 雙語.
  assert.deepEqual(chs(f1('Race', '2026-10-04T07:00Z'), 'en'), [544, 545, 105]);
  assert.deepEqual(chs(f1('Race', '2026-10-04T07:00Z'), 'zh'), [545, 544, 105]);
  // Qualifying: no sprint qualifying mixed in; Singapore's sprint qualifying only on MAX5.
  assert.deepEqual(chs(f1('Qual', '2026-10-03T08:00Z'), 'en'), [544, 545, 110]);
  assert.deepEqual(chs(f1('SQ', '2026-10-09T12:30Z'), 'en'), [544]);
  const [top] = broadcastsFor(f1('Race', '2026-10-04T07:00Z'), oct, { prefer: 'en' });
  assert.equal(top.audio, 'en');
  assert.equal(top.adFree, true);
  assert.equal(top.app, 'eltatv://live/544');
  assert.equal(top.short.zh, 'MAX5台');
});

test("every F1 session is on ELTA: practice by its name when ELTA's time differs, its channel to come past the list", () => {
  const oct = elta('2026-10-01');
  const f1 = (k, start) => ({ id: `600061000~${k}`, league: 'f1', kind: 'field', sessionKey: k, start, status: { state: 'pre' } });
  // Bahrain's practice: each session its own program (第1節, 第2節, 第3節).
  for (const [k, start] of [['FP1', '2026-10-02T04:30Z'], ['FP2', '2026-10-02T08:00Z'], ['FP3', '2026-10-03T04:30Z']]) {
    const [b, ...more] = broadcastsFor(f1(k, start), oct);
    assert.equal(more.length, 0, k);
    assert.match(b.title, new RegExp(`第${k.at(-1)}節自由練習`), k);
  }
  // Singapore's first practice: ELTA's 17:15 against the official 16:30 (Taipei).
  assert.equal(broadcastsFor(f1('FP1', '2026-10-09T08:30Z'), oct)[0].ch, 544);
  // Its sprint, in the days the list covers but not in it yet: ELTA, channel to come.
  const [sprint] = broadcastsFor(f1('SR', '2026-10-10T09:00Z'), oct);
  assert.equal(sprint.svc, 'elta');
  assert.equal(sprint.ch, undefined);
  assert.ok(sprint.exact && sprint.every);
  // Past the list (Austin): the same.
  assert.ok(broadcastsFor(f1('Race', '2026-10-25T20:00Z'), oct)[0].exact);
  // A league ELTA has in part past the list: ELTA, not this very game.
  assert.ok(!broadcastsFor({ id: 'x', league: 'ligue1', kind: 'match', start: '2026-11-20T15:00Z', status: { state: 'pre' } }, oct)[0].exact);
});

test("ELTA's channels: MOD's 980s aren't on ELTA.tv; the app opens a channel the way ELTA's site does", () => {
  assert.equal(eltaChannel(983).zh, 'MOD 983台');
  assert.equal(eltaWatchUrl(983), null);
  assert.equal(eltaAppUrl(983), null);
  assert.equal(eltaAppUrl(101), 'eltatv://live/101');
  assert.equal(eltaWatchUrl(544), 'https://eltaott.tv/channel/play/544/108');
  assert.equal(eltaChannel(105).short.zh, '愛爾達2台');
});

test('CPBL and the NBA: only some games on ELTA, said so; a game in its list has its channel, no note', () => {
  for (const k of ['cpbl', 'nba']) assert.equal(broadcastsOf(k)[0].note.zh, '部分場次', k);
  assert.equal(broadcastsOf('mlb')[0].note, undefined);
});

test("within ELTA's list, NBA.com's word counts only when ELTA has an NBA game then", () => {
  const games = nbaEltaGames(SYNTHETIC_NBA);
  const bos = nba('8', '2026-11-20T00:10Z', 'Boston Celtics', 'Miami Heat');
  const ids = { games, ids: { away: 1610612738, home: 1610612748 } };
  const day = ms => ({ league: 'mlb', start: ms, end: ms + 3_600_000, ch: 101, title: 'x', teams: [], day: '2026-11-20' });
  // ELTA's list covers the day, has the NBA's games that far and none then: not on.
  const later = { ...day(Date.parse('2026-11-21T00:30Z')), league: 'nba', title: '湖人 VS 勇士', teams: ['湖人', '勇士'] };
  const covered = [day(Date.parse('2026-11-19T02:00Z')), day(Date.parse('2026-11-21T02:00Z')), later];
  assert.deepEqual(on(bos, covered, { nba: ids }), []);
  // No NBA game in the list that far yet (ELTA hasn't put them in): NBA.com's word stands.
  assert.equal(on(bos, covered.slice(0, 2), { nba: ids })[0]?.svc, 'elta');
  // It has an NBA game then, written so the names didn't match: NBA.com's word settles it.
  const withNba = [...covered, { ...day(Date.parse('2026-11-20T00:10Z')), league: 'nba', title: '綠衫軍 VS 熱火' }];
  assert.equal(on(bos, withNba, { nba: ids })[0]?.svc, 'elta');
});

// The Dutch GP's 台灣轉播 said NBA.com under ELTA's every-session line: any ELTA entry was taken for NBA.com's list.
test("where a game's channels came from: NBA.com only for an NBA.com game, never F1's every session", () => {
  const f1 = broadcastsOf('f1').map(b => ({ ...b, exact: true }));
  assert.equal(twSource(f1, false), `${CHECKED_OF()} 查核`);
  assert.equal(twSource([{ ...broadcastsOf('nba')[0], exact: true }], false), 'NBA.com');
  assert.equal(twSource([{ ...broadcastsOf('nba')[0], exact: true, ch: 1 }], true), "ELTA's schedule");
});
const CHECKED_OF = () => /\d{4}-\d{2}/.exec(twSource([], false))[0];

test("UEFA nights: each program goes to the game whose two sides fit it best, ELTA's own names too", () => {
  const at = Date.parse('2026-10-07T18:45:00Z');
  const prog = (ch, a, b) => ({ league: 'nationsleague', start: at, end: at + 7_200_000, ch, title: `UEFA ${a} VS ${b}`, teams: [a, b] });
  const game = (id, home, away) => ({ id, league: 'nationsleague', kind: 'match', start: new Date(at).toISOString(), home: { name: home }, away: { name: away } });
  const list = [prog(544, '斯洛維尼亞', '北馬其頓'), prog(545, '斯洛伐克', '哈薩克'), prog(546, '蘇格蘭', '瑞士'), prog(547, '捷克', '英格蘭'), prog(548, '波赫', '瑞典'), prog(549, '本菲卡', '塞爾特人'), prog(540, '塞爾塔維戈', '尤文圖斯')];
  const games = [game('1', '斯洛維尼亞', '北馬其頓'), game('2', '斯洛伐克', '哈薩克'), game('3', '蘇格蘭', '瑞士'), game('4', '英格蘭', '捷克'), game('5', '波士尼亞與赫塞哥維納', '瑞典'), game('6', '本菲卡', '塞爾提克'), game('7', '塞爾塔', '尤文圖斯')];
  const pair = g => [[g.home.name], [g.away.name]];
  const chs = g => eltaPrograms(list, g, pair(g), games, pair).map(p => `${p.ch}${p.tentative ? '?' : ''}`);
  assert.deepEqual(games.map(chs), [['544'], ['545'], ['546'], ['547'], ['548'], ['549'], ['540']]);
  // Without the other games to weigh against, a shared part alone still isn't enough.
  assert.deepEqual(eltaPrograms(list, games[1], pair(games[1])).map(p => p.ch), [545]);
  assert.ok(zhLike('波圖', '波爾圖') === 1 && zhLike('斯洛維尼亞', '斯洛伐克') === 0.5);
});

test("a finished game's video on ELTA.tv: its season by league (CPBL's by the home club), its episode by day and both sides", () => {
  assert.equal(eltaVodOf({ league: 'mlb' }), 2150);
  assert.equal(eltaVodOf({ league: 'cpbl' }, ['味全龍', '味全']), 2160);
  assert.equal(eltaVodOf({ league: 'cpbl' }, ['樂天桃猿']), null);
  assert.equal(eltaVodOf({ league: 'uecl' }), null, 'no page known in code');
  assert.equal(eltaVodUrl(2150, '73061'), 'https://eltaott.tv/sports/play/1/2150/73061');
  assert.equal(eltaVodApp(2150, '73061'), 'eltatv://vod/sports/2150/73061');
  const episodes = [
    { id: '5', title: '10/6 美聯分區賽G2 白襪 VS 守護者' },
    { id: '4', title: '10/6 美聯分區賽G2 洋基 VS 光芒' },
    { id: '3', title: '10/5 國聯分區G2 教士VS釀酒人' },
    { id: '2', title: '10/5 美聯分區賽G1 洋基 VS 光芒' },
    { id: '1', title: '10/5 美聯分區賽G1 洋基 VS 光芒(數據視角)' }
  ];
  const game = (start, home, away) => ({ league: 'mlb', start, home: { name: home }, away: { name: away } });
  const pair = g => [[g.home.name], [g.away.name]];
  // Game 1 and Game 2 of one series: each its own day's (Taiwan's: 10/5 morning is 10/4 in New York).
  const g1 = game('2026-10-04T23:08:00Z', '光芒', '洋基');
  const g2 = game('2026-10-05T23:08:00Z', '光芒', '洋基');
  assert.equal(eltaEpisode(episodes, g1, pair(g1))?.id, '2');
  assert.equal(eltaEpisode(episodes, g2, pair(g2))?.id, '4');
  assert.equal(eltaEpisode(episodes, game('2026-10-05T01:00:00Z', '釀酒人', '教士'), [['密爾瓦基釀酒人', '釀酒人'], ['聖地牙哥教士', '教士']])?.id, '3');
  // Not up yet: none.
  assert.equal(eltaEpisode(episodes, game('2026-10-07T23:08:00Z', '光芒', '洋基'), [['光芒'], ['洋基']]), null);
  // No day in the title: only when one fits.
  const uel = [{ id: '9', title: 'UEFA歐霸 塞爾特人 VS 佛倫茲瓦羅斯 第1比賽日(原音)' }];
  assert.equal(eltaEpisode(uel, { league: 'uel', start: '2026-09-24T19:00:00Z' }, [['塞爾提克'], ['費倫茨瓦羅斯']])?.id, '9');
  assert.equal(inReplay({ start: '2026-10-05T23:08:00Z' }, Date.parse('2026-10-07T20:00:00Z')), true);
  assert.equal(inReplay({ start: '2026-10-05T23:08:00Z' }, Date.parse('2026-10-08T00:00:00Z')), false);
});

test("an episode with no day: the one whose two sides fit, not one sharing a side", () => {
  const list = ['UEFA歐國聯 英格蘭 VS 捷克 第4輪(原音)', 'UEFA歐國聯 克羅埃西亞 VS 西班牙 第4輪', 'UEFA歐國聯 克羅埃西亞 VS 英格蘭 第3輪(原音)', 'UEFA歐國聯 克羅埃西亞 VS 英格蘭 第3輪', 'UEFA歐國聯 捷克 VS 克羅埃西亞 第1輪'].map((title, i) => ({ id: String(i), title }));
  const e = { league: 'nationsleague', start: '2026-10-03T16:00:00Z' };
  assert.equal(eltaEpisode(list, e, [['克羅埃西亞'], ['英格蘭']])?.id, '2');
  // The return game (England at home: ELTA writes the home side first) is the other one.
  const twice = [...list, { id: '9', title: 'UEFA歐國聯 英格蘭 VS 克羅埃西亞 第6輪' }];
  assert.equal(eltaEpisode(twice, e, [['克羅埃西亞'], ['英格蘭']])?.id, '2');
  assert.equal(eltaEpisode(twice, e, [['英格蘭'], ['克羅埃西亞']])?.id, '9');
  // The first leg up, the return game not yet: not given the first leg's.
  assert.equal(eltaEpisode(list, e, [['英格蘭'], ['克羅埃西亞']]), null);
  // The same home side twice with no day said: not guessed.
  assert.equal(eltaEpisode([...list, { id: '8', title: 'UEFA歐國聯 克羅埃西亞 VS 英格蘭 第6輪' }], e, [['克羅埃西亞'], ['英格蘭']]), null);
});

test("an episode's row says it from its first side on", () => {
  assert.equal(episodeLabel('UEFA歐國聯 克羅埃西亞 VS 英格蘭 第3輪(原音)'), '克羅埃西亞 VS 英格蘭 第3輪(原音)');
  assert.equal(episodeLabel('10/5 國聯分區G2 教士VS釀酒人'), '教士VS釀酒人');
  assert.equal(episodeLabel('8/28 歐冠抽籤'), '歐冠抽籤');
});

test("a playoff game not up yet gets no episode: not a September game sharing one side, a day stuck to its first side read as a day", () => {
  const list = ['10/5 國聯分區G2 勇士 VS 道奇', '10/4 國聯分區G1 勇士VS道奇', '10/2 國聯外卡G3 費城人VS勇士', '9/27勇士VS馬林魚(原音)', '9/25 教士 VS 道奇 (原音)'].map((title, i) => ({ id: String(i), title }));
  const sides = [['洛杉磯道奇', '道奇'], ['亞特蘭大勇士', '勇士']];
  const game = start => ({ league: 'mlb', start });
  assert.equal(eltaEpisode(list, game('2026-10-03T23:00:00Z'), sides)?.id, '1');
  assert.equal(eltaEpisode(list, game('2026-10-05T00:00:00Z'), sides)?.id, '0');
  // Game 3, not up: nothing (it gave 9/27 勇士 VS 馬林魚).
  assert.equal(eltaEpisode(list, game('2026-10-07T00:00:00Z'), sides), null);
  assert.equal(episodeLabel('9/27勇士VS馬林魚(原音)'), '勇士VS馬林魚(原音)');
});

test("a UEFA night ELTA hasn't put in yet: its games aren't \"not on ELTA\", their channel isn't known", () => {
  const at = Date.parse('2026-10-21T19:00:00Z');
  const epl = { league: 'epl', start: at - 3 * 86_400_000, end: at, ch: 544, title: '曼聯 VS 曼城', teams: ['曼聯', '曼城'], day: '2026-10-18' };
  const tail = { league: 'mlb', start: at + 86_400_000, end: at + 90_000_000, ch: 101, title: 'x', teams: [], day: '2026-10-23' };
  const ucl = { id: '1', league: 'ucl', kind: 'match', start: new Date(at).toISOString(), home: { name: '拜仁慕尼黑' }, away: { name: '兵工廠' } };
  const uel = { ...ucl, league: 'uel' };
  const list = [epl, tail];
  assert.equal(eltaListed(list, ucl), false);
  // A cup ELTA has in part: not known. The Champions League, every game of which ELTA has: on, a guess.
  assert.deepEqual(broadcastsFor(uel, list, { sides: [['拜仁慕尼黑'], ['兵工廠']] }).map(b => [b.svc, Boolean(b.exact)]), [['elta', false]]);
  assert.deepEqual(broadcastsFor(ucl, list, { sides: [['拜仁慕尼黑'], ['兵工廠']] }).map(b => [b.svc, Boolean(b.exact), b.guess]), [['elta', true, true]]);
  // Once ELTA has the night (another game of it listed), a game it hasn't is not on.
  const other = { league: 'ucl', start: at, end: at + 7_200_000, ch: 545, title: 'UEFA 皇家馬德里 VS RB萊比錫', teams: ['皇家馬德里', 'RB萊比錫'], day: '2026-10-22' };
  assert.equal(eltaListed([...list, other], ucl), true);
  assert.deepEqual(broadcastsFor(ucl, [...list, other], { sides: [['拜仁慕尼黑'], ['兵工廠']] }), []);
});

test("ELTA's league names as it writes them now: UEFA's spelled out, 蘇超 with an English name; the old ones still", () => {
  const now = elta('2026-10-07');
  const by = l => now.filter(p => p.league === l).length;
  assert.ok(by('ucl') >= 18 && by('uel') >= 9 && by('uecl') >= 3 && by('scotland') >= 2);
  assert.equal(now.filter(p => /歐青|U17/.test(p.title)).length, 0);
  assert.equal(eltaLeague('UEFA Conference League', 'UEFA歐會'), 'uecl');
  assert.equal(eltaLeague('UECL'), 'uecl');
  assert.equal(eltaLeague('Something new', 'UEFA歐冠'), 'ucl');
  assert.equal(eltaLeague('UEFA Youth League', '歐青'), null);
  // A conference game that night gets its channels (it got none).
  const brighton = { id: '401915853', league: 'uecl', kind: 'match', start: '2026-10-15T19:00Z', home: { name: '布萊頓' }, away: { name: '考納斯薩爾基里斯' } };
  assert.deepEqual(broadcastsFor(brighton, now, { sides: [['布萊頓'], ['考納斯薩爾基里斯']] }).map(b => b.ch).sort(), [542]);
});

test("a game ELTA put up twice: the 原音 cut for English, the Chinese one for Chinese", () => {
  const list = [{ id: '1', title: '9/21 勇士 VS 太空人(原音)' }, { id: '2', title: '9/21 勇士 VS 太空人' }];
  const e = { league: 'mlb', start: '2026-09-21T00:10:00Z' };
  const sides = [['休士頓太空人', '太空人'], ['亞特蘭大勇士', '勇士']];
  assert.equal(eltaEpisode(list, e, sides)?.id, '1');
  assert.equal(eltaEpisode(list, e, sides, { prefer: 'zh' })?.id, '2');
  assert.equal(episodeEnglish('9/21 勇士 VS 太空人'), false);
});

test("a race weekend's session video: by its name and day, the 原音 cut for English, never the Kids' or the parade", () => {
  const list = ['10/4 F1 巴林站(馬來西亞雪邦賽道) 正賽(中文解說無廣告)', '10/4 F1 巴林站(馬來西亞雪邦賽道) 正賽(英文解說原音無廣告)', '10/4 F1 巴林站(馬來西亞雪邦賽道) 車手遊行 (現場賽道原音)', '10/3 巴林站(馬來西亞雪邦賽道) 排位賽(中文解說無廣告)', '10/3 F1 巴林站(馬來西亞雪邦賽道) 排位賽(英文解說原音)', '10/3 F1 巴林站(馬來西亞雪邦賽道) 第3節自由練習 (英文解說原音)', '9/13 F1 Kids 西班牙站 正賽 (英文解說原音)', '9/13 西班牙站 正賽', '9/26 F1 亞塞拜然站 正賽 (英文解說原音無廣告)'].map((title, i) => ({ id: String(i), title }));
  const race = { league: 'f1', kind: 'field', sessionKey: 'Race', start: '2026-10-04T07:00:00Z' };
  assert.equal(eltaSessionEpisode(list, race)?.id, '1');
  assert.equal(eltaSessionEpisode(list, race, { prefer: 'zh' })?.id, '0');
  assert.equal(eltaSessionEpisode(list, { ...race, sessionKey: 'Qual', start: '2026-10-03T08:00:00Z' })?.id, '4');
  assert.equal(eltaSessionEpisode(list, { ...race, sessionKey: 'FP3', start: '2026-10-03T04:30:00Z' })?.id, '5');
  assert.equal(eltaSessionEpisode(list, { ...race, start: '2026-09-13T13:00:00Z' })?.id, '7');
  // Not up yet (Singapore): none, not another weekend's race.
  assert.equal(eltaSessionEpisode(list, { ...race, start: '2026-10-11T12:00:00Z' }), null);
  assert.equal(episodeLabel('10/4 F1 巴林站(馬來西亞雪邦賽道) 正賽(英文解說原音無廣告)'), '巴林站 正賽（原音）');
  assert.equal(episodeLabel('10/3 巴林站(馬來西亞雪邦賽道) 排位賽(中文解說無廣告)'), '巴林站 排位賽（中文）');
  assert.equal(episodeEnglish('正賽(中文解說無廣告)'), false);
});

test("a finished game's row keeps its ELTA label while it can be watched again: its channel's 48 hours, then its video once found", async () => {
  const { replayState, guideWhen } = await import('../public/lib/broadcast.mjs');
  const e = { start: '2026-10-06T11:35:00Z', status: { state: 'post' } };
  const ch = [{ svc: 'elta', ch: 101, exact: true }, { svc: 'elta', ch: 544, mod: true }];
  const at = h => Date.parse(e.start) + h * 3_600_000;
  assert.deepEqual(replayState(e, ch, false, at(20)), { channels: [ch[0]], replay: true });
  assert.equal(replayState(e, ch, false, at(49)), null, 'past 48 hours, no video known');
  assert.deepEqual(replayState(e, ch, true, at(49)), { video: true });
  assert.equal(replayState({ ...e, status: { state: 'in' } }, ch, true, at(1)), null);
  assert.equal(replayState({ ...e, status: { state: 'post', void: true } }, ch, true, at(1)), null);
  // Where it is in the guide: Taiwan's day and time.
  assert.equal(guideWhen(Date.parse('2026-10-06T11:35:00Z')), '10/6（二）19:35');
  assert.equal(guideWhen(Date.parse('2026-10-06T11:35:00Z'), true), 'Tue 10/6 19:35');
});

// A play-off's next game, its hour not set yet (ESPN's timeValid false), as ELTA's list of 8 October 2026 has them.
const mlb = (id, start, away, home, more = {}) => ({ id, league: 'mlb', kind: 'match', start, status: { state: 'pre' }, series: { games: 7, wins: {} }, away: { name: away, abbr: away.slice(0, 3) }, home: { name: home, abbr: home.slice(0, 3) }, ...more });
const mlbSides = e => [e.home, e.away].map(s => Object.values(teamNameZh('mlb', s.name) || {}));

test("a game whose hour isn't set takes ELTA's program naming it that day", () => {
  const oct = elta('2026-10-08');
  const g1 = mlb('1', '2026-10-12T00:00:00.000Z', 'Los Angeles Dodgers', 'Milwaukee Brewers', { timeTbd: true });
  assert.equal(new Date(eltaStart(oct, g1, mlbSides(g1))).toISOString(), '2026-10-12T00:00:00.000Z');
  // G2: only 【on ELTA 季後賽】 twice that day (06:00 and 09:00), with ALCS G1 also untimed: not said which.
  const g2 = mlb('2', '2026-10-13T00:00:00.000Z', 'Los Angeles Dodgers', 'Milwaukee Brewers', { timeTbd: true });
  const alcs = mlb('3', '2026-10-13T00:00:00.000Z', 'TBD', 'Tampa Bay Rays', { timeTbd: true });
  assert.equal(eltaStart(oct, g2, mlbSides(g2), [g2, alcs]), null);
  // A game with its hour is left alone.
  assert.equal(eltaStart(oct, { ...g1, timeTbd: false }, mlbSides(g1)), null);
});

test('a play-off series game ELTA has yet to name is on, its channel to come', () => {
  const oct = elta('2026-10-08');
  const g2 = mlb('2', '2026-10-13T00:00:00.000Z', 'Los Angeles Dodgers', 'Milwaukee Brewers', { timeTbd: true });
  const [tba] = broadcastsFor(g2, oct, { sides: mlbSides(g2) });
  assert.equal(tba.exact, true);
  assert.equal(tba.note.zh, '頻道待公布');
  // A regular-season game ELTA's list doesn't have: not on.
  assert.deepEqual(broadcastsFor({ ...g2, series: null, timeTbd: false }, oct, { sides: mlbSides(g2) }), []);
  // Sides not known yet: not taken as on.
  assert.deepEqual(broadcastsFor({ ...g2, away: { name: 'TBD', abbr: 'TBD', id: '-1' } }, oct, { sides: mlbSides(g2) }), []);
});

test("ELTA.tv's season pages found by their titles, a game's by its date (nothing coded per year)", () => {
  const html = ['<a href="https://eltaott.tv/sports/play/1/2385"> <img src="x.png" alt="2026-27 NBA美國職籃" title="2026-27 NBA美國職籃"> </a>',
    '<a href="https://eltaott.tv/sports/play/1/2150"> <img class="lazy" src="x.jpg" title="2026 MLB 美國職棒大聯盟"> </a>',
    '<a href="https://eltaott.tv/sports/play/1/9150"> <img class="lazy" src="x.jpg" title="2027 MLB 美國職棒大聯盟"> </a>',
    '<a href="https://eltaott.tv/sports/play/1/2320"> <img title="2026-27 英超精華"> </a>',
    '<a href="https://eltaott.tv/sports/play/1/2243"> <img title="2026-27 英格蘭超級足球聯賽"> </a>',
    '<a href="https://eltaott.tv/sports/play/1/2159"> <img title="2026 中華職棒 統一獅主場"> </a>',
    '<a href="https://eltaott.tv/sports/play/1/2414"> <img title="2026 中華職棒 季後挑戰賽"> </a>',
    '<a href="https://eltaott.tv/sports/play/1/2297"> <img title="2026 中華職棒明星對抗賽"> </a>',
    '<a href="https://eltaott.tv/sports/play/1/1902"> <img title="中華職棒戰術解析"> </a>'].join('\n');
  const index = parseEltaIndex(html);
  assert.equal(index.length, 9);
  const pages = eltaPages(index);
  assert.deepEqual(pages.map(p => p.v), [2385, 2150, 9150, 2243, 2159, 2414]);
  assert.deepEqual(eltaVodsOf({ league: 'mlb', start: '2026-09-19T23:00Z' }, [], pages), [2150]);
  assert.deepEqual(eltaVodsOf({ league: 'mlb', start: '2027-04-02T23:00Z' }, [], pages), [9150], "next season's own page");
  assert.deepEqual(eltaVodsOf({ league: 'nba', start: '2027-05-02T00:00Z' }, [], pages), [2385]);
  assert.deepEqual(eltaVodsOf({ league: 'nba', start: '2026-03-02T00:00Z' }, [], pages), [], "last season's page gone");
  assert.deepEqual(eltaVodsOf({ league: 'epl', start: '2027-02-01T15:00Z' }, [], pages), [2243]);
  assert.deepEqual(eltaVodsOf({ league: 'cpbl', start: '2026-10-11T10:00Z' }, ['統一7-ELEVEn獅'], pages), [2159, 2414], "the home club's, then every club's");
  assert.deepEqual(eltaVodsOf({ league: 'cpbl', start: '2026-10-11T10:00Z' }, ['樂天桃猿'], pages), [2414]);
});

test('數據視角 is the game drawn from its data, no commentary: never the way to watch it, after the 體育台 with ELTA’s own', () => {
  assert.deepEqual(eltaAudio('里茲聯 VS 曼聯 第7輪(數據視角) LIVE', 545), { audio: 'data', adFree: true });
  assert.ok(!hasAudio({ audio: 'data' }, 'zh') && !hasAudio({ audio: 'data' }, 'en'));
  // ELTA's list for 2026-10-18: Leeds v Man United on 愛爾達1台 (its commentary) and MAX6 (數據視角).
  const p = (sn, ch, desc) => ({ program_sn: sn, channel_number: ch, start_time: 1792327800, end_time: 1792335900, game_type: '英超', game_type_en: 'Premier League', program_desc: desc });
  const list = parseElta({ calendar: { '2026-10-18': [p(1, 101, '里茲聯 VS 曼聯 第7輪 LIVE'), p(2, 545, '里茲聯 VS 曼聯 第7輪(數據視角) LIVE')] } });
  const game = { id: 'm1', league: 'epl', kind: 'match', start: '2026-10-18T13:00:00Z', status: { state: 'pre' }, home: { name: 'Leeds United' }, away: { name: 'Manchester United' } };
  for (const prefer of ['en', 'zh']) {
    const chs = broadcastsFor(game, list, { sides: [['里茲聯'], ['曼聯']], prefer }).filter(b => b.exact);
    assert.deepEqual(chs.map(b => [b.ch, b.audio]), [[101, 'dual'], [545, 'data']], prefer);
  }
});

test('球員特寫視角 is another view (one player followed), its sound unsaid: never counted as commentary, after the real broadcasts', () => {
  assert.deepEqual(eltaAudio('艾佛頓 VS 切爾西 第7輪(Joao Pedro球員特寫視角) LIVE', 549), { audio: 'cam', adFree: true });
  assert.ok(!hasAudio({ audio: 'cam' }, 'zh') && !hasAudio({ audio: 'cam' }, 'en'));
  // ELTA's list for 2026-10-17: 艾佛頓 v 切爾西 on 愛爾達2台, MAX9 and MAX10 (Joao Pedro's).
  const p = (sn, ch, desc) => ({ program_sn: sn, channel_number: ch, start_time: 1792236000, end_time: 1792244100, game_type: '英超', game_type_en: 'Premier League', program_desc: desc });
  const list = parseElta({ calendar: { '2026-10-17': [p(1, 105, '艾佛頓 VS 切爾西 第7輪 LIVE'), p(2, 548, '艾佛頓 VS 切爾西 第7輪 LIVE'), p(3, 549, '艾佛頓 VS 切爾西 第7輪(Joao Pedro球員特寫視角) LIVE')] } });
  const game = { id: 'm2', league: 'epl', kind: 'match', start: '2026-10-17T11:30:00Z', status: { state: 'pre' }, home: { name: 'Everton' }, away: { name: 'Chelsea' } };
  const chs = broadcastsFor(game, list, { sides: [['艾佛頓'], ['切爾西']], prefer: 'zh' }).filter(b => b.exact);
  assert.deepEqual(chs.map(b => [b.ch, b.audio]), [[548, 'zh'], [105, 'dual'], [549, 'cam']]);
});

test('球員視角: the player it follows, from ELTA\'s listing or its video of that view; its plain cut and 數據視角 never taken for it', () => {
  assert.equal(camPlayer('阿斯頓維拉 VS 曼城 第8輪(Haaland球員特寫視角)'), 'Haaland');
  assert.equal(camPlayer('8/22 英超兵工廠VS科文垂城第1輪(Rice球員特寫視角)'), 'Rice');
  assert.equal(camPlayer('阿斯頓維拉 VS 曼城 第8輪(球員特寫視角)'), '', 'the listing says no one: not known');
  assert.equal(camPlayer('利物浦 VS 曼城 第6輪(數據視角)'), '');
  const episodes = [
    { id: '73339', title: '10/18 英超 里茲聯 VS 曼聯 第7輪(數據視角)' },
    { id: '73330', title: '10/17  英超 艾佛頓 VS 切爾西 第7輪' },
    { id: '73326', title: '10/17 英超 艾佛頓 VS 切爾西 第7輪(Joao Pedro球員特寫視角)' }
  ];
  const e = { league: 'epl', kind: 'match', start: '2026-10-17T19:00:00Z' };
  assert.equal(eltaEpisode(episodes, e, [['艾佛頓'], ['切爾西']], { cam: true })?.id, '73326');
  assert.equal(eltaEpisode(episodes, e, [['艾佛頓'], ['切爾西']])?.id, '73330', 'the game itself, never its player cam');
  assert.equal(eltaEpisode(episodes, { ...e, start: '2026-10-18T14:00:00Z' }, [['里茲聯'], ['曼聯']], { cam: true }), null, 'only a 數據視角 that day');
});

// Jay 2026-10-28: the FA Cup's first round (11/7–11/10, lower-league clubs)
// showed 愛爾達; ELTA has it from the third round, its list none of these.
test('the FA Cup is on ELTA from the third round, not its first two', () => {
  const at = '2026-11-07T15:00Z';
  const game = key => ({ league: 'facup', kind: 'match', start: at, round: key ? { key } : null, home: { id: '1' }, away: { id: '2' } });
  for (const key of ['first-round', 'second-round']) {
    assert.equal(roundOff(game(key)), true);
    assert.deepEqual(broadcastsFor(game(key), []), []);
  }
  assert.equal(roundOff(game('third-round')), false);
  assert.equal(broadcastsFor(game('third-round'), [])[0]?.svc, 'elta');
  assert.equal(roundOff(game(null)), false);
  assert.equal(roundOff({ league: 'ucl', round: { key: 'first-round' } }), false);
});

// ---- Past ELTA's list: the guess (Jay, 2026-11-03) ----------------------------------------
// ELTA's real lists: 10/8's (to 10/23) guessing the games 11/3's has (10/31–11/18).
const oldList = elta('2026-10-08');
const newList = elta('2026-11-03');
// A game of the newer list as the app knows it (its sides as ELTA writes them).
const gameOf = (p, i) => ({ id: `g${i}`, league: p.league, kind: 'match', start: new Date(p.start).toISOString(), status: { state: 'pre' }, home: { name: p.teams[0] }, away: { name: p.teams[1] } });
const newGames = (() => {
  const seen = new Map();
  for (const p of newList) if (p.teams.length === 2 && p.ch < 980 && !['data', 'cam'].includes(p.audio)) seen.set(`${p.league}|${p.teams.join('|')}|${p.start}`, p);
  return [...seen.values()].map(gameOf);
})();
const truthOf = e => newList.filter(p => p.league === e.league && p.start === Date.parse(e.start) && p.teams.join() === [e.home.name, e.away.name].join() && p.ch < 980 && !['data', 'cam'].includes(p.audio)).map(p => p.ch);
const guessOf = e => broadcastsFor(e, oldList, { sides: [[e.home.name], [e.away.name]], others: newGames, sidesOf: o => [[o.home.name], [o.away.name]] })[0];

test("past ELTA's list: every game of a league ELTA has whole is on, a guess said so; a league it has in part isn't known", () => {
  for (const league of ['epl', 'seriea', 'bundesliga', 'ucl']) {
    const games = newGames.filter(e => e.league === league);
    assert.ok(games.length >= 9, league);
    for (const e of games) {
      const b = guessOf(e);
      assert.ok(b?.exact && b.guess && b.svc === 'elta', `${league} ${e.home.name}`);
    }
  }
  for (const league of ['ligue1', 'uel', 'uecl', 'scotland', 'nationsleague']) for (const e of newGames.filter(x => x.league === league)) assert.ok(!guessOf(e)?.exact, `${league} ${e.home.name}`);
  // Never a game over, a FA Cup round ELTA doesn't carry, or a race weekend (F1: every session already).
  const e = newGames.find(x => x.league === 'epl');
  assert.equal(eltaGuess({ ...e, status: { state: 'post' } }, oldList), null);
  assert.equal(eltaGuess({ ...e, league: 'facup', round: { key: 'first-round' } }, oldList), null);
  assert.equal(eltaGuess({ ...e, kind: 'field' }, oldList), null);
});

test("past ELTA's list: a channel named only where ELTA's way is plain, and right four times in five", () => {
  let named = 0;
  let right = 0;
  for (const e of newGames.filter(x => ['epl', 'seriea', 'bundesliga', 'ucl', 'nba'].includes(x.league))) {
    const b = e.league === 'nba' ? { ...eltaGuess(e, oldList, { on: true }) } : guessOf(e);
    if (!b?.ch) continue;
    named++;
    if (truthOf(e).includes(b.ch)) right++;
  }
  assert.ok(named >= 25, `named ${named}`);
  assert.ok(right / named >= 0.8, `${right}/${named}`);
  // Monday night's lone Premier League game: ELTA's 愛爾達1台, 20:00 in England both sides of the change of clocks (02:50 in Taiwan in October, 03:50 in November).
  const mon = newGames.find(x => x.league === 'epl' && x.home.name === '紐卡索聯');
  assert.equal(guessOf(mon).ch, 101);
  assert.equal(guessOf(mon).short.zh, '愛爾達1台');
  // Saturday's 15:00 kick-offs (ELTA on air at 14:50), five at once: on ELTA, which on which channel not said.
  const sat = newGames.filter(x => x.league === 'epl' && new Date(x.start).getUTCHours() === 14 && new Date(x.start).getUTCDay() === 6);
  assert.ok(sat.length >= 4);
  for (const e of sat) assert.equal(guessOf(e).ch, undefined);
  // An NBA game: 愛爾達1台, its usual 雙語.
  const g = eltaGuess(newGames.find(x => x.league === 'nba'), oldList, { on: true });
  assert.deepEqual([g.ch, g.audio], [101, 'dual']);
});

test("past ELTA's list: the guess gives way to ELTA's own word once its list has the day", () => {
  const mon = newGames.find(x => x.league === 'epl' && x.home.name === '紐卡索聯');
  const real = broadcastsFor(mon, newList, { sides: [[mon.home.name], [mon.away.name]], others: newGames, sidesOf: o => [[o.home.name], [o.away.name]] });
  assert.ok(real.length && real.every(b => !b.guess && b.ch));
});

// Jay 11-29: MAX6 had 艾佛頓 v 利物浦 (its 加長無廣告板 from 18:50, the game at 20:00), the sheet not.
test('a program naming both sides early (an extended show from 70 minutes before) is the game', () => {
  const list = elta('2026-11-29');
  const e = { id: 'evl', league: 'epl', kind: 'match', start: '2026-11-29T12:00:00Z', status: { state: 'pre' }, home: { name: 'Everton' }, away: { name: 'Liverpool' } };
  const chs = broadcastsFor(e, list, { sides: ['艾佛頓', '利物浦'] }).map(b => b.ch).sort();
  assert.ok(chs.includes(545), String(chs));
  assert.ok(chs.includes(101));
});

test('a TPBL game on YouTube never says NBA.com confirmed it (Jay 11-30)', async () => {
  const fs = await import('node:fs');
  const src = fs.readFileSync(new URL('../public/sheets.js', import.meta.url), 'utf8');
  const tw = src.slice(src.indexOf('function twLines'), src.indexOf("'NBA.com 確認有轉播'"));
  assert.match(tw, /b\.svc === 'youtube'/);
});

test('Taiwan home streaming rights stop at the season and do not transfer to the away club', () => {
  const streams = (en, more = {}) => broadcastsFor({ league: 'cpbl', kind: 'match', start: '2026-06-03T10:35Z', home: { en }, away: { en: 'Fubon Guardians' }, ...more }, []).filter(b => b.exact).map(b => b.svc);
  for (const en of ['Fubon Guardians', 'Rakuten Monkeys', 'Wei Chuan Dragons', 'Uni-President Lions']) assert.deepEqual(streams(en), ['videoland', 'dazn']);
  assert.deepEqual(streams('CTBC Brothers'), ['videoland']);
  assert.deepEqual(streams('TSG Hawks'), []);
  assert.deepEqual(streams('CTBC Brothers', { playoff: true }), []);
  assert.deepEqual(streams('CTBC Brothers', { start: '2027-05-02T09:00Z' }), []);
});

test('NBA Taiwan schedule keeps Videoland separate from ELTA, including simultaneous games', async () => {
  const { nbaVideolandGames } = await import('../public/lib/broadcast.mjs');
  const start = '2026-11-20T00:10Z';
  const data = { leagueSchedule: { gameDates: [{ games: [game('v', start, 11, 22, [{ broadcasterDisplay: 'VideoLand Sports' }]), game('e', start, 33, 44, [ELTA_TV])] }] } };
  const nba = { games: nbaEltaGames(data), videoland: nbaVideolandGames(data), ids: { away: 11, home: 22 } };
  assert.deepEqual(nba.games.map(g => g.id), ['e']);
  assert.deepEqual(broadcastsFor({ league: 'nba', start }, [], { nba }).map(b => b.svc), ['videoland']);
  assert.deepEqual(broadcastsFor({ league: 'nba', start }, [], { nba: { ...nba, ids: { away: 22, home: 11 } } }), []);
});

test('Hami matches the NBA Taiwan feed by team and tipoff, independently of League Pass', async () => {
  const { streamingFor, nbaHamiGames } = await import('../public/lib/broadcast.mjs');
  const start = '2026-12-26T00:00Z';
  const data = { leagueSchedule: { gameDates: [{ games: [
    game('a', start, 11, 22, [{ broadcasterDisplay: 'Videoland / Elta / Hami Video' }]),
    game('b', start, 33, 44, [ELTA_TV])
  ] }] } };
  const hami = nbaHamiGames(data);
  assert.deepEqual(hami.map(g => g.id), ['a']);
  const options = (away, home) => streamingFor({ league: 'nba', start }, [eltaChannel(101)], { hami, ids: { away, home } }).map(b => b.svc);
  assert.deepEqual(options(11, 22), ['hami', 'leaguepass']);
  assert.deepEqual(options(33, 44), ['leaguepass']);
  assert.deepEqual(options(22, 11), ['leaguepass']);
});

test('Hami links confirmed shared channels, excludes guesses, and separates CPBLTV', async () => {
  const { streamingFor } = await import('../public/lib/broadcast.mjs');
  const streams = (ch, guess = false) => streamingFor({ league: 'seriea' }, [{ ...eltaChannel(ch), exact: true, guess }]);
  assert.match(streams(101)[0].url, /1744.do$/);
  assert.match(streams(543)[0].url, /1856.do$/);
  assert.deepEqual(streams(544), []);
  assert.deepEqual(streams(101, true), []);
  assert.deepEqual(streamingFor({ league: 'cpbl' }, []).map(b => b.svc), ['cpbltv']);
});
