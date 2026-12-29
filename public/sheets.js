// Orbit Sports' sheets: a match (header, then its data by section), a
// race weekend, a team, a player, and the
// standings tables they share with the Standings tab.
import { translate, proxyJson, packJson, everyDev, dev } from '#kit/orbit.mjs';
import * as kitUI from '#kit/ui.mjs';
import { searchUrl, videoUrl, knownHighlights, findHighlights, highlightsKind, watchMonthWanted, loadWatchMonth } from './lib/highlights.mjs';
import { teamNameZh } from '#kit/names.mjs';
import * as kitNames from '#kit/names.mjs';
import { injuryFacts, backDay, backSaidBetter } from './lib/injurynote.mjs';
import { splitName, otherName, compName as compWord } from './lib/compname.mjs';
import { playerCareer, draftOf, seasonsIn } from './lib/career.mjs';
import { nextWord, freshGame, meetingsOf, asiaMeetings, roundTag, seasonBreak, aheadPage, AHEAD_STEP, nthGameAhead, SESSION_NAMES, returnWord, mlbGameLog, regularTally, caughtUp, justOver, weekOf, onAir, winLine, winNow, raceWinLine, scoreboard, gameNow, splitWeekend, settleField, summary, asiaGame, teamInjuries, mergeInjuries, withoutPlayed, pastInjuries, thisSeason, standings, team, teamSchedule, gamesOf, roster, athlete, athleteOverview, STANDING_COLUMNS, COMPACT_COLUMNS, sessionName, seasonEvents, leagueForm, resultFor, outcome, sideScore, sidesFor, driverSeason, leagueInjuries, homeLeague, roundLabel, roundKind, feedStatus, sessionStatus, dueToStart, pregameLineups, asksLineups, seasonAverages, rosterAverages, leagueAverages, teamLeaders, leagueLeaders, teamStatRanks, nationalGames, streakOf, logSeasonLine, logSeason, athleteSplits, clubAbroad, europeanClubs, parseSummary } from './lib/espn.mjs';
import { stageTag, groupName, shortGroup } from './lib/stage.mjs';
import { isGroupPlay, nbaCupGroups, cupStakes } from './lib/nbacup.mjs';
import { parkOf, parkForecastUrl, gameWeather, gameWeatherText } from './lib/parks.mjs';
import { tableStarted } from './lib/picks.mjs';
import { onCourt, onPitch, pitchSpots, minutesPlayed } from './lib/onfield.mjs';
import { playPeriod, withNewest } from './lib/live.mjs';
import { personKey, pitcherRole } from './lib/mlb.mjs';
import { lineXs, periodMarks, pointStamp, stampAt, quietRuns, periodName, nearestMoment, momentsAt, holdToEnd, sideColors, readableOn, hasHue, gameArc, heroColor as cardColor } from './lib/wpline.mjs';
import { playMoments, eventMoments, raceMoments, scoreAt, bandName, lateClock, feedText, playParts, playText, goalHowParts, basketEn, sentence, footballPlayZh } from './lib/moments.mjs';
import { controlBands, causeOf, PM_LEAGUE } from './lib/winprob.mjs';
import { nameScore } from '#kit/sports-winprob.mjs';
import { soccerLine, shotsOf, furthest, mostGoals } from './lib/soccerwp.mjs';
import { foldPlays, isSub, foulZh, foulEn, liveState, clutchPlays } from './lib/plays.mjs';
import { statName, boxHead, statsTitle, metric, fixedWord, dateText, injuryZh, injuryWhatZh, seriesLineZh, weatherZh, pitchZh, posZh, standingZh, leaderValue, teamStatRows } from './lib/statnames.mjs';
import { f1Driver, f1Constructor, countryName, logoPicture, countryFlag } from '#kit/logos.mjs';
import { isFlag } from '#kit/photos.mjs';
import { raceControlParts, raceControlKept } from './lib/racecontrol.mjs';
import { raceStory } from './lib/f1story.mjs';
import { seasonRuns, seasonSums, mateDuel } from './lib/f1driver.mjs';
import { h2hPieces, PIECE_EACH, meetingOpens } from './lib/meetings.mjs';
import { lapRate, readCar, stepCar, spread, behindLeader, placeTags } from './lib/carpace.mjs';
import { fold, surname, esc, scoreName } from './lib/text.mjs';
import { hoopsSeason, fig } from './lib/hoops.mjs';
import { driverAbout, startingGrid, f1Official, f1Label, f1Value, finishOf, eventOfRace, raceResult, qualifyingResult, espnQualifying, liveTiming, keptTiming, qualiCut, feedOver, feedBreak, nextStartAt, weekendDrops, projectGrid, dropLabel, sessionTiming, sessionLaps, circuitMap, lapMs, practicePace, MIN_RUN, PRACTICE_SPAN, lapTicks, pitLaps, pushLaps, gapsBetween, closingRate, recentPace, neutralLaps, pointsFor, openPlace, openPlaceNow, outLaps, lastRaceFight, asItStands, standingAfter, teamsAt, settleScoring, liveLapEnds, liveRaceEvents, flagNow, birthPlaceOf, circuitFacts, lastPodium, weekendCircuit, circuitWeather, weekendSeason, fieldIsOrder } from './lib/f1.mjs';
import { tvOf, wholeOf, watchLinkOf, replayOf, camKnownOf, camPlayerOf } from './lib/tv.mjs';
import { parseSearch, placeTeams } from './lib/search.mjs';
import { hasLeaders, playerRanks, freshSeasonRow, statKind, leadRows } from './lib/leaders.mjs';
import { broadcastsOf, twSource, ELTA_VOD_LEAGUES, guideWhen } from './lib/broadcast.mjs';
import { LEAGUES, leagueName, hasTeamPage, hasStandings } from './lib/leagues.mjs';
import { playerName, homeFirst, inOrder, shortWords, overflows, fitChoice } from './recap.js';
import { SEASON_GAMES, liveTable, roundCounted, roundOf, pctText, gbText, gbShown, nextNeeds, standingsRace, soonestWord, nameWords } from './lib/title.mjs';
import { FORMATS, PICTURE_COLOR } from './lib/playoffs.mjs';
import { undecided, knownSides } from './lib/bracket.mjs';
import { teamKey, leagueKey } from './lib/foryou.mjs';
import { serviceIcon, stillThen, sideWords, moreToggle, goBar, f1Shown, leagueChip, ctx, el, timeText, leagueMark, put, spinner, empty, skeleton, logo, diamond, clock, dayLabel, localDate, statusText, breakTick, whenOf, eventRow, sheet, segmented, seriesText, tvName, watchLink, watchButton, scoreText, mmss, audioName, sessionTag, raceFlag, personPic, sideLogo, homeName, today, sidesOf } from './ui.js';

const L = () => ctx.locale;
const T = (k, v) => ctx.t(k, v);
// ESPN's English words ("Right Fielder", "Hasselt, Belgium"), in Chinese once
// translated (a text node that changes when the translation comes; kept 30
// days per line). Empty stays empty.
// `from`: the text's language when it's known (ESPN's stories: 'en', which
// Google translates better than its guess, in traditional characters).
export function zhLater(text, from = 'auto', after = x => x) {
  if (!text) return '';
  if (L() === 'en' || !/[A-Za-z]/.test(text)) return after(text);
  const fixed = fixedWord(text, L());
  if (fixed) return fixed;
  const node = document.createTextNode(after(text));
  translate(text, 'zh-TW', from).then(zh => zh && (node.textContent = after(zh))).catch(() => {});
  return node;
}
// (A status not in the list: its words from the fixed list, never Google's guess.)
const injuryText = s => (L() === 'en' ? s : injuryZh(s) || injuryWhatZh(s) || '傷兵');
const weatherText = w => weatherZh(w, L());
// The last meetings at a glance: each side's logo, name and wins, the draws
// between, and one bar split by them (a sentence wrapped its parts apart).
function h2hView({ n, wins, draws, noDraw = false }, e) {
  const en = L() === 'en';
  const side = (x, cls) => el('div', { class: `h2h-side ${cls}` }, [teamTap(x, e.league, 'h2h-who', [logo(x.logo, x.name, 'sm'), el('span', { class: 'h2h-name', text: x.short || x.name })]), el('div', { class: 'h2h-score' }, [el('strong', { class: 'num h2h-n', text: String(wins[x.id] || 0) }), el('small', { text: en ? 'won' : '勝' })])]);
  const share = k => `flex-grow:${k}`;
  const [a, h] = [wins[e.away.id] || 0, wins[e.home.id] || 0];
  return el('div', { class: 'h2h' }, [
    // (A sport without draws: none between them.)
    el('div', { class: 'h2h-row' }, [side(homeFirst(e) ? e.home : e.away, 'away'), noDraw ? el('div', { class: 'h2h-draw' }) : el('div', { class: 'h2h-draw' }, [el('strong', { class: 'num h2h-n', text: String(draws || 0) }), el('small', { text: en ? 'drawn' : '和局' })]), side(homeFirst(e) ? e.away : e.home, 'home')]),
    // One bar across the card, a piece a meeting (lib/meetings.mjs): each side's wins in the shirt it wears in this
    // game (the win chart's colours: tintOf) from its own end, the draws grey between, under the numbers it splits
    // (Jay 2026-11-03: a pip a meeting under each side left the middle empty; 2026-10-31: 0–2 drew one bar all blue).
    n ? el('div', { class: `h2h-bar${n <= PIECE_EACH ? ' each' : ''}`, 'aria-hidden': 'true', style: (c => `--home:${c.home};--away:${c.away}`)(tintOf(e)) }, h2hPieces(inOrder(e, [['away', a], ['home', h]]), noDraw ? 0 : draws || 0, n).map(([k, grow]) => el('i', { class: k, style: share(grow) }))) : null
  ]);
}
// Meetings, each a row (its date, both sides by logo and score, the winner
// bold), under who won how many: last season's, this season's, a playoff
// series; the game open now marked.
// (`h2h`: meetings across seasons, each by its year and month, opened only in a league the app has
// and inside the season it keeps of it (Jay 12-14: "only up to what we currently support", "also
// the season"; the days its date strip reaches); `open`: each a game of this league, opened.)
const opensHere = g => meetingOpens(g, ctx.bounds);
function meetingsCard(title, sub, games, e, { wins = null, draws = 0, h2h = false, open = !h2h, noDraw = !h2h } = {}) {
  const team = t => [e.home, e.away].find(x => String(x?.id) === t.id) || t;
  const tally = wins || games.reduce((w, g) => (([g.home, g.away].forEach(t => t.winner && (w[t.id] = (w[t.id] || 0) + 1))), w), {});
  const row = g => {
    // (Each game in the page's order of the two, whoever was at home then.)
    const [first, second] = String(sidesOf(e)[0]?.id) === g.home.id ? [g.home, g.away] : [g.away, g.home];
    // (Each side by its logo and score, the names the card's header. Logo, score, dash, score, logo, each in its
    // own column of one width down the card (--sw, the longest score's): the logos two straight lines, the
    // scores against the dash; a 94 under a 108 no longer moved its logo in, Jay 12-14: "look like snake".)
    const mark = t => el('span', { class: 'h2h-logo', title: team(t).short || t.short || t.abbr }, [logo(team(t).logo || t.logo, t.name, 'xs')]);
    const score = (t, right) => el('b', { class: `h2h-sc num${right ? ' right' : ''}${t.winner ? ' win' : ''}`, text: t.score });
    const middle = el('span', { class: 'h2h-line' }, [mark(first), score(first), el('span', { class: 'ls-dash', text: '–' }), score(second, true), mark(second)]);
    const here = g.id === String(e.id);
    // Meetings span seasons and competitions (a Serie B game among Serie A's): each by its year and month, opened only where
    // the app has its league and season (opensHere); the score in the card's middle, under the draws (an empty column matching the date's).
    const day = localDate(Date.parse(g.date));
    if (h2h ? !opensHere(g) : !open) return el('div', { class: 'ls-game h2h-game' }, [el('span', { class: 'ls-date num', text: day.slice(0, 7).replace('-', '/') }), middle, g.pens ? el('span', { class: 'h2h-pk', title: L() === 'en' ? 'Draw, settled on penalties (the bright side won them)' : '和局，PK 大戰分勝負（亮的一方勝）', text: 'PK' }) : el('span')]);
    return el('button', { class: `ls-game h2h-game${here ? ' now' : ''}`, type: 'button', disabled: here ? true : null, onclick: () => ctx.openEvent({ id: g.id, league: g.league || e.league, kind: 'match', start: g.date, status: { state: 'post', detail: '', short: '', completed: true }, home: { ...team(g.home), score: g.home.score }, away: { ...team(g.away), score: g.away.score } }) }, [el('span', { class: 'ls-date num', text: h2h ? day.slice(0, 7).replace('-', '/') : day.slice(5).replace('-', '/') }), middle, el('span', { class: 'ls-chev', 'aria-hidden': here ? null : 'true', text: here ? (L() === 'en' ? 'This' : '本場') : '›' })]);
  };
  return card(title, el('div', {}, [h2hView({ n: games.length, wins: tally, draws, noDraw }, e), el('div', { class: 'ls-games h2h-games', style: `--sw:${Math.max(1, ...games.flatMap(g => [g.home, g.away].map(t => String(t.score ?? '').length)))}ch` }, games.map(row))]), { sub });
}
// 近期交手, laid out as every sport's meetings (本季對戰, a playoff series): who won how many
// and the draws, a pip a meeting, then each meeting (the newest first) with its score.
// Football's any competition (not opened); every other sport's its league's games (`more`:
// opened, no draws; espn.mjs recentMeetings).
function h2hCard(s, e, more = {}) {
  const { n, wins, draws } = s.h2h;
  const en = L() === 'en';
  // (Begun or over: the meetings before this one, never counting it: said so.)
  const sub = e.status?.state === 'pre' ? (en ? `Last ${n}` : `近 ${n} 次`) : en ? `Before this · last ${n}` : `賽前近 ${n} 次`;
  return meetingsCard(en ? 'Head to head' : '近期交手', sub, s.games, e, { wins, draws, h2h: true, ...more });
}
// This game's own series, as it stood when this game ended (a past game's
// never the meetings after it): the regular season's 本季對戰, a playoff's
// series by its round; the newest first.
function ownSeriesCard(s, e) {
  const en = L() === 'en';
  const at = Date.parse(e.start) + 6 * 3_600_000;
  const games = (s.games || []).filter(g => Date.parse(g.date) <= at).sort((x, y) => y.date.localeCompare(x.date));
  if (!games.length) return null;
  const playoff = s.kind === 'playoff';
  // (A game long over: that season's, never read as this one's.)
  const then = Date.now() - Date.parse(e.start) > 36 * 3_600_000;
  const title = playoff ? stageTag(e, L()) || (en ? 'Playoff series' : '季後賽系列賽') : en ? (then ? 'Series that season' : 'Season series') : then ? '當季對戰' : '本季對戰';
  const sub = playoff ? (en ? `Playoffs · ${games.length}` : `季後賽 · ${games.length} 場`) : en ? `Regular season · ${games.length}` : `例行賽 · ${games.length} 場`;
  return meetingsCard(title, sub, games, e);
}
// A series' line in the reader's words (the sides by their names here).
export function seriesZh(text, e) {
  if (L() === 'en') return text;
  const name = abbr => [e.home, e.away].find(s => s?.abbr && s.abbr.toUpperCase() === String(abbr).toUpperCase())?.short || abbr;
  return seriesLineZh(text, name) || text;
}
// Strings and nodes joined by a separator, as nodes.
const joinNodes = (items, sep) => items.filter(Boolean).flatMap((x, i) => (i ? [sep, x] : [x])).map(x => (typeof x === 'string' ? document.createTextNode(x) : x));

// A preseason guest's league, said under its name where a record would be.
const GUEST_FROM = { 'London Lions': ['英國職籃', 'British basketball'] };

// ---- A match ----------------------------------------------------------------------------

// A side's record the moment its game ends (Jay, 2026-10-21: everything
// reflects at once): ESPN's is tonight's result behind for a while, so a
// regular-season final whose record is still the one seen before it (or a
// side's 0-0, which a team that's played can't be) counts the result itself.
export function recordNow(rec, side, other, { state, seasonType, before } = {}) {
  const m = /^(\d+)-(\d+)$/.exec(rec || '');
  if (!m || state !== 'post' || seasonType !== 2) return rec || '';
  const [w, l] = [Number(m[1]), Number(m[2])];
  const [a, b] = [Number(side?.score), Number(other?.score)];
  if (!Number.isFinite(a) || !Number.isFinite(b) || a === b || !(w + l === 0 || before === rec)) return rec;
  return a > b ? `${w + 1}-${l}` : `${w}-${l + 1}`;
}
// A team's, player's or game's tabs: a swipe across what's under them is
// the tab beside (Jay 2026-10-27, swipes where they fit; a game's page too,
// 2026-11-17: "allow swipe between section in sheet", as iOS's). A chart
// scrubbed or a pitch panned by a finger sideways keeps it (data-noswipe),
// a row or bracket that scrolls sideways keeps it until its edge, and a
// finger going up or down is the sheet's scroll or its swipe down to close.
function swipeTabs(node, at) {
  kitUI.daySwipe(node, dir => {
    const { list, now, go } = at();
    const k = list[list.indexOf(now) + dir];
    return Boolean(k && (go(k), true));
  });
}
// The game page open now (openMatch), for a player opened from it.
let openGame = null;
// The tabs' row in its shape while what fills it is read.
const tabsWaiting = () => el('div', { class: 'match-tabs-skel', 'aria-hidden': 'true' }, [0, 1, 2, 3].map(() => el('i', { class: 'skel' })));
export async function openMatch(e) {
  // (Reassigned as the live copy comes in.)
  const s = sheet(leagueName(e.league, L()), { league: e.league });
  const header = el('div', { class: 'match-head' });
  const sections = el('div', { class: 'match-tabs' });
  // The line score and the game's moment (on now, or how it went): under the
  // tabs on 概況, so a game's page is one layout whatever its state (the
  // hero, the tabs, then the cards; the owner, 2026-10-21).
  const top = el('div', { class: 'match-top' });
  // While the game's own page is read: the tabs and two cards in their
  // shape, where they'll be, not a lone spinner under the line score (Jay
  // 2026-10-27, "when it's loading don't cramp together").
  const content = el('div', { class: 'match-content' }, [el('div', { class: 'stack' }, [0, 1].map(i => el('div', { class: 'q-card match-skel' }, [skeleton(i ? [30, 88, 72, 80] : [26, 92, 64])])))]);
  if (LEAGUES[e.league].espn) put(sections, tabsWaiting());
  // (數據's switch, 球隊 or 球員, under the tabs.)
  const subBox = el('div', { class: 'match-sub' });
  s.body.append(header, sections, subBox, top, content);
  // (The head and the tabs stay put while what's under them slides: kit .q-day-still.)
  header.classList.add('q-day-still');
  sections.classList.add('q-day-still');
  // A phone on its side is short (Jay 2026-11-01, "looks bad": the head and
  // its two rows took half the screen). There the game's star stands in the
  // sheet's head, in the corner across from ✕, and once the head has scrolled
  // away the sheet's title is the score (styles.css; elsewhere neither shows).
  const headStar = el('div', { class: 'mh-head-star' });
  const mini = el('div', { class: 'mh-mini', 'aria-hidden': 'true' });
  if (s.head?.firstElementChild?.tagName === 'SPAN') s.head.firstElementChild.replaceWith(headStar);
  s.head?.lastElementChild?.before(mini);
  const away = () => s.dialog.classList.toggle('mh-away', header.getBoundingClientRect().bottom < (s.head?.getBoundingClientRect().bottom ?? 0));
  s.dialog.addEventListener('scroll', away, { capture: true, passive: true });
  let view = 'overview';
  // The tabs as last drawn, for a swipe to the one beside.
  let tabKeys = [];
  // (Held at most 6 s from opening: a read that hangs never leaves the page without its tabs.)
  let holdTabs = true;
  setTimeout(() => ((holdTabs = false), paint()), 6_000);
  swipeTabs(s.body, () => ({ list: tabKeys, now: view, go: k => ((view = k), paint(true)) }));
  let statsPart = 'team';
  let standPart = '';
  let data = null;
  // A CPBL game begun whose box score (cpbl.com.tw, read through the proxy) failed: said, not left blank.
  let boxUnread = false;
  let table = null;
  // The game open: a player opened from it (any face, row or name in it)
  // has its numbers in this game too (openPlayer's 本場), told of each refresh.
  const game = { dialog: s.dialog, subs: new Set() };
  Object.defineProperties(game, { e: { get: () => e }, data: { get: () => data } });
  openGame = game;
  s.dialog.addEventListener('close', () => openGame === game && (openGame = null));
  // Each side's injuries from its roster (ESPN's game page leaves some out).
  let hurt = {};
  // A player's number where the box score leaves it out (Kevin McCullar Jr.,
  // a two-way player, numberless under 未上場: Jay, 2026-10-28): his own page's.
  const numbers = {};
  const askedNumber = new Set();
  const numbered = x => (x && !x.jersey && x.id && numbers[x.id] ? { ...x, jersey: numbers[x.id] } : x);
  const fillNumbers = () => {
    const missing = [...new Set([...(data?.players || []).flatMap(p => p.tables.flatMap(tb => tb.rows)), ...(data?.injuries || []).flatMap(t => t.list), ...Object.values(hurt).flat()].filter(x => x?.id && !x.jersey && !askedNumber.has(x.id)).map(x => x.id))].slice(0, 12);
    if (!missing.length) return;
    missing.forEach(id => askedNumber.add(id));
    // (in place: a number beside a name already there.)
    Promise.all(missing.map(id => athlete(e.league, id).then(a => a.jersey && (numbers[id] = a.jersey)).catch(() => null))).then(got => got.some(Boolean) && paint());
  };
  // Who starts, before the game (pregameLineups).
  let lineups = null;
  // A basketball game to come: each side's averages (球員) and roster (陣容), by team id.
  let squads = null;
  // Each side's season leaders (數據領先, its own best in each stat), for 本季數據 head to head.
  let seasonLead = null;
  // CPBL's and TPBL's 近期交手, from their own month lists (espn.mjs asiaMeetings).
  let asiaMeet = null;
  // Polymarket's win probability where ESPN draws none (a game on: again each
  // minute); a game to come, its chance for each side now, where ESPN has no
  // prediction of its own.
  let line = null;
  let lineAt = 0;
  // A soccer competition's season, for each side's form (loaded below).
  let seasonGames = LEAGUES[e.league].espn && LEAGUES[e.league].sport === 'soccer' && e.kind === 'match' ? undefined : null;
  // What's still coming (the win chance cards wait in their shape, never a source standing in for another).
  const wait = { summary: !LEAGUES[e.league].espn, line: false };
  // Every other read the page waits on past the game's own page (who starts,
  // each side's season leaders and who's out, the table, the season's games,
  // the squads): its part holds its place in the shape that's coming from the
  // first drawing until it lands (kit waiting), never a card popping in and
  // pushing what's being read (Jay 2026-11-03: 預計先發 came in after all
  // the rest and moved everything down). A new read goes through later() too
  // (tests/game-page.test.mjs).
  // (Its `asked`: every read the page made, held too while the game's own page is still coming.)
  const coming = Object.assign(new Set(), { asked: new Set() });
  // (A game long over shows no season leaders or table of today's: nothing of theirs held.)
  const pastComing = Object.assign(new Set(), { asked: new Set(['form']) });
  const heldPast = now => (pastComing.clear(), now.has('form') && pastComing.add('form'), pastComing);
  const later = (key, read) => {
    coming.add(key);
    coming.asked.add(key);
    Promise.resolve(read)
      .catch(() => null)
      .finally(() => {
        coming.delete(key);
        paint();
      });
  };
  const loadLine = () => {
    const now = { ...e, status: data?.status || e.status };
    const pre = now.status.state === 'pre';
    // (A soccer game on or over is drawn here, lib/soccerwp.mjs: the market's line only for its odds before the start, where ESPN has none.)
    const soccer = !pre && LEAGUES[e.league].sport === 'soccer' && e.kind === 'match';
    if ((pre ? data?.predict && data.predict.source !== 'espn' : soccer ? data?.predict || line : data?.winProb.length > 3) || Date.now() - lineAt < 60_000) return;
    lineAt = Date.now();
    (pre ? winNow : winLine)(now)
      .then(l => l && (line = l))
      .catch(() => {})
      .finally(() => {
        // in place: the win chance card waits in its shape for it (winCard).
        wait.line = true;
        paint();
      });
  };
  // The game's own page a step behind the day's list (still "End of 4th"
  // there, over here): the list's word kept, never back from 完賽 to the break.
  const behind = sm => (sm && e.status.state === 'post' && sm.status?.state !== 'post' ? { ...sm, status: e.status } : sm);
  // A game over a day and more ago (an earlier season's, from 近期交手): its page
  // that game's alone, never today's injuries, table or season leaders (Jay, 2026-10-21).
  const past = () => (data?.status || e.status).state === 'post' && Date.now() - Date.parse(e.start) > 36 * 3_600_000;
  // (Jay 12-28: a past game's page as full as one on or to come. Of this season, its table and
  // season leaders as they stand, its injury report of that night; of an earlier one, neither.)
  const oldSeason = () => past() && !thisSeason(e, ctx.bounds);
  let headSm = null;
  // Each side's record as it stood before the final (recordNow).
  const seenRecord = {};
  // Each side's finished regular-season games (regularTally), once the game's over.
  const tallies = {};
  const paintHeader = sm => {
    headSm = sm;
    // (A side the game's page has as TBD: the game's, which the bracket has filled: optionsFor.)
    const home = sm?.home && !undecided(sm.home) ? sm.home : e.home;
    const away = sm?.away && !undecided(sm.away) ? sm.away : e.away;
    const st = sm?.status || e.status;
    // The game as the summary has it now: its status, and its last play (a timeout's countdown).
    const atNow = { ...e, status: st, live: sm?.lastPlay ? { ...e.live, lastType: sm.lastPlay.type, lastId: sm.lastPlay.id } : e.live };
    const guestGame = Boolean(e.home.guest || e.away.guest);
    const starting = st.state === 'pre' && onAir({ ...e, status: st });
    const rec = (x, raw) => {
      const r = x.record || raw.record || '';
      if (st.state !== 'post') seenRecord[raw.id] = r;
      const now = recordNow(r, x, String(x.id) === String(home.id) ? away : home, { state: st.state, seasonType: sm?.seasonType, before: seenRecord[raw.id] });
      // Opened after the final, ESPN's still behind: counted from the team's finished games.
      // (Only while it can be: a game over hours ago is in ESPN's count, CATCH_UP_MS.)
      if (st.state === 'post' && sm?.seasonType === 2 && LEAGUES[e.league]?.espn && !(raw.id in tallies) && justOver({ ...e, status: st })) {
        tallies[raw.id] = null;
        regularTally(e.league, raw.id, e.id).then(t => t && ((tallies[raw.id] = t), headSm === sm && header.isConnected && paintHeader(sm)), () => {});
      }
      return caughtUp(now, tallies[raw.id]);
    };
    // (The league's rounds still coming: the header drawn again once they're in, not left without its round.)
    const roundOnly = !stageTag(e, L()) && !seriesText(e) && Boolean(weekOf(e, () => headSm === sm && header.isConnected && paintHeader(sm)));
    // A basketball game on now: each side's timeouts left under its record (the last minutes
    // turn on them, Jay 2026-11-05); ESPN's summary has them, the day's list doesn't.
    const left = x => (Number.isFinite(x.timeouts) ? (L() === 'en' ? `Timeouts ${x.timeouts}` : `暫停剩 ${x.timeouts}`) : '');
    // As a game's own graphics show them (Jay 2026-11-06: dots, fouls and
    // 加罰 on lines of their own were ugly, the two sides' dots not even the
    // same count): one line under each side's record, its timeouts as bars
    // (left bright, used dim; both sides the same slots), then its fouls this
    // period, or 加罰 in their place while it shoots for every foul (as a
    // broadcast's BONUS). Held from the first paint, so the head never grows.
    const slots = Math.min(8, Math.max(0, ...[home, away].map(x => (Number.isFinite(x.timeouts) ? x.timeouts + (Number.isFinite(x.timeoutsUsed) ? x.timeoutsUsed : 0) : 0))));
    const bugLine = x => {
      const en = L() === 'en';
      const n = Number.isFinite(x.timeouts) ? x.timeouts : null;
      const f = x.fouls;
      return el('div', { class: 'mh-bug' }, [
        el('span', { class: 'mh-tos', role: n === null ? null : 'img', 'aria-label': n === null ? null : left(x), title: n === null ? null : left(x) }, Array.from({ length: n === null ? 1 : Math.max(slots, n) }, (_, i) => el('i', { class: `mh-pip${n === null ? ' stand' : i < n ? ' on' : ''}` }))),
        f?.bonus
          ? el('b', { class: 'mh-bonus', title: en ? 'In the bonus: free throws on every foul' : '加罰：對手每次犯規都罰球', text: en ? 'Bonus' : '加罰' })
          : el('small', { class: 'mh-fouls num', text: f ? (en ? `Fouls ${f.now}` : `犯規 ${f.now}`) : '\u00a0' })
      ]);
    };
    const tosLine = st.state === 'in' && LEAGUES[e.league]?.sport === 'basketball' && (!sm || Number.isFinite(home.timeouts) || Number.isFinite(away.timeouts));
    const side = (x, raw) =>
      el('div', { class: 'mh-side' }, [
        el('button', { class: 'mh-team', type: 'button', disabled: !hasTeamPage(e.league) || x.guest || raw.guest || raw.tbd ? true : null, onclick: () => ctx.openTeam(e.league, x.id, x) }, [sideLogo({ ...raw, ...x, logo: x.logo || raw.logo }, e.league, 'lg'), homeName(el('strong', {}, raw.tbd ? sideWords(raw) : [document.createTextNode(raw.short || x.short || x.name)]), e, raw)]),
        rec(x, raw) ? el('small', { text: rec(x, raw) }) : x.guest || raw.guest ? el('small', { text: GUEST_FROM[raw.en || raw.name]?.[L() === 'en' ? 1 : 0] || (L() === 'en' ? 'Guest club' : '表演賽客隊') }) : null,
        // (Its line held from the first paint, the summary not read yet: the header never grows under the reader.)
        tosLine ? bugLine(x) : null,
        // A guest club's game: neither side's follow here (the two sides even), the league side's under the score.
        // (A place still being played for, 費城/邁阿密: no team of its own to follow yet.)
        hasTeamPage(e.league) && !guestGame && !raw.tbd ? followChip(e.league, x, () => paintHeader(sm)) : null
      ]);
    const stage = !roundOnly ? [stageTag(e, L()), seriesText(e)].filter(Boolean).join(' · ') : '';
    const [l, r] = homeFirst(e) ? [[home, e.home], [away, e.away]] : [[away, e.away], [home, e.home]];
    put(mini, [
      sideLogo({ ...l[1], ...l[0], logo: l[0].logo || l[1].logo }, e.league, 'sm'),
      el('span', { text: l[1].short || l[0].short || l[0].name }),
      el('strong', { class: 'num', text: st.state === 'pre' ? timeText(e) : [l, r].map(([x]) => scoreText(x.score)).join(' - ') }),
      el('span', { text: r[1].short || r[0].short || r[0].name }),
      sideLogo({ ...r[1], ...r[0], logo: r[0].logo || r[1].logo }, e.league, 'sm')
    ]);
    const starOn = ctx.isFollowedGame?.(e);
    put(headStar, ctx.isFollowedGame && (starOn || st.state !== 'post') ? el('button', { class: `q-close mh-star${starOn ? ' on' : ''}`, type: 'button', 'aria-pressed': String(starOn), 'aria-label': L() === 'en' ? 'Follow this match' : '追蹤這場比賽', text: starOn ? '★' : '☆', onclick: () => (ctx.toggleFollowGame(e), paintHeader(sm)) }) : null);
    put(
      header,
      el('div', { class: 'mh-row' }, [
        homeFirst(e) ? side(home, e.home) : side(away, e.away),
        el('div', { class: 'mh-mid' }, [
          st.state === 'pre' ? el('strong', { class: 'mh-time', text: timeText(e) }) : el('strong', { class: 'mh-score num', 'data-q-live': st.state === 'in' ? `mh:${e.league}:${e.id}` : null, text: (homeFirst(e) ? [home, away] : [away, home]).map(x => scoreText(x.score)).join(' - ') }),
          // Past its hour, the broadcast on and the game not begun (ESPN's
          // 'pre' until the tip): on air, about to start, as the home card and
          // every row say it (onAir), never 今天 under the start time as if it
          // were hours off (Jay 2026-11-11). The page reads on every beat and
          // turns to the score and clock the moment ESPN starts the game.
          starting ? el('span', { class: 'mh-status in starting', text: L() === 'en' ? 'Starting' : '即將開賽' }) : el('span', { class: `mh-status ${st.state}`, text: st.state === 'pre' ? e.daySpan || dayLabel(localDate(Date.parse(e.start))) : statusText(atNow), ...breakTick(atNow) }),
          // A league's round alone (第 5 輪): under the status, in the room the
          // sides' records and follows leave there, not a row of its own
          // floating between the header and the line score (the owner, 2026-10-17).
          roundOnly ? el('small', { class: 'mh-round', text: roundLabel(e.league, weekOf(e), weekOf(e), L()) }) : null,
          // (A phone on its side: the stage here too, its own row under the head left out.)
          stage ? el('small', { class: 'mh-round mh-stage-mid', text: stage }) : null
        ]),
        homeFirst(e) ? side(away, e.away) : side(home, e.home)
      ]),
      !roundOnly && (stageTag(e, L()) || seriesText(e)) ? stageLine(e) : null,
      gameFollow(e, st, () => paintHeader(sm), guestGame && hasTeamPage(e.league) ? inOrder(e, [away, home]).filter((x, i) => !x.guest && !inOrder(e, [e.away, e.home])[i].guest) : []),
      // On now or about to start: one tap to watch it, at the top.
      watchButton({ ...e, status: st }, 'wide')
    );
    put(top, linescore(sm, e), livePanel(e, sm) || storyPanel(e, sm));
  };
  paintHeader(null);
  // A side not known yet and the bracket not read yet: read, then its two who could take it (Jay 12-13).
  if ((undecided(e.home) || undecided(e.away)) && !e.home.tbd && !e.away.tbd)
    ctx.optionsReady?.(e.league).then(() => {
      const o = ctx.withOptions?.(e);
      if (o && o !== e && s.dialog.isConnected) ((e = o), paintHeader(headSm));
    });
  // A game on (or about to start): the score, the situation and the
  // sections again every 15 seconds while the sheet is open, and at once on
  // coming back to the app. Its own day's page (a cup's default page can be
  // another round).
  // Over, and its own page not there yet (ESPN's summary runs a minute and
  // more behind the score): read on until it has the end, two minutes at
  // most, so the last plays, the box score and the chance are the final's.
  let overAt = 0;
  let pageOver = false;
  const finishing = () => e.status.state === 'post' && !pageOver && Date.now() - (overAt ||= Date.now()) < 120_000;
  const soon = () => e.status.state === 'in' || (e.status.state === 'pre' && Date.parse(e.start) - Date.now() < 15 * 60_000) || finishing();
  const gameDays = () => [...new Set([0, 5].map(h => new Date(Date.parse(e.start) - h * 3_600_000).toISOString().slice(0, 10).replaceAll('-', '')))];
  let busy = false;
  // At each beat the game alone (ESPN's scoreboard/<id>, 2-4 KB; its day's
  // pages when ESPN has it there no more), and its own page (the summary,
  // 15-90 KB: its plays, box score and the rest) only when the game moved (a
  // score, a play, the period or its state, the count) or 15 s on, read again
  // at the next beat while it's behind the game. Both read whole every 3 s,
  // an open game cost one or two megabytes a minute (2026-11-06).
  const SUMMARY_EVERY = 15_000;
  let summaryAt = 0;
  let moved = '';
  const moveOf = x => JSON.stringify([x.status?.state, x.status?.period, x.home?.score, x.away?.score, x.home?.lines, x.away?.lines, x.live ? [x.live.lastId || x.live.lastPlay, x.live.balls, x.live.strikes, x.live.outs, x.live.bases, x.live.events?.length] : null]);
  // (The page as far as the game: its score and its last play the game's.)
  const pageCaughtUp = sm => String(sm?.home?.score ?? '') === String(e.home?.score ?? '') && String(sm?.away?.score ?? '') === String(e.away?.score ?? '') && (!e.live?.lastId || !sm?.lastPlay?.id || sm.lastPlay.id === e.live.lastId);
  const refresh = async () => {
    if (!s.dialog.isConnected) return stop();
    // (A read that never came back holds the beat 20 s at most, never the page for good.)
    if ((busy && Date.now() - busy < 20_000) || document.visibilityState !== 'visible' || !soon()) return;
    busy = Date.now();
    try {
      const espn = Boolean(LEAGUES[e.league].espn);
      const fresh = espn ? (await gameNow(e.league, e.id).catch(() => null)) || (await scoreboard(e.league, gameDays()).catch(() => [])).find(x => x.id === e.id) : (await scoreboard(e.league).catch(() => [])).find(x => x.id === e.id);
      if (fresh) e = ctx.withOptions?.({ ...e, ...fresh }) || { ...e, ...fresh };
      if (espn) {
        const move = moveOf(e);
        if (!data || move !== moved || Date.now() - summaryAt >= SUMMARY_EVERY) {
          const sm = await summary(e.league, e.id).catch(() => null);
          if (sm) {
            summaryAt = Date.now();
            if (pageCaughtUp(sm)) moved = move;
            if (sm.status?.state === 'post' && pageCaughtUp(sm)) pageOver = true;
          }
          data = behind(withNewest(sm || data, e));
          fillNumbers();
        } else data = behind(withNewest(data, e));
      } else if (e.league === 'cpbl' || e.league === 'tpbl') {
        const sm = await asiaGame(e).catch(() => null);
        boxUnread = !sm && !data;
        data = sm || data;
      }
      // Read while a finger took the sheet (or it's closing): drawn at the
      // next beat, not under the drag; never put off for more than a few
      // seconds (a drag whose end the page never heard held it for good).
      if (document.querySelector('dialog.q-sheet.q-dragging, dialog.q-sheet.q-leaving') && Date.now() - (heldAt ||= Date.now()) < 6_000) return;
      heldAt = 0;
      // Each part drawn on its own: one that fails (a play the page can't
      // read) never stops the score and the clock (Jay 2026-11-09: a game's
      // page stuck near the end); the failure goes to the 除錯紀錄.
      for (const draw of [() => paintHeader(data), paint, loadLine]) {
        try {
          draw();
        } catch (error) {
          globalThis.reportError?.(error);
        }
      }
    } finally {
      busy = false;
    }
  };
  let heldAt = 0;
  // (Every dev('sportsGame') seconds: the admin panel's 開發, 5 by default.)
  const stopBeat = everyDev('sportsGame', refresh);
  document.addEventListener('visibilitychange', refresh);
  const stop = () => {
    stopBeat();
    document.removeEventListener('visibilitychange', refresh);
  };
  s.dialog.addEventListener('close', stop);
  // The sections and what's in them drawn once, with the game's own page in
  // (or after 3 s without it): not a tab or two first (排名, its table read
  // sooner), the others popping in and everything moving down.
  // (CPBL's box score, its own page, the same for a game on or over.)
  let ready = !LEAGUES[e.league].espn && !(e.league === 'cpbl' && e.status.state !== 'pre');
  let shown = false;
  // 過程 drawn once for the game's data as it is (an NBA game's 500-odd rows):
  // a tab tapped back to it puts the same list back, drawn again only when the data changes.
  let playsKept = null;
  // (Its rows by what they show, kept across a live game's refreshes: playsNav.)
  const playsKeep = { rows: new Map(), shown: null };
  // 季後賽 (a playoff game): the league's bracket, read when first shown and
  // drawn again at every live refresh after (the game's score and inning on
  // its card, a series won), changed in place on the map already there;
  // undefined before, null while it's first read, false when there's none.
  // (The same for an NBA Cup game's NBA 盃: the whole cup, its six groups and
  // the knockout, a group-play game's too: Jay, 2026-10-30.)
  const poViews = new Map();
  const playoffsNode = (key, tab, load = () => ctx.playoffsOf(key)) => {
    const po = poViews.get(key) || poViews.set(key, { view: undefined, busy: false }).get(key);
    if (po.view === undefined) {
      po.view = null;
      load()
        .then(n => (po.view = n || false))
        .catch(() => (po.view = false))
        // in place: its own tab, a spinner there till then.
        .finally(() => paint());
    } else if (po.view && !po.busy) {
      po.busy = true;
      load()
        .then(n => n && (po.view = po.view.__patch ? po.view.__patch(n) : n))
        .catch(() => {})
        .finally(() => (po.busy = false));
    }
    // On the page already: the same stack kept (built anew, the bracket was
    // taken out and put back each refresh: its fade played again, a flash
    // every few seconds, and its swipe went back to the first round).
    const shownStack = content.firstElementChild;
    if (po.view && po.view.parentNode === shownStack && shownStack?.dataset.view === tab) return shownStack;
    return el('div', { class: 'stack' }, [po.view || spinner()]);
  };
  const poViewOf = key => poViews.get(key)?.view;
  const settle = () => {
    if (ready) return;
    ready = true;
    paintHeader(data);
    paint();
  };
  setTimeout(settle, 3_000);
  // Background reads can replace whole sections. Keep the sheet's own
  // offset, including near its end. A user-selected tab draws immediately.
  const paint = (now = false) => {
    if (now) return paintNow();
    stillThen(() => {
      if (s.dialog.open) kitUI.preserveScrollPosition(s.dialog, paintNow);
    });
  };
  const paintNow = () => {
    if (data?.kits && Object.keys(data.kits).length) gameKits.set(`${e.league}|${e.id}`, data.kits);
    if (!ready) return;

    if (!shown) {
      shown = true;
      sections.classList.add('fade-in');
      content.classList.add('fade-in');
    }
    const tabs = [['overview', T('overview')]];
    // 數據: the game's numbers, 球隊 (each side's, once it's begun: before
    // it ESPN's are a stray season total or two, 助攻 4–3) and 球員 (the box
    // score; before the start the season's, seasonPlayers, never a box of
    // blanks), one switch between them: every page's 數據 is its numbers
    // (Jay 2026-10-30).
    const before = (data?.status || e.status).state === 'pre';
    const season = before ? seasonPlayers(data, squads) : [];
    const teamNums = !before && teamStatRows(data?.teamStats, LEAGUES[e.league]?.sport, L()).length > 0;
    const playerNums = before ? season.length > 0 : Boolean(data?.players.some(p => p.tables.some(tb => tb.rows.length)));
    if (teamNums || playerNums) tabs.push(['stats', T('stats')]);
    const part = teamNums && playerNums ? statsPart : teamNums ? 'team' : 'players';
    if (data?.plays.length || data?.keyEvents.length || data?.commentary?.length) tabs.push(['plays', T('plays')]);
    // 陣容: soccer's line-ups; basketball's from its box score (先發, 替補, 未上場 and why: a player who didn't play is left off 球員); baseball's active roster; before the start, each side's squad.
    if (data?.rosters.some(r => r.players.length) || Object.keys(data?.squads || {}).length || (LEAGUES[e.league]?.sport === 'basketball' && data?.players.some(p => p.tables[0]?.rows.length)) || ((before || LEAGUES[e.league]?.sport === 'football') && squads && Object.values(squads).some(x => x.roster.length))) tabs.push(['lineups', T('lineups')]);
    // The table only once it has a game in it (a preseason's is all zeros in the feed's order).
    const shownTable = oldSeason() ? [] : table?.length ? table : data?.table.length ? [{ rows: data.table.map(r => ({ id: r.id, stats: r.stats })) }] : [];
    // 排名: the league's table, the playoffs' bracket (a series, a knockout
    // tie: 季後賽, a cup's 淘汰賽) and the NBA Cup's (group play or knockout),
    // chips inside the one tab as every page has its 排名 (Jay 2026-10-30);
    // a playoff or cup game opens on its own bracket.
    const playoff = Boolean(e.round && ctx.hasBracket?.(e.league) && ctx.playoffsOf);
    const cup = e.league === 'nba' && /nba cup|emirates cup|in-season tournament/i.test(e.note || '') && ctx.hasBracket?.('nbacup');
    const en = L() === 'en';
    const stands = [
      playoff && poViewOf(e.league) !== false ? ['playoffs', LEAGUES[e.league]?.cup ? (en ? 'Knockouts' : '淘汰賽') : en ? 'Playoffs' : '季後賽'] : null,
      cup && poViewOf('nbacup') !== false ? ['cup', en ? 'NBA Cup' : 'NBA 盃'] : null,
      shownTable.some(tableStarted) ? ['table', en ? 'Table' : LEAGUES[e.league]?.cup ? '積分榜' : '聯盟排名'] : null
    ].filter(Boolean);
    if (stands.length) tabs.push(['table', T('table')]);
    if (!stands.some(([k]) => k === standPart)) standPart = stands[0]?.[0] || 'table';
    if (view === 'table' && !stands.length) view = 'overview';
    put(subBox, view === 'stats' && teamNums && playerNums ? segmented([['team', en ? 'Teams' : '球隊'], ['players', en ? 'Players' : '球員']], statsPart, v => ((statsPart = v), paint(true)), 'match-part') : view === 'table' && stands.length > 1 ? segmented(stands, standPart, v => ((standPart = v), paint(true)), 'match-part') : null);
    // The same row of tabs before, during and after (two of them or six).
    // (One tab so far, with 數據 or 排名's read still coming: the row's place held, not the page pushed down when it comes.)
    // (Nor a row of two with 數據 and 陣容 still coming in each side's
    // squad, 排名 in the table: held in its shape till they land, then drawn
    // once whole, never tabs filling in in front of you: Jay 2026-11-18.)
    const has = k => tabs.some(([x]) => x === k);
    const held = holdTabs && ((coming.has('squads') && !(has('stats') && has('lineups'))) || (coming.has('table') && !has('table')));
    tabKeys = tabs.length > 1 && !held ? tabs.map(([k]) => k) : [];
    put(sections, held ? tabsWaiting() : tabs.length > 1 ? segmented(tabs, view, v => ((view = v), paint(true)), '', { seg: true }) : null);
    top.hidden = view !== 'overview';
    const over = (data?.status || e.status).state === 'post';
    // (A game over a day and more ago: ESPN's injuries are today's, not that
    // night's, so none. Just over: who was out hurt stays, with who sat out, 未上場: Jay, 2026-10-28.)
    const shownView = view === 'stats' && part === 'players' ? 'players' : view === 'table' ? standPart : view;
    const fresh = () => matchSection(shownView, data && { ...data, players: data.players.map(p => ({ ...p, tables: p.tables.map(tb => ({ ...tb, rows: tb.rows.map(numbered) })) })), table: oldSeason() ? [] : data.table, injuries: (past() ? pastInjuries(data.injuries, data, e.start) : withoutPlayed(mergeInjuries(data.injuries, hurt), data)).map(t => ({ ...t, list: t.list.map(numbered) })), lineups, seasonPlayers: season, courtSquads: before || LEAGUES[e.league]?.sport === 'football' ? squads : null, seasonGames, seasonLead: oldSeason() ? null : seasonLead }, e, oldSeason() ? null : table, { line, wait, cup: cupGroup, coming: oldSeason() ? heldPast(coming) : coming, met: asiaMeet, plays: Object.assign(playsKeep, { shown: view === 'plays' ? content.firstElementChild : null }) });
    const keep = view === 'plays' && playsKept?.data === data && playsKept.lang === L() && playsKept.over === over ? playsKept.node : null;
    const next = shownView === 'playoffs' ? playoffsNode(e.league, shownView) : shownView === 'cup' ? playoffsNode('nbacup', shownView, () => ctx.playoffsOf('nbacup', e)) : keep || fresh();
    // 概況: the line score and the game's moment are its flow's first card,
    // dealt with the rest (Jay 2026-11-06, an iPad: beside 最新 the line
    // score left half the row empty above the cards); on a phone, one
    // column, first as before. Any other view: back in their own place, hidden.
    // The same view again (a live refresh): its cards changed inside the
    // stack already there, so a card kept from the last drawing (the win
    // chance chart, a finger on it) never leaves the page.
    const was = content.firstElementChild;
    const again = was !== next && was?.classList.contains('stack') && next?.classList?.contains('stack') && was.dataset.view === shownView && content.childElementCount === 1 && !keep;
    // (Drawn again: the header stays where it is in the stack, first, never
    // moved into the new drawing first: the stack on the page and the new one
    // no longer lined up, and every card was taken out and put back, Jay 12-18.)
    const lead = view === 'overview' && next?.classList?.contains('q-flow');
    if (lead && !again) next.prepend(top);
    else if (!lead && top.nextElementSibling !== content) content.before(top);
    // (A kept card comes as a stand-in, __keep: the card itself never put in the new stack.)
    if (was === next) {
      // (過程 kept: already on the page.)
    } else if (again) put(was, ...(lead ? [top] : []), ...[...next.childNodes].map(n => n.__keep || n));
    else put(content, next);
    if (content.firstElementChild?.classList.contains('stack')) content.firstElementChild.dataset.view = shownView;
    // (What's on the page now: a live refresh's rows go into the list already there.)
    if (view === 'plays' && !keep && content.firstElementChild) playsKept = { data, lang: L(), over, node: content.firstElementChild };
    if (boxUnread && view === 'overview' && e.status.state !== 'pre') content.append(el('p', { class: 'muted box-unread', text: T('boxUnread') }));
    for (const f of game.subs) f();
  };
  // A soccer competition's season (the pack 第 N 輪 already reads): each
  // side's form in it for 兩隊比較. Null elsewhere (ESPN's last five are the
  // league's own there); undefined while it's coming, the row held till then.
  if (seasonGames === undefined)
    later(
      'form',
      seasonEvents(e.league)
        .catch(() => null)
        .then(list => (seasonGames = list))
    );
  // An NBA Cup group game: its group on 概況 (ctx.cupGroupOf), under 兩隊比較.
  let cupGroup = null;
  if (isGroupPlay(e) && ctx.cupGroupOf) later('cup', ctx.cupGroupOf(e).then(g => (cupGroup = g)));
  // The league's table: both sides' places, and the Table section.
  if (hasStandings(e.league))
    later(
      'table',
      standings(e.league).then(groups => {
        table = groups;
        // A cup with groups: the game's group in the header (C 級第 2 組).
        const g = LEAGUES[e.league].cup && (groups || []).length > 1 ? groups.find(x => x.rows.some(r => r.id === String(e.home.id)) && x.rows.some(r => r.id === String(e.away.id))) : null;
        if (g && !e.group) {
          e = { ...e, group: g.name };
          paintHeader(data);
        }
      })
    );
  // A league ESPN doesn't cover (CPBL): the table counted from its own season.
  else if (LEAGUES[e.league].asia && e.kind === 'match')
    later(
      'table',
      ownTeam(e.league, e.home.id, e.home).then(([, , groups]) => {
        if (groups) table = groups;
      })
    );
  if (LEAGUES[e.league].asia && e.kind === 'match' && e.home?.id && e.away?.id && !e.home.tbd && !e.away.tbd)
    later('meetings', asiaMeetings(e.league, e.home.id, e.away.id, Date.parse(e.start) || Date.now()).then(m => (asiaMeet = m)));
  if (!LEAGUES[e.league].espn) {
    paint();
    loadLine();
    // CPBL's box score, the league's own: the line score, 數據, 球員 and 過程.
    // (TPBL's the same, its site's: quarters, players and team numbers as an NBA game's.)
    if ((e.league === 'cpbl' || e.league === 'tpbl') && e.status.state !== 'pre')
      asiaGame(e)
        .catch(() => null)
        .then(sm => {
          boxUnread = !sm && !data;
          if (sm) data = sm;
          // in place: the first drawing waits for it (settle, up to 3 s), as for ESPN's own page.
          if (!ready) return settle();
          if (sm) paintHeader(data);
          paint();
        });
    return;
  }
  // A game to come: who starts (lib/lineups.mjs), again each minute while
  // the sheet is open, until it starts (an NBA five comes 30 minutes before).
  // (The first read holds the card's place; each minute's after changes it in place.)
  let lineupTimer = 0;
  const stopLineups = () => clearInterval(lineupTimer);
  const loadLineups = () => {
    if (!s.dialog.isConnected || (data?.status || e.status).state !== 'pre') return stopLineups();
    // (Hidden, the phone's other app or Orbit's other tab: nothing asked till it's back.)
    if (document.visibilityState === 'hidden') return;
    pregameLineups(e)
      .then(l => {
        if (JSON.stringify(l) === JSON.stringify(lineups)) return;
        lineups = l;
        // in place: the card already on the page, held from the first drawing.
        paint();
      })
      .catch(() => {});
  };
  if (asksLineups(e)) later('lineups', pregameLineups(e).then(l => (lineups = l)));
  lineupTimer = setInterval(loadLineups, 60_000);
  s.dialog.addEventListener('close', stopLineups);
  {
    const l = LEAGUES[e.league];
    if (e.kind === 'match' && l?.espn && l.sport !== 'racing' && hasLeaders(l.sport, l.espn) && e.away?.id && e.home?.id)
      later(
        'season',
        Promise.all([e.away, e.home].map(x => (x.tbd ? null : teamLeaders(e.league, x.id, { name: x.en || x.name, en: x.en, short: x.short }).catch(() => null)))).then(([a, h]) => {
          if (a && h) seasonLead = { a, h };
        })
      );
  }
  // A game to come: each side's roster (陣容 before the line-ups are out),
  // a basketball side's with its averages too (球員). Baseball's whole
  // active roster comes with MLB's box score.
  const sportOf = LEAGUES[e.league].sport;
  // (The NFL's, on and over too: its box score has no line-ups; its roster is its 陣容, Jay 12-01.)
  if (e.kind === 'match' && (e.status.state === 'pre' || sportOf === 'football') && sportOf !== 'baseball' && LEAGUES[e.league].espn && e.away?.id && e.home?.id)
    later(
      'squads',
      Promise.all([e.away, e.home].map(x => Promise.all([sportOf === 'basketball' ? seasonAverages(e.league, x.id).catch(() => null) : null, (x.tbd ? [] : roster(e.league, x.id).catch(() => [])), sportOf === 'basketball' ? leagueAverages(e.league).catch(() => new Map()) : null]).then(([avg, list, all]) => [String(x.id), { avg: sportOf === 'basketball' ? rosterAverages(avg, list.flatMap(g => g.players), all) : null, roster: list.flatMap(g => g.players), groups: list }]))).then(got => {
        squads = Object.fromEntries(got);
      })
    );
  // A game to come, on or just over: who's out, from each team's roster too (soccer's rosters say nothing of it).
  if (e.kind === 'match' && !(e.status.state === 'post' && Date.now() - Date.parse(e.start) > 36 * 3_600_000) && LEAGUES[e.league].sport !== 'soccer')
    // (With the league's report, the same the team's page reads: each one's why and when back.)
    later(
      'injuries',
      Promise.all([leagueInjuries(e.league).catch(() => ({})), ...[e.away, e.home].map(x => (x?.id && !x.tbd ? teamInjuries(e.league, x.id).then(list => [x.id, list]).catch(() => null) : null))]).then(([report, ...got]) => {
        hurt = Object.fromEntries(got.filter(Boolean).map(([id, list]) => [id, list.map(x => ({ ...x, ...whyOf(report?.[String(id)], x) }))]));
        for (const id of [e.away?.id, e.home?.id].map(String)) for (const x of report?.[id] || []) if (!hurt[id]?.some(y => (x.id && y.id === x.id) || y.name === x.name)) (hurt[id] ||= []).push(x);
        fillNumbers();
      })
    );
  try {
    // (A game drawn but not yet scheduled, playoffs.mjs's `tbd`: nothing of it to read yet, its page
    // an empty one's, so its tabs (陣容 from the rosters) draw as any game's; Jay 12-01, 陣容 showed 概況.)
    data = e.tbd ? { ...parseSummary({}, e.league), status: e.status } : behind(await summary(e.league, e.id));
    // (Its own ESPN page behind the game (still TBD there, a game drawn from the bracket none at all) while
    // the sides are known: their last meetings from a club's schedules, 近期交手 as any game's has it;
    // Jay 12-13, the MLS final had none. Read before the page is drawn: no card popping in.)
    if (data && knownSides(e) && (e.tbd || [data.home, data.away].some(undecided)) && !data.series?.some(x => x.h2h?.n)) {
      const met = await meetingsOf(e.league, e.home.id, e.away.id, Date.parse(e.start) || Date.now()).catch(() => null);
      if (met) data = { ...data, series: [met, ...(data.series || [])] };
    }
    // (Opened over, its page over too: nothing more to read.)
    if (data?.status?.state === 'post' && e.status.state === 'post') pageOver = true;
  } catch {}
  fillNumbers();
  wait.summary = true;
  if (ready) {
    paintHeader(data);
    paint();
  } else settle();
  loadLine();
}

// One player's why and when back from the league's report (by id, else name).
function whyOf(list, x) {
  const r = (list || []).find(y => (x.id && y.id === x.id) || y.name === x.name);
  // (The report's word too: its 回歸待定 / 本季報銷 is read from it, the date alone said Saturday.)
  return r ? { what: x.what || r.what || '', back: x.back || r.back || '', comment: x.comment || r.comment || '' } : {};
}

// Basketball: each side's top scorer (the face, then who and their line, the team fouls), live or over.
// One side a row, the card's whole width (Jay 2026-11-03: two side by side cut
// "Gilgeous-Alexa…"): the team, the name whole, then the line and the team fouls.
function topScorers(e, sm) {
  if (!sm?.players?.length) return null;
  const en = L() === 'en';
    const top = id => {
      const tb = sm.players.find(p => p.team === id)?.tables[0];
      const i = tb?.labels.indexOf('PTS') ?? -1;
      if (!tb || i < 0) return null;
      const reb = tb.labels.indexOf('REB');
      const ast = tb.labels.indexOf('AST');
      const best = [...tb.rows].sort((a, b) => Number(b.stats[i] || 0) - Number(a.stats[i] || 0))[0];
      return best ? { id: best.id, name: best.name, headshot: best.headshot || null, line: [`${best.stats[i]}${en ? ' pts' : '分'}`, reb >= 0 ? `${best.stats[reb]}${en ? ' reb' : '籃板'}` : '', ast >= 0 ? `${best.stats[ast]}${en ? ' ast' : '助攻'}` : ''].filter(Boolean).join(' ') } : null;
    };
    const fouls = sm.teamStats.find(s => s.key === 'fouls');
    // Each side's top scorer as baseball shows batter and pitcher: the face, then who and their line.
    const person = id => {
      const t = top(id);
      const name = sm.byId[id]?.short || sm.byId[id]?.name || '';
      const f = fouls ? (id === e.away.id ? fouls.away : fouls.home) : '';
      return lpPerson(e.league, t && { id: t.id, name: t.name }, [t ? personPic({ id: t.id, name: t.name, headshot: t.headshot }, e.league, 'md round') : null, el('p', {}, [el('small', {}, [teamTag(sm.byId[id] || [e.away, e.home].find(t => t.id === id), `${name} · ${en ? 'top scorer' : '得分王'}`, e.league, { tap: false })]), t?.name ? fitName(el('strong', { class: 'lp-name' }), t.name, t.name) : el('strong', { text: '–' }), t?.line || f !== '' ? el('small', { class: 'num lp-line', text: [t?.line, f !== '' ? `${en ? 'Team fouls' : '全隊犯規'} ${f}` : ''].filter(Boolean).join(' · ') }) : null])]);
    };
  return el('div', { class: 'lp-who lp-bb' }, inOrder(e, [e.away, e.home]).map(t => person(t.id)));
}
// A basketball game on now at a glance (lib/plays.mjs liveState): the run on
// now (湖人 9-0 攻勢), a side with no field goal for three minutes, how
// often the lead changed hands, a player one foul from out. Each in its
// side's colour; none, nothing.
function liveChips(e, sm) {
  const en = L() === 'en';
  const now = liveState(sm.feed, e.home.id, e.away.id);
  const tint = tintOf(e);
  const sideOf = id => (String(id) === String(e.home.id) ? 'home' : 'away');
  const short = id => sm.byId[id]?.short || sm.byId[id]?.name || (sideOf(id) === 'home' ? e.home : e.away).short || '';
  const chip = (text, id = null) => el('span', { class: `wp-gain lp-chip${id ? ` ${sideOf(id)}` : ''}`, style: id && tint[sideOf(id)] ? `--side:${tint[sideOf(id)]}` : null, text });
  const chips = [];
  if (now.run) chips.push(chip(en ? `${short(now.run.team)} ${now.run.mine}-${now.run.theirs} run` : `${short(now.run.team)} ${now.run.mine}-${now.run.theirs} 攻勢`, now.run.team));
  if (now.drought) chips.push(chip(en ? `${short(now.drought.team)} no FG ${mmss(now.drought.secs)}` : `${short(now.drought.team)} ${mmss(now.drought.secs)} 未投進`, now.drought.team));
  // (Six fouls and out in the NBA: five is one from it.)
  for (const t of sm.players || []) {
    const tb = t.tables?.[0];
    const i = tb?.labels.indexOf('PF') ?? -1;
    if (i < 0) continue;
    for (const r of tb.rows) {
      const pf = Number(r.stats[i]);
      if (pf >= 5 && chips.length < 3) chips.push(chip(pf >= 6 ? (en ? `${r.name} fouled out` : `${r.name} 犯滿`) : en ? `${r.name} ${pf} fouls` : `${r.name} ${pf} 犯`, t.team));
    }
  }
  if (now.changes >= 3 && chips.length < 3) chips.push(chip(en ? `${now.changes} lead changes` : `領先易手 ${now.changes} 次`));
  return chips.length ? el('div', { class: 'lp-now' }, chips) : null;
}
// The situation of a game on now, by sport: the bases, count and outs, and
// who bats against whom; the goals and red cards by minute; and the last play.
function livePanel(e, sm = null) {
  const lv = e.live || {};
  if (e.status.state !== 'in') return null;
  const sport = LEAGUES[e.league]?.sport;
  const en = L() === 'en';
  const rows = [];
  // Basketball, from the box score as it stands (read every 15 seconds):
  // each side's top scorer now, the team fouls, then the last plays.
  if (sport === 'basketball' && sm) {
    rows.push(topScorers(e, sm));
    rows.push(liveChips(e, sm));
    // (Read by stoppage, plays.mjs: a free-throw trip one row; the changes left out of these four.)
    const last = foldPlays(sm.feed.slice(-24)).filter(p => !p.subs && !isSub(p)).slice(-4).reverse();
    if (last.length) {
      const nameOf = id => sm.byId[id]?.short || sm.byId[id]?.name || '';
      rows.push(el('small', { class: 'lp-feed-h', text: en ? 'Latest' : '最新' }));
      rows.push(
        el(
          'ol',
          { class: 'lp-feed' },
          last.map(p => el('li', { class: p.scoring ? 'scoring' : '' }, [el('span', { class: 'num play-when', text: p.clock }), playLine(e.league, p, sm.byId[p.team] || nameOf(p.team)), p.scoring ? el('strong', { class: 'num', text: inOrder(e, [p.away, p.home]).join('-') }) : null]))
        )
      );
    }
    // Faded in once, as it takes its shape's place; the 15-second refreshes draw it straight.
    const fade = !e.panelShown;
    e.panelShown = true;
    return el('div', { class: `live-panel${fade ? ' fade-in' : ''}` }, rows);
  }
  // Basketball before the box score is in: the panel itself in its shape (kit
  // waiting): each side's team as it is, a face, a name and its line, 最新 and
  // its four plays shimmering where they'll be, so nothing moves when it comes
  // (Jay 2026-11-06: the grey bars looked bad).
  if (sport === 'basketball' && !sm) {
    const shape = el('div', { class: 'live-panel lp-held' }, [
      el('div', { class: 'lp-who lp-bb' }, inOrder(e, [e.away, e.home]).map(t => el('div', { class: 'lp-person' }, [personPic({ stand: true }, e.league, 'md round'), el('p', {}, [el('small', { class: 'lp-team' }, [teamTag(t, `${t.short || t.name} · ${en ? 'top scorer' : '得分王'}`, e.league, { tap: false })]), el('strong', { class: 'lp-name', text: '口口口口口' }), el('small', { class: 'num lp-line', text: en ? '00 pts 0 reb 0 ast · fouls 0' : '00分 0籃板 0助攻 · 全隊犯規 0' })])]))),
      el('small', { class: 'lp-feed-h', text: en ? 'Latest' : '最新' }),
      el('ol', { class: 'lp-feed' }, [0, 1, 2, 3].map(() => el('li', {}, [el('span', { class: 'num play-when', text: '0.0' }), el('span', { class: 'play-text has-face' }, [el('span', { class: 'play-face' }, [personPic({ stand: true }, e.league, 'xs round')]), el('span', { class: 'play-words' }, [el('span', { class: 'play-main play-who', text: '口口口口口' }), el('span', { class: 'play-line' }, [el('span', { class: 'play-what', text: '口口口口口口' })])])])])))
    ]);
    kitUI.waiting(shape, { keep: '.lp-team, .lp-feed-h' });
    return shape;
  }
  if (!e.live) return null;
  if (sport === 'baseball' && lv.bases) {
    rows.push(
      el('div', { class: 'lp-baseball' }, [
        diamond(lv.bases, null, true),
        el('div', { class: 'lp-count' }, [
          el('span', {}, [el('small', { text: 'B' }), dots(lv.balls, 4, 'ball')]),
          el('span', {}, [el('small', { text: 'S' }), dots(lv.strikes, 3, 'strike')]),
          el('span', {}, [el('small', { text: 'O' }), dots(lv.outs, 3, 'out')])
        ]),
        el('div', { class: 'lp-who' }, [
          lv.batter ? lpPerson(e.league, lv.batterWho, [lv.batterWho ? personPic({ ...lv.batterWho, en: lv.batterWho.name }, e.league, 'md round') : null, el('p', {}, [el('small', { text: T('batter') }), el('strong', { text: lv.batter })])]) : null,
          lv.pitcher ? lpPerson(e.league, lv.pitcherWho, [lv.pitcherWho ? personPic({ ...lv.pitcherWho, en: lv.pitcherWho.name }, e.league, 'md round') : null, el('p', {}, [el('small', { text: T('pitcher') }), el('strong', { text: lv.pitcher })])]) : null
        ])
      ])
    );
  }
  // Football: the game's own page's goals (each with how it went in) once it's read, else the scoreboard's.
  const told = sport === 'soccer' ? storyRows(e, sm) : null;
  if (told) rows.push(told);
  else if (lv.events?.length) rows.push(goalTimeline(e, lv.events));
  // Baseball's scoring so far, as a game over shows it.
  if (sport === 'baseball') {
    const scored = storyRows(e, sm);
    if (scored) rows.push(scored);
  }
  if (lv.lastPlay) {
    // ESPN writes it in English: in Chinese once translated (kept 30 days per line).
    // A pitch ("Strike 2 Foul") in fixed words; anything else translated.
    // (An NFL play in its own words, moments.mjs footballPlayZh: Jay 12-01, the machine's read badly.)
    const pitch = en ? null : LEAGUES[e.league]?.sport === 'football' ? footballPlayZh(lv.lastPlay) : pitchZh(lv.lastPlay);
    const text = document.createTextNode(pitch || lv.lastPlay);
    if (!en && !pitch) translate(lv.lastPlay).then(zh => zh && (text.textContent = zh)).catch(() => {});
    rows.push(el('p', { class: 'lp-last' }, [el('small', { text: T('lastPlay') }), text]));
  }
  return rows.length ? el('div', { class: 'live-panel' }, rows) : null;
}
// A football game's goals and red cards as a match centre lists them, each
// face and name a tap to the player's page.
export function goalTimeline(e, events) {
  const en = L() === 'en';
  const mins = x => {
    const [a, b] = String(x.minute || '').replace(/'/g, '').split('+').map(Number);
    return (a || 0) + (b || 0) / 100;
  };
  const side = x => (x.team === String(e.home.id) ? 'home' : 'away');
  // One full-width line a goal, in time order (two columns left half the
  // card empty and cut the names short): the minute, the scorer's face, the
  // name whole with the team (and PK, or the defender's own goal) under it,
  // and the score it made, the scoring side's number bold. A red card the same, no score.
  const score = { home: 0, away: 0 };
  // (The cards' order, as the score above.)
  const order = inOrder(e, ['away', 'home']);
  return el(
    'ol',
    { class: 'lp-goals' },
    [...events]
      .sort((a, b) => mins(a) - mins(b))
      .map(x => {
        const s = side(x);
        const team = e[s];
        const red = x.kind === 'red';
        if (!red) score[s] += 1;
        const p = x.person || { name: x.who };
        // An own goal: the team it counted for (the defender's face alone read as his goal), his small head under its badge, named under it.
        // (Its row a tap to the defender, as any scorer's: Jay 2026-11-06, the badge with his small head under it.)
        const pic = x.kind === 'own' ? el('span', { class: 'wp-pair og' }, [logo(team.logo, team.name, 'sm'), p.name ? personPic({ ...p, en: p.name }, e.league, 'sm round') : null].filter(Boolean)) : personPic({ ...p, en: p.name }, e.league, 'sm round');
        const tag = x.kind === 'pen' ? (en ? 'Penalty' : '點球') : x.kind === 'own' ? (en ? 'own goal' : '烏龍球') : red ? (en ? 'Red card' : '紅牌') : '';
        const can = p.id && LEAGUES[e.league]?.espn && /^\d+$/.test(String(p.id));
        const who = [
          pic,
          el('span', { class: 'lg-text' }, [
            el('span', { class: 'lg-name' }, [document.createTextNode(x.kind === 'own' ? team.short || team.name : x.who || p.name || ''), red ? el('i', { class: 'lg-red', 'aria-hidden': 'true' }) : null]),
            // The team's badge and who set it up (the team's name when no one did); how it
            // went in on its own line (the foot or the head, where from, the corner), each one line.
            // (An assist by a player: their face and name, a tap to their page.)
            x.helpers?.length ? helpersLine(e.league, x.helpers) : fitLine(el('small', { class: 'lg-sub' }, [x.kind === 'own' ? el('span', { text: [x.who || p.name, tag].filter(Boolean).join(' ') }) : teamTag(team, x.how?.help || [team.short || team.name, x.how?.shot ? '' : tag].filter(Boolean).join(' · '), e.league, { tap: false })])),
            x.how?.shot ? fitLine(el('small', { class: 'lg-how', text: x.how.shot })) : null
          ])
        ];
        return el('li', { class: `lg-${s}${red ? ' lg-card' : ''}` }, [
          el('span', { class: 'lg-min num', text: x.minute }),
          can ? el('button', { class: 'lg-who tap', type: 'button', 'aria-label': p.name || '', onclick: ev => (ev.stopPropagation(), ctx.openPlayer(e.league, String(p.id), { name: p.name, logo: p.headshot })) }, who) : el('span', { class: 'lg-who' }, who),
          red ? el('span') : el('span', { class: 'lg-score num' }, order.flatMap((k, i) => [i ? document.createTextNode('–') : null, el('b', { class: k === s ? 'on' : '', text: String(score[k]) })]).filter(Boolean))
        ]);
      })
  );
}
// Who set it up, as every player shown is: a face and the name, a tap to
// their page (the owner, 2026-10-18), then 助攻.
function assistTag(league, pic, name, role = 'assist') {
  const en = L() === 'en';
  // (Football's passer: 傳球, not 助攻.)
  const pass = role === 'pass';
  const body = [personPic({ ...pic, en: pic.name }, league, 'xs round'), el('span', { text: en ? `${pass ? 'pass' : 'assist'} ${name}` : `${name} ${pass ? '傳球' : '助攻'}` })];
  const can = pic?.id && LEAGUES[league]?.espn && /^\d+$/.test(String(pic.id));
  return can ? el('button', { class: 'lg-assist tap', type: 'button', 'aria-label': pic.name || name, onclick: ev => (ev.stopPropagation(), ctx.openPlayer(league, String(pic.id), { name: pic.name, logo: pic.headshot })) }, body) : el('span', { class: 'lg-assist' }, body);
}
// Who helped on a play (a goal's assist, a basket's), each a face and a name.
// A play said "S. Gilgeous-Alexander 跳投不進": who (Latin letters) and what (Chinese), to draw on two lines.
const PLAY_WHO = /^([A-Z][\p{Script=Latin}\p{M}'.\-\u00a0 ]*[\p{Script=Latin}.])\s+(\p{Script=Han}.*)$/u;
const helpersLine = (league, helpers) => (helpers?.length ? fitLine(el('span', { class: 'lg-sub lg-help' }, helpers.slice(0, 2).map(h => assistTag(league, h.pic, h.name, h.role)))) : null);
// How a game went, under its scoreboard, the same live and over (the
// owner, 2026-10-18: a game on had its goals there, one over had nothing):
// football's goals and red cards, each with how it went in and who set it
// up; baseball's scoring plays (the inning, the batter, what he did, the
// RBIs); basketball's top scorer on each side and its deciding stretch;
// each with the score after it. From the game's own page (sm); a game on
// gets its situation above it (livePanel).
export function storyRows(e, sm) {
  const sport = LEAGUES[e.league]?.sport;
  if (!sm) return null;
  const en = L() === 'en';
  if (sport === 'soccer') {
    // Each goal's commentary line (the same minute and scorer) for how it went in.
    const lines = (sm.commentary || []).filter(c => c.scoring);
    const lineOf = k => lines.find(c => c.clock === k.clock && (!k.who || !c.who || c.who === k.who)) || lines.find(c => c.clock === k.clock);
    const events = (sm.keyEvents || [])
      .filter(k => k.scoring || /red-card/.test(k.type || ''))
      .map(k => ({ kind: /red-card/.test(k.type) ? 'red' : /own-goal/.test(k.type) ? 'own' : /penalty/.test(k.type) ? 'pen' : 'goal', minute: k.clock, team: k.team, who: k.who, person: k.pic, how: k.scoring ? goalHowParts(lineOf(k)?.text || k.text, k.type, en) : null, helpers: k.scoring ? lineOf(k)?.helpers || k.helpers || null : null }));
    return events.length ? goalTimeline(e, events) : null;
  }
  // Basketball, a game of a hundred baskets: its deciding stretch, if it had
  // one (one possession in the last two minutes of the fourth or an overtime): each
  // basket from there, how it went in (a three, a layup, a dunk, who
  // assisted), the score after it.
  const secs = c => {
    const [m, x] = String(c || '').split(':');
    return x == null ? Number(m) || 0 : Number(m) * 60 + (Number(x) || 0);
  };
  const plays = sport === 'basketball' ? clutchPlays(foldPlays(sm.feed || []), secs, (sm.status || e.status)?.state === 'post') : (sm.plays || []).filter(p => p.team && p.home != null && p.away != null);
  if (!plays.length) return null;
  const sideOf = p => (p.team === String(e.home.id) ? 'home' : 'away');
  // (A clock's period over its time, each on its line: the minute's column is narrow.)
  const when = p => (sport === 'baseball' ? (en ? `${/^bot/i.test(p.periodType) ? 'Bot' : 'Top'} ${p.periodNum}` : `${p.periodNum}局${/^bot/i.test(p.periodType) ? '下' : '上'}`) : [periodName(sport, p.periodNum, en), p.clock].filter(Boolean));
  return el(
    'ol',
    { class: 'lp-goals lp-scoring' },
    plays.map(p => {
      const s2 = sideOf(p);
      const team = e[s2];
      const tname = team.short || team.name;
      // (Baseball as its key moments say it, short in both languages: who, what, the RBIs.)
      // (Baseball: the batter on the line, what he did and its RBIs under it, as its key moments: one line ran onto three.)
      const hit = sport === 'baseball' ? playText(sport, { ...p, scoring: true }, en, tname) : '';
      // (Basketball: a free-throw trip's foul under it, R. Jenkins 犯規.)
      const { main, sub } = sport === 'baseball' ? (p.who && hit.startsWith(`${p.who} `) ? { main: p.who, sub: hit.slice(p.who.length + 1) } : { main: hit, sub: '' }) : sport === 'basketball' ? { main: en ? basketEn(p) : playParts(feedText(sport, p, en, tname), '').main, sub: en ? foulEn(p.foul) : foulZh(p.foul) } : playParts(feedText(sport, p, en, tname), '');
      // Who helped (an assist): the player's face, a tap away (not their name in brackets).
      const helper = helpersLine(e.league, p.helpers);
      const pic = p.pic ? personPic({ ...p.pic, en: p.pic.name }, e.league, 'sm round') : logo(team.logo, tname, 'sm');
      // A trip that came up empty: who got the ball back under it (the rebounder's team badge), the score as it was, faint.
      // (A defensive one just 籃板: "V. Edgecombe 防守籃板" was cut at 320; an offensive one said, a second chance.)
      const off = p.reb && /offensive/i.test(`${p.reb.type} ${p.reb.text}`);
      const back = p.reb ? [p.reb.who || '', en ? (off ? 'off. rebound' : 'rebound') : off ? '進攻籃板' : '籃板'].filter(Boolean).join(' ') : '';
      const rebTeam = p.reb && [e.home, e.away].find(t => String(t.id) === p.reb.team);
      const under = p.empty ? (back ? fitLine(el('small', { class: 'lg-sub' }, [rebTeam ? teamTag(rebTeam, back, e.league, { tap: false }) : document.createTextNode(back)])) : fitLine(el('small', { class: 'lg-sub' }, [teamTag(team, tname, e.league, { tap: false })]))) : null;
      const said = p.empty ? (en ? (p.ft ? basketEn(p) : sentence(p.text)) : playParts(feedText(sport, p, false, tname), '').main) : main;
      const second = under || helper || fitLine(el('small', { class: 'lg-sub' }, [teamTag(team, sport === 'baseball' && sub ? sub : [tname, sub].filter(Boolean).join(' · '), e.league, { tap: false })]));
      // Who on a line of their own, what they did and the rest under it (as 過程's rows: never a long name squeezed smaller, Jay 2026-11-03).
      const split = !en && sport === 'basketball' ? PLAY_WHO.exec(said) : null;
      const who = [pic, el('span', { class: 'lg-text' }, split ? [el('span', { class: 'lg-name lg-who-name', text: split[1] }), el('span', { class: 'lg-line' }, [el('span', { class: 'lg-what', text: split[2] }), second])] : [fitLine(el('span', { class: 'lg-name', text: said })), second])];
      const can = p.pic?.id && LEAGUES[e.league]?.espn && /^\d+$/.test(String(p.pic.id));
      return el('li', { class: `lg-${s2}${p.empty ? ' lg-empty' : ''}` }, [
        el('span', { class: 'lg-min num' }, [when(p)].flat().map(x => el('span', { text: x }))),
        can ? el('button', { class: 'lg-who tap', type: 'button', 'aria-label': p.pic.name || '', onclick: ev => (ev.stopPropagation(), ctx.openPlayer(e.league, String(p.pic.id), { name: p.pic.name, logo: p.pic.headshot })) }, who) : el('span', { class: 'lg-who' }, who),
        el('span', { class: 'lg-score num' }, inOrder(e, ['away', 'home']).flatMap((k, i) => [i ? document.createTextNode('–') : null, el('b', { class: k === s2 && !p.empty ? 'on' : '', text: String(p[k]) })]).filter(Boolean))
      ]);
    })
  );
}
// A game over: the same panel a game on has, without its situation.
function storyPanel(e, sm) {
  if (e.status.state !== 'post') return null;
  const parts = [LEAGUES[e.league]?.sport === 'basketball' ? topScorers(e, sm) : null, storyRows(e, sm)].filter(Boolean);
  return parts.length ? el('div', { class: 'live-panel' }, parts) : null;
}
// 球場天氣: the park's weather for the game's hours, filled when read (a
// game within two days at a known park), a rain risk said under it
// (可能因雨延賽). Nothing read: the row goes.
function parkWeather(e, d) {
  const park = parkOf(d?.venue || e.venue, LEAGUES[e.league]?.sport);
  if (!park || e.status?.state !== 'pre') return null;
  const t = Date.parse(e.start);
  if (!(t - Date.now() < 2.5 * 86_400_000)) return null;
  const en = L() === 'en';
  if (park.dome) return gameWeatherText(null, park, en);
  const box = el('span', { class: 'park-wx' }, [el('span', { class: 'nb', text: '…' })]);
  getJsonWx(parkForecastUrl(park))
    .then(fc => {
      const w = gameWeather(fc, e.start, park);
      if (!w) throw new Error('no hours');
      box.replaceChildren(el('span', { class: 'nb', text: gameWeatherText(w, park, en) }), ...(w.wet ? [el('small', { class: 'info-sub park-wet', text: en ? 'Rain may hold the game' : '可能因雨延賽' })] : []));
    })
    .catch(() => box.closest('li')?.remove());
  return box;
}
const getJsonWx = url => proxyJson(url, { ttl: 30 * 60_000 });

// A count as dots: balls of 4, strikes and outs of 3.
const dots = (n, of, cls) => el('span', { class: `lp-dots ${cls}` }, Array.from({ length: of }, (_, i) => el('i', { class: i < n ? 'on' : '' })));

// One follow button everywhere (a game's sides, a team, a player, a
// constructor, a league): the same small pill, filled until followed, then
// quiet with a tick. `isOn()` says whether it's followed; `toggle()` flips it.
// This one match followed on its own (its start and final told, first on 首頁, in 追蹤):
// offered until it's over, and shown while it's followed.
// `teams`: sides followed from here rather than under their names (a guest
// club's game: the header kept even, its one league side's follow beside this).
function gameFollow(e, st, after, teams = []) {
  const en = L() === 'en';
  const on = ctx.isFollowedGame?.(e);
  const game = ctx.isFollowedGame && (on || st.state !== 'post')
    ? el('button', { class: `game-follow${on ? ' on' : ''}`, type: 'button', 'aria-pressed': String(on), onclick: () => (ctx.toggleFollowGame(e), after()) }, [
        el('span', { class: 'gf-star', 'aria-hidden': 'true', text: on ? '★' : '☆' }),
        el('span', { text: on ? (en ? 'Following this match' : '已追蹤這場') : en ? 'Follow this match' : '追蹤這場比賽' })
      ])
    : null;
  const team = x => {
    const mine = ctx.isFollowed(e.league, x.id);
    const name = x.short || x.name;
    return el('button', { class: `game-follow${mine ? ' on' : ''}`, type: 'button', 'aria-pressed': String(mine), onclick: () => (ctx.toggleFollow(e.league, x), after()) }, [
      el('span', { class: 'gf-star', 'aria-hidden': 'true', text: mine ? '✓' : '+' }),
      el('span', { text: mine ? (en ? `Following ${name}` : `已追蹤${name}`) : en ? `Follow ${name}` : `追蹤${name}` })
    ]);
  };
  const all = [game, ...teams.map(team)].filter(Boolean);
  return all.length ? el('div', { class: 'mh-follow' }, all) : null;
}
// A race weekend followed from any of its sessions (every session of it counts):
// offered until its last session is over.
function weekendFollow(e) {
  if (!ctx.isFollowedGame || e.kind !== 'field') return null;
  const box = el('div', { class: 'mh-follow' });
  const paint = () => {
    const on = ctx.isFollowedGame(e);
    const over = (e.sessions || []).length > 0 && e.sessions.every(x => x.status.state === 'post');
    if (!on && over) return put(box);
    const en = L() === 'en';
    put(
      box,
      el('button', { class: `game-follow${on ? ' on' : ''}`, type: 'button', 'aria-pressed': String(on), onclick: () => (ctx.toggleFollowGame(e), paint()) }, [
        el('span', { class: 'gf-star', 'aria-hidden': 'true', text: on ? '★' : '☆' }),
        el('span', { text: on ? (en ? 'Following this race weekend' : '已追蹤這一站') : en ? 'Follow this race weekend' : '追蹤這一站' })
      ])
    );
  };
  paint();
  return box;
}
export function followButton(isOn, toggle, label = T('follow')) {
  // (The family's one follow button, the kit's (Orbit News follows the same way); drawn here on an older kit.)
  if (kitUI.followButton) return kitUI.followButton(isOn, toggle, { label, on: T('following'), cls: 'follow-btn' });
  const b = el('button', { class: 'follow-btn', type: 'button' });
  const paint = () => {
    const on = isOn();
    b.textContent = on ? `✓ ${T('following')}` : `+ ${label}`;
    b.classList.toggle('on', on);
  };
  b.addEventListener('click', ev => (ev.stopPropagation(), toggle(), paint()));
  paint();
  return b;
}
function followChip(league, side, after) {
  return followButton(() => ctx.isFollowed(league, side.id), () => (ctx.toggleFollow(league, side), after()));
}

function linescore(sm, e) {
  // (The summary's sides with the event's logos, as the header has them.)
  const home = { ...e.home, ...sm?.home, logo: sm?.home?.logo || e.home.logo };
  const away = { ...e.away, ...sm?.away, logo: sm?.away?.logo || e.away.logo };
  const played = Math.max(home.lines?.length || 0, away.lines?.length || 0);
  if (!played || played > 20) return null;
  // Each column by its sport's name for it: a football game's halves (上半 / 下半, extra time, penalties), a period past regulation OT.
  const sport = LEAGUES[e.league]?.sport;
  const en = L() === 'en';
  const regular = { basketball: 4 }[sport] || 0;
  // Every regular inning, period or half from the start, the ones to come blank (as a ballpark's board):
  // four innings played had spread across the whole card, a wide gap after the names.
  const n = Math.max(played, { baseball: 9, soccer: 2 }[sport] || regular);
  const colName = i =>
    sport === 'soccer'
      ? (en ? ['1H', '2H', 'ET1', 'ET2', 'Pens'] : ['上半', '下半', '延長上', '延長下', 'PK'])[i] || String(i + 1)
      : regular && i >= regular
        ? `OT${i - regular ? i - regular + 1 : ''}`
        : String(i + 1);
  const head = Array.from({ length: n }, (_, i) => el('th', { text: colName(i) }));
  // The sides by their Chinese names when both have them and they fit: a football game's two halves leave
  // room for 新英格蘭革命 (Jay 11-26: "NE" beside 費城聯合, "why English short name when there's such a space");
  // more columns, five characters. Both sides alike, never one in Chinese and one in letters.
  const tag = scoreName([home, away], n, L());
  // Each side's logo beside its name.
  // Baseball's board: R, then H and E when both sides' are known (CPBL's, as a ballpark's).
  const rhe = sport === 'baseball' && [home, away].every(x => Number.isFinite(Number(x.hits)) && x.hits !== '' && x.hits != null && x.errors != null);
  const row = x => el('tr', {}, [el('th', { class: 'ls-team' }, [teamTap(x, e.league, 'ls-who', [sideLogo(x, e.league, 'xs'), el('span', { text: tag(x) })])]), ...Array.from({ length: n }, (_, i) => el('td', { class: 'num', text: x.lines?.[i] ?? '' })), el('td', { class: 'num total', text: x.score }), ...(rhe ? [el('td', { class: 'num total', text: String(x.hits) }), el('td', { class: 'num total', text: String(x.errors) })] : [])]);
  return el('div', { class: 'table-wrap' }, [el('table', { class: `linescore${n > 5 ? ' innings' : ''}` }, [el('thead', {}, [el('tr', {}, [el('th'), ...head, el('th', { text: sport === 'baseball' ? 'R' : en ? 'T' : '總分' }), ...(rhe ? [el('th', { text: 'H' }), el('th', { text: 'E' })] : [])])]), el('tbody', {}, inOrder(e, [away, home]).map(row))])]);
}

// A stat's number: "12-25" (made-attempted) is its rate, "45%" and ".271" as they are.
export function statValue(text) {
  const t = String(text ?? '').trim();
  const pair = /^(\d+(?:\.\d+)?)\s*[-/]\s*(\d+(?:\.\d+)?)$/.exec(t);
  if (pair) return Number(pair[2]) > 0 ? Number(pair[1]) / Number(pair[2]) : 0;
  const time = /^(\d+):(\d{2})$/.exec(t);
  if (time) return Number(time[1]) * 60 + Number(time[2]);
  const n = parseFloat(t.replace(/[^\d.-]/g, ''));
  return Number.isFinite(n) ? n : null;
}

// A team named anywhere: its logo beside the name (the side as the game's header has it, the summary's else);
// a tap opens its page (tap: false inside another button, or beside a player's name where it'd be hit by mistake).
const teamTag = (t, text, league, { tap = true } = {}) => {
  const kids = [t?.logo ? sideLogo(t, league, 'xs') : null, el('span', { text })];
  return tap && t?.id && !t.guest && !t.athlete && hasTeamPage(league)
    ? el('button', { class: 'team-tag link', type: 'button', onclick: ev => (ev.stopPropagation(), ctx.openTeam(league, String(t.id), t)) }, kids)
    : el('span', { class: 'team-tag' }, kids);
};
// A team's own logo and name as one tap to its page (a div where it has none).
const teamTap = (t, league, cls, kids) =>
  t?.id && !t.guest && !t.athlete && hasTeamPage(league) ? el('button', { class: `${cls} team-tap`, type: 'button', onclick: ev => (ev.stopPropagation(), ctx.openTeam(league, String(t.id), t)) }, kids) : el('div', { class: cls }, kids);
const sideOf = (d, e, id) => [e.away, e.home].find(t => t && String(t.id) === String(id)) || d?.byId?.[id] || null;
// The game's team by id, tagged: its short name (and anything after it, " · " between).
const tagOf = (d, e) => (id, ...more) => teamTag(sideOf(d, e, id), [d?.byId?.[id]?.short || d?.byId?.[id]?.name || sideOf(d, e, id)?.short || sideOf(d, e, id)?.name || '', ...more].filter(Boolean).join(' · '), e.league);
const card = (title, body, { sub = '' } = {}) => el('div', { class: 'q-card pad fx-card' }, [el('div', { class: 'card-h row' }, [typeof title === 'string' ? el('span', { text: title }) : el('span', {}, [title]), sub ? el('small', {}, [sub]) : null]), body]);

// Why a player didn't play, as ESPN says it ("COACH'S DECISION", "INJURY/ILLNESS - Left Knee; Sprain").
// A game over: who sat it out (the box score's, each with why), in the
// injuries' place, in the injury report's rows (the reason a chip, what's
// wrong under the name); none said, no card.
function satOutCard(d, e) {
  const en = L() === 'en';
  const teams = (d?.players || [])
    .map(p => ({ team: p.team, list: [...new Map(p.tables.flatMap(tb => tb.rows.filter(r => r.dnp)).map(r => [r.id || r.name, r])).values()] }))
    .filter(t => t.list.length)
    .sort((x, y) => ((x.team === String(e.home.id)) - (y.team === String(e.home.id))) * (homeFirst(e) ? -1 : 1));
  if (!teams.length) return null;
  return card(en ? 'Did not play' : '未上場', el('div', { class: 'injuries' }, teams.map(t => el('div', {}, [el('p', { class: 'mini-h' }, [tagOf(d, e)(t.team)]), el('div', { class: 'inj-report' }, t.list.slice(0, 12).map(x => injuryLine(sat(x), e.league)))]))));
}
// A player who sat a game out as an injury report's row: the reason (教練決定, 傷病, 輪休) and what's wrong.
const sat = x => ({ ...x, ...dnpWhy(x.reason, L() === 'en') });
function dnpWhy(reason, en) {
  const r = String(reason || '').trim();
  const [kind, ...rest] = r.split(/\s+-\s+/);
  const what = rest.join(' ').replace(/;/g, ' ');
  const of = (label, tone = 'warn') => ({ label, tone, whatText: what ? (en ? what : injuryWhatZh(what)) : '' });
  if (en) return of(kind ? kind.toLowerCase().replace(/^./, c => c.toUpperCase()) : 'Did not play', /injury|illness|suspen/i.test(kind) ? 'bad' : 'warn');
  if (/coach/i.test(r)) return of('教練決定');
  if (/injury|illness/i.test(r)) return of('傷病', 'bad');
  if (/not with team/i.test(r)) return of('未隨隊');
  if (/suspen/i.test(r)) return of('禁賽', 'bad');
  if (/personal/i.test(r)) return of('個人因素');
  if (/rest/i.test(r)) return of('輪休');
  return of('未上場');
}
const dnpText = (reason, en) => [dnpWhy(reason, en).label, dnpWhy(reason, en).whatText].filter(Boolean).join(' · ');
// A player's line in a game (parseSummary's box score: every sport's
// tables, soccer's made from its line-ups): [{ team, table, row }], or null.
function gameLine(d, id) {
  const found = (d?.players || []).flatMap(p => p.tables.map(tb => ({ team: p.team, table: tb, row: tb.rows.find(r => r.id === String(id)) }))).filter(x => x.row);
  return found.length ? found : null;
}
// 本場: the game (both sides, the score, where it is), whether he's on now,
// and each of his tables as tiles: the box score's columns, his numbers.
function gameCards(game, id, league) {
  const d = game.data;
  const e = game.e;
  const lines = gameLine(d, id);
  if (!lines) return [];
  const en = L() === 'en';
  const st = d?.status || e.status;
  const sport = LEAGUES[league]?.sport;
  const [away, home] = [d?.away || e.away, d?.home || e.home];
  const team = lines[0].team;
  const row = lines[0].row;
  // Where he is: on the court (basketball's mark), on the pitch or off it (soccer's line-ups), else started or came off the bench.
  // A pitcher who pitched: started it or came out of the bullpen (never 替補).
  const mound = sport === 'baseball' ? lines.find(l => l.table.labels.includes('IP'))?.row : null;
  const rp = sport === 'soccer' ? d?.rosters?.find(r => r.team === team)?.players.find(p => p.id === String(id)) : null;
  const where =
    row.dnp
      ? [en ? 'Did not play' : ['未上場', dnpText(row.reason, en)].filter((x, i, all) => all.indexOf(x) === i).join(' · '), 'out']
      : st.state === 'in' && sport === 'basketball'
      ? row.on ? [en ? 'On the court' : '場上', 'on'] : [en ? 'On the bench' : '板凳', '']
      : rp?.sentOff
        ? [`${en ? 'Sent off' : '紅牌'}${rp.sentAt ? ` ${rp.sentAt}` : ''}`, 'bad']
        : rp?.subbedOut
          ? [`↓ ${en ? 'Off' : '下場'}${rp.subAt ? ` ${rp.subAt}` : ''}`, 'out']
          : rp?.subbedIn
            ? [`↑ ${en ? 'On' : '上場'}${rp.subAt ? ` ${rp.subAt}` : ''}`, st.state === 'in' ? 'on' : '']
            : mound
              ? mound.starter ? [en ? 'Starting pitcher' : '先發投手', ''] : [en ? 'Relief' : '後援', '']
              : row.starter
                ? [en ? 'Started' : '先發', st.state === 'in' && sport === 'soccer' ? 'on' : '']
                : [en ? 'Bench' : '替補', ''];
  // One card: the score line (the two sides' marks and the score, the
  // game's clock at the right, red while on), then his numbers; where he
  // is (場上, 先發, ↓ 69') beside the title, not a card of its own.
  const scoreRow = el('div', { class: 'pg-row' }, [
    el('span', { class: 'pg-score' }, (([l, rt]) => [logo(l?.logo, l?.name, 'xs'), el('strong', { class: 'num', 'data-q-live': st.state === 'in' ? `pg:${e.league}:${e.id}` : null, text: st.state === 'pre' ? 'vs' : `${scoreText(l?.score)} – ${scoreText(rt?.score)}` }), logo(rt?.logo, rt?.name, 'xs')])(inOrder(e, [away, home]))),
    el('span', { class: `pg-status ${st.state}`, text: statusText({ ...e, status: st }), ...breakTick({ ...e, status: st }) })
  ]);
  // Soccer's cards: a label by the title, not a number among his stats (one
  // yellow, or two and off, or a straight red: never "2" of anything).
  const keyed = (tb, k) => (tb.keys ? tb.keys.indexOf(k) : -1);
  const cardOf = (tb, r) => {
    const n = k => Number(r.stats[keyed(tb, k)]) || 0;
    const y = n('yellowCards');
    const red = n('redCards') > 0 || rp?.sentOff;
    return red && y >= 2 ? ['yy', en ? 'Two yellows, off' : '兩黃變紅'] : red ? ['r', en ? 'Red card' : '紅牌'] : y ? ['y', en ? 'Booked' : '黃牌'] : null;
  };
  const booked = sport === 'soccer' ? cardOf(lines[0].table, lines[0].row) : null;
  // (His minutes first among his numbers: a footballer's line is short, Jay 2026-11-26.)
  const mins = sport === 'soccer' && !row.dnp ? minutesPlayed(rp, st) : null;
  // (A basketball game on: 先發 or 替補 too, beside 場上 / 板凳, Jay 2026-11-09: "restore the starter indicator".)
  const role = st.state === 'in' && sport === 'basketball' && !row.dnp ? (row.starter ? (en ? 'Starter' : '先發') : null) : null;
  const title = text => el('span', { class: 'pg-title' }, [el('span', { text }), role ? el('span', { class: 'pg-where', text: role }) : null, where[1] === 'bad' && booked ? null : el('span', { class: `pg-where ${where[1]}`, text: where[0] }), booked ? el('span', { class: `pg-card ${booked[0]}` }, [el('i', { 'aria-hidden': 'true' }), booked[0] === 'yy' ? el('i', { 'aria-hidden': 'true' }) : null, booked[1]]) : null]);
  return lines.map(({ table: tb, row: r }, i) =>
    card(
      title(lines.length > 1 ? boxTableName(tb.name) : en ? 'This game' : '本場數據'),
      el('div', {}, [i === 0 ? scoreRow : null, el('div', { class: 'q-rows-full q-rows-keep stat-grid dense pg-stats' }, [i === 0 && mins != null ? tile(en ? 'Minutes' : '出賽時間', en ? `${mins}'` : `${mins} 分鐘`) : null, ...tb.labels.map((k, n) => [k, r.stats[n], tb.keys?.[n]]).filter(([, v, key]) => v !== '' && v != null && key !== 'yellowCards' && key !== 'redCards').map(([k, v]) => tile(statName(k, L(), { sport, long: tb.longs?.[tb.labels.indexOf(k)], pitching: tb.labels.includes('IP') }), String(v)))].filter(Boolean))])
    )
  );
}

// ---- Injury report ------------------------------------------------------------------------
//
// Who's hurt, live from ESPN's injury report (NBA, MLB: a
// league's whole list in one read, kept ten minutes): each player's status,
// what and where, when they're due back and the reporter's word on it. A
// league ESPN keeps no report for (soccer, Asian baseball) has no card.
const INJ_TONE = { out: 'bad', 'injured reserve': 'bad', 'injured list': 'bad', suspension: 'bad', doubtful: 'bad', questionable: 'warn', 'day-to-day': 'warn', probable: 'good' };
const injTone = status => Object.entries(INJ_TONE).find(([k]) => String(status).toLowerCase().includes(k))?.[1] || 'warn';
// When he's due back ("11/8 週日 回歸"); a date already gone by is the report's old guess: left off.
function backText(at, comment = '') {
  const word = returnWord(comment);
  if (word) return L() === 'en' ? (word === 'season' ? 'out for the season' : 'return TBD') : word === 'season' ? '本季報銷' : '回歸待定';
  if (!at) return '';
  const day = backDay(at, localDate);
  if (!(day >= today())) return '';
  return L() === 'en' ? `back ${dayLabel(day)}` : `${dayLabel(day)} 回歸`;
}
// One player's line: status chip, what's wrong, when they're back.
// (`lead`: a 陣容 card's, the number's column first, so its rows line up with the squad's above.)
function injuryLine(x, league, { lead = false } = {}) {
  const en = L() === 'en';
  const back = backText(x.back, x.comment);
  // One row a player: the face and name, what and when under it on one line, the status at the right.
  const sub = [x.whatText ?? (x.what ? (en ? x.what : injuryWhatZh(x.what)) : null), back || null].filter(Boolean);
  return el('button', { class: `inj-row${lead ? ' lead' : ''}`, type: 'button', disabled: x.id ? null : true, onclick: () => x.id && ctx.openPlayer(league, x.id, { name: x.name, logo: x.headshot }) }, [
    lead ? el('span', { class: 'jersey num', text: x.jersey || '' }) : null,
    personPic(x, league, 'xs round'),
    el('span', { class: 'inj-who' }, [fitName(el('strong'), playerName(x.full || x.name, 'full', x.name), shortWords(x.full || x.name)), sub.length ? fitLine(el('small', { class: 'one-line' }, joinNodes(sub, ' · '))) : null]),
    el('span', { class: `inj-status ${x.tone || injTone(x.status)}`, text: x.label || injuryText(x.status) })
  ]);
}
// A player's injury, under his hero: what's wrong and when he's back, the
// status as a tag; then what the report says, as facts code reads from it
// (lib/injurynote.mjs: the game he's out of against whom, surgery, how long),
// never Google's translation of the note (Jay 2026-11-12: "Bad translation
// and card not so good looking"), and the day the report was last changed.
const TAG_TONE = { bad: 'red', warn: 'orange', good: 'green' };
function injuryCard(inj, league) {
  const en = L() === 'en';
  // What's wrong with its side ("Right" → 右腹部痠痛).
  const side = inj.what && inj.side ? (en ? `${inj.side} ` : /^left$/i.test(inj.side) ? '左' : '右') : '';
  let what = inj.what ? (en ? inj.what : injuryWhatZh(inj.what)) : '';
  if (what) what = `${side}${what}`;
  const back = backText(inj.back, inj.comment);
  const status = injuryText(inj.status);
  const teamZh = word => {
    const name = kitNames.usTeamIn?.(league, word);
    return name ? teamNameZh(league, name)?.short || null : null;
  };
  // (Out for the season once: the 回歸 line says it when it does.)
  let facts = injuryFacts(inj.comment, { date: inj.date, lang: en ? 'en' : 'zh', today: today(), team: teamZh }).filter(f => !(/本季報銷|Out for the season/.test(f.text) && /本季報銷|out for the season/.test(back)));
  // The diagnosis is the title when it says the same and more (右手骨折 over 手骨折), said once.
  const bare = x => String(x || '').toLowerCase().replace(/^(left|right)\s+|^[左右]/, '');
  const found = facts.find(f => f.what);
  if (found && (!what || (!en && bare(found.what).includes(bare(what))))) {
    what = found.what;
    facts = facts.filter(f => f !== found);
  } else if (found && (en || bare(what).includes(bare(found.what)))) facts = facts.filter(f => f !== found);
  const tone = TAG_TONE[injTone(inj.status)] || 'orange';
  const tagEl = what ? kitUI.tag(status, tone) : null;
  const updated = inj.date && Number.isFinite(Date.parse(inj.date)) ? dayLabel(localDate(Date.parse(inj.date))) : '';
  // (Jay 12-03, "look better": what's wrong and the status on one line, then a line each, its
  // day leading in grey: when he's back (not where the report says what that day holds),
  // what the report says, when it was last changed. No rule, no column of days.)
  const backLine = back && !backSaidBetter(inj.back ? backDay(inj.back, localDate) : '', facts) ? (en ? back.replace(/^./, c => c.toUpperCase()) : back) : '';
  return el('div', { class: 'q-card pad player-injury' }, [
    el('div', { class: 'player-inj-head' }, [fitLine(el('strong', { class: 'one-line', text: what || status })), tagEl]),
    el('div', { class: 'player-inj-lines' }, [
      backLine ? el('p', { class: 'num', text: backLine }) : null,
      ...facts.map(f => el('p', {}, [f.day ? el('span', { class: 'num player-inj-day', text: `${dayLabel(f.day)} ` }) : null, f.text])),
      updated ? el('p', { class: 'num player-inj-when', text: en ? `Updated ${updated.replace(/^(Today|Yesterday)$/, w => w.toLowerCase())}` : `${updated}更新` }) : null
    ])
  ]);
}
// A team's card: the most serious first, three of them until 全部 is tapped
// (a long report pushed the team's own tabs off the screen).
const INJ_ORDER = ['bad', 'warn', 'good'];
const INJ_SHOWN = 3;
// (Opened stays open: a live game's page draws again every few seconds.)
const injOpen = new Set();
// One side's injuries, the same on a team's page and a game's: the most
// serious first, three until 全部 is tapped.
function injuryBox(list, league) {
  const sorted = [...list].sort((a, b) => INJ_ORDER.indexOf(injTone(a.status)) - INJ_ORDER.indexOf(injTone(b.status)));
  const key = `${league}|${sorted.map(x => x.id || x.name).join(',')}`;
  const all = injOpen.has(key) || sorted.length <= INJ_SHOWN + 1;
  const box = el('div', { class: 'inj-report' }, sorted.slice(0, all ? sorted.length : INJ_SHOWN).map(x => injuryLine(x, league)));
  const rest = all ? 0 : sorted.length - INJ_SHOWN;
  const more =
    rest > 0
      ? el('button', {
          class: 'q-more inj-more',
          type: 'button',
          text: L() === 'en' ? `All ${sorted.length}` : `全部 ${sorted.length} 人`,
          onclick: ev => (injOpen.add(key), box.append(...sorted.slice(INJ_SHOWN).map(x => injuryLine(x, league))), ev.currentTarget.remove())
        })
      : null;
  return el('div', {}, [box, more]);
}
function teamInjuryCard(list, league) {
  if (!list?.length) return null;
  return card(T('injuries'), injuryBox(list, league), { sub: dayLabel(localDate(Math.max(...list.map(x => Date.parse(x.date) || 0)) || Date.now())) });
}

// An NBA Cup group game's group (Jay 2026-11-13, 勇士 v 馬刺: "this game is
// NBA cup", the page's 「NBA 盃 · 小組賽」 too quiet to see): its five as
// the cup ranks them, each one's record and point difference in the cup,
// the game's two sides marked, its first's bar green once a game's been
// played (the conference's best second, the wild card, blue), as 排名's
// NBA 盃 has them. `g` null: its shape, five rows, while it's read.
// (Jay 2026-11-14: a group is many games, "what it means": what this one
// decides on top, each one's games left, the group counted live with the
// game as it stands, ▲▼ and 晉級 / 淘汰 as 排名 › NBA 盃 has them.)
function cupCard(cup, e) {
  const en = L() === 'en';
  const signed = n => (n > 0 ? `+${n}` : String(n));
  // The group now: its games as newest read, this one as the page has it.
  let g = cup;
  let stakes = null;
  if (cup?.games?.length) {
    const games = cup.games.map(x => (String(x.id) === String(e.id) ? { ...x, status: e.status, home: { ...x.home, score: e.home.score, lines: e.home.lines }, away: { ...x.away, score: e.away.score, lines: e.away.lines } } : freshGame(x)));
    const ids = [String(e.home.id), String(e.away.id)];
    g = nbaCupGroups(games, { prev: cup.prev, letters: cup.letters, live: true }).find(x => ids.every(id => x.rows.some(r => r.id === id))) || cup;
    stakes = cupStakes(games, games.find(x => String(x.id) === String(e.id)) || e, { prev: cup.prev, letters: cup.letters });
  }
  const NOTE = { lead: en ? 'Group winner' : '分組第一', card: en ? 'Wild card' : '外卡' };
  const rows = g ? g.rows.map(r => ({ id: r.id, name: r.name, short: en && r.live && r.abbr ? r.abbr : r.short, logo: r.logo, color: r.zone ? PICTURE_COLOR[r.zone] : '', note: r.zone ? NOTE[r.zone] : '', ...(r.fate != null ? { fate: r.fate } : {}), ...(r.live ? { live: r.live } : {}), ...(r.moved ? { moved: r.moved } : {}), stats: { W: String(r.w), L: String(r.l), PD: signed(r.pd) } })) : Array.from({ length: 5 }, (_, i) => ({ id: `-${i}`, name: BLANK2, short: BLANK2, stats: { W: '0', L: '0', PD: '0' } }));
  // (Jay 2026-11-14, "too messy": the title and the one line on what this game decides; its own two's
  // score is the page's, so only another game's on now, small; no key, no rule, no games left: 排名 has them.)
  const mine = [String(e.home.id), String(e.away.id)];
  const tables = standingsTables([{ rows }], 'nba', { cols: ['W', 'L', 'PD'], mark: mine, open: Boolean(g), liveNote: false, legend: false, quiet: true, scoreOf: r => !mine.includes(r.id) });
  const wrap = tables.querySelector('.table-wrap');
  const on = rows.some(r => r.live);
  const conf = g?.conf === 'East' ? (en ? 'East' : '東區') : g?.conf === 'West' ? (en ? 'West' : '西區') : '';
  const group = g?.letter ? (en ? `${conf} Group ${g.letter}` : `${conf} ${g.letter} 組`) : en ? conf : `${conf}小組賽`;
  const nameOf = id => g?.rows.find(r => r.id === String(id))?.short || '';
  const line = stakes ? cupStakesText(stakes, nameOf, e.status?.state === 'post', en) : '';
  const title = el('span', { class: 'cup-title' }, [en ? `NBA Cup${group ? ` · ${group}` : ''}` : `NBA 盃 · ${group}`, on ? el('i', { class: 'live-dot', 'aria-label': en ? 'Live' : '即時' }) : null]);
  return card(title, el('div', { class: 'cup-card' }, [line ? el('p', { class: 'cup-stakes', text: line }) : null, wrap]));
}
// A cup's group game (the Nations League's, any competition played in small
// groups): its group on 概況 as the NBA Cup's card has it, the games on now
// counted as they stand with ▲▼ (Jay 2026-11-14: "show them in 概況 as it's
// similar format as NBA cup"). Read with the league's table (`table`), none once the game's day is past.
function groupCard(d, e, table) {
  if (!LEAGUES[e.league]?.cup || !(table?.length > 1) || LEAGUES[e.league]?.sport === 'racing') return null;
  const ids = [String(e.home.id), String(e.away.id)];
  const recent = [...(ctx.recentOf?.(e.league) || []).filter(x => x.id !== e.id), { ...e, status: d?.status || e.status, home: { ...e.home, ...(d?.home || {}) }, away: { ...e.away, ...(d?.away || {}) } }];
  const g = tableNow(table, e.league, recent, { live: true }).find(x => ids.every(id => x.rows.some(r => r.id === id)));
  if (!g || g.rows.length > 8) return null;
  const tables = standingsTables([{ ...g, name: '' }], e.league, { mark: ids });
  const parts = ['.live-table-note', '.table-wrap', '.zone-legend'].map(q => tables.querySelector(q));
  // (Titled by the group alone: the sheet's head names the competition.)
  return card(groupName(g.name, L()) || leagueName(e.league, L()), el('div', { class: 'cup-card' }, parts));
}
// What a group game decides, one short line (nbacup.mjs cupStakes): 此戰：勝者晉級八強，敗者淘汰.
function cupStakesText(st, nameOf, over, en) {
  const one = ({ kind, side }) => {
    const who = side === 'both' ? '' : nameOf(side);
    if (en)
      return {
        in: who ? `a win puts ${who} through` : 'the winner goes through',
        lead: who ? `a win clinches the group for ${who}` : 'the winner takes the group',
        out: who ? `${who} are out with a loss` : 'the loser is out',
        top: who ? `a win puts ${who} top` : 'the winner goes top',
        'did-in': `${who} are through`,
        'did-lead': `${who} won the group`,
        'did-out': `${who} are out`
      }[kind];
    return {
      in: who ? `${who}勝即晉級八強` : '勝者晉級八強',
      lead: who ? `${who}勝即拿下分組第一` : '勝者拿下分組第一',
      out: who ? `${who}敗即遭淘汰` : '敗者淘汰',
      top: who ? `${who}勝則暫居分組第一` : '勝者暫居分組第一',
      'did-in': `${who}晉級八強`,
      'did-lead': `${who}拿下分組第一，晉級八強`,
      'did-out': `${who}遭淘汰`
    }[kind];
  };
  const said = [one(st), st.also ? one(st.also) : ''].filter(Boolean).join(en ? '; ' : '，');
  if (!said) return '';
  if (over) return en ? said.replace(/^./, c => c.toUpperCase()) : said;
  return en ? `This game: ${said}` : `此戰：${said}`;
}

// A side's row in the league's table: [place, row, group size]; none before the table's first game.
function placeOf(groups, id) {
  for (const g of (groups || []).filter(tableStarted)) {
    const i = g.rows.findIndex(r => r.id === id);
    if (i >= 0) return { pos: i + 1, row: g.rows[i], n: g.rows.length, group: g.name, lead: g.rows[0] };
  }
  return null;
}

// A box score table's name: ESPN's "batting" and "pitching" in the viewer's language.
const BOX_TABLES = { batting: ['打擊', 'Batting'], pitching: ['投球', 'Pitching'], fielding: ['守備', 'Fielding'], passing: ['傳球', 'Passing'], rushing: ['跑陣', 'Rushing'], receiving: ['接球', 'Receiving'], fumbles: ['掉球', 'Fumbles'], defensive: ['防守', 'Defense'], interceptions: ['抄截', 'Interceptions'], kickreturns: ['開球回攻', 'Kick returns'], puntreturns: ['棄踢回攻', 'Punt returns'], kicking: ['踢球', 'Kicking'], punting: ['棄踢', 'Punting'] };
// A player's row in a box score or a season's table: the face (live too: the
// box score's own, else the kit's way), name and position on one line (Safari
// dropped the position below, over the numbers), then one cell per column
// (a player yet to come on has none: the row's line still runs across).
const boxRow = (e, tb, r) =>
  el('tr', {}, [
    el('th', { class: 'left' }, [el('span', { class: 'box-who' }, [el('button', { class: 'link roster-name', type: 'button', disabled: r.id ? null : true, onclick: () => r.id && ctx.openPlayer(e.league, r.id, { name: r.full || r.name, logo: r.headshot }) }, [personPic({ ...r, name: r.full || r.name }, e.league, 'xs round'), el('span', { class: 'box-name' }, [playerName(r.full || r.name, 'short', r.name)])]), r.pos ? el('small', { text: r.pos }) : null])]),
    ...tb.labels.map((_, i) => el('td', { class: 'num', text: r.stats[i] ?? '' }))
  ]);
// A game to come's 球員: each side's season numbers (MLB's lineups from the
// summary; a basketball side's averages), [{ team, season, tables }].
function seasonPlayers(data, squads) {
  if (data?.seasonPlayers?.length) return data.seasonPlayers;
  return Object.entries(squads || {})
    .filter(([, x]) => x.avg)
    .map(([team, x]) => ({ team, season: x.avg.season, tables: [{ name: 'avg', labels: x.avg.labels, rows: x.avg.rows, totals: [] }] }));
}
// Whose numbers they are: a season ESPN names, per game ("2025-26 例行賽平均"),
// else this one's totals ("本季", in the postseason "季後賽").
function seasonSub(season) {
  const en = L() === 'en';
  const kind = { 1: ['季前賽', 'preseason'], 2: ['例行賽', 'regular season'], 3: ['季後賽', 'playoffs'] }[season?.type];
  if (season?.name) return en ? `${season.name}${kind ? ` ${kind[1]}` : ''} per game` : `${season.name} ${kind ? kind[0] : ''}平均`;
  return season?.type === 3 ? (en ? 'Postseason' : '季後賽') : en ? 'This season' : '本季';
}
const boxTableName = name => BOX_TABLES[String(name).toLowerCase()]?.[L() === 'en' ? 1 : 0] || name;
// A game's team numbers in their groups, each group's rows together in the feed's order: [{ group, rows }].
// The groups' tiles in two columns on a wide sheet, split where the two sides
// come nearest in rows, in order (a phone reads them one list, the same
// order). CSS columns left the second column a margin lower in Safari (Jay
// 2026-11-10, an iPad: 防守 under 攻勢's top); loose rows (no groups) flow as before.
export function dealSets(sets, draw) {
  const tiles = sets.map(draw);
  if (sets.length < 2 || sets.some(x => !x.group)) return tiles;
  const weight = sets.map(x => x.rows.length + 1.5);
  const all = weight.reduce((a, b) => a + b, 0);
  let best = 1, gap = Infinity, run = 0;
  for (let k = 1; k < sets.length; k++) {
    run += weight[k - 1];
    if (Math.abs(all - 2 * run) < gap) (gap = Math.abs(all - 2 * run)), (best = k);
  }
  return [el('div', { class: 'sb-col' }, tiles.slice(0, best)), el('div', { class: 'sb-col' }, tiles.slice(best))];
}
export function statSets(rows) {
  const out = [];
  for (const r of rows || []) {
    const last = out.at(-1);
    if (last && last.group === (r.group || '')) last.rows.push(r);
    else out.push({ group: r.group || '', rows: [r] });
  }
  return out;
}
function matchSection(view, d, e, table, lw = {}) {
  const nameOf = id => d?.byId[id]?.short || d?.byId[id]?.name || (id === e.home.id ? e.home.short : id === e.away.id ? e.away.short : '');
  const tag = tagOf(d, e);
  if (view === 'stats' && d) {
    // Each side in its own colour (the win chance chart's: told apart from each other and the card), the leagues' own apps' way.
    const tint = tintOf(e);
    return card(
      T('teamStats'),
      el(
        'div',
        { class: 'stat-bars', style: `--away:${tint.away};--home:${tint.home}` },
        [el('div', { class: 'sb-legend' }, inOrder(e, [el('span', { class: 'away' }, [tag(e.away.id)]), el('span', { class: 'home' }, [tag(e.home.id)])]))].concat(
          // Each group its own set (Jay 2026-11-06, an iPad: two columns cut a group in two, 抄截 under no head, the sides' names at the far edges):
          // on a phone one list as before; on a wide sheet each set a tile, its head the two sides by the group's name, two columns of whole tiles.
          dealSets(statSets(teamStatRows(d.teamStats, LEAGUES[e.league]?.sport, L())), ({ group, rows: set }) =>
            el('div', { class: `sb-set${group ? '' : ' loose'}` }, [
              group ? el('div', { class: 'sb-head' }, inOrder(e, [el('span', { class: 'sb-side away' }, [tag(e.away.id)]), el('span', { class: 'sb-side home' }, [tag(e.home.id)])]).flatMap((x, i) => (i ? [el('p', { class: 'mini-h sb-group', text: group }), x] : [x]))) : null,
              ...set.flatMap(s => {
            const [a, h] = [statValue(s.away), statValue(s.home)];
            const [aa, hh] = [Math.abs(a ?? 0), Math.abs(h ?? 0)];
            // Which side did better: more, or fewer for ERA, errors, fouls…
            const better = a === h || a == null || h == null ? '' : (a > h) !== s.low ? 'away' : 'home';
            // One full line split by the two sides' shares, as the leagues' own
            // apps draw it; the side that did better holds more of it (Jay
            // 2026-11-09: 3 turnovers to 13 drew the 13 long): fewer is the
            // larger share where fewer is better (turnovers, fouls, ERA).
            const share = aa + hh > 0 ? ((s.low ? hh : aa) / (aa + hh)) * 100 : 50;
            return [
              el('div', { class: 'stat-bar' }, [
                el('div', { class: 'sb-top' }, (([x, y]) => [x, el('span', { text: s.label }), y])(inOrder(e, [el('strong', { class: `num${better === 'away' ? ' lead' : ''}`, text: s.away }), el('strong', { class: `num${better === 'home' ? ' lead' : ''}`, text: s.home })]))),
                // (Nothing on either side, 0–0: an empty line, so every row keeps one rhythm; Jay 2026-11-10.)
                aa + hh > 0 ? el('div', { class: 'sb-track' }, inOrder(e, [el('i', { class: 'away', style: `flex-grow:${share}` }), el('i', { class: 'home', style: `flex-grow:${100 - share}` })])) : el('div', { class: 'sb-track none', 'aria-hidden': 'true' }, [el('i')])
              ])
            ];
          })
            ])
          )
        )
      )
    );
  }
  if (view === 'players' && d?.seasonPlayers?.length) {
    // Each side's season, in the header's order (left side first); one table
    // each (a basketball side's averages): the two side by side on a wide sheet.
    const sides = inOrder(e, [e.away, e.home]).map(t => String(t.id));
    const list = [...d.seasonPlayers].sort((a, b) => (sides.indexOf(String(a.team)) + 1 || 9) - (sides.indexOf(String(b.team)) + 1 || 9));
    return el(
      'div',
      { class: `stack${list.length === 2 && list.every(p => p.tables.length === 1) ? ' q-sheet-pair' : ''}` },
      list.flatMap(p =>
        p.tables.map((tb, _, all) =>
          card(tag(p.team, tb.name === 'avg' || all.length < 2 ? '' : boxTableName(tb.name)), boxTable(tb, `${e.id}|${p.team}|season-${tb.name}`, LEAGUES[e.league]?.sport, r => boxRow(e, tb, r)), { sub: seasonSub(p.season) })
        )
      )
    );
  }
  if (view === 'players' && d) {
    return el(
      'div',
      { class: 'stack' },
      inOrder(e, [e.away, e.home]).flatMap(t => d.players.filter(p => p.team === String(t.id))).concat(d.players.filter(p => ![e.away, e.home].some(t => String(t.id) === p.team))).flatMap(p =>
        p.tables
          // Basketball: a player who didn't play a minute (no numbers) is left off; 陣容 lists him and why.
          .map(tb => (LEAGUES[e.league]?.sport === 'basketball' ? { ...tb, rows: tb.rows.filter(r => !r.dnp && r.stats?.some(v => v !== '' && v != null)) } : tb))
          .filter(tb => tb.rows.length)
          // (A table's name only beside another: baseball's 打擊 and 投球, never a lone 球員.)
          .map((tb, _, all) =>
            card(
              tag(p.team, all.length > 1 ? boxTableName(tb.name) : ''),
              boxTable(tb, `${e.id}|${p.team}|${tb.name}`, LEAGUES[e.league]?.sport, r => boxRow(e, tb, r))
            )
          )
          // (MLB's 比賽細節 left off, the owner's call, 2026-10-13: the box score says it.)
          .concat(e.league === 'mlb' ? [] : gameNotes(d.details?.find(x => x.team === p.team), tag(p.team, L() === 'en' ? 'Notes' : '比賽細節')) || [])
      )
    );
  }
  if (view === 'plays' && d) {
    // The whole game: basketball every play, baseball every at-bat, soccer
    // its events (goals, cards, changes). A
    // finished game reads in order like a story; one on, the latest first.
    // A header at each period; the scores stand out, and the chart's key
    // moments (a run where it ended, a lead taken, a big play) are marked.
    const sport = LEAGUES[e.league]?.sport;
    const en = L() === 'en';
    const side = id => d.byId[id] || (id === e.home.id ? e.home : id === e.away.id ? e.away : nameOf(id));
    const sideShort = id => side(id)?.short || side(id)?.name || '';
    const live = (d.status || e.status).state === 'in';
    // Football: the whole commentary (every shot, corner and foul), its key events where there's none.
    // (The NFL: every play of every drive, not its scores alone; Jay 12-01.)
    // (Basketball read by stoppage, plays.mjs: a free-throw trip one row with its foul, an and-one on its basket, the changes one row.)
    const list = sport === 'basketball' && d.feed.length ? foldPlays(d.feed) : sport === 'baseball' && d.feed.some(p => p.kind === 'play-result') ? d.feed.filter(p => p.kind === 'play-result' || (p.scoring && p.kind !== 'play-result')) : sport === 'soccer' && d.commentary?.length ? d.commentary : sport === 'football' && d.feed.length > d.plays.length ? d.feed : d.keyEvents.length ? d.keyEvents : d.plays;
    // The chart's key moments, by play: a run told where it ended (or where it took the lead), a play by itself.
    const marks = new Map();
    const tint = tintOf(e);
    const pts = d.winProb || [];
    if (pts.length && pts.every(p => p.n)) {
      const sides = { home: { id: e.home.id, name: sideShort(e.home.id) }, away: { id: e.away.id, name: sideShort(e.away.id) }, en };
      for (const m of playMoments(pts, sport, sides)) {
        const id = (m.periods || m.rally ? pts[m.i]?.play?.id : m.src?.id) || pts[m.i]?.play?.id;
        if (id) marks.set(id, m);
      }
    }
    // (Each play's words worked out once: three looks at each below.)
    const words = new Map();
    const said = p => (words.has(p) ? words.get(p) : words.set(p, feedText(sport, p, en, '')).get(p));
    // Baseball has no clock (the inning's in the headers): no column for one.
    const clockless = list.every(p => !p.clock);
    const shown = list
      // ESPN logs some twice in a row (a delay with its words and without): said once.
      .filter((p, i) => !i || said(p) !== said(list[i - 1]) || p.clock !== list[i - 1].clock || (p.team !== list[i - 1].team && Boolean(p.who || list[i - 1].who)));
    // Each row a recipe (its key: what it shows), made only when it's needed:
    // a live refresh's rows are the ones already on the page (an NBA game's
    // 500 rebuilt every 3 seconds were a second of a phone's time each), and a
    // long game's first screen is drawn first, the rest behind it (playsNav).
    const items = [];
    let at = '';
    for (const p of live ? [...shown].reverse() : shown) {
      const period = playPeriod(p, sport, L());
      if (period && period !== at && sport !== 'soccer') items.push({ key: `h|${period}`, head: period, make: () => el('li', { class: 'period-head', text: period }) });
      at = period || at;
      const m = (p.ids || [p.id]).map(id => id && marks.get(id)).find(Boolean) || null;
      const runs = Boolean(m && (m.periods || m.rally));
      const delta = m ? Math.round(Math.abs(m.delta) * 100) : 0;
      const chip = () => !delta ? null : el('span', { class: `wp-gain ${m.side}`, style: tint[m.side] ? `--side:${tint[m.side]}` : null, text: `${m.side === 'home' ? sideShort(e.home.id) : sideShort(e.away.id)} +${delta}%` });
      const what = [p.id, p.clock, said(p), p.home, p.away, p.scoring, p.team, p.pic?.id, sport === 'soccer' ? period : '', m ? [m.side, delta, m.text, m.team, runs] : 0, clockless, L()];
      // A run: a line of its own after the play that ended it (its words, its swing).
      // (Its side's logo where a play has its face; the row tinted in the shirt that side wore, the chart's colour.)
      // (The logo in the clock's column where there is one, so the words have the row: 76人 16-3 攻勢 on one line at 320 px.)
      const run = runs
        ? {
            key: `r|${JSON.stringify(what)}`,
            run: true,
            make: () => {
              const runSide = side(m.team) || (m.side === 'home' ? e.home : e.away);
              const runLogo = () => (runSide?.logo ? teamLogoTap(e.league, runSide, logo(runSide.logo, sideShort(m.team), 'xs play-team')) : el('span', { class: 'play-none', 'aria-hidden': 'true' }, [leagueMark(e.league)]));
              // (The run on its line, what it did to the score small under it: 76人 19-1 攻勢 over 超前.)
              const runWords = () => (([main, ...sub]) => el('span', { class: 'play-words' }, [el('span', { class: 'play-main q-fit-wrap', text: main }), sub.length ? el('small', { class: 'play-sub', text: sub.join(' · ') }) : null]))(String(m.text).split(' · '));
              return el('li', { class: 'run-mark', style: tint[m.side] ? `--side:${tint[m.side]}` : null }, [clockless ? null : el('span', { class: 'play-when run-logo' }, [runLogo()]), el('span', { class: `play-text${clockless ? ' has-face' : ''}` }, [clockless ? runLogo() : null, runWords()]), chip()]);
            }
          }
        : null;
      const row = {
        key: `p|${JSON.stringify(what)}`,
        scoring: Boolean(p.scoring),
        moment: Boolean(m && !runs),
        make: () => {
          // A key play: its swing under its words (the score stays on the right).
          const line = playLine(e.league, p, side(p.team));
          if (m && !runs && delta) line.querySelector('.play-words')?.append(chip());
          // (A score tinted in the shirt its side wore, as the chart colours it.)
          const by = String(p.team) === String(e.home.id) ? 'home' : String(p.team) === String(e.away.id) ? 'away' : '';
          return el('li', { class: [p.scoring ? 'scoring' : '', m && !runs ? 'key' : ''].filter(Boolean).join(' '), style: (p.scoring || (m && !runs)) && tint[by] ? `--side:${tint[by]}` : null }, [
            // The period over the clock, a designed two lines in a narrow column.
            clockless ? null : el('span', { class: 'play-when' }, [sport === 'soccer' && period ? el('small', { text: period }) : null, el('span', { class: 'num', text: p.clock })]),
            line,
            p.home != null && p.away != null ? el('strong', { class: 'num', text: inOrder(e, [p.away, p.home]).join('-') }) : null
          ]);
        }
      };
      items.push(...(live ? [run, row] : [row, run]).filter(Boolean));
    }
    return playsNav(items, clockless, lw.plays);
  }
  // 陣容: each side a card of the one shape (sideSquad), every sport and
  // moment alike (the owner, 2026-10-23: starters shown one way across the
  // sports): who starts first (先發; baseball's 打序 and its pitchers; a
  // soccer game on, who's on the pitch and who's come off), then 替補, then
  // who's out (未上場 once it's over, 傷兵 before). A game to come with no
  // starters said yet: the squad by position, the probable ones marked.
  if (view === 'lineups' && d) {
    const en = L() === 'en';
    const W = (zh, eng) => (en ? eng : zh);
    const sport = LEAGUES[e.league]?.sport;
    const pos = p => (p.pos === 'SUB' ? '' : posZh(p.pos, sport, L()));
    const hurtOf = t => d.injuries?.find(x => x.team === String(t.id))?.list || [];
    const hurtRows = list => list.map(x => ({ ...x, status: x.status || (en ? 'Injured' : '傷兵') }));
    const sides = inOrder(e, [e.away, e.home]);
    const k = t => (t === e.away ? 0 : 1);
    const rostered = d.rosters.some(r => r.players.length);
    const cards = sides.map(t => {
      const id = String(t.id);
      // Baseball (MLB's box score: its whole active roster).
      const sq = d.squads?.[id];
      if (sq) {
        const lead = (list, f) => list.map(p => ({ ...p, jersey: f(p) }));
        if (sq.order.length)
          return sideSquad(tag(id), [
            { name: W('打序', 'Batting order'), list: lead(sq.order, p => (p.sub ? '' : String(p.slot))), note: p => (p.sub ? `${W('替補', 'Sub')} · ${pos(p)}` : pos(p)) },
            { name: W('投手', 'Pitchers'), list: sq.pitched, note: p => (p.starter ? W('先發', 'Starter') : W('後援', 'Relief')) },
            { name: W('牛棚', 'Bullpen'), list: sq.bullpen },
            { name: T('bench'), list: sq.bench, note: pos },
            { name: T('injuries'), list: hurtRows(hurtOf(t)), out: true }
          ], e.league, sport);
        const probable = d.lineups?.kind === 'mlb' ? [d.lineups.pitchers.away, d.lineups.pitchers.home][k(t)] : null;
        const isProbable = p => Boolean(probable) && ((probable.id && p.id === probable.id) || p.name === probable.name);
        const KIND = [['P', W('投手', 'Pitchers')], ['C', W('捕手', 'Catchers')], ['IF', W('內野手', 'Infielders')], ['OF', W('外野手', 'Outfielders')]];
        const kind = p => (/^(P|SP|RP|TWP)$/.test(p.pos) ? 'P' : p.pos === 'C' ? 'C' : /^(1B|2B|3B|SS|IF)$/.test(p.pos) ? 'IF' : 'OF');
        return sideSquad(tag(id), [...KIND.map(([key, name]) => ({ name, list: sq.all.filter(p => kind(p) === key).sort((a, b) => isProbable(b) - isProbable(a)), note: p => (isProbable(p) ? W('預計先發', 'Probable') : key === 'P' ? '' : pos(p)) })), { name: T('injuries'), list: hurtRows(hurtOf(t)), out: true }], e.league, sport);
      }
      // Soccer's line-ups (ESPN's, an hour or so before): on now, who's on
      // the pitch, who's come off, the bench; else 先發 and 替補, each sub's
      // minute by his name.
      const r = d.rosters.find(x => x.team === id && x.players.length);
      if (r) {
        const live = (d.status || e.status).state === 'in';
        const now = sport === 'soccer' && live ? onPitch([r])[0] : null;
        const mark = p => [pos(p), p.sentOff ? W('紅牌', 'Sent off') : p.subAt && (p.subbedIn || p.subbedOut) ? `${p.subbedOut ? '↓' : '↑'}${p.subAt}` : ''].filter(Boolean).join(' · ');
        const head = tag(id, r.formation);
        if (now) return sideSquad(head, [{ name: now.on.length < 11 ? W(`場上 · ${now.on.length} 人`, `On the pitch · ${now.on.length} men`) : W('場上', 'On the pitch'), list: now.on, note: mark }, { name: W('已下場', 'Off'), list: now.off, note: mark }, { name: T('bench'), list: now.bench, note: mark }], e.league, sport);
        return sideSquad(head, [{ name: W('先發', 'Starters'), list: r.players.filter(p => p.starter), note: mark }, { name: T('bench'), list: r.players.filter(p => !p.starter), note: mark }], e.league, sport);
      }
      // A game begun (basketball's box score): 先發, 替補, 未上場 and why.
      const box = d.players.find(p => p.team === id)?.tables[0]?.rows || [];
      // (Not the NFL's: its box score's first table is its passers; its 陣容 is its roster, below.)
      if (box.length && (d.status || e.status).state !== 'pre' && sport !== 'football') {
        const out = box.filter(x => x.dnp || !x.stats?.some(v => v !== '' && v != null));
        // (The inactive aren't in the box score at all: the injury report's, while it's tonight's.)
        const boxed = new Set(box.flatMap(x => [x.id, x.name].filter(Boolean)));
        const away = hurtRows(hurtOf(t)).filter(x => !boxed.has(x.id) && !boxed.has(x.name));
        return sideSquad(tag(id), [
          { name: W('先發', 'Starters'), list: box.filter(x => x.starter && !out.includes(x)), note: pos },
          { name: T('bench'), list: box.filter(x => !x.starter && !out.includes(x)), note: pos },
          { name: W('未上場', 'Did not play'), list: [...out.map(sat), ...away], out: true }
        ], e.league, sport);
      }
      // The NFL's: its roster by unit (進攻, 防守, 特勤), each by position; the hurt apart, with why.
      const units = sport === 'football' ? d.courtSquads?.[id]?.groups || [] : [];
      if (units.some(g => g.players.length)) {
        const hurtNow = new Map(hurtOf(t).map(x => [x.id || x.name, x]));
        const whyOf = p => hurtNow.get(p.id) || hurtNow.get(p.name);
        const UNIT = { offense: W('進攻', 'Offense'), defense: W('防守', 'Defense'), specialteam: W('特勤', 'Special teams') };
        const hurtList = units.flatMap(g => g.players).filter(p => whyOf(p) || p.injured);
        const byPos = list => [...list].sort((a, b) => posRank(a.pos, sport) - posRank(b.pos, sport));
        return sideSquad(tag(id), [...units.map(g => ({ name: UNIT[String(g.name).toLowerCase()] || g.name, list: byPos(g.players.filter(p => !hurtList.includes(p))), note: pos })), { name: T('injuries'), list: hurtList.map(p => ({ ...p, status: whyOf(p)?.status || (en ? 'Injured' : '傷兵'), what: whyOf(p)?.what || '', back: whyOf(p)?.back || '', comment: whyOf(p)?.comment || '' })), out: true }], e.league, sport);
      }
      // A game to come: the squad (its roster), the named starters first,
      // else by position; the hurt apart, with why.
      const people = [...(d.courtSquads?.[id]?.roster || [])].sort((a, b) => posRank(a.pos, sport) - posRank(b.pos, sport));
      if (!people.length) return null;
      const hurt = new Map(hurtOf(t).map(x => [x.id || x.name, x]));
      const why = p => hurt.get(p.id) || hurt.get(p.name);
      // (Nothing said yet: the five from its last game, named so: 上場先發, as on 概況.)
      const named = d.lineups?.kind === 'core' && !d.lineups.pending ? [d.lineups.away, d.lineups.home][k(t)] || [] : [];
      const isNamed = p => named.some(x => x.id === p.id);
      // (A named starter only in doubt (每日觀察, 出賽存疑) stays with the five, as 概況
      // draws them, his status by his position; one ruled out goes to 傷兵. 11-12: 76 人's
      // 上場先發 was three, LeBron James and Joel Embiid day-to-day.)
      const ruledOut = p => !why(p) || /缺陣|報銷|傷兵名單|禁賽|限制名單|^out\b|season|suspen|injured reserve|restricted/i.test(why(p).status || '');
      const out = people.filter(p => (why(p) || p.injured) && !(isNamed(p) && !ruledOut(p)));
      const starters = people.filter(p => !out.includes(p) && isNamed(p));
      const rest = people.filter(p => !out.includes(p) && !starters.includes(p));
      const startName = d.lineups?.last ? W('上場先發', 'Last game starters') : d.lineups?.projected ? W('預計先發', 'Expected starters') : W('先發', 'Starters');
      const startNote = p => [pos(p), why(p) ? injuryText(why(p).status) : ''].filter(Boolean).join(' · ');
      const groups = starters.length ? [{ name: startName, list: starters, note: startNote }, { name: T('bench'), list: rest, note: pos }] : byPosition([{ name: '', players: rest }], sport).map(g => ({ name: g.name, list: g.players }));
      // (Its comment too: 本季報銷 or 回歸待定 said as on 概況, never a date next season.)
      return sideSquad(tag(id), [...groups, { name: T('injuries'), list: out.map(p => ({ ...p, status: why(p)?.status || (en ? 'Injured' : '傷兵'), what: why(p)?.what || '', back: why(p)?.back || '', comment: why(p)?.comment || '' })), out: true }], e.league, sport);
    });
    if (cards.some(Boolean) || rostered) return el('div', { class: 'lineups q-sheet-pair' }, cards.filter(Boolean));
  }
  if (view === 'table') {
    const official = table?.length ? table : [{ name: '', rows: (d?.table || []).map(r => ({ id: r.id, name: r.team, short: r.team, logo: null, stats: r.stats })) }];
    // This game over (or the day's others) before the official table has it: counted in at once, as 賽事's table does.
    const sport = LEAGUES[e.league]?.sport;
    const recent = [...(ctx.recentOf?.(e.league) || []).filter(x => x.id !== e.id), { ...e, status: d?.status || e.status, home: { ...e.home, ...(d?.home || {}) }, away: { ...e.away, ...(d?.away || {}) } }];
    // (The games on now too, this one and the others at the same time, as they stand: Jay 2026-11-09.)
    const groups = table?.length && sport !== 'racing' ? tableNow(official, e.league, recent, { live: true }) : official;
    // A league by division (MLB's six): the divisions of this game's two sides.
    const mine = groups.filter(g => g.parent && g.rows.some(r => r.id === String(e.home.id) || r.id === String(e.away.id)));
    return standingsTables(mine.length ? mine : groups, e.league, { mark: [e.home.id, e.away.id], many: mine.length > 0 || groups.length > 1 });
  }
  return overview(d, e, table, nameOf, lw);
}

// YouTube's own play button, drawn in place (nothing to load).
const ytLogo = () => {
  const mark = el('span', { class: 'yt-icon', 'aria-hidden': 'true' });
  mark.innerHTML = '<svg viewBox="0 0 28 20"><path fill="#f00" d="M27.4 3.1A3.5 3.5 0 0 0 25 .6C22.8 0 14 0 14 0S5.2 0 3 .6A3.5 3.5 0 0 0 .6 3.1C0 5.3 0 10 0 10s0 4.7.6 6.9A3.5 3.5 0 0 0 3 19.4C5.2 20 14 20 14 20s8.8 0 11-.6a3.5 3.5 0 0 0 2.4-2.5C28 14.7 28 10 28 10s0-4.7-.6-6.9Z"/><path fill="#fff" d="m11.2 14.3 7.3-4.3-7.3-4.3v8.6Z"/></svg>';
  return mark;
};
// An ended game's highlights, opened in YouTube (its app on a phone): the
// video itself when it's known as the sheet opens (found on this device, or
// in Shared-Data's pack of recent games), named for what it is (官方精華 · MLB
// · 20:12, 愛爾達精華, 全場精華 for the NBA's one channel), else YouTube's
// search, said so. Drawn once, never changed under the reader: a video found
// while it's open is kept for the next time it's opened. A game the recent
// pack has let go waits for its month of Shared-Data's season (a row the
// same size, its words only), then is drawn so.
const HL_NAME = { extended: ['完整精華', 'Extended highlights'], official: ['官方精華', 'Official highlights'], elta: ['愛爾達精華', 'ELTA highlights'], full: ['全場精華', 'Full-game highlights'], search: ['搜尋精華影片', 'Search for highlights'] };
function highlights(e, waited = false) {
  if (e?.status?.state !== 'post' || e.status.void) return null;
  const en = L() === 'en';
  if (!waited && !knownHighlights(e) && watchMonthWanted(e)) {
    const wait = el('div', { class: 'yt-link search' }, [ytLogo(), el('span', { class: 'yt-text' }, [el('strong', { text: HL_NAME.search[en ? 1 : 0] }), el('small', { class: 'one-line', text: en ? 'Finding the video…' : '找這場的影片…' })]), el('span', { class: 'yt-go', text: '›' })]);
    loadWatchMonth(e, packJson).then(() => wait.isConnected && wait.replaceWith(highlights(e, true) || ''));
    return wait;
  }
  const v = knownHighlights(e);
  const kind = highlightsKind(v);
  // (Found now: the row becomes the video's, not the search's.)
  const node = el('a', { class: `yt-link${v ? '' : ' search'}`, href: v ? videoUrl(v.id) : searchUrl(e), target: '_blank', rel: 'noopener' }, [
    ytLogo(),
    el('span', { class: 'yt-text' }, [el('strong', { text: HL_NAME[kind][en ? 1 : 0] }), el('small', { class: 'one-line', text: v ? [v.channel, v.length].filter(Boolean).join(' · ') : 'YouTube' })]),
    el('span', { class: 'yt-go', text: '›' })
  ]);
  if (!v) findHighlights(e, (url, o) => proxyJson(url, o)).then(f => f && node.isConnected && node.replaceWith(highlights(e, true))).catch(() => {});
  return node;
}

// The overview: the teams side by side, what the match is (where, when, TV),
// the win probability, each side's leaders, the season series and injuries.
function overview(d, e, table, nameOf, { line = null, wait = { summary: true, line: true }, coming = null, cup = null, met = null } = {}) {
  // (A read still coming: its part held in the shape that's coming, holdShape.
  // The game's own page still coming too, past the 3 s the first drawing
  // waits for it: what's drawn with it held, a read that's in or not.)
  const early = !d && !wait.summary;
  const still = k => Boolean(coming?.has(k) || (early && (k === 'form' || coming?.asked?.has(k))));
  const sides = inOrder(e, [e.away, e.home]);
  const places = sides.map(s => placeOf(table, s.id));
  const sm = side => d?.byId?.[side.id] || side;
  // Each side's form in this game's competition, as on its team card opened
  // from here (leagueForm): a soccer club's cup games left out once its
  // season's in; ESPN's last five (every competition) under three there yet.
  const forms = sides.map(s => {
    const own = d?.seasonGames && leagueForm(d.seasonGames, s.id, e.league, Date.parse(e.start));
    if (own) return own.map(x => ({ result: resultFor(x, s.id), opp: sidesFor(x, s.id).them.short || '', score: sidesOf(x).map(t => t.score).join('-') }));
    const games = d?.seasonGames === undefined ? [] : d?.form.find(f => f.team === s.id)?.games || [];
    // ESPN's last five reach back into the preseason (a 2-0 team showed 敗勝勝勝勝,
    // Jay 2026-10-26): no more than the games its record counts.
    const played = /^\d+(-\d+)+$/.test(sm(s).record || '') ? sm(s).record.split('-').reduce((n, x) => n + +x, 0) : null;
    return played == null ? games : games.slice(Math.max(0, games.length - played));
  });
  const compareRows = [
    // The record: the feed's, else the table's wins and losses.
    // (A game long over: its record then, said so, never read as today's.)
    [(d?.status || e.status).state === 'post' && Date.now() - Date.parse(e.start) > 36 * 3_600_000 ? (L() === 'en' ? 'Record then' : '當時戰績') : T('record'), ...sides.map((s, i) => sm(s).record || s.record || (places[i]?.row?.stats?.W != null ? `${places[i].row.stats.W}-${places[i].row.stats.L}` : '—'))],
    places.some(Boolean) ? [T('standing'), ...places.map(p => (p ? placeCell(p, (table?.length || 0) > 1) : '—'))] : null,
    ...(places.every(Boolean) ? keyStats(e.league, places) : [])
  ].filter(Boolean);
  // (The table still being read: its rows held in their shape, 名次 and the sport's figures, BLANK.)
  const tableHeld = still('table') && !places.some(Boolean) ? [T('standing'), ...keyNames(e.league)] : [];
  const compare = el('div', { class: 'compare' }, [
    el('div', { class: 'cmp-head' }, sides.map((x, i) => cmpTeam(x, i ? 'home' : 'away', e.league)).flatMap((x, i) => (i ? [el('span', { class: 'cmp-vs', text: 'vs' }), x] : [x]))),
    ...compareRows.map(([label, a, h]) => el('div', { class: 'cmp-row' }, [cmpValue(a), el('span', { text: label }), cmpValue(h)])),
    // (名次 with its group under it, as a table of conferences or groups has it: all but football's leagues.)
    ...tableHeld.map((label, i) => holdShape(el('div', { class: 'cmp-row' }, [cmpValue(i || LEAGUES[e.league]?.sport === 'soccer' ? BLANK2 : [BLANK2, BLANK2]), el('span', { class: 'cmp-k', text: label }), cmpValue(i || LEAGUES[e.league]?.sport === 'soccer' ? BLANK2 : [BLANK2, BLANK2])]))),
    forms.some(f => f.length)
      ? el('div', { class: 'cmp-row form' }, [formPills(forms[0]), el('span', { text: T('form') }), formPills(forms[1])])
      : still('form')
        ? holdShape(el('div', { class: 'cmp-row form' }, [formPills(FORM_HELD), el('span', { class: 'cmp-k', text: T('form') }), formPills(FORM_HELD)]))
        : null
  ]);
  const when = new Date(e.start);
  // Where to watch has its own card when there's a link to it (a schedule's channel, Apple TV); the list here otherwise.
  const exactTv = e.status.state !== 'post' && tvOf(e).some(b => b.exact);
  const info = [
    // (ELTA's slot for a game whose time isn't set: under it, on a line of its own.)
    // A game over: when it ended, under the start (the last play's own clock; the owner, 2026-10-14).
    ['🕒', T('kickoff'), [el('span', { class: 'nb', text: `${dayLabel(localDate(when.getTime()), { long: true })} ${timeText(e)}` }), e.timeTbd && e.timeFrom === 'elta' ? el('small', { class: 'info-sub', text: L() === 'en' ? `ELTA's slot ${clock(e.start)}` : `愛爾達暫排 ${clock(e.start)}` }) : null, d?.endedAt ? el('small', { class: 'info-sub nb', text: endedText(d.endedAt, e.start) }) : null].filter(Boolean)],
    // The ground, and its city on a line of its own (each said apart: a ground's name never broken by its city's).
    ['📍', T('venue'), d?.venue || e.venue || d?.city ? [d?.venue || e.venue ? zhLater(d?.venue || e.venue) : null, d?.city ? el('small', { class: 'muted venue-city' }, [zhLater(d.city)]) : null].filter(Boolean) : ''],
    // Each channel on a line of its own (two in a row ran onto a second line mid-name).
    exactTv ? null : ['📺', T('tv'), tvOf(e).length ? tvOf(e).map(b => el('span', { class: 'nb info-line', text: tvName(b) })) : T('noTw')],
    // Each part whole on a line ("2-1 領先" never split; a name never broken).
    // The round, then how the series stands under it (a line each: " · " between them wrapped, the dot left hanging).
    stageTag(e, L()) ? ['🏅', T('stage'), [el('span', { class: 'nb', text: stageTag(e, L()) }), seriesText(e) ? el('small', { class: 'info-sub', text: seriesText(e) }) : null].filter(Boolean)] : null,
    // (球場天氣: ESPN says none for a CPBL game; a known park's forecast for the game's hours, read from the phone.)
    ['🌤', T('weather'), weatherText(d?.weather) || parkWeather(e, d)],
    ['👥', T('attendance'), d?.attendance ? Number(d.attendance).toLocaleString(L() === 'en' ? 'en-US' : 'zh-TW') : ''],
    ['🧑‍⚖️', T('officials'), joinNodes((d?.officials || []).slice(0, 3).map(x => el('span', { class: 'nb', text: x })), L() === 'en' ? ', ' : '、')],
    // ESPN's note ("ALWC - Game 1") only where the stage tag doesn't already say it.
    ['🏆', T('competition'), joinNodes([leagueName(e.league, L()), stageTag(e, L()) && L() !== 'en' ? '' : zhLater(e.note)], ' · ')]
  ]
    .filter(Boolean)
    .filter(([, , v]) => v && (!Array.isArray(v) || v.length));
  const leadersBy = sides.map(s => (d?.leaders || []).filter(l => l.team === s.id && l.name).slice(0, 4));
  // (A game over: those in its box score, who sat out, are 未上場's, not 傷兵's too.)
  const boxed = new Set((d?.status || e.status).state === 'post' ? (d?.players || []).flatMap(p => p.tables.flatMap(tb => tb.rows.flatMap(r => [r.id, r.name]))).filter(Boolean) : []);
  const hurtNow = (d?.injuries || []).map(t => ({ ...t, list: t.list.filter(x => !boxed.has(x.id) && !boxed.has(x.name)) }));
  const part = {
    replay: replayLink(e),
    highlights: highlights(e),
    // (A guest club from outside the league has no record or place to set beside the other's.)
    // (The records alone, the hero's already: no card of one row.)
    matchup: e.home.guest || e.away.guest || (compareRows.length + tableHeld.length < 2 && !forms.some(f => f.length) && !still('form')) ? null : card(T('matchup'), compare),
    win: winCard(d, e, line, wait),
    onField: onFieldCard(d, e, nameOf),
    lineups: lineupCard(d?.lineups, d, e, nameOf, still('lineups')),
    leaders: leadersBy.some(x => x.length)
      ? card(
          T('leaders'),
          leaderCols(
            leadersBy.map((list, i) =>
              el('div', {}, [
                el('p', { class: 'mini-h' }, [teamTag(sides[i], sides[i].short || sides[i].name, e.league)]),
                ...list.map(l => el('button', { class: 'leader', type: 'button', disabled: l.id ? null : true, onclick: () => l.id && ctx.openPlayer(e.league, l.id, { name: l.full || l.name, logo: l.headshot }) }, [personPic({ ...l, name: l.full || l.name }, e.league, 'sm round'), el('span', { class: 'leader-text' }, [el('small', { text: statName(l.stat, L(), { sport: LEAGUES[e.league]?.sport }) }), el('span', {}, [fitName(el('strong'), playerName(l.full || l.name, 'full', l.name), shortWords(l.full || l.name)), el('b', { class: 'num', text: leaderValue(l.value, L()) })])])]))
              ])
            )
          )
        )
      : null,
    season: seasonLeadCard(d?.seasonLead, e) || (still('season') ? holdShape(seasonLeadCard(leadHeld(e), e)) : null),
    series: d?.series[0]?.h2h?.n ? h2hCard(d.series[0], e) : (d?.meetings || met)?.h2h?.n ? h2hCard(d?.meetings || met, e, { open: true, noDraw: !(d?.meetings || met).h2h.draws }) : d?.series[0]?.games?.length && ownSeriesCard(d.series[0], e) ? ownSeriesCard(d.series[0], e) : d?.series.length && d.series[0].summary && d.series[0].events.some(x => x.done) ? card(T('series'), el('p', { class: 'series-text', text: seriesZh(d.series[0].summary, e) }), { sub: { season: L() === 'en' ? 'Regular season' : '例行賽', playoff: L() === 'en' ? 'Playoffs' : '季後賽' }[d.series[0].kind] || '' }) : null,
    // A game over: who sat it out (its box score's), then who was out hurt (no one twice).
    satOut: (d?.status || e.status).state === 'post' ? satOutCard(d, e) : null,
    injuries: hurtNow.some(i => i.list.length)
      ? card(
          T('injuries'),
          el(
            'div',
            { class: 'injuries' },
            hurtNow
              .filter(i => i.list.length)
              // The cards' order (soccer home first, the rest away first).
              .sort((x, y) => ((x.team === String(e.home.id)) - (y.team === String(e.home.id))) * (homeFirst(e) ? -1 : 1))
              // Each one as the team's page has him (Jay, 2026-10-22: the why only
              // there): the status, what's wrong and when he's back.
              .map(i => el('div', {}, [el('p', { class: 'mini-h' }, [tagOf(d, e)(i.team)]), injuryBox(i.list.map(x => (/^rest$/i.test(x.detail) ? { ...x, status: L() === 'en' ? 'Rest' : '休息' } : x)), e.league)]))
          )
        )
      : still('injuries')
        ? holdShape(card(T('injuries'), el('div', { class: 'injuries' }, sides.map(t => el('div', {}, [el('p', { class: 'mini-h' }, [tagOf(d, e)(String(t.id))]), injuryBox(blanks(INJ_SHOWN).map(x => ({ ...x, whatText: BLANK, label: BLANK2 })), e.league)])))))
        : null,
    cup: cup ? cupCard(cup, e) : still('cup') ? holdShape(cupCard(null, e)) : null,
    group: groupCard(d, e, table),
    tv: exactTv ? twCard(e.league, e) : null,
    info: card(T('matchInfo'), el('ul', { class: 'info-list' }, info.map(([, k, v]) => el('li', {}, [el('span', { class: 'info-k', text: k }), el('span', { class: 'info-v' }, [].concat(v))]))))
  };
  // One order whatever the game's moment (the owner, 2026-10-21: the page
  // before, during and after alike), only what's in it changing: the replay
  // and highlights once it's over, who's on (or starts), the chance, who
  // leads, the matchup, the season, the series, the rest.
  const ORDER = ['replay', 'highlights', 'onField', 'win', 'leaders', 'matchup', 'cup', 'group', 'season', 'series', 'satOut', 'injuries', 'tv', 'info'];
  // (A wide sheet: dealt into two columns, each card to the shorter one, the
  // tops level, kit flowColumns; Jay 2026-11-01, a phone on its side: CSS
  // columns left one side a card lower and ending far short of the other.)
  // (Before the start ESPN's 數據領先 are the season's: 本季數據領先 says the
  // same and more, so only that one; Jay's 76人 v 騎士 page had both.)
  // (While they're read, too: their card's place held, not ESPN's there first and swapped.)
  if ((d?.status || e.status).state === 'pre' && (part.season || still('season'))) part.leaders = null;
  // (A part that was held: the real one fades in, once, in its place.)
  const was = coming ? heldParts.get(coming) || heldParts.set(coming, new Set()).get(coming) : null;
  for (const [k, n] of Object.entries(part)) {
    if (!n || !was) continue;
    if (n.classList?.contains('q-wait')) was.add(k);
    else if (was.delete(k)) {
      n.classList.add('fade-in');
    }
  }
  return el('div', { class: 'stack q-flow q-flow-2' }, ORDER.map(k => part[k] || (k === 'onField' ? part.lineups : null)));
}
// The parts drawn held on a game's page (by its reads, overview's coming): the real one fades in once.
const heldParts = new WeakMap();
// A part still being read, in the shape that's coming (kit waiting: its
// words and faces a quiet shimmer; its title, the sides' names and the rows'
// names as they are).
const holdShape = shape => (shape ? kitUI.waiting(shape, { keep: '.card-h > span:first-child, .mini-h, .cmp-k' }) : null);
// Stand-ins for a held part's rows: a name of four characters (never seen:
// the kit draws them as a bar; not blank spaces, which hang past a line's end), an empty face.
const BLANK = '口口口口';
const BLANK2 = '口口';
const blanks = n => Array.from({ length: n }, () => ({ id: '', name: BLANK, full: BLANK, short: BLANK, pos: '', jersey: '口', stand: true }));
const FORM_HELD = Array.from({ length: 5 }, () => ({ result: '', opp: '', score: '' }));
// Who starts, in the shape that comes for the sport: an NBA side's five, a football side's eleven, MLB's starting pitchers.
const lineupsHeld = e =>
  e.league === 'mlb'
    ? { kind: 'mlb', pitchers: { away: blanks(1)[0], home: blanks(1)[0] }, order: { away: [], home: [] } }
    : LEAGUES[e.league]?.sport === 'soccer'
      ? { kind: 'soccer', away: { formation: '', players: blanks(11) }, home: { formation: '', players: blanks(11) } }
      : { kind: 'core', away: blanks(5), home: blanks(5), last: true };
// 本季數據領先's rows while it's read: as many as its league's card last had (lib/leaders.mjs leadRows).
const leadHeld = e => {
  const n = leadRows(e.league);
  const side = () => ({ stats: Array.from({ length: n }, (_, i) => ({ key: `_${i}`, zh: BLANK, en: BLANK, list: [{ ...blanks(1)[0], value: BLANK2 }] })) });
  return { a: side(), h: side() };
};

// 本季數據領先, side by side: each stat both teams have, its leader on each
// side (in the cards' order), the first eight of them.
function seasonLeadCard(lead, e) {
  if (!lead) return null;
  const sport = LEAGUES[e.league]?.sport;
  const en = L() === 'en';
  // (Each stat the two share, whichever source each came from: the file's totalGoals is ESPN's goalsLeaders.)
  const twin = st => lead.h.stats.find(x => statKind(x.key) === statKind(st.key));
  const both = lead.a.stats.filter(twin).slice(0, 8);
  if (!both.length) return null;
  // (A real card's rows noted: the next one held as tall.)
  if (!String(both[0].key).startsWith('_')) leadRows(e.league, both.length);
  const side = (st, x) =>
    el('button', { class: 'leader', type: 'button', onclick: () => openLeader(e.league, x) }, [
      personPic({ ...x, name: x.full || x.name }, e.league, 'sm round'),
      el('span', { class: 'leader-text' }, [fitLine(el('small', { class: 'one-line', text: leaderLabel(st, sport, en) })), el('span', {}, [fitName(el('strong'), playerName(x.full || x.name, 'full', x.name), shortWords(x.full || x.name)), el('b', { class: 'num', text: x.value })])])
    ]);
  return card(
    en ? 'Season leaders' : '本季數據領先',
    // (A column a team, each under its name: on a phone too narrow for two, one above the other.)
    leaderCols(
      inOrder(e, [
        { t: e.away, of: st => st.list[0] },
        { t: e.home, of: st => twin(st).list[0] }
      ]).map(({ t, of }) => el('div', {}, [el('p', { class: 'mini-h' }, [teamTag(t, t.short || t.name, e.league)]), ...both.map(st => side(st, of(st)))]))
    ),
    { sub: leadersSeason(lead.a, sport, en) }
  );
}

// 先發陣容 on 概況, before the start, one card in every sport: each side
// under its name, its starters as 陣容's rows (number or place in the order,
// face, name, position), and in the corner whether they're 已公布, 預計 or
// 上場先發. MLB's probable pitcher heads his side's batting order; soccer's
// eleven come with ESPN's line-ups (about an hour before); until a sport's
// are said, when they will be.
function lineupCard(l, d, e, nameOf, coming = false) {
  if ((d?.status || e.status).state !== 'pre') return null;
  const en = L() === 'en';
  const W = (zh, eng) => (en ? eng : zh);
  const sport = LEAGUES[e.league]?.sport;
  const sides = inOrder(e, [e.away, e.home]);
  const k = t => (t === e.away ? 0 : 1);
  const pos = p => (p.pos === 'SUB' ? '' : posZh(p.pos, sport, L()));
  // (Each side's name and rows held together, as 陣容's are: the card's gap only between the sides, Jay 2026-10-28.)
  const side = (t, list, note = pos, extra = '') => (list.length ? [el('div', {}, [el('p', { class: 'mini-h' }, [teamTag(t, [nameOf(t.id), extra].filter(Boolean).join(' · '), e.league)]), squadList(list, e.league, sport, note, { bare: true })])] : []);
  const title = W('先發陣容', 'Starting lineups');
  const pending = text => card(title, el('p', { class: 'muted small', text }));
  const xi = sides.map(t => d?.rosters?.find(r => r.team === String(t.id) && r.players.some(p => p.starter)));
  if (sport === 'soccer' && xi.some(Boolean))
    return card(title, el('div', { class: 'injuries' }, sides.flatMap((t, i) => (xi[i] ? side(t, xi[i].players.filter(p => p.starter), pos, xi[i].formation) : []))), { sub: W('已公布', 'Announced') });
  // Still being read: its place held in the shape that comes.
  if (!l && coming) return holdShape(lineupCard(lineupsHeld(e), d, e, nameOf));
  // Not named yet: each side's eleven from its last game, said so (上場先發); the real one about an hour before.
  if (sport === 'soccer' && l?.kind === 'soccer')
    return card(title, el('div', { class: 'injuries' }, sides.flatMap(t => [l.away, l.home][k(t)] ? side(t, [l.away, l.home][k(t)].players, pos, [l.away, l.home][k(t)].formation) : [])), { sub: W('上場先發', 'Last game') });
  if (sport === 'soccer') return Date.parse(e.start) - Date.now() < 2 * 86_400_000 ? pending(W('開賽前約 1 小時公布。', 'Named about an hour before kick-off.')) : null;
  if (!l) return null;
  if (l.kind === 'mlb') {
    // Each side: its probable pitcher (待定 under an empty face while MLB
    // hasn't named him), then its batting order once posted.
    const posted = sides.some(t => [l.order.away, l.order.home][k(t)].length);
    const of = t => [{ ...([l.pitchers.away, l.pitchers.home][k(t)] || { id: '', name: W('待定', 'TBD'), tbd: true }), jersey: '', probable: true }, ...[l.order.away, l.order.home][k(t)].map((p, i) => ({ ...p, jersey: String(i + 1) }))];
    return card(
      title,
      el('div', { class: 'injuries' }, sides.flatMap(t => side(t, of(t), p => (p.tbd ? '' : p.probable ? W('先發投手', 'Starting pitcher') : pos(p))))),
      { sub: posted ? W('打序已公布', 'Batting orders posted') : W('打序賽前數小時公布', 'Batting orders hours before') }
    );
  }
  if (l.pending) return pending(W('開賽前約 30 分鐘公布。', 'Named about 30 minutes before tip-off.'));
  return card(
    title,
    el('div', { class: 'injuries' }, sides.flatMap(t => side(t, [l.away, l.home][k(t)]))),
    // (RotoWire's: expected hours before, confirmed once each team says it.)
    // (Nothing said for this game yet: each side's five last time out, 上場先發.)
    { sub: l.last ? W('上場先發', 'Last game') : l.projected ? W('預計先發', 'Expected') : !l.confirmed || (l.confirmed.away && l.confirmed.home) ? W('已公布', 'Announced') : W('預計先發', 'Expected') }
  );
}

// "結束 21:26" (another day's: "結束 10/15 01:02"); English "Ended 21:26".
function endedText(at, start) {
  const en = L() === 'en';
  const day = localDate(Date.parse(at)) !== localDate(Date.parse(start)) ? `${dayLabel(localDate(Date.parse(at)))} ` : '';
  return `${en ? 'Ended' : '結束'} ${day}${clock(at)}`;
}
// A game on: who's on the court or the pitch now (lib/onfield.mjs), in the
// starting lineups' place and look, drawn again with each refresh (5 s).
// Basketball: each five with their points, rebounds and assists (fouls
// from the fourth, the trouble); soccer: each side's players on the pitch in
// the formation's order, a sub with the minute he came on, a side down to
// ten said so.
function onFieldCard(d, e, nameOf) {
  if (!d || (d.status || e.status).state !== 'in') return null;
  const en = L() === 'en';
  const sport = LEAGUES[e.league]?.sport;
  const sides = inOrder(e, [e.away, e.home]).map(t => String(t.id));
  const order = list => sides.map(id => list.find(x => x.team === id)).filter(Boolean);
  if (sport === 'basketball') {
    const five = order(onCourt(d.players));
    if (!five.length) return null;
    const shirt = shirtsOf(d, e);
    // A stop (a timeout, a period's end, half-time): said in the card's
    // corner in 即時's place, and the ↑ only on who came on in it (every
    // one who'd ever come on wore it, all ten by the second quarter). With
    // subs in it the five shown are the five to come (接下來上場); without,
    // the five on before it (休息前在場).
    const W = (zh, eng) => (en ? eng : zh);
    const half = /HALFTIME/.test((d.status || e.status).name || '');
    const stop = d.stop || (half ? { kind: 'period', on: [] } : null);
    const stopOn = new Set(stop?.on || []);
    const stopWord = !stop ? '' : half ? W('中場休息', 'Halftime') : stop.kind === 'timeout' ? W('暫停', 'Timeout') : W('節間休息', 'Break');
    const sub = stop ? `${stopWord} · ${stopOn.size ? W('接下來上場', 'Up next') : W('休息前在場', 'Last on')}` : en ? 'Live' : '即時';
    const arrow = p => (stop ? stopOn.has(p.id) : !(p.starter && !p.cameOn));
    // Each side's five as a row of faces (no court: a basketball position
    // is no place on the floor): the number; a green ↑ at the corner for one
    // who came on (off the bench, or a starter back from a rest; soccer's sub on), and under the name 先發 or 替補 in
    // words (the owner, 2026-10-13: a corner mark for a starter went
    // unseen); his points, then rebounds and assists, fouls from the fourth
    // in red. Under the row, the side's starters sitting now.
    const tile = (p, colour) =>
      el('button', { class: 'five-tile', type: 'button', style: `--shirt:${colour}`, 'aria-label': `${p.full || p.name}${p.starter ? (en ? ', starter' : '，先發') : en ? ', off the bench' : '，替補'}`, onclick: () => p.id && ctx.openPlayer(e.league, p.id, { name: p.full || p.name, logo: p.headshot }) }, [
        el('span', { class: 'pm-face' }, [personPic({ ...p, name: p.full || p.name }, e.league, 'pm-pic'), p.jersey ? el('span', { class: 'pm-num num', style: `color:${inkOn(colour)}`, text: p.jersey }) : null, arrow(p) ? el('span', { class: 'pm-sub on', 'aria-hidden': 'true', text: '↑' }) : null]),
        el('span', { class: 'pm-name one' }, [playerName(p.full || p.name, 'short', tileName(p))]),
        // Said in words, not a mark to learn: 先發 or 替補 (the green ↑ on the face too).
        el('span', { class: `five-role${p.starter ? ' starter' : ''}`, text: p.starter ? (en ? 'Starter' : '先發') : en ? 'Bench' : '替補' }),
        el('strong', { class: 'five-pts num', text: en ? `${p.line.pts || 0} PTS` : `${p.line.pts || 0} 分` }),
        el('small', { class: 'five-more num' }, [en ? `${p.line.reb || 0} R ${p.line.ast || 0} A` : `${p.line.reb || 0}板 ${p.line.ast || 0}助`, Number(p.line.pf) >= 4 ? el('b', { class: 'foul-trouble', text: en ? ` ${p.line.pf}PF` : ` ${p.line.pf}犯` }) : null])
      ]);
    // The side's starters sitting now, by name (a tap opens each).
    // On one line (the owner: chips took too much room): each a face in his
    // team's ring, a tap opening him on 本場 (his name said to VoiceOver).
    const resting = s =>
      s.resting.length
        ? el('div', { class: 'five-resting' }, [
            el('span', { class: 'muted', text: en ? 'Starters sitting' : '先發休息' }),
            ...s.resting.map(p => el('button', { class: 'rest-face', type: 'button', style: `--shirt:${shirt[s.team]}`, 'aria-label': `${p.full || p.name}, ${en ? `${p.line.pts || 0} points` : `${p.line.pts || 0} 分`}`, title: surnameOf(p), onclick: () => p.id && ctx.openPlayer(e.league, p.id, { name: p.full || p.name, logo: p.headshot }) }, [personPic({ ...p, name: p.full || p.name }, e.league, 'rest-pic round')]))
          ])
        : null;
    return card(en ? 'On the court' : '場上球員', el('div', { class: 'five-sides' }, five.map(s => el('div', {}, [el('p', { class: 'mini-h' }, [tagOf(d, e)(s.team)]), fitFive(el('div', { class: 'five-row' }, s.players.map(p => tile(p, shirt[s.team])))), resting(s)]))), { sub });
  }
  if (sport === 'baseball' && d.field) return card(en ? 'On the field' : '場上球員', diamondView(d, e, nameOf), { sub: en ? 'Live' : '即時' });
  if (sport === 'soccer') {
    const xi = order(onPitch(d.rosters));
    if (xi.length < 2) return null;
    return card(en ? 'On the pitch' : '場上球員', el('div', {}, [pitchView(xi, d, e, nameOf), subsList(xi, tagOf(d, e), e.league)]), { sub: en ? 'Live' : '即時' });
  }
  return null;
}
// The pitch as a broadcast draws it: the away side in the top half
// attacking down, the home side in the bottom half attacking up, each
// player a shirt in his team's colour with his number, in his place in the
// formation (lib/onfield.mjs pitchSpots), his name under it; one who came
// on with a green ↑. A side's name and shape at its own end.
function pitchView([away, home], d, e, nameOf) {
  const en = L() === 'en';
  const shirt = shirtsOf(d, e);
  const [awayShirt, homeShirt] = [shirt[away.team], shirt[home.team]];
  const surname = surnameOf;
  // His face in a ring of his team's colour, his number on it; a sub on with a green ↑. A tap: his page.
  const marker = (p, x, y, shirt) =>
    el('button', { class: 'pm', type: 'button', style: `left:${(x * 100).toFixed(1)}%;top:calc(var(--pm-pad) + ${y.toFixed(4)} * (100% - 2 * var(--pm-pad)));--shirt:${shirt}`, 'aria-label': `${p.name}${p.subbedIn ? (en ? ', came on' : '，替補上場') : ''}`, onclick: () => p.id && ctx.openPlayer(e.league, p.id, { name: p.name, logo: p.headshot }) }, [
      el('span', { class: 'pm-face' }, [personPic(p, e.league, 'pm-pic'), p.jersey ? el('span', { class: 'pm-num num', style: `color:${inkOn(shirt)}`, text: p.jersey }) : null, p.subbedIn ? el('span', { class: 'pm-sub on', 'aria-hidden': 'true', text: '↑' }) : null]),
      // One line, a long surname smaller (fitted to the marker below), never broken at its hyphen.
      el('span', { class: oneLineName(surname(p)) }, [playerName(p.full || p.name, 'short', surname(p))])
    ]);
  const spots = [
    // The away side's left is the screen's right, its goal at the top.
    ...pitchSpots(away.held, away.formation).filter(s => !s.p.sentOff).map(s => marker(s.p, 1 - s.x, s.y / 2, awayShirt)),
    ...pitchSpots(home.held, home.formation).filter(s => !s.p.sentOff).map(s => marker(s.p, s.x, 1 - s.y / 2, homeShirt))
  ];
  const label = s => el('p', { class: 'pitch-team' }, [el('strong', {}, [tagOf(d, e)(s.team)]), el('span', { class: 'num', text: [s.formation, s.on.length < 11 ? (en ? `${s.on.length} men` : `${s.on.length} 人`) : ''].filter(Boolean).join(' · ') })]);
  const pitch = el('div', { class: 'pitch' }, [el('div', { class: 'pitch-lines', 'aria-hidden': 'true', html: PITCH_LINES }), ...spots]);
  fiveWatch?.observe(pitch);
  return el('div', { class: 'pitch-wrap soccer-pitch' }, [label(away), pitch, label(home)]);
}
// Baseball's field as a broadcast draws it (MLB's own word on who's where,
// espn.mjs summary's d.field): the side in the field, each of the nine a
// face at his position in his team's colour, the batter by the plate in
// his; the bases with a runner lit, and under it the inning, the outs, the
// batter and who's on. A face opens the player (ESPN's, found by name).
const RUNNER_SPOTS = [[70, 66], [50, 47], [30, 66]];
const FIELD_SPOTS = { P: [50, 66], C: [50, 91], '1B': [80, 53], '2B': [63, 44], SS: [37, 44], '3B': [20, 53], LF: [20, 29], CF: [50, 16], RF: [80, 29] };
function diamondView(d, e, nameOf) {
  const en = L() === 'en';
  const f = d.field;
  const shirt = shirtsOf(d, e);
  const [fieldSide, batSide] = f.fielding === 'home' ? [e.home, e.away] : [e.away, e.home];
  const rows = new Map((d.players || []).flatMap(p => p.tables.flatMap(tb => tb.rows)).map(r => [personKey(r.full || r.name), r]));
  // A pitcher just in (or a pinch runner) is on the field before he's in the
  // box score: the whole active roster (陣容's, ESPN's ids) finds him.
  const squad = new Map(Object.values(d.squads || {}).flatMap(sq => sq.all || []).filter(p => p.id).map(p => [personKey(p.name), p]));
  const who = full => {
    const r = rows.get(personKey(full))?.id ? rows.get(personKey(full)) : squad.get(personKey(full));
    return { id: r?.id || '', name: full, full, short: r?.name || '', headshot: r?.headshot || null };
  };
  const marker = (full, [x, y], colour, label = '', cls = '') => {
    if (!full) return null;
    const p = who(full);
    return el('button', { class: `pm${cls ? ` ${cls}` : ''}`, type: 'button', style: `left:${x}%;top:${y}%;--shirt:${colour}`, 'aria-label': `${label ? `${label} ` : ''}${full}`, onclick: () => p.id && ctx.openPlayer(e.league, p.id, { name: full, logo: p.headshot }) }, [
      el('span', { class: 'pm-face' }, [personPic(p, e.league, 'pm-pic'), label ? el('span', { class: 'pm-num', style: `color:${inkOn(colour)}`, text: label }) : null]),
      el('span', { class: oneLineName(tileName({ name: full, full, short: p.short || full.split(' ').slice(1).join(' ') || full })) }, [playerName(full, 'short', tileName({ name: full, full, short: p.short || full.split(' ').slice(1).join(' ') || full }))])
    ]);
  };
  const posWord = k => (en ? k : posZh(k, 'baseball', 'zh').replace(/手$/, '').replace('外野', '外'));
  const lit = f.runners.map(Boolean);
  const field = el('div', { class: 'diamond-field' }, [
    el('div', { class: 'pitch-lines', 'aria-hidden': 'true', html: diamondLines(lit) }),
    ...Object.entries(FIELD_SPOTS).map(([k, at]) => marker(f.defense[k], at, shirt[String(fieldSide.id)], posWord(k))),
    marker(f.batter, [31, 86], shirt[String(batSide.id)], en ? 'AB' : '打'),
    // Each runner on his base: a smaller face, his base on it, no name (the
    // line under the field names him; a name here ran over the infielders'),
    // the corner infielders a step off the bag; a tap opens him as any other.
    ...f.runners.map((r, i) => marker(r, RUNNER_SPOTS[i], shirt[String(batSide.id)], en ? ['1B', '2B', '3B'][i] : ['一', '二', '三'][i], 'runner'))
  ]);
  fiveWatch?.observe(field);
  const half = en ? `${f.top ? 'Top' : 'Bottom'} ${f.inning}` : `${f.inning} 局${f.top ? '上' : '下'}`;
  const bases = en ? ['1st', '2nd', '3rd'] : ['一壘', '二壘', '三壘'];
  const on = f.runners.map((r, i) => (r ? `${bases[i]} ${surnameOf({ name: r, short: who(r).short || r })}` : '')).filter(Boolean);
  return el('div', { class: 'pitch-wrap' }, [
    el('p', { class: 'pitch-team' }, [el('strong', {}, [teamTag(fieldSide, `${nameOf(String(fieldSide.id))} ${en ? 'in the field' : '守備'}`, e.league)]), el('span', { class: 'num', text: `${half} · ${en ? `${f.outs} out` : `${f.outs} 出局`}` })]),
    field,
    el('p', { class: 'diamond-at-bat' }, [
      teamTag(batSide, `${nameOf(String(batSide.id))} ${en ? 'batting' : '進攻'}${f.batter ? ` · ${en ? '' : '打者 '}${who(f.batter).short || f.batter}${f.order ? (en ? ` (#${Math.floor(f.order / 100) || f.order})` : `（第 ${Math.floor(f.order / 100) || f.order} 棒）`) : ''}` : ''}`, e.league),
      el('span', { class: 'muted', text: on.length ? on.join(' · ') : en ? 'Bases empty' : '壘上無人' })
    ])
  ]);
}
// The field (100 × 100, home plate at the bottom): the outfield's fan, the
// infield's dirt, the foul lines, the mound, and the bases (a runner's lit).
const diamondLines = lit =>
  `<svg viewBox="0 0 100 100" preserveAspectRatio="none" stroke="currentColor" stroke-width=".5"><path d="M50 86 L0 36 A70.7 70.7 0 0 1 100 36 Z" fill="var(--pitch)"/><path d="M50 90 L73 67 L50 44 L27 67 Z" fill="var(--dirt)" stroke="none"/><path d="M50 86 L0 36 M50 86 L100 36" fill="none"/><circle cx="50" cy="68" r="3" fill="var(--dirt)"/>${[
    [69, 67],
    [50, 48],
    [31, 67]
  ].map(([x, y], i) => `<rect x="${x - 2.2}" y="${y - 2.2}" width="4.4" height="4.4" transform="rotate(45 ${x} ${y})" fill="${lit[i] ? 'var(--accent)' : 'var(--q-surface)'}" stroke="${lit[i] ? 'var(--accent)' : 'currentColor'}"/>`).join('')}<path d="M48 85h4l0 2-2 2-2-2z" fill="var(--q-surface)"/></svg>`;
// The substitutions so far, each side's in order: the minute, who came on
// (green ↑) and who went off (red ↓) on one line; a red card too. One grid
// for both sides, so the minutes, the ↑s and the ↓s each stand in a column.
function subsList(sides, tag, league) {
  const en = L() === 'en';
  const cells = sides.flatMap(s => {
    const all = [...s.on, ...s.off];
    const byId = new Map(all.map(p => [p.id, p]));
    // 90'+2' before 90'+12': the minute, then the added ones.
    const minute = t => {
      const [m = 0, add = 0] = (String(t).match(/\d+/g) || []).map(Number);
      return m + add / 1000;
    };
    // One person: the mark, his face, his name; a tap to his page.
    const who = (p, kind) => {
      if (!p?.name) return el('span');
      const mark = kind === 'sent' ? el('b', { class: 'card-red', 'aria-hidden': 'true' }) : el('b', { class: `sub-arrow ${kind}`, 'aria-hidden': 'true', text: kind === 'in' ? '↑' : '↓' });
      const kids = [mark, personPic({ ...p, en: p.name }, league, 'xs round'), el('span', { text: p.short || p.name }), kind === 'sent' ? el('span', { class: 'muted', text: en ? 'sent off' : '紅牌' }) : null];
      const label = `${p.name}${kind === 'in' ? (en ? ', on' : '，上場') : kind === 'out' ? (en ? ', off' : '，下場') : en ? ', sent off' : '，紅牌'}`;
      // A long name (A. Maitland-Niles) a little smaller till it fits its column, never past the card.
      return fitLine(p.id ? el('button', { class: `link sub-who ${kind}`, type: 'button', 'aria-label': label, onclick: () => ctx.openPlayer(league, p.id, { name: p.name, logo: p.headshot }) }, kids) : el('span', { class: `sub-who ${kind}`, 'aria-label': label }, kids));
    };
    const rows = [
      ...all.filter(p => p.subbedIn).map(p => ({ at: p.subAt, cells: [who(p, 'in'), who(byId.get(p.inFor), 'out')] })),
      ...all.filter(p => p.sentOff).map(p => ({ at: p.sentAt, cells: [who(p, 'sent')] }))
    ].sort((a, b) => minute(a.at) - minute(b.at));
    if (!rows.length) return [];
    return [el('p', { class: 'mini-h subs-team' }, [tag(s.team)]), ...rows.flatMap(r => [el('span', { class: 'num sub-at', text: r.at }), ...r.cells])];
  });
  return cells.length ? el('div', { class: 'subs-block' }, [el('p', { class: 'subs-h', text: en ? 'Substitutions' : '換人' }), el('div', { class: 'subs-grid' }, cells)]) : null;
}
// The card's colour as it's drawn now (light or dark), and each side's
// colour on it (sideColors: always two, told apart): the win chance chart's
// bands and labels, the stat bars, the players' rings.
const cardBg = () => getComputedStyle(document.documentElement).getPropertyValue('--q-surface').trim() || '#ffffff';
// (In the shirts the sides wore that day where the game's page says, its summary's kits: gameKits.)
const gameKits = new Map();
function tintOf(e) {
  const kits = gameKits.get(`${e.league}|${e.id}`) || {};
  // The shirt's colour as it is (white on a dark card, black on a light one,
  // where it shows: sideColors), else its trim's where it has a hue, else the club's own.
  const worn = s => {
    const k = kits[String(s.id)];
    const c = [k?.color, k?.alt].find(hasHue);
    return k ? { ...s, shirt: k.color, ...(c ? { color: c, alt: s.color } : {}) } : s;
  };
  return sideColors(worn(e.home), worn(e.away), cardBg());
}
// Each side's colour as text: its band's, darker (or lighter) to read at 4.5:1.
const inkOf = c => readableOn(c, cardBg(), 4.5) || c;
// Each side's colour for its players' rings: the win chance chart's, so a
// side's ring is the colour its line is (the owner, 2026-10-17: Chelsea's
// ring navy on the pitch, its line white).
function shirtsOf(d, e) {
  const tint = tintOf(e);
  return { [String(e.away.id)]: tint.away, [String(e.home.id)]: tint.home };
}
// A name as a shirt says it: "O. Costa" → Costa ("João Marcelo" as it is).
// A suffix (Jr., Sr., II, III) left off: the face and number say who (McCullar Jr. ran onto a second line).
const surnameOf = p => {
  const s = p.short || (p.full ? p.name : '') || p.name || '';
  return (/^\S{1,3}\. /.test(s) ? s.replace(/^\S{1,3}\. /, '') : s).replace(/,?\s+(Jr\.?|Sr\.?|II|III|IV)$/i, '');
};
// The name in a tile, as broadcasts say a long one (the owner, 2026-10-16:
// Gilgeous-Alexander took two tiles' room): a long double-barrelled surname
// as the initials (Shai Gilgeous-Alexander SGA, Trent Alexander-Arnold TAA,
// Kentavious Caldwell-Pope KCP); Antetokounmpo by his first name (Giannis,
// Thanasis); otherwise the surname.
const tileName = p => {
  const sur = surnameOf(p);
  const first = String(p.full || '').split(/\s+/)[0] || '';
  if (/^Antetokounmpo$/i.test(sur) && first) return first;
  if (sur.includes('-') && sur.length > 10 && first) return [first, ...sur.split('-')].map(w => w[0]).join('').toUpperCase();
  return sur;
};
// A name on one line in a narrow tile: smaller as it's longer, never wrapped.
const oneLineName = name => `pm-name one${name.length > 11 ? ' tight' : name.length > 8 ? ' snug' : ''}`;
const hexRgb = c => {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(c || ''));
  return m ? [0, 2, 4].map(i => parseInt(m[1].slice(i, i + 2), 16)) : null;
};
const inkOn = c => {
  const x = hexRgb(c);
  return x && (0.299 * x[0] + 0.587 * x[1] + 0.114 * x[2]) / 255 > 0.6 ? '#111' : '#fff';
};
// The pitch's lines: 68 wide, drawn 128 long (a real one is 105): a
// broadcast's pitch is longer than life, so four lines a side fit with a
// face and a two-line name between each (a 4-2-3-1 against a 4-2-3-1, both
// strikers at the centre). The touchlines, halfway, the centre circle, both
// boxes and six-yard boxes at their real sizes, in the theme's line colour.
const PITCH_LINES = '<svg viewBox="0 0 68 128" preserveAspectRatio="none" fill="none" stroke="currentColor" stroke-width=".5"><rect x="1" y="1" width="66" height="126"/><path d="M1 64h66"/><circle cx="34" cy="64" r="9.15"/><circle cx="34" cy="64" r=".6" fill="currentColor"/><path d="M13.84 1v16.5h40.32V1M24.84 1v5.5h18.32V1M13.84 127V110.5h40.32V127M24.84 127V121.5h18.32V127"/><path d="M26.7 17.5a9.15 9.15 0 0 0 14.6 0M26.7 110.5a9.15 9.15 0 0 1 14.6 0"/></svg>';

// A few table columns worth comparing, by sport.
const KEY_STATS = { soccer: ['P', 'GD', 'F', 'A'], baseball: ['PCT', 'GB', 'STRK'], basketball: ['PCT', 'GB', 'STRK'] };
const keyLabel = k => (T(`col_${k}`) === `col_${k}` ? k : T(`col_${k}`));
// Their names alone (the rows held while the table's read).
const keyNames = league => (KEY_STATS[LEAGUES[league]?.sport] || []).map(keyLabel);
function keyStats(league, places) {
  const want = KEY_STATS[LEAGUES[league]?.sport] || [];
  // Games behind the leader of the table shown next to it (ESPN's own figure
  // can be against another list, such as the division, and read as nonsense).
  const gb = p => {
    const [w, l, lw, ll] = [p.row.stats.W, p.row.stats.L, p.lead.stats.W, p.lead.stats.L].map(Number);
    if (![w, l, lw, ll].every(Number.isFinite)) return null;
    const n = (lw - w + (l - ll)) / 2;
    return n <= 0 ? '—' : String(n);
  };
  return want
    .map(k => (k === 'GB' ? [k, ...places.map(gb)] : [k, ...places.map(p => p.row.stats[k])]))
    .filter(([, a, h]) => a != null && a !== '' && h != null && h !== '')
    .map(([k, a, h]) => [keyLabel(k), a, h]);
}
// A long group name to its initials ("Eastern Conference Group" → ECG).
export const groupShort = name => {
  const n = String(name || '').trim();
  if (n.length <= 12) return n;
  const caps = n.split(/[\s-]+/).filter(w => /^[A-Z]/.test(w)).map(w => w[0]).join('');
  return caps.length >= 2 ? caps : n;
};
const placeCell = (p, grouped) => [T('placeN', { n: p.pos }), grouped && p.group ? groupShort(p.group) : ''];
const cmpValue = v => (Array.isArray(v) ? el('strong', { class: 'cmp-val' }, [el('span', { class: 'num', text: v[0] }), v[1] ? el('small', { text: v[1] }) : null]) : el('strong', { class: 'cmp-val num', text: v }));
const cmpTeam = (s, cls, league) => teamTap(s, league, `cmp-team ${cls}`, [sideLogo(s, league, 'sm'), el('span', {}, sideWords(s))]);
// (勝和敗 in Chinese, as on the team card.)
const formPills = games => el('div', { class: 'form-pills' }, games.slice(-5).map(g => el('span', { class: `pill ${g.result}`, title: `${g.opp} ${g.score}`, text: L() === 'en' ? g.result : { W: '勝', D: '和', L: '敗' }[g.result] || g.result })));

// The game's win chance card: to come, each side's chance; on or over, the
// chart. One source for a game, decided before it shows: the sportsbook's,
// else (a league Polymarket covers) its market, else ESPN's own model; while the
// one it waits for is coming, the card in its shape, the real one fading in.
const waited = new WeakMap();
function winCard(d, e, line, wait) {
  const state = (d?.status || e.status).state;
  const market = Boolean(PM_LEAGUE[e.league]) && e.kind === 'match';
  const sport = LEAGUES[e.league]?.sport;
  let real = null;
  let coming = false;
  if (state === 'pre') {
    const book = d?.predict && d.predict.source !== 'espn' ? d.predict : null;
    real = book || (line?.home != null ? line : null) || (wait.summary && (!market || wait.line) ? d?.predict : null);
    coming = !real && (!wait.summary || (market && !wait.line));
    if (real) real = winChanceCard(real, e);
  } else {
    if (sport === 'soccer' && e.kind === 'match') {
      // Worked out from the game (lib/soccerwp.mjs), its odds before the start
      // ESPN's or the sportsbook's, else the market's first price, else a usual game's.
      const prior = d?.predict || (line?.points?.[0] ? line.points[0] : null);
      // (The summary's status and score or the scoreboard's, whichever is further on: a summary
      // trailing by minutes held the line at 39' and 0-0 while the game stood 3-0.)
      const status = { ...furthest(d?.status, e.status) };
      const score = mostGoals({ home: d?.home?.score, away: d?.away?.score }, { home: e.home?.score, away: e.away?.score });
      // (Its shots too, from the commentary: the line moves with the chances, not only the goals.)
      const model = d && (prior || !market || wait.line) ? soccerLine({ prior, timeline: d.timeline, events: d.events, shots: shotsOf(d.commentary, e.home.id), status, homeId: e.home.id, start: e.start, score }) : null;
      real = model ? winProbCard({ ...model, prior: model.prior || prior }, e, d.timeline, d.events) : null;
      coming = !real && (!wait.summary || (market && !d?.predict && !wait.line));
    } else {
      // (Its odds before the start too: a game over says the winner's against them, gameArc.)
      const prior = d?.predict && d.predict.source !== 'espn' ? d.predict : null;
      real = d?.winProb.length > 3 ? winProbCard({ points: d.winProb, prior }, e, d.timeline) : line?.points?.length > 3 ? winProbCard({ ...line, prior }, e, d?.timeline, d?.events) : null;
      coming = !real && ((!wait.summary && (market || ['baseball', 'basketball'].includes(sport))) || (market && wait.summary && !wait.line));
    }
  }
  if (coming) {
    waited.set(wait, true);
    // (Before the start: the card itself held in its shape, kit waiting.)
    return state === 'pre'
      ? holdShape(winChanceCard({ home: 0.5, draw: sport === 'soccer' ? 0.25 : null }, e)) || card(T('winChance'), el('div', { class: 'wp waiting' }, [skeleton([22, 16, 22], 'wc-skel'), el('i', { class: 'skel wc-skel-bar' })]))
      : card(T('winProb'), el('div', { class: 'wp waiting' }, [skeleton([22, 22], 'wc-skel'), el('i', { class: 'skel wp-skel-chart' })]));
  }
  if (real && waited.get(wait)) {
    real.classList.add('fade-in');
    waited.delete(wait);
  }
  return real;
}

// Each side's colour on a win chance card: its band's (--home, --away) and
// its label's (--home-ink, --away-ink), so a chance reads as whose it is; a draw's grey.
const sideVars = e => {
  const tint = tintOf(e);
  return `--home:${tint.home};--away:${tint.away};--home-ink:${inkOf(tint.home)};--away-ink:${inkOf(tint.away)}`;
};
// A game to come: each side's chance (and a draw's), one bar split by them;
// a sportsbook's odds, else Polymarket's price, else ESPN's prediction.
function winChanceCard(odds, e) {
  if (odds?.home == null) return null;
  const en = L() === 'en';
  const home = Math.round(odds.home * 100);
  const draw = odds.draw != null ? Math.round(odds.draw * 100) : null;
  const away = Math.max(0, 100 - home - (draw ?? 0));
  return card(
    T('winChance'),
    el('div', { class: 'wp', style: sideVars(e) }, [
      // Each side with its small logo beside its name and chance.
      el('div', { class: 'wp-labels wc-labels' }, (() => {
        const a = el('span', { class: 'away' }, homeFirst(e) ? [document.createTextNode(`${e.away.short || e.away.name} ${away}%`), teamLogoTap(e.league, e.away, logo(e.away.logo, e.away.name, 'xs'))] : [teamLogoTap(e.league, e.away, logo(e.away.logo, e.away.name, 'xs')), document.createTextNode(`${e.away.short || e.away.name} ${away}%`)]);
        const h = el('span', { class: 'home' }, homeFirst(e) ? [teamLogoTap(e.league, e.home, logo(e.home.logo, e.home.name, 'xs')), document.createTextNode(`${e.home.short || e.home.name} ${home}%`)] : [document.createTextNode(`${e.home.short || e.home.name} ${home}%`), teamLogoTap(e.league, e.home, logo(e.home.logo, e.home.name, 'xs'))]);
        return [...inOrder(e, [a, h]).flatMap((x, i) => (i ? [x] : [x, draw != null ? el('span', { class: 'draw', text: `${en ? 'Draw' : '和局'} ${draw}%` }) : null]))];
      })()),
      el('div', { class: 'wc-bar', 'aria-hidden': 'true' }, inOrder(e, [el('span', { class: 'away', style: `flex:${away}` }), el('span', { class: 'home', style: `flex:${home}` })]).flatMap((x, i) => (i ? [x] : [x, draw ? el('span', { class: 'draw', style: `flex:${draw}` }) : null])))
    ])
  );
}

// The win probability over the game: the home side's chance up, the away
// side's down (a draw counts half to each, so a level game sits on the
// middle line), the periods marked under it. Its key moments (lib/
// moments.mjs: the plays and runs that turned it, a soccer game's goals)
// dotted on it and listed under it; a finger (or a mouse) on it reads any
// moment: each side's chance then, the period, and the moment if it's near
// one (it snaps to it). A game on: the latest swing, just now. ESPN's, else
// Polymarket's market on it (said under it).
// Each game's chart as last drawn ('league|id'): the same card while its
// points are the same (nothing redrawn under a reader), and the moment
// picked from its list kept across a redraw with a new point.
const wpKept = new Map();
function winProbCard(line, e, timeline, events = []) {
  // (Over: the result, as the chances a point holds.)
  const r = e.status.state === 'post' ? outcome(e.home, e.away) : '';
  const final = r ? { W: { home: 1, draw: 0 }, L: { home: 0, draw: 0 }, D: { home: 0, draw: 1 } }[r] : null;
  // (Over: at rest it says each side's chance before the start and how the winner got there, not 100% to 0%.)
  const arc = r ? gameArc(line.points, line.prior, r) : null;
  const pts = holdToEnd(line.points, timeline, final);
  const keyOf = `${e.league}|${e.id}`;
  const kept = wpKept.get(keyOf) || {};
  const last = pts.at(-1) || {};
  const sig = [pts.length, last.home, last.draw, last.t, e.status.state, L(), cardBg(), (events || []).length, arc?.pre].join('|');
  // On the page already: a stand-in for it in the new drawing (paint puts the card itself back in its place).
  const stay = c => (c.isConnected ? Object.assign(el('div', { hidden: true }), { __keep: c }) : c);
  if (kept.card && kept.sig === sig) return stay(kept.card);
  const sport = LEAGUES[e.league]?.sport;
  const en = L() === 'en';
  const w = 320;
  const h = 90;
  const xs = lineXs(pts, timeline);
  // The chances stacked, each a band as tall as it (the owner's call,
  // 2026-10-15: a draw's chance was lost in one line): the home side's on
  // top, a draw's grey in the middle (soccer), the away side's below. A
  // point's place: the middle of the draw (the two sides' edge without one).
  const mid = p => p.home + (p.draw ?? 0) / 2;
  const X = i => (xs[i] * w).toFixed(1);
  // Where the market stood still: no price, so no telling how it went. Its
  // bands go straight from the last price to the next (a price frozen to the
  // final whistle read as the game's story, the result a sliver at the edge),
  // faded there. Points at one place (the prices after the whistle, all at
  // the end): the last of them.
  const quiet = quietRuns(pts);
  const drawn = pts.map((p, i) => i).filter(i => (i === pts.length - 1 || xs[i + 1] !== xs[i]) && !quiet.some(([a, b]) => i > a && i <= b && i < pts.length - 1));
  const edge = f => drawn.map(i => `${X(i)},${(f(pts[i]) * h).toFixed(1)}`);
  // A finger's place on the bands: in a still stretch, on its straight way.
  const midAt = i => {
    const run = quiet.find(([a, b]) => i > a && i <= b && i < pts.length - 1);
    if (!run) return mid(pts[i]);
    const [a, j] = [run[0], Math.min(run[1] + 1, pts.length - 1)];
    const k = xs[j] > xs[a] ? (xs[i] - xs[a]) / (xs[j] - xs[a]) : 1;
    return mid(pts[a]) + (mid(pts[j]) - mid(pts[a])) * k;
  };
  const [e1, e2] = [edge(p => p.home), edge(p => p.home + (p.draw ?? 0))];
  const [x0, x1] = [X(0), X(pts.length - 1)];
  const homeArea = `M${x0},0 L${e1.join(' L')} L${x1},0 Z`;
  const drawArea = pts.some(p => p.draw) ? `M${e1.join(' L')} L${[...e2].reverse().join(' L')} Z` : '';
  const awayArea = `M${e2.join(' L')} L${x1},${h} L${x0},${h} Z`;
  const asLine = !pts.some(p => p.draw);
  const isQuiet = i => quiet.some(([a, b]) => i > a && i < b);
  const gaps = quiet.map(([a, b]) => `<rect x="${X(a)}" y="0" width="${(Number(X(b)) - Number(X(a))).toFixed(1)}" height="${h}" class="wp-quiet"/>`).join('');
  const marks = periodMarks(timeline, sport, pts, en);
  const grid = marks.filter(m => m.x > 0.01).map(m => `<line x1="${(m.x * w).toFixed(1)}" x2="${(m.x * w).toFixed(1)}" y1="0" y2="${h}" class="wp-grid"/>`).join('');
  const sideName = s => s.short || s.name;
  // Each side in its own colour (sideColors: two reds, one takes a spare;
  // none, spares), on the card as it's drawn now (light or dark): the home
  // side's band on top, the away side's below, each label in its band's.
  const tint = tintOf(e);
  const [homeC, awayC] = [tint.home, tint.away];
  const sideC = s => (s === 'home' ? homeC : awayC);
  const side = { home: { id: e.home.id, name: sideName(e.home) }, away: { id: e.away.id, name: sideName(e.away) }, en };
  const moments = (pts.every(p => p.n) ? playMoments(pts, sport, side) : eventMoments(pts, events, sport, side, pts.map(p => p.t))).filter(m => !isQuiet(m.i));
  // The score in the cards' order, each side's number in its colour (the
  // labels' over the chart, the line's halves): whose is whose without a word.
  const scoreWords = score => (score ? (([a, b], [ka, kb]) => [el('span', { class: ka, text: String(a) }), '–', el('span', { class: kb, text: String(b) })])(inOrder(e, score), inOrder(e, ['away', 'home'])) : []);
  // When it was: the one period of the point it's dotted at (a run over two
  // quarters said where it ended, never 第3–4節: Jay 2026-11-10, a point is
  // in one quarter), the clock in the last two minutes, the score after it
  // (a run's own end: its points inside it).
  const momentAt = m => {
    const when = pointStamp(timeline, sport, m.t != null ? { ...pts[m.i], t: m.t } : pts[m.i], en);
    const score = scoreAt(pts, m.i, events, e.home.id);
    const head = [when, lateClock(sport, pts[m.i])].filter(Boolean).join(' · ');
    return score ? [head ? `${head} · ` : '', ...scoreWords(score)] : [head];
  };
  // Whose chance it lifted, and by how much.
  // (The moment's side, never the sign of its number: a score helps only the side that scored, Jay 2026-11-06.)
  const gain = m => `${side[m.side].name} +${Math.round(Math.abs(m.delta) * 100)}%`;
  // (None on a decided game's run to the result: no price there to move; none where it didn't move.)
  const gainChip = m => pts[m.i]?.settled || !Math.round(Math.abs(m.delta) * 100) ? null : el('span', { class: `wp-gain ${m.side}`, style: `--side:${sideC(m.side)}`, text: gain(m) });
  // The key moment closest to a finger (within 2.5% of the chart), if any.
  const near = i => nearestMoment(listed, xs, i);
  // The sides in the cards' order, adding up to 100.
  const away = el('span', { class: 'away' });
  const draw = pts.some(p => p.draw != null) ? el('span', { class: 'draw' }) : null;
  const home = el('span', { class: 'home' });
  const at = el('small', { class: 'wp-at' });
  const rule = el('span', { class: 'wp-rule', hidden: true });
  const dot = el('span', { class: 'wp-dot', hidden: true });
  const live = e.status.state === 'in';
  const rest = e.status.state === 'post' ? (en ? 'Final' : '終場') : pointStamp(timeline, sport, pts.at(-1), en) || (en ? 'Now' : '目前');
  // 賽前勝率 · 湖人爆冷勝出 · 最低曾剩 9% (its lowest only where it was behind).
  const arcWords = arc
    ? (() => {
        const name = arc.side === 'draw' ? '' : sideName(e[arc.side]);
        // (Only a real dip: a favourite that led from the start has its lowest at the start.)
        const low = arc.low != null && arc.low < 0.5 && arc.low < arc.pre - 0.1 ? Math.max(1, Math.round(arc.low * 100)) : null;
        const how = arc.side === 'draw' ? (en ? 'a draw' : '和局') : en ? `${name} ${arc.upset ? 'upset win' : 'won'}` : `${name}${arc.upset ? '爆冷勝出' : '勝出'}`;
        return [en ? 'Pre-game chances' : '賽前勝率', how, low == null ? '' : en ? `as low as ${low}%` : `最低曾剩 ${low}%`].filter(Boolean).join(' · ');
      })()
    : '';
  // A game on: a swing among its last few points is news.
  const latestOf = () => (live ? listed.find(m => pts.length - 1 - m.i <= Math.max(2, pts.length * 0.03)) : null);
  // The player's face (the batter, the scorer), else the team's badge (a run), else the sport's sign.
  // A run's team badge to the team's page.
  const teamTap = x => (hasTeamPage(e.league) && x.id && !x.guest ? el('button', { class: 'wp-who team', type: 'button', 'aria-label': x.name || '', onclick: ev => (ev.stopPropagation(), ctx.openTeam(e.league, x.id, x)) }, [sideLogo(x, e.league, 'sm')]) : sideLogo(x, e.league, 'sm'));
  // (An own goal: the badge of the side it counted for, the defender's small head under it, a tap to his page: Jay 2026-11-06.)
  const sideOfTeam = id => (String(id) === String(e.home.id) ? e.home : e.away);
  const face = m => (m.own ? el('span', { class: 'wp-pair og' }, [teamTap(sideOfTeam(m.team)), m.by ? personTap(e.league, m.by, personPic(m.by, e.league, 'sm round')) : null].filter(Boolean)) : m.pics?.length > 1 ? el('span', { class: 'wp-pair' }, m.pics.map(p => personTap(e.league, p, personPic(p, e.league, 'sm round')))) : m.pic ? personTap(e.league, m.pic, personPic(m.pic, e.league, 'sm round')) : m.team ? teamTap(String(m.team) === String(e.home.id) ? e.home : e.away) : momentGlyph(m.icon));
  // Dotted on the line: the big swings and a lead taken or tied, never two crowding each other (the bigger kept; a lead taken first).
  // (Baseball: a run scored over a pitch next to it.)
  const weight = m => (m.always ? 2 : 0) + (m.rally ? 1 : 0) + (m.turned ? 1 : 0) + Math.abs(m.delta);
  // A moment's dot on the edge of the band of the side it helped (the home
  // side's above, the away side's below the draw), not in the draw's middle.
  const pinY = m => (asLine ? 1 - pts[m.i].home : m.side === 'home' ? pts[m.i].home : pts[m.i].home + (pts[m.i].draw ?? 0));
  // The side the cards put first (soccer's home side, the rest's away side) on
  // top, as its label is on the left and its number first in the score
  // (Jay 2026-11-14: 76人 on top of a chart under 暴龍 72% · 76人 28%).
  const flip = !homeFirst(e);
  const upY = y => (flip ? 1 - y : y);
  const dotted = [];
  // (A soccer game's goals and red cards always: Ipswich–Man City's five goals moved a favourite's price little, and none had a dot.)
  // (A goal always: Messi's 2–0 at 56' and 3–0 at 60' sat closer than the
  // spacing, and the second went unlisted; only one on top of another goes.)
  for (const m of moments.filter(m => Math.abs(m.delta) >= 0.12 || m.turned || m.always).sort((a, b) => weight(b) - weight(a))) if (dotted.every(d => Math.abs(xs[d.i] - xs[m.i]) >= (m.always ? 0.012 : 0.04))) dotted.push(m);
  // The list is the dotted ones, in the game's order (the owner, 2026-10-18:
  // a moment listed with no dot read as one that didn't matter).
  const listed = [...dotted].sort((a, b) => a.i - b.i);
  const show = (j, picked) => {
    // A moment picked from the list: that one; a finger close to one: on it,
    // its row lit (its words said once, in the list: Jay 2026-11-14, a box
    // under the chart said the row again).
    const m = picked || (j != null ? near(j) : null);
    rows.forEach((r, k) => r.classList.toggle('on', Boolean(m) && listed[k] === m));
    const i = m ? m.i : j;
    // (A game over, nothing picked: the chances before the start, said so under them.)
    const p = i == null && arc ? { ...pts[0], ...arc.start } : pts[i ?? pts.length - 1];
    const [hh, dd] = [Math.round(p.home * 100), p.draw != null ? Math.round(p.draw * 100) : 0];
    const pct = v => `${v}%`;
    away.textContent = `${sideName(e.away)} ${pct(Math.max(0, 100 - hh - dd))}`;
    if (draw) draw.textContent = `${en ? 'Draw' : '和局'} ${pct(dd)}`;
    home.textContent = `${sideName(e.home)} ${pct(hh)}`;
    // Where the game was: the period and the score then (in the cards' order).
    const score = scoreAt(pts, i ?? pts.length - 1, events, e.home.id);
    const tally = score ? [' · ', ...scoreWords(score)] : [];
    const stamp = [pointStamp(timeline, sport, p, en) || `${i + 1} / ${pts.length}`, lateClock(sport, p)].filter(Boolean).join(' ');
    // (On a key moment: its own words, as its row in the list has them, so the two never differ: Jay, 2026-10-28.)
    put(at, ...(i == null ? (arc ? [arcWords] : [rest, ...tally]) : m ? momentAt(m) : [stamp, ...tally]));
    at.classList.toggle('on', i != null);
    // The rule wherever the finger is; the ring only round a moment it's on
    // (the owner, 2026-10-16: a dot anywhere else looked like a moment with
    // nothing in it).
    rule.hidden = i == null;
    dot.hidden = i == null || !dotted.includes(m);
    if (i == null) return;
    rule.style.left = dot.style.left = `${xs[i] * 100}%`;
    dot.style.top = `${upY(dotted.includes(m) ? pinY(m) : asLine ? 1 - midAt(i) : midAt(i)) * 100}%`;
  };
  // (An own goal the same dot as any goal: it counted all the same, Jay 2026-11-06; its row says 烏龍球.)
  const pins = dotted.map(m => el('span', { class: `wp-moment ${m.side}`, style: `left:${xs[m.i] * 100}%;top:${upY(pinY(m)) * 100}%;background:${sideC(m.delta >= 0 ? 'home' : 'away')}` }));
  // Each band in its side's colour (a draw's grey), the even line dashed across.
  // A white or black side's band near solid, so it never reads as the draw's grey.
  const solid = c => (hasHue(c) ? '62%' : '92%');
  const band = (d, c, cls = '') => (d ? `<path d="${d}" class="wp-band${cls}" style="fill:${c}"/>` : '');
  // No draw (basketball, baseball): one line, up for the home side, down for
  // the away side, each side's lead lightly shaded in its colour from the
  // even line (Jay 2026-10-31: the two solid bands were heavy and ugly).
  // A draw keeps the stacked bands (the owner's call, 2026-10-15).
  const lineSvg = () => {
    const pt = drawn.map(i => `${X(i)},${((1 - pts[i].home) * h).toFixed(1)}`);
    const fill = `M${x0},${h / 2} L${pt.join(' L')} L${x1},${h / 2} Z`;
    const id = `wp${String(e.id).replace(/\W/g, '')}`;
    return `<defs><clipPath id="${id}t"><rect x="0" y="0" width="${w}" height="${h / 2}"/></clipPath><clipPath id="${id}b"><rect x="0" y="${h / 2}" width="${w}" height="${h / 2}"/></clipPath></defs><path d="${fill}" clip-path="url(#${id}t)" class="wp-shade" style="fill:${homeC}"/><path d="${fill}" clip-path="url(#${id}b)" class="wp-shade" style="fill:${awayC}"/>${grid}<line x1="0" x2="${w}" y1="${h / 2}" y2="${h / 2}" class="wp-mid"/><path d="M${pt.join(' L')}" class="wp-line"/>`;
  };
  const drawing = `${asLine ? lineSvg() : `${band(homeArea, `color-mix(in srgb, ${homeC} ${solid(homeC)}, transparent)`)}${band(drawArea, 'color-mix(in srgb, var(--q-muted) 38%, transparent)', ' draw')}${band(awayArea, `color-mix(in srgb, ${awayC} ${solid(awayC)}, transparent)`)}${grid}<line x1="0" x2="${w}" y1="${h / 2}" y2="${h / 2}" class="wp-mid"/>`}${gaps}`;
  const svg = `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" class="wp-chart" aria-hidden="true">${flip ? `<g transform="matrix(1 0 0 -1 0 ${h})">${drawing}</g>` : drawing}</svg>`;
  const plot = scrubPlot(xs, show, [el('div', { html: svg }), ...pins, rule, dot]);
  dot.classList.add('ring');
  // Whose half is whose: each side's logo beside the chart (never over the line), the first side's on top.
  const frame = el('div', { class: 'wp-frame' }, [el('div', { class: 'wp-sides' }, inOrder(e, [e.away, e.home]).map(x => teamLogoTap(e.league, x, sideLogo(x, e.league, 'xs')))), plot]);
  // The key moments, in the game's order: a tap puts the chart on that one (brought into view).
  // (A game on: its newest key moment said so, 剛剛, on its row.)
  const latest = latestOf();
  const rows = listed.map(m =>
    // The face to the player's page, the rest to the chart.
    el('div', { class: 'wp-mo' }, [
      el('span', { class: 'wp-mo-face' }, [face(m)]),
      el('button', { type: 'button', class: 'wp-mo-go', onclick: () => ((state.picked = m.i), show(m.i, m), bringIn(plot)) }, [
        el('span', { class: 'wp-mo-body' }, [el('small', { class: 'wp-mo-at' }, [m === latest ? el('b', { text: `${en ? 'Just now' : '剛剛'} · ` }) : null, ...momentAt(m)]), el('span', { class: 'wp-mo-text' }, oneLineWords(m.text))]),
        gainChip(m)
      ])
    ])
  );
  show();
  // The moment picked before this redraw, picked again (a point's place
  // never moves as new ones come: they're added at the end).
  const again = kept.picked != null ? listed.find(m => m.i === kept.picked) : null;
  const state = { picked: again ? again.i : null };
  if (again) show(again.i, again);
  // (The chips' column named once over them: what +47% is, Jay 2026-11-14.)
  const list = listed.length
    ? el('div', { class: 'wp-moments' }, [
        el('p', { class: 'mini-h wp-mo-h' }, [el('span', { text: en ? 'Key moments' : '關鍵時刻' }), listed.some(m => gainChip(m)) ? el('span', { text: en ? 'Win chance' : '勝率變化' }) : null]),
        ...rows
      ])
    : null;
  const box = el('div', { class: 'wp', style: sideVars(e) }, [
    el('div', { class: 'wp-labels wc-labels' }, (([l, rt]) => [l, draw, rt])(inOrder(e, [el('span', { class: 'away' }, homeFirst(e) ? [away, teamLogoTap(e.league, e.away, sideLogo(e.away, e.league, 'xs'))] : [teamLogoTap(e.league, e.away, sideLogo(e.away, e.league, 'xs')), away]), el('span', { class: 'home' }, homeFirst(e) ? [teamLogoTap(e.league, e.home, sideLogo(e.home, e.league, 'xs')), home] : [home, teamLogoTap(e.league, e.home, sideLogo(e.home, e.league, 'xs'))])]))),
    at,
    frame,
    el('div', { class: 'wp-axis-in' }, [axisRow(marks)]),
    list
  ]);
  // (A finger on the chart lets a picked moment go: it shows where the finger is, then the latest.)
  plot.__impl = { xs, show, down: () => (state.picked = null) };
  // The chart on the page already: changed in place, never replaced, so
  // what's being looked at stays (the owner, 2026-10-13: it reset to the
  // latest with every refresh). Its touch area, its frame and its card stay
  // the same elements; the line, the dots, the labels and the list are the
  // new ones; then the point under the finger (or the mouse), or the moment
  // picked, is shown again on the new line.
  if (kept.card?.isConnected && kept.plot) {
    const old = kept.plot;
    old.replaceChildren(...plot.childNodes);
    old.__impl = plot.__impl;
    kept.frame.firstChild.replaceWith(frame.firstChild);
    // (The sides' colours too: the theme may have changed under it.)
    kept.box.style.cssText = box.style.cssText;
    put(kept.box, ...[...box.childNodes].map(n => (n === frame ? kept.frame : n)));
    if (old.__at != null && old.__at < pts.length) show(old.__at);
    wpKept.set(keyOf, { ...kept, sig, get picked() { return state.picked; } });
    return stay(kept.card);
  }
  const made = card(T('winProb'), box);
  wpKept.set(keyOf, { sig, card: made, box, frame, plot, get picked() { return state.picked; } });
  return made;
}

// A team's game notes under its tables (baseball's, as MLB's own box score
// has them): each group (打擊, 跑壘, 投球, 守備) its lines, the note's name
// in Chinese over ESPN's words (the players' names as ESPN writes them).
const NOTE_GROUP = { battingDetails: ['打擊', 'Batting'], baserunningDetails: ['跑壘', 'Baserunning'], pitchingDetails: ['投球', 'Pitching'], fieldingDetails: ['守備', 'Fielding'] };
const NOTE_ZH = {
  doubles: '二壘安打', triples: '三壘安打', homeruns: '全壘打', homeRuns: '全壘打', totalBases: '壘打數', rbi: '打點', '2outRBI': '兩出局打點',
  sacHit: '犧牲觸擊', sacFly: '高飛犧牲打', sacFlies: '高飛犧牲打', gidp: '雙殺打', teamLOB: '球隊殘壘', teamRISP: '得點圈打擊',
  runnersLeftScoringPosition2Outs: '兩出局得點圈殘壘', stolenBases: '盜壘', caughtStealing: '盜壘失敗', pickoffs: '牽制出局', hitByPitch: '觸身球',
  wildPitches: '暴投', balks: '投手犯規', intentionalWalks: '故意四壞', firstPitchStrikesBattersFaced: '首球好球／面對打者', strikeRatio: '好球（看-揮-界外-擊出）',
  groundballFlyballRatio: '滾地-飛球', gameScores: '比賽分數', topSpeed: '最快球速', errors: '失誤', doublePlays: '雙殺', triplePlays: '三殺', passedBalls: '捕逸', outfieldAssists: '外野助殺'
};
function gameNotes(t, title) {
  if (!t) return null;
  const en = L() === 'en';
  return card(
    title,
    el(
      'div',
      { class: 'game-notes' },
      t.groups.map(g =>
        el('div', { class: 'gn-group' }, [
          el('p', { class: 'mini-h', text: NOTE_GROUP[g.name]?.[en ? 1 : 0] || g.name }),
          ...g.items.map(x => el('p', { class: 'gn-line' }, [el('b', { text: en ? x.abbr || x.label : NOTE_ZH[x.key] || x.abbr || x.label }), el('span', { text: x.text })]))
        ])
      )
    )
  );
}
// A box score's table, sorted by a column's tap: the most first, a second
// tap the fewest, a third back to the box score's own order. A made-of
// count (FG 7-11) by what was made; a player with no numbers (yet to come
// on) always last.
// (Each table's sort kept for the game, by its key: the sheet draws its
// sections again on a live game's refresh and on coming back from a
// player's page, and the sort stays as it was left.)
const boxSorts = new Map();
// A player page's name: past 12 letters, given names and surname each on a line of their own.
const heroName = full => {
  const cut = full.length > 12 ? full.replace(/,?\s+(Jr\.?|Sr\.?|II|III|IV|V)$/i, '').lastIndexOf(' ') : -1;
  return cut > 0 ? [full.slice(0, cut), el('br'), full.slice(cut + 1)] : [full];
};
// A box score's names: each as ESPN shortens it (G. Antetokounmpo), on one
// line, every row the same size (Jay 2026-11-03: the long one had lost its
// "G." and shrunk). The name column is one width for both teams' tables,
// widened to the longest name there up to a cap; a name past even that
// by the last name alone, and past that cut clean (a 320 phone).
const BOX_NAME_MIN = 124;
function boxNames(rows) {
  for (const [r, tr] of rows) {
    const span = tr?.querySelector?.('.box-name');
    if (span) span.textContent = r.name || r.full || '';
  }
  const first = rows.find(([, tr]) => tr)?.[1];
  let tries = 0;
  const fit = () => {
    if (!first?.isConnected) return ++tries < 20 && requestAnimationFrame(fit);
    const root = first.closest('dialog, .q-sheet') || first.closest('table')?.parentElement;
    if (!root) return;
    // (Every box table in the sheet: both teams' names in the same column.)
    let need = BOX_NAME_MIN;
    for (const sp of root.querySelectorAll('table.box .box-name')) {
      const th = sp.closest('th');
      if (!th || !sp.clientWidth) continue;
      need = Math.max(need, Math.ceil(th.getBoundingClientRect().width - sp.getBoundingClientRect().width + sp.scrollWidth + 1));
    }
    // (Up to 46% of the screen, and never under the column's own width.)
    const cap = Math.max(BOX_NAME_MIN, Math.min(184, Math.round(innerWidth * 0.46)));
    root.style.setProperty('--box-name-w', `${Math.min(need, cap)}px`);
    // (Past even that, a 320 phone: the last name alone, same size, unless a
    // teammate shares it (Jal. and Jay. Williams kept apart); then cut clean.)
    const last = n => String(n || '').replace(/^(\S+\.\s+)+/, '');
    const count = {};
    for (const [r] of rows) count[last(r.name)] = (count[last(r.name)] || 0) + 1;
    for (const [r, tr] of rows) {
      const sp = tr?.querySelector?.('.box-name');
      if (sp && sp.scrollWidth > sp.clientWidth + 1 && count[last(r.name)] === 1) sp.textContent = last(r.name);
    }
  };
  if (typeof requestAnimationFrame === 'function') requestAnimationFrame(fit);
}
function boxTable(tb, key, sport, rowOf) {
  const rows = tb.rows.map(r => [r, rowOf(r)]);
  boxNames(rows);
  const body = el('tbody', {}, rows.map(([, tr]) => tr));
  let { by, dir } = boxSorts.get(key) || { by: -1, dir: 0 };
  const value = (r, i) => {
    const m = /^[+-]?\d+(\.\d+)?/.exec(String(r.stats[i] ?? '').trim());
    return m ? Number(m[0]) : null;
  };
  const apply = () => {
    const order = by < 0 ? rows : [...rows].sort((a, b) => {
      const [x, y] = [value(a[0], by), value(b[0], by)];
      if (x == null || y == null) return (x == null) - (y == null);
      return (x - y) * dir;
    });
    body.replaceChildren(...order.map(([, tr]) => tr));
    heads.forEach((h, k) => {
      h.setAttribute('aria-sort', k === by ? (dir < 0 ? 'descending' : 'ascending') : 'none');
      h.classList.toggle('on', k === by);
    });
  };
  const heads = tb.labels.map((l, i) =>
    el('th', { class: 'sortable', 'aria-sort': 'none' }, [
      el('button', { type: 'button', class: 'sort-btn', title: l, text: boxHead(l, L(), { sport, long: tb.longs?.[i], pitching: tb.name === 'pitching' }), onclick: () => {
        dir = by === i ? (dir === -1 ? 1 : dir === 1 ? 0 : -1) : -1;
        by = dir ? i : -1;
        boxSorts.set(key, { by, dir });
        apply();
      } })
    ])
  );
  if (by >= 0 && by < tb.labels.length) apply();
  // The team's totals under its players (never sorted among them).
  const totals = tb.totals?.some(v => v !== '' && v != null) ? el('tfoot', {}, [el('tr', {}, [el('th', { class: 'left', text: L() === 'en' ? 'Totals' : '合計' }), ...tb.labels.map((_, i) => el('td', { class: 'num', text: tb.totals[i] ?? '' }))])]) : null;
  return el('div', { class: 'table-wrap' }, [el('table', { class: 'data box' }, [el('thead', {}, [el('tr', {}, [el('th', { class: 'left' }), ...heads])]), body, totals])]);
}
// A moment's words: the play on the first line, what came of it small on
// the second ("E. Hernandez 全壘打" over "2 分打點 · 超前"), so neither
// wraps at a stray ·. (A long play, an English sentence, takes two lines.)
// A key moment's row: its words on one line, a little smaller where long
// (VAR：取消 12 碼罰球 beside a face wrapped to two).
const oneLineWords = text => {
  const [main, sub] = momentWords(text);
  // (The line under it too: an English one runs longer.)
  return [fitLine(main), sub && fitLine(sub)];
};
const momentWords = (text, label = '') => {
  const [main, ...rest] = String(text || '').split(' · ');
  return [el('span', { class: 'mo-main' }, [label ? el('b', { text: `${label} · ` }) : null, document.createTextNode(main)]), rest.length ? el('small', { class: 'mo-sub', text: rest.join(' · ') }) : null];
};
// 過程's way around a long game (an NBA game's 400-odd plays): a bar kept
// at the top while it scrolls, a filter (全部 / 得分 / 關鍵: every play,
// the scores, the chart's key moments) and a chip a period that jumps to
// it. Only when the list is long; the filter kept across a live game's
// refreshes (and other games: a way of reading).
// `items`: the rows' recipes in order ({ key, make, head?, scoring?, moment?, run? });
// `keep`: the sheet's own ({ rows: the rows made so far by key, shown: the
// list on the page now }). Only the rows in reach are made: the first
// screen's at once, more as the list is scrolled near its end, and a live
// refresh changes only what changed in the list already there (a new play
// on top, a run's swing), where it's read and its filter as they were. (A
// tap on 過程 made all 500 rows and their 1,000 pictures at once, over a
// second on a phone, and again at every 3-second refresh of a game on.)
const PLAYS_LONG = 40;
const PLAYS_PAGE = 40;
let playsShow = 'all';
function playsNav(items, clockless, keep = { rows: new Map() }) {
  const en = L() === 'en';
  const was = keep.shown?.__plays && keep.shown.isConnected ? keep.shown : null;
  const wrap = was || el('div', { class: 'plays-wrap' });
  const st = (wrap.__plays ||= { ol: el('ol', { class: 'plays' }), nav: el('div', { class: 'plays-nav' }), filter: el('div'), end: el('div', { class: 'plays-end', 'aria-hidden': 'true' }), heads: '', kinds: '', count: 0 });
  const { ol } = st;
  ol.className = `plays${clockless ? ' clockless' : ''}`;
  const long = items.filter(it => !it.head).length >= PLAYS_LONG;
  const kinds = long ? [['all', en ? 'All' : '全部'], ['score', en ? 'Scores' : '得分'], ['key', en ? 'Key' : '關鍵']].filter(([k]) => k === 'all' || items.some(it => (k === 'score' ? it.scoring : it.moment || it.run))) : [];
  if (!kinds.some(([k]) => k === playsShow)) playsShow = 'all';
  // The rows the filter shows (a period's header only over a row of its own).
  const shownItems = () => {
    if (playsShow === 'all') return items;
    const out = [];
    let head = null;
    for (const it of items) {
      if (it.head) head = it;
      else if (it.run || (playsShow === 'score' ? it.scoring : it.moment)) {
        if (head) out.push(head), (head = null);
        out.push(it);
      }
    }
    return out;
  };
  // Each recipe's row: the one made before for the same play as it was, else made now.
  const made = new Map();
  const nodeOf = it => {
    let n = made.has(it.key) ? null : keep.rows.get(it.key);
    if (!n) n = it.make();
    made.set(it.key, n);
    return n;
  };
  let list = shownItems();
  // The first `n` of them in the list, the ones already there left where they are.
  const draw = n => {
    made.clear();
    let cur = ol.firstElementChild;
    for (const it of list.slice(0, n)) {
      const node = nodeOf(it);
      if (node === cur) cur = cur.nextElementSibling;
      else ol.insertBefore(node, cur);
    }
    while (cur) {
      const next = cur.nextElementSibling;
      cur.remove();
      cur = next;
    }
    st.count = Math.min(n, list.length);
    for (const [k, v] of made) keep.rows.set(k, v);
  };
  // More once the list's end comes near (three screens ahead: a fling
  // outran a screen and a half, an empty band till they came).
  const more = n => {
    if (st.count >= list.length) return;
    const add = document.createDocumentFragment();
    for (const it of list.slice(st.count, st.count + n)) add.append(nodeOf(it));
    ol.append(add);
    st.count = Math.min(st.count + n, list.length);
    for (const [k, v] of made) keep.rows.set(k, v);
    // (Still near: looked at again, the observer only tells of a change.)
    watch();
  };
  st.more = () => more(PLAYS_PAGE);
  // (Watched against the sheet's own scrolling box once it's on the page: against the screen, the box's edge cut the margin off.)
  const watch = () => {
    if (typeof IntersectionObserver !== 'function' || !wrap.isConnected) return;
    // (A wide sheet's column of ways around stays in view under the sheet's own head, its height followed.)
    const head = !st.head && wrap.closest('.q-sheet')?.querySelector('.q-sheet-head');
    if (head && typeof ResizeObserver === 'function') (st.head = new ResizeObserver(() => wrap.style.setProperty('--plays-top', `${head.offsetHeight}px`))).observe(head);
    if (!st.io) {
      const root = wrap.closest('.q-sheet');
      st.io = new IntersectionObserver(seen => seen.some(x => x.isIntersecting) && st.more(), { root, rootMargin: '0px 0px 2400px 0px' });
    }
    st.io.unobserve(st.end);
    if (st.count < list.length) st.io.observe(st.end);
  };
  // (Where a live game's reader had read to stays made; the rows the game no longer has, let go.)
  const keys = new Set(items.map(it => it.key));
  for (const k of keep.rows.keys()) if (!keys.has(k)) keep.rows.delete(k);
  draw(Math.max(PLAYS_PAGE, st.count));
  if (typeof IntersectionObserver !== 'function') more(list.length);
  else if (wrap.isConnected) watch();
  else requestAnimationFrame(watch);
  const pick = k => {
    playsShow = k;
    list = shownItems();
    draw(PLAYS_PAGE);
    watch();
    put(st.filter, segmented(kinds, playsShow, pick, 'plays-filter'));
  };
  // The bar: drawn again only when its chips change (a jump row kept where it was scrolled).
  const headKey = items.filter(it => it.head).map(it => it.head).join('|');
  const kindKey = kinds.map(([k]) => k).join('|');
  if (st.kinds !== kindKey || !was) {
    st.kinds = kindKey;
    put(st.filter, kinds.length > 1 ? segmented(kinds, playsShow, pick, 'plays-filter') : null);
  }
  st.pick = pick;
  // A period's chip: its rows made if they aren't yet, then its header at the top.
  st.jump = head => {
    const at = list.findIndex(it => it.head === head);
    if (at < 0) return;
    if (at + PLAYS_PAGE > st.count) more(at + PLAYS_PAGE - st.count);
    const node = keep.rows.get(list[at].key);
    if (!node) return;
    // (The rows above it are laid out only as they come near, sized as
    // guessed until then: put right just under the bar once they are.)
    const settle = (tries = 3) => {
      const scroller = wrap.closest('.q-sheet');
      // (Under the bar; beside it on a wide sheet, at the bar's top.)
      const bar = st.nav.getBoundingClientRect();
      const off = node.getBoundingClientRect().top - (bar.right <= node.getBoundingClientRect().left ? bar.top : bar.bottom);
      if (scroller && Math.abs(off) > 2) scroller.scrollTop += off;
      if (tries > 1) requestAnimationFrame(() => settle(tries - 1));
    };
    node.scrollIntoView({ block: 'start' });
    requestAnimationFrame(() => settle());
  };
  if (st.heads !== headKey || !was) {
    st.heads = headKey;
    const heads = items.filter(it => it.head).map(it => it.head);
    const jumps = long && heads.length > 1 ? el('div', { class: 'plays-jump' }, heads.map(h => el('button', { type: 'button', class: 'q-chip', text: h, onclick: () => st.jump(h) }))) : null;
    put(st.nav, kinds.length > 1 ? st.filter : null, jumps);
  }
  st.nav.style.display = long ? '' : 'none';
  // (On a wide sheet the bar is a column down the left: styles.css .plays-wrap.with-nav.)
  wrap.classList.toggle('with-nav', long);
  if (!was) wrap.append(st.nav, ol, st.end);
  return wrap;
}

// A chart scrolled into view when a moment under it is picked (a long list leaves it off the screen).
function bringIn(plot) {
  const r = plot.getBoundingClientRect();
  if (r.top < 60 || r.bottom > innerHeight - 20) plot.scrollIntoView({ block: 'center', behavior: 'smooth' });
}
// A chart's plot a finger (or a mouse) reads: show(i) for the point nearest
// it while it's down, show() again once it lets go.
function scrubPlot(xs, show, kids) {
  // (Through plot.__impl: a chart updated in place swaps its points and its
  // show, the element under the finger stays the same.)
  const impl = () => plot.__impl || { xs, show };
  const pick = ev => {
    const { xs: at, show: put_ } = impl();
    const r = plot.getBoundingClientRect();
    const f = Math.min(1, Math.max(0, (ev.clientX - r.left) / r.width));
    let lo = 0;
    let hi = at.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (at[mid] <= f) lo = mid;
      else hi = mid;
    }
    // The point looked at (kept: a refresh shows it again on the new line).
    plot.__at = f - at[lo] <= at[hi] - f ? lo : hi;
    put_(plot.__at);
  };
  const leave = () => ((plot.__at = null), impl().show());
  let held = false;
  const plot = el(
    'div',
    {
      class: 'wp-plot',
      'data-noswipe': '',
      onpointerdown: ev => {
        held = true;
        impl().down?.();
        plot.setPointerCapture?.(ev.pointerId);
        pick(ev);
      },
      onpointermove: ev => (held || ev.pointerType === 'mouse') && pick(ev),
      onpointerup: () => ((held = false), leave()),
      onpointercancel: () => ((held = false), leave()),
      onpointerleave: ev => ev.pointerType === 'mouse' && !held && leave()
    },
    kids
  );
  return plot;
}
// The marks under a chart (periods, laps, hours).
const axisRow = marks => (marks.length ? el('div', { class: 'wp-axis', 'aria-hidden': 'true' }, marks.map(m => el('span', { class: m.mid != null ? '' : m.x < 0.04 ? 'start' : m.x > 0.96 ? 'end' : '', style: `left:${((m.mid ?? m.x) * 100).toFixed(2)}%`, text: m.label }))) : null);

// An F1 race's chance for each driver (Polymarket's winner market): over or
// on, a line per driver who ever had a real chance, in the team's colour (a
// teammate's dashed), by lap (while it runs too, from F1's feed; by the
// clock only till two laps are run); a finger on it reads each one's chance
// at that lap. To come: each
// one's chance now, the likeliest first.
const driverShort = name => f1Driver(name).surname || name.split(' ').at(-1);
function raceChanceCard(line, ss, feed = null) {
  const en = L() === 'en';
  if (line.drivers[0]?.chance != null)
    return card(
      T('winChance'),
      el('div', { class: 'wp' }, [
        el(
          'div',
          { class: 'rc-bars' },
          // Each a tap to the driver's page (the weekend's field, or before it's out, the season's drivers).
          line.drivers.map(d =>
            el('button', { class: 'rc-bar', type: 'button', onclick: async () => {
              const who = fieldDriver(ss.field, d.name) || fieldDriver(await seasonDrivers(), d.name);
              if (who?.id) ctx.openPlayer('f1', who.id, who);
            } }, [el('span', { class: 'rc-name' }, [personPic(fieldDriver(ss.field, d.name) || { name: d.name }, 'f1', 'xs round'), el('span', { text: driverShort(d.name) })]), el('span', { class: 'rc-track' }, [el('i', { style: `width:${Math.max(2, d.chance * 100)}%;background:${f1Driver(d.name).color}` })]), el('strong', { class: 'num', text: `${Math.round(d.chance * 100)}%` })])
          )
        )
      ])
    );
  const pts = line.points;
  const w = 320;
  const h = 110;
  const byLap = line.by === 'lap';
  const xs = byLap ? pts.map(p => p.lap / Math.max(1, pts.at(-1).lap)) : lineXs(pts);
  const seen = new Set();
  const paths = line.drivers
    .map((name, k) => {
      const { color, team } = f1Driver(name);
      const mate = seen.has(team || name);
      seen.add(team || name);
      return `<path d="${pts.map((p, i) => `${i ? 'L' : 'M'}${(xs[i] * w).toFixed(1)},${(h - p.c[k] * h).toFixed(1)}`).join(' ')}" class="rc-line" style="stroke:${color}"${mate ? ' stroke-dasharray="5 3"' : ''}/>`;
    })
    .reverse()
    .join('');
  // Every ten laps (or the clock's hours), lined up under the chart.
  const marks = byLap
    ? pts.filter(p => p.lap && p.lap % 10 === 0).map(p => ({ x: p.lap / pts.at(-1).lap, label: en ? `L${p.lap}` : `${p.lap}圈` }))
    : periodMarks([], 'f1', pts, en);
  const grid = [0.25, 0.5, 0.75].map(y => `<line x1="0" x2="${w}" y1="${h * y}" y2="${h * y}" class="wp-mid"/>`).join('') + marks.map(m => `<line x1="${(m.x * w).toFixed(1)}" x2="${(m.x * w).toFixed(1)}" y1="0" y2="${h}" class="wp-grid"/>`).join('');
  // A teammate's chip a ring, as their line is dashed.
  const teams = new Set();
  const chips = line.drivers.map(name => {
    const { color, team } = f1Driver(name);
    const mate = teams.has(team || name);
    teams.add(team || name);
    const who = fieldDriver(ss.field, name);
    return el(who?.id ? 'button' : 'span', { class: `rc-chip${mate ? ' mate' : ''}`, type: who?.id ? 'button' : null, onclick: who?.id ? () => ctx.openPlayer('f1', who.id, who) : null }, [el('i', { class: 'rc-face', style: `--team:${color}` }, [personPic(who || { name }, 'f1', 'xs round')]), el('span', { class: 'rc-key-name', text: driverShort(name, en) }), el('strong', { class: 'num' })]);
  });
  // What turned it: the safety car (the race's kept turns, or a race on, the live feed's), stops, leads.
  const last = pts.length - 1;
  const idxOfLap = lap => Math.max(0, Math.min(last, pts.findIndex(p => p.lap >= lap) < 0 ? last : pts.findIndex(p => p.lap >= lap)));
  const idxOfT = t => {
    let k = 0;
    while (k < last && pts[k + 1].t <= t) k++;
    return k;
  };
  let bands = [];
  let events = [];
  // An event ([lap, kind, k], a climb's from, to and first lap after) at its point.
  const evOf = ([lap, kind, k, from, to, lap0, how]) => ({ i: idxOfLap(lap), kind, k, ...(kind === 'climb' ? { from, to, i0: idxOfLap(lap0), lap0, lap1: lap, how } : {}) });
  if (byLap && line.bands) {
    bands = line.bands.map(([from, to, kind, why, who]) => ({ i0: idxOfLap(from - 1), i1: idxOfLap(to), kind, from, to, why, who }));
    events = (line.events || []).map(evOf);
  } else if (feed?.control?.length) {
    // A race on: the live feed's race control, by its laps (or the clock, before two laps are run).
    const msgs = feed.control.map(m => ({ ...m, t: Date.parse(/Z|[+-]\d\d:?\d\d$/.test(m.at) ? m.at : `${m.at}Z`) / 1000 })).filter(m => Number.isFinite(m.t));
    const byT = new Map(msgs.map(m => [m.t, m]));
    // A car's number to its driver's name (the feed's cars).
    const family = n => feed.cars?.find(c => String(c.no) === String(n))?.name || '';
    bands = controlBands(msgs, m => m.t, pts.at(-1).t ?? Infinity).map(([a, b, kind, m]) => {
      const from = byT.get(a)?.lap || null;
      // (Why: a car out of the race in the laps before it too, as a race over has it: Bottas, Mexico 2026's red flag.)
      const out = from ? (feed.cars || []).filter(c => (c.retired || c.stopped) && c.laps >= from - 4 && c.laps <= from).map(c => c.name) : [];
      const cause = causeOf(msgs, m?.t ?? a, out, family);
      const to = byT.get(b)?.lap || feed.lap?.now || null;
      return { i0: byLap ? idxOfLap((from || 1) - 1) : idxOfT(a), i1: byLap ? idxOfLap(to || from || 1) : idxOfT(b), kind, from, to, why: cause?.kind, who: cause?.who };
    });
    // By lap: who led each lap, the drawn drivers' stops and retirements, as a race over has them.
    if (byLap) events = liveRaceEvents(feed, line.drivers).filter(([lap]) => lap <= pts.at(-1).lap).map(evOf);
  }
  const names = line.drivers.map(n => driverShort(n, en));
  // (The start: the first lap's end, or three minutes in on the clock.)
  const start = byLap ? idxOfLap(1) : idxOfT(pts[0].t + 180);
  const moments = raceMoments(pts, names, bands, events, en, n => driverShort(n, en), start);
  // (Every moment, a band's start too, in the order of the race: the list under the chart.)
  const listed = [...moments].sort((a, b) => a.i - b.i);
  // The driver's face: the one a moment is about (a band, its cause).
  const face = m => {
    const name = m.band ? m.driver || '' : line.drivers[m.k];
    const who = fieldDriver(ss.field, name);
    return personTap('f1', who, personPic(who || { name }, 'f1', 'sm round'));
  };
  const colorOf = k => f1Driver(line.drivers[k]).color;
  // (None on a decided game's run to the result: no price there to move.)
  const gainChip = m => {
    const { k, delta } = m.gain || m;
    // (Its own driver, named in its words: the number alone, in their colour.
    // "Verstappen 升到領先 · Verstappen +9%" left the words no room at 320.)
    const own = !m.gain && !m.band && String(m.text).includes(names[k]);
    // (Under 3 points: no chip. "Hamilton +1%" on a red flag read as if it didn't matter, Jay 2026-11-03.)
    return pts[m.i]?.settled || Math.round(Math.abs(delta) * 100) < 3 ? null : el('span', { class: 'wp-gain', style: `color:${colorOf(k)};background:color-mix(in srgb, ${colorOf(k)} 16%, transparent)`, text: `${own ? '' : `${names[k]} `}${delta >= 0 ? '+' : '−'}${Math.round(Math.abs(delta) * 100)}%` });
  };
  const shade = bands.map(b => `<rect x="${(xs[b.i0] * w).toFixed(1)}" y="0" width="${Math.max(2, (xs[b.i1] - xs[b.i0]) * w).toFixed(1)}" height="${h}" class="rc-band ${b.kind}"/>`).join('');
  // Tagged in a strip above the chart (never over the lines), each over its
  // band's start; one that would sit on another (Mexico 2026: the safety
  // car on lap 44, the red flag on 45) on a second row, not pushed along
  // away from its band (the red flag's tag sat on the next safety car's).
  // (A tag's width as a share of the chart, at a phone's: its letters and padding.)
  const rowsEnd = [-1, -1];
  const tags = bands.map(b => {
    const text = b.kind === 'red' ? (en ? 'RED' : '紅旗') : b.kind.toUpperCase();
    const wide = (text.length * (/[A-Z]/.test(text) ? 7 : 11) + 10) / 300;
    const x = Math.min(1 - wide, Math.max(0, xs[b.i0] - wide / 2 + Math.max(0, xs[b.i1] - xs[b.i0]) / 2));
    const row = rowsEnd.findIndex(end => x > end + 0.01);
    const r = row < 0 ? 1 : row;
    rowsEnd[r] = x + wide;
    return el('span', { class: `rc-band-tag ${b.kind}${r ? ' r2' : ''}`, style: `left:${(x * 100).toFixed(1)}%`, text });
  });
  const twoRows = tags.some(t => t.classList.contains('r2'));
  // Each moment about a driver numbered on their line, the same number in the
  // list under the chart (a bare dot on the line said nothing: Jay 2026-11-03,
  // "dots floating in nowhere").
  const numbered = [...moments].filter(m => !m.band).sort((a, b) => a.i - b.i);
  const numOf = m => numbered.indexOf(m) + 1;
  const pins = numbered.map(m => el('span', { class: 'wp-moment rc-pin', style: `left:${xs[m.i] * 100}%;top:${(1 - pts[m.i].c[m.k]) * 100}%;--team:${colorOf(m.k)}`, text: String(numOf(m)) }));
  const at = el('small', { class: 'wp-at' });
  const why = el('div', { class: 'wp-why', hidden: true });
  const rule = el('span', { class: 'wp-rule', hidden: true });
  const lapText = p => (byLap ? (p.lap ? (en ? `Lap ${p.lap}` : `第 ${p.lap} 圈`) : en ? 'The start' : '起跑') : stampAt([], 'f1', p.t, en));
  const open = ss.status.state === 'in' ? bands.find(b => b.i1 >= last) : null;
  // What happened there, a line each: every moment at that point (two at one lap: both).
  const tell = (list, label) => {
    const ms = (Array.isArray(list) ? list : [list]).filter(Boolean);
    why.hidden = !ms.length;
    why.classList.toggle('many', ms.length > 1);
    const line = m => [el('span', { class: 'wp-why-icon' }, [m.band && !m.driver ? momentGlyph(m.icon) : face(m)]), el('span', { class: 'wp-why-text' }, momentWords(m.text, label)), gainChip(m)];
    if (ms.length === 1) put(why, ...line(ms[0]));
    // (Each with its number, as on the line and in the list.)
    else if (ms.length) put(why, ...ms.map(m => el('div', { class: 'wp-why-row' }, [m.band ? null : el('b', { class: 'rc-pin-n', style: `--team:${colorOf(m.k)}`, text: String(numOf(m)) }), ...line(m)])));
  };
  const show = (j, picked) => {
    // A moment picked from the list: that one; a finger close to a stop or a
    // lead: the closest, and any other at that very lap with it.
    const here = picked ? [picked] : j != null ? momentsAt(moments.filter(m => !m.band), xs, j) : [];
    const near = here[0] || null;
    rows.forEach((r, k) => r.classList.toggle('on', listed[k] === picked));
    pins.forEach((p, n) => p.classList.toggle('on', here.includes(numbered[n])));
    const i = near ? near.i : j;
    const p = pts[i ?? last];
    chips.forEach((c, k) => (c.lastChild.textContent = `${Math.round(p.c[k] * 100)}%`));
    // Who led then (of the drivers drawn), and the safety car if it was out.
    const k = i ?? last;
    const lead = [...events].reverse().find(ev => ev.kind === 'lead' && ev.i <= k);
    const under = bands.find(b => k > b.i0 && k <= b.i1);
    const leader = lead ? (typeof lead.k === 'number' ? names[lead.k] : driverShort(lead.k, en)) : '';
    const state = [leader ? (en ? `${leader} leads` : `${leader} 領先`) : '', under ? bandName(under.kind, en) : ''].filter(Boolean).map(x => ` · ${x}`).join('');
    at.textContent = i == null ? `${ss.status.state === 'post' ? (en ? 'Final' : '終場') : lapText(p)}${state}` : `${lapText(p)}${state}`;
    at.classList.toggle('on', i != null);
    // On a moment, or under the safety car: what it was.
    const bandOf = m => bands.find(b => m.i === Math.min(b.i1, b.i0 + 1));
    const inBand = i != null && !near ? moments.find(m => m.band && bands.some(b => b === bandOf(m) && i >= b.i0 && i <= b.i1)) : null;
    if (i == null) tell(open ? moments.find(m => m.band && bandOf(m) === open) : null, open ? (en ? 'Now' : '出動中') : '');
    else tell(here.length ? here : inBand, '');
    rule.hidden = i == null;
    if (i != null) rule.style.left = `${xs[i] * 100}%`;
  };
  const plot = scrubPlot(xs, show, [el('div', { html: `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" class="wp-chart rc-chart" aria-hidden="true">${shade}${grid}${paths}</svg>` }), ...pins, rule]);
  const strip = tags.length ? el('div', { class: `rc-band-tags${twoRows ? ' two' : ''}`, 'aria-hidden': 'true' }, tags) : null;
  const rows = listed.map(m => el('div', { class: 'wp-mo' }, [el('span', { class: 'wp-mo-face' }, [m.band && !m.driver ? momentGlyph(m.icon) : face(m)]), el('button', { type: 'button', class: 'wp-mo-go', onclick: () => (show(m.i, m), bringIn(plot)) }, [el('span', { class: 'wp-mo-body' }, [el('small', { class: 'wp-mo-at' }, [m.band ? null : el('b', { class: 'rc-pin-n', style: `--team:${colorOf(m.k)}`, text: String(numOf(m)) }), m.laps && m.laps[1] > m.laps[0] ? (en ? `Laps ${m.laps[0]}–${m.laps[1]}` : `第 ${m.laps[0]}–${m.laps[1]} 圈`) : lapText(pts[m.i])]), el('span', { class: 'wp-mo-text' }, oneLineWords(m.text))]), gainChip(m)])]));
  show();
  const list = listed.length
    ? el('div', { class: 'wp-moments' }, [el('p', { class: 'mini-h', text: en ? 'Key moments' : '關鍵時刻' }), ...rows])
    : null;
  // (The key: the likeliest now first, Jay 12-06, in the lap charts' grid; each chip keeps its
  // driver's index, its place set by its order.)
  const odds = pts[last]?.c || [];
  [...chips.keys()].sort((a, b) => (odds[b] ?? 0) - (odds[a] ?? 0)).forEach((k, r) => (chips[k].style.order = String(r)));
  return card(T('winProb'), el('div', { class: 'wp' }, [el('div', { class: `rc-chips n${Math.min(4, chips.length)}` }, chips), at, strip, plot, axisRow(marks), why, list]));
}

// ---- Race weekends ----------------------------------------------------------------------

// A driver in a race: their page, where ESPN has one; else just the name.
// A face that opens its person's page (a moment's player, a race's driver), else just the face.
// The live panel's batter, pitcher or top scorer: the whole of it a tap to their page.
function lpPerson(league, p, children) {
  const can = p?.id && LEAGUES[league]?.espn && /^\d+$/.test(String(p.id));
  return can ? el('button', { class: 'lp-person tap', type: 'button', 'aria-label': p.name || '', onclick: ev => (ev.stopPropagation(), ctx.openPlayer(league, String(p.id), { name: p.name, logo: p.headshot })) }, children) : el('div', { class: 'lp-person' }, children);
}
function personTap(league, p, pic) {
  const can = p?.id && LEAGUES[league]?.espn && /^\d+$/.test(String(p.id));
  return can ? el('button', { class: 'wp-who', type: 'button', 'aria-label': p.name || '', onclick: ev => (ev.stopPropagation(), ctx.openPlayer(league, p.id, p)) }, [pic]) : pic;
}
// A team's logo anywhere on a game's page opens the team (Jay 2026-11-10: "every
// player and team clickable, headshots and logos too"); a team with no page, as drawn.
function teamLogoTap(league, t, pic) {
  const can = t?.id && !t.guest && !t.athlete && hasTeamPage(league);
  return can ? el('button', { class: 'wp-who team', type: 'button', 'aria-label': t.short || t.name || '', onclick: ev => (ev.stopPropagation(), ctx.openTeam(league, String(t.id), t)) }, [pic]) : pic;
}
function personName(league, p, cls = 'field-name') {
  if (!p) return el('span', { class: cls });
  const can = p.id && LEAGUES[league]?.espn && /^\d+$/.test(String(p.id));
  return can ? el('button', { class: `link ${cls}`, type: 'button', onclick: () => ctx.openPlayer(league, p.id, p) }, [playerName(p.full || p.name, 'full', p.name)]) : el('span', { class: cls }, [playerName(p.full || p.name, 'full', p.name)]);
}
// A play in 過程 (and the live panel's latest): the player's face (a tap
// opens them), or the team's logo for a team's play; what happened in
// Chinese on one line (lib/moments.mjs's feedText; English: ESPN's words),
// and under it, small, the team and who helped (an assist, a steal), so no
// line wraps. `side`: the team ({ name, short, logo }) or its name.
// A season's numbers all ESPN's "--" (or blank): a player who hasn't played this season.
const noneYet = st => Boolean(st?.list?.length) && st.list.every(x => /^(--|-|–|—)?$/.test(String(x.value ?? '').trim()));
function playLine(league, p, side) {
  const team = typeof side === 'string' ? side : side?.short || side?.name || '';
  // (An own goal: the team it counts for, not the defender who put it in.)
  const own = /own-goal/i.test(String(p.kind || p.type || ''));
  // A player's play: their face with their team's badge on it, so the small
  // line under it is the play's details alone (the team's name took its room).
  const badged = Boolean(p.pic && !own && side?.logo);
  const parts = playParts(feedText(LEAGUES[league]?.sport, p, L() === 'en', team), badged ? '' : team);
  // (A name never split over two lines: J. Embiid, C. Porter Jr. kept whole, the line broken between names and words.)
  const whole = t => String(t || '').replace(/\b([A-Z][a-z]{0,2}\.) (?=\p{Lu})/gu, '$1\u00a0').replace(/ (Jr\.|Sr\.|II|III|IV)\b/g, '\u00a0$1');
  const main = whole(parts.main);
  // Who helped, as faces (a tap to their page): their names taken out of the small line.
  const helpers = (p.helpers || []).filter(h => h.pic?.id);
  const sub = whole(helpers.length ? String(parts.sub || '').split(' · ').filter(x => !helpers.some(h => h.name && x.includes(h.name.split(' ').at(-1)))).join(' · ') : parts.sub);
  // (An own goal: the team's badge, the defender's small head on it, a tap to his page.)
  const face = p.pic && !own ? personTap(league, p.pic, el('span', { class: 'play-face' }, [personPic(p.pic, league, 'xs round'), badged ? logo(side.logo, team, 'play-badge') : null])) : own && p.pic && side?.logo ? personTap(league, p.pic, el('span', { class: 'play-face og' }, [logo(side.logo, team, 'xs play-team'), personPic(p.pic, league, 'play-head round')])) : side?.logo ? teamLogoTap(league, side, logo(side.logo, team, 'xs play-team')) : null;
  // A play with neither (本節結束, 比賽結束): the league's mark, so every row has its picture.
  // Who on a line of their own, what they did under it with the rest
  // (Jay 2026-11-03: "S. Gilgeous-Alexander 跳投不進" crammed on one line):
  // every play the same two lines, a long name given the row's whole width.
  const split = PLAY_WHO.exec(main);
  const words = split
    ? [fitName(el('span', { class: 'play-main play-who' }), split[1], split[1]), el('span', { class: 'play-line' }, [el('span', { class: 'play-what', text: split[2] }), sub ? el('small', { class: 'play-sub', text: sub }) : null, helpers.length ? helpersLine(league, helpers) : null])]
    : [el('span', { class: 'play-main', text: main }), sub ? el('small', { class: 'play-sub', text: sub }) : null, helpers.length ? helpersLine(league, helpers) : null];
  return el('span', { class: `play-text${face ? ' has-face' : ''}` }, [face || el('span', { class: 'play-none', 'aria-hidden': 'true' }, [leagueMark(league)]), el('span', { class: 'play-words' }, words)]);
}

// Where to watch in Taiwan: a game's own channels (a schedule's: the
// channel, its commentary, when it starts, a tap to watch it in the app),
// else the league's service.
// A finished game on ELTA: where to watch it again (回看 on its channel for
// 48 hours, then its video, ELTA.tv's season page while it isn't up).
// A finished game on ELTA, at the top beside its highlights and drawn like
// them: its whole game to watch again (its video; within 48 hours with no
// video yet, its channel, the game tapped in the guide; the season's page
// while it isn't up), and a channel's 回看 when the video lacks the
// commentary the person likes. Gone when ELTA didn't show it. Drawn once:
// what was found is kept (a sheet drawn again shows it at once), and while
// it's looked for the row is already in its place and look, the same logo
// staying when it's filled in (no blink, no row popping in).
const replayKnown = new Map();
// ELTA's mark (its app's icon, as it is) from the stylesheet, not a picture
// element: decoded once when the app opens (one kept off screen) and every
// row's the same image already drawn, so it never blinks.
const eltaLogo = () => el('span', { class: 'replay-icon', 'aria-hidden': 'true' });
if (typeof document !== 'undefined' && document.body) document.body.append(el('span', { class: 'replay-icon replay-icon-keep', 'aria-hidden': 'true' }));
// Where a program is in its channel's guide: the channel, its day and the
// time it started ("愛爾達1台・10/6（二）19:30"), so it's found at once.
function guideText(b, en = L() === 'en') {
  if (en) return b.at ? `${b.short.en} · ${guideWhen(b.at, true)}` : `${b.short.en}: tap the game in its guide`;
  return b.at ? `${b.short.zh}・${guideWhen(b.at)}` : `${b.short.zh}・在節目表點這場`;
}
function replayRows(e, r, logo = eltaLogo()) {
  const en = L() === 'en';
  const row = (b, title, sub, go, cls, icon) => watchLink(b, { class: `replay-link${cls}` }, [icon, el('span', { class: 'yt-text' }, [el('strong', { text: title }), el('small', { class: 'one-line', text: sub })]), el('span', { class: 'replay-go', text: go })]);
  if (r.channels) {
    const b = r.channels[0];
    return [row(b, en ? 'Replay on the channel' : '頻道回看', guideText(b, en), en ? 'Channel' : '開頻道', '', logo)];
  }
  // Its video not found (not up yet, or not shown): said so, with nothing to tap.
  if (!r.episode)
    return [el('div', { class: 'replay-link none' }, [logo, el('span', { class: 'yt-text' }, [el('strong', { text: en ? 'Full game replay' : '全場重播' }), el('small', { class: 'one-line', text: en ? 'Not on ELTA.tv yet' : '愛爾達還沒上架這場' })])])];
  // (In English, what's in it, never ELTA's own Chinese title: 巴西站 正賽（中文）; One language, Jay 11-13.)
  const sub = en ? (r.episode.english ? 'ELTA.tv · original audio' : 'ELTA.tv · Chinese commentary') : `${r.episode.label}${r.alsoChannels ? '（中文）' : ''}`;
  const alt = r.alsoChannels?.[0];
  return [
    row(r.video, en ? 'Full game replay' : '全場重播', sub, en ? 'Watch' : '觀看', '', logo),
    alt ? row(alt, alt.audio === 'en' ? (en ? 'Channel replay, original audio' : '頻道回看（原音）') : en ? 'Channel replay, bilingual' : '頻道回看（雙語）', guideText(alt, en), en ? 'Channel' : '開頻道', ' alt', eltaLogo()) : null
  ].filter(Boolean);
}
// Apple TV's row: the game's own page (`apple.game`), else the channel's.
const replayLinkRow = (apple, en) =>
  el('div', { class: 'replay-group' }, [
    watchLink(apple, { class: 'replay-link' }, [serviceIcon('appletv'), el('span', { class: 'yt-text' }, [el('strong', { text: en ? 'Full game replay' : '全場重播' }), el('small', { class: 'one-line', text: apple.game ? (en ? 'Apple TV · MLS Season Pass' : 'Apple TV・MLS Season Pass') : en ? "On Apple TV's MLS channel" : '在 Apple TV 的 MLS 頻道' })]), el('span', { class: 'replay-go', text: en ? 'Watch' : '觀看' })])
  ]);
// The person's other services that keep the game whole (tv.mjs wholeOf: League Pass, NFL Game Pass,
// a TPBL game's own YouTube live), each a row at the game's page there, under ELTA's.
function replayLink(e) {
  if (e?.status?.state !== 'post' || e.status.void) return null;
  const en = L() === 'en';
  const rest = wholeOf(e).filter(b => b.svc !== 'appletv').map(b =>
    watchLink(b, { class: 'replay-link' }, [serviceIcon(b.svc), el('span', { class: 'yt-text' }, [el('strong', { text: en ? 'Full game replay' : '全場重播' }), el('small', { class: 'one-line', text: b[en ? 'en' : 'zh'] })]), el('span', { class: 'replay-go', text: en ? 'Watch' : '觀看' })])
  );
  const first = listedReplay(e);
  return rest.length ? el('div', { class: 'stack tight' }, [first, el('div', { class: 'replay-group' }, rest)]) : first;
}
function listedReplay(e) {
  // Apple TV (MLS): every game whole, at its own page once Shared-Data has it, else the channel's.
  const apple = tvOf(e).find(b => b.svc === 'appletv');
  if (apple) {
    const en = L() === 'en';
    // An older game's page is in its month's file: read, then the row points at the game.
    if (!apple.game && watchMonthWanted(e)) {
      const wait = replayLinkRow(apple, en);
      loadWatchMonth(e, packJson).then(() => wait.isConnected && tvOf(e).find(b => b.svc === 'appletv')?.game && wait.replaceWith(listedReplay(e)));
      return wait;
    }
    return replayLinkRow(apple, en);
  }
  if (broadcastsOf(e.league)[0]?.svc !== 'elta') return null;
  // Only where there'll likely be one (a season of videos, or its channel in
  // ELTA's list): a row that comes and goes would move the sheet.
  if (!ELTA_VOD_LEAGUES.has(e.league) && !tvOf(e).some(b => b.exact)) return null;
  const key = `${e.league}:${e.id}:${e.sessionKey || ''}`;
  // Known this session: a video found, for good; none found (or only the
  // channels' 回看), for ten minutes, then looked for again (ELTA puts a
  // game's video up hours later, and an installed app stays open for days:
  // a game opened before it was up said "none" until the app was closed).
  const known = replayKnown.get(key);
  if (known && (known.r?.episode || Date.now() - known.at < 10 * 60_000)) {
    const r = known.r;
    return r ? el('div', { class: 'replay-group' }, replayRows(e, r)) : null;
  }
  const en = L() === 'en';
  const logo = eltaLogo();
  const out = el('div', { class: 'replay-group' }, [
    el('div', { class: 'replay-link wait' }, [logo, el('span', { class: 'yt-text' }, [el('strong', { text: en ? 'Full game replay' : '全場重播' }), el('small', { class: 'one-line', text: en ? 'Finding it on ELTA.tv…' : '在愛爾達找這場…' })]), el('span', { class: 'replay-go', style: 'visibility:hidden', 'aria-hidden': 'true', text: en ? 'Watch' : '觀看' })])
  ]);
  replayOf(e)
    .then(r => {
      replayKnown.set(key, { r, at: Date.now() });
      if (!r) return out.remove();
      put(out, ...replayRows(e, r, logo));
    })
    .catch(() => out.remove());
  return out;
}
// A 球員視角's line: who it follows, or plainly that ELTA hasn't said.
const camLine = (e, b) => {
  const who = e && camKnownOf(e, b);
  return L() === 'en' ? (who ? `Player cam: ${who}` : 'Player cam · player not named by ELTA') : who ? `球員視角：${who}` : '球員視角・愛爾達未公布跟拍球員';
};
// A broadcast's lines on 台灣轉播, each short enough for its row.
function twLines(b, e) {
  const en = L() === 'en';
  const when = at => {
    const iso = new Date(at).toISOString();
    return localDate(at) === today() ? clock(iso) : `${dayLabel(localDate(at))} ${clock(iso)}`;
  };
  const guess = e?.timeFrom === 'elta';
  const air = at => (guess ? (en ? `Expected ${when(at)}` : `預計 ${when(at)}`) : `${when(at)} ${en ? 'on air' : '開播'}`);
  // Past ELTA's list: its guess, said so (its usual channel then, or only 愛爾達).
  if (b.guess) return [[en ? 'Estimate' : '預估', b.ch ? audioName(b) : ''].filter(Boolean).join(en ? ', ' : '・'), en ? 'Updated once ELTA lists it' : '節目表公布後更新'];
  if (b.ch) return [b.audio === 'cam' ? camLine(e, b) : [audioName(b), b.adFree ? (en ? 'no ads' : '無廣告') : ''].filter(Boolean).join(en ? ', ' : '・'), b.at ? air(b.at) : ''].filter(Boolean);
  if (b.svc === 'leaguepass') return [b.game ? (en ? "Opens at this game's page" : '直接開這場的頁面') : en ? 'Every NBA game in Taiwan' : '台灣可看每場 NBA'];
  if (b.svc === 'cpbltv') return [en ? 'All-games package' : '中職全賽事包'];
  // (On ELTA's channel there: said as ELTA's own is, its commentary and when it's on air.)
  if (b.svc === 'hami' && b.via) return [[b.via[en ? 'en' : 'zh'], audioName(b)].filter(Boolean).join(en ? ', ' : '・'), b.at ? air(b.at) : ''].filter(Boolean);
  if (b.svc === 'hami') return [b.nba ? (en ? 'NBA schedule' : 'NBA 直播賽程') : (en ? 'Home team stream' : '主場線上直播')];
  if (b.svc === 'gamepass') return [en ? 'Separate NFL subscription' : '需另訂 NFL Game Pass'];
  if (b.svc === 'videoland') return [b.nba || e?.league === 'tpbl' ? (en ? 'TV schedule' : '電視節目表') : (en ? 'Home team stream' : '主場線上直播')];
  // (DAZN: CPBL's home clubs' streams; LaLiga's every game, its rights alone here.)
  if (b.svc === 'dazn') return [e?.league === 'cpbl' ? (en ? 'Home team stream' : '主場線上直播') : en ? 'Every game' : '每場都有'];
  if (b.svc === 'netflix') return [en ? 'Live in Taiwan' : '台灣直播'];
  if (b.svc === 'appletv') return [en ? 'Every game' : '每場都有'];
  // (TPBL: every game live on the league's own channel.)
  if (b.svc === 'youtube') return [en ? "Every game, on the league's channel" : '每場都在聯盟頻道直播'];
  if (b.every) return [en ? 'Every session' : '每節都轉播'];
  // A play-off game ELTA hasn't named yet (MLB's postseason: it has every game).
  if (b.tba) return [en ? 'Every postseason game' : '季後賽每場都轉播', guess ? air(Date.parse(e.start)) : ''].filter(Boolean);
  return [en ? 'On ELTA, says NBA.com' : 'NBA.com 確認有轉播'];
}
// (Nothing drawn: finds the line above it once the name comes.)
function camLater(e, b) {
  const mark = el('i', { hidden: true });
  camPlayerOf(e, b).then(who => {
    const line = who && mark.isConnected && mark.previousElementSibling?.querySelector('small.one-line');
    if (line) line.textContent = camLine(e, b);
  });
  return mark;
}
function twCard(league, e = null) {
  const list = e ? tvOf(e) : broadcastsOf(league);
  const exact = list.filter(b => b.exact);
  const rest = list.filter(b => !exact.includes(b));
  return card(
    T('watchTw'),
    list.length
      ? el('div', { class: 'stack tight' }, [
          exact.length
            ? el(
                'div',
                { class: 'tw-exact' },
                exact.map(b =>
                  watchLink(watchLinkOf(e, b), { class: 'tw-watch' }, [
                    serviceIcon(b.svc),
                    el('span', { class: 'tw-watch-name' }, [
                      el('strong', { text: tvName(b) }),
                      // Short lines, each designed for its own row (one long one wrapped):
                      // its commentary and ads, then when it's on air (its day too when
                      // it isn't today; 預計 when the game's hour isn't set and this is
                      // ELTA's slot); a channel not yet named, who says it's on.
                      ...twLines(b, e).map(text => el('small', { class: 'one-line', text }))
                    ]),
                    // (Who a 球員視角 follows, looked up on ELTA.tv: its line said again once found.)
                    b.audio === 'cam' && e && !camKnownOf(e, b) ? camLater(e, b) : null,
                    b.url ? el('span', { class: 'tw-watch-go' }, [el('span', { class: 'watch-play', 'aria-hidden': 'true' }), document.createTextNode(b.svc === 'videoland' && e?.league !== 'cpbl' ? (L() === 'en' ? 'Schedule' : '節目表') : (L() === 'en' ? 'Watch' : '觀看'))]) : null
                  ])
                )
              )
            : null,
          rest.length ? el('div', { class: 'tw-list' }, rest.map(b => el('span', { class: 'tw-chip', text: tvName(b) }))) : null
        ])
      : el('p', { class: 'muted small', text: T('noTw') }),
    { sub: league === 'nba' ? 'NBA.com' : league === 'cpbl' ? (L() === 'en' ? 'Taiwan streaming packages' : '台灣轉播方案') : twSource(exact, L() === 'en') }
  );
}

// A race weekend's sessions as one timeline, by day (the owner, 2026-10-27:
// the session pills and a list of the same sessions under them read as old):
// each session a stop on one line (done, on, next, to come; 正賽 its
// chequered mark), its short name and hour under it, the days over them. A
// tap picks the session whose order shows below.
const SESSION_KIND = { Race: 'race', Qual: 'qual', SR: 'sprint', SS: 'sq', SQ: 'sq' };
// The session on, else the next to come (one rule for the hero and the line).
const nextSession = (sessions, now = Date.now()) => sessions.find(x => x.status.state === 'in') || sessions.find(x => x.status.state === 'pre' && Date.parse(x.start) > now);
function sessionLine(sessions, pick, onPick) {
  const en = L() === 'en';
  const next = nextSession(sessions);
  const days = [];
  for (const x of sessions) {
    const d = localDate(Date.parse(x.start));
    if (days.at(-1)?.d === d) days.at(-1).n++;
    else days.push({ d, n: 1 });
  }
  const word = x => (x.status.state === 'in' ? T('live') : x.status.state === 'post' ? T('final') : x === next ? (en ? 'Next' : '下一節') : '');
  const stops = sessions.map((x, i) => {
    const kind = SESSION_KIND[x.abbr] || 'other';
    const state = x.status.state === 'in' ? 'live' : x.status.state === 'post' ? 'done' : x === next ? 'next' : 'later';
    // The line to it filled once the one before is over; on from it once this one is.
    const from = i > 0 && sessions[i - 1].status.state === 'post';
    return el(
      'button',
      {
        class: `wkt-stop ${kind} ${state}${from ? ' from' : ''}${x.status.state === 'post' ? ' to' : ''}`,
        type: 'button',
        'aria-pressed': String(i === pick),
        'aria-label': [sessionName(x, L()), dayLabel(localDate(Date.parse(x.start))), timeText(x), word(x)].filter(Boolean).join(' '),
        onclick: () => onPick(i)
      },
      [el('span', { class: 'wkt-dot', 'aria-hidden': 'true' }), el('span', { class: 'wkt-name', text: sessionName(x, L(), true) }), el('span', { class: 'wkt-time num', text: timeText(x) })]
    );
  });
  return el('div', { class: 'q-card wkt', style: `--n:${sessions.length}` }, [
    ...days.map(({ d, n }) => el('span', { class: 'wkt-day num', style: `grid-column:span ${n}`, text: dayLabel(d) })),
    ...stops
  ]);
}
// How long until a time, in the largest two parts: 3 天 14 小時, 5 小時 12 分, 12 分.
function untilText(ms, en) {
  const m = Math.max(0, Math.floor(ms / 60_000));
  const d = Math.floor(m / 1440);
  const h = Math.floor((m % 1440) / 60);
  const mm = m % 60;
  if (m < 1) return en ? 'Starting' : '即將開始';
  if (d) return en ? `${d}d ${h}h` : `${d} 天 ${h} 小時`;
  if (h) return en ? `${h}h ${mm}m` : `${h} 小時 ${mm} 分`;
  return en ? `${mm} min` : `${mm} 分`;
}
// A race weekend's hero: its flag, name, circuit and days; then what's next:
// the session on, the countdown to the next, or (all over) the race's winner;
// following it, and watching what's on.
function weekendHero(e, sessions) {
  const en = L() === 'en';
  const first = localDate(Date.parse(sessions[0]?.start || e.start));
  const last = localDate(Date.parse(sessions.at(-1)?.start || e.start));
  const md = d => `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}`;
  const span = first === last ? dayLabel(first) : `${md(first)} – ${md(last)}`;
  const now = nextSession(sessions);
  const race = sessions.find(x => x.abbr === 'Race') || sessions.at(-1);
  const winner = !now && race?.status.state === 'post' ? race.field?.[0] : null;
  let panel = null;
  if (now?.status.state === 'in') {
    panel = el('div', { class: 'wkh-now live' }, [el('span', { class: 'wkh-k' }, [el('i', { class: 'wkh-live', 'aria-hidden': 'true' }), document.createTextNode(T('live'))]), el('strong', { class: 'wkh-big', text: sessionName(now, L()) })]);
  } else if (now) {
    const count = el('strong', { class: 'wkh-big num' });
    const tick = () => (count.textContent = untilText(Date.parse(now.start) - Date.now(), en));
    tick();
    const timer = setInterval(() => (count.isConnected ? tick() : clearInterval(timer)), 20_000);
    panel = el('div', { class: `wkh-now${now.abbr === 'Race' ? ' race' : ''}` }, [
      el('span', { class: 'wkh-k', text: `${en ? 'Next' : '下一節'} · ${sessionName(now, L())}` }),
      count,
      el('small', { class: 'wkh-at num', text: `${dayLabel(localDate(Date.parse(now.start)))} ${timeText(now)}` })
    ]);
  } else if (winner) {
    panel = el('div', { class: 'wkh-now done' }, [
      personPic(winner, e.league, 'round wkh-pic'),
      el('span', { class: 'wkh-win' }, [el('span', { class: 'wkh-k', text: en ? 'Race winner' : '正賽冠軍' }), el('strong', { class: 'wkh-big', text: winner.short || winner.name })])
    ]);
  }
  return el('div', { class: 'q-hero-card wk-hero' }, [
    el('div', { class: 'wkh-top' }, [
      raceFlag(e, 'big wkh-flag'),
      el('div', { class: 'wkh-text' }, [el('small', { class: 'wkh-over num', text: span }), el('h3', { class: `wkh-name${e.name.length > 16 ? ' long' : ''}`, text: e.name }), e.venue ? el('small', { class: 'wkh-where', text: e.venue }) : null])
    ]),
    panel,
    weekendFollow(e),
    watchButton(e, 'wide')
  ]);
}

// A part of a weekend's sheet read on its own: its card's shape meanwhile,
// the card faded in when it comes, nothing left where there's nothing.
function lateCard(title, height, load) {
  const box = card(title, el('i', { class: 'skel wk-skel', style: `height:${height}px` }));
  load()
    .then(node => (node ? (node.classList.add('fade-in'), box.replaceWith(node)) : box.remove()))
    .catch(() => box.remove());
  return box;
}
const pts = r => Number(r?.stats?.PTS) || 0;
// The championship going into the weekend: what the leader needs (the
// table's race line), the top three drivers on bars of their points (a tap
// to their page), and the teams' lead in a line.
function titleFightCard(e) {
  const en = L() === 'en';
  const title = en ? 'Title fight' : '冠軍之爭';
  if (!ctx.titleFight) return null;
  const build = async () => {
    const all = await ctx.titleFight(e.league);
    let d = all?.find(x => x.g.rows.some(r => r.athlete));
    if (!d || pts(d.g.rows[0]) <= 0) return null;
    // A weekend of another season than the table's (next year's opener, the last one's champion
    // still on the table): no fight to show yet, the points start again (Jay 12-13).
    if (d.left?.season && weekendSeason(e) !== d.left.season) return null;
    let t = all.find(x => x !== d) || null;
    // A race or sprint on now: the fight as it stands (Jay 2026-11-03: "it
    // should reflect the live status"; Antonelli champion with laps to go,
    // Mercedes not yet): each table with what the cars would take if the
    // flag fell now, and the title worked out with that race run.
    const on = e.league === 'f1' ? (e.sessions || []).find(x => (x.abbr === 'Race' || x.abbr === 'SR') && sessionStatus(x).state === 'in') : null;
    const feed = on ? keptTiming(on.abbr, on.start) : null;
    const live = Boolean(feed && !feedOver(feed) && feed.cars?.length && d.left);
    // (The tables before this race: which places are still open.)
    const pre = d, preT = t;
    if (live) {
      const cars = feed.cars.filter(c => c.name);
      const gain = c => pointsFor(on.abbr, c.pos, c.retired || c.stopped);
      const carOf = r => cars.find(c => fold(c.name) === fold(r.en || r.name)) || cars.find(c => surname(c.name) === surname(r.en || r.name));
      const teamOf = name => f1Constructor(name).name;
      const tGain = new Map();
      for (const c of cars) tGain.set(teamOf(c.team), (tGain.get(teamOf(c.team)) || 0) + gain(c));
      // (This weekend's race, or its sprint, as run: the weekends left without it.)
      const [w0, ...rest] = d.left.list || [];
      const left = on.abbr === 'Race' ? { races: Math.max(0, d.left.races - 1), sprints: d.left.sprints, list: rest } : { races: d.left.races, sprints: Math.max(0, d.left.sprints - 1), list: w0 ? [{ ...w0, sprint: false }, ...rest] : [] };
      const stand = (x, keyOf, gains, team) => {
        const rows = asItStands(x.g.rows.map(r => ({ ...r, key: keyOf(r), pts: pts(r) })), gains).map(r => ({ ...r, stats: { ...r.stats, PTS: String(r.total) } }));
        const g = { ...x.g, rows };
        return { g, race: standingsRace(g, 'racing', { left, team }) };
      };
      d = stand(d, r => r.id, new Map(d.g.rows.map(r => [r.id, carOf(r) ? gain(carOf(r)) : 0])), false);
      if (t) t = stand(t, r => teamOf(r.en || r.name), tGain, true);
    }
    // The title won (Jay 2026-11-09: "If Kimi is champion, consider showing the runner-up or
    // constructors' championship battle"): the champion on top, then the fight for second, each
    // bar and gap against second place; the teams' line says theirs, and the fight under it.
    const won = Boolean(d.race?.title?.done);
    // (Second settled too: the first place still open, its holder and all who can catch them,
    // Jay 11-29 at the last race: "focus on the third place fight".)
    // (Live too, Jay 12-06: the champion known before the race, the card is about the place still
    // open, its rows as the race stands.)
    const left = pre.left;
    const fight = won ? openPlaceNow(pre.g.rows.map(pts), pre.g.rows.map(r => r.id), d.g.rows.map(r => r.id), left) : null;
    const preFight = fight && openPlace(pre.g.rows.map(pts), left);
    const top = fight && fight.place > 2 ? [d.g.rows[0], ...fight.rows.map(j => d.g.rows[j])] : d.g.rows.slice(0, won ? 4 : 3);
    const lead = pts(top[won ? 1 : 0]) || 1;
    // The last race decides it: what its holder needs.
    const last = fight && left?.races === 1 && !left.sprints;
    const sur = r => f1Sur({ name: r.en || r.name });
    const holder = preFight ? pre.g.rows[preFight.rows[0]] : null;
    // The title won, a place still open (Jay 11-30: "too much text and too ugly"): the champion
    // one slim row, the fight's rows under its own heading, one short line for how it's decided.
    const compact = Boolean(fight && fight.place > 2);
    const lf = last ? lastRaceFight(pre.g.rows.map(pts), preFight) : null;
    const keepText = (lead, chasers, level, name) =>
      level
        ? en ? `Level: whoever scores more in this race takes P${fight.place}` : `同分：這站拿分多的得第 ${fight.place} 名`
        : en ? `${name(lead)} keeps it by finishing ahead of ${chasers.length > 1 ? 'both' : name(chasers[0])}` : `${name(lead)} 只要排在${chasers.length > 2 ? '他們' : chasers.length > 1 ? '兩人' : ` ${name(chasers[0])} `}前面就保住`;
    const fightNote = compact
      ? el('p', { class: 'fight-note' }, [last && lf ? keepText(pre.g.rows[lf.lead], lf.chasers.map(j => pre.g.rows[j]), lf.level, sur) : en ? `${sur(holder)} leads` : `${sur(holder)} 領先`])
      : null;
    const teams = t?.g.rows;
    const tn = r => (en ? r.en || r.name : f1Constructor(r.en || r.name)?.zh || r.short || r.name);
    const tWon = Boolean(t?.race?.title?.done);
    const tKey = r => f1Constructor(r.en || r.name).name;
    const tDone = live && tWon;
    const teamText = () => {
      const gap = (a, b) => pts(teams[a]) - pts(teams[b]);
      if (tWon && !live) {
        // (The first teams' place still open, second's or further down: its holder's lead over the next.)
        const tf = openPlace(teams.map(pts), d.left, true);
        if (!tf || tf.rows.length < 2) return en ? `${tn(teams[0])} are teams' champions` : `車隊：${tn(teams[0])}已封王`;
        const [a, b] = tf.rows;
        const rest = tf.rows.slice(1).map(j => tn(teams[j]));
        const g = gap(a, b);
        if (!g) return en ? `${tn(teams[0])} are teams' champions; P${tf.place}: ${tn(teams[a])} and ${rest.join(', ')} level` : `車隊：${tn(teams[0])}已封王；第 ${tf.place} 名之爭，${tn(teams[a])}與${rest.join('、')}同分`;
        return en ? `${tn(teams[0])} are teams' champions; for P${tf.place}, ${tn(teams[a])} lead ${rest.join(', ')} (by ${g})` : `車隊：${tn(teams[0])}已封王；第 ${tf.place} 名之爭，${tn(teams[a])}領先${rest.join('、')} ${g} 分`;
      }
      if (tDone) return en ? `${tn(teams[0])} would be teams' champions` : `車隊：${tn(teams[0])}將封王`;
      return en ? `${tn(teams[0])} lead the teams by ${gap(0, 1)}${live ? ', not yet decided' : ''}` : `車隊：${tn(teams[0])}領先 ${gap(0, 1)} 分${live ? '，尚未確定' : ''}`;
    };
    // (Compact: the teams' open place as rows of its own, its champion in the heading.)
    const tf = compact && preT?.race?.title?.done && teams?.length > 2 ? openPlaceNow(preT.g.rows.map(pts), preT.g.rows.map(tKey), teams.map(tKey), left, true) : null;
    const tPre = tf && openPlace(preT.g.rows.map(pts), left, true);
    const teamFight = tf && tf.rows.length > 1
      ? [
          el('h4', { class: 'fight-sub', text: en ? `Teams' P${tf.place} · ${tn(teams[0])} champions` : `車隊第 ${tf.place} 名之爭・${tn(teams[0])}已封王` }),
          el('div', { class: 'fight-rows' }, tf.rows.map(j => {
            const r = teams[j];
            const gap = pts(teams[tf.rows[0]]) - pts(r);
            return el('div', { class: 'fight-row team' }, [el('span', { class: 'fight-pos num', text: String(j + 1) }), constructorBadge(r.en || r.name, 'xs'), el('span', { class: 'fight-name', text: tn(r) }), el('span', { class: 'fight-pts' }, [el('strong', { class: 'num', text: String(pts(r)) }), el('small', { class: 'num', text: gap > 0 ? `−${gap}` : en ? 'pts' : '分' })])]);
          })),
          last && tPre?.rows.length > 1 ? el('p', { class: 'fight-note' }, [(() => { const x = lastRaceFight(preT.g.rows.map(pts), tPre); return keepText(preT.g.rows[x.lead], x.chasers.map(j => preT.g.rows[j]), x.level, tn); })()]) : null
        ]
      : null;
    const teamLine = teamFight ? null : teams?.length > 1 && pts(teams[0]) > 0 ? el('p', { class: 'fight-teams' }, [constructorBadge(teams[0].en || teams[0].name, 'xs'), el('span', { text: teamText() })]) : null;
    // (As it stands: said on top, the points with this race's beside them.)
    const what = on?.abbr === 'SR' ? (en ? 'sprint' : '衝刺賽') : en ? 'race' : '正賽';
    const liveHead = live ? el('p', { class: 'fight-live' }, [el('span', { class: 'live-dot-text', text: en ? 'Live' : '即時' }), el('span', { text: en ? `If the ${what} ended now` : `假如${what}現在結束` })]) : null;
    const node = card(
      title,
      el('div', { class: 'stack tight' }, [
        liveHead,
        compact
          ? el('button', { class: 'fight-champ-row', type: 'button', onclick: () => d.g.rows[0].id && ctx.openPlayer(e.league, d.g.rows[0].id, d.g.rows[0]) }, [
              glyph('trophy', 'won'),
              el('span', { class: 'fight-name', text: d.g.rows[0].short || d.g.rows[0].name }),
              el('small', { text: en ? `Champion · ${pts(d.g.rows[0])} pts` : `年度冠軍・${pts(d.g.rows[0])} 分` })
            ])
          : raceBlock(d.race, d.g, e.league, false, live),
        compact ? el('h4', { class: 'fight-sub', text: en ? `The fight for P${fight.place}${last ? ' · decided here' : ''}` : `第 ${fight.place} 名之爭${last ? '・這站決定' : ''}` }) : null,
        el(
          'div',
          { class: 'fight-rows' },
          (compact ? top.slice(1) : top).map((r, i0) => {
            const i = compact ? i0 + 1 : i0;
            const champ = won && i === 0;
            // (The fight for second: the gaps from second place, the champion's bar left out.)
            const ahead = won ? i > 1 : i > 0;
            const place = d.g.rows.indexOf(r) + 1;
            return el('button', { class: `fight-row${champ ? ' champ' : ''}`, type: 'button', style: r.color ? `--c:${r.color}` : null, onclick: () => r.id && ctx.openPlayer(e.league, r.id, r) }, [
              el('span', { class: 'fight-pos num', text: String(place) }),
              personPic(r, e.league, 'sm round'),
              el('span', { class: 'fight-main' }, [el('span', { class: 'fight-name', text: r.short || r.name }), champ ? el('small', { class: 'fight-champ', text: en ? 'Champion' : '年度冠軍' }) : el('span', { class: 'fight-bar' }, [el('i', { style: `width:${Math.max(4, Math.min(100, Math.round((pts(r) / lead) * 100)))}%` })])]),
              el('span', { class: 'fight-pts' }, [el('strong', { class: 'num', text: String(pts(r)) }), el('small', { class: 'num', text: live && r.add ? `+${r.add}` : ahead ? `−${lead - pts(r)}` : en ? 'pts' : '分' })])
            ]);
          })
        ),
        fightNote,
        ...(teamFight || []),
        teamLine
      ])
    );
    // Live: again each half minute while it's on the page and the race runs.
    if (live) {
      const timer = setInterval(() => {
        if (!node.isConnected) return clearInterval(timer);
        if (document.visibilityState !== 'visible') return;
        build().then(next => {
          if (!node.isConnected) return;
          clearInterval(timer);
          if (next) node.replaceWith(next);
        }).catch(() => {});
      }, 30_000);
    }
    return node;
  };
  return lateCard(title, 168, build);
}
// A weather code (WMO's) as the kit's icon.
const skyIcon = code => (code >= 51 ? 'rain' : code >= 2 ? 'cloud' : 'sun');
// The circuit: its outline, figures (length, laps, distance, first race, the
// lap record and who holds it) and, while the weekend's to come or on, the
// weather there each of its days.
function circuitCard(e, sessions) {
  const en = L() === 'en';
  const title = en ? 'The circuit' : '賽道';
  const race = sessions.find(x => x.abbr === 'Race') || sessions.at(-1);
  const ahead = sessions.some(x => x.status.state !== 'post');
  return lateCard(title, 200, async () => {
    const [facts, c, wx] = await Promise.all([circuitFacts(race.start).catch(() => null), weekendCircuit(race.start).catch(() => null), ahead ? circuitWeather(race.start, sessions.map(x => x.start)).catch(() => []) : []]);
    if (!facts && !c && !wx.length) return null;
    const km = v => String(v || '').replace(/km$/, '');
    const big = facts
      ? [
          [en ? 'Lap' : '單圈', km(facts['Circuit Length']?.v), 'km'],
          [en ? 'Laps' : '圈數', facts['Number of Laps']?.v, ''],
          // (To a tenth: 305.354 km ran past its third of a phone.)
          [en ? 'Race' : '總距離', Number.isFinite(parseFloat(km(facts['Race Distance']?.v))) ? parseFloat(km(facts['Race Distance'].v)).toFixed(1) : km(facts['Race Distance']?.v), 'km']
        ].filter(([, v]) => v)
      : [];
    // The smaller figures, each a chip: the first race, the corners and a pit
    // stop's cost (MultiViewer's), the height above the sea (Open-Meteo's).
    const chips = [
      facts?.['First Grand Prix']?.v ? [en ? 'Since' : '首屆', facts['First Grand Prix'].v] : null,
      c?.corners?.length ? [en ? 'Corners' : '彎道', en ? String(c.corners.length) : `${c.corners.length} 個`] : null,
      c?.pitLoss?.normal ? [en ? 'Pit stop' : '進站損失', en ? `${c.pitLoss.normal.toFixed(1)} s` : `${c.pitLoss.normal.toFixed(1)} 秒`] : null,
      wx.elevation != null ? [en ? 'Altitude' : '海拔', `${wx.elevation.toLocaleString('en-US')} m`] : null
    ].filter(Boolean);
    const map = c ? circuitDrawing(c, title, en) : null;
    const rec = facts?.['Fastest lap time'];
    // (Each day named by its biggest session, not a weekday: the circuit's
    // Saturday night race is Sunday here, and the sessions above say so.)
    const day = w => {
      const at = sessions.filter(x => w.starts?.includes(x.start)).map(x => x.abbr);
      const top = ['Race', 'Qual', 'SR', 'SQ', 'SS'].find(a => at.includes(a));
      return top ? SESSION_NAMES[top].short[en ? 'en' : 'zh'] : at.length ? (en ? 'Practice' : '練習') : new Date(`${w.date}T12:00:00`).toLocaleDateString(en ? 'en-US' : 'zh-TW', { weekday: 'short' });
    };
    return card(
      title,
      el('div', { class: 'cc' }, [
        map,
        big.length ? el('div', { class: 'cc-big', style: `--n:${big.length}` }, big.map(([k, v, unit]) => el('span', {}, [el('small', { text: k }), el('strong', { class: 'num' }, [v, unit ? el('em', { text: ` ${unit}` }) : null])]))) : null,
        chips.length ? el('div', { class: 'cc-chips' }, chips.map(([k, v]) => el('span', { class: 'cc-chip' }, [el('small', { text: k }), el('strong', { class: 'num', text: v })]))) : null,
        // The lap record, who and when beside it.
        // (Who on the line, the year with the label: "Valtteri Bottas (2021)" ran past a 320 phone.)
        rec?.v
          ? (() => {
              const [, who = rec.sub || '', yr = ''] = /^(.*?)\s*\((\d{4})\)\s*$/.exec(rec.sub || '') || [];
              return el('div', { class: 'cc-record' }, [el('span', { class: 'cc-rec-k' }, [el('small', { text: [en ? 'Lap record' : '單圈紀錄', yr].filter(Boolean).join(' · ') }), who ? el('span', { text: who }) : null]), el('strong', { class: 'num', text: rec.v })]);
            })()
          : null,
        wx.length
          ? el('div', { class: 'cc-wx' }, wx.map(w => el('span', { class: 'cc-day' }, [el('small', { class: 'cc-day-k', text: day(w) }), el('span', { class: `cc-sky ${skyIcon(w.code)}`, html: kitUI.icons[skyIcon(w.code)] || '' }), el('span', { class: 'cc-t num' }, [el('strong', { text: `${w.hi}°` }), el('small', { text: ` ${w.lo}°` })]), w.rain != null ? el('small', { class: `cc-rain num${w.rain >= 40 ? ' wet' : ''}`, text: `${w.rain}%` }) : null])))
          : null
      ])
    );
  });
}
// The circuit drawn across the card on a panel of its own, turned a quarter
// where that draws it bigger (Mexico's long and thin): the track as a road,
// arrows painted on it the way the cars go, the start/finish line chequered
// with START by it, and each corner's number where MultiViewer puts it (the
// corner's point and the side its label goes), a number that would sit on
// another left out.
function circuitDrawing(c, title, en) {
  const W = 320, H = 196, pad = 26;
  const area = r => {
    const { fit } = trackFit({ ...c, rotation: r }, W, H, H, pad);
    const P = c.x.map((x, i) => fit(x, c.y[i]));
    const xs = P.map(p => p[0]), ys = P.map(p => p[1]);
    return { fit, P, size: (Math.max(...xs) - Math.min(...xs)) * (Math.max(...ys) - Math.min(...ys)) };
  };
  const a0 = area(c.rotation), a1 = area(c.rotation + 90);
  const { fit, P } = a1.size > a0.size * 1.25 ? a1 : a0;
  const f = n => n.toFixed(1);
  const d = P.map(p => `${f(p[0])},${f(p[1])}`).join(' ');
  // The way along the track at a point (a few points on, so one short step doesn't turn it).
  const along = i => {
    const p = P[i], q = P[Math.min(P.length - 1, i + 3)];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    return [(q[0] - p[0]) / l, (q[1] - p[1]) / l];
  };
  const [s0, s1] = P[0];
  const [tx, ty] = along(0);
  const [nx, ny] = [-ty, tx];
  const bar = 7;
  const line = `<line class="cc-sf" x1="${f(s0 - nx * bar)}" y1="${f(s1 - ny * bar)}" x2="${f(s0 + nx * bar)}" y2="${f(s1 + ny * bar)}"/><line class="cc-sf-c" x1="${f(s0 - nx * bar)}" y1="${f(s1 - ny * bar)}" x2="${f(s0 + nx * bar)}" y2="${f(s1 + ny * bar)}"/>`;
  // START by the line, on the side away from the track's middle.
  const mx = P.reduce((t, p) => t + p[0], 0) / P.length, my = P.reduce((t, p) => t + p[1], 0) / P.length;
  const side = (s0 - mx) * nx + (s1 - my) * ny >= 0 ? 1 : -1;
  const [lx, ly] = [s0 + nx * side * 17, s1 + ny * side * 17];
  const startTag = `<g class="cc-start-tag"><rect x="${f(lx - 17)}" y="${f(ly - 7)}" width="34" height="14" rx="7"/><text x="${f(lx)}" y="${f(ly)}">${en ? 'START' : '起點'}</text></g>`;
  // Arrows on the road, a few along the lap.
  const arrows = [0.07, 0.38, 0.69]
    .map(k => {
      const i = Math.round(P.length * k);
      const [ax, ay] = P[i];
      const [ux, uy] = along(i);
      const [vx, vy] = [-uy, ux];
      return `<path class="cc-dir" d="M${f(ax - ux * 3 - vx * 3)},${f(ay - uy * 3 - vy * 3)} L${f(ax + ux * 2)},${f(ay + uy * 2)} L${f(ax - ux * 3 + vx * 3)},${f(ay - uy * 3 + vy * 3)}"/>`;
    })
    .join('');
  // Each corner's number, set off the track the way MultiViewer says; one that would sit on another (or on START) left out.
  const R = Math.hypot(Math.max(...c.x) - Math.min(...c.x), Math.max(...c.y) - Math.min(...c.y)) * 0.055;
  // (Every few points of the track: a number too near it would sit on the road.)
  const road = P.filter((_, i) => i % 2 === 0);
  const onRoad = (x, y) => road.some(p => Math.hypot(p[0] - x, p[1] - y) < 6.5);
  const kept = [[lx, ly, 20]];
  const labels = (c.corners || [])
    .map(t => {
      const ang = (Number(t.angle) || 0) * (Math.PI / 180);
      const [x, y] = fit(t.x + Math.cos(ang) * R, t.y + Math.sin(ang) * R);
      if (x < 6 || x > W - 6 || y < 6 || y > H - 6 || onRoad(x, y) || kept.some(([kx, ky, r]) => Math.hypot(kx - x, ky - y) < (r || 12))) return '';
      kept.push([x, y]);
      return `<text class="cc-turn" x="${f(x)}" y="${f(y)}">${Number(t.n)}</text>`;
    })
    .join('');
  return el('div', {
    class: 'cc-map',
    html: `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(c.name || title)}"><polyline class="cc-edge" points="${d}"/><polyline class="cc-line" points="${d}"/>${arrows}${line}${labels}${startTag}</svg>`
  });
}
// Last year's podium here: second, first and third side by side, the winner raised.
function podiumCard(e, sessions) {
  const en = L() === 'en';
  const race = sessions.find(x => x.abbr === 'Race') || sessions.at(-1);
  if (race.status.state === 'post') return null;
  return lateCard(en ? 'Last year here' : '去年這一站', 150, async () => {
    const [{ year, rows }, grid] = await Promise.all([lastPodium(race.start), seasonDrivers().catch(() => [])]);
    if (rows.length < 3) return null;
    // Each one as this season's standings know him (ESPN's name, id and
    // headshot): Jolpica's "Andrea Kimi Antonelli" isn't ESPN's "Kimi
    // Antonelli", so his search found only TheSportsDB's zoomed-out cutout.
    // A driver in the standings opens; one gone from F1 doesn't.
    const step = r => {
      const full = `${r.driver.givenName} ${r.driver.familyName}`;
      const found = fieldDriver(grid, full, r.driver.familyName);
      // (The standings' picture is a driver's flag: his face comes by his id.)
      const who = found && { id: found.id, name: found.name, headshot: isFlag(found.headshot) ? null : found.headshot };
      const body = [
        personPic(who || { name: full, en: full }, 'f1', 'round pd-pic'),
        el('strong', { class: 'pd-name', text: r.driver.familyName || '' }),
        el('span', { class: 'pd-team' }, [constructorBadge(r.team, 'xxs'), el('small', { text: en ? r.team : f1Constructor(r.team)?.zh || r.team })]),
        el('span', { class: 'pd-block num', text: String(r.pos) })
      ];
      return who?.id
        ? el('button', { class: `pd-step p${r.pos}`, type: 'button', 'aria-label': `${r.pos}. ${who.name}`, onclick: () => ctx.openPlayer('f1', who.id, who) }, body)
        : el('span', { class: `pd-step p${r.pos}` }, body);
    };
    return card(en ? `Here in ${year}` : `${year} 年這一站`, el('div', { class: 'pd' }, [2, 1, 3].map(p => step(rows.find(r => r.pos === p))).filter(Boolean)));
  });
}

export function openFieldEvent(e) {
  const s = sheet(leagueName(e.league, L()), { league: e.league });
  fillField(s, e);
  // A session on, or due to start (open before it, the sheet turns live
  // the moment it does): read again every 15 seconds. F1's own feed is asked
  // too, which says a session has started minutes before ESPN does.
  const states = x => [x.status.state, ...(x.sessions || []).map(y => feedStatus(y.abbr, y.start, y.status).state)].join();
  let busy = false;
  const timer = everyDev('sportsGame', async () => {
    if (!s.dialog.isConnected) return timer();
    const now = Date.now();
    const due = [e, ...(e.sessions || [])].filter(x => dueToStart(x, now));
    if (busy || document.visibilityState !== 'visible' || (e.status.state !== 'in' && !due.length && !(e.sessions || []).some(x => x.status.state === 'in'))) return;
    busy = true;
    try {
      const before = states(e);
      if (e.league === 'f1') await Promise.all(due.filter(x => x.abbr || x.sessionKey).map(x => liveTiming(x.abbr || x.sessionKey, x.official || x.start).catch(() => null)));
      const fresh = (await scoreboard(e.league).catch(() => [])).find(x => x.id === (e.weekend || e.id));
      const again = !fresh ? null : e.sessionKey ? splitWeekend(fresh, Date.now(), L()).find(x => x.sessionKey === e.sessionKey) : fresh.sessions ? settleField(fresh, Date.now()) : fresh;
      // Drawn again only when a session starts or ends: the live board keeps itself current.
      if (again ? states(again) === before : states(e) === before) return;
      if (again) e = again;
    } finally {
      busy = false;
    }
    // (While the page is still: ui.js stillThen; Jay 12-03, F1's moved under the finger.)
    stillThen(() => {
      const top = s.dialog.scrollTop;
      s.body.replaceChildren();
      fillField(s, e);
      s.dialog.scrollTop = top;
    });
  });
  s.dialog.addEventListener('close', () => timer());
}
// An F1 result, row by row: the place (or the retirement), the driver (to
// their page) and team (to its page), the time or gap, the places gained and
// the points.
// One car in an F1 list, the same in a result and live: the place, the
// driver's picture and name (to their page), the team's badge and name (to
// its page), then the number that matters (a time, a gap) over its tags.
// `field`: the session's cars from ESPN (their ids, so the pictures match
// the rest of the app's).
// A driver of the session's cars by their name (full, else the family name).
// A season's numbers' title in Chinese, a league ESPN names in English too ("2025-26 Cypriot First Division 數據").
const seasonTitle = title => {
  const t = statsTitle(title, L()) || T('season');
  return L() !== 'en' && /[A-Za-z]{3}/.test(t) ? zhLater(t, 'en') : t;
};
// The season's drivers (the standings' rows: id, name), once a session: a driver not in a weekend's field yet.
let seasonDriverList = null;
const seasonDrivers = () =>
  (seasonDriverList ||= standings('f1')
    .then(groups => (groups || []).flatMap(g => g.rows || []).filter(r => r.athlete && r.id).map(r => ({ id: r.id, name: r.en || r.name, headshot: r.logo || null })))
    .catch(() => ((seasonDriverList = null), [])));
const fieldDriver = (field = [], full, family = String(full || '').split(' ').slice(1).join(' ') || full) => field.find(x => fold(x.name) === fold(full)) || field.find(x => fold(x.name).endsWith(fold(family))) || null;
// A driver's name whole where it fits, the surname where it doesn't (the
// owner, 2026-10-11): each name drawn whole, measured once laid out (a
// ResizeObserver: before the screen is painted, so it never flickers), and
// the surname put in if the whole one runs past its box; again whenever
// the box changes size (a turned phone).
// Every name in one go: all written, then all measured, then the long ones
// written short and measured again (three layouts in all). One name at a
// time, written then measured, laid the whole sheet out again for each: an
// F1 session's order and 數據 hold a few hundred names, and a tap on 一練 /
// 二練 froze the sheet for a second on an iPad (Jay 2026-11-06: "laggy";
// tests/sheet-speed.test.mjs).
function fitNameList(names) {
  const set = (n, text) => n.textContent !== text && (n.textContent = text);
  for (const n of names) set(n, n.dataset.full);
  const long = names.filter(overflows);
  for (const n of long) set(n, n.dataset.short);
  // (Even short, too long for a 320 phone's column, "S. Gilgeous-Alexander": the surname.)
  const still = long.filter(overflows);
  for (const n of still) set(n, n.dataset.short.split(' ').at(-1));
}
const fitWatch = typeof ResizeObserver === 'function'
  ? new ResizeObserver(list => {
      const names = [];
      for (const { target: n } of list) {
        // (A name built off the page, 數據 behind 成績, is fitted once it's on it: it was let go, and cut.)
        if (!n.isConnected) {
          if (n.dataset.fitted) fitWatch.unobserve(n);
          continue;
        }
        n.dataset.fitted = '1';
        names.push(n);
      }
      fitNameList(names);
    })
  : null;
// The leaders' columns (數據領先): every name whole on one line. Where even a
// surname won't fit beside the faces (a 320 phone's two columns), the card
// drops its faces, all of them; where even that won't do, one column.
const fitOne = n => {
  n.textContent = n.dataset.full;
  if (overflows(n)) n.textContent = n.dataset.short;
  if (overflows(n)) n.textContent = n.dataset.short.split(' ').at(-1);
  return !overflows(n);
};
const leadWatch = typeof ResizeObserver === 'function'
  ? new ResizeObserver(list => {
      for (const { target: cols } of list) {
        if (!cols.isConnected) continue;
        const names = [...cols.querySelectorAll('.leader-text strong.fit-name')];
        if (!names.length) continue;
        cols.classList.remove('no-face', 'one-col');
        if (names.map(fitOne).every(Boolean)) continue;
        cols.classList.add('no-face');
        if (names.map(fitOne).every(Boolean)) continue;
        // (Not even then, "Gilgeous-Alexander" on a 320 phone: one column, faces back.)
        cols.classList.replace('no-face', 'one-col');
        names.forEach(fitOne);
      }
    })
  : null;
const leaderCols = kids => {
  const cols = el('div', { class: 'leader-cols' }, kids);
  leadWatch?.observe(cols);
  return cols;
};
// A name wider than its place among the five (a narrow phone): that name a
// half point smaller at a time, down to 7.5px.
const fiveWatch = typeof ResizeObserver === 'function'
  ? new ResizeObserver(list => {
      for (const { target: row } of list) {
        if (!row.isConnected) {
          fiveWatch.unobserve(row);
          continue;
        }
        const names = [...row.querySelectorAll('.pm-name')];
        for (const n of names) n.style.fontSize = '';
        const over = n => n.scrollWidth > n.parentElement.clientWidth + 0.5;
        for (let i = 0; i < 40 && names.some(over); i++) {
          const n = names.find(over);
          const size = parseFloat(getComputedStyle(n).fontSize) - 0.5;
          if (size < 7.5) break;
          n.style.fontSize = `${size}px`;
        }
      }
    })
  : null;
// A line of words that mustn't wrap: a half point smaller at a time until it
// fits its box, down to 10px (fitted again when the box changes size).
const lineWatch = typeof ResizeObserver === 'function'
  ? new ResizeObserver(list => {
      for (const { target: n } of list) {
        if (!n.isConnected) {
          lineWatch.unobserve(n);
          continue;
        }
        n.style.fontSize = '';
        for (let i = 0; i < 30 && overflows(n); i++) {
          const size = parseFloat(getComputedStyle(n).fontSize) - 0.5;
          if (size < 10) break;
          n.style.fontSize = `${size}px`;
        }
      }
    })
  : null;
function fitLine(n) {
  if (!n) return n;
  n.classList.add('one-line');
  lineWatch?.observe(n);
  return n;
}
function fitFive(row) {
  fiveWatch?.observe(row);
  return row;
}
function fitName(node, full, short) {
  node.dataset.full = full;
  node.dataset.short = short || full;
  node.textContent = full;
  node.classList.add('fit-name');
  fitWatch?.observe(node);
  return node;
}
const f1Whole = name => f1Shown(name);
// A team's name short ("Racing Bulls" → "RB"; one word, or Chinese, as it is).
const teamShort = name => (/^[A-Za-z]+( [A-Za-z]+)+$/.test(name) ? name.split(' ').map(w => w[0]).join('').toUpperCase() : name);
// One row for every F1 list (results, qualifying, practice, live), the
// same in each and as 數據's tables read: the team's colour down its edge,
// the place, the face; the surname, and under it the team with what else
// counts (the tyre, places gained, the fastest lap, in the pits); on the
// right the time or gap, and under it one more number (the points, the car
// ahead). Nothing is ever cut: the full name, cut to "Lewis Ha…" beside the
// tags, is the driver's page.
// A car's word from the stewards by its name: each penalty still to serve
// (+5 秒, 穿越罰, 停站罰), and 調查中 while an incident of its is looked at.
function stewardPills(x) {
  if (!x) return [];
  const en = L() === 'en';
  // (Said as what it is, Jay 12-06: 「+5 秒」 beside 「調查中」 read as one thing or two? A penalty
  // given, and, with one, a second incident still looked at.)
  const pen = k => (/^\d+s$/.test(k) ? (en ? `${parseInt(k)}s penalty` : `罰 ${parseInt(k)} 秒`) : k === 'DT' ? (en ? 'Drive-through' : '穿越罰') : en ? `Stop-go${k.slice(2) ? ` ${k.slice(2)}s` : ''}` : `停站罰${k.slice(2) ? ` ${k.slice(2)} 秒` : ''}`);
  return [...x.pen.map(k => el('small', { class: 'f1-pill bad num', text: pen(k) })), x.probe ? el('small', { class: 'f1-pill warn', text: x.pen.length ? (en ? 'Another under review' : '另案調查中') : en ? 'Under investigation' : '調查中' }) : null];
}
// Each car's team as any session has named it (a stand-in the season's list doesn't know:
// Rafael Câmara in Haas's car, Jay 2026-11-09, read a grey dot and no team under ESPN's list).
const carTeams = new Map();
// Race control's message by its kind, for its icon and colour.
const RC_ICON = {
  flag: '<path d="M5 21V4"/><path d="M5 4h11l-2.2 3.5L16 11H5" fill="currentColor"/>',
  limits: '<circle cx="12" cy="13" r="7.5"/><path d="M12 5.5V3M10 3h4M9.5 10.5l5 5M14.5 10.5l-5 5"/>',
  stewards: '<path d="M12 3v18M5 7h14"/><path d="M5 7l-3 6a3 3 0 0 0 6 0zM19 7l-3 6a3 3 0 0 0 6 0z"/>',
  sc: '<rect x="3" y="7" width="18" height="10" rx="3"/><path d="M8 12h8"/>',
  pit: '<rect x="8" y="3" width="8" height="18" rx="2.5"/><circle cx="12" cy="8" r="1.6" fill="currentColor"/><circle cx="12" cy="13" r="1.6"/>',
  info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 8h.01"/>'
};
export function rcKind(m) {
  const t = String(m?.text || '').toUpperCase();
  const flag = String(m?.flag || '').toUpperCase();
  if (/SAFETY CAR|\bVSC\b/.test(t) || m?.category === 'SafetyCar') return { k: 'sc', tone: '#f59e0b' };
  if (/TRACK LIMITS|DELETED|REINSTATED/.test(t)) return { k: 'limits', tone: '#f87171' };
  if (/STEWARDS|INVESTIGAT|PENALTY|NOTED|REPRIMAND|NO FURTHER/.test(t)) return { k: 'stewards', tone: '#a78bfa' };
  if (/PIT EXIT|PIT ENTRY/.test(t)) return { k: 'pit', tone: /CLOSED/.test(t) ? '#f87171' : '#4ade80' };
  // (Chequered first: "CHEQUERED" has "RED" in it, and was a red flag.)
  const tone = /CHEQUERED/.test(flag) ? 'var(--q-text)' : /\bRED\b/.test(flag) ? '#ef4444' : /YELLOW/.test(flag) ? '#facc15' : /GREEN|CLEAR/.test(flag) ? '#4ade80' : /BLUE/.test(flag) ? '#60a5fa' : '';
  if (tone || flag) return { k: 'flag', tone: tone || 'var(--q-muted)' };
  return { k: 'info', tone: 'var(--q-muted)' };
}
// "2026-11-21T04:12:30" (race control's UTC, no zone) → 12:12, here.
const hhmm = utc => {
  const ms = Date.parse(/Z|[+-]\d\d:?\d\d$/.test(utc) ? utc : `${utc}Z`);
  return Number.isFinite(ms) ? new Date(ms).toLocaleTimeString(L() === 'en' ? 'en-GB' : 'zh-TW', { hour: '2-digit', minute: '2-digit', hour12: false }) : '';
};
function f1Row({ pos, posText = '', posOut = false, full, team, field, main = '', aside = null, notes = [], cls = '', colour = '', tower = null }) {
  const en = L() === 'en';
  const c = fieldDriver(field, full) || { name: full };
  const who = { ...c, name: f1Whole(full) };
  if (team) carTeams.set(fold(full), team);
  const teamName = team || f1Driver(full).team || carTeams.get(fold(full)) || '';
  const car = f1Constructor(teamName);
  // A live session's timing tower: one line a car (its team the colour bar),
  // the tyre in a column of its own, the gap at the right; a tag under the
  // name only when there's one (in the pits, a penalty, an investigation).
  if (tower) {
    const pills = (tower.pills || []).filter(Boolean);
    const stewards = (tower.stewards || []).filter(Boolean);
    const row = el('li', { class: `tower${ctx.isFollowed('f1', c.id) ? ' mine' : ''}${cls ? ` ${cls}` : ''}` }, [
      el('span', { class: `pos num${posOut ? ' out' : ''}`, text: posText || String(pos) }),
      c.id ? el('button', { class: 'face-btn', type: 'button', 'aria-label': f1Shown(full), onclick: () => ctx.openPlayer('f1', c.id, c) }, [personPic(c, 'f1', 'xs round')]) : personPic(c, 'f1', 'xs round'),
      // (The stewards' tags on a line under the name, never beside it: Jay 12-06, 「+5 秒」 and
      // 「調查中」 covered the name. Rare, so the odd row taller; 進站 stays beside it.)
      el('span', { class: 'f1-who' }, [
        el('span', { class: 'tw-name' }, [fitName(personName('f1', who), who.name, f1Sur({ name: full })), pills.length ? el('span', { class: 'f1-sub' }, pills) : null]),
        stewards.length ? el('span', { class: 'f1-sub tw-stewards' }, stewards) : null
      ]),
      el('span', { class: 'tw-tyre' }, (tower.tyre || []).filter(Boolean)),
      el('span', { class: 'f1-res' }, [el('span', { class: 'num f1-main tw-a', text: main }), el('span', { class: 'num f1-main tw-b', text: tower.alt ?? main })])
    ]);
    row.style.setProperty('--team', colour || car.color);
    return row;
  }
  const row = el('li', { class: `${ctx.isFollowed('f1', c.id) ? 'mine' : ''}${cls ? ` ${cls}` : ''}`.trim() }, [
    el('span', { class: `pos num${posOut ? ' out' : ''}`, text: posText || String(pos) }),
    // (The face opens the driver too.)
    c.id ? el('button', { class: 'face-btn', type: 'button', 'aria-label': f1Shown(full), onclick: () => ctx.openPlayer('f1', c.id, c) }, [personPic(c, 'f1', 'sm round')]) : personPic(c, 'f1', 'sm round'),
    el('span', { class: 'f1-who' }, [
      fitName(personName('f1', who), who.name, f1Sur({ name: full })),
      // (No team known: no team link, never a grey dot that opens an empty team page.)
      el('span', { class: 'f1-sub' }, [teamName ? el('button', { class: 'link f1-team', type: 'button', onclick: () => openConstructor({ id: '', name: car.name, en: car.name }) }, [constructorBadge(car.name, 'xxs'), fitName(el('span'), en ? car.name : car.zh, teamShort(en ? car.name : car.zh))]) : null, ...notes.filter(Boolean)])
    ]),
    el('span', { class: 'f1-res' }, [el('span', { class: 'num f1-main', text: main }), aside ? el('small', { class: 'num f1-aside' }, [aside]) : null])
  ]);
  row.style.setProperty('--team', colour || car.color);
  return row;
}
function f1Field(rows, field) {
  const en = L() === 'en';
  return el(
    'ol',
    { class: 'field f1-field' },
    rows.map(r => {
      const gained = r.grid && !r.out ? r.grid - r.pos : 0;
      // A car out as the live board has it: its place, 退賽 by the name, the laps it ran (a race's; a qualifying's out has none: 退賽 in its place).
      const placed = r.out && r.place;
      return f1Row({
        pos: placed ? r.place : r.pos,
        posText: r.out && !placed ? r.text : '',
        posOut: r.out && !placed,
        full: `${r.driver.givenName} ${r.driver.familyName}`,
        team: r.team,
        field,
        cls: r.out ? 'gone' : '',
        main: r.out ? (placed ? (en ? `${r.laps} laps` : `${r.laps} 圈`) : r.why) : r.time || (r.status === 'Lapped' ? (en ? 'Lapped' : '被套圈') : ''),
        // Under the name: places from the grid, out in which part, the fastest lap; on the right under the time: the points (or the gap).
        notes: [
          gained ? el('small', { class: `num gain ${gained > 0 ? 'up' : 'down'}`, title: en ? `From P${r.grid}` : `起跑第 ${r.grid}`, text: `${gained > 0 ? '▲' : '▼'}${Math.abs(gained)}` }) : null,
          placed ? el('small', { class: 'f1-pill bad', text: r.text }) : null,
          r.outIn ? el('small', { class: 'f1-pill', text: en ? `Out ${r.outIn}` : `${r.outIn} 淘汰` }) : null,
          r.fastest ? el('small', { class: 'f1-pill fl', text: en ? 'Fastest' : '最快圈' }) : null
        ],
        aside: r.points ? (en ? `${r.points} pts` : `${r.points} 分`) : r.gap || null
      });
    })
  );
}
// A session on now, as F1's own timing screen reads: the part (or the lap)
// with the time left and the flag on top, race control's latest, then each
// car: place, team colour, name, tyre, best lap (qualifying) or gap and
// interval (race), and in the pits or out. In qualifying a line where the
// part cuts, the cars under it shaded; the ones already out greyed.
// The flag by flagNow's kind: its name, and its colour.
const FLAG = { green: ['綠旗', 'Green', 'green'], yellow: ['黃旗', 'Yellow', 'yellow'], sc: ['安全車', 'Safety car', 'yellow'], 'sc-in': ['安全車', 'Safety car', 'yellow'], red: ['紅旗', 'Red flag', 'red'], vsc: ['虛擬安全車', 'VSC', 'yellow'], 'vsc-end': ['虛擬安全車結束', 'VSC ending', 'yellow'] };
// Anything but green, a band across the head (Jay 2026-11-03: a red flag
// with no reason, the drivers by number, and "yellow" through all of it):
// what it is, since when or the restart counted down, and why it came out
// (who, where, the medical car), from flagNow.
function flagBanner(f, b, race, en) {
  if (!f || f.kind === 'green') return null;
  const name = n => driverShort(n);
  const dbl = f.sectors.some(x => x.double);
  const title =
    f.kind === 'red' ? (en ? (race ? 'Red flag · Race suspended' : 'Red flag · Stopped') : race ? '紅旗 · 比賽暫停' : '紅旗 · 暫停')
    : f.kind === 'sc' ? (en ? 'Safety car' : '安全車出動')
    : f.kind === 'sc-in' ? (en ? 'Safety car in this lap' : '安全車本圈回維修區')
    : f.kind === 'vsc' ? (en ? 'Virtual safety car' : '虛擬安全車')
    : f.kind === 'vsc-end' ? (en ? 'VSC ending' : '虛擬安全車即將結束')
    : dbl ? (en ? 'Double yellow' : '雙黃旗') : en ? 'Yellow flag' : '黃旗';
  const w = f.why;
  const who = w?.who?.length ? w.who.map(name).join(en ? ', ' : '、') : '';
  const why = [
    who ? (en ? `${who} ${w.kind === 'crash' ? 'collided' : w.kind === 'stopped' ? 'stopped' : 'out'}` : `${who} ${w.kind === 'crash' ? '碰撞' : w.kind === 'stopped' ? '停車' : '退賽'}`) : '',
    w?.turn === 'pit' ? (en ? 'Pit entry' : '維修區入口') : w?.turn ? (en ? `Turn ${w.turn}` : `第 ${w.turn} 彎`) : '',
    w?.medical ? (en ? 'Medical car' : '醫療車出動') : '',
    w?.recovery && !w?.medical ? (en ? 'Recovery vehicle' : '拖吊車出動') : '',
    w?.debris ? (en ? 'Debris' : '賽道碎片') : '',
    f.kind === 'yellow' && f.sectors.length ? (en ? `Sector ${f.sectors.map(x => x.s).join(', ')}` : `第 ${f.sectors.map(x => x.s).join('、')} 區段`) : ''
  ].filter(Boolean);
  // On the right: the restart counted down (a red flag, once its time is
  // said), how long it's been out (before that), or the lap it came out on.
  const clockEl = el('span', { class: 'num lb-alert-clock' });
  const tick = () => {
    const t = Date.now();
    if (f.kind === 'red' && f.resume) {
      const n = Math.round((f.resume - t) / 1000);
      clockEl.textContent = n > 0 ? (en ? `Resumes in ${mmss(n)}` : `${mmss(n)} 後恢復`) : en ? 'Resuming' : '即將恢復';
    } else if (f.kind === 'red' && f.at) {
      const m = Math.max(0, Math.floor((t - f.at) / 60_000));
      clockEl.textContent = en ? `${m} min` : `已暫停 ${m} 分`;
    } else clockEl.textContent = race && f.lap && f.kind !== 'yellow' ? (en ? `Since lap ${f.lap}` : `第 ${f.lap} 圈起`) : '';
  };
  tick();
  if (f.kind === 'red' && (f.resume || f.at)) {
    const timer = setInterval(() => (clockEl.isConnected ? tick() : clearInterval(timer)), 1000);
  }
  return el('div', { class: `lb-alert ${FLAG[f.kind][2]}`, role: 'status' }, [
    el('div', { class: 'lb-alert-top' }, [el('strong', {}, [el('i'), el('span', { text: title })]), clockEl]),
    why.length ? el('p', { class: 'lb-alert-why', text: why.join(' · ') }) : null
  ]);
}
const TYRE = { SOFT: ['S', '#e10600'], MEDIUM: ['M', '#ffd12e'], HARD: ['H', '#f2f2f2'], INTERMEDIATE: ['I', '#43b02a'], WET: ['W', '#0067ad'] };
const TYRE_NAME = { SOFT: ['軟胎', 'Soft'], MEDIUM: ['中性胎', 'Medium'], HARD: ['硬胎', 'Hard'], INTERMEDIATE: ['半雨胎', 'Inter'], WET: ['全雨胎', 'Wet'] };
// A tyre as Pirelli draws it: the black tyre, its compound's coloured band
// and letter, the letter centred by the drawing itself (not a font's box).
function tyreIcon(compound) {
  const t = TYRE[compound];
  if (!t) return null;
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('class', 'tyre');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', compound);
  const add = (tag, attrs) => {
    const n = document.createElementNS(ns, tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    svg.append(n);
    return n;
  };
  add('circle', { cx: 12, cy: 12, r: 11.5, fill: '#16171b' });
  add('circle', { cx: 12, cy: 12, r: 8.4, fill: 'none', stroke: t[1], 'stroke-width': 2.4 });
  const letter = add('text', { x: 12, y: 12, fill: t[1], 'text-anchor': 'middle', 'dominant-baseline': 'central', 'font-size': 9.5, 'font-weight': 900, 'font-family': 'system-ui, -apple-system, Helvetica, Arial, sans-serif' });
  letter.textContent = t[0];
  return svg;
}
// How long each part of a session runs (seconds), for the time bar: a practice, qualifying's three parts, the sprint's.
const f1AllMsgs = new Set();
const PART_S = { FP1: [3600], FP2: [3600], FP3: [3600], Qual: [1080, 900, 720], SS: [720, 600, 480], SQ: [720, 600, 480] };
function f1LiveBoard(b, ss, { order: orderOnly = false } = {}) {
  const en = L() === 'en';
  const quali = /^(Qual|SS|SQ)$/.test(ss.abbr);
  const race = ss.abbr === 'Race' || ss.abbr === 'SR';
  // A practice: each car by its best lap, like a qualifying (it showed 領先 and no times at all).
  const timed = !race;
  const prefix = ss.abbr === 'Qual' ? 'Q' : 'SQ';
  // Over (F1's archive, or its feed's last word): the final order, no clock or flag.
  const over = feedOver(b);
  // Between parts: the one just run is over; a part not begun has no cut line yet (Q2's showed before Q2 began).
  const pause = quali && !over && feedBreak(b);
  const begun = !pause || (b.clock.left < ([0, 1080, 900, 720][b.part] || 0) - 2);
  const cut = quali && begun ? qualiCut(b.part, b.entries) : 0;
  // The flag as the race is run (a red flag the session's word, not the track's: flagNow).
  const flagged = over ? null : flagNow(b);
  const flag = flagged ? FLAG[flagged.kind] : null;
  const red = flagged?.kind === 'red';
  // The time left as F1's feed last said it (never counted on between reads: it stood still on screen when the feed did), and the bar under the head.
  const left = el('span', { class: 'num lb-clock' });
  const fill = el('i');
  const total = (PART_S[ss.abbr] || [])[Math.max(0, (b.part || 1) - 1)] || 0;
  // A break with the next part's start announced: counted down to it, each
  // second (the next part named: Q3 開始 4:32).
  const resume = !over && pause ? nextStartAt(b) : 0;
  const nextPart = begun ? `${prefix}${Math.min(3, (b.part || 0) + 1)}` : `${prefix}${b.part || 1}`;
  const tickClock = () => {
    const n = Math.max(0, b.clock.left);
    const wait = resume ? Math.max(0, Math.round((resume - Date.now()) / 1000)) : 0;
    left.textContent = over ? (en ? 'Final' : '最終成績') : pause ? (wait ? (en ? `${nextPart} in ${mmss(wait)}` : `${nextPart} ${mmss(wait)} 後開始`) : begun ? (en ? 'Over · break' : '結束 · 休息中') : en ? 'Starting soon' : '即將開始') : race && b.lap ? '' : `${en ? '' : '剩 '}${mmss(n)}${en ? ' left' : ''}`;
    const done = over ? 1 : race && b.lap?.of ? b.lap.now / b.lap.of : total ? 1 - n / total : 0;
    fill.style.width = `${Math.round(Math.min(1, Math.max(0, done)) * 100)}%`;
  };
  tickClock();
  // (Counted down each second while it's on the page.)
  // (Stopped once this head is off the page: the next read draws its own.)
  if (resume) {
    const timer = setInterval(() => (left.isConnected ? tickClock() : clearInterval(timer)), 1000);
  }
  // The head, one card: on top the session with a live dot and the flag;
  // under it the lap (or the part) large, its total beside it, and what's
  // left on the right (laps, or the clock); the bar with the safety car's
  // laps marked on it; race control's last words under a hairline.
  const lapNow = race && b.lap?.now && !over;
  const lapsLeft = lapNow ? Math.max(0, b.lap.of - b.lap.now) : 0;
  const leftText = lapNow ? (lapsLeft ? (en ? `${lapsLeft} to go` : `剩 ${lapsLeft} 圈`) : en ? 'Last lap' : '最後一圈') : null;
  if (leftText) left.textContent = leftText;
  const marks = lapNow && b.lap.of ? neutralLaps(b.control || [], b.lap.now).map(p => el('b', { class: `lb-sc ${p.kind}`, style: `left:${((p.from - 1) / b.lap.of) * 100}%;width:${Math.max(0.8, ((p.to - p.from + 1) / b.lap.of) * 100)}%` })) : [];
  const head = el('div', { class: 'lb-top' }, [
    el('div', { class: 'lb-state' }, [
      el('span', { class: 'lb-live' }, [el('i'), el('span', { text: sessionName(ss, L()) })]),
      // (Green a chip; anything else the band under the lap, the chip left out.)
      flagged?.kind === 'green' ? el('span', { class: `lb-flag ${flag[2]}` }, [el('i'), el('span', { text: en ? flag[1] : flag[0] })]) : null
    ]),
    el('div', { class: 'lb-head' }, [
      lapNow
        ? el('span', { class: 'lb-lap' }, [el('small', { text: en ? 'Lap' : '第' }), el('strong', { class: 'num', text: String(b.lap.now) }), el('small', { class: 'num', text: en ? `/ ${b.lap.of}` : `/ ${b.lap.of} 圈` })])
        : el('strong', { class: 'lb-part', text: quali && b.part && !over ? `${prefix}${b.part}` : sessionName(ss, L(), true) }),
      left
    ]),
    !over && (total || (race && b.lap?.of)) ? el('div', { class: 'lb-bar', 'aria-hidden': 'true' }, [fill, ...marks]) : null,
    flagBanner(flagged, b, race, en)
  ]);
  const fastestNo = race ? [...b.cars].filter(c => lapMs(c.best)).sort((x, y) => lapMs(x.best) - lapMs(y.best))[0]?.no : null;
  const gainOf = c => {
    const n = race && c.grid && !c.retired && !c.stopped ? c.grid - c.pos : 0;
    return n ? el('small', { class: `num gain ${n > 0 ? 'up' : 'down'}`, title: en ? `From P${c.grid}` : `起跑第 ${c.grid}`, text: `${n > 0 ? '▲' : '▼'}${Math.abs(n)}` }) : null;
  };
  // The weekend's grid drops (those said before this session, `ss.drops`,
  // and in it): a car with one says so on its row; a qualifying's order
  // also as the grid it makes (Jay 2026-11-21).
  const drops = [...(ss.drops || []), ...(b.drops || [])].filter((d, i, all) => all.findIndex(x => x.no === d.no && x.kind === d.kind && x.n === d.n && x.at === d.at) === i);
  const dropOf = no => projectGrid([String(no)], drops)[0]?.drop || null;
  const dropPill = no => (dropOf(no) ? el('small', { class: 'f1-pill bad', text: dropLabel(dropOf(no), en) }) : null);
  const rows = b.cars.flatMap((c, i) => {
    const tyre = TYRE[c.tyre];
    // (A red flag: every car in the pit lane, waiting, none of them pitting: no 進站 on all twenty.)
    const state = c.retired || c.stopped ? (en ? 'Out' : '退賽') : c.out ? (en ? 'Out' : '淘汰') : red ? '' : c.inPit ? (en ? 'Pit' : '進站') : c.pitOut ? (en ? 'Out lap' : '出站') : '';
    // A race under a red flag: no gaps (Jay 2026-11-03: they stood there, the cars stopped in the pit lane).
    const held = race && red && i > 0 && !c.retired && !c.stopped;
    const row = f1Row({
      pos: c.pos,
      full: c.name,
      team: c.team,
      field: ss.field,
      colour: c.colour,
      // Out of it (retired, stopped, knocked out): greyed, every one alike (a stopped car said 退賽 but stayed bright).
      cls: `${cut && c.pos > cut && !c.out ? 'drop' : ''}${c.out || c.retired || c.stopped ? ' gone' : ''}`.trim(),
      // Qualifying and practice: the best lap (of this part), the gap to the top under it; a race: the gap, the car ahead's interval under it.
      // (A car out: the laps it ran, not the laps it's down: "55L" read as still running, long after it stopped.)
      main: timed ? c.best || '—' : i === 0 ? (over ? (en ? 'Winner' : '冠軍') : en ? 'Leader' : '領先') : race && (c.retired || c.stopped) ? outLaps(c, en) : held ? '' : c.gap,
      // Under the name: the tyre and its age, in the pits or out; on the right under the gap: the car ahead (a race), the gap (qualifying, practice); over, the laps run.
      // (A race, on and over: the places from the grid by the name, as the official results have them; over, the points it took under the gap.)
      // (A race over: the official results' own row, whichever came first: the places gained, the fastest lap, the points.)
      notes: over
        ? race
          ? [gainOf(c), c.no === fastestNo ? el('small', { class: 'f1-pill fl', text: en ? 'Fastest' : '最快圈' }) : null, c.retired || c.stopped ? el('small', { class: 'f1-pill bad', text: en ? 'Out' : '退賽' }) : null]
          : [c.laps ? el('small', { class: 'num f1-laps', text: `${c.laps}${en ? ' laps' : ' 圈'}` }) : null, c.retired || c.stopped ? el('small', { class: 'f1-pill bad', text: en ? 'Out' : '退賽' }) : null, ss.abbr === 'Race' ? null : dropPill(c.no)]
        : [tyre ? el('span', { class: 'f1-tyre' }, [tyreIcon(c.tyre), c.tyreLaps ? el('small', { class: 'num', text: `${c.tyreLaps}${en ? ' laps' : ' 圈'}` }) : null]) : null, gainOf(c), state ? el('small', { class: `f1-pill${c.inPit || c.pitOut ? '' : ' bad'}`, text: state }) : null, ...stewardPills(b.stewards?.[c.no])],
      tower: over ? null : { alt: timed ? (i > 0 && c.gap ? c.gap : '') : i === 0 ? (en ? 'Leader' : '領先') : race && (c.retired || c.stopped) ? outLaps(c, en) : held ? '' : c.interval || c.gap, tyre: [gainOf(c), tyre ? el('span', { class: 'f1-tyre' }, [tyreIcon(c.tyre), el('small', { class: 'num', text: c.tyreLaps ? String(c.tyreLaps) : '' })]) : null], pills: [state ? el('small', { class: `f1-pill${c.inPit || c.pitOut ? '' : ' bad'}`, text: state }) : null, race ? null : dropPill(c.no)], stewards: stewardPills(b.stewards?.[c.no]) },
      aside: over
        ? race ? (pointsFor(ss.abbr, c.pos, c.retired || c.stopped) ? (en ? `${pointsFor(ss.abbr, c.pos)} pts` : `${pointsFor(ss.abbr, c.pos)} 分`) : null) : timed && i > 0 && c.gap ? c.gap : null
        : timed ? (i > 0 && c.gap ? c.gap : null) : !held && i > 0 && c.interval && c.interval !== c.gap ? `${en ? 'int ' : '前車 '}${c.interval}` : null
    });
    return cut && c.pos === cut ? [row, el('li', { class: 'lb-cut', 'aria-hidden': 'true' }, [el('span', { text: en ? `Out after ${prefix}${b.part}` : `${prefix}${b.part} 淘汰線` })])] : [row];
  });
  // Race control's word, in Chinese by rule (lib/racecontrol.mjs); each car named a driver chip that opens them.
  const carChip = no => {
    const c = b.cars.find(x => x.no === no);
    if (!c) return `#${no}`;
    const who = fieldDriver(ss.field, c.name, driverShort(c.name)) || { name: c.name };
    return el(who.id ? 'button' : 'span', { class: 'rc-who', type: who.id ? 'button' : null, onclick: who.id ? () => ctx.openPlayer('f1', who.id, who) : null }, [personPic(who, 'f1', 'xs round'), el('span', { text: driverShort(c.name) })]);
  };
  // (Over: race control's last word, a flag long gone, isn't said.)
  // Its last three, newest first, each with its lap (one, in English, before); the rest a tap away.
  // (The ones worth a row: an incident's latest step, no trivia, Jay 12-06.)
  const said = raceControlKept((b.messages?.length ? b.messages : b.message?.text ? [{ text: b.message.text, lap: 0 }] : []).filter(m => m.text), race);
  // (A long list, a red flag's restart order: each driver's surname, plain; a chip each made nineteen pills.)
  const carName = no => {
    const c = b.cars.find(x => x.no === no);
    return c ? driverShort(c.name) : `#${no}`;
  };
  // Each word from race control a row (Jay 2026-11-21: one line of text
  // after another, a car's pill in the middle of it, "ugly and simple"): its
  // kind an icon in its colour (a flag, a lap taken away, the stewards, the
  // safety car, the pit exit), the driver it's about over it (a tap opens
  // them), when it was said at the right, then what it said.
  const msgRow = m => {
    const parts = raceControlParts(m.text, !en);
    const cars = parts.filter(x => typeof x !== 'string');
    const many = cars.length > 3;
    // (The cars it opens with, the row's head, its words after them: "Lindblad、Verstappen Q1 …"
    // read as one sentence with the pills in it. One named in the middle stays in its sentence.)
    const lead = [];
    let i = 0;
    for (; i < parts.length && !many; i++) {
      if (typeof parts[i] !== 'string') lead.push(parts[i]);
      else if (!/^[\s、，,與和&]*$/.test(parts[i])) break;
    }
    const one = lead.length > 0 && lead.length <= 3 && lead;
    const words = one ? parts.slice(i).map(x => (typeof x === 'string' ? x : carName(x.no))).join('').replace(/^[\s：:，,、]+/, '') : null;
    const kind = rcKind(m);
    const when = m.lap ? (en ? `Lap ${m.lap}` : `第 ${m.lap} 圈`) : m.at ? hhmm(m.at) : '';
    const text = one ? el('span', { class: 'rc-text', text: words }) : el('span', { class: 'rc-text' }, parts.map(x => (typeof x === 'string' ? document.createTextNode(x) : many ? document.createTextNode(carName(x.no)) : carChip(x.no))));
    return el('li', { class: `rc-row rc-${kind.k}` }, [
      el('span', { class: 'rc-icon', style: `--rc:${kind.tone}`, html: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${RC_ICON[kind.k]}</svg>` }),
      el('span', { class: 'rc-body' }, one ? [el('span', { class: 'rc-head' }, [...one.map(x => carChip(x.no)), when ? el('small', { class: 'num rc-when', text: when }) : null]), text] : [el('span', { class: 'rc-head plain' }, [text, when ? el('small', { class: 'num rc-when', text: when }) : null])])
    ]);
  };
  // (Opened or folded in place: the list's rows change, the kit's 再看/收起 bar stays under the finger.)
  const makeMsg = () => {
    const list = el('ol', { class: 'lb-msgs' });
    const fill = () => put(list, said.slice(0, f1AllMsgs.has(ss.start) ? 8 : 1).map(msgRow));
    fill();
    const more = Math.min(said.length, 8) - 1;
    return el('div', { class: 'lb-msg' }, [
      // (Not 賽事控制: Jay 2026-11-03, a bad translation.)
      el('small', { class: 'lb-msg-h', text: en ? 'Race control' : '賽會訊息' }),
      list,
      more > 0 ? moreToggle({ more: en ? `${more} more` : `再看 ${more} 則`, less: en ? 'Fewer' : '收起', open: f1AllMsgs.has(ss.start), onToggle: open => ((open ? f1AllMsgs.add(ss.start) : f1AllMsgs.delete(ss.start)), fill()) }) : null
    ]);
  };
  const msg = said.length && !over ? makeMsg() : null;
  // Live: the tower's head, its last column one number (the gap to the
  // leader, or a tap and the car ahead; a qualifying's best lap, or its gap),
  // each car one line.
  const [colA, colB] = timed ? (en ? ['Best', 'Gap'] : ['最快圈', '差距']) : en ? ['Leader', 'Ahead'] : ['差距', '前車'];
  const towerHead = over
    ? null
    : el('li', { class: 'tw-head' }, [
        el('small', { text: en ? 'Driver' : '車手' }),
        el('small', { class: 'tw-h-tyre', text: en ? 'Tyre' : '輪胎' }),
        el('button', { type: 'button', class: 'tw-h-gap', onclick: ev => { f1GapAlt = !f1GapAlt; ev.currentTarget.closest('ol').classList.toggle('alt', f1GapAlt); ev.currentTarget.querySelector('b').textContent = f1GapAlt ? colB : colA; ev.currentTarget.querySelector('i').textContent = f1GapAlt ? colA : colB; } }, [el('b', { text: f1GapAlt ? colB : colA }), el('span', { text: ' ⇄ ' }), el('i', { text: f1GapAlt ? colA : colB })])
      ]);
  const list = el('ol', { class: `field f1-field lb-rows${race ? ' race' : ''}${f1GapAlt ? ' alt' : ''}` }, [towerHead, ...rows].filter(Boolean));
  // A qualifying with drops said: the grid its order makes, as it stands
  // (live, it moves with the order; over, the grid before the stewards'
  // own sheet), each car moved saying from where.
  const gridCard = projectedGrid(b.cars, drops, ss);
  const order = gridCard ? el('div', { class: 'stack' }, [list, gridCard]) : list;
  if (orderOnly) return order;
  // Over: no head (its part, clock and flag are gone; "最終成績" over the
  // results said nothing), the order and its 數據 as every finished session.
  // On: the head, race control's latest, then 成績 or 數據 (F1 timing's other numbers).
  if (msg) head.append(msg);
  // (The weather a line under it, not a card of its own.)
  if (!over) head.append(f1Weather(b) || '');
  return el('div', { class: 'live-board' }, over ? [f1Views(order, f1Stats(b, ss))] : [head, f1Views(order, f1Stats(b, ss))]);
}
// A session's other numbers, as F1's timing has them, for every session
// (practice, sprint qualifying, sprint, qualifying, race), on and over:
//   - the headline numbers as tiles: the fastest lap, the ideal lap (each
//     best sector, whoever set it), the speed trap, the most places gained
//     (a race) or the most laps run (a practice);
//   - a qualifying's best lap in each part (Q1, Q2, Q3), each part's fastest purple;
//   - the tyres: each car's stints by compound and length, its stops (a race) or laps;
//   - a race's fastest laps, each with the lap it was set on;
//   - the best sectors (the fastest of each purple, as F1 marks it) and each car's ideal lap;
//   - the speed traps: the trap's top ten, with the two intermediates and the line.
// Every name is the driver's surname, whole (the columns are made for the
// longest on the grid). Null when the feed has none of it.
const fmtLap = n => (n ? `${Math.floor(n / 60000)}:${((n % 60000) / 1000).toFixed(3).padStart(6, '0')}` : '');
// ---- F1 數據, live and after: the weather, the track with the cars on it,
// each car's laps side by side, and where a stop now would put each car ----

// The weather at the track (live): four small numbers in one row.
function f1Weather(b) {
  const w = b.weather;
  if (!w) return null;
  const en = L() === 'en';
  // One quiet line (four big numbers, before, came first and said least).
  // (Rain said only when it rains: four squeezed a phone's line at 320 into "氣 / 溫".)
  const items = [[en ? 'Air' : '氣溫', `${w.air.toFixed(1)}°`], [en ? 'Track' : '賽道', `${w.track.toFixed(1)}°`], [en ? 'Humidity' : '濕度', `${Math.round(w.humidity)}%`], w.rain ? [en ? 'Rain' : '降雨', en ? 'Yes' : '有'] : null].filter(Boolean);
  return el('div', { class: 'fs-weather' }, items.map(([k, v]) => el('span', {}, [el('small', { text: k }), el('strong', { class: 'num', text: v })])));
}

// Circuits by F1's key, read once (MultiViewer's outline, F1's coordinates).
const f1Circuits = new Map();
function circuitOf(b, ss, redraw) {
  const key = b.session?.circuit;
  if (!key) return null;
  const c = f1Circuits.get(key);
  if (c === undefined) {
    f1Circuits.set(key, 'loading');
    circuitMap(key, new Date(ss.start).getUTCFullYear())
      .then(x => {
        f1Circuits.set(key, x);
        if (x) redraw?.();
      })
      .catch(() => f1Circuits.set(key, null));
  }
  return c && c !== 'loading' ? c : null;
}

// The track and every car on it, drawn in 車手比較 (the drivers picked
// there named, bright and on top; a tap on a car picks it or drops it). One
// drawing kept for the session, the cars moved in it, not drawn again. As
// F1 stopped giving the cars' x/y in 2026, each car is placed by the
// mini-sectors it has passed this lap, and between reads it runs on at its
// own pace (lib/carpace.mjs), so no car stands still waiting for the feed.
const f1Maps = new Map();
// One frame loop a map while it's on the page (started again when it's back).
function tmLoop(m) {
  if (m.loop || matchMedia('(prefers-reduced-motion: reduce)').matches) return tmDraw(m, performance.now(), 0);
  m.loop = true;
  let last = performance.now();
  const step = t => {
    if (!m.svg.isConnected) return (m.loop = false);
    tmDraw(m, t, Math.min(100, t - last));
    last = t;
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
// Every car moved on by `dt` ms and drawn on the track line, the same size
// zoomed or not: a car on the one ahead set back behind it, a train of dots
// along the line (each three quarters of a dot behind the next, as F1's own
// map overlaps a pack), never pushed off it. The named ones' tags put where
// they cover least (tmTags).
function tmDraw(m, t, dt) {
  const z = Math.max(1, m.z || 1);
  const gapU = (11.5 * 2 * 0.75) / z;
  const moving = [];
  const cars = [];
  for (const [no, s] of m.run) {
    const g = m.cars.get(no);
    if (!g?.isConnected) continue;
    if (s.xy) {
      cars.push([s, g, m.fit(...s.xy)]);
      continue;
    }
    if (dt) s.d = stepCar(s, t, dt);
    moving.push([s, g, ((s.d % 1) + 1) % 1]);
  }
  // (A dot's width as a share of the lap, here: the line's pace varies round it.)
  const sep = f => {
    const [x, y] = m.fit(...m.pointAt(f));
    const [x2, y2] = m.fit(...m.pointAt(f + 0.004));
    return (gapU / (Math.hypot(x2 - x, y2 - y) || 1)) * 0.004;
  };
  const at = spread(moving.map(x => x[2]), sep, m.rank ? moving.map(x => m.rank.get(x[1].__car) ?? 99) : null);
  moving.forEach(([s, g, f], i) => {
    // (How far it's set back eased, not jumped: two close cars trade places in the train often.)
    const back = at[i] - f;
    // (Not snapped at a read either, the map drawn again with no time passed:
    // a pack drawn as a train jumped at every one of the feed's reads, Jay
    // 2026-11-21; snapped only where nothing moves, reduced motion.)
    s.back = s.back == null || (!dt && !m.loop) ? back : s.back + (back - s.back) * Math.min(1, dt / 350);
    cars.push([s, g, m.fit(...m.pointAt(f + s.back))]);
  });
  for (const [s, g, [x, y]] of cars) {
    g.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})${z > 1 ? ` scale(${(1 / z).toFixed(3)})` : ''}`);
    s.drawn = [x, y];
  }
  // The tags again a few times a second (not each frame: they'd flicker side to side).
  if (!dt || t - (m.tagsAt || 0) > 300) {
    m.tagsAt = t;
    tmTags(m);
  }
}
// The named cars' tags (each its code, a picked one's gap to the first
// picked: set in g.__tag), each where it covers fewest dots and other tags
// and stays on the map: right of its dot, left, above or below; where it
// was, unless another place is clearly better.
function tmTags(m) {
  const z = Math.max(1, m.z || 1);
  const dots = [];
  for (const [, s] of m.run) if (s.drawn) dots.push(s.drawn);
  const [vx, vy, vw, vh] = (m.svg.getAttribute('viewBox') || `0 0 ${m.W} ${m.H}`).split(' ').map(Number);
  const tags = (m.tagged || []).filter(g => g.isConnected && g.__tag && m.run.get(g.__no)?.drawn);
  // (Each tag's own width, measured once a text: 「VER +6.3」 guessed narrower than drawn sat on the next.)
  const width = g => {
    if (g.__tagW?.[0] !== g.__tag.text) {
      const t = g.querySelector('.tm-tag');
      t.textContent = g.__tag.text;
      const n = t.getComputedTextLength?.() || 0;
      g.__tagW = [g.__tag.text, n > 0 ? n + 4 : g.__tag.text.length * 6.9 + 4];
    }
    return g.__tagW[1];
  };
  const spots = placeTags(tags.map(g => ({ at: m.run.get(g.__no).drawn, w: width(g), off: g.__tag.off, was: g.__side })), dots, [vx, vy, vx + vw, vy + vh], z);
  tags.forEach((g, i) => {
    const [side, x, y, anchor] = spots[i];
    g.__side = side;
    const tag = g.querySelector('.tm-tag');
    tag.setAttribute('x', String(x));
    tag.setAttribute('y', String(y));
    tag.setAttribute('text-anchor', anchor);
  });
}
// The map zoomed with two fingers (dragged with one once in), or twice
// tapped in close; back to the whole track a few seconds after the last
// touch. The cars and the line keep their size, so a bunch spreads out.
function tmZoom(m) {
  const { svg, W, H } = m;
  const whole = { x: 0, y: 0, w: W, h: H };
  let view = { ...whole };
  let back = 0;
  let easing = 0;
  m.z = 1;
  const show = v => {
    const w = Math.max(W / 6, Math.min(W, v.w));
    const h = (w / W) * H;
    view = { x: Math.max(0, Math.min(W - w, v.x)), y: Math.max(0, Math.min(H - h, v.y)), w, h };
    svg.setAttribute('viewBox', `${view.x.toFixed(1)} ${view.y.toFixed(1)} ${view.w.toFixed(1)} ${view.h.toFixed(1)}`);
    m.z = W / view.w;
    svg.style.setProperty('--z', m.z.toFixed(3));
    svg.classList.toggle('zoomed', m.z > 1.01);
    // (Zoomed in, a finger sideways pans the map, never a tab beside.)
    svg.toggleAttribute('data-noswipe', m.z > 1.01);
    const t = performance.now();
    tmDraw(m, t, 0);
  };
  // A point on the screen in the drawing's own units.
  const at = (cx, cy) => {
    const r = svg.getBoundingClientRect();
    return [view.x + ((cx - r.left) / r.width) * view.w, view.y + ((cy - r.top) / r.height) * view.h];
  };
  const zoomAt = ([px, py], w) => show({ x: px - ((px - view.x) / view.w) * w, y: py - ((py - view.y) / view.h) * ((w / W) * H), w });
  const later = () => {
    clearTimeout(back);
    back = setTimeout(() => {
      const from = { ...view };
      const t0 = performance.now();
      const step = t => {
        const p = Math.min(1, (t - t0) / 450);
        const e = 1 - (1 - p) ** 3;
        show({ x: from.x + (0 - from.x) * e, y: from.y + (0 - from.y) * e, w: from.w + (W - from.w) * e });
        if (p < 1) easing = requestAnimationFrame(step);
      };
      easing = requestAnimationFrame(step);
    }, 4000);
  };
  let pinch = null;
  let pan = null;
  let tapAt = 0;
  let tapXY = [0, 0];
  let touch = null;
  svg.addEventListener('touchstart', ev => {
    clearTimeout(back);
    cancelAnimationFrame(easing);
    const [a, b2] = ev.touches;
    if (b2) {
      pinch = { d: Math.hypot(a.clientX - b2.clientX, a.clientY - b2.clientY), w: view.w, mid: at((a.clientX + b2.clientX) / 2, (a.clientY + b2.clientY) / 2) };
      pan = null;
    } else if (m.z > 1.01) pan = { x: a.clientX, y: a.clientY, v: { ...view } };
    touch = !b2 && !ev.target.closest('.tm-car') ? { x: a.clientX, y: a.clientY, t: Date.now() } : null;
  }, { passive: false });
  svg.addEventListener('touchmove', ev => {
    const [a, b2] = ev.touches;
    if (pinch && b2) {
      ev.preventDefault();
      zoomAt(pinch.mid, pinch.w * (pinch.d / (Math.hypot(a.clientX - b2.clientX, a.clientY - b2.clientY) || 1)));
    } else if (pan && a) {
      ev.preventDefault();
      const r = svg.getBoundingClientRect();
      show({ x: pan.v.x - ((a.clientX - pan.x) / r.width) * view.w, y: pan.v.y - ((a.clientY - pan.y) / r.height) * view.h, w: view.w });
    }
  }, { passive: false });
  svg.addEventListener('touchend', ev => {
    // Twice tapped off the cars: in, or back out. A tap is a touch let go
    // where it began, quickly: two swipes scrolling the page over the map
    // were taken for it, the map zoomed and the scroll stopped under the
    // finger (Jay 2026-11-21: "jump the UI").
    const a = ev.changedTouches?.[0];
    const tap = touch && a && !ev.touches.length && Date.now() - touch.t < 250 && Math.hypot(a.clientX - touch.x, a.clientY - touch.y) < 10;
    touch = null;
    if (tap) {
      const now = Date.now();
      if (now - tapAt < 300 && Math.hypot(a.clientX - tapXY[0], a.clientY - tapXY[1]) < 30) {
        ev.preventDefault();
        m.z > 1.01 ? show(whole) : zoomAt(at(a.clientX, a.clientY), W / 2.5);
        tapAt = 0;
        later();
      } else (tapAt = now), (tapXY = [a.clientX, a.clientY]);
    } else tapAt = 0;
    if (ev.touches.length < 2) pinch = null;
    if (!ev.touches.length) {
      pan = null;
      if (m.z > 1.01) later();
    }
  });
}
// A circuit's outline turned as MultiViewer draws it (its rotation and a
// quarter turn, y as it comes), then fitted to W wide, between minH and maxH
// high: fit(x, y) → [x, y] in the drawing, and its height.
function trackFit(c, W, minH, maxH, pad) {
  const a = ((c.rotation + 90) * Math.PI) / 180;
  const cx = (Math.min(...c.x) + Math.max(...c.x)) / 2;
  const cy = (Math.min(...c.y) + Math.max(...c.y)) / 2;
  const turn = (x, y) => [(x - cx) * Math.cos(a) - (y - cy) * Math.sin(a), (y - cy) * Math.cos(a) + (x - cx) * Math.sin(a)];
  const pts = c.x.map((x, i) => turn(x, c.y[i]));
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const k = (W - pad * 2) / (x1 - x0);
  const H = Math.round(Math.min(maxH, Math.max(minH, (y1 - y0) * k + pad * 2)));
  const kk = Math.min(k, (H - pad * 2) / (y1 - y0));
  const ox = (W - (x1 - x0) * kk) / 2, oy = (H - (y1 - y0) * kk) / 2;
  return {
    H,
    fit: (x, y) => {
      const [u, v] = turn(x, y);
      return [ox + (u - x0) * kk, oy + (v - y0) * kk];
    }
  };
}
function f1TrackMap(b, ss) {
  const c = circuitOf(b, ss);
  // (Each car where F1's feed puts it, or, as F1 stopped giving the cars' x/y in 2026, by the mini-sectors it has passed this lap.)
  if (!c || !b.cars.some(x => x.at || x.seg?.[1])) return null;
  const en = L() === 'en';
  const ns = 'http://www.w3.org/2000/svg';
  let m = f1Maps.get(ss.start);
  if (!m) {
    const W = 340;
    const { fit, H } = trackFit(c, W, 180, 340, 16);
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.setAttribute('class', 'tm-svg');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', c.name || (en ? 'Track map' : '賽道'));
    const d = c.x.map((x, i) => fit(x, c.y[i]).map(n => n.toFixed(1)).join(',')).join(' ');
    // (One round clip for every face: in each car's own place, as it's drawn in it.)
    svg.innerHTML = `<defs><clipPath id="tm-face-clip"><circle r="11"/></clipPath></defs><polyline class="tm-edge" points="${d}"/><polyline class="tm-track" points="${d}"/>`;
    // Over the track: the sector lines and the finish, then the cars.
    const marks = document.createElementNS(ns, 'g');
    const layer = document.createElementNS(ns, 'g');
    svg.append(marks, layer);
    // How far into a lap each point is: by the time the outline's own lap
    // took to get there (MultiViewer's, where it has it), else by distance
    // (the outline starts at the line).
    const run = [0];
    for (let i = 1; i < c.x.length; i++) run.push(run[i - 1] + Math.hypot(c.x[i] - c.x[i - 1], c.y[i] - c.y[i - 1]));
    const scale = c.times?.length === c.x.length && c.times.at(-1) > 0 ? c.times : run;
    const fracOfIdx = i => scale[Math.max(0, Math.min(scale.length - 1, i))] / scale.at(-1);
    // The point a share of the lap round ([x, y] in F1's space), between two of the outline's.
    const pointAt = f => {
      const want = (((f % 1) + 1) % 1) * scale.at(-1);
      let lo = 0, hi = scale.length - 1;
      while (hi - lo > 1) {
        const mid = (lo + hi) >> 1;
        if (scale[mid] <= want) lo = mid;
        else hi = mid;
      }
      const t = (want - scale[lo]) / (scale[hi] - scale[lo] || 1);
      return [c.x[lo] + t * (c.x[hi] - c.x[lo]), c.y[lo] + t * (c.y[hi] - c.y[lo]), lo];
    };
    m = { svg, fit, layer, marks, cars: new Map(), run: new Map(), faces: el('div', { class: 'tm-faces', 'aria-hidden': 'true' }), fracOfIdx, pointAt, W, H };
    tmZoom(m);
    f1Maps.set(ss.start, m);
  }
  // A share of the lap for a car's mini-sectors passed: on the circuit's
  // own mini-sector point where it has them; else each sector's share of
  // the lap by the field's best sector times (sectors aren't the same
  // length: Singapore's three have eight mini-sectors each), the
  // mini-sectors spread over it; else the plain share.
  const segs = b.sectorSegs || [];
  const best = [0, 1, 2].map(i => Math.min(...b.cars.map(x => lapMs(x.sectors?.[i]?.v) || Infinity)));
  const timed = segs.length === 3 && best.every(Number.isFinite);
  const lapOfSecs = best.reduce((n, x) => n + x, 0);
  const fracOf = (done, total) => {
    if (c.mini?.length === total && c.mini[done % total] != null) return m.fracOfIdx(c.mini[done % total]);
    if (timed && segs.reduce((n, x) => n + x, 0) === total) {
      let k = done % total;
      let t = 0;
      for (let j = 0; j < 3; j++) {
        if (k < segs[j]) return (t + (k / segs[j]) * best[j]) / lapOfSecs;
        k -= segs[j];
        t += best[j];
      }
    }
    return (done % total) / total;
  };

  // The finish (a chequered bar across the track) and the sector lines (a
  // bar across, S1, S2, S3 by each sector's middle).
  const total = segs.reduce((n, x) => n + x, 0);
  const cuts = total ? [0, fracOf(segs[0], total), fracOf(segs[0] + segs[1], total)] : [0];
  const across = (f, len) => {
    const [x, y] = m.fit(...m.pointAt(f));
    const [x2, y2] = m.fit(...m.pointAt(f + 0.004));
    const [dx, dy] = [x2 - x, y2 - y];
    const n = Math.hypot(dx, dy) || 1;
    return [x, y, (-dy / n) * len, (dx / n) * len];
  };
  m.marks.innerHTML = cuts
    .map((f, i) => {
      const [x, y, nx, ny] = across(f, 9);
      const line = `x1="${(x - nx).toFixed(1)}" y1="${(y - ny).toFixed(1)}" x2="${(x + nx).toFixed(1)}" y2="${(y + ny).toFixed(1)}"`;
      return i === 0 ? `<line class="tm-finish-b" ${line}/><line class="tm-finish" ${line}/>` : `<line class="tm-sector" ${line}/>`;
    })
    .join('') +
    (cuts.length === 3
      ? [0, 1, 2]
          .map(i => {
            const mid = (cuts[i] + ((i < 2 ? cuts[i + 1] : 1) - cuts[i]) / 2) % 1;
            const [x, y, nx, ny] = across(mid, 15);
            return `<text class="tm-sector-t" x="${(x + nx).toFixed(1)}" y="${(y + ny + 3).toFixed(1)}">S${i + 1}</text>`;
          })
          .join('')
      : '');

  // Each car's reading: where it is and how fast it goes (its own pace, the
  // flag's, the pit lane's) until the next.
  const picked = new Set(f1Picks.get(ss.start) || []);
  // (Not a car knocked out of qualifying: parked in its garage, its session
  // over, the feed's reading of it stale, it jumped round the map at every
  // read: Jay 2026-11-21.)
  const placed = x => !x.retired && !x.stopped && !x.out && (x.at || x.seg?.[1]);
  const order = [...b.cars].filter(placed).sort((x, y) => (picked.has(x.no) ? 1 : 0) - (picked.has(y.no) ? 1 : 0) || y.pos - x.pos);
  const fieldMs = Math.min(...b.cars.map(x => lapMs(x.best) || Infinity));
  const now = performance.now();
  // (Read as of when the feed was, not when it reached the phone: a board some seconds old (the
  // edge's copy, one kept from before) drew every car back there, then threw it on at the next
  // read, Jay 12-06: "catch-up jumps on open". A minute at most.)
  const readAt = now - Math.max(0, Math.min(60_000, Date.now() - (Number(b.at) || Date.now())));
  // (A race: the leader by its own timing points, everyone else by their gap to it.)
  const race = ss.abbr === 'Race' || ss.abbr === 'SR';
  const lead = race ? order.find(x => x.pos === 1 && !x.at) : null;
  // A red flag: no car on the map (each waits in the pit lane; the feed's
  // timing points say nothing of where), every one stood still, and a line
  // over the track saying so (they went on round it before, Jay 2026-11-03).
  const held = flagNow(b)?.kind === 'red';
  m.svg.classList.toggle('held', held);
  const heldEl = m.heldEl || (m.heldEl = el('p', { class: 'tm-held' }));
  heldEl.hidden = !held;
  heldEl.textContent = en ? 'Red flag · every car in the pit lane' : '紅旗 · 賽車都在維修區等候';
  for (const car of lead ? [lead, ...order.filter(x => x !== lead)] : order) {
    if (car.at) {
      m.run.set(car.no, { xy: car.at });
      continue;
    }
    const v = lapRate({ lastMs: lapMs(car.last), bestMs: lapMs(car.pb?.v) || lapMs(car.best), inPit: car.inPit || car.pitOut }, Number.isFinite(fieldMs) ? fieldMs : undefined, held ? '5' : b.track?.status);
    const ls = lead && car !== lead ? m.run.get(lead.no) : null;
    const gap = ls ? gapNum(car) : null;
    // (Its mini-sector as a stretch of the lap: a race's others, the leader's stretch their gap back.)
    m.run.set(car.no, gap != null ? readCar(m.run.get(car.no), behindLeader(ls.lo, gap, ls.v), behindLeader(ls.hi, gap, ls.v), v, now, ls.at) : readCar(m.run.get(car.no), fracOf(car.seg[0], car.seg[1]), fracOf(car.seg[0] + 1, car.seg[1]), v, now, readAt));
  }
  for (const no of m.run.keys()) if (!order.some(x => x.no === no)) m.run.delete(no);
  // (A race: the race's order kept on the map, each car never drawn past the one ahead of it in it.)
  m.rank = race ? new Map(order.map(x => [x.no, x.pos])) : null;

  // The cars: the picked ones named, on top and bright, the others faint
  // (with nobody picked, the top three named).
  for (const car of order) {
    let g = m.cars.get(car.no);
    if (!g) {
      g = document.createElementNS(ns, 'g');
      g.setAttribute('class', 'tm-car');
      g.innerHTML = `<circle r="15" class="tm-hit"/><circle r="11" class="tm-dot"/><text class="tm-no" y="2.9"></text><g class="tm-face"><circle r="12.5" class="tm-ring"/><image x="-13" y="-11" width="26" height="26" clip-path="url(#tm-face-clip)" preserveAspectRatio="xMidYMin slice"/></g><text class="tm-tag" x="15.5" y="4"></text>`;
      g.addEventListener('click', () => {
        const now2 = f1Picks.get(ss.start) || [];
        const next = now2.includes(car.no) ? now2.filter(x => x !== car.no) : [...now2, car.no].slice(-4);
        if (!next.length) return;
        f1Picks.set(ss.start, next);
        document.querySelectorAll(`[data-laps="${ss.start}"]`).forEach(n => n.__redraw?.());
      });
      m.cars.set(car.no, g);
    }
    g.__car = car.no;
    g.style.setProperty('--team', car.colour || '#888');
    // The number on the dot, white or black as the team's colour is dark or light.
    const hex = /^#?([0-9a-f]{6})$/i.exec(car.colour || '')?.[1];
    const light = hex && [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16)).reduce((n, v, i) => n + v * [0.299, 0.587, 0.114][i], 0) > 160;
    g.classList.toggle('light', Boolean(light));
    // (Its code, not its number: who it is, without knowing the numbers.)
    g.querySelector('.tm-no').textContent = car.tla || car.no;
    g.classList.toggle('named', picked.size ? picked.has(car.no) : car.pos <= 3);
    g.classList.toggle('picked', picked.has(car.no));
    g.classList.toggle('pit', car.inPit);
    // A picked driver drawn as their face in their team's colour, once the photo has come (the numbered dot till then, or when there's none).
    // (The photo is found on the page, out of sight: the kit swaps its stand-in for the photo only there.)
    if (picked.has(car.no) && !g.__pic) {
      g.__pic = el('span', {}, [personPic(fieldDriver(ss.field, car.name, driverShort(car.name)) || { name: car.name }, 'f1')]);
      const show = () => {
        const img = g.__pic.querySelector('img');
        if (!img?.naturalWidth) return;
        g.querySelector('image').setAttribute('href', img.currentSrc || img.src);
        g.classList.add('has-face');
        g.classList.toggle('face', g.classList.contains('picked'));
      };
      g.__pic.addEventListener('load', show, true);
      m.faces.append(g.__pic);
      show();
    }
    g.classList.toggle('face', picked.has(car.no) && g.classList.contains('has-face'));
    // A ring on any car within a second of the car ahead (in range to pass).
    const iv = Number(String(car.interval || '').replace('+', ''));
    g.classList.toggle('close', car.pos > 1 && Number.isFinite(iv) && iv > 0 && iv < 1 && !car.inPit);
    m.layer.append(g);
  }
  for (const [no, g] of m.cars) if (!m.run.has(no)) g.remove();
  tmDraw(m, now, 0);

  // A named car's tag: its code, a picked one's gap to the first picked (put by tmTags).
  const picks = [...picked].map(no => b.cars.find(x => x.no === no)).filter(Boolean).sort((x, y) => x.pos - y.pos);
  const first = picks[0];
  m.tagged = [];
  for (const car of [...order].sort((x, y) => x.pos - y.pos)) {
    const g = m.cars.get(car.no);
    if (!g.classList.contains('named')) continue;
    const gap = first && car !== first && gapNum(car) != null && gapNum(first) != null ? gapNum(car) - gapNum(first) : null;
    g.__no = car.no;
    g.__tag = { text: gap != null ? `${car.tla || car.no} +${gap.toFixed(1)}` : car.tla || car.no, off: picked.has(car.no) ? 17 : 15.5 };
    g.querySelector('.tm-tag').textContent = g.__tag.text;
    m.tagged.push(g);
  }
  tmTags(m);
  tmLoop(m);
  const noteEl = m.noteEl || (m.noteEl = el('p', { class: 'muted small tm-note' }));
  noteEl.textContent = en ? 'Tap a car to add or drop it. ◯ within a second of the car ahead.' : '點車加入或移出比較 · ◯ 與前車 1 秒內';
  return m.box || (m.box = el('div', { class: 'tm-box' }, [m.svg, m.faces, heldEl, noteEl]));
}

// Each car's laps (f1-live.js /laps.json, again each 15 seconds while it
// runs), with the board's own last lap of each car added as it comes (the
// stream may lag the board).
const f1LapData = new Map();
const f1Seen = new Map();
const f1Picks = new Map();
let f1LapMode = 'gap';
const f1AllLaps = new Set();
// (Every card waiting on a session's laps drawn again as they come: only the
// first to ask was, 練習's 車手比較 empty under 長距離模擬 until touched.)
const f1LapWait = new Map();
function lapsFor(b, ss, over, redraw) {
  const k = ss.start;
  const seen = f1Seen.get(k) || {};
  if (!over)
    for (const c of b.cars) {
      const ms = lapMs(c.last);
      if (!ms || !c.laps) continue;
      const list = (seen[c.no] ||= []);
      if (list.at(-1)?.[0] !== c.laps) list.push([c.laps, ms, c.pos === 1 ? 0 : /^\+?\d+(\.\d+)?$/.test(c.gap) ? Number(String(c.gap).replace('+', '')) : null, c.pos, c.inPit || c.pitOut ? 1 : 0]);
    }
  f1Seen.set(k, seen);
  const got = f1LapData.get(k);
  // (Over: again each minute while it's the proxy's log, or nothing, until F1's archive has it.)
  const due = !got?.loading && (!got || (!over && Date.now() - got.at > dev('f1Laps') * 1000) || (over && (got.live || !got.cars) && Date.now() - got.at > 60_000));
  if (due || got?.loading) {
    if (!f1LapWait.has(k)) f1LapWait.set(k, new Set());
    f1LapWait.get(k).add(redraw);
  }
  if (due) {
    f1LapData.set(k, { ...(got || { at: 0 }), loading: true });
    sessionLaps(k, over)
      .then(d => f1LapData.set(k, d?.cars ? { at: Date.now(), cars: d.cars, places: d.places || {}, stops: d.stops || {}, live: Boolean(d.live) } : { ...(got || {}), at: Date.now(), loading: false }))
      .catch(() => f1LapData.set(k, { ...(got || {}), at: Date.now(), loading: false }))
      .then(() => {
        const waiting = [...(f1LapWait.get(k)?.values() || [])];
        f1LapWait.delete(k);
        waiting.forEach(f => f());
      });
  }
  const base = got?.cars || {};
  const out = {};
  for (const no of new Set([...Object.keys(base), ...Object.keys(seen)])) {
    const by = new Map((base[no] || []).map(x => [x[0], x]));
    for (const x of seen[no] || []) if (!by.has(x[0])) by.set(x[0], x);
    out[no] = [...by.values()].sort((x, y) => x[0] - y[0]);
  }
  // (Live: the proxy's minute looks, or none yet (the laps seen here): the gap counted from the lap times.)
  // The places and stops: the board's own while it runs (the feed's latest), else the laps'.
  const pick = (mine, theirs) => (Object.keys(mine || {}).length ? mine : theirs || {});
  return { laps: out, places: over ? pick(got?.places, b.places) : pick(b.places, got?.places), stops: over ? pick(got?.stops, b.stops) : pick(b.stops, got?.stops), live: over ? Boolean(got?.live) : got?.live ?? true };
}

// 過程 (Jay 2026-11-03: "so we can read and know how a driver ended up
// where they are"): the race told lap by lap (lib/f1story.mjs), the whole
// race's turns, or one driver's own race picked above it (a tap on a row of
// the whole race picks its driver). The pick kept as the board refreshes.
const f1StoryPick = new Map();
function f1RaceStory(b, ss) {
  const en = L() === 'en';
  const over = feedOver(b);
  const box = el('div', { class: 'f1-story', 'data-laps': ss.start });
  const cars = b.cars.filter(c => c.name);
  const car = no => cars.find(c => String(c.no) === String(no));
  const nameOf = no => (car(no) ? f1Sur(car(no)) : `#${no}`);
  const draw = () => {
    const { laps, places, stops } = lapsFor(b, ss, over, () => box.isConnected && draw());
    const pick = car(f1StoryPick.get(ss.start)) ? f1StoryPick.get(ss.start) : null;
    const list = raceStory({ cars, places, stops, laps, control: b.control || [], last: b.lap?.now || 0, over }, { pick, en, nameOf });
    const setPick = no => (no == null ? f1StoryPick.delete(ss.start) : f1StoryPick.set(ss.start, String(no)), draw());
    const order = [...cars].sort((x, y) => (x.pos || 99) - (y.pos || 99));
    const chips = segmented([['all', en ? 'Race' : '全場'], ...order.map(c => [String(c.no), c.tla || nameOf(c.no)])], pick ?? 'all', v => setPick(v === 'all' ? null : v), 'story-pick', { chips: true });
    const lapWord = e => (e.lap === 0 ? (en ? 'Grid' : '發車') : en ? `L${e.lap}` : `${e.lap} 圈`);
    const pic = e => {
      if (e.kind === 'sc' || e.kind === 'vsc' || e.kind === 'red') return el('span', { class: `story-flag ${e.kind}`, 'aria-hidden': 'true', text: e.kind === 'red' ? (en ? 'RED' : '紅旗') : e.kind.toUpperCase() });
      if (e.kind === 'penalty' && e.no == null) return el('span', { class: 'story-flag pen', 'aria-hidden': 'true', text: en ? 'PEN' : '判罰' });
      return car(e.no) ? personPic({ name: car(e.no).name }, 'f1', 'xs round') : el('span', { class: 'play-none', 'aria-hidden': 'true' });
    };
    const row = e => {
      const tap = pick == null && e.no != null && car(e.no);
      const kids = [el('span', { class: 'play-when num', text: lapWord(e) }), el('span', { class: 'play-text has-face' }, [pic(e), el('span', { class: 'play-words' }, [el('span', { class: 'play-main', text: e.text }), ...(e.sub ? e.sub.split('\n').map(line => el('small', { class: 'play-sub', text: line })) : [])])]), tap ? el('span', { class: 'row-chev', 'aria-hidden': 'true', text: '›' }) : el('span')];
      return el('li', { class: `story-${e.kind}${tap ? ' q-press' : ''}`, style: car(e.no)?.colour ? `--team:${car(e.no).colour}` : null, ...(tap ? { role: 'button', tabIndex: 0, onclick: () => setPick(e.no) } : {}) }, kids);
    };
    const who = pick != null ? car(pick) : null;
    put(
      box,
      card(
        en ? 'How the race went' : '過程',
        // (On now, the newest on top, as every sport's 過程 live; over, in the race's order: Jay 12-06.)
        el('div', { class: 'story-body' }, [chips, list.length ? el('ol', { class: 'plays f1-story-list' }, (over ? list : [...list].reverse()).map(row)) : el('p', { class: 'muted small', text: en ? 'The laps come in as the race runs.' : '圈數資料讀取中，比賽進行時陸續更新。' })]),
        { sub: who ? f1Whole(who.name) : en ? 'Every turn of the race' : '比賽的每個轉折' }
      )
    );
  };
  draw();
  return box;
}

// A driver's face that opens them (every face in F1's 數據 and board).
function f1Face(ss, name, size = 'xs round') {
  const who = fieldDriver(ss.field, name, driverShort(name)) || { name };
  const pic = personPic(who, 'f1', size);
  return who.id ? el('button', { class: 'face-btn', type: 'button', 'aria-label': f1Shown(name), onclick: () => ctx.openPlayer('f1', who.id, who) }, [pic]) : pic;
}
// A driver's name (or code) that opens them, as their face does.
function f1NameTap(ss, c, text, cls = '') {
  const who = fieldDriver(ss.field, c.name, driverShort(c.name));
  return who?.id ? el('button', { type: 'button', class: `link name-tap ${cls}`.trim(), text, onclick: () => ctx.openPlayer('f1', who.id, who) }) : el('span', { class: cls, text });
}
const f1Sur = c => f1Shown(c.name).split(' ').filter(w => !/^(jr|sr)\.?$/i.test(w)).at(-1) || c.tla;
const gapNum = c => (c.pos === 1 ? 0 : /^\+?\d+(\.\d+)?$/.test(c.gap || '') ? Number(String(c.gap).replace('+', '')) : null);
// Up to four cars side by side, the way one watches a fight. One table, a
// column a car (its face and name on top, a tap there takes it off): the
// place, the gap to the first of them and whether it's closing (and when it
// would meet), the tyre and its age, the stops (and the last stop's time),
// the last lap, the recent pace and the best; then the race lap by lap in
// one chart (the gap between them, each one's lap times, or the places, the
// safety car's laps shaded), every lap since the start (the proxy keeps
// them as the session runs); then the last laps side by side. The other
// drivers to pick from fold away under a button (22 faces in four rows
// before, nothing said whose).
const f1PickerOpen = new Set();
// Each session's 車手比較, kept while the app is open (f1LapCompare).
const f1CompareBoxes = new Map();
function f1LapCompare(b, ss) {
  const en = L() === 'en';
  const race = ss.abbr === 'Race' || ss.abbr === 'SR';
  const over = feedOver(b);
  // (One box and one card a session, kept from read to read, only what's in
  // them changed: a new card at every read, the map moved into it, threw
  // the reader's place on an iPhone: Jay 2026-11-21, "the track map reset
  // my scroll and jump the UI".)
  const box = f1CompareBoxes.get(ss.start) || el('div', { 'data-laps': ss.start });
  f1CompareBoxes.set(ss.start, box);
  const keptCard = (title, body, sub) => {
    const c = box.__card || (box.__card = el('div', { class: 'q-card pad fx-card' }, [el('div', { class: 'card-h row' }), el('div', { class: 'lc' })]));
    const [h, lc] = c.children;
    put(h, el('span', { text: title }), sub ? el('small', {}, [sub]) : null);
    put(lc, ...body);
    put(box, c);
  };
  const draw = () => {
    const { laps, places, stops, live } = lapsFor(b, ss, over, () => box.isConnected && box.__redraw());
    const cars = b.cars.filter(c => c.name);
    if (!f1Picks.has(ss.start)) f1Picks.set(ss.start, cars.slice(0, 2).map(c => c.no));
    const car = no => cars.find(c => c.no === no);
    const picks = f1Picks.get(ss.start).filter(no => car(no)).sort((x, y) => car(x).pos - car(y).pos);
    // (Never none: the last one dropped, the table went and the picker opened, the whole card jumping.)
    const setPicks = next => next.length && (f1Picks.set(ss.start, next), draw());
    const dashed = no => picks.slice(0, picks.indexOf(no)).some(o => car(o)?.colour === car(no)?.colour);
    const colourOf = no => car(no)?.colour || '#888';
    const pitsOf = no => pitLaps(laps[no] || [], stops[no] || [], car(no)?.stints || []);
    const timeOf = (no, lap) => (laps[no] || []).find(x => x[0] === lap);
    // A qualifying or a practice: each car's timed laps, the first of each
    // side by side, the second (lap numbers lined nobody up: one car's eighth
    // a flying lap, another's in the garage; Austin 2026's was all pit laps).
    const quali = /^(Qual|SS|SQ)$/.test(ss.abbr);
    const timed = race ? {} : Object.fromEntries(picks.map(no => [no, pushLaps(laps[no] || [], pitsOf(no), quali ? 1.05 : PRACTICE_SPAN, b.deleted?.[no] || [])]));

    // The picker: every car by its place, face and code, folded unless asked for (or nobody's picked).
    // (Opened by itself with nobody picked, it stays open as they're picked: it closed after the first, before.)
    if (!picks.length) f1PickerOpen.add(ss.start);
    const open = f1PickerOpen.has(ss.start);
    const picker = open
      ? el('div', { class: 'dc-picker' }, cars.map(c => el('button', {
          type: 'button', class: 'dc-pick', style: c.colour ? `--team:${c.colour}` : null, 'aria-pressed': String(picks.includes(c.no)), 'aria-label': f1Shown(c.name),
          onclick: () => {
            const now = f1Picks.get(ss.start) || [];
            setPicks(now.includes(c.no) ? now.filter(x => x !== c.no) : [...now, c.no].slice(-4));
          }
        }, [personPic(fieldDriver(ss.field, c.name, driverShort(c.name)) || { name: c.name }, 'f1', 'sm round'), el('small', { class: 'num', text: `${c.pos < 99 ? `P${c.pos} ` : ''}${c.tla || ''}` })])))
      : null;
    const toggle = el('button', { type: 'button', class: 'dc-toggle', 'aria-expanded': String(open), onclick: () => (f1PickerOpen.has(ss.start) ? f1PickerOpen.delete(ss.start) : f1PickerOpen.add(ss.start), draw()) }, [
      el('span', { text: open ? (en ? 'Done' : '完成') : en ? 'Change drivers' : '選擇車手' }),
      el('small', { class: 'num', text: `${picks.length}/4` })
    ]);
    // The track with the cars on it, live (the picked ones named; a tap on a car picks it).
    const map = over ? null : f1TrackMap(b, ss);
    if (!picks.length) return keptCard(en ? 'Compare' : '車手比較', [picker, map, el('p', { class: 'muted small fs-empty', text: en ? 'Pick up to four drivers.' : '選最多 4 位車手來比較' })], toggle);

    // The table.
    const [a, ...rest] = picks.map(car);
    const gapNow = c => (gapNum(c) != null && gapNum(a) != null ? gapNum(c) - gapNum(a) : null);
    const gaps = Object.fromEntries(rest.map(c => [c.no, gapsBetween(laps[a.no] || [], laps[c.no] || [], { now: gapNow(c), live })]));
    const lapsLeft = b.lap?.of && b.lap?.now ? b.lap.of - b.lap.now : 0;
    const cell = (text, cls = '') => el('td', { class: `num ${cls}`.trim(), text });
    const head = el('tr', {}, [el('th', { class: 'dc-label' }), ...picks.map(no => {
      const c = car(no);
      return el('th', { class: 'dc-head', style: `--team:${colourOf(no)}` }, [
        el('span', { class: 'dc-who' }, [
          f1Face(ss, c.name, 'sm round'),
          // (Four abreast, the code: four surnames don't fit a phone.) A tap on the face or the name opens the driver; × takes them off.
          picks.length > 3 ? f1NameTap(ss, c, c.tla || f1Sur(c), 'dc-name') : fitName(f1NameTap(ss, c, f1Whole(c.name), 'dc-name'), f1Whole(c.name), f1Sur(c)),
          picks.length < 2 ? null : el('button', { type: 'button', class: 'dc-x', 'aria-label': en ? `Remove ${f1Shown(c.name)}` : `移除 ${f1Shown(c.name)}`, text: '×', onclick: () => setPicks(picks.filter(x => x !== no)) })
        ])
      ]);
    })]);
    const row = (label, cells, cls = '') => el('tr', { class: cls }, [el('th', { class: 'dc-label', text: label }), ...cells]);
    const rows = [];
    const out = c => c.retired || c.stopped;
    rows.push(row(over ? (en ? 'Finished' : '名次') : en ? 'Place' : '名次', picks.map(no => cell(out(car(no)) ? (en ? 'Out' : '退賽') : `P${car(no).pos}`, 'dc-big'))));
    // (A red flag: every car waiting in the pit lane in order, no gap between them,
    // none closed a lap; the restart, standing, wipes them. Jay 2026-11-03.)
    const held = race && !over && flagNow(b)?.kind === 'red';
    if (race) {
      rows.push(row(en ? 'Gap' : '差距', picks.map((no, i) => {
        if (!i || held) return cell('—', 'muted');
        const g = gapNow(car(no));
        return cell(g == null ? (/L/.test(car(no).gap || '') ? car(no).gap : '—') : `+${g.toFixed(1)}`, 'dc-big');
      })));
      if (!over && !held && rest.length) {
        // Closing (green, ▲) or losing (red, ▼) a lap, over the last five; when it would meet.
        const neutral = new Set(neutralLaps(b.control || [], b.lap?.now || 0).flatMap(p => Array.from({ length: p.to - p.from + 2 }, (_, k) => p.from + k)));
        const rates = Object.fromEntries(rest.map(c => [c.no, closingRate(gaps[c.no], new Set([...pitsOf(a.no), ...pitsOf(c.no)]), 5, neutral)]));
        rows.push(row(en ? 'A lap' : '每圈', picks.map((no, i) => {
          const r = i ? rates[no] : null;
          if (r == null) return cell(i ? '—' : '', 'muted');
          return Math.abs(r) < 0.05 ? cell(en ? 'level' : '持平', 'muted') : cell(`${r > 0 ? '▲' : '▼'}${Math.abs(r).toFixed(2)}`, r > 0 ? 'good' : 'bad');
        })));
        const meets = rest.map(c => {
          const r = rates[c.no];
          const g = gapNow(c);
          return r > 0.05 && g != null ? Math.ceil((g - 0.5) / r) : 0;
        });
        if (meets.some(Boolean)) rows.push(row(en ? 'Catches' : '追上', picks.map((no, i) => (i && meets[i - 1] ? cell(meets[i - 1] <= lapsLeft ? (en ? `~${meets[i - 1]} laps` : `約 ${meets[i - 1]} 圈`) : en ? 'after flag' : '來不及', meets[i - 1] <= lapsLeft ? 'good' : 'muted') : cell('', 'muted')))));
      } else if (over && rest.length) {
        const avgDiff = c => {
          const pits = new Set([...pitsOf(a.no), ...pitsOf(c.no)]);
          const both = (laps[c.no] || []).map(x => [x, timeOf(a.no, x[0])]).filter(([x, y]) => y && x[1] && y[1] && !pits.has(x[0]));
          return both.length >= 3 ? both.reduce((n, [x, y]) => n + (x[1] - y[1]), 0) / both.length / 1000 : null;
        };
        rows.push(row(en ? 'A lap' : '每圈', picks.map((no, i) => {
          const d = i ? avgDiff(car(no)) : null;
          return d == null ? cell(i ? '—' : '', 'muted') : cell(`${d > 0 ? '+' : '−'}${Math.abs(d).toFixed(2)}`, d > 0 ? 'bad' : 'good');
        })));
      }
    } else if (quali && picks.some(no => car(no).parts?.some(Boolean))) {
      // Each part's time (purple the part's best, green the quickest of
      // them), then the gap where it was decided: the last part both ran (the
      // best lap alone put P4 ahead of P2, theirs in an earlier part).
      const partOf = c => [2, 1, 0].find(i => lapMs(c.parts?.[i])) ?? -1;
      const fastestIn = [0, 1, 2].map(i => Math.min(...cars.map(c => lapMs(c.parts?.[i]) || Infinity)));
      for (const i of [0, 1, 2]) {
        const ts = picks.map(no => lapMs(car(no).parts?.[i]));
        if (!ts.some(Boolean)) continue;
        const top = Math.min(...ts.filter(Boolean));
        rows.push(row(`${ss.abbr === 'Qual' ? 'Q' : 'SQ'}${i + 1}`, picks.map((no, k) => cell(ts[k] ? fmtLap(ts[k]) : '—', !ts[k] ? 'muted' : ts[k] === fastestIn[i] ? 'best' : picks.length > 1 && ts[k] === top ? 'quick' : ''))));
      }
      rows.push(row(en ? 'Gap' : '差距', picks.map((no, i) => {
        const at = Math.min(partOf(a), partOf(car(no)));
        const d = i && at >= 0 ? (lapMs(car(no).parts[at]) - lapMs(a.parts[at])) / 1000 : null;
        return cell(d == null ? (i ? '—' : '') : `${d < 0 ? '−' : '+'}${Math.abs(d).toFixed(3)}`, 'muted');
      })));
    } else {
      rows.push(row(en ? 'Best' : '最快圈', picks.map(no => cell(car(no).best || '—', 'dc-big'))));
      rows.push(row(en ? 'Gap' : '差距', picks.map((no, i) => {
        const d = i && lapMs(car(no).best) && lapMs(a.best) ? (lapMs(car(no).best) - lapMs(a.best)) / 1000 : null;
        return cell(d == null ? (i ? '—' : '') : `+${d.toFixed(3)}`, 'muted');
      })));
    }
    if (!over) rows.push(row(en ? 'Tyre' : '輪胎', picks.map(no => {
      const c = car(no);
      return el('td', { class: 'dc-tyre' }, [el('span', {}, [tyreIcon(c.tyre), el('small', { class: 'num', text: c.tyreLaps ? `${c.tyreLaps}${en ? 'L' : '圈'}` : '' })])]);
    })));
    if (race) rows.push(row(en ? 'Stops' : '進站', picks.map(no => {
      const s = stops[no] || [];
      const n = Math.max(car(no).pits || 0, s.length);
      const lastStop = s.at(-1);
      return el('td', { class: 'num' }, [el('span', { class: 'dc-two' }, [el('span', { text: String(n) }), lastStop?.[1] ? el('small', { text: `${lastStop[1].toFixed(1)}${en ? 's' : '秒'}` }) : null])]);
    })));
    else rows.push(row(en ? 'Timed laps' : '計時圈', picks.map(no => cell(`${timed[no].length} / ${car(no).laps || 0}`))));
    const lastOf = no => (laps[no] || []).filter(x => x[1] > 0).at(-1);
    const bestOf = no => Math.min(...(laps[no] || []).filter(x => x[1] > 0).map(x => x[1]));
    const lastMs = picks.map(no => (!over && lapMs(car(no).last)) || lastOf(no)?.[1] || 0);
    const quick = Math.min(...lastMs.filter(Boolean));
    if (!over) rows.push(row(en ? 'Last lap' : '上一圈', picks.map((no, i) => cell(lastMs[i] ? fmtLap(lastMs[i]) : '—', picks.length > 1 && lastMs[i] === quick ? 'quick' : ''))));
    const paces = picks.map(no => recentPace(laps[no] || [], pitsOf(no)));
    const quickest = Math.min(...paces.filter(Boolean));
    if (race && paces.some(Boolean)) rows.push(row(over ? (en ? 'Last 5 avg' : '最後 5 圈') : en ? 'Last 5 avg' : '近 5 圈', picks.map((no, i) => cell(paces[i] ? fmtLap(paces[i]) : '—', picks.length > 1 && paces[i] === quickest ? 'quick' : ''))));
    const bests = picks.map(no => lapMs(car(no).pb?.v) || (Number.isFinite(bestOf(no)) ? bestOf(no) : 0));
    const bestest = Math.min(...bests.filter(Boolean));
    if (race) rows.push(row(en ? 'Best lap' : '最快圈', picks.map((no, i) => cell(bests[i] ? fmtLap(bests[i]) : '—', bests[i] && bests[i] === bestest ? 'best' : ''))));
    // Who is quicker where: each one's best in each sector (purple the
    // session's best, green the quickest of them), then their lap so far,
    // mini-sector by mini-sector in F1's own colours (purple the session's
    // best, green their own, yellow neither, the rest of the lap still grey).
    for (const i of [0, 1, 2]) {
      const ts = picks.map(no => lapMs(car(no).sectors?.[i]?.v));
      if (!ts.some(Boolean)) continue;
      const top = Math.min(...ts.filter(Boolean));
      rows.push(row(en ? `S${i + 1} best` : `S${i + 1} 最佳`, picks.map((no, k) => cell(ts[k] ? (ts[k] / 1000).toFixed(3) : '—', !ts[k] ? 'muted' : car(no).sectors[i].p === 1 ? 'best' : picks.length > 1 && ts[k] === top ? 'quick' : ''))));
    }
    // The best sectors put together: the lap each had in them.
    if (!race) {
      const ideal = picks.map(no => {
        const t = [0, 1, 2].map(i => lapMs(car(no).sectors?.[i]?.v));
        return t.every(Boolean) ? t.reduce((x, y) => x + y, 0) : 0;
      });
      const top = Math.min(...ideal.filter(Boolean));
      if (ideal.some(Boolean)) rows.push(row(en ? 'Ideal lap' : '理論最快', picks.map((no, k) => cell(ideal[k] ? fmtLap(ideal[k]) : '—', picks.length > 1 && ideal[k] === top ? 'quick' : ''))));
    }
    const table = el('table', { class: `dc-table n${picks.length}` }, [el('thead', {}, [head]), el('tbody', {}, rows)]);

    // The chart.
    const modes = [...(race && rest.length ? [['gap', en ? 'Gap' : '差距']] : []), ['time', en ? 'Lap times' : '圈速'], ...(race && Object.keys(places).length ? [['place', en ? 'Places' : '名次']] : [])];
    const mode = modes.some(([k]) => k === f1LapMode) ? f1LapMode : modes[0][0];
    const series = mode === 'gap'
      ? rest.map(c => ({ no: c.no, c, pts: gaps[c.no] }))
      : mode === 'place'
        ? picks.map(no => ({ no, c: car(no), pts: (places[no] || []).map((p, lap) => [lap, p]).filter(([, p]) => p > 0) }))
        : race
          ? picks.map(no => ({ no, c: car(no), pts: (laps[no] || []).filter(x => x[1] > 0).map(x => [x[0], x[1]]) }))
          : picks.map(no => ({ no, c: car(no), pts: timed[no].map((x, k) => Object.assign([k + 1, x[1]], { gone: x.gone })) }));
    const all = series.flatMap(s => s.pts);
    let chart = el('p', { class: 'muted small fs-empty', text: en ? 'Laps show here as they are run.' : '跑完的圈會出現在這裡' });
    if (all.length) {
      const W = 340, H = 190, L0 = 44, R0 = 8, T0 = 10, B0 = 20;
      const lapLo = Math.min(...all.map(p => p[0]));
      const lapHi = Math.max(lapLo + 1, ...all.map(p => p[0]));
      const X = lap => L0 + ((lap - lapLo) / (lapHi - lapLo)) * (W - L0 - R0);
      // Better is up in every view (the owner, 2026-10-11): quicker laps, a
      // smaller gap (the first of them along the top line), a higher place.
      // A lap that isn't the race's run (a stop's in- and out-lap, a lap
      // behind the safety car) doesn't set the range: one pit lap 30 s down
      // squeezed every other lap into a strip. Off the range, the line breaks there.
      // (A qualifying's or a practice's timed laps: none of that.) The
      // first lap neither, from the grid (Austin 2026's alone at the bottom).
      const neutral = race ? neutralLaps(b.control || [], b.lap?.now || lapHi) : [];
      const odd = (no, lap) => race && mode !== 'place' && ((mode === 'time' && lap === 1) || pitsOf(no).has(lap) || pitsOf(no).has(lap - 1) || neutral.some(p => lap >= p.from && lap <= p.to + 1));
      const usual = series.flatMap(sr => sr.pts.filter(p => !odd(sr.no, p[0])));
      // (The gap is one line through it all, stops and the safety car too:
      // broken there, Singapore's read as broken, the owner 2026-10-26; a
      // stop's jump is the race, its ring says why.)
      const whole = mode !== 'time' || !race;
      const ranged = whole || !usual.length ? all : usual;
      let top, bottom, label, ticks, pad = 0;
      if (mode === 'gap') {
        const vs = ranged.map(p => p[1]);
        const [lo, hi] = [Math.min(...vs), Math.max(...vs)];
        // (The first of them's line along the top only while they're near it:
        // 16 s back, the lines sat in the bottom third under an empty top.)
        pad = Math.max(0.5, (hi - lo) * 0.15);
        top = lo > 3 ? lo - pad : Math.min(0, lo);
        bottom = Math.max(top + 1, hi + pad);
        label = v => (Math.abs(v) < 0.05 ? a.tla : `${v > 0 ? '+' : ''}${v.toFixed(Math.abs(bottom - top) < 5 ? 1 : 0)}`);
        ticks = top > 0 ? [top + pad, (top + bottom) / 2, bottom - pad] : [...new Set([top, 0, (top + bottom) / 2, bottom])];
      } else if (mode === 'place') {
        top = Math.max(0.5, Math.min(...all.map(p => p[1])) - 0.5);
        bottom = Math.max(...all.map(p => p[1])) + 0.5;
        label = v => `P${Math.round(v)}`;
        const first = Math.ceil(top), last = Math.floor(bottom);
        ticks = [...new Set([first, Math.round((first + last) / 2), last])];
      } else {
        // Racing laps set the range: a pit lap or one behind the safety car
        // runs off the bottom. A qualifying's or a practice's timed laps are
        // already only its running (pushLaps): every one in (a 6% cap sat
        // Austin 2026's Friday long runs flat along the bottom).
        const best = Math.min(...ranged.map(p => p[1]));
        const cap = race ? best * 1.06 : Infinity;
        top = best - 300;
        bottom = Math.max(top + 1000, Math.min(cap, Math.max(...ranged.map(p => p[1]).filter(v => v <= cap))) + 300);
        const t = lapTicks(top, bottom);
        label = v => fmtLap(v).replace(/\.(\d)\d\d$/, t.tenths ? '.$1' : '');
        ticks = t.ticks;
      }
      const Y = v => T0 + ((Math.min(Math.max(v, top), bottom) - top) / (bottom - top)) * (H - T0 - B0);
      const inRange = v => v >= top - (bottom - top) * 0.04 && v <= bottom + (bottom - top) * 0.04;
      // Places: lines on one row side by side, a hair apart (four cars a lap at P1 and P2 read as one line).
      const nudge = k => (mode === 'place' ? (k - (series.length - 1) / 2) * 2.4 : 0);
      const shade = neutral
        .filter(p => p.to >= lapLo && p.from <= lapHi)
        .map(p => `<rect class="lc-sc ${p.kind}" x="${X(Math.max(lapLo, p.from - 0.5)).toFixed(1)}" y="${T0}" width="${Math.max(3, X(Math.min(lapHi, p.to + 0.5)) - X(Math.max(lapLo, p.from - 0.5))).toFixed(1)}" height="${H - T0 - B0}"/><text class="lc-sc-t" x="${(X(Math.max(lapLo, p.from - 0.5)) + 3).toFixed(1)}" y="${H - B0 - 4}">${p.kind === 'sc' ? 'SC' : 'VSC'}</text>`)
        .join('');
      const grid = ticks.map(v => `<line class="lc-grid${mode === 'gap' && v === 0 ? ' zero' : ''}" x1="${L0}" x2="${W - R0}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}"/><text class="lc-y" x="${L0 - 6}" y="${(Y(v) + 3.5).toFixed(1)}">${label(v)}</text>`).join('');
      // (A few timed laps: each one numbered.)
      const step = lapHi - lapLo <= 8 ? 1 : Math.max(1, Math.ceil((lapHi - lapLo) / 5 / 5) * 5);
      const xsLaps = [lapLo, ...Array.from({ length: 9 }, (_, k) => Math.ceil(lapLo / step) * step + k * step).filter(l => l > lapLo + step / 2 && l < lapHi - step / 2), lapHi];
      const xt = xsLaps.map(l => `<text class="lc-x" x="${X(l).toFixed(1)}" y="${H - 5}">${l}</text>`).join('');
      const lines = series.map((s, k) => {
        const col = colourOf(s.no);
        const pits = race ? pitsOf(s.no) : new Set();
        const xy = p => `${X(p[0]).toFixed(1)},${(Y(p[1]) + nudge(k)).toFixed(1)}`;
        // Runs of laps drawn as lines: on across a few laps not had (the log
        // missed them). Lap times: one line, on over a lap off the range (a
        // stop's, the safety car's: left out, its ring or shading says why;
        // broken there, Austin 2026's read as broken, the owner 2026-10-26).
        const runs = [];
        let prev = null;
        for (const p of s.pts) {
          if (!whole && (!inRange(p[1]) || odd(s.no, p[0]))) continue;
          if (prev && (p[0] - prev[0] <= 3 || mode === 'time')) runs.at(-1).push(p);
          else runs.push([p]);
          prev = p;
        }
        const d = runs.filter(r => r.length > 1).map(r => r.map((p, i) => `${i ? 'L' : 'M'}${xy(p)}`).join('')).join('');
        // A lap alone as a dot (a line through one point draws nothing).
        const lone = runs.filter(r => r.length === 1).map(([p]) => `<circle cx="${X(p[0]).toFixed(1)}" cy="${(Y(p[1]) + nudge(k)).toFixed(1)}" r="2.2" style="fill:${col}"/>`).join('');
        // A stop marked where it's drawn, or (its lap off the range) on the last lap drawn before it.
        const drawn = runs.flat();
        const dots = [...pits]
          .map(lap => drawn.find(p => p[0] === lap) || [...drawn].reverse().find(p => p[0] < lap && lap - p[0] <= 3))
          .filter(Boolean)
          .map(p => `<circle class="lc-pit" cx="${X(p[0]).toFixed(1)}" cy="${(Y(p[1]) + nudge(k)).toFixed(1)}" r="3.2" style="stroke:${col}"/>`)
          .join('');
        // (Timed laps: a ring on each one's best.)
        const pb = race ? null : s.pts.filter(p => !p.gone).reduce((x, p) => (!x || p[1] < x[1] ? p : x), null);
        const ring = pb ? `<circle class="lc-pit" cx="${X(pb[0]).toFixed(1)}" cy="${Y(pb[1]).toFixed(1)}" r="3.2" style="stroke:${col}"/>` : '';
        return `<path class="lc-line${dashed(s.no) ? ' dash' : ''}" d="${d}" style="stroke:${col}"/>${lone}${dots}${ring}`;
      }).join('');
      // A finger (or a mouse) on it reads every line at that lap, as every chart here: the chips above say each one's number, a rule and a dot on each line mark it.
      const laps = Array.from({ length: lapHi - lapLo + 1 }, (_, k) => lapLo + k);
      const xs = laps.map(l => X(l) / W);
      const valueText = v => (v == null ? '—' : mode === 'gap' ? `+${Math.max(0, v).toFixed(1)}`.replace('+-', '−') : mode === 'place' ? `P${v}` : fmtLap(v));
      const chipVal = series.map(() => el('strong', { class: 'num' }));
      // (A key of one to four in a grid: one or two a row, three or four in two columns, never wrapped
      // one alone under three: Jay 12-06.)
      const chips = el('div', { class: `rc-chips lc-chips n${Math.min(4, series.length)}` }, series.map((sr, k) => el('span', { class: 'rc-chip lc-chip' }, [
        el('span', { class: 'lc-key-line', 'aria-hidden': 'true', html: `<svg viewBox="0 0 22 6"><line x1="1" y1="3" x2="21" y2="3" class="lc-line${dashed(sr.no) ? ' dash' : ''}" style="stroke:${colourOf(sr.no)}"/></svg>` }),
        f1Face(ss, sr.c.name),
        f1NameTap(ss, sr.c, series.length > 2 ? sr.c.tla || f1Sur(sr.c) : f1Sur(sr.c), 'rc-key-name'),
        chipVal[k]
      ])));
      const at = el('small', { class: 'wp-at' });
      const rule = el('span', { class: 'wp-rule', hidden: true });
      const marks = series.map(sr => el('span', { class: 'wp-dot', hidden: true, style: `background:${colourOf(sr.no)}` }));
      const show = i => {
        const lap = i == null ? null : laps[i];
        series.forEach((sr, k) => {
          // (Untouched: the latest lap of a race, each one's best of the timed laps.)
          const p = lap == null ? (race ? sr.pts.at(-1) : sr.pts.filter(q => !q.gone).reduce((x, q) => (!x || q[1] < x[1] ? q : x), null)) : sr.pts.find(x => x[0] === lap);
          chipVal[k].textContent = valueText(p?.[1]);
          marks[k].hidden = lap == null || !p || !inRange(p[1]) || odd(sr.no, p[0]);
          if (p && lap != null) Object.assign(marks[k].style, { left: `${(X(p[0]) / W) * 100}%`, top: `${((Y(p[1]) + nudge(k)) / H) * 100}%` });
        });
        const under = lap != null && neutral.find(p => lap >= p.from && lap <= p.to);
        if (!race) at.textContent = lap == null ? (en ? 'Each one\'s best' : '各自最快') : en ? `Timed lap ${lap}` : `第 ${lap} 個計時圈`;
        else at.textContent = lap == null ? `${en ? `Lap ${series[0]?.pts.at(-1)?.[0] ?? lapHi}` : `第 ${series[0]?.pts.at(-1)?.[0] ?? lapHi} 圈`}` : `${en ? `Lap ${lap}` : `第 ${lap} 圈`}${pitsAt(lap)}${under ? ` · ${under.kind === 'sc' ? (en ? 'Safety car' : '安全車') : en ? 'VSC' : '虛擬安全車'}` : ''}`;
        at.classList.toggle('on', lap != null);
        rule.hidden = lap == null;
        if (lap != null) rule.style.left = `${xs[i] * 100}%`;
      };
      // (Who stopped on that lap, said beside it.)
      const pitsAt = lap => {
        if (!race) return '';
        const who = series.filter(sr => pitsOf(sr.no).has(lap)).map(sr => sr.c.tla || f1Sur(sr.c));
        return who.length ? ` · ${who.join(en ? ', ' : '、')} ${en ? 'pit' : '進站'}` : '';
      };
      const plot = scrubPlot(xs, show, [el('div', { class: 'lc-box', html: `<svg viewBox="0 0 ${W} ${H}" class="lc-svg" aria-hidden="true">${shade}${grid}${xt}${lines}</svg>` }), rule, ...marks]);
      show();
      const note = mode === 'gap' ? (top > 0 ? (en ? `Seconds behind ${f1Sur(a)}; up: closer. ○ a stop.` : `落後 ${f1Sur(a)} 秒數 · 越高越接近 · ○ 進站`) : en ? `Up: closer to ${f1Sur(a)} (the dashes). ○ a stop.` : `越高越接近 ${f1Sur(a)}（虛線）· ○ 進站`) : mode === 'place' ? (en ? 'Each lap\'s place, from the start. ○ a stop.' : '每圈名次，從起跑開始 · ○ 進站') : !race ? (en ? 'Timed laps only, the first of each side by side. Up: quicker. ○ each one\'s best.' : '只算計時圈，依各自第幾個對齊 · 越高越快 · ○ 最快圈') : en ? 'Up: quicker. ○ a stop.' : '越高越快 · ○ 進站';
      chart = el('div', { class: 'lc-chart' }, [chips, at, plot, el('p', { class: 'muted small lc-key-note', text: note })]);
    }
    const pick = modes.length > 1 ? segmented(modes, mode, v => ((f1LapMode = v), draw()), 'lc-modes') : null;

    // The last laps side by side. Live: the last 5. Over: every lap, the latest 10 first and the rest a tap away.
    // (A qualifying's or a practice's: the timed laps, the n-th of each.)
    const allNos = race
      ? [...new Set(picks.flatMap(no => (laps[no] || []).filter(x => x[1] > 0).map(x => x[0])))].sort((x, y) => y - x)
      : Array.from({ length: Math.max(0, ...picks.map(no => timed[no].length)) }, (_, k) => k + 1).reverse();
    const lapAt = (no, l) => (race ? timeOf(no, l) : timed[no][l - 1]);
    const pitAt = (no, l) => race && pitsOf(no).has(l);
    const opened = f1AllLaps.has(ss.start);
    const lapNos = over ? (opened ? allNos : allNos.slice(0, 10)) : allNos.slice(0, 5);
    const lapTable = lapNos.length
      ? el('table', { class: `dc-table dc-laps n${picks.length}` }, [
          el('thead', {}, [el('tr', {}, [el('th', { class: 'dc-label', text: race ? (en ? 'Lap' : '圈') : '#' }), ...picks.map(no => el('th', { class: 'dc-colour', style: `--team:${colourOf(no)}` }, [el('span', { class: 'dc-code' }, [f1Face(ss, car(no).name), f1NameTap(ss, car(no), car(no).tla || f1Sur(car(no)))])]))])]),
          el('tbody', {}, lapNos.map(l => {
            const ts = picks.map(no => lapAt(no, l));
            // Green: the quickest of two or more on the row (one alone beats nobody; a deleted time, struck out, never).
            const fair = ts.filter(x => x?.[1] && !x.gone);
            const best = fair.length > 1 ? Math.min(...fair.map(x => x[1])) : null;
            return el('tr', {}, [
              el('th', { class: 'dc-label num', text: String(l) }),
              ...ts.map((x, i) => cell(x?.[1] ? `${fmtLap(x[1])}${pitAt(picks[i], l) ? ' P' : ''}` : '—', [x?.[1] && !x.gone && x[1] === best ? 'quick' : '', x?.gone ? 'gone' : '', pitAt(picks[i], l) ? 'pit' : ''].filter(Boolean).join(' ')))
            ]);
          }))
        ])
      : null;
    const more = over && allNos.length > lapNos.length ? moreToggle({ more: race ? (en ? `All ${allNos.length} laps` : `顯示全部 ${allNos.length} 圈`) : en ? `All ${allNos.length}` : `顯示全部 ${allNos.length} 個`, less: null, onToggle: () => (f1AllLaps.add(ss.start), draw()) }) : null;
    keptCard(en ? 'Compare' : '車手比較', [picker, map, table, pick, chart, lapTable ? el('p', { class: 'dc-sub', text: !race ? (en ? 'Timed laps' : '計時圈') : over ? (en ? 'Lap by lap' : '每圈圈速') : en ? 'Last 5 laps' : '最近 5 圈' }) : null, lapTable, more], toggle);
  };
  // (Drawn again when 數據 is shown: built behind 成績, its laps came while it wasn't on the page.)
  box.__redraw = draw;
  draw();
  return box;
}

// The championship as things stand, a race or a sprint on: the table
// before it (ESPN's: the weekend's sprint in, this race not) with the
// points each car takes from its place now, drivers or teams; who moves
// up or down, the points each takes, the lead at the top. While it runs,
// and over until ESPN's own table has it in (it'd count twice after).
let f1TableView = 'drivers';
let f1TableLast = null;
const f1TableAll = new Set();
function f1LiveTable(b, ss) {
  const en = L() === 'en';
  const box = el('div', { 'data-table': ss.start });
  const over = feedOver(b);
  const draw = groups => {
    const [drivers, teams] = [groups?.[0]?.rows || [], groups?.[1]?.rows || []];
    if (!drivers.length) return put(box);
    const cars = b.cars.filter(c => c.name);
    const carOf = r => cars.find(c => fold(c.name) === fold(r.en || r.name)) || cars.find(c => surname(c.name) === surname(r.en || r.name));
    const gain = c => pointsFor(ss.abbr, c.pos, c.retired || c.stopped);
    const teamOf = name => f1Constructor(name).name;
    // Counted in the table (any race over a while): the championship just
    // after this weekend, from its own column (the tab stood empty for every
    // past race, 2026-10-26); its column not found, nothing.
    const settled = over && counted(groups[0]);
    const after = (group, key, pointsAt = null) => {
      const s = standingAfter(group, roundOf(group, b.meeting || '')?.key, pointsAt);
      return s && asItStands(s.map(r => ({ ...r, key: key(r), pts: r.before })), new Map(s.map(r => [key(r), r.add])));
    };
    let dRows;
    let tRows;
    if (settled) {
      dRows = after(groups[0], r => r.id);
      // (A team's points each weekend from its drivers', by the car each drove here: ESPN's teams' own columns can be wrong.)
      const tAt = teamsAt(groups[0], d => (carOf(d)?.team ? teamOf(carOf(d).team) : null));
      const tKey = r => teamOf(r.en || r.name);
      tRows = (groups[1] && after(groups[1], tKey, (r, k) => tAt(k, tKey(r), r))) || [];
      if (!dRows) return put(box);
    } else {
      dRows = asItStands(drivers.map(r => ({ ...r, key: r.id, pts: r.stats?.PTS, rank: r.stats?.RK })), new Map(drivers.map(r => [r.id, carOf(r) ? gain(carOf(r)) : 0])));
      const tGain = new Map();
      for (const c of cars) tGain.set(teamOf(c.team), (tGain.get(teamOf(c.team)) || 0) + gain(c));
      tRows = asItStands(teams.map(r => ({ ...r, key: teamOf(r.en || r.name), pts: r.stats?.PTS, rank: r.stats?.RK })), tGain);
    }
    const view = f1TableView === 'teams' && tRows.length ? 'teams' : 'drivers';
    const list = view === 'teams' ? tRows : dRows;
    const all = f1TableAll.has(ss.start);
    const shown = all || list.length <= 12 ? list : list.slice(0, 10);
    const [first, second] = list;
    const who = first ? (view === 'teams' ? f1Constructor(first.en || first.name)[en ? 'name' : 'zh'] : f1Sur({ name: first.en || first.name })) : '';
    // The title, once these points settle it (Jay 2026-11-09: Mercedes'
    // after Brazil went unsaid): the weekends still to run after this one
    // (this race on, it's counted as run), only for the season's latest.
    const won = (() => {
      const left = ctx.racesLeft?.('f1');
      if (!left || !first || !second || !latest(groups[0])) return null;
      const run = !over && ss.abbr === 'Race' ? { ...left, races: Math.max(0, left.races - 1), list: left.list.slice(1) } : !over && ss.abbr === 'SR' ? { ...left, sprints: Math.max(0, left.sprints - 1) } : left;
      const g = { rows: list.map(r => ({ ...r, id: r.key, stats: { ...r.stats, PTS: String(r.total) } })) };
      return standingsRace(g, 'racing', { left: run, team: view === 'teams' })?.title?.done ? run : null;
    })();
    const leadText = first && second ? (en ? `${who} lead${view === 'teams' ? '' : 's'} by ${first.total - second.total}` : `${who} 領先 ${first.total - second.total} 分`) : '';
    const lead = won ? (en ? `${who} ${!over ? 'would clinch the title' : won.races ? 'have clinched the title' : 'are champions'} · ${leadText.replace(`${who} `, '')}` : `${who} ${!over ? '將封王' : won.races ? '提前封王' : '奪冠'} · ${leadText.replace(`${who} `, '')}`) : leadText;
    const rows = shown.map(r => {
      const moved = r.was - r.now;
      const c = view === 'drivers' ? carOf(r) : null;
      const team = view === 'teams' ? f1Constructor(r.en || r.name) : null;
      return el('li', { style: `--team:${view === 'teams' ? team.color : c?.colour || f1Driver(r.en || r.name).color || 'transparent'}` }, [
        el('span', { class: 'pos num', text: String(r.now) }),
        el('small', { class: `num st-move${moved > 0 ? ' up' : moved < 0 ? ' down' : ''}`, text: moved > 0 ? `▲${moved}` : moved < 0 ? `▼${-moved}` : '' }),
        view === 'teams'
          ? el('button', { type: 'button', class: 'fs-who link', onclick: () => openConstructor({ id: r.id || '', name: team.name, en: team.name }) }, [constructorBadge(team.name, 'xs'), el('span', { class: 'fs-name', text: en ? team.name : team.zh })])
          : el('span', { class: 'fs-who' }, [f1Face(ss, r.en || r.name), fitName(f1NameTap(ss, { name: r.en || r.name }, '', 'fs-name'), f1Whole(r.en || r.name), f1Sur({ name: r.en || r.name }))]),
        el('small', { class: `num st-add${r.add ? '' : ' none'}`, text: r.add ? `+${r.add}` : '' }),
        el('strong', { class: 'num st-total', text: String(r.total) })
      ]);
    });
    const pick = tRows.length ? segmented([['drivers', en ? 'Drivers' : '車手'], ['teams', en ? 'Teams' : '車隊']], view, v => ((f1TableView = v), draw(groups)), 'st-modes') : null;
    // (Ten teams and an eleventh: all of them, no button for one more row.)
    const more = list.length > 12 ? moreToggle({ more: en ? `All ${list.length}` : `全部 ${list.length} ${view === 'teams' ? '隊' : '位'}`, less: en ? 'Top 10' : '只看前 10', open: all, onToggle: () => (all ? f1TableAll.delete(ss.start) : f1TableAll.add(ss.start), draw(groups)) }) : null;
    const what = ss.abbr === 'SR' ? (en ? 'sprint' : '衝刺賽') : en ? 'race' : '正賽';
    const key = settled ? (en ? 'Just after this weekend. ▲▼ places moved; + its points.' : '本站結束時 · ▲▼ 名次變化 · + 本站得分') : over ? (en ? `▲▼ places moved; + points from this ${what}.` : `▲▼ 名次變化 · + 本場得分`) : en ? `If the ${what} ended now. ▲▼ places moved; + points from this ${what}.` : `假如${what}現在結束 · ▲▼ 名次變化 · + 本場得分`;
    put(box, card(over ? (en ? 'Championship' : '積分榜') : en ? 'Championship, as it stands' : '即時積分榜', el('div', { class: 'lc' }, [pick, lead ? el('p', { class: `st-lead${won ? ' won' : ''}`, text: lead }) : null, el('ol', { class: 'fs-rows st-rows' }, rows), more, el('p', { class: 'muted small lc-key-note', text: key })]), { sub: over ? null : el('span', { class: 'live-dot-text', text: en ? 'Live' : '即時' }) }));
  };
  // Over, until ESPN's table has it in (title.mjs roundCounted, the rule the
  // 賽事 table's count goes by; a race in only past a sprint's 36 points,
  // which a weekend with no sprint passes too once its race is in).
  // (Only the latest: an older race's 數據 put its points on today's table,
  // its column not found, 2026-10-12. Its round found and not yet in, and
  // the race in the last two days, or nothing.)
  // (This weekend the table's last counted one: no later weekend in yet.)
  const latest = group => {
    const keys = (group?.rounds || []).map(r => r.key);
    const i = keys.indexOf(roundOf(group, b.meeting || '')?.key);
    return i >= 0 && !keys.slice(i + 1).some(k => group.rows.some(r => /\d/.test(String(r.stats?.[k] ?? ''))));
  };
  const counted = group => !roundOf(group, b.meeting || '') || Date.now() - Date.parse(ss.start) > 2 * 86_400_000 || roundCounted(group, b.meeting || '', ss.abbr, true);
  // (Drawn at once from the last table: the board is drawn again every 5 seconds.)
  if (f1TableLast) draw(f1TableLast);
  standings('f1')
    .then(g => {
      const fresh = g !== f1TableLast;
      f1TableLast = g;
      if (fresh || !box.childNodes.length) draw(g);
    })
    .catch(() => {});
  return box;
}

// A practice, as the teams read one: each car's long run (its race
// simulation, lib/f1.mjs practicePace) ranked by its average lap, with the
// tyre, how many laps and how much it fell away; and the best lap each car
// set on each compound (its short runs). From each car's laps
// (lapsFor) and its stints; live, again as the laps come.
function f1PracticePace(b, ss) {
  const en = L() === 'en';
  const over = feedOver(b);
  const box = el('div', { 'data-pace': ss.start });
  const draw = () => {
    const { laps } = lapsFor(b, ss, over, () => box.isConnected && draw());
    const cars = b.cars.filter(c => c.name && c.stints?.length);
    const paced = cars.map(c => ({ c, p: practicePace(laps[c.no] || [], c.stints, b.deleted?.[c.no] || []) }));
    const runs = paced.filter(x => x.p.long).sort((x, y) => x.p.long.avg - y.p.long.avg);
    const cards = [];
    if (runs.length) {
      const top = runs[0].p.long.avg;
      cards.push(card(en ? 'Long runs' : '長距離模擬', el('ol', { class: 'fs-rows pp-rows' }, runs.map(({ c, p }, i) => {
        const r = p.long;
        return el('li', { style: c.colour ? `--team:${c.colour}` : null }, [
          el('span', { class: 'pos num', text: String(i + 1) }),
          el('span', { class: 'fs-who' }, [f1Face(ss, c.name), fitName(f1NameTap(ss, c, '', 'fs-name'), f1Whole(c.name), f1Sur(c))]),
          r.c ? tyreIcon(r.c) : el('span', { class: 'tyre none', 'aria-hidden': 'true' }),
          el('span', { class: 'pp-val' }, [el('strong', { class: 'num', text: fmtLap(r.avg) }), el('small', { class: 'num', text: [i ? `+${((r.avg - top) / 1000).toFixed(3)}` : '', `${r.laps}${en ? ' laps' : ' 圈'}`, Math.abs(r.fade) >= 30 ? `${r.fade > 0 ? '+' : '−'}${(Math.abs(r.fade) / 1000).toFixed(2)}${en ? '/lap' : '/圈'}` : ''].filter(Boolean).join(' · ') })])
        ]);
      })), { sub: en ? `average lap, ${MIN_RUN}+ laps in a row on one set` : `同一套胎連續 ${MIN_RUN} 圈以上的平均圈速` }));
    }
    // Best lap on each compound run.
    const kinds = Object.keys(TYRE).filter(k => paced.some(x => x.p.best[k]));
    if (kinds.length) {
      const fastest = Object.fromEntries(kinds.map(k => [k, Math.min(...paced.map(x => x.p.best[k]?.ms || Infinity))]));
      const rows = paced.filter(x => kinds.some(k => x.p.best[k])).sort((x, y) => Math.min(...kinds.map(k => x.p.best[k]?.ms || Infinity)) - Math.min(...kinds.map(k => y.p.best[k]?.ms || Infinity)));
      // (A row as the long runs': the place, the face and name; each tyre's
      // time in a column of its own width under its tyre, a dash where the
      // car didn't run it. Jay 11-21: the names and times spread over the
      // card with holes between, the tyres not over their columns, "messy".)
      cards.push(card(en ? 'Best lap on each tyre' : '各配方最快圈', el('table', { class: 'fs-table pp-best' }, [
        el('thead', {}, [el('tr', {}, [el('th', { class: 'pos' }), el('th', { class: 'n' }), ...kinds.map(k => el('th', { class: 'pp-k' }, [tyreIcon(k)]))])]),
        el('tbody', {}, rows.map(({ c, p }, i) => el('tr', { style: c.colour ? `--team:${c.colour}` : null }, [
          el('td', { class: 'pos num', text: String(i + 1) }),
          el('th', { class: 'n' }, [el('span', { class: 'fs-who' }, [f1Face(ss, c.name), fitName(f1NameTap(ss, c, '', 'fs-name'), f1Whole(c.name), f1Sur(c))])]),
          ...kinds.map(k => (p.best[k] ? el('td', { class: `pp-k num${p.best[k].ms === fastest[k] ? ' best' : ''}`, text: fmtLap(p.best[k].ms) }) : el('td', { class: 'pp-k none', text: '–' })))
        ])))
      ]), { sub: en ? 'Purple: fastest on the tyre' : '紫色：該配方最快' }));
    }
    put(box, ...cards);
  };
  box.__redraw = draw;
  draw();
  return box;
}

// A race on: where a stop now would put each car (its gap to the leader
// plus the time a stop costs here, under the safety car or not), the
// strategy question every lap.
function f1PitWindow(b, ss) {
  const c = circuitOf(b, ss);
  if (!c?.pitLoss?.normal) return null;
  // (A red flag: tyres are changed in the pit lane for nothing; no stop costs a place.)
  if (flagNow(b)?.kind === 'red') return null;
  const en = L() === 'en';
  const status = b.track?.status;
  const [loss, under] = status === '4' ? [c.pitLoss.sc, en ? 'safety car' : '安全車'] : status === '6' || status === '7' ? [c.pitLoss.vsc, en ? 'VSC' : '虛擬安全車'] : [c.pitLoss.normal, ''];
  const gapOf = car => (car.pos === 1 ? 0 : /^\+?\d+(\.\d+)?$/.test(car.gap) ? Number(String(car.gap).replace('+', '')) : null);
  const running = b.cars.filter(x => !x.retired && !x.stopped && gapOf(x) != null);
  if (running.length < 4) return null;
  const sur = car => f1Shown(car.name).split(' ').filter(w => !/^(jr|sr)\.?$/i.test(w)).at(-1) || car.tla;
  const row = car => {
    const after = gapOf(car) + loss;
    const others = running.filter(o => o !== car).map(o => [o, gapOf(o)]).sort((x, y) => x[1] - y[1]);
    const ahead = others.filter(([, g]) => g <= after).at(-1);
    const behind = others.find(([, g]) => g > after);
    const place = 1 + others.filter(([, g]) => g <= after).length;
    // Who it'd come out beside, by name, and by how much: one line under the driver's.
    const near = behind ? [behind[0], behind[1] - after, true] : ahead ? [ahead[0], after - ahead[1], false] : null;
    const note = near ? (en ? `out ${near[1].toFixed(1)}s ${near[2] ? 'ahead of' : 'behind'} ${sur(near[0])}` : `出站在 ${sur(near[0])} ${near[2] ? '前方' : '後方'} ${near[1].toFixed(1)} 秒`) : '';
    const lost = place - car.pos;
    // (The tyre it's on and how old, where the feed says: what a stop would be for.)
    const tyre = TYRE[car.tyre] ? el('span', { class: 'f1-tyre pw-tyre' }, [tyreIcon(car.tyre), car.tyreLaps ? el('small', { class: 'num', text: en ? `${car.tyreLaps} laps` : `${car.tyreLaps} 圈` }) : null]) : null;
    return el('li', { style: car.colour ? `--team:${car.colour}` : null }, [
      el('span', { class: 'pos num', text: String(car.pos) }),
      f1Face(ss, car.name),
      el('span', { class: 'pw-who' }, [el('span', { class: 'pw-line' }, [fitName(f1NameTap(ss, car, '', 'pw-name'), f1Whole(car.name), sur(car)), tyre]), note ? el('small', { text: note }) : null]),
      // Where it lands, and how many places that costs (a red ▼ and the count).
      el('span', { class: 'pw-to' }, [el('strong', { class: 'num', text: `P${place}` }), el('small', { class: `num${lost > 0 ? ' lose' : ''}`, text: lost > 0 ? `▼${lost}` : en ? 'same' : '不變' })])
    ]);
  };
  // The top ten, the ones yet to stop first (Jay 2026-11-03: a stop now is
  // about them), each part in the race's order under its own line.
  const top = running.slice(0, 10);
  const yet = top.filter(x => !x.pits);
  const done = top.filter(x => x.pits);
  const head = text => el('li', { class: 'pw-group' }, [el('small', { text })]);
  const rows = yet.length && done.length
    ? [head(en ? 'Yet to stop' : '還沒進站'), ...yet.map(row), head(en ? 'Stopped' : '已進站'), ...done.map(row)]
    : top.map(row);
  return card(en ? 'If they stop now' : '現在進站會掉到', el('ol', { class: 'fs-rows pw-rows' }, rows), { sub: en ? `a stop costs ~${loss.toFixed(0)}s${under ? ` (${under})` : ''}` : `進站約損失 ${loss.toFixed(0)} 秒${under ? `（${under}）` : ''}` });
}

function f1Stats(b, ss) {
  const en = L() === 'en';
  const race = ss.abbr === 'Race' || ss.abbr === 'SR';
  const quali = /^(Qual|SS|SQ)$/.test(ss.abbr);
  const prefix = ss.abbr === 'Qual' ? 'Q' : 'SQ';
  const cars = b.cars.filter(c => c.name);
  // The surname as F1 writes it (Hülkenberg, Pérez; Sainz, not "Jr.").
  const sur = c => f1Shown(c.name).split(' ').filter(w => !/^(jr|sr)\.?$/i.test(w)).at(-1) || driverShort(c.name);
  const face = c => f1Face(ss, c.name);
  const who = c => el('span', { class: 'fs-who' }, [face(c), fitName(f1NameTap(ss, c, '', 'fs-name'), f1Whole(c.name), sur(c))]);
  const teamed = c => (c.colour ? `--team:${c.colour}` : null);
  const ms = t => lapMs(t);

  // The headline numbers.
  const tiles = [];
  // (A driver's tile says the detail by its label, "最快圈 · 第 13 圈": under it the face and the name, whole.)
  const tile = (label, value, c, note = '') => tiles.push(el('div', { class: 'fs-tile', style: c ? teamed(c) : null }, [el('small', { text: c && note ? `${label} · ${note}` : label }), el('strong', { class: 'num', text: value }), c ? el('span', { class: 'fs-tile-who' }, [face(c), f1NameTap(ss, c, sur(c))]) : note ? el('span', { class: 'fs-tile-who' }, [el('small', { text: note })]) : null]));
  const lapOf = c => ms(c.pb?.v) || ms(c.best);
  const fastest = [...cars].filter(lapOf).sort((x, y) => lapOf(x) - lapOf(y))[0];
  if (fastest) tile(race ? (en ? 'Fastest lap' : '最快圈') : quali ? (en ? 'Pole lap' : '最快圈速') : en ? 'Fastest' : '最快圈速', fmtLap(lapOf(fastest)), fastest, race && fastest.pb?.lap ? (en ? `lap ${fastest.pb.lap}` : `第 ${fastest.pb.lap} 圈`) : '');
  const bestSector = i => Math.min(...cars.map(c => ms(c.sectors?.[i]?.v) || Infinity));
  const ideal = [0, 1, 2].map(bestSector).reduce((n, x) => n + x, 0);
  if (!race && Number.isFinite(ideal) && fastest) tile(en ? 'Ideal lap' : '理想圈速', fmtLap(ideal), null, en ? `${((lapOf(fastest) - ideal) / 1000).toFixed(3)}s under the best` : `比最快圈快 ${((lapOf(fastest) - ideal) / 1000).toFixed(3)} 秒`);
  const trap = [...cars].filter(c => c.speed?.v).sort((x, y) => y.speed.v - x.speed.v);
  if (trap[0]) tile(en ? 'Top speed' : '極速', `${trap[0].speed.v} km/h`, trap[0]);
  if (race) {
    const gainer = [...cars].filter(c => c.grid && !c.retired && !c.stopped).sort((x, y) => y.grid - y.pos - (x.grid - x.pos))[0];
    if (gainer && gainer.grid > gainer.pos) tile(en ? 'Most places gained' : '進步最多', `▲${gainer.grid - gainer.pos}`, gainer, `P${gainer.grid}→P${gainer.pos}`);
    const running = cars.filter(c => !c.retired && !c.stopped).length;
    tile(feedOver(b) ? (en ? 'Finished' : '完賽') : en ? 'Still running' : '仍在賽道', `${running} / ${cars.length}`, null, en ? `${cars.length - running} out` : `${cars.length - running} 位退賽`);
  } else {
    const busiest = [...cars].sort((x, y) => y.laps - x.laps)[0];
    if (busiest?.laps) tile(en ? 'Most laps' : '跑最多圈', `${busiest.laps}${en ? ' laps' : ' 圈'}`, busiest);
  }
  // Each card by name; put in their order at the end.
  const live = !feedOver(b);
  const named = {};
  const add = (k, x) => (named[k] = x);
  if (/^FP\d$/.test(ss.abbr)) add('pace', f1PracticePace(b, ss));
  // (Live, 車手比較 is the track with the cars on it: 賽道. Over, no track: with the laps.)
  add(live ? 'track' : 'compare', f1LapCompare(b, ss));
  // (Over too, until ESPN's own table has the race in.)
  if (race) add('table', f1LiveTable(b, ss));
  if (race) add('story', f1RaceStory(b, ss));
  if (live && race) add('stop', f1PitWindow(b, ss));
  if (tiles.length) add('tiles', el('div', { class: 'fs-tiles' }, tiles));

  // A qualifying's parts.
  if (quali && cars.some(c => c.parts?.some(Boolean))) {
    const fastestIn = [0, 1, 2].map(i => Math.min(...cars.map(c => ms(c.parts?.[i]) || Infinity)));
    add('parts',
      card(
        en ? 'Each part' : '各節圈速',
        el('table', { class: 'fs-table fs-parts' }, [
          el('thead', {}, [el('tr', {}, [el('th', { class: 'pos' }), el('th', { class: 'n' }), ...[1, 2, 3].map(n => el('th', { text: `${prefix}${n}` }))])]),
          el(
            'tbody',
            {},
            cars.map(c =>
              el('tr', { style: teamed(c) }, [
                el('td', { class: 'pos num', text: String(c.pos) }),
                el('th', { class: 'n' }, [f1NameTap(ss, c, sur(c))]),
                ...[0, 1, 2].map(i => el('td', { class: `num${ms(c.parts?.[i]) && ms(c.parts[i]) === fastestIn[i] ? ' best' : ''}`, text: c.parts?.[i] || '' }))
              ])
            )
          )
        ]),
        { sub: en ? 'Purple: fastest in the part' : '紫色：該節最快' }
      )
    );
  }

  // Tyres.
  if (cars.some(c => c.stints?.length)) {
    const total = c => (c.stints || []).reduce((n, x) => n + x.laps, 0);
    const most = Math.max(1, ...cars.map(total));
    add('tyres',
      card(
        en ? 'Tyres' : '輪胎策略',
        el(
          'ol',
          { class: 'fs-rows' },
          cars.map(c =>
            el('li', { style: teamed(c) }, [
              el('span', { class: 'pos num', text: String(c.pos) }),
              who(c),
              el(
                'span',
                { class: 'fs-stints' },
                (c.stints || [])
                  .filter(x => x.laps > 0)
                  .map(x => el('i', { class: `stint ${String(x.c).toLowerCase()}${x.new ? '' : ' used'}`, style: `flex-grow:${x.laps / most}`, title: `${x.c} ${x.laps}` }, [x.laps / most >= 0.12 ? el('small', { class: 'num', text: String(x.laps) }) : null]))
                  .concat(el('i', { class: 'stint-rest', style: `flex-grow:${Math.max(0, 1 - total(c) / most)}` }))
              ),
              el('small', { class: 'num fs-end', text: race ? (en ? `${Math.max(0, (c.stints || []).length - 1)} stop${(c.stints || []).length === 2 ? '' : 's'}` : `${Math.max(0, (c.stints || []).length - 1)} 停`) : `${total(c)}${en ? ' laps' : ' 圈'}` })
            ])
          )
        ),
        { sub: el('span', { class: 'fs-key' }, Object.entries(TYRE).filter(([k]) => cars.some(c => c.stints?.some(x => x.c === k))).map(([k]) => el('span', {}, [el('i', { class: `stint ${k.toLowerCase()}` }), document.createTextNode(TYRE_NAME[k][en ? 1 : 0])]))) }
      )
    );
  }

  // A race's fastest laps.
  if (race && cars.some(c => ms(c.pb?.v))) {
    const laps = [...cars].filter(c => ms(c.pb?.v)).sort((x, y) => ms(x.pb.v) - ms(y.pb.v)).slice(0, 10);
    const top = ms(laps[0].pb.v);
    add('laps',
      card(
        en ? 'Fastest laps' : '最快圈速',
        el(
          'ol',
          { class: 'fs-rows fs-laps' },
          laps.map((c, i) =>
            el('li', { style: teamed(c) }, [
              el('span', { class: 'pos num', text: String(i + 1) }),
              who(c),
              el('small', { class: 'num fs-lapno', text: c.pb.lap ? (en ? `lap ${c.pb.lap}` : `第 ${c.pb.lap} 圈`) : '' }),
              el('span', { class: `num fs-end${i === 0 ? ' best' : ''}`, text: i === 0 ? c.pb.v : `+${((ms(c.pb.v) - top) / 1000).toFixed(3)}` })
            ])
          )
        )
      )
    );
  }

  // Sectors.
  if (cars.some(c => c.sectors?.some(x => x.v))) {
    const best = [0, 1, 2].map(bestSector);
    const own = c => (c.sectors?.length === 3 && c.sectors.every(x => ms(x.v)) ? c.sectors.reduce((n, x) => n + ms(x.v), 0) : 0);
    add('sectors',
      card(
        en ? 'Best sectors' : '最佳分段',
        el('table', { class: 'fs-table fs-sectors' }, [
          el('thead', {}, [el('tr', {}, [el('th', { class: 'n' }), el('th', { text: 'S1' }), el('th', { text: 'S2' }), el('th', { text: 'S3' }), el('th', { class: 'ideal', text: en ? 'Ideal' : '理想圈' })])]),
          el(
            'tbody',
            {},
            cars
              .filter(c => c.sectors?.some(x => x.v))
              .map(c =>
                el('tr', { style: teamed(c) }, [
                  el('th', { class: 'n' }, [f1NameTap(ss, c, sur(c))]),
                  ...[0, 1, 2].map(i => el('td', { class: `num${ms(c.sectors[i]?.v) && ms(c.sectors[i].v) === best[i] ? ' best' : ''}`, text: c.sectors[i]?.v || '' })),
                  el('td', { class: 'num ideal', text: fmtLap(own(c)) })
                ])
              )
          )
        ]),
        { sub: en ? 'Purple: fastest of all' : '紫色：全場最快' }
      )
    );
  }

  // Speed traps.
  if (trap.length) {
    const top = trap.slice(0, 10);
    const max = top[0].speed.v;
    const min = top.at(-1).speed.v - 4;
    add('speed',
      card(
        en ? 'Speed trap' : '極速',
        el(
          'ol',
          { class: 'fs-rows' },
          top.map((c, i) => el('li', { style: teamed(c) }, [el('span', { class: 'pos num', text: String(i + 1) }), who(c), el('span', { class: 'fs-speed' }, [el('i', { style: `width:${Math.round(((c.speed.v - min) / (max - min || 1)) * 100)}%` })]), el('small', { class: 'num fs-end', text: `${c.speed.v}` })]))
        ),
        // (F1's other traps, I1 and I2 mid-sector, said nothing anyone reads.)
        { sub: en ? 'km/h, on the longest straight' : 'km/h · 最長直道測速' }
      )
    );
  }
  // In the order they're read (the owner, 2026-10-11). Live: the drivers
  // picked side by side with the cars on the track, a race's stop window and
  // tyres (the strategy), the headline numbers, a qualifying's parts, the
  // race's fastest laps, the championship as it stands (context, after the
  // race itself), the sectors and the speed trap. Over: the headline numbers
  // first, then the same without the live-only cards. A practice's long runs
  // after the compare.
  const order = live
    ? ['story', 'track', 'pace', 'stop', 'parts', 'tyres', 'tiles', 'laps', 'table', 'sectors', 'speed']
    : ['story', 'tiles', 'table', 'compare', 'pace', 'parts', 'tyres', 'laps', 'sectors', 'speed'];
  // (In that order within each tab, f1Views.)
  const out = Object.fromEntries(order.map(k => [k, named[k]]).filter(([, x]) => x));
  return Object.keys(out).length ? out : null;

}
// The session's two views, 成績 (the order) and 數據 (f1Stats), the choice
// kept for the next session opened.
let f1BoardView = 'order';
// The tower's last column: the gap to the leader, or (tapped) to the car ahead; kept as the board refreshes.
let f1GapAlt = false;
// A session's views, each one thing (the owner, 2026-10-26: 數據 was a
// dozen cards down one page, hard to use): 排名 the timing tower; 賽道 車手比較
// with the cars on the track (one picking, the map and the drivers side by
// side, who's quicker where); 輪胎 the strategy (each car's stints, where a
// stop now puts it); 圈速 the laps (the headline numbers, the fastest laps,
// sectors, speed trap; 車手比較 too once over, with no track); 積分
// the championship as it would stand. A view with nothing in it isn't offered.
const F1_TABS = [
  ['order', '排名', 'Order', null],
  ['story', '過程', 'Story', ['story']],
  ['track', '賽道', 'Track', ['track']],
  ['tyres', '輪胎', 'Tyres', ['stop', 'tyres']],
  ['laps', '圈速', 'Laps', ['tiles', 'compare', 'pace', 'parts', 'laps', 'sectors', 'speed']],
  ['table', '積分', 'Points', ['table']]
];
function f1Views(order, named) {
  const en = L() === 'en';
  if (!named) return order;
  const tabs = F1_TABS.filter(([k, , , keys]) => (k === 'order' ? order : keys.some(x => named[x])));
  const nodeOf = k => (k === 'order' ? order : el('div', { class: 'stack fs-stats' }, F1_TABS.find(t => t[0] === k)[3].map(x => named[x]).filter(Boolean)));
  const now = tabs.some(([k]) => k === f1BoardView) ? f1BoardView : 'order';
  const body = el('div', {}, [nodeOf(now)]);
  const pick = segmented(tabs.map(([k, zh, eng]) => [k, en ? eng : zh]), now, v => {
    f1BoardView = v;
    const node = nodeOf(v);
    put(body, node);
    for (const n of node.querySelectorAll?.('[data-laps], [data-pace]') || []) n.__redraw?.();
  }, 'lb-views', { chips: true });
  return el('div', { class: 'f1-views' }, [pick, body]);
}
// A session that's over: the official order (a race's points and grid, a
// qualifying's parts) where it's in, else F1's archive's order, and F1's
// archive's 數據; the same for every session, practice to race.
// A qualifying with grid drops said: the grid its order makes (live, it
// moves with the order; over, the grid before the stewards' own sheet), each
// car moved saying from where and why (Jay 2026-11-21: "in theory give our
// grid result immediately"). Null when nothing moves.
function projectedGrid(cars = [], drops = [], ss) {
  if (ss.abbr !== 'Qual' || !drops.length || !cars.length) return null;
  const en = L() === 'en';
  const grid = projectGrid([...cars].sort((x, y) => x.pos - y.pos).map(c => c.no), drops);
  if (!grid.some(r => r.pos !== r.quali)) return null;
  return card(en ? 'Projected grid' : '預計發車', el('ol', { class: 'field f1-field grid-proj' }, grid.map(r => {
    const c = cars.find(x => x.no === r.no);
    return f1Row({ pos: r.pos, full: c?.name || `#${r.no}`, team: c?.team, field: ss.field, colour: c?.colour, notes: [r.pos !== r.quali ? el('small', { class: `f1-pill num${r.drop ? ' bad' : ''}`, text: en ? `Qualified P${r.quali}` : `排位第 ${r.quali}` }) : null, r.drop ? el('small', { class: 'f1-pill bad', text: dropLabel(r.drop, en) }) : null] });
  })), { sub: en ? "by race control's penalties" : '依賽會罰則' });
}
// Why a drop, from its document's name (the FIA's: "…_-_car_12_-_changes_to_pu_element.pdf").
const DROP_WHY = [[/pu_element|power_unit/, ['更換動力單元', 'Power unit parts']], [/gearbox/, ['更換變速箱', 'Gearbox']], [/collision/, ['造成碰撞', 'Causing a collision']], [/impeding/, ['阻擋', 'Impeding']], [/unsafe_release/, ['不安全放行', 'Unsafe release']], [/yellow|red_flag/, ['旗號違規', 'Flags']], [/parc_ferme|parc-ferme/, ['封閉車房違規', 'Parc fermé']]];
const dropWhy = d => {
  const hit = DROP_WHY.find(([re]) => re.test(String(d.doc || '').toLowerCase()));
  return hit ? hit[1][L() === 'en' ? 1 : 0] : '';
};
// The race's grid drops known so far, before its grid is set (Jay
// 2026-11-21: "a lot of grid penalty is known well before the race start"):
// each driver, the drop and why, the stewards' document a tap away.
function dropsCard(drops, sessions) {
  const race = sessions.find(x => x.abbr === 'Race');
  if (!drops.length || !race || race.status.state !== 'pre') return null;
  const en = L() === 'en';
  const cars = keptTiming('Qual', sessions.find(x => x.abbr === 'Qual')?.start)?.cars || [];
  const by = new Map();
  for (const d of drops) by.set(d.no, [...(by.get(d.no) || []), d]);
  const rows = [...by.values()].map(list => {
    const d = list[0];
    const drop = projectGrid([d.no], list)[0].drop;
    const name = d.name || cars.find(c => c.no === d.no)?.name || `#${d.no}`;
    const why = [...new Set(list.map(dropWhy).filter(Boolean))].join('、');
    return { d, drop, name, why, size: drop.pitlane ? 99 : drop.back ? 98 : drop.places };
  }).sort((a, b) => b.size - a.size);
  return card(en ? 'Grid drops' : '發車罰退', el('ol', { class: 'field f1-field drops-list' }, rows.map(({ d, drop, name, why }) => f1Row({ pos: '', full: name, field: race.field, notes: [d.doc ? el('a', { href: d.doc, target: '_blank', rel: 'noopener', class: 'f1-pill bad', title: en ? "The stewards' decision" : '賽會判決書', text: `${dropLabel(drop, en)} ›` }) : el('small', { class: 'f1-pill bad', text: dropLabel(drop, en) })], main: '', aside: why || null }))), { sub: en ? 'the stewards, before qualifying sets the grid' : '賽會判決 · 排位後依此調整發車' });
}
function f1Final(rows, board, ss) {
  // (The official order with the weekend's drops: the grid they make under it.)
  const grid = rows?.length && board ? projectedGrid(board.cars, [...(ss.drops || []), ...(board.drops || [])], ss) : null;
  const list = rows?.length ? f1Field(rows, ss.field) : board ? f1LiveBoard({ ...board, final: true }, ss, { order: true }) : null;
  const order = grid && list ? el('div', { class: 'stack' }, [list, grid]) : list;
  return order ? el('div', { class: 'f1-final' }, [f1Views(order, board ? f1Stats(board, ss) : null)]) : null;
}
function fillField(s, e) {
  // (Each session as F1's feed has it where it has said: on or over before
  // ESPN; the home's cards' rule: a session long past its start is over, ESPN's "on" or not.)
  const sessions = e.kind === 'field' ? [...(e.sessions || [])].map(x => ({ ...x, status: sessionStatus(x) })).sort((a, b) => Date.parse(a.start) - Date.parse(b.start)) : [];
  s.body.append(
    sessions.length
      ? weekendHero(e, sessions)
      : el('div', { class: 'q-card pad fx-card' }, [el('div', { class: 'sess-head field-title' }, [raceFlag(e, 'big'), sessionTag(e), el('h3', { text: e.name })]),
          // The day and time, then the place, on one line: the time always whole, a long place cut (two lines read as one wrapped).
          el('p', { class: 'muted sess-line' }, [el('span', { class: 'sess-when num', text: whenOf(e) }), e.venue ? el('span', { class: 'sess-where', text: e.venue }) : null]), weekendFollow(e), watchButton(e, 'wide')])
  );
  // A race weekend's replay and highlights go with the session picked below
  // (they're that session's); anything else's here.
  if (e.kind !== 'field') {
    const again = replayLink(e);
    if (again) s.body.append(again);
    const yt = highlights(e);
    if (yt) s.body.append(yt);
  }
  if (e.kind === 'field') {
    // The weekend's (or week's) sessions on one line, then the chosen one's order.
    let pick = e.sessionKey ? Math.max(0, sessions.findIndex(x => x.abbr === e.sessionKey)) : Math.max(0, sessions.findLastIndex(x => x.status.state !== 'pre'));
    // Its parts spaced as the sheet's (the owner, 2026-10-16: the sessions' chips sat on the card above).
    const box = el('div', { class: 'stack race-box' });
    let liveTimer = () => {};
    // F1's race: each driver's chance to win (to come, on, over), read again each minute while it runs.
    // (Beside the order on a wide sheet, at the top of the weekend's other cards; under it on a phone.)
    const raceBox = el('div', { class: 'race-chance' });
    // The race's grid drops known so far (the stewards' documents, race control), before its grid is set.
    const dropsBox = el('div', { class: 'grid-drops-box' });
    let raceAt = 0;
    const loadRace = () => {
      const ss = sessions[pick];
      const key = `${e.weekend || e.id}:${ss.id}:${ss.status.state}`;
      if (e.league !== 'f1' || ss.abbr !== 'Race') return put(raceBox);
      const kept = raceLines.get(key);
      if (kept && !raceBox.childElementCount) put(raceBox, raceChanceCard(kept, ss, keptTiming(ss.abbr, ss.start)));
      if ((kept && ss.status.state === 'post') || Date.now() - raceAt < 60_000) return;
      raceAt = Date.now();
      const at = pick;
      // Read for the first time: the card in its shape meanwhile, the real one fading in.
      const shaped = !raceBox.childElementCount;
      if (shaped) put(raceBox, card(T(ss.status.state === 'pre' ? 'winChance' : 'winProb'), el('div', { class: 'wp waiting' }, [skeleton([30, 24, 30], 'wc-skel'), el('i', { class: `skel ${ss.status.state === 'pre' ? 'rc-skel-bars' : 'wp-skel-chart'}` })])));
      // (A race on: by lap too, each lap's end counted from F1's feed and the leader's laps.)
      (ss.status.state === 'in' ? sessionLaps(ss.start, false).then(d => liveLapEnds(keptTiming(ss.abbr, ss.start), d?.cars)).catch(() => null) : Promise.resolve(null))
        .then(laps => raceWinLine(ss, laps))
        .then(l => {
          if (at !== pick || !box.isConnected) return;
          if (!l) return shaped && put(raceBox);
          raceLines.set(key, l);
          const done = raceChanceCard(l, ss, keptTiming(ss.abbr, ss.start));
          if (shaped) done.classList.add('fade-in');
          put(raceBox, done);
        })
        .catch(() => shaped && at === pick && put(raceBox));
    };
    const paint = () => {
      const ss = sessions[pick];
      raceAt = 0;
      put(raceBox);
      // F1, a session that's over: the official numbers. A race or sprint:
      // each car's team, time or retirement, points and places gained from
      // the grid; a qualifying (or the sprint's): each one's best lap, the
      // gap to pole and the part the others went out in. Read once a
      // session (a reopen draws them at once); while they come, rows in
      // their shape (never ESPN's order first and the numbers jumping in).
      const at = pick;
      const weekend = e.weekend || e.id;
      const key = `${weekend}:${ss.id}`;
      // F1's archive of the session (each car's best lap or gap, and the
      // numbers behind 數據): every session, practice to race. A slow read
      // isn't waited on past 6 seconds (the official order shows; 數據 next time).
      const archive = () =>
        Promise.race([sessionTiming(ss.start).catch(() => null), new Promise(r => setTimeout(() => r(null), 6_000))]);
      // Each official source asked at once, the best one that has them taken.
      const first = (...asks) => Promise.all(asks.map(a => a.catch(() => []))).then(lists => lists.find(rows => rows.length) || []);
      const official =
        f1Numbers.has(key) || e.league !== 'f1' || ss.status.state !== 'post'
          ? null
          : ss.abbr === 'Race' || ss.abbr === 'SR'
            ? first(raceResult(ss.start, ss.abbr === 'SR', L() === 'en'))
            : ss.abbr === 'Qual'
              ? first(qualifyingResult(ss.start), espnQualifying(weekend, ss.id, ss.field))
              : ss.abbr === 'SS' || ss.abbr === 'SQ'
                ? first(espnQualifying(weekend, ss.id, ss.field, 'SQ'))
                : /^FP\d$/.test(ss.abbr)
                  ? Promise.resolve([])
                  : null;
      // Both at once: the official order and the archive, drawn together (never the list then its 數據 jumping in).
      const numbers = official && Promise.all([official.catch(() => []), archive()]);
      // Over and its numbers still coming: its last live reading meanwhile (never an empty list or rows in their shape).
      let lastWord = numbers && keptTiming(ss.abbr, ss.start);
      // A race or sprint to come: ESPN's field is the grid, the stewards'
      // drops already in it (Mexico 2026: Verstappen 4th in qualifying, one
      // place back for a collision in practice). A car not where it qualified
      // says where it did, so the two lists never read as a mistake (Jay 2026-11-01).
      const qualiOf = ss.status.state === 'pre' && (ss.abbr === 'Race' || ss.abbr === 'SR') ? sessions.find(x => (ss.abbr === 'Race' ? x.abbr === 'Qual' : x.abbr === 'SS' || x.abbr === 'SQ') && x.status.state === 'post' && x.field?.length) : null;
      const qualified = c => {
        if (!qualiOf) return 0;
        const n = qualiOf.field.findIndex(q => (c.id && q.id === c.id) || (q.en || q.name) === (c.en || c.name));
        return n + 1;
      };
      const gridNote = (c, i) => {
        const q = qualified(c);
        return q && q !== i + 1 ? el('small', { class: 'f1-pill num', title: L() === 'en' ? `Qualified P${q}, starts P${i + 1}` : `排位第 ${q}，起跑第 ${i + 1}`, text: L() === 'en' ? `Qualified P${q}` : `排位第 ${q}` }) : null;
      };
      // (To come and no grid yet: who's entered, unnumbered, said so.)
      const placed = fieldIsOrder(ss, sessions);
      const entrants = () => el('div', {}, [el('p', { class: 'muted small entry-note', text: L() === 'en' ? `Entry list · ${ss.field.length} drivers` : `參賽車手 · ${ss.field.length} 位` }), el('ol', { class: 'field f1-field entry-list' }, ss.field.map(c => f1Row({ pos: '', full: c.name, field: ss.field, main: '', notes: [] })))]);
      const espnList = () => (ss.field.length && e.league === 'f1' && !placed ? entrants() : ss.field.length && e.league === 'f1' ? el('ol', { class: 'field f1-field' }, ss.field.map((c, i) => f1Row({ pos: i + 1, full: c.name, field: ss.field, main: c.score || '', notes: [gridNote(c, i)] }))) : ss.field.length ? el('ol', { class: 'field' }, ss.field.map((c, i) => el('li', { class: ctx.isFollowed(e.league, c.id) ? 'mine' : '' }, [el('span', { class: 'pos num', text: String(i + 1) }), personPic(c, e.league, 'sm round'), personName(e.league, c), c.score ? el('small', { class: 'num', text: c.score }) : null]))) : empty(T('noField')));
      const known = f1Numbers.get(key);
      const shape = () => el('ol', { class: 'field f1-field waiting' }, Array.from({ length: Math.max(1, Math.min(ss.field.length || 10, 22)) }, () => el('li', { class: 'skel-row' }, [skeleton([70], 'skel-pos'), el('i', { class: 'skel skel-pic' }), skeleton([62, 40]), skeleton([90, 50], 'skel-right')])));
      // A session still to come with no order yet: nothing in its place (its
      // line above says when; a big 還沒有名次 box read as broken: the owner, 2026-10-23).
      const holder = el('div', { class: 'f1-holder' }, [known ? f1Final(known.rows, known.board, ss) : lastWord ? f1Final(null, { ...lastWord, final: true }, ss) : numbers ? shape() : ss.status.state === 'pre' && !ss.field.length ? null : espnList()]);
      put(
        box,
        sessions.length > 1 ? sessionLine(sessions, pick, i => i !== pick && ((pick = i), paint())) : null,
        // (A live F1 session's own card says it, and the line above says a session's hour or that it's over.)
        // The chosen session's own hour (the weekend's opened one's official start
        // said every session's: the owner, 2026-10-21).
        (e.league === 'f1' && ss.status.state === 'in') || (sessions.length > 1 && ['pre', 'post'].includes(ss.status.state) && !ss.status.void && !ss.status.delayed) ? null : el('p', { class: 'muted small', text: `${sessionName(ss, L())} · ${statusText({ ...e, start: ss.start, official: ss.start, timeTbd: ss.timeTbd, status: ss.status })}` }),
        // The picked session's whole replay and highlights, once it's over.
        ...(() => {
          const one = { ...e, id: `${weekend}~${ss.abbr}`, weekend, sessionKey: ss.abbr, session: sessionName(ss, L()), start: ss.start, official: ss.start, status: ss.status };
          return ss.status.state === 'post' ? [replayLink(one), highlights(one)].filter(Boolean) : [];
        })(),
        holder
      );
      // A race to come, its qualifying over: the starting grid with every drop in it (OpenF1's),
      // each car moved from where it qualified said so, and the drops in a line over it (Jay 2026-11-09:
      // Brazil's grid drops were missed, ESPN's field being the qualifying order).
      if (qualiOf && e.league === 'f1' && ss.field.length) {
        const seen = pick;
        // (No grid from OpenF1 yet, ESPN's field still the qualifying order and
        // drops said this weekend: the grid they make of it, said projected.)
        const espnAsQualified = ss.field.every((c, i) => qualified(c) === i + 1);
        startingGrid(qualiOf.start)
          .then(async official => {
            if (official.length || !espnAsQualified || !ss.drops?.length) return official;
            const t = await sessionTiming(qualiOf.start).catch(() => null);
            const cars = [...(t?.cars || keptTiming('Qual', qualiOf.start)?.cars || [])].sort((x, y) => x.pos - y.pos);
            const projected = projectGrid(cars.map(c => c.no), ss.drops);
            if (!projected.some(r => r.pos !== r.quali)) return [];
            return Object.assign(projected.map(r => ({ ...r, name: cars.find(c => c.no === r.no)?.name || '', team: cars.find(c => c.no === r.no)?.team || '' })).filter(r => r.name), { projected: true });
          })
          .then(grid => {
            if (!grid.length || pick !== seen || !holder.isConnected || !holder.querySelector(':scope > ol.f1-field:not(.waiting)')) return;
            const en = L() === 'en';
            const moved = grid.filter(r => r.quali && r.quali < r.pos);
            const pill = r => (r.quali && r.quali !== r.pos ? el('small', { class: `f1-pill num${r.quali < r.pos ? ' bad' : ''}`, title: en ? `Qualified P${r.quali}, starts P${r.pos}` : `排位第 ${r.quali}，起跑第 ${r.pos}`, text: en ? `Qualified P${r.quali}` : `排位第 ${r.quali}` }) : null);
            const drops = moved.length ? el('p', { class: 'grid-drops' }, [el('strong', { text: grid.projected ? (en ? 'Projected · drops' : '預計 · 罰退') : en ? 'Grid drops' : '罰退' }), el('span', { text: moved.map(r => `${f1Sur({ name: r.name })} ${r.quali}→${r.pos}`).join(en ? ', ' : '、') })]) : null;
            put(holder, drops, el('ol', { class: 'field f1-field' }, grid.map(r => f1Row({ pos: r.pos, full: r.name, team: r.team, field: ss.field, notes: [pill(r)] }))));
          })
          .catch(() => {});
      }
      // Over, nothing of it kept here (the sheet opened after the flag): F1's
      // feed read now, its last word standing until the official order comes
      // (Jay 2026-11-21: a qualifying over, 排名 left empty, its Q3 nowhere,
      // OpenF1 closed for the weekend and the other archive refusing).
      if (numbers && !lastWord && e.league === 'f1' && Date.now() - Date.parse(ss.start) < 86_400_000) {
        const seen = pick;
        liveTiming(ss.abbr, ss.start)
          .then(feed => {
            if (!feed || !feedOver(feed) || pick !== seen || !holder.isConnected) return;
            lastWord = feed;
            // (Only over the shape: the official order already drawn stays.)
            if (holder.querySelector(':scope > ol.waiting')) put(holder, f1Final(null, { ...feed, final: true }, ss));
          })
          .catch(() => {});
      }
      loadRace();
      const draw = (rows, board, fade) => {
        if (at !== pick || !box.isConnected) return;
        const done = f1Final(rows, board, ss);
        // (The last live reading stays where nothing better came.)
        if (!done && lastWord) return;
        const fresh = done || espnList();
        if (fade) fresh.classList.add('fade-in');
        put(holder, fresh);
      };
      numbers?.then(([rows, board]) => {
        // Kept for the session only whole: the order and the archive's 數據
        // (a practice has no official order). An archive slower than the
        // wait is still read, and drawn in place when it comes (it was kept
        // missing for good, 數據 left with the last live reading's scraps).
        if (board) {
          if (rows.length || /^FP\d$/.test(ss.abbr)) f1Numbers.set(key, { rows, board });
          return draw(rows, board, !lastWord);
        }
        draw(rows, lastWord ? { ...lastWord, final: true } : null, !lastWord);
        // (A session's first read is rebuilt from OpenF1, up to half a
        // minute: asked again, three times 15 s apart, the proxy's copy kept by then.)
        const late = (n = 3) => sessionTiming(ss.start).catch(() => null).then(x => x || (n > 1 && at === pick && box.isConnected ? new Promise(r => setTimeout(r, 15_000)).then(() => late(n - 1)) : null));
        late()
          .then(late => {
            if (!late) return;
            f1Numbers.set(key, { rows, board: late });
            draw(rows, late, false);
          })
          .catch(() => {});
      });
      // F1, a session on now: F1's own live timing, again every 5 seconds in place.
      liveTimer();
      if (e.league === 'f1' && ss.status.state === 'in') {
        // The last reading at once if there is one, else the board's shape;
        // ESPN's order comes back only if F1's feed can't be read.
        const espnOrder = box.querySelector('ol.field, .empty');
        const kept = keptTiming(ss.abbr, ss.start);
        const shape = () => el('div', { class: 'live-board' }, [skeleton([22, 30], 'lb-head-skel'), el('ol', { class: 'field f1-field lb-rows' }, Array.from({ length: 10 }, () => el('li', { class: 'skel-row' }, [skeleton([70], 'skel-pos'), el('i', { class: 'skel skel-pic' }), skeleton([62, 40]), skeleton([90, 50], 'skel-right')])))]);
        espnOrder?.replaceWith(kept ? f1LiveBoard(kept, ss) : shape());
        if (!kept) box.querySelector('.live-board')?.classList.add('waiting');
        const tick = () => {
          if (!box.isConnected || at !== pick) return liveTimer();
          if (document.visibilityState !== 'visible') return;
          loadRace();
          liveTiming(ss.abbr, ss.start)
            .then(b => {
              if (at !== pick || !box.isConnected) return;
              const now = box.querySelector('.live-board');
              if (b) {
                const board = f1LiveBoard(b, ss);
                if (now?.classList.contains('waiting')) board.classList.add('fade-in');
                return now ? now.replaceWith(board) : box.append(board);
              }
              if (now?.classList.contains('waiting') && espnOrder) now.replaceWith(espnOrder);
            })
            .catch(() => {});
        };
        tick();
        liveTimer = everyDev('f1Board', tick);
      }
    };
    paint();
    // F1: the weekend's grid drops race control has said (each session over,
    // F1's archive of it), on every session (its board's rows, a qualifying's
    // projected grid, the race's grid to come); drawn again when they come.
    if (e.league === 'f1' && sessions.some(x => x.abbr === 'Race' && x.status.state !== 'post')) {
      weekendDrops(sessions)
        .then(list => {
          if (!list.length || !box.isConnected) return;
          for (const x of sessions) x.drops = list;
          put(dropsBox, dropsCard(list, sessions));
          paint();
        })
        .catch(() => {});
    }
    // A race weekend (the owner, 2026-10-27: before its sessions the sheet
    // stood nearly empty): the title fight, where to watch, the circuit and
    // its weather, last year's podium there. On a wide sheet (Jay
    // 2026-11-06, an iPad: "Big empty" beside a race's order, Safari's CSS
    // columns kept it all on the left): two set columns by the sheet's own
    // width, the sessions and the chosen one's order on the left, its
    // chances and the weekend's cards on the right; a phone: one after the
    // other, as ever (styles.css .wk-cols).
    const side = el('div', { class: 'stack wk-side' }, [raceBox, dropsBox, ...[e.league === 'f1' ? titleFightCard(e) : null, twCard(e.league, e), e.league === 'f1' ? circuitCard(e, sessions) : null, e.league === 'f1' ? podiumCard(e, sessions) : null].filter(Boolean)]);
    const more = el('div', { class: 'stack wk-more' });
    s.body.append(el('div', { class: 'stack wk-cols' }, [el('div', { class: 'stack wk-main' }, [box, more]), side]));
    balanceWeekend(box, more, side);
  } else s.body.append(twCard(e.league, e));
}

// Two columns (a computer, an iPad): the sessions on the left were often a
// short card beside a long right column (Jay 11-14: "fill empty space"),
// so the right's last cards (the circuit, last year's podium, where to
// watch) move under the sessions while the left stays the shorter; dealt
// again as cards come in or change. The right keeps its first two (the
// chances and the title fight). One column: all in their own order.
function balanceWeekend(box, more, side) {
  if (typeof ResizeObserver === 'undefined') return;
  const hOf = n => n.getBoundingClientRect().height;
  let busy = false;
  const deal = () => {
    if (busy || !box.isConnected) return;
    busy = true;
    const two = getComputedStyle(box.closest('.wk-cols')).gridTemplateColumns.split(' ').length > 1;
    // (In their order, the moved ones the tail: a card read late replaces its shape, lateCard.)
    const all = [...side.children, ...more.children];
    const gap = 12;
    const hs = all.map(n => (n.childElementCount || n.textContent ? hOf(n) + gap : 0));
    let right = hs.reduce((a, b) => a + b, 0);
    let left = hOf(box);
    let cut = all.length;
    while (two && cut > 2 && left + hs[cut - 1] <= right - hs[cut - 1]) {
      cut--;
      left += hs[cut];
      right -= hs[cut];
    }
    const want = all.slice(cut);
    if (want.length !== more.childElementCount || want.some((n, i) => more.children[i] !== n)) {
      side.append(...all.slice(0, cut));
      more.append(...want);
    }
    requestAnimationFrame(() => (busy = false));
  };
  const seen = new ResizeObserver(() => deal());
  [box, side, more].forEach(n => seen.observe(n));
  seen.observe(box.closest('.wk-cols') || box);
  requestAnimationFrame(deal);
}

// A finished session's official numbers, once read (they don't change).
const f1Numbers = new Map();
// A race's chances, by weekend, session and its state.
const raceLines = new Map();

// ---- A team -------------------------------------------------------------------------------

// A team's page, the way the leagues' own apps lay it out: the hero (logo,
// name, record, place, form, follow), a strip of its key numbers, the next
// game as a card, then tabs: 賽程 (to come), 戰績 (results), 陣容 (the
// roster, ESPN's leagues) and 排名 (its part of the table). CPBL (not on
// ESPN) gets the same page from its own schedule: the record and the table
// counted from the results. A club from a league we don't cover, met in one
// of our cups (Benfica in 歐霸): only its games in our competitions (ELTA's),
// its league named, no roster (its home games, opponents and players are
// ones ELTA doesn't show, ESPN half-covers and nobody here has heard of).
// `scope`: the competition shown (Jay 2026-10-30: a club opened from 英超
// saw only 英超, yet 全部 mixed is too much when one league is wanted):
// the one it's opened from, another of its competitions, or 'all'; the
// chips under the hero switch it in the same sheet (`into`), on the same tab.
export async function openTeam(league, id, fallback = {}, { into = null, scope = league, tab = '' } = {}) {
  if (!id || !hasTeamPage(league) || fallback.guest) return;
  const s = into || sheet(leagueName(league, L()), { league });
  const content = el('div', { class: 'tabbed-page' }, [spinner()]);
  if (into) {
    s.body.replaceChildren(content);
    // (The sheet's head names the competition shown, a tap to it.)
    const head = s.dialog.querySelector('.sheet-league');
    if (head) head.replaceWith(el('button', { class: 'sheet-league', type: 'button', onclick: () => ctx.openLeague?.(league) }, [leagueMark(league), el('span', { text: leagueName(league, L()) })]));
  } else s.body.append(content);
  ctx.track([teamKey(league, fallback.name || ''), `league:${leagueKey(league)}`].filter(k => !k.endsWith(':')), 1.5);
  const espn = Boolean(LEAGUES[league]?.espn);
  const en = L() === 'en';
  const W = (zh, eng) => (en ? eng : zh);
  try {
    // A club opened from a cup whose own league ESPN doesn't give us (Lech
    // Poznań: ESPN files it under the Europa League and has no Ekstraklasa;
    // Braga's Liga Portugal isn't followed): that league from ESPN (Jay,
    // 2026-10-22: every club's page shows its own league).
    const infoP = espn ? team(league, id) : null;
    const homeP = espn ? homeLeague(league, id).catch(() => null) : null;
    // (Opened from a league's friendly too: Brøndby from New England's preseason game, MLS's page with
    // "本季還沒有比賽", Jay 12-19. Its own league, Danish Superliga, is the one shown.)
    const abroadP = espn ? Promise.all([infoP, homeP]).then(([i, h]) => ((LEAGUES[league]?.cup && !(h?.key && h.key !== league && LEAGUES[h.key] && !LEAGUES[h.key].cup)) || (h?.slug && !h.key) ? clubAbroad(league, i, h) : null)).catch(() => null) : null;
    const [info, all, groups, hurt = null, home, abroad = null] = espn
      ? await Promise.all([infoP, teamSchedule(league, id).catch(() => []), hasStandings(league) ? freshStandings(league).catch(() => null) : null, leagueInjuries(league).catch(() => null), homeP, abroadP])
      : await ownTeam(league, id, fallback);
    const away = abroad?.league ? abroad : null;
    const outside = Boolean(home && !home.key && home.name);
    // Opened from a European cup: the club's own league too (義甲 第 3 名 ·
    // 4勝2和1敗), a tap to its page there (Jay, 2026-10-21); the record
    // beside the cup's place the cup's own.
    const domestic = LEAGUES[league]?.cup && home?.key && home.key !== league && LEAGUES[home.key] && !LEAGUES[home.key].cup ? home.key : null;
    const domBox = domestic ? el('button', { class: 'team-domestic', type: 'button', hidden: true, onclick: () => openTeam(domestic, id, fallback) }) : null;
    if (domestic)
      freshStandings(domestic)
        .then(g => {
          const p = placeOf(g, id);
          if (!p) return;
          const st = p.row.stats;
          const wdl = [st.W, st.D, st.L].every(v => v != null && v !== '') ? W(`${st.W}勝${st.D}和${st.L}敗`, `${st.W}-${st.D}-${st.L}`) : '';
          put(domBox, leagueChip(domestic, true), el('span', { class: 'td-text', text: [W(`第 ${p.pos} 名`, `${p.pos}${['th', 'st', 'nd', 'rd'][p.pos % 10 < 4 && Math.floor(p.pos / 10) !== 1 ? p.pos % 10 : 0]}`), wdl].filter(Boolean).join(' · ') }), el('span', { class: 'td-chev', 'aria-hidden': 'true', text: '›' }));
          domBox.hidden = false;
        })
        .catch(() => {});
    // Only the competitions Orbit Sports has: a friendly or another country's
    // cup has nothing of its own here (its table, its names, its page). And
    // a club's own league from ESPN (its games no page of their own).
    const every = [...all.filter(x => !x.other && LEAGUES[x.league]), ...(away?.games || [])].sort((a, b) => a.start.localeCompare(b.start));
    // Its competitions (ours, and a club's own league), the one shown first among them.
    const compOf = x => (x.abroad ? 'abroad' : x.league);
    const compKeys = [...new Set(every.map(compOf))];
    if (!compKeys.includes(league) && !away) compKeys.unshift(league);
    // (No game of the league it's opened from, a friendly's guest: its own league's shown.)
    if (away && scope === league && !compKeys.includes(league)) scope = 'abroad';
    const sched = scope === 'all' ? every : every.filter(x => compOf(x) === (scope === 'abroad' ? 'abroad' : league));
    const now = Date.now();
    const played = sched.filter(x => x.status.state === 'post' && !x.status.void);
    const upcoming = sched.filter(x => x.status.state !== 'post' && !x.status.void && Date.parse(x.start) > now - 4 * 3_600_000);
    const side = { id: info.id, name: info.name, en: info.en, logo: info.logo };
    const followBtn = followButton(() => ctx.isFollowed(league, id), () => ctx.toggleFollow(league, side));
    const place = placeOf(groups, id);
    // A club in several competitions: each game says which.
    const comps = new Set(sched.map(x => x.other || x.league)).size > 1;
    const resultOf = x => resultFor(x, id);
    // Its form in the competition it's opened from, as the record and place
    // beside it are (leagueForm); 戰績 below keeps every competition. A club
    // from outside our leagues, or with under three games there yet: all of them.
    const inLeague = outside ? null : leagueForm(played, id, league);
    const formFrom = inLeague || played;
    const form = formFrom.slice(-5).filter(x => x.home && x.away).map(resultOf).filter(Boolean);
    // Games played before the table's first are preseason ones, and so is ESPN's record then: said so.
    const pre = Boolean(groups?.length) && !groups.some(tableStarted) && played.length > 0;
    // (ESPN's record is the club's league's: in a cup, the cup's own from its table, W-D-L.)
    const cupRecord = domestic && place && [place.row.stats.W, place.row.stats.D, place.row.stats.L].every(v => v != null && v !== '') ? `${place.row.stats.W}-${place.row.stats.D}-${place.row.stats.L}` : '';
    const record = [pre ? W('季前賽', 'Preseason') : '', cupRecord || (outside || domestic ? '' : info.record) || ownRecord(played.filter(x => !x.abroad), resultOf)].filter(Boolean).join(' ');
    // The numbers that matter in the sport, in one strip.
    const sport = LEAGUES[league]?.sport;
    const want = sport === 'soccer' ? ['GP', 'W', 'D', 'L', 'GD', 'P'] : ['W', 'L', 'PCT', 'GB', 'STRK'];
    const stats = place ? want.filter(k => place.row.stats[k] != null && place.row.stats[k] !== '').slice(0, 5) : [];
    // 連勝敗 from the games the form's chips are (Jay 2026-11-06, the Brewers:
    // the table's W5 was the regular season's end, the chips the World
    // Series' 勝勝勝敗勝); the table's while it's preseason.
    // Every such game, not only the chips' five (Jay 2026-11-06, the
    // Warriors: six wins in a row read W5).
    const streakFrom = (outside ? null : leagueForm(played, id, league, Infinity, Infinity)) || played;
    const streak = pre ? '' : streakOf(streakFrom.filter(x => x.home && x.away).map(resultOf));
    const statOf = k => (k === 'STRK' && streak ? streak : place.row.stats[k]);
    const strip = place
      ? el('div', { class: 'team-strip' }, [
          el('div', { class: 'ts-cell lead' }, [el('strong', { class: 'num', text: String(place.pos) }), el('small', { class: 'q-fit', text: (groups || []).length > 1 && place.group && !/20\d\d/.test(place.group) ? shortGroup(groupName(place.group, L())) : W('排名', 'Place') })]),
          ...stats.map(k => el('div', { class: 'ts-cell' }, [el('strong', { class: 'num', text: statOf(k) }), el('small', { text: colLabel(k) })]))
        ])
      : null;
    const next = upcoming[0];
    // Its own league's place: 葡超 第 2 名 · 8勝1和1敗, a tap to that table.
    const ord = n => `${n}${['th', 'st', 'nd', 'rd'][n % 10 < 4 && Math.floor(n / 10) !== 1 ? n % 10 : 0]}`;
    const awayBox = away?.place
      ? (() => {
          const st = away.place.row.stats;
          const wdl = [st.W, st.D, st.L].every(v => v != null && v !== '') ? W(`${st.W}勝${st.D}和${st.L}敗`, `${st.W}-${st.D}-${st.L}`) : '';
          const chip = el('span', { class: 'league-tag' }, [el('span', { class: 'league-badge lg-mark' }, [logoPicture(away.league.logo, away.league.dark, 'league-img', () => null)]), el('span', { text: away.league.name })]);
          return el('button', { class: 'team-domestic', type: 'button', onclick: () => ((view = 'table'), paint(), body.scrollIntoView({ behavior: 'smooth', block: 'start' })) }, [chip, el('span', { class: 'td-text', text: [W(`第 ${away.place.pos} 名`, ord(away.place.pos)), wdl].filter(Boolean).join(' · ') }), el('span', { class: 'td-chev', 'aria-hidden': 'true', text: '›' })]);
        })()
      : null;
    // One competition or all of them (a club in 英超 and 歐冠, the FA Cup):
    // chips when it plays in more than one of ours; a tap draws the page for that one.
    const compName = k => (k === 'abroad' ? away?.league?.name || '' : leagueName(k, L()));
    const compChips = compKeys.length > 1 ? [...compKeys.map(k => [k, compName(k)]), ['all', W('全部', 'All')]] : [];
    const compBox = compChips.length
      ? el('div', { class: 'team-comps' }, [
          segmented(compChips, scope === 'all' ? 'all' : scope === 'abroad' ? 'abroad' : league, k => {
            if (k === 'abroad') return openTeam(league, id, fallback, { into: s, scope: 'abroad', tab: view });
            openTeam(k === 'all' ? league : k, id, fallback, { into: s, scope: k === 'all' ? 'all' : k, tab: view });
          }, 'scroll stage-filter', { chips: true })
        ])
      : null;
    const tabsBox = el('div');
    const body = el('div', { class: 'team-tab' });
    swipeTabs(body, () => ({ list: views.map(v => v[0]), now: view, go: k => ((view = k), paint()) }));
    // The same tabs, in the same order, on every team, player, league and
    // game (Jay 2026-10-30, "information is here and there"): 概況 the
    // glance, 賽程 every game (to come, then results), 數據 the numbers
    // (the team's own ranked in its league, then 隊內排行), 陣容, 排名.
    const leaders = (!outside || away) && hasLeaders(sport, LEAGUES[league]?.espn);
    const ranksOn = espn && !outside && !away && ['basketball', 'baseball', 'soccer'].includes(sport);
    const views = [['overview', W('概況', 'Overview')], ['games', W('賽程', 'Games')]];
    if (leaders || ranksOn) views.push(['stats', W('數據', 'Stats')]);
    // (TPBL's from its own site, Core's /tpbl/roster/: Jay 12-06, "better coverage of 陣容".)
    if ((espn && !outside) || league === 'tpbl') views.push(['roster', W('陣容', 'Roster')]);
    if (place || away?.place) views.push(['table', W('排名', 'Table')]);
    let view = views.some(v => v[0] === tab) ? tab : 'overview';
    let rosterList = null;
    let leadersData = leaders ? undefined : null;
    let ranksData = ranksOn ? undefined : null;
    let teamPick = null;
    let shownResults = 10;
    // (接下來 as 已結束: a few weeks first, the rest a tap away; an NBA side's 15 reached only 1/9 where a
    // Premier League club's reached March, Jay 12-13.)
    let shownAhead = AHEAD_STEP;
    // 賽程's switch: 'next' (接下來) or 'done' (已結束).
    let gamesPart = 'next';
    let allTables = null;
    // Each tab's page kept once drawn: back to 概況 from 賽程 is the same
    // page (its logos, its place), drawn again only when what it shows came in.
    const kept = new Map();
    const fresh = () => kept.clear();
    // (How many 數據領先 this league's teams had, for the card held in its shape before it comes.)
    const leadKey = `sports.teamLeadersN.v1:${league}`;
    const leadN = (() => {
      try {
        return Number(localStorage.getItem(leadKey)) || (sport === 'soccer' ? 10 : 6);
      } catch {
        return sport === 'soccer' ? 10 : 6;
      }
    })();
    if (leaders)
      teamLeaders(league, id)
        .then(d => {
          leadersData = d;
          try {
            if (d?.stats.length) localStorage.setItem(leadKey, String(d.stats.length));
          } catch {}
        })
        .catch(() => (leadersData = null))
        .then(() => (fresh(), (view === 'overview' || view === 'stats') && paint()));
    if (ranksOn)
      teamStatRanks(league, id)
        .then(d => (ranksData = d))
        .catch(() => (ranksData = null))
        .then(() => (fresh(), (view === 'overview' || view === 'stats') && paint()));
    // The cards still being read, held in their shape (kit waiting): nothing under them moves when they land.
    const leadersHeld = () => holdShape(teamLeadersCard({ stats: Array.from({ length: leadN }, (_, i) => ({ key: `k${i}`, zh: '進球', en: 'Goals', list: [{ stand: true, name: 'A. Player', full: 'A. Player', value: '0' }] })) }, league));
    const ranksHeld = (all = false) => holdShape(card(all ? W('球隊數據', 'Team stats') : W('聯盟排名', 'League ranks'), el('div', {}, [el('div', { class: `q-rows-full q-rows-keep stat-grid${all ? ' dense' : ''}` }, Array.from({ length: all ? 16 : 6 }, () => tile('評分', '0.0', '第 1 名'))), all ? null : goBar(W('全部球隊數據', 'All team stats'), () => {})]), { sub: '共 30 隊' }));
    // 隊內排行: its chips redraw this list alone (the page stays where it is).
    const lbBox = el('div', { class: 'lb-team' });
    const paintLb = () => {
      const d = { ...leadersData, stats: leadersData.stats.filter(st => st.list.length > 1) };
      const st = d.stats.find(x => x.key === teamPick) || d.stats[0];
      put(lbBox, el('p', { class: 'mini-h lb-head', text: W('隊內排行', 'Within the team') }), leagueLeadersView(d, league, { oneTeam: true, pick: st.key, onPick: k => ((teamPick = k), paintLb()) }));
      return lbBox;
    };
    // A game in a list as every list draws it: the result's row (its date, the other side, the score), a tap opens it.
    const mixed = new Set(played.map(g => g.other || g.league)).size > 1;
    // Under the other side: the competition where the list mixes them, and the round (英超 · 第 16 輪), filled in once its season's read.
    const compLine = x => {
      const comp = mixed ? (x.other ? otherName(x.other, en) : leagueName(x.league, L())) : '';
      const line = el('small', { class: 'res-comp' });
      const fill = load => {
        line.textContent = [comp, roundTag(x, L(), load)].filter(Boolean).join(' · ');
        line.hidden = !line.textContent;
      };
      fill(() => line.isConnected && fill());
      return line;
    };
    const resultRow = x => {
      const r = resultOf(x);
      const them = x.home.id === String(id) ? x.away : x.home;
      const at = x.home.id === String(id) ? 'vs' : '@';
      const score = x.home.id === String(id) ? `${x.home.score}-${x.away.score}` : `${x.away.score}-${x.home.score}`;
      return el(x.abroad ? 'div' : 'button', x.abroad ? { class: 'res-row abroad' } : { class: 'res-row', type: 'button', disabled: x.status?.void ? true : null, onclick: () => ctx.openEvent(x) }, [
        el('span', { class: 'res-date num', text: localDate(Date.parse(x.start)).slice(5).replace('-', '/') }),
        el('span', { class: 'res-opp' }, [el('small', { class: 'muted', text: at }), logo(them.logo, them.name, 'xs'), el('span', { class: 'res-name' }, [el('span', { text: them.short || them.name }), compLine(x)])]),
        el('span', { class: `result-pill ${r === 'W' ? 'w' : r === 'L' ? 'l' : 'd'}`, text: `${en ? r : { W: '勝', L: '敗', D: '和' }[r]} ${score}` })
      ]);
    };
    const block = (head, node) => el('div', { class: 'team-next' }, [el('p', { class: 'mini-h', text: head }), node]);
    // The season in its splits, counted from its games in this competition: home, away, the last ten, scored and let in a game.
    const splitCard = () => {
      // (Every game of it this season, not the hero's last five.)
      const list = (inLeague ? played.filter(x => x.league === league) : played).filter(x => x.home && x.away && !x.abroad && x.home.score !== '' && x.away.score !== '');
      if (list.length < 3) return null;
      const mine = x => (x.home.id === String(id) ? x.home : x.away);
      const theirs = x => (x.home.id === String(id) ? x.away : x.home);
      const at = (k, f) => ownRecord(list.filter(f), resultOf) || '0-0';
      const avg = f => (list.reduce((n, x) => n + Number(f(x).score || 0), 0) / list.length).toFixed(sport === 'soccer' ? 2 : 1);
      const scored = { soccer: W('場均進球', 'Scored a game'), baseball: W('場均得分', 'Runs a game'), basketball: W('場均得分', 'Points a game') }[sport] || W('場均得分', 'Scored a game');
      const let_ = { soccer: W('場均失球', 'Conceded a game'), baseball: W('場均失分', 'Runs allowed'), basketball: W('場均失分', 'Points allowed') }[sport] || W('場均失分', 'Allowed a game');
      const last = list.slice(-10);
      return card(
        W('本季戰績', 'This season'),
        el('div', { class: 'q-rows-full q-rows-keep stat-grid' }, [
          tile(W('主場', 'Home'), at('h', x => x.home.id === String(id))),
          tile(W('客場', 'Away'), at('a', x => x.away.id === String(id))),
          list.length > 10 ? tile(W('近 10 場', 'Last 10'), ownRecord(last, resultOf)) : null,
          tile(scored, avg(mine)),
          tile(let_, avg(theirs)),
          // (Six with 近 10 場, two full rows: 勝率, the season's wins of its games.)
          list.length > 10 ? tile(W('勝率', 'Win %'), `${Math.round((list.filter(x => resultOf(x) === 'W').length / list.length) * 100)}%`) : null
        ].filter(Boolean)),
        { sub: formFrom === inLeague ? leagueName(league, L()) : '' }
      );
    };
    // Where it stands among the league's teams, its best places first (a
    // player's 聯盟排名, the same card); a tap to 數據 for every one.
    const ranksCard = (all = false) => {
      if (!ranksData?.ranks.length) return null;
      const list = all ? ranksData.ranks : [...ranksData.ranks].sort((a, b) => a.rank - b.rank).slice(0, 6);
      const of = Math.max(...ranksData.ranks.map(r => r.of));
      return card(
        all ? W('球隊數據', 'Team stats') : W('聯盟排名', 'League ranks'),
        el('div', {}, [
          el('div', { class: `q-rows-full q-rows-keep stat-grid${all ? ' dense' : ''}` }, list.map(r => tile(en ? r.stat.en : r.stat.zh, r.value, W(`第 ${r.rank} 名`, `#${r.rank}`)))),
          all ? null : goBar(W('全部球隊數據', 'All team stats'), () => ((view = 'stats'), paint()))
        ]),
        { sub: [all ? leadersSeason(ranksData.data, sport, en) : '', W(`共 ${of} 隊`, `of ${of}`)].filter(Boolean).join(' · ') }
      );
    };
    const paint = () => {
      put(tabsBox, segmented(views, view, v => ((view = v), paint()), '', { seg: true }));
      tabLayout(body, view, TEAM_FLOW);
      if (kept.has(view)) return put(body, ...kept.get(view));
      const keep = nodes => (kept.set(view, nodes), put(body, ...nodes));
      if (view === 'overview') {
        const last = [...played].reverse().find(x => !x.abroad);
        const parts = [
          next ? block(nextWord(next, L()), el('div', { class: 'q-card list' }, [eventRow(next, { league: comps, round: true })])) : null,
          last ? block(W('上一場', 'Last game'), el('div', { class: 'q-card list results-list' }, [resultRow(last)])) : null,
          teamInjuryCard(hurt?.[id], league),
          splitCard(),
          ranksData === undefined ? ranksHeld() : ranksCard(),
          leadersData === undefined ? leadersHeld() : leadersData?.stats.length ? teamLeadersCard(leadersData, league) : null
        ].filter(Boolean);
        keep(parts.length ? parts : [empty(W('本季還沒有比賽。', 'No games yet this season.'))]);
      }
      if (view === 'games') {
        const results = [...played].reverse();
        const more = results.length > shownResults ? moreToggle({ more: W(`再看 ${Math.min(10, results.length - shownResults)} 場`, `Show ${Math.min(10, results.length - shownResults)} more`), less: null, onToggle: () => ((shownResults += 10), kept.delete('games'), paint()) }) : null;
        const page = aheadPage(upcoming, shownAhead);
        const moreAhead = page.more ? moreToggle({ more: W(`再看 ${page.more} 場`, `Show ${page.more} more`), less: null, onToggle: () => ((shownAhead += AHEAD_STEP), kept.delete('games'), paint()) }) : null;
        const ahead = () => el('div', {}, [twoCols(el('div', { class: 'q-card list' }, withSeasonBreak(page.rows, league, x => eventRow(x, { league: comps, round: true })))), moreAhead]);
        const done = () => el('div', {}, [twoCols(el('div', { class: 'q-card list results-list' }, results.slice(0, shownResults).map(resultRow))), more]);
        // (Both: 接下來 and 已結束 a switch under the tabs, one list at a time, as a game's 球隊 and 球員:
        // Jay 2026-12-07, "an easy switch between upcoming and finish game … a tab with two micro tab".)
        if (upcoming.length && results.length) {
          const part = gamesPart === 'done' ? 'done' : 'next';
          keep([
            el('div', { class: 'match-sub' }, [segmented([['next', W('接下來', 'Coming up')], ['done', W('已結束', 'Results')]], part, v => ((gamesPart = v), kept.delete('games'), paint()), 'match-part')]),
            el('div', { class: 'team-next' }, [part === 'next' ? ahead() : done()])
          ]);
        } else
          keep(
            upcoming.length || results.length
              ? [upcoming.length ? block(W('接下來', 'Coming up'), ahead()) : block(W('已結束', 'Results'), done())]
              : [empty(W('本季還沒有賽程。', 'Nothing scheduled this season yet.'))]
          );
      }
      if (view === 'roster') {
        if (!rosterList) {
          put(body, spinner());
          roster(league, id, info.home)
            .then(list => ((rosterList = list), view === 'roster' && paint()))
            .catch(() => put(body, empty(T('failed'))));
          return;
        }
        put(
          body,
          byPosition(rosterList, sport).map(g =>
            el('div', { class: 'q-card pad fx-card' }, [
              g.name ? el('p', { class: 'mini-h', text: g.name }) : null,
              squadList(g.players, league, sport, p => [posZh(p.pos, sport, L()), p.age ? (en ? `${p.age}` : `${p.age} 歲`) : ''].filter(Boolean).join(' · '), { hurt: true })
            ])
          )
        );
      }
      if (view === 'stats') {
        // The team's own numbers, each ranked among the league's; then each stat's leader and the team's own list of it (隊內排行).
        // (Each held in its shape while it's read.)
        const ranked = leadersData?.stats.some(st => st.list.length > 1);
        const parts = [
          ranksData === undefined ? ranksHeld(true) : ranksCard(true),
          leadersData === undefined ? leadersHeld() : leadersData?.stats.length ? teamLeadersCard(leadersData, league) : null,
          ranked ? paintLb() : null
        ].filter(Boolean);
        keep(parts.length ? parts : [empty(W('本季還沒有數據。', 'No numbers yet this season.'))]);
      }
      if (view === 'table' && scope === 'all' && compKeys.length > 1) {
        // Every competition's table it's in, this one first (a cup without a table, the FA Cup's: none).
        if (!allTables) {
          allTables = Promise.all(compKeys.filter(k => k !== 'abroad' && hasStandings(k)).map(k => (k === league ? Promise.resolve(groups) : freshStandings(k).catch(() => null)).then(g => [k, g])));
          allTables.then(list => ((allTables = list), view === 'table' && paint()));
        }
        if (allTables instanceof Promise) return put(body, spinner());
        const parts = allTables.flatMap(([k, gs]) => {
          const g = (gs || []).find(x => x.rows.some(r => r.id === String(id)));
          return g ? [standingsTables([{ ...g, name: [leagueName(k, L()), (gs.length > 1 && g.name) || ''].filter(Boolean).join(' · ') }], k, { mark: [String(id)], compact: true })] : [];
        });
        const home = away?.place ? standingsTables([{ ...away.group, name: away.league.name }], league, { mark: [String(id)], compact: true, open: false }) : null;
        return put(body, parts.length || home ? el('div', { class: 'stack' }, [home, ...parts]) : empty(T('noStandings')));
      }
      if (view === 'table') {
        const g = (groups || []).find(x => x.rows.some(r => r.id === String(id)));
        // Its own league's table first (its rows open nothing), then the cup's.
        const home = away?.place ? standingsTables([{ ...away.group, name: away.league.name }], league, { mark: [String(id)], compact: true, open: false }) : null;
        put(body, home || g ? el('div', { class: 'stack' }, [home, g ? standingsTables([home ? { ...g, name: g.name || leagueName(league, L()) } : g], league, { mark: [String(id)], compact: true }) : null]) : empty(T('noStandings')));
      }
    };
    // (Its own colour, bold, white on it: wpline heroColor.)
    const tint = cardColor(info.color, info.alt);
    put(
      content,
      el('div', { class: `team-hero${tint ? ' tinted' : ''}`, style: tint ? `--hero:${tint}` : null }, [
        logo(info.logo, info.name, 'xl'),
        el('div', { class: 'team-hero-text' }, [
          el('h3', { text: info.name }),
          info.en && info.en !== info.name ? el('small', { class: 'muted', text: info.en }) : null,
          outside && !away ? el('small', { class: 'muted team-home' }, [compWord(home.name, en) || zhLater(home.name, 'en')]) : null,
          el('p', { class: 'team-hero-sub' }, joinNodes([form.length ? '' : record, place ? el('span', { class: 'nowrap', text: W(`${leagueName(league, L())}${groups.length > 1 && place.group ? ` ${groupName(place.group, 'zh')} · ` : ''}第 ${place.pos} 名`, `${place.pos}${['th', 'st', 'nd', 'rd'][place.pos % 10 < 4 && Math.floor(place.pos / 10) !== 1 ? place.pos % 10 : 0]} in ${groups.length > 1 && place.group ? groupName(place.group, 'en') : `the ${leagueName(league, L())}`}`) }) : !away && (!groups || groups.some(tableStarted)) ? standingZh(info.standing, L()) : ''].filter(Boolean), ' · ')),
          domBox,
          awayBox,
        ]),
        followBtn,
        // (Under the name and 追蹤 both, so the record and the last games fit whole.)
        form.length ? el('div', { class: 'hero-form', 'aria-label': formFrom === inLeague ? W(`${leagueName(league, L())}近 ${form.length} 場`, `Last ${form.length} in the ${leagueName(league, L())}`) : W(`近 ${form.length} 場`, `Last ${form.length}`) }, [record ? el('span', { class: 'hero-record num', text: record }) : null, resultPills(form)]) : null
      ]),
      strip,
      compBox,
      tabsBox,
      body
    );
    paint();
  } catch {
    put(content, kitUI.empty({
      cls: 'fx-unavailable',
      title: T('failed'),
      action: { label: T('schedule'), onTap: () => ctx.openLeague(league, 'games') }
    }));
  }
}
// 數據領先 of a team or a league (lib/leaders.mjs), the regular season's.
// A team's: each stat's leader, two to a row, as a game's sheet has them
// (one flow: the same faces, the same taps). A league's (`teamOf`: a team
// by id, from its table): one stat at a time (its chips), the top ten, each
// with his team.
const leaderLabel = (st, sport, en) => (st.perGame ? (en ? `${st.en} per game` : `場均${st.zh}`) : en ? st.en : st.zh);
const leadersSeason = (data, sport, en) => (data?.season?.name ? `${data.season.name}${sport === 'soccer' || sport === 'racing' ? '' : en ? ' regular season' : ' 例行賽'}` : '');
// One without an ESPN id: found by name in ESPN's search (the one in this
// league, else the first footballer), then opened.
const openLeader = async (league, x) => {
  if (x.id) return ctx.openPlayer(league, x.id, { name: x.full || x.name, logo: x.headshot });
  const found = await proxyJson(`https://site.api.espn.com/apis/search/v2?query=${encodeURIComponent(x.full || x.name)}&limit=12`, { ttl: 24 * 3_600_000 })
    .then(parseSearch)
    .catch(() => null);
  const p = found?.players.find(y => y.league === league) || found?.players.find(y => LEAGUES[y.league]?.sport === 'soccer') || found?.players[0];
  // (Under the league he was opened from: ESPN's search places a player by
  // his last competition, a Nations League in an international break.)
  if (p) ctx.openPlayer(league, p.id, { name: x.full || x.name, logo: x.headshot });
};
// Season-long markets (lib/futures.mjs, Polymarket's), Jay 2026-12-07.
// 排名's 奪冠機率: the few with a chance of the title, a row each (its
// logo, name, chance), the likeliest stressed; each opens its team. While
// it's read, its shape held (never popping in under the table's head).
// `rows`: the table's rows (each one's Chinese name and logo, by its English).
const pmPct = (n, cls = '') => el('b', { class: `fo-pct num${cls}` }, [String(n), el('small', { text: '%' })]);
const bestMatch = (name, list, namesOf) => {
  let best = null;
  let top = 0;
  for (const x of list) {
    const n = Math.max(...namesOf(x).filter(Boolean).map(y => nameScore(name, y)), 0);
    if (n > top) (top = n), (best = x);
  }
  return top >= 4 ? best : null;
};
// (Two to a row, no source named, a card's room apart from the table under it: it stood a row a
// team as tall as half the screen, stuck to the table, Jay 12-07. 總冠軍 where the title is the
// play-offs': MLS's first place is another prize.)
// (`off`: between seasons, leagues.mjs offSeason: the market is next season's, said in the head, Jay
// 12-09. Never a start date: a list's first game is spring training's, not opening day's.)
export const nextSeasonTag = (off, en) => (off ? el('small', { class: 'fo-next', text: en ? 'Next season' : '下季' }) : null);
// (Who goes down on a second page, a swipe across, or a tap on its name in the head: Jay 12-20,
// "make this a swipable card and let user swipe to the relegation rate". Each page its own list.)
export function titleOddsCard(list, rows, league, { held = false, final = false, off = false, relegated = [], down = 1 } = {}) {
  const en = L() === 'en';
  const titleWord = final ? (en ? 'Championship odds' : '總冠軍機率') : en ? 'Title odds' : '奪冠機率';
  if (held) return el('div', { class: 'q-card pad fx-card fo-card fo-title', 'aria-hidden': 'true' }, [el('div', { class: 'card-h row' }, [el('span', { text: titleWord }), nextSeasonTag(off, en)]), el('div', { class: 'fo-strip' }, Array.from({ length: 6 }, () => el('div', { class: 'fo-team' }, [el('span', { class: 'q-skel fo-skel-logo' }), el('span', { class: 'q-skel q-skel-line fo-skel-name' }), el('span', { class: 'q-skel q-skel-line fo-skel-pct' })])))]);
  // (Lit: the favourite, or for 降級機率 as many as go straight down, Jay 12-20.)
  const strip = (items, lit = 0) => {
    const top = items[0]?.pct;
    // (Every name one size, the longest's, a long one wrapping at it: kit .q-fit-same, Jay 12-14.)
    return el('div', { class: 'fo-strip q-fit-same', 'data-fit-min': '0.9' }, items.map(x => {
      const r = bestMatch(x.name, rows, r => [r.en, r.name, r.short]);
      const kids = [r ? logo(r.logo, r.name, 'sm') : el('span', { class: 'logo sm fo-nologo', text: x.name.slice(0, 1) }), el('span', { class: 'fo-name q-fit-wrap', text: nameWords(r ? r.short || r.name : x.name).join('\u200b') }), pmPct(x.pct, (lit ? items.indexOf(x) < lit : x.pct === top) ? ' fav' : '')];
      return r?.id ? el('button', { class: 'fo-team', type: 'button', onclick: () => ctx.openTeam(league, String(r.id), r) }, kids) : el('div', { class: 'fo-team' }, kids);
    }));
  };
  const pages = [list.length ? [titleWord, strip(list)] : null, relegated.length ? [en ? 'Relegation odds' : '降級機率', strip(relegated, down)] : null].filter(Boolean);
  if (pages.length < 2) return el('div', { class: 'q-card pad fx-card fo-card fo-title' }, [el('div', { class: 'card-h row' }, [el('span', { text: pages[0]?.[0] || titleWord }), nextSeasonTag(off, en)]), pages[0]?.[1] || null]);
  const box = el('div', { class: 'fo-pages', 'data-noswipe': '', 'data-no-sheet-swipe': '' }, pages.map(([, body]) => el('div', { class: 'fo-page' }, [body])));
  const tabs = pages.map(([word], i) => el('button', { class: 'fo-tab', type: 'button', 'aria-pressed': String(i === 0), text: word, onclick: () => box.scrollTo({ left: box.children[i].offsetLeft - box.children[0].offsetLeft, behavior: 'smooth' }) }));
  // The page in view: its name lit in the head.
  box.addEventListener('scroll', () => {
    const at = Math.round(box.scrollLeft / Math.max(1, box.clientWidth));
    tabs.forEach((b, i) => b.setAttribute('aria-pressed', String(i === at)));
  }, { passive: true });
  return el('div', { class: 'q-card pad fx-card fo-card fo-title fo-paged' }, [el('div', { class: 'card-h row fo-head' }, [el('span', { class: 'fo-tabs' }, tabs), nextSeasonTag(off, en)]), box]);
}
// 數據's 獎項機率: each award (MVP, 新人王, 金靴) its likeliest three, a
// column each as 本季數據領先's; a player the league's lists know has his
// face and opens him (by his name: Polymarket's are English, as ESPN's are).
export function awardOddsCard(awards, known, league, { held = false, off = false } = {}) {
  const en = L() === 'en';
  // (One award, football's 金靴: named in the head, its three a row each, the chance beside the name;
  // under it the card was half empty, Jay 12-07.)
  const one = awards.length === 1 ? awards[0] : null;
  const head = el('div', { class: 'card-h row' }, [el('span', { text: one ? (en ? `${one.en} odds` : `${one.zh}機率`) : en ? 'Award odds' : '獎項機率' }), nextSeasonTag(off, en)]);
  if (held) return el('div', { class: 'q-card pad fx-card fo-card', 'aria-hidden': 'true' }, [el('div', { class: 'card-h row' }, [el('span', { text: en ? 'Award odds' : '獎項機率' }), nextSeasonTag(off, en)]), el('div', { class: 'q-skel-lines fo-held' }, Array.from({ length: 3 }, () => el('span', { class: 'q-skel' })))]);
  const people = (known?.stats || []).flatMap(s => s.list);
  const cols = leaderCols(
    awards.map(a =>
      el('div', { class: 'fo-award' }, [
        one ? null : el('p', { class: 'mini-h', text: en ? a.en : a.zh }),
        ...a.list.map((x, i) => {
          const p = bestMatch(x.name, people, y => [y.full, y.name]);
          const who = p || { name: x.name, full: x.name };
          return el('button', { class: 'leader fo-person', type: 'button', onclick: () => openLeader(league, who) }, [personPic({ ...who, name: who.full || who.name }, league, 'sm round'), el('span', { class: 'leader-text' }, [el('span', {}, [fitName(el('strong'), playerName(who.full || who.name, 'full', who.name), shortWords(who.full || who.name)), pmPct(x.pct, i === 0 ? ' fav' : '')])])]);
        })
      ])
    )
  );
  // (Football's one award, 金靴: its three the card's whole width.)
  if (awards.length === 1) cols.classList.add('fo-one');
  return el('div', { class: 'q-card pad fx-card fo-card' }, [head, cols]);
}
export function teamLeadersCard(data, league) {
  const sport = LEAGUES[league]?.sport;
  const en = L() === 'en';
  return card(
    T('leaders'),
    leaderCols(
      data.stats.map(st => {
        const x = st.list[0];
        return el('button', { class: 'leader', type: 'button', onclick: () => openLeader(league, x) }, [personPic({ ...x, name: x.full || x.name }, league, 'sm round'), el('span', { class: 'leader-text' }, [fitLine(el('small', { class: 'one-line', text: leaderLabel(st, sport, en) })), el('span', {}, [fitName(el('strong'), playerName(x.full || x.name, 'full', x.name), shortWords(x.full || x.name)), el('b', { class: 'num', text: x.value })])])]);
      })
    ),
    { sub: leadersSeason(data, sport, en) }
  );
}
// (The first 25, then 25 more a tap, to the hundred.)
const LB_STEP = 25;
export function leagueLeadersView(data, league, { teamOf = () => null, pick = null, onPick = () => {}, wide = false, oneTeam = false } = {}) {
  const sport = LEAGUES[league]?.sport;
  const en = L() === 'en';
  const chosen = data.stats.find(x => x.key === pick) || data.stats[0];
  const st = chosen;
  const side = wide && splitWide(data.stats);
  const chips = data.stats.length > 1 && !side ? segmented(data.stats.map(x => [x.key, en ? x.en : x.zh]), st.key, onPick, 'scroll stage-filter') : null;
  // (Level on the number, level in the list: four on 3 assists are all 2nd.)
  const list = st.list;
  const rankOf = i => list.findIndex(y => y.value === list[i].value) + 1;
  const bars = side && lbBars(list);
  const row = (x, i) => {
    // (A team's own 隊內排行: its name under each player says nothing; football's read 「Manchester United」 under every one, 11-12.)
    const t = oneTeam ? null : teamOf(x.team, x);
    return el('button', { class: 'lb-row', type: 'button', onclick: () => openLeader(league, x) }, [
      el('span', { class: 'lb-rank num', text: String(rankOf(i)) }),
      personPic({ ...x, name: x.full || x.name }, league, 'sm round'),
      el('span', { class: 'lb-name' }, [fitName(el('strong', { class: 'one-line' }), x.full || x.name, x.full && x.name !== x.full ? x.name : shortWords(x.full || x.name)), t ? fitLine(el('small', { class: 'one-line' }, [teamTag(t, t.short || t.name, league, { tap: false })])) : x.teamName && !oneTeam ? fitLine(el('small', { class: 'one-line', text: !en && x.teamZh ? x.teamZh : x.teamName })) : null]),
      lbBar(x, list, chosen.low, bars),
      el('b', { class: 'lb-value num', text: x.value })
    ]);
  };
  const box = el('div', { class: `lb-list${bars ? ' bars' : ''}` }, list.slice(0, LB_STEP).map(row));
  let shown = Math.min(LB_STEP, list.length);
  const more = moreToggle({
    less: null,
    onToggle: () => {
      box.append(...list.slice(shown, shown + LB_STEP).map((x, j) => row(x, shown + j)));
      shown = Math.min(list.length, shown + LB_STEP);
      label();
    }
  });
  const label = () => {
    more.set(false, en ? `Show ${Math.min(LB_STEP, list.length - shown)} more` : `再看 ${Math.min(LB_STEP, list.length - shown)} 位`, null);
    more.hidden = shown >= list.length;
  };
  label();
  const sub = [leadersSeason(data, sport, en), list.length > 10 ? (en ? `top ${list.length}` : `前 ${list.length} 名`) : ''].filter(Boolean).join(' · ');
  const ranking = card(leaderLabel(st, sport, en), el('div', {}, [box, more]), { sub });
  if (!side) return el('div', {}, [chips, ranking]);
  const lead = x => [personPic({ ...x, name: x.full || x.name }, league, 'sm round'), fitName(el('strong', { class: 'one-line' }), x.full || x.name, x.full && x.name !== x.full ? x.name : shortWords(x.full || x.name)), el('b', { class: 'num', text: x.value })];
  return statsSplit(`p:${league}`, data.stats, st.key, onPick, lead, en, ranking);
}

// 數據 on a wide page (a list and what it opens, side by side, DESIGN §10):
// the stats down the side, each with its leader (a tap shows its ranking),
// the chosen one's whole ranking beside them, each value's bar against the
// best one's; a phone (and a team's sheet) keeps the chips over the ranking.
// The side stays in sight (sticky, its own scroll when the stats are many:
// MLB's 23, football's 20-odd) and keeps its place when a stat is picked.
const splitWide = stats => stats.length > 1 && typeof document !== 'undefined' && document.documentElement.classList.contains('q-wide');
const sideTops = new Map();
function statsSplit(key, stats, chosen, onPick, leadOf, en, ranking) {
  const rows = stats.map(st => {
    const x = st.list[0];
    const on = st.key === chosen;
    return el('button', { class: 'lb-stat', type: 'button', 'aria-pressed': on ? 'true' : 'false', onclick: () => !on && onPick(st.key) }, [
      fitLine(el('span', { class: 'lb-stat-name one-line', text: en ? st.en : st.zh })),
      x && !x.stand ? el('span', { class: 'lb-stat-lead' }, leadOf(x, st)) : null
    ]);
  });
  const pane = el('div', { class: 'q-card lb-stats' }, rows);
  pane.addEventListener('scroll', () => sideTops.set(key, pane.scrollTop), { passive: true });
  // (Where it was, and the chosen one in sight.)
  requestAnimationFrame(() => {
    if (!pane.isConnected || pane.scrollHeight <= pane.clientHeight) return;
    const was = sideTops.get(key) || 0;
    const r = rows[stats.findIndex(st => st.key === chosen)];
    const top = r && (r.offsetTop < was || r.offsetTop + r.offsetHeight > was + pane.clientHeight) ? Math.max(0, r.offsetTop - 8) : was;
    if (top) pane.scrollTop = top;
  });
  return el('div', { class: 'lb-wide' }, [pane, ranking]);
}
// A value's bar, against the list's best (lower is better: the best's over
// it); none where the values aren't numbers. Drawn only on a wide ranking.
const lbNum = v => {
  const n = parseFloat(String(v ?? '').replace(/[^0-9.\-]/g, ''));
  return Number.isFinite(n) ? n : null;
};
// (Every list of numbers has its bars, or none does: drawn only where the
// values spread, some stats had them and the next one not, Jay 2026-11-06:
// "either show it all or don't show it all". Batting averages' bars are all
// long, and that's what they are; a list of no numbers, or of one row, none.)
const lbBars = list => {
  const ns = list.map(x => lbNum(x.value)).filter(n => n != null);
  return ns.length >= 2 && ns.some(n => n > 0);
};
function lbBar(x, list, low, on = true) {
  if (!on) return null;
  const best = lbNum(list[0]?.value);
  const n = lbNum(x.value);
  if (best == null || n == null || best <= 0 || n < 0) return null;
  const f = low ? (n > 0 ? best / n : 0) : n / best;
  return el('span', { class: 'lbr-bar', 'aria-hidden': 'true' }, [el('i', { style: `width:${Math.max(0, Math.min(1, f)) * 100}%` })]);
}

// A league's teams by one of their own numbers (lib/teamstats.mjs), as its
// players' are drawn: the stat's chips, then every team in its order, its
// place, logo and name; a tap opens its page. `teamOf(x)` the table's row
// for a team (its Chinese name, its id).
export function teamStatsView(data, league, { teamOf = () => null, pick = null, onPick = () => {}, wide = false } = {}) {
  const en = L() === 'en';
  const chosen = data.stats.find(x => x.key === pick) || data.stats[0];
  const list = chosen.list;
  const side = wide && splitWide(data.stats);
  const bars = side && lbBars(list);
  const chips = data.stats.length > 1 && !side ? segmented(data.stats.map(x => [x.key, en ? x.en : x.zh]), chosen.key, onPick, 'scroll stage-filter') : null;
  // (F1's teams: each its own badge and name (麥拉倫), a tap its page.)
  const crew = x => (data.racing ? { name: en ? x.en : f1Constructor(x.en).zh || x.en } : null);
  const row = x => {
    const c = crew(x);
    const t = c ? null : teamOf(x) || (x.id ? { id: x.id, name: x.name, short: x.short, logo: x.logo } : null);
    const name = c?.name || t?.short || t?.name || x.short || x.name;
    const kids = [el('span', { class: 'lb-rank num', text: String(x.rank) }), c ? constructorBadge(x.en, 'sm') : logo(t?.logo || x.logo, name, 'sm'), el('span', { class: 'lb-name' }, [fitLine(el('strong', { class: 'one-line', text: name }))]), lbBar(x, list, chosen.low, bars), el('b', { class: 'lb-value num', text: x.value })];
    if (c) return el('button', { class: 'lb-row', type: 'button', onclick: () => openConstructor({ id: '', name: x.en, en: x.en }) }, kids);
    return t?.id && hasTeamPage(league) ? el('button', { class: 'lb-row', type: 'button', onclick: () => ctx.openTeam(league, String(t.id), t) }, kids) : el('div', { class: 'lb-row' }, kids);
  };
  const sport = LEAGUES[league]?.sport;
  const sub = [data.season?.name ? `${data.season.name}${sport === 'soccer' ? '' : sport === 'racing' ? (en ? ' season' : ' 賽季') : en ? ' regular season' : ' 例行賽'}` : '', chosen.low ? (en ? 'lower is better' : '越低越好') : ''].filter(Boolean).join(' · ');
  const ranking = card(en ? chosen.en : chosen.zh, el('div', { class: `lb-list${bars ? ' bars' : ''}` }, list.map(row)), { sub });
  if (!side) return el('div', {}, [chips, ranking]);
  const lead = x => {
    const c = crew(x);
    const t = c ? null : teamOf(x) || (x.id ? { id: x.id, name: x.name, short: x.short, logo: x.logo } : null);
    const name = c?.name || t?.short || t?.name || x.short || x.name;
    return [c ? constructorBadge(x.en, 'sm') : logo(t?.logo || x.logo, name, 'sm'), fitLine(el('strong', { class: 'one-line', text: name })), el('b', { class: 'num', text: x.value })];
  };
  return statsSplit(`t:${league}`, data.stats, chosen.key, onPick, lead, en, ranking);
}
// "8-4-2" from a list of results (wins, draws, losses; no draws: "8-4").
function ownRecord(played, resultOf) {
  const n = { W: 0, D: 0, L: 0 };
  for (const x of played) if (x.home && x.away) n[resultOf(x)]++;
  return n.W + n.D + n.L ? (n.D ? `${n.W}-${n.D}-${n.L}` : `${n.W}-${n.L}`) : '';
}
// A team of a league ESPN doesn't cover (CPBL), from the league's own
// season: [info, its games, a table counted from every result].
async function ownTeam(league, id, fallback) {
  const events = (await seasonEvents(league).catch(() => [])).filter(e => e.kind === 'match' && e.home && e.away);
  const mine = events.filter(e => e.home.id === String(id) || e.away.id === String(id)).sort((a, b) => a.start.localeCompare(b.start));
  const me = mine.map(e => (e.home.id === String(id) ? e.home : e.away))[0] || fallback;
  const table = new Map();
  for (const e of events) {
    if (e.status.state !== 'post' || e.status.void) continue;
    const h = Number(e.home.score);
    const a = Number(e.away.score);
    if (!Number.isFinite(h) || !Number.isFinite(a)) continue;
    for (const [x, mine, theirs] of [[e.home, h, a], [e.away, a, h]]) {
      const row = table.get(x.id) || { id: x.id, name: x.name, short: x.short, en: x.en, logo: x.logo, W: 0, L: 0 };
      // A tie (called for the night) counts for neither.
      if (mine !== theirs) row[mine > theirs ? 'W' : 'L']++;
      table.set(x.id, row);
    }
  }
  const rows = [...table.values()]
    .map(r => {
      const pct = r.W + r.L ? r.W / (r.W + r.L) : 0;
      return { id: r.id, name: r.name, short: r.short, en: r.en, logo: r.logo, stats: { W: String(r.W), L: String(r.L), PCT: pctText(r.W, r.L) }, key: pct };
    })
    .sort((x, y) => y.key - x.key);
  if (rows.length) {
    const top = rows[0];
    for (const r of rows) r.stats.GB = gbText({ w: Number(top.stats.W), l: Number(top.stats.L) }, { w: Number(r.stats.W), l: Number(r.stats.L) });
  }
  // The league's own table where there's one (CPBL's), the count otherwise.
  const own = hasStandings(league) ? await standings(league).catch(() => null) : null;
  const groups = own?.length ? own : rows.length ? [{ name: leagueName(league, L()), rows }] : null;
  return [{ id: String(id), name: me.name || fallback.name, en: me.en || fallback.en, logo: me.logo || fallback.logo, record: '' }, mine, groups];
}
// A squad in groups: ESPN's own (MLB's pitchers, catchers…) named in the
// reader's language, else by position (門將, 後衛, 中場, 前鋒).
const ROSTER_GROUP = { pitchers: '投手', catchers: '捕手', infielders: '內野手', outfielders: '外野手', 'designated hitter': '指定打擊', injured: '傷兵' };
// A squad's rows: number, face and name (a tap opens the player), and a note
// at the right (`note`: position, age, an injury). `hurt`: 🩹 by a hurt name.
// (`bare`: a list on its own, none with a number (先發陣容's pitcher before the order's out): no empty number column pushing the rows in.)
function squadList(ps, league, sport, note, { hurt = false, bare = false } = {}) {
  return el('ul', { class: `roster-list${bare && !ps.some(p => p.jersey) ? ' no-num' : ''}` }, ps.map(p => el('li', {}, [el('span', { class: 'jersey num', text: p.jersey }), el('button', { class: 'link roster-name', type: 'button', disabled: p.id ? null : true, onclick: () => p.id && ctx.openPlayer(league, p.id, { name: p.name, logo: p.headshot }) }, [p.tbd ? el('span', { class: 'logo xs round empty-face', 'aria-hidden': 'true' }) : personPic(p, league, 'xs round'), fitLine(el('span', { class: p.tbd ? 'muted' : null }, [playerName(p.full || p.name, 'full', p.name)])), hurt && p.injured ? el('span', { class: 'inj-dot', title: T('injuries'), text: '🩹' }) : null]), el('small', {}, [].concat(note(p) ?? ''))])));
}
// A position's place in a squad read by position: basketball's guards to
// centres, soccer's keeper to forwards (each group in that order).
const POS_ORDER = { basketball: ['PG', 'G', 'SG', 'G-F', 'SF', 'F', 'F-G', 'PF', 'F-C', 'C-F', 'C'], soccer: ['G', 'D', 'M', 'F'], football: ['QB', 'RB', 'FB', 'WR', 'TE', 'OT', 'T', 'OG', 'G', 'C', 'OL', 'DE', 'DT', 'NT', 'DL', 'LB', 'OLB', 'ILB', 'MLB', 'CB', 'S', 'FS', 'SS', 'DB', 'K', 'PK', 'P', 'LS'] };
const posRank = (pos, sport) => {
  const list = POS_ORDER[sport] || [];
  const at = list.indexOf(sport === 'soccer' ? String(pos || '').slice(0, 1).toUpperCase() : pos);
  return at < 0 ? list.length : at;
};
// One side's 陣容, the same card in every sport: the side's name (its
// formation where it has one), then each group under its heading in the
// order given (an empty one left out); players as squadList's rows, the
// hurt and those who sat out as the injury report's (status, what, back).
function sideSquad(head, groups, league, sport) {
  const parts = groups.filter(g => g.list?.length).flatMap(g => [g.name ? el('p', { class: 'mini-h', text: g.name }) : null, g.out ? el('div', { class: 'inj-report' }, g.list.map(x => injuryLine(x, league, { lead: true }))) : squadList(g.list, league, sport, g.note || (() => ''))]);
  return parts.length ? card(head, el('div', {}, parts)) : null;
}
// A team's or a player's tab on a wide sheet (an iPad, a computer; Jay
// 2026-11-06: "what the fuck"): cards on the glance tabs dealt into two
// even columns by the kit's flowColumns (CSS columns left Safari's 概況 all
// in one column); a list, a log, a table or a game's card the sheet's whole
// width (styles.css .team-tab.tt-*). A phone: one column, as ever.
const TEAM_FLOW = new Set(['overview', 'stats']);
const PLAYER_FLOW = new Set(['overview', 'bio']);
function tabLayout(body, view, flow) {
  // (Dealt afresh: the last tab's cards are not this one's.)
  delete body.__qItems;
  body.className = `team-tab tt-${view}${flow.has(view) ? ' q-flow q-flow-2' : ''}`;
}
// A list that may stand alone on a wide sheet's 賽程 (styles.css tt-games):
// its rows read down the first column then the second, the second's first
// row (.col-top) without a line above it.
function twoCols(list) {
  const rows = [...list.children];
  const half = Math.ceil(rows.length / 2);
  list.style.setProperty('--rows', String(half));
  rows[half]?.classList.add('col-top');
  return list;
}
function byPosition(list, sport) {
  const zh = L() !== 'en';
  if (list.length > 1 || list[0]?.name) return list.map(g => ({ ...g, name: zh ? ROSTER_GROUP[String(g.name).toLowerCase()] || g.name : g.name }));
  const players = list[0]?.players || [];
  if (!players.some(p => p.pos)) return list;
  const groups = new Map();
  for (const p of players) {
    const k = posZh(p.pos, sport, L()) || '';
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(p);
  }
  // (In the sport's order, a keeper's group first: ESPN's list is by its own
  // order, and Nashville's 陣容 opened on 中場, 門將, 後衛; Jay 2026-11-06.)
  const rank = ps => Math.min(...ps.map(p => posRank(p.pos, sport)));
  return groups.size > 1 ? [...groups].map(([name, ps]) => ({ name, players: ps })).sort((a, b) => rank(a.players) - rank(b.players)) : list;
}
// A table column's short name in the reader's language.
const COL_ZH = { Left: '剩', PD: '得失分', POD: '頒獎台', GP: '場', W: '勝', D: '和', L: '敗', GD: '淨勝', P: '積分', PTS: '積分', PCT: '勝率', GB: '勝差', STRK: '連勝敗', GAP: '落後' };
const colLabel = c => (L() === 'en' ? (c === 'GAP' ? T('col_GAP') : c) : COL_ZH[c] || c);
// ESPN's rank under a number ("Tied-42nd", "3rd"), in Chinese: 並列第 42、第 3.
const rankText = (sub, en = L() === 'en') => {
  const m = /^(Tied-)?(\d+)(st|nd|rd|th)$/i.exec(String(sub || '').trim());
  return !m || en ? sub : `${m[1] ? '並列' : ''}第 ${m[2]}`;
};
const tile = (label, value, sub = '') => el('div', { class: 'stat-tile' }, [el('small', { text: label }), el('strong', { class: 'num', text: value }), sub ? el('small', { class: 'muted', text: rankText(sub) }) : null]);

// Form in pills (W, D, L), oldest first.
const resultPills = list => el('div', { class: 'form-pills' }, list.map(r => el('span', { class: `pill ${r}`, text: L() === 'en' ? r : { W: '勝', D: '和', L: '敗' }[r] || r })));

// ---- A player -----------------------------------------------------------------------------

// Individual sports (races, tours, fights): the person is followed like a team.
const individual = league => LEAGUES[league]?.kind !== 'match';
const LOG_WORDS = { Started: '先發', Sub: '替補', Substitute: '替補', 'Did not play': '未上場', DNP: '未上場' };
// A game in a player's log, as a card: three or four numbers big (the ones
// a line is read by), a few more in a line under them that wraps, never a
// table to scroll sideways. By the log's columns: a batter's (AB), a
// pitcher's (IP), else the sport's; a log of other columns, its first ones.
const LOG_PICKS = {
  basketball: [['PTS', 'REB', 'AST'], ['FG', '3PT', 'FT', 'MIN', 'STL', 'BLK', 'TO']],
  batting: [['H', 'HR', 'RBI'], ['AB', 'R', 'BB', 'SO', 'SB', 'AVG']],
  pitching: [['IP', 'ER', 'K'], ['DEC', 'H', 'BB', 'HR', 'P', 'ERA']],
  // (ESPN's football log says APP, SHOT and SOG; a box score STRT, SH and ST: each game's shots shown, Jay 2026-11-06.)
  soccer: [['G', 'A'], ['APP', 'STRT', 'SHOT', 'SH', 'SOG', 'ST', 'YC', 'RC']]
};
// A season's row (例行賽, 季後賽, 生涯) as a card, as a game is: its games,
// three numbers big, the rest in a line that wraps. Not played yet: said so.
const SEASON_PICKS = {
  basketball: [['PTS', 'REB', 'AST'], ['MIN', 'FG%', '3P%', 'FT%', 'STL', 'BLK', 'TO']],
  batting: [['AVG', 'H', 'HR', 'RBI'], ['AB', 'R', 'H', '2B', 'BB', 'SO', 'OBP', 'SLG', 'OPS', 'SB']],
  pitching: [['ERA', 'W', 'K', 'SO'], ['L', 'SV', 'IP', 'WHIP', 'BB']],
  soccer: [['G', 'A'], ['STRT', 'SHOT', 'SOG', 'YC', 'RC']]
};
function seasonRow(r, rows, sport, en) {
  const W = (zh, eng) => (en ? eng : zh);
  const name = splitName(r.name, rows, en) || zhLater(r.name);
  if (r.none) return el('div', { class: 'glog-game' }, [el('div', { class: 'glog-head' }, [el('strong', { class: 'glog-split' }, [name])]), el('p', { class: 'muted glog-none', text: W('還沒出賽', 'No games yet') })]);
  const labels = r.cells.map(c => c.label);
  const has = k => labels.includes(k);
  const [big0, small0] = SEASON_PICKS[has('ERA') || has('IP') ? 'pitching' : has('AVG') || has('AB') ? 'batting' : sport] || [[], []];
  let big = big0.filter(has).slice(0, 3);
  let small = small0.filter(k => has(k) && !big.includes(k));
  if (big.length < 2) [big, small] = [labels.filter(k => !/^(GP|G)$/.test(k) || sport === 'soccer').slice(0, 3), labels.slice(3, 9)];
  const cell = k => r.cells.find(c => c.label === k);
  const pitching = has('IP');
  const label = k => statName(k, en ? 'en' : 'zh', { sport, long: cell(k)?.long, pitching });
  const gp = cell('GP')?.value;
  return el('div', { class: 'glog-game' }, [
    el('div', { class: 'glog-head' }, [el('strong', { class: 'glog-split' }, [name]), gp ? el('span', { class: 'result-pill', text: W(`${gp} 場`, `${gp} games`) }) : null]),
    el('div', { class: 'glog-big' }, big.map(k => el('div', { class: 'glog-fig' }, [el('b', { class: 'num', text: cell(k)?.value ?? '–' }), el('small', { text: LOG_BIG[k]?.[en ? 1 : 0] || label(k) })]))),
    small.length ? el('p', { class: 'glog-more' }, small.map(k => (k === 'MIN' ? el('span', { class: 'num', text: W(`${cell(k).value} 分鐘`, `${cell(k).value} min`) }) : el('span', {}, [`${label(k)} `, el('b', { class: 'num', text: cell(k)?.value ?? '' })])))) : null
  ]);
}
// A player's teams, newest first (資料): each with its badge, its years
// (至今 for the one he's with), and his seasons, games and goals there; a
// footballer's loans said, his country's senior side last. A team of the
// league's opens its page.
const OLYMPIC = /olympic/i;
// (Our word for it; a second tier's, 2. Bundesliga, never the top one's.)
const trophyWord = name => TROPHY_ZH[name] || (/^\d|\b(II|B)\b/.test(name) ? '' : compWord(name, false)) || '';
const TROPHY_ZH = { 'World Cup': '世界盃', 'Copa América': '美洲盃', EURO: '歐洲盃', 'Africa Cup of Nations': '非洲國家盃', 'Asian Cup': '亞洲盃', 'Bundesliga': '德甲', 'LaLiga': '西甲', 'Serie A': '義甲', 'Ligue 1': '法甲', 'DFB Pokal': '德國盃', 'Copa del Rey': '國王盃', 'Coppa Italia': '義大利盃', 'Coupe de France': '法國盃', 'EFL Cup': '英格蘭聯賽盃', 'Community Shield': '社區盾', 'Club World Cup': '世俱盃', 'Champions League': '歐洲冠軍聯賽', 'Europa League': '歐霸盃', 'Conference League': '歐協盃', 'UEFA Super Cup': '歐洲超級盃', 'FA Cup': '英足總盃', 'Premier League': '英超' };
// A club's page by its name (ESPN's search: one of our leagues', the name the same), or null.
const clubKey = n => fold(n || '').replace(/\b(fc|afc|cf|sc|ac|club|de|the|hotspur)\b/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const clubPage = name =>
  proxyJson(`https://site.api.espn.com/apis/search/v2?query=${encodeURIComponent(name)}&limit=12`, { ttl: 24 * 3_600_000 })
    .then(parseSearch)
    // (A club whose league isn't ours, in a European cup this season, under that cup: Atlético Madrid, Jay 2026-10-31.)
    .then(async r => {
      const same = r.teams.filter(t => clubKey(t.name) === clubKey(name));
      const cups = same.some(t => !t.league) ? await europeanClubs().catch(() => new Map()) : new Map();
      return placeTeams(same, cups).find(t => hasTeamPage(t.league) && LEAGUES[t.league]?.sport === 'soccer') || null;
    })
    .catch(() => null);
function careerTeams(c, a, league, sport, en) {
  const W = (zh, eng) => (en ? eng : zh);
  const racing = sport === 'racing';
  const soccer = sport === 'soccer';
  const year = new Date().getFullYear();
  const nameOf = t => (racing ? (en ? t.name : f1Constructor(t.name).zh) : soccer ? (en ? t.name : teamNameZh('', t.name, 'soccer')?.short || t.name) : en ? t.name : teamNameZh(LEAGUES[league]?.play || league, t.name, sport)?.short || t.short || t.name);
  const row = (x, i, { national = false } = {}) => {
    const name = national ? countryName(x.team.name, L()) : nameOf(x.team);
    // (Now: football's open-ended spell; elsewhere the newest, with the team he's with, up to this season.)
    const now = i === 0 && (soccer ? x.to == null : racing ? x.to >= year - (new Date().getMonth() < 2 ? 1 : 0) : String(x.team.id) === String(a.teamId));
    const span = now ? W(`${x.from} 至今`, `${x.from}–`) : x.from === x.to || x.to == null ? String(x.from) : `${x.from}–${x.to}`;
    const sub = [
      national ? W('國家隊', 'National team') : '',
      x.loan ? W('租借', 'Loan') : x.bought ? W('租借後買斷', 'Loan, then bought') : '',
      (!soccer || !x.games) && x.seasons ? W(`${x.seasons} 季`, `${x.seasons} season${x.seasons > 1 ? 's' : ''}`) : '',
      x.games ? W(`${x.games} 場`, `${x.games} games`) : '',
      soccer && x.goals ? W(`${x.goals} 球`, `${x.goals} goals`) : ''
    ].filter(Boolean);
    const mark = racing ? constructorBadge(x.team.name, 'xs') : x.team.logo ? logo(x.team.logo, name, 'xs') : null;
    const li = el('li', {}, [
      el('span', { class: 'info-k' }, [el('span', { class: 'fact-mark' }, [mark, el('strong', { text: name })]), sub.length ? el('small', { class: 'muted', text: sub.join(' · ') }) : null]),
      el('span', { class: 'info-v num', text: span })
    ]);
    // A tap opens the team (Jay 2026-10-31): the league's own; F1's on today's grid; a club found
    // among our leagues' by its name (its badge and a › once it's found; one abroad stays a row).
    const opens = go => {
      Object.assign(li, { role: 'button', tabIndex: 0, onclick: go });
      li.classList.add('q-press');
      li.append(el('span', { class: 'row-chev', 'aria-hidden': 'true', text: '›' }));
    };
    if (racing) f1Constructor(x.team.name).page && opens(() => openConstructor({ id: '', name: x.team.name, en: x.team.name }));
    else if (!soccer) x.team.id && hasTeamPage(league) && opens(() => ctx.openTeam(league, x.team.id, { id: x.team.id, name: x.team.name, logo: x.team.logo }));
    else if (!national && now && a.teamId && clubKey(a.team) === clubKey(x.team.name)) opens(() => ctx.openTeam(league, a.teamId, { id: a.teamId, name: a.team, logo: a.teamLogo }));
    else clubPage(x.team.name).then(t => t && opens(() => ctx.openTeam(t.league, t.id, { id: t.id, name: t.name, logo: t.logo })));
    return li;
  };
  const rows = [...(c.teams || []).map((x, i) => row(x, i)), ...(c.national || []).map((x, i) => row(x, i, { national: true }))];
  return rows.length ? card(racing ? W('生涯車隊', 'Teams') : W('生涯球隊', 'Teams'), el('ul', { class: 'info-list results career-teams' }, rows)) : null;
}
// Each season's numbers, newest first (數據): its team's badge and the
// few numbers that say the season (a hitter's average, home runs and RBI).
const SEASON_COLS = { basketball: ['GP', 'PTS', 'REB', 'AST'], batting: ['GP', 'AVG', 'HR', 'RBI'], pitching: ['GP', 'W', 'ERA', 'K'], soccer: ['APP', 'G', 'A', 'RAT'] };
const SEASON_HEADS = { GP: ['出賽', 'GP'], APP: ['出賽', 'Apps'], PTS: ['得分', 'PTS'], REB: ['籃板', 'REB'], AST: ['助攻', 'AST'], AVG: ['打擊率', 'AVG'], HR: ['全壘打', 'HR'], RBI: ['打點', 'RBI'], W: ['勝投', 'W'], ERA: ['防禦率', 'ERA'], K: ['三振', 'K'], G: ['進球', 'Goals'], A: ['助攻', 'Assists'], RAT: ['評分', 'Rating'] };
function seasonsCard(c, sport, en) {
  if (!c.seasons?.length || c.seasons.length < 2) return null;
  const cols = SEASON_COLS[sport === 'soccer' ? 'soccer' : sport === 'baseball' ? (c.pitching ? 'pitching' : 'batting') : sport]?.filter(k => c.labels.includes(k));
  if (!cols?.length) return null;
  const head = el('tr', {}, [el('th', { class: 'left', text: en ? 'Season' : '賽季' }), el('th', { class: 'left' }), ...cols.map(k => el('th', { text: SEASON_HEADS[k][en ? 1 : 0] }))]);
  const rows = c.seasons.map(r =>
    el('tr', {}, [
      el('td', { class: 'left num', text: r.season.replace(/^\d\d(\d\d)-(\d\d)$/, '$1-$2') }),
      el('td', { class: 'left' }, [el('span', { class: 'season-team' }, [r.team.logo ? logo(r.team.logo, r.team.name, 'xs') : null, r.team.abbr ? el('span', { text: r.team.abbr }) : null, r.loan ? el('small', { class: 'muted', text: en ? 'loan' : '租借' }) : null])]),
      ...cols.map(k => el('td', { class: 'num', text: r.cells.find(x => x.label === k)?.value || '–' }))
    ])
  );
  // (A footballer's: every competition of his season together, said so: 15 there, 10 in the league.)
  return card(en ? 'By season' : '歷年數據', el('div', { class: 'table-wrap' }, [el('table', { class: 'data career-seasons' }, [el('thead', {}, [head]), el('tbody', {}, rows)])]), { sub: sport === 'soccer' ? (en ? 'All competitions' : '所有賽事合計') : '' });
}
function logPicks(log, sport) {
  const has = k => log.labels.includes(k);
  const [big, small] = LOG_PICKS[has('IP') ? 'pitching' : has('AB') ? 'batting' : sport] || [[], []];
  const b = big.filter(has);
  if (b.length >= 2) return { big: b, small: small.filter(has) };
  return { big: log.labels.slice(0, 3), small: log.labels.slice(3, 8) };
}
// Their words under a big number and in the line (shorter than the table's).
const LOG_BIG = { PTS: ['得分', 'PTS'], REB: ['籃板', 'REB'], AST: ['助攻', 'AST'], H: ['安打', 'H'], HR: ['全壘打', 'HR'], RBI: ['打點', 'RBI'], IP: ['局數', 'IP'], ER: ['自責分', 'ER'], K: ['三振', 'K'], G: ['進球', 'Goals'], A: ['助攻', 'Assists'] };
const LOG_SMALL = { FG: ['投籃', 'FG'], '3PT': ['三分', '3PT'], FT: ['罰球', 'FT'], STL: ['抄截', 'STL'], BLK: ['阻攻', 'BLK'], TO: ['失誤', 'TO'], AB: ['打數', 'AB'], R: ['得分', 'R'], BB: ['保送', 'BB'], SO: ['三振', 'SO'], SB: ['盜壘', 'SB'], AVG: ['打擊率', 'AVG'], H: ['被安打', 'H'], P: ['用球數', 'P'], ERA: ['防禦率', 'ERA'], SH: ['射門', 'Shots'], ST: ['射正', 'On target'], SHOT: ['射門', 'Shots'], SOG: ['射正', 'On target'], YC: ['黃牌', 'YC'], RC: ['紅牌', 'RC'] };
// A player's games newer than ESPN's log of them: the team's games over
// since the log's newest (six hours' grace: a log's date is the game's
// day), newest first, each with his line from its box score, in the log's
// columns (a percentage worked out from its made-attempted, a column the
// box score hasn't: –); a game he didn't play, 未上場.
async function newerGames(league, id, teamId, log, scheduleOf, name = '') {
  const newest = Date.parse(log.games[0]?.date || '') || 0;
  // (The game on now too: his line so far, said to be live.)
  const done = (await scheduleOf()).filter(x => (x.status?.state === 'post' || x.status?.state === 'in') && !x.status.void && Date.parse(x.start) > newest + 6 * 3_600_000).reverse().slice(0, 5);
  // (Each game under its own competition: a League Cup night among a club's league games was said to be 英超.)
  const compOf = x => (x.league && LEAGUES[x.league] && !x.other ? x.league : null);
  const lines = await Promise.all(done.map(x => (compOf(x) || !x.other ? summary(compOf(x) || league, x.id).catch(() => null) : null)));
  // MLB: his line from MLB's own box score, every column of the log (ESPN's has no 2B, 3B, GS, CG, SHO).
  const mlb = league === 'mlb' && name ? await Promise.all(done.map(x => mlbGameLog(x, name, log.labels).catch(() => null))) : [];
  return done.map((x, i) => {
    const d = lines[i];
    const { home, us, them } = sidesFor(x, teamId);
    const live = x.status?.state === 'in';
    const result = live ? '' : outcome(us, them);
    // His row: the table sharing the most columns with the log's (a two-way player's batting or pitching).
    const found = (d?.players || []).flatMap(p => p.tables.map(tb => ({ tb, row: tb.rows.find(r => r.id === String(id)) }))).filter(x => x.row && !x.row.dnp && x.row.stats?.some(v => v !== '' && v != null));
    const best = found.sort((p, q) => q.tb.labels.filter(k => log.labels.includes(k)).length - p.tb.labels.filter(k => log.labels.includes(k)).length)[0];
    const val = k => {
      if (!best) return '';
      // (A strikeout is SO in a log, K in a box score.)
      const at = [k, { SO: 'K', K: 'SO' }[k]].map(x => best.tb.labels.indexOf(x)).find(n => n >= 0) ?? -1;
      if (at >= 0) return String(best.row.stats[at] ?? '');
      const made = { 'FG%': 'FG', '3P%': '3PT', 'FT%': 'FT' }[k];
      const m = made && /^(\d+)-(\d+)$/.exec(String(best.row.stats[best.tb.labels.indexOf(made)] ?? ''));
      return m ? (Number(m[2]) ? ((100 * Number(m[1])) / Number(m[2])).toFixed(1) : '0.0') : '–';
    };
    const stats = mlb[i] || (best ? log.labels.map(val) : log.labels.map((_, k) => (k ? '' : 'DNP')));
    // (His line in another log's columns: the season's own, made and tried, for the season's sums.)
    const statsFor = labels => (best ? labels.map(val) : null);
    // (A box score with nobody's numbers in it, football's at ESPN: his line unknown, never "didn't play".)
    const unknown = !mlb[i] && !(d?.players || []).some(p => p.tables.some(tb => tb.rows.some(r => r.stats?.some(v => v !== '' && v != null))));
    return { unknown, statsFor, id: String(x.id), date: x.start, live, at: home ? 'vs' : '@', home, league: compOf(x) || (x.other ? null : league), leagueName: x.other ? otherName(x.other, L() === 'en') : '', pre: Boolean(x.preseason || /preseason/i.test(x.note || '')), team: { id: String(teamId), abbr: us?.abbr || '', logo: us?.logo || null }, opp: { id: String(them?.id ?? ''), name: them?.name || '', abbr: them?.abbr || '', logo: them?.logo || null }, result, score: sideScore(us, them), stats };
  });
}

// ---- A basketball player's season, beyond the four (hoops.mjs) ----
// (Jay 2026-11-09: "Add significantly more individual player statistics and
// data, especially for basketball players".) 概況: his points game by game
// (each bar a game, a loss lighter, a tap opens it) and his last five against
// his season; 數據: his shooting, per 36 minutes, his highs, his splits.
const pctOf = v => (v == null ? '–' : `${fig(v)}%`);
const madeOf = ([m, a]) => (a ? `${m}/${a}` : '');
const hoopsCounts = (h, en) => {
  const c = h.counts;
  return [
    c.p20 ? (en ? `20+ points ${c.p20}×` : `20 分以上 ${c.p20} 場`) : '',
    c.p30 ? (en ? `30+ ${c.p30}×` : `30 分以上 ${c.p30} 場`) : '',
    c.p40 ? (en ? `40+ ${c.p40}×` : `40 分以上 ${c.p40} 場`) : '',
    c.dd ? (en ? `${c.dd} double-double${c.dd > 1 ? 's' : ''}` : `雙十 ${c.dd} 場`) : '',
    c.td ? (en ? `${c.td} triple-double${c.td > 1 ? 's' : ''}` : `大三元 ${c.td} 場`) : ''
  ].filter(Boolean);
};
function hoopsFormCard(h, color, en, open) {
  const W = (zh, eng) => (en ? eng : zh);
  const pts = h.points;
  if (pts.length < 3) return null;
  const top = Math.max(...pts.map(p => p.pts));
  const max = Math.max(10, top);
  const avg = pts.reduce((n, p) => n + p.pts, 0) / pts.length;
  const read = el('button', { class: 'f1f-read hp-read', type: 'button' });
  const bars = pts.map(p => el('span', { class: `hp-bar${p.result === 'L' ? ' l' : ''}`, style: `height:${Math.max(3, (p.pts / max) * 100).toFixed(1)}%` }));
  let at = pts.length - 1;
  const show = i => {
    at = i;
    bars.forEach((b, k) => b.classList.toggle('on', k === i));
    const p = pts[i];
    const g = p.game;
    const res = g.result ? (en ? g.result : { W: '勝', L: '敗', D: '和', T: '和' }[g.result] || g.result) : '';
    put(
      read,
      logo(g.opp.logo, g.opp.name, 'sm'),
      el('span', { class: 'f1f-read-text' }, [el('strong', { text: `${g.at === '@' ? '@' : 'vs'} ${g.opp.abbr || g.opp.name}` }), el('small', { class: 'muted num', text: [g.date ? localDate(Date.parse(g.date)).slice(5).replace('-', '/') : '', [res, g.score].filter(Boolean).join(' ')].filter(Boolean).join(' · ') })]),
      el('span', { class: 'f1f-read-fin' }, [el('strong', { class: 'num', text: String(p.pts) }), el('small', { class: 'muted num', text: W(`${p.reb} 板 ${p.ast} 助`, `${p.reb} reb ${p.ast} ast`) })]),
      el('span', { class: 'f1f-chev', 'aria-hidden': 'true', text: '›' })
    );
  };
  read.onclick = () => open(pts[at].game);
  const pick = ev => {
    const b = plot.getBoundingClientRect();
    const i = Math.min(pts.length - 1, Math.max(0, Math.floor(((ev.clientX - b.left) / b.width) * pts.length)));
    if (i !== at) show(i);
  };
  let held = false;
  const plot = el(
    'div',
    {
      class: `hp-plot${pts.length > 40 ? ' many' : ''}`,
      'data-noswipe': '',
      onpointerdown: ev => ((held = true), plot.setPointerCapture?.(ev.pointerId), pick(ev)),
      onpointermove: ev => (held || ev.pointerType === 'mouse') && pick(ev),
      onpointerup: () => (held = false),
      onpointercancel: () => (held = false)
    },
    [el('span', { class: 'hp-avg', style: `bottom:${((avg / max) * 100).toFixed(1)}%` }), ...bars]
  );
  plot.style.setProperty('--team', color || 'var(--q-label)');
  show(at);
  const foot = [W(`虛線為平均 ${fig(avg)} 分`, `Dashed: ${fig(avg)} a game`), W(`最高 ${top} 分`, `High ${top}`), pts.some(p => p.result === 'L') ? W('淺色為敗場', 'Lighter: a loss') : ''].filter(Boolean).join(' · ');
  // His last five against his season (from eight games: before that, the five are most of it).
  const f = h.form;
  const formTable = f
    ? el('table', { class: 'data hp-form-table' }, [
        el('thead', {}, [el('tr', {}, [el('th', { class: 'left' }), ...[W('得分', 'PTS'), W('籃板', 'REB'), W('助攻', 'AST'), W('命中率', 'FG%'), W('時間', 'MIN')].map(t => el('th', { text: t }))])]),
        el(
          'tbody',
          {},
          [
            [W(`近 ${f.n} 場`, `Last ${f.n}`), f.last, ''],
            [W('本季', 'Season'), f.season, 'muted']
          ].map(([name, x, cls]) => el('tr', { class: cls }, [el('td', { class: 'left', text: name }), ...[x.pts, x.reb, x.ast].map(v => el('td', { class: 'num', text: fig(v) })), el('td', { class: 'num', text: fig(x.fg) }), el('td', { class: 'num', text: fig(x.min) })]))
        )
      ])
    : null;
  return card(W('每場得分', 'Points, game by game'), el('div', { class: 'f1-form hp-form' }, [read, plot, el('p', { class: 'f1f-foot hp-foot muted num', text: foot }), formTable]), { sub: W(`本季 ${h.games} 場`, `${h.games} games`) });
}
function hoopsShootingCard(h, en) {
  const W = (zh, eng) => (en ? eng : zh);
  const s = h.shooting;
  const rate = ([m, a]) => (a ? (100 * m) / a : null);
  return card(
    W('投籃效率', 'Shooting'),
    el('div', { class: 'q-rows-full q-rows-keep stat-grid' }, [
      tile(W('真實命中率', 'True shooting'), pctOf(s.ts), W('含三分、罰球', 'With FTs, threes')),
      tile(W('有效命中率', 'Effective FG'), pctOf(s.efg), W('三分算 1.5 球', 'A three as 1.5')),
      tile(W('兩分', '2-pointers'), pctOf(s.two), madeOf(s.twoMade)),
      tile(W('三分', '3-pointers'), pctOf(rate(s.threeMade)), madeOf(s.threeMade)),
      tile(W('罰球', 'Free throws'), pctOf(rate(s.ftMade)), madeOf(s.ftMade)),
      tile(W('三分占比', '3PA share'), s.threeRate == null ? '–' : `${Math.round(s.threeRate)}%`, W('出手裡的三分', 'Of his shots')),
      tile(W('罰球率', 'FT rate'), s.ftRate == null ? '–' : (s.ftRate / 100).toFixed(2), W('每次出手罰球', 'FTA per shot'))
    ]),
    { sub: W(`本季 ${h.games} 場`, `${h.games} games`) }
  );
}
function hoopsMoreCard(h, en) {
  const W = (zh, eng) => (en ? eng : zh);
  const p = h.per36;
  if (!p) return null;
  return card(
    W('每 36 分鐘', 'Per 36 minutes'),
    el('div', { class: 'q-rows-full q-rows-keep stat-grid' }, [
      tile(W('得分', 'Points'), fig(p.pts)),
      tile(W('籃板', 'Rebounds'), fig(p.reb)),
      tile(W('助攻', 'Assists'), fig(p.ast)),
      tile(W('抄截＋阻攻', 'Steals + blocks'), fig(p.stocks)),
      tile(W('助攻失誤比', 'Assists per TO'), h.astTo == null ? '–' : h.astTo.toFixed(2), W('整季', 'Season'))
    ]),
    { sub: W('上場時間一樣長時', 'As if all played as long') }
  );
}
const HIGH_WORDS = { PTS: ['得分', 'Points'], REB: ['籃板', 'Rebounds'], AST: ['助攻', 'Assists'], '3PM': ['三分球', 'Threes'], STL: ['抄截', 'Steals'], BLK: ['阻攻', 'Blocks'] };
function hoopsHighsCard(h, en, open) {
  const W = (zh, eng) => (en ? eng : zh);
  if (!h.highs.length) return null;
  const counts = hoopsCounts(h, en);
  const rows = h.highs.map(x => {
    const g = x.game;
    const when = [g.date ? localDate(Date.parse(g.date)).slice(5).replace('-', '/') : '', `${g.at === '@' ? '@' : 'vs'} ${g.opp.abbr || g.opp.name}`].filter(Boolean).join(' ');
    return el('li', { class: 'q-press', role: 'button', tabIndex: 0, onclick: () => open(g) }, [
      el('span', { class: 'info-k' }, [el('strong', { text: HIGH_WORDS[x.key]?.[en ? 1 : 0] || x.key }), el('small', { class: 'muted hp-high-when' }, [logo(g.opp.logo, g.opp.name, 'xs'), el('span', { class: 'num', text: when })])]),
      el('span', { class: 'info-v num hp-high', text: String(x.value) }),
      el('span', { class: 'row-chev', 'aria-hidden': 'true', text: '›' })
    ]);
  });
  return card(W('本季單場最高', 'Season highs'), el('div', {}, [el('ul', { class: 'info-list results hp-highs' }, rows), counts.length ? el('p', { class: 'f1f-foot hp-foot muted num', text: counts.join(' · ') }) : null]));
}
const SPLIT_WORDS = { home: ['主場', 'Home'], road: ['客場', 'Road'], wins: ['勝場', 'In wins'], losses: ['敗場', 'In losses'] };
const MONTH_EN = ['', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
function hoopsSplitsCard(sp, en) {
  const W = (zh, eng) => (en ? eng : zh);
  if (!sp?.rows?.length) return null;
  const cols = [['GP', W('場', 'GP')], ['PTS', W('得分', 'PTS')], ['REB', W('籃板', 'REB')], ['AST', W('助攻', 'AST')], ['FG%', W('命中率', 'FG%')]];
  const nameOf = r => (r.kind === 'month' ? (en ? MONTH_EN[r.month] : `${r.month} 月`) : SPLIT_WORDS[r.kind]?.[en ? 1 : 0] || r.name);
  // (A line between the pairs: home and road, wins and losses, the months.)
  let was = '';
  const rows = sp.rows.map(r => {
    const group = r.kind === 'home' || r.kind === 'road' ? 'where' : r.kind === 'month' ? 'month' : 'result';
    const tr = el('tr', { class: was && was !== group ? 'hp-split-new' : null }, [el('td', { class: 'left', text: nameOf(r) }), ...cols.map(([k]) => el('td', { class: 'num', text: r.stats[k] || '–' }))]);
    was = group;
    return tr;
  });
  return card(W('分項數據', 'Splits'), el('table', { class: 'data hp-splits' }, [el('thead', {}, [el('tr', {}, [el('th', { class: 'left' }), ...cols.map(([, t]) => el('th', { text: t }))])]), el('tbody', {}, rows)]), { sub: W('場均', 'Per game') });
}
// formula1.com's figures as tiles, in the app's words.
// "P1（133 次）" reads as P1 with "133 次" under it: a tile is too narrow for both on a line.
const f1Tile = (k, v, en) => {
  const text = f1Value(v, en);
  const two = text.match(/^(\S+)\s*[（(](.+)[)）]$/);
  return two ? tile(f1Label(k, en), two[1], two[2]) : tile(f1Label(k, en), text);
};
const f1Tiles = (grid, en) => el('div', { class: 'q-rows-full q-rows-keep stat-grid dense' }, grid.map(([k, v]) => f1Tile(k, v, en)));
// A finish: P3, or the retirement (its reason on hold); none: a dash.
const finishPill = (f, extra = '') => (f ? el('span', { class: `pos-pill num${f.out ? ' out' : f.pos <= 3 ? ' podium' : ''}${f.pos === 1 ? ' win' : ''}${extra}`, title: f.why || null, text: f.text }) : el('span', { class: 'muted', text: '–' }));
// A race's name and, apart, where it's held when it says (巴林站（馬來西亞）: 巴林站, 馬來西亞), so a
// narrow column wraps it at the name, never leaving a bracket alone on a line.
const raceWhere = name => {
  const m = String(name || '').match(/^(.+?)\s*[（(]([^）)]+)[）)]$/);
  return m ? [m[1], m[2]] : [name, ''];
};
// A team's weekends this season, latest first, a row each opening the race:
// its round, flag and name; per car its race finish with the sprint's under
// it (S3); the points. The cars head their columns with face and name (the
// three-letter code when three share the width). A grid, not a table: up to
// three cars fit a phone without scrolling. (A driver's own: f1RunRows.)
function f1Weekends(weekends, en, cars) {
  const W = (zh, eng) => (en ? eng : zh);
  const carOf = (w, c) => w.rows.find(r => r.driverId === c.key);
  const sprints = weekends.some(w => cars.some(c => carOf(w, c)?.sprint));
  const sprintOf = r => (r?.sprint ? finishOf(r.sprint, en) : null);
  const heads = cars.map(c => el('span', { class: 'rw-h rw-car', title: c.full || null }, [c.full ? personPic({ name: c.full }, 'f1', 'xs round') : null, el('span', { text: cars.length > 2 ? c.code || c.head : c.head })]));
  const list = el('div', { class: 'race-weeks', style: `--cols:${cars.length}` }, [
    el('div', { class: 'rw-row rw-head' }, [el('span'), el('span', { class: 'rw-h left', text: W('分站', 'Race') }), ...heads, el('span', { class: 'rw-h', text: W('得分', 'Pts') })]),
    ...weekends.map(w => {
      const open = w.e ? () => ctx.openEvent(splitWeekend(w.e, Date.now(), L()).find(x => x.sessionKey === 'Race') || w.e) : null;
      const [name, where] = raceWhere(w.e?.name || w.name);
      const cells = cars.map(c => {
        const r = carOf(w, c);
        const sp = sprintOf(r);
        return el('span', { class: 'rw-cell' }, [finishPill(finishOf(r?.result, en)), sp ? el('small', { class: `rw-sprint num${sp.pos && sp.pos <= 3 ? ' podium' : ''}`, text: `S${sp.out ? '–' : sp.pos || ''}` }) : null]);
      });
      return el(open ? 'button' : 'div', { class: 'rw-row', type: open ? 'button' : null, onclick: open }, [
        el('span', { class: 'rw-round num', text: String(w.round || '') }),
        el('span', { class: 'rw-race' }, [raceFlag(w.e), el('span', { class: 'rw-name' }, [el('span', { text: name }), where ? el('small', { class: 'muted', text: where }) : null])]),
        ...cells,
        el('strong', { class: `rw-pts num${Number(w.points) ? '' : ' muted'}`, text: String(w.points) })
      ]);
    })
  ]);
  return card(W('本季每站', 'Race by race'), list, { sub: sprints ? W('S：衝刺賽名次', 'S: sprint finish') : '' });
}
// ---- An F1 driver's page (Jay 2026-11-06, an iPad: "legacy looking" beside
// the rest of the app). His season's numbers beside his head (a strip, as
// every player's); his season as a line, race by race (本季走勢); his next
// weekend as 賽事's own card; him against his teammate as bars; 賽程 a row a
// race. lib/f1driver.mjs has the numbers.

// The strip beside the head: his place, points, wins and podiums.
function f1Strip(champ, sums, en) {
  const W = (zh, eng) => (en ? eng : zh);
  const cells = [
    champ?.pos ? [`P${champ.pos}`, W('車手排名', 'Place'), true] : null,
    champ ? [String(champ.points ?? 0), W('積分', 'Points')] : null,
    sums.races ? [String(sums.wins), W('分站冠軍', 'Wins')] : null,
    sums.races ? [String(sums.podiums), W('頒獎台', 'Podiums')] : null
  ].filter(Boolean);
  return cells.length > 1 ? el('div', { class: 'team-strip f1-strip' }, cells.map(([v, k, lead]) => el('div', { class: `ts-cell${lead ? ' lead' : ''}` }, [el('strong', { class: 'num', text: v }), el('small', { text: k })]))) : null;
}
// 本季走勢: every race this season as a point, P1 at the top, joined in order
// (a retirement a cross on the floor, the line broken there), the podium's
// band faint behind. A finger (or a mouse) on it picks a race: its name,
// place and points over the chart, a tap there opens it; the latest at first.
function f1FormCard(runs, color, en, { gap = '', sums } = {}) {
  const W = (zh, eng) => (en ? eng : zh);
  if (runs.length < 2) return null;
  const floor = Math.max(20, ...runs.map(r => r.pos || 0));
  const xs = runs.map((r, i) => (runs.length === 1 ? 0.5 : i / (runs.length - 1)));
  const yOf = r => (r.out || !r.pos ? 1 : (r.pos - 1) / (floor - 1));
  const w = 320;
  const h = 120;
  // (A retirement keeps its cross on the floor; the line joins the races
  // either side of it, never cut: Jay 2026-11-06.)
  let d = '';
  runs.forEach((r, i) => {
    if (r.out || !r.pos) return;
    d += `${d ? 'L' : 'M'}${(xs[i] * w).toFixed(1)},${(yOf(r) * h).toFixed(1)} `;
  });
  const podium = `<rect x="0" y="0" width="${w}" height="${((2.5 / (floor - 1)) * h).toFixed(1)}" class="f1f-podium"/>`;
  const lines = [1, 10, floor].map(p => `<line x1="0" x2="${w}" y1="${(((p - 1) / (floor - 1)) * h).toFixed(1)}" y2="${(((p - 1) / (floor - 1)) * h).toFixed(1)}" class="wp-mid"/>`).join('');
  const dots = runs.map((r, i) => el('span', { class: `f1f-dot${r.out ? ' out' : ''}${r.pos === 1 ? ' win' : ''}`, style: `left:${(xs[i] * 100).toFixed(2)}%;top:${(yOf(r) * 100).toFixed(2)}%` }));
  const rule = el('span', { class: 'wp-rule' });
  const read = el('button', { class: 'f1f-read', type: 'button' });
  let at = runs.length - 1;
  const show = i => {
    at = i;
    const r = runs[i];
    dots.forEach((n, k) => n.classList.toggle('on', k === i));
    rule.style.left = `${(xs[i] * 100).toFixed(2)}%`;
    const [name] = raceWhere(r.name);
    put(
      read,
      raceFlag(r.e) || el('span', { class: 'race-flag' }),
      el('span', { class: 'f1f-read-text' }, [el('strong', { text: name }), el('small', { class: 'muted num', text: [W(`第 ${r.round} 站`, `Round ${r.round}`), r.grid ? W(`發車 ${r.grid}`, `Grid ${r.grid}`) : '', r.sprint > 0 ? W(`衝刺 P${r.sprint}`, `Sprint P${r.sprint}`) : ''].filter(Boolean).join(' · ') })]),
      el('span', { class: 'f1f-read-fin' }, [el('strong', { class: `num${r.out ? ' out' : ''}`, text: r.text }), el('small', { class: 'muted num', text: W(`${r.points} 分`, `${r.points} pts`) })]),
      r.e ? el('span', { class: 'f1f-chev', 'aria-hidden': 'true', text: '›' }) : null
    );
    read.disabled = !r.e;
  };
  read.onclick = () => {
    const r = runs[at];
    if (r?.e) ctx.openEvent(splitWeekend(r.e, Date.now(), L()).find(x => x.sessionKey === 'Race') || r.e);
  };
  const pick = ev => {
    const b = plot.getBoundingClientRect();
    const f = Math.min(1, Math.max(0, (ev.clientX - b.left) / b.width));
    let best = 0;
    xs.forEach((x, k) => Math.abs(x - f) < Math.abs(xs[best] - f) && (best = k));
    if (best !== at) show(best);
  };
  let held = false;
  const plot = el(
    'div',
    {
      class: 'wp-plot f1f-plot',
      'data-noswipe': '',
      onpointerdown: ev => ((held = true), plot.setPointerCapture?.(ev.pointerId), pick(ev)),
      onpointermove: ev => (held || ev.pointerType === 'mouse') && pick(ev),
      onpointerup: () => (held = false),
      onpointercancel: () => (held = false)
    },
    [el('div', { html: `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" class="wp-chart f1f-chart" aria-hidden="true">${podium}${lines}<path d="${d}" class="f1f-line" style="stroke:${color || 'var(--q-label)'}"/></svg>` }), rule, ...dots]
  );
  plot.style.setProperty('--team', color || 'var(--q-label)');
  show(at);
  const axis = el('div', { class: 'f1f-axis', 'aria-hidden': 'true' }, [el('span', { text: 'P1' }), el('span', { text: 'P10' }), el('span', { text: `P${floor}` })]);
  const foot = [sums?.best ? W(`最佳 P${sums.best}`, `Best P${sums.best}`) : '', sums?.average ? W(`平均 P${sums.average.toFixed(1)}`, `Average P${sums.average.toFixed(1)}`) : '', sums?.outs ? W(`退賽 ${sums.outs} 次`, `${sums.outs} DNF`) : ''].filter(Boolean).join(' · ');
  return card(W('本季走勢', 'Season so far'), el('div', { class: 'f1-form' }, [read, el('div', { class: 'f1f-box' }, [axis, plot]), foot ? el('p', { class: 'f1f-foot muted num', text: foot }) : null]), { sub: gap ? W(`落後領先者 ${gap} 分`, `${gap} behind the leader`) : '' });
}
// 隊友對比: the two of them at either end, then a bar a measure, his share
// in the team's colour, the teammate's in its lighter tint; the bigger number
// in the label's colour, the other grey.
function f1MateCard(me, mate, duel, color, en) {
  const W = (zh, eng) => (en ? eng : zh);
  const side = (p, they) => el(they ? 'button' : 'div', { class: `duel-who${they ? ' them' : ''}`, type: they ? 'button' : null, onclick: they ? () => ctx.openPlayer('f1', p.id, p.row) : null }, [personPic(p.pic, 'f1', 'lg round'), el('span', { class: 'duel-name' }, [el('strong', { text: p.name }), el('small', { class: 'muted num', text: p.line })])]);
  const rows = [
    [W('積分', 'Points'), Number(me.points) || 0, Number(mate.points) || 0],
    duel.race[0] + duel.race[1] ? [W('正賽名次較前', 'Ahead in races'), ...duel.race] : null,
    duel.quali[0] + duel.quali[1] ? [W('排位名次較前', 'Ahead in qualifying'), ...duel.quali] : null
  ].filter(Boolean);
  return card(
    W('隊友對比', 'Against his teammate'),
    el('div', { class: 'duel', style: `--team:${color || 'var(--q-label)'}` }, [
      el('div', { class: 'duel-head' }, [side(me), side(mate, true)]),
      ...rows.map(([k, a, b]) => {
        const share = a + b ? a / (a + b) : 0.5;
        return el('div', { class: 'duel-row' }, [
          el('strong', { class: `duel-v num${a >= b ? ' more' : ''}`, text: String(a) }),
          el('span', { class: 'duel-mid' }, [el('small', { class: 'muted', text: k }), el('span', { class: 'duel-bar' }, [el('i', { class: 'me', style: `flex-grow:${Math.max(0.02, share)}` }), el('i', { class: 'mate', style: `flex-grow:${Math.max(0.02, 1 - share)}` })])]),
          el('strong', { class: `duel-v num${b >= a ? ' more' : ''}`, text: String(b) })
        ]);
      })
    ])
  );
}
// 賽程: a row a race, the latest first, each opening it: the flag, the race
// (its round, where he started and the sprint under it), his place (a
// retirement in red, its cause under it) and the points.
function f1RunRows(runs, en) {
  const W = (zh, eng) => (en ? eng : zh);
  return [...runs].reverse().map(r => {
    const [name, where] = raceWhere(r.name);
    const moved = r.grid && r.pos && !r.out ? r.grid - r.pos : 0;
    const open = r.e ? () => ctx.openEvent(splitWeekend(r.e, Date.now(), L()).find(x => x.sessionKey === 'Race') || r.e) : null;
    return el(open ? 'button' : 'div', { class: 'f1-run', type: open ? 'button' : null, onclick: open }, [
      raceFlag(r.e) || el('span', { class: 'race-flag' }),
      el('span', { class: 'f1-run-text' }, [
        el('strong', {}, [el('span', { text: name }), where ? el('small', { class: 'muted', text: ` ${where}` }) : null]),
        // (Where he started and what it made, the sprint, a retirement's cause: one line at 320.)
        el('small', { class: 'muted num' }, joinNodes([
          r.grid ? el('span', {}, [W(`發車 ${r.grid}`, `Grid ${r.grid}`), moved ? el('span', { class: `f1-run-moved ${moved > 0 ? 'up' : 'down'}`, text: ` ${moved > 0 ? '▲' : '▼'}${Math.abs(moved)}` }) : null]) : null,
          r.sprint > 0 ? W(`衝刺 P${r.sprint}`, `Sprint P${r.sprint}`) : r.sprint < 0 ? W('衝刺退賽', 'Sprint DNF') : null,
          r.out && r.why ? r.why : null,
          r.grid || r.sprint || (r.out && r.why) ? null : W(`第 ${r.round} 站`, `Round ${r.round}`)
        ].filter(Boolean), ' · '))
      ]),
      el('span', { class: 'f1-run-fin' }, [el('strong', { class: `num${r.out ? ' out' : r.pos === 1 ? ' win' : r.pos <= 3 ? ' podium' : ''}`, text: r.text }), el('small', { class: 'muted num', text: W(`${r.points} 分`, `${r.points} pts`) })])
    ]);
  });
}
// A fact with its mark (a team's badge, a country's flag) before it; the text alone without one.
const withMark = (mark, text) => (text && mark ? el('span', { class: 'fact-mark' }, [mark, el('span', { text })]) : text);
// A moment's sign where it has no face or badge, drawn (an emoji in the
// list looked out of place: the owner, 2026-10-18): play stopped, VAR, a red
// card or flag, a safety car, the chequered flag, out, a pit stop, a ball.
const GLYPHS = {
  '⏸': ['pause', '<rect x="7" y="5.5" width="3.6" height="13" rx="1.2" fill="currentColor" stroke="none"/><rect x="13.4" y="5.5" width="3.6" height="13" rx="1.2" fill="currentColor" stroke="none"/>'],
  '📺': ['var', '<rect x="3.5" y="5" width="17" height="11.5" rx="2.2"/><path d="M9 20h6M12 16.5V20"/>'],
  '🟥': ['red', '<rect x="7" y="4" width="10" height="16" rx="2" fill="currentColor" stroke="none" transform="rotate(8 12 12)"/>'],
  '🚨': ['sc', '<path d="M6 17a6 6 0 0 1 12 0"/><path d="M4 17h16v3H4z"/><path d="M12 5V3M5.5 7.5 4 6M18.5 7.5 20 6"/>'],
  '🏁': ['finish', '<path d="M5 21V4"/><path d="M5 4h13v9H5"/><path d="M5 8.5h13M9.3 4v9M13.6 4v9" stroke-width="1.4"/>'],
  '❌': ['out', '<circle cx="12" cy="12" r="8.5"/><path d="M9 9l6 6M15 9l-6 6"/>'],
  '🔧': ['pit', '<path d="M14.5 4.5a4 4 0 0 0-4.9 5.2L4 15.3 6.7 18l5.6-5.6a4 4 0 0 0 5.2-4.9l-2.3 2.3-2.4-.6-.6-2.4z"/>']
};
function momentGlyph(icon) {
  const [kind, draw] = GLYPHS[icon] || ['ball', '<circle cx="12" cy="12" r="8"/><path d="M12 8.2l3.4 2.5-1.3 4h-4.2l-1.3-4z" fill="currentColor" stroke="none"/>'];
  const g = el('span', { class: `wp-glyph ${kind}`, 'aria-hidden': 'true' });
  g.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${draw}</svg>`;
  return g;
}
// A league's table with what's over that it hasn't counted yet (title.mjs
// liveTable; F1: a race at F1's flag): every page with a table on it (a
// team's, a driver's, a constructor's) as 賽事's table has it.
// The one rule for every table shown (賽事's 排名 too, app.js tableOf).
// `live`: the games on now in too, as they stand (marked on their rows, said
// over the table: 即時排名); only where the table is looked at, never for a race.
export function tableNow(groups, league, recent = [], { live = false } = {}) {
  const sport = LEAGUES[league]?.sport;
  return liveTable(groups, sport === 'racing' ? settleScoring(recent) : recent, sport, { league, teamOf: side => f1Driver(side.en || side.name).team, live, orderOf: live && sport === 'racing' ? raceOrderNow : null });
}
// A race or sprint on now, its cars as F1's timing has them (the poll's feed), [{ name, team, pos, out }].
const raceOrderNow = (e, x) => keptTiming(x.abbr, x.start)?.cars?.filter(c => c.pos < 99).map(c => ({ name: c.name, team: c.team, pos: c.pos, out: c.retired || c.stopped })) || null;
function freshStandings(league) {
  return standings(league).then(g => (g?.length ? tableNow(g, league, ctx.recentOf?.(league) || []) : g));
}
// A page's extra never holds it on its spinner (Jolpica rate-limiting on a
// race weekend held a stand-in's page there, Jay 2026-11-20): null after 8 s.
const inTime = (p, ms = 8000) => Promise.race([p, new Promise(r => setTimeout(() => r(null), ms))]).catch(() => null);
// Each session of the season a stand-in drove (in its entry list, ESPN's),
// as F1's own timing has his car: [{ e, abbr, start, team, colour, number,
// pos }], oldest first (a session not over yet: no place).
async function sessionsDriven(events, id, name) {
  const runs = (events || []).flatMap(e => (e.sessions || []).filter(x => (x.field || []).some(c => c.id === String(id))).map(x => ({ e, x })));
  const want = fold(name);
  const last = want.split(' ').at(-1);
  const out = await Promise.all(
    runs.map(async ({ e, x }) => {
      // (One session's timing slow to come never holds his page on its spinner: 8 s at most, Jay 2026-11-09.)
      const timing = await inTime(sessionTiming(x.start));
      const car = (timing?.cars || []).find(c => fold(c.name) === want) || (timing?.cars || []).find(c => fold(c.name).endsWith(last));
      const at = x.field.findIndex(c => c.id === String(id));
      return { e, abbr: x.abbr, start: x.start, team: car?.team || '', colour: car?.colour || '', number: car?.no || '', pos: x.status.state === 'post' ? car?.pos < 99 ? car.pos : at + 1 : 0 };
    })
  );
  return out.sort((a, b) => a.start.localeCompare(b.start));
}
// The sessions a stand-in drove this season, latest first: the weekend, the
// session, the car, where he finished it; a tap opens that session.
function outingsCard(list, en) {
  const rows = [...list].reverse();
  // (The year they were driven in: the page opened in January says last season's, never the new year's.)
  const year = new Date(Date.parse(rows[0]?.start) || Date.now()).getFullYear();
  return card(
    en ? `${year} sessions driven` : `${year} 出賽紀錄`,
    el(
      'div',
      { class: 'fp-outs' },
      rows.map(o => {
        const team = f1Constructor(o.team);
        const session = SESSION_NAMES[o.abbr]?.[en ? 'en' : 'zh'] || o.abbr;
        const open = o.e ? () => ctx.openEvent(splitWeekend(o.e, Date.now(), L()).find(x => x.sessionKey === o.abbr) || o.e) : null;
        return el(open ? 'button' : 'div', { class: 'fp-out', type: open ? 'button' : null, onclick: open, style: `--team:${o.colour || team.color}` }, [
          raceFlag(o.e) || el('span', { class: 'race-flag' }),
          el('span', { class: 'fp-out-main' }, [el('strong', { text: o.e?.name || session || '' }), el('small', {}, [session || '', ' · ', en ? team.name : team.zh])]),
          o.pos ? el('span', { class: 'fp-out-pos num', text: `P${o.pos}` }) : null
        ]);
      })
    )
  );
}
// Who he is (Wikipedia's first lines): in Chinese the Chinese article's own, else the English put into Chinese.
function aboutCard(about, en) {
  const text = en ? about.en : about.zh || (about.en ? zhLater(about.en, 'en') : '');
  if (!text) return null;
  return card(en ? 'About' : '車手背景', el('div', { class: 'stack tight' }, [el('p', { class: 'about-text' }, [text]), el('small', { class: 'muted', text: en ? 'From Wikipedia' : '資料來源：維基百科' })]));
}
export async function openPlayer(league, id, fallback = {}) {
  if (!id) return;
  // Opened from a game's page: that game, if he's in its box score.
  const game = openGame?.dialog.isConnected && openGame.e.league === league && gameLine(openGame.data, id) ? openGame : null;
  const s = sheet(leagueName(league, L()), { league });
  const content = el('div', { class: 'tabbed-page' }, [spinner()]);
  s.body.append(content);
  try {
    const sport = LEAGUES[league]?.sport;
    // This season, from the league's own tables and results (ESPN's player
    // card has little for drivers): the championship and each race.
    const [a, ov, table, races, official, guest] = await Promise.all([
      athlete(league, id),
      athleteOverview(league, id).catch(() => null),
      sport === 'racing' && LEAGUES[league].standings ? freshStandings(league).catch(() => null) : null,
      sport === 'racing' ? seasonEvents(league).then(settleScoring).catch(() => []) : null,
      // F1: formula1.com's figures and each weekend's grid, finish and sprint.
      league === 'f1' ? inTime(athlete(league, id).then(x => f1Official('drivers', { page: f1Driver(x.name).page, name: x.name })), 12_000) : null,
      // A driver who isn't one of the season's twenty-two (a practice's
      // stand-in, a reserve): the sessions he drove (OpenF1) and who he is
      // (Wikipedia, f1-people.js), since ESPN and formula1.com have neither.
      league === 'f1'
        ? athlete(league, id)
            .then(x => (f1Driver(x.name).team ? null : Promise.all([seasonEvents(league).then(evs => sessionsDriven(evs, id, x.name)).catch(() => []), inTime(driverAbout(x.name))])))
            .then(g => (g ? { outings: g[0], about: g[1] } : null))
            .catch(() => null)
        : null
    ]);
    // ESPN's player card can name a club record of its own ("RC STRASBOURG
    // ALSACE I", id 133232, no badge) for a club's real side (Strasbourg):
    // opened from a game, the side he played for in it is his team; else
    // the name made readable ("RC Strasbourg Alsace").
    const odd = !a.teamLogo && /^[^a-z]*[A-Z]{3}[^a-z]*$/.test(a.team || '');
    const side = game && odd ? [game.e.home, game.e.away].find(x => x && String(x.id) === gameLine(game.data, id)?.[0]?.team) : null;
    if (side) Object.assign(a, { team: side.name, teamId: String(side.id), teamLogo: side.logo || '', teamColor: side.color || a.teamColor });
    else if (odd) {
      a.team = a.team.replace(/\s+(I{1,3}|B|II)$/, '').toLowerCase().replace(/(^|[\s-])(\S)/g, (m, sp, c) => sp + c.toUpperCase()).replace(/\b(Rc|Fc|Ac|Sc|Ss|As|Us|Cf|Sv|Vfb|Vfl|Psv|Afc)\b/g, w => w.toUpperCase());
      // Its club as the league names it (Strasbourg: 史特拉斯堡), where one of its words is.
      const known = a.team.split(/\s+/).find(w => w.length > 3 && teamNameZh(LEAGUES[league]?.play || league, w, sport));
      if (known) a.team = known;
    }
    // A new regular season begun and ESPN's card still last season's: this
    // season's from his games so far (athleteOverview's now), last season's
    // regular season, playoffs and ranks put away; his career stays.
    if (ov?.now && !String(a.stats?.title || '').includes(ov.now.name)) {
      a.stats = ov.now.stats;
      ov.season = { title: `${ov.now.name} season stats`, rows: [ov.now.row, ...(ov.season?.rows || []).filter(r => /career/i.test(r.name))] };
      ov.rankings = [];
    } else if (ov?.now?.row?.cells?.length) {
      // ESPN's card this season's but a game behind his own log (Kyshawn
      // George's 17.9 over 11 games over a log of 12 and 本季 18.5, 11-12):
      // the log's numbers, ESPN's ranks beside them till it catches up.
      const gp = r => Number(r?.cells?.find(c => c.label === 'GP')?.value);
      const at = (ov.season?.rows || []).findIndex(r => /^regular season$/i.test(r.name));
      if (at >= 0 && gp(ov.now.row) > gp(ov.season.rows[at])) {
        a.stats = { ...a.stats, list: ov.now.stats.list.map(x => ({ ...x, rank: (a.stats?.list || []).find(y => y.label === x.label)?.rank || '' })) };
        ov.season = { ...ov.season, rows: ov.season.rows.map((r, k) => (k === at ? ov.now.row : r)) };
      }
    }
    const en = L() === 'en';
    const W = (zh, eng) => (en ? eng : zh);
    // A pitcher's role as he's used now (his last games), not the season's.
    const position = sport === 'baseball' ? pitcherRole(a.position, ov?.log) : a.position;
    const driver = league === 'f1' ? f1Driver(a.name) : null;
    const champ = table ? driverSeason(table, id) : null;
    const name = driver && !en && driver.zh !== a.name ? `${driver.zh}` : a.name;
    // A stand-in's car now (the last session he drove): his team, colour and number.
    const outings = guest?.outings || [];
    const lastCar = outings.at(-1) || null;
    const guestTeam = lastCar?.team ? f1Constructor(lastCar.team).name : '';
    const draft = draftOf(a.draft);
    const draftNode = draft ? el('span', { text: W(`${draft.year} 年${draft.round === 1 ? '首' : `第 ${draft.round} `}輪第 ${draft.pick} 順位`, `${draft.year} · Round ${draft.round}, pick ${draft.pick}`) }) : null;
    const facts = [
      guestTeam ? [W('車隊', 'Team'), withMark(constructorBadge(guestTeam, 'xs'), en ? guestTeam : f1Constructor(guestTeam).zh)] : null,
      guestTeam ? null : [sport === 'racing' ? W('車隊', 'Team') : T('team'), withMark(driver?.team ? constructorBadge(driver.team, 'xs') : a.teamLogo ? logo(a.teamLogo, a.team, 'xs') : null, driver?.team && !en ? f1Constructor(driver.team).zh : (a.team && !en ? teamNameZh(LEAGUES[league]?.play || league, a.team, sport)?.short : '') || a.team || driver?.team || '')],
      [T('country'), withMark(countryFlag(a.country) ? el('span', { class: 'fact-flag', 'aria-hidden': 'true', text: countryFlag(a.country) }) : null, countryName(a.country, L()))],
      [T('position'), zhLater(position)],
      [T('age'), a.age ? String(a.age) : ''],
      [T('height'), metric(a.height, L())],
      [T('weight'), metric(a.weight, L())],
      [T('born'), dateText(a.dob, a.born, L())],
      [T('birthPlace'), zhLater(birthPlaceOf(official?.grids, a.birthPlace))],
      // How he came into the league (Jay 2026-10-31: his history with his
      // facts): the draft (its team once the league's table is in), his
      // first season, his seasons in it, his college.
      [W('選秀', 'Draft'), draftNode],
      [W('初登場', 'Debut'), a.debut ? W(`${a.debut} 年`, String(a.debut)) : ''],
      [W('年資', 'In the league'), seasonsIn(a.experience) ? W(`第 ${seasonsIn(a.experience)} 季`, a.experience) : ''],
      [W('大學', 'College'), a.college ? (en ? a.college : teamNameZh('ncaaf', a.college)?.full || a.college) : '']
    ].filter(x => x && x[1]);
    const og = official?.grids || {};
    const weekends = (official?.weekends || []).map(w => ({ ...w, me: w.rows[0], e: eventOfRace(races, w.date) }));
    // Each race this season: where they finished (the race, else the sprint), latest first.
    const raceRows = (races || [])
      .flatMap(e => {
        const race = (e.sessions || []).find(x => x.abbr === 'Race' && x.status.state === 'post');
        const at = race ? race.field.findIndex(c => c.id === String(id)) : -1;
        const sprint = (e.sessions || []).find(x => x.abbr === 'SR' && x.status.state === 'post');
        const sp = sprint ? sprint.field.findIndex(c => c.id === String(id)) + 1 : 0;
        return at >= 0 ? [{ name: e.name, start: race.start, pos: at + 1, sprint: sp, e }] : [];
      })
      .sort((x, y) => y.start.localeCompare(x.start));
    // The season in four numbers: wins, podiums, the best and the average finish.
    const finishes = raceRows.map(r => r.pos);
    const summaryTiles = finishes.length
      ? [
          tile(W('分站冠軍', 'Wins'), String(finishes.filter(p => p === 1).length)),
          tile(W('頒獎台', 'Podiums'), String(finishes.filter(p => p <= 3).length)),
          tile(W('最佳成績', 'Best finish'), `P${Math.min(...finishes)}`),
          tile(W('平均名次', 'Average finish'), `P${(finishes.reduce((x, y) => x + y, 0) / finishes.length).toFixed(1)}`)
        ]
      : [];
    // Their season race by race (formula1.com's, else ESPN's finishes) and its sums.
    const runs = sport === 'racing' ? seasonRuns(weekends, raceRows, r => finishOf(r, en), (pos, sp) => (RACE_PTS[pos - 1] || 0) + (SPRINT_PTS[sp - 1] || 0)) : [];
    const sums = seasonSums(runs);
    // Their teammate (same car, the fairest yardstick): points, place, and who finished (and qualified) ahead.
    const mateRow = driver?.team ? table?.flatMap(g => g.rows).find(r => r.athlete && r.id !== String(id) && f1Driver(r.en || r.name).team === driver.team) : null;
    const mate = mateRow ? driverSeason(table, mateRow.id) : null;
    const placeLine = c => (c ? W(`P${c.pos} · ${c.points} 分`, `P${c.pos} · ${c.points} pts`) : '');
    const mateCard = mate
      ? f1MateCard(
          { id, name: driverShort(a.name), pic: { id, name: a.name, headshot: a.headshot, logo: fallback.logo }, points: champ?.points, line: placeLine(champ) },
          { id: mateRow.id, row: mateRow, name: driverShort(mateRow.en || mateRow.name), pic: mateRow, points: mate.points, line: placeLine(mate) },
          mateDuel(races, id, mateRow.id),
          driver?.color,
          en
        )
      : null;
    // Their last games (team sports): the date, the other side, the result,
    // their numbers. Each game says its competition (a Nations League game
    // among a club's; one competition for all: once, at the top), and one of
    // ours opens its match.
    const log = ov?.log;
    const compOf = g => (g.league ? leagueName(g.league, L()) : compWord(g.leagueName, en) || zhLater(g.leagueName, 'en'));
    const matchOf = g => {
      const us = { id: g.team.id, name: g.team.abbr, short: g.team.abbr, abbr: g.team.abbr, logo: g.team.logo };
      const them = { id: g.opp.id, name: g.opp.name, short: g.opp.abbr || g.opp.name, abbr: g.opp.abbr, logo: g.opp.logo };
      const [ours, theirs] = g.score.split('-');
      const home = g.home ?? g.at !== '@';
      return { id: g.id, league: g.league, kind: 'match', start: g.date, status: { state: 'post', detail: '', short: '', completed: true, name: 'STATUS_FULL_TIME', clock: '', period: 0 }, home: { ...(home ? us : them), score: home ? ours : theirs }, away: { ...(home ? them : us), score: home ? theirs : ours } };
    };
    const opensMatch = g => Boolean(g.league && LEAGUES[g.league]?.espn && g.team.id && g.opp.id && /^\d+$/.test(g.id));
    // A game opened as the home page opens it: its whole record from the
    // team's schedule (a playoff game with its round and series, a tap to
    // the whole series), else that day's scoreboard, else as the log has it.
    let schedule = null;
    const scheduleOf = () => (schedule ??= a.teamId ? teamSchedule(league, a.teamId).catch(() => []) : Promise.resolve([]));
    // (The scoreboard's: the schedule's has the note, not the round,
    // series and stage the header's line and its tap need.)
    const openLogGame = async g => {
      const listed = g.league === league ? (await scheduleOf()).find(x => String(x.id) === String(g.id)) : null;
      const at = Date.parse(listed?.start || g.date || '');
      const days = Number.isFinite(at) ? [-1, 0, 1].map(k => new Date(at + k * 86_400_000).toISOString().slice(0, 10).replaceAll('-', '')) : [];
      const board = days.length ? (await scoreboard(g.league, days).catch(() => [])).find(x => String(x.id) === String(g.id)) : null;
      ctx.openEvent(board || listed || matchOf(g));
    };
    // A logged game's line under its head: its competition where the card mixes them, and its round
    // (第 16 輪), filled in once its season's read; none, no line.
    const logComp = (g, comp) => {
      const round = el('span');
      const line = el('small', { class: 'glog-comp' }, [comp ? compOf(g) : null, round]);
      const fill = load => {
        const t = roundTag(g, L(), load);
        round.textContent = t ? `${comp ? ' · ' : ''}${t}` : '';
        line.hidden = !comp && !t;
      };
      fill(() => line.isConnected && fill());
      return line;
    };
    const logCardOf = (log, head = '') => {
      // (One competition for all its games: said once, at the top.)
      const oneComp = new Set(log.games.map(g => g.league || g.leagueName)).size === 1 ? log.games[0] : null;
      return card(
          // Last season's (ESPN's until a player's first game of the new one: April's in October), said to be.
          head || (Date.now() - (Date.parse(log.games[0]?.date || '') || Date.now()) > 45 * 86_400_000 ? W(`上季最後 ${log.games.length} 場`, `Last season's last ${log.games.length}`) : W(`近 ${log.games.length} 場`, `Last ${log.games.length} games`)),
          el(
            'div',
            { class: 'glog' },
            log.games.map(g => {
              const { big, small } = logPicks(log, sport);
              const at = k => g.stats[log.labels.indexOf(k)];
              const said = v => (en ? v : LOG_WORDS[v] || v);
              const name = k => statName(k, L(), { sport, long: log.longs?.[log.labels.indexOf(k)], pitching: log.labels.includes('IP') });
              const taps = opensMatch(g);
              return el('div', { class: `glog-game${taps ? ' q-press' : ''}`, ...(taps ? { role: 'button', tabindex: '0', onclick: () => openLogGame(g) } : {}) }, [
                el('div', { class: 'glog-head' }, [
                  el('span', { class: 'glog-date num', text: g.date ? localDate(Date.parse(g.date)).slice(5).replace('-', '/') : '' }),
                  el('span', { class: 'glog-opp' }, [el('span', { class: 'muted', text: g.at === '@' ? '@' : 'vs' }), logo(g.opp.logo, g.opp.name, 'xs'), el('strong', { text: g.opp.abbr || g.opp.name })]),
                  g.pre ? el('small', { class: 'glog-comp', text: W('熱身賽', 'Preseason') }) : logComp(g, !oneComp && (g.league || g.leagueName)),
                  g.live
                    ? el('span', { class: 'result-pill live', text: [W('進行中', 'Live'), g.score].filter(Boolean).join(' ') })
                    : el('span', { class: `result-pill ${g.result === 'W' ? 'w' : g.result === 'L' ? 'l' : g.result === 'D' || g.result === 'T' ? 'd' : ''}`, text: [g.result ? (en ? g.result : { W: '勝', L: '敗', D: '和', T: '和' }[g.result] || g.result) : '', g.score].filter(Boolean).join(' ') })
                ]),
                // (Not in the box score at all: said, not a row of empty figures.)
                g.unknown
                  ? null
                  : !g.live && g.stats.every(v => v === '' || v == null || v === 'DNP')
                  ? el('p', { class: 'glog-more muted', text: W('未上場', 'Did not play') })
                  : big.length
                  ? el(
                      'div',
                      { class: 'glog-big' },
                      big.map(k => el('div', { class: 'glog-fig' }, [el('b', { class: 'num', text: said(at(k) ?? '–') }), el('small', { text: LOG_BIG[k]?.[en ? 1 : 0] || name(k) })]))
                    )
                  : null,
                small.length && !g.unknown && !g.stats.every(v => v === '' || v == null || v === 'DNP')
                  ? el(
                      'p',
                      { class: 'glog-more' },
                      small.map(k => {
                        const v = said(at(k) ?? '');
                        if (v === '' || v === '–') return null;
                        if (k === 'MIN') return el('span', { class: 'num', text: W(`${v} 分鐘`, `${v} min`) });
                        if (/[^\d.\-/]/.test(v)) return el('span', { text: v });
                        return el('span', {}, [`${LOG_SMALL[k]?.[en ? 1 : 0] || name(k)} `, el('b', { class: 'num', text: v })]);
                      })
                    )
                  : null,
                taps ? el('span', { class: 'glog-chev', 'aria-hidden': 'true', text: '›' }) : null
              ]);
            })
          ),
          { sub: oneComp && (oneComp.league || oneComp.leagueName) ? compOf(oneComp) : '' }
        );
    };
    // (This season begun, none of his yet: said so, not last season's.)
    const noGamesCard = () => card(W('近期比賽', 'Games'), el('p', { class: 'muted glog-none', text: W(`${ov.now.name} 例行賽還沒出賽`, `No ${ov.now.name} regular-season games yet`) }));
    // His games in more than one competition (a club's league, a European
    // cup, his country's): a chip each and 全部, the page's own first (a
    // team's page has the same, Jay 2026-10-30).
    // (`page`: 賽程's whole season, ten at a time and 再看 10 場, as a team's 賽程 has its results.)
    const logBox = (lg, { head = '', page = false } = {}) => {
      const comps = [...new Set(lg.games.map(g => g.league || g.leagueName).filter(Boolean))].sort((a, b) => (b === league) - (a === league) || Boolean(LEAGUES[b]) - Boolean(LEAGUES[a]));
      if (comps.length < 2 && !page) return logCardOf(lg, head);
      let pick = comps.length < 2 ? 'all' : comps.includes(league) ? league : 'all';
      let shown = 10;
      const box = el('div', { class: 'log-box' });
      const draw = () => {
        const list = pick === 'all' ? lg.games : lg.games.filter(g => (g.league || g.leagueName) === pick);
        const left = list.length - shown;
        put(
          box,
          comps.length > 1 ? segmented([...comps.map(k => [k, LEAGUES[k] ? leagueName(k, L()) : k]), ['all', W('全部', 'All')]], pick, v => ((pick = v), (shown = 10), draw()), 'scroll stage-filter', { chips: true }) : null,
          logCardOf({ ...lg, games: page ? list.slice(0, shown) : list }, head),
          page && left > 0 ? moreToggle({ more: W(`再看 ${Math.min(10, left)} 場`, `Show ${Math.min(10, left)} more`), less: null, onToggle: () => ((shown += 10), draw()) }) : null
        );
      };
      draw();
      return box;
    };
    // 賽程: his every game this season (ov.allLog: Jay 2026-11-14, 概況's last five said again was "so duplicated").
    const allHead = W('已結束', 'Results');
    let logCard = ov?.allLog?.games.length ? logBox(ov.allLog, { head: allHead, page: true }) : log?.games.length ? logBox(log) : ov?.now?.none ? noGamesCard() : null;
    // (ESPN's honours; a footballer's from his career, its competitions in our words.)
    // (A footballer's: each competition won said in full, 歐霸盃冠軍, with the club he won it with; Jay 2026-10-31: "what is 歐霸".)
    const trophyName = name => (en ? `${name} winner` : OLYMPIC.test(name) ? '奧運足球金牌' : trophyWord(name) ? `${trophyWord(name)}冠軍` : zhLater(name, 'en', x => `${x}冠軍`));
    const awardsOf = (list, comps = false) => card(W('榮譽', 'Honours'), el('ul', { class: 'award-list' }, list.map(w => el('li', {}, [el('strong', {}, [comps ? trophyName(w.name) : zhLater(w.name)]), w.count ? el('span', { class: 'award-count num', text: w.count.replace(/x$/i, '×') }) : null, w.seasons.length ? el('small', { class: 'muted', text: [...(w.teams || []).map(t => (en ? t : teamNameZh('', t, 'soccer')?.short || t.replace(/^(.+?)( U-?\d\d)?$/, (m, c, u = '') => countryName(c, L()) + u))), w.seasons.slice(0, 6).map(x => x.replace(/^(\d{4})\/\d\d(\d\d)$/, '$1/$2').replace(/^(\d{4})\s+\D+$/, '$1')).join(' · ') + (w.seasons.length > 6 ? ' …' : '')].join(' · ') }) : null]))));
    // A footballer's, no longer than an NBA player's (Jay 12-28: Haaland's was "way worse", then
    // "too long, NBA ain't even that long"): a line a trophy, its count or its season at the end;
    // his sides' four biggest, his own three that weigh most, the rest behind one 再看
    // (career.mjs parseWikiHonours: each by its weight).
    const [TEAM_SHOWN, SOLO_SHOWN] = [4, 3];
    const shortSeason = x => x.replace(/^(\d{4})\/\d\d(\d\d)$/, '$1/$2');
    const awardLine = (name, w, club = '') =>
      el('li', { class: 'award-line', title: [club, w.seasons.map(shortSeason).join(' · ')].filter(Boolean).join(' · ') }, [
        el('strong', { class: 'one-line' }, [name]),
        w.count ? el('span', { class: 'award-count num', text: w.count.replace(/x$/i, '×') }) : el('small', { class: 'muted num', text: shortSeason(w.seasons[0] || '') })
      ]);
    const clubOf = w => (w.teams || []).map(t => (en ? t : teamNameZh('', t, 'soccer')?.short || t)).join(' · ');
    const footballAwards = (team, solo) => {
      const box = el('div', { class: 'award-groups' });
      let all = false;
      const draw = () => {
        const t = all ? team : team.slice(0, TEAM_SHOWN);
        const o = all ? solo : solo.slice(0, SOLO_SHOWN);
        const left = team.length - t.length + solo.length - o.length;
        put(
          box,
          t.length ? el('p', { class: 'mini-h', text: W('團隊榮譽', 'With his teams') }) : null,
          t.length ? el('ul', { class: 'award-list compact' }, t.map(w => awardLine(trophyName(w.name), w, clubOf(w)))) : null,
          o.length ? el('p', { class: 'mini-h award-solo-h', text: W('個人獎項', 'Individual') }) : null,
          o.length ? el('ul', { class: 'award-list compact' }, o.map(w => awardLine(en ? w.name : w.zh || zhLater(w.name), w))) : null,
          left > 0 || all ? moreToggle({ more: W(`再看 ${left} 項`, `${left} more`), less: W('收起', 'Fewer'), open: all, onToggle: open => ((all = open), draw()) }) : null
        );
      };
      draw();
      return card(W('榮譽', 'Honours'), box);
    };
    let awardsCard = ov?.awards?.length ? awardsOf(ov.awards) : null;
    const nextRace = (races || []).find(e => e.status.state !== 'post' && Date.parse(e.end || e.start) > Date.now() - 86_400_000);
    // A player in any league; a team sport's with their team, whose games are theirs.
    const team = !individual(league) && a.teamId ? { id: String(a.teamId), name: a.team || '' } : null;
    const followBtn = followButton(() => ctx.isFollowed(league, id), () => ctx.toggleFollow(league, { id, name: a.name || fallback.name, logo: a.headshot || fallback.logo, athlete: true, ...(team ? { team } : {}) }));
    // Their team in the viewer's language (道奇, not "Los Angeles Dodgers" cut to "Los Angel…").
    const teamShown = driver?.team && !en ? f1Constructor(driver.team).zh : a.team && !en ? teamNameZh(LEAGUES[league]?.play || league, a.team, sport)?.short || a.team : a.team || driver?.team;
    // Their team at a glance: its logo and name, a tap to its page (a driver's, an individual's: as before).
    // A tap opens it in its own league, only when that's one of ours (a
    // national side's player's club in Cyprus: its name, no page).
    // A driver's team, as a player's: its badge and name, a tap to its page.
    const teamChip = driver?.team || guestTeam
      ? el('button', { class: 'hero-team', type: 'button', onclick: () => openConstructor({ id: '', name: driver?.team || guestTeam, en: driver?.team || guestTeam }) }, [constructorBadge(driver?.team || guestTeam, 'xs'), el('span', { text: driver?.team ? teamShown : en ? guestTeam : f1Constructor(guestTeam).zh })])
      : team && teamShown
        ? el('span', { class: 'hero-team' }, [
            a.teamLogo ? logo(a.teamLogo, teamShown, 'xs') : null,
            // (Its name on one line: a club with no Chinese name as ESPN writes it, its short name where the whole one doesn't fit, CSKA 1948 for CSKA 1948 Sofia; Jay 11-17.)
            el('span', { class: 'hero-team-text' }, [fitChoice(el('span'), [teamShown, ...(teamShown === a.team && a.teamShort && a.teamShort !== a.team ? [a.teamShort] : [])])])
          ])
        : null;
    // Its league under it, on one line too: never a pill of three lines (Jay 11-17).
    // (ESPN's short name where the whole one doesn't fit, in English: UECL Qualifying.)
    const leagueLine = (text, short = '') => (en && short && short !== text ? fitChoice(el('small', { class: 'hero-team-league' }), [text, short]) : fitLine(el('small', { class: 'hero-team-league' }, [text])));
    // A club from a league we don't cover says which league it is (few know Omonia Aradippou).
    if (teamChip && team)
      homeLeague(league, team.id)
        .then(({ key, name, short }) => {
          if (!teamChip.isConnected) return;
          if (!key || !hasTeamPage(key)) {
            // (In Taiwan's words where it's a competition we name, 歐協聯資格賽 for ESPN's "UEFA Conference League Qualifying", never a machine's.)
            if (name) teamChip.querySelector('.hero-team-text').append(leagueLine(compWord(name, en) || zhLater(name, 'en'), short));
            return;
          }
          const tap = el('button', { class: 'hero-team', type: 'button', onclick: () => ctx.openTeam(key, team.id, { id: team.id, name: teamShown, logo: a.teamLogo }) }, [...teamChip.childNodes]);
          // Opened from another competition (a national side's player from the Nations League): his club's league
          // said too, one of ours or not (Jay 2026-11-14: Toklomati's 夏洛特 said no MLS).
          if (key !== league) tap.querySelector('.hero-team-text').append(leagueLine(leagueName(key, L())));
          teamChip.replaceWith(tap);
        })
        .catch(() => {});
    // (A stand-in: his number in that car, and what he is: one who drives a practice, not the races.)
    const sub = guest ? [lastCar?.number ? `#${lastCar.number}` : '', outings.some(o => ['Race', 'SR', 'Qual', 'SQ', 'SS'].includes(o.abbr)) ? W('代打車手', 'Stand-in') : W('試車手', 'Test driver')].filter(Boolean) : [a.jersey ? `#${a.jersey}` : '', zhLater(position), teamChip ? '' : teamShown || countryName(a.country, L())].filter(Boolean);
    const heroColor = driver?.team ? driver.color : guestTeam ? lastCar.colour || f1Constructor(guestTeam).color : a.teamColor;
    // Their headshot (ESPN's; none, every footballer: TheSportsDB's cut-out, personPic finds it).
    const pic = el('span', { class: 'pic-slot' }, [personPic({ id, name: a.name, headshot: a.headshot || guest?.about?.photo || null, logo: fallback.logo, flag: a.flag }, league, 'xxl round')]);
    // The key numbers in a strip under the hero (the season's first few).
    const stripOf = () => {
      // (A driver: his place, points, wins and podiums.)
      if (sport === 'racing') return f1Strip(champ, sums, en);
      // (Every one ESPN's "--", a player who hasn't played: none, never a strip of dashes; Jay 12-01, an NFL backup's.)
      const keyNums = noneYet(a.stats) ? [] : a.stats.list.slice(0, 4);
      return keyNums.length ? el('div', { class: 'team-strip' }, keyNums.map(x => el('div', { class: 'ts-cell' }, [el('strong', { class: 'num', text: x.value }), el('small', { text: statName(x.label, L(), { sport, long: x.name }) })]))) : null;
    };
    const stripBox = el('div', { class: 'strip-slot' }, [stripOf()]);
    const strip = stripBox;
    // Tabs: 概況 (the latest, this season), 數據 (the numbers), 近期比賽 (the
    // game log), 資料 (profile, honours); only those with something in them.
    const keep = list => list.filter(Boolean);
    const racing = sport === 'racing';
    // This season's numbers: 概況's card and 數據's rows, drawn again when a
    // game newer than ESPN's log comes in (the one on now among them).
    const seasonCardOf = () =>
      racing || !(a.stats.list.length || a.stats.none)
        ? null
        : card(seasonTitle(a.stats.title), a.stats.none || noneYet(a.stats) ? el('p', { class: 'muted glog-none', text: W('本季例行賽還沒出賽', 'No regular-season games yet') }) : el('div', { class: 'q-rows-full q-rows-keep stat-grid' }, a.stats.list.map(x => tile(statName(x.label, L(), { sport, long: x.name }), x.value, x.rank))), { sub: a.stats.live ? W('含進行中的比賽', 'With the game on now') : '' });
    let seasonCard = seasonCardOf();
    const rowsCardOf = () => (ov?.season ? card(en || !/career/i.test(ov.season.title) ? statsTitle(ov.season.title, L()) || T('season') : '生涯數據', el('div', { class: 'glog' }, ov.season.rows.map(r => seasonRow(r, ov.season.rows, sport, en))), { sub: a.stats.live ? W('含進行中的比賽', 'With the game on now') : '' }) : null);
    let rowsCard = rowsCardOf();
    // A basketball player's season beyond the four (hoops.mjs), from this season's own log
    // (made and tried in it): 概況 his points game by game and his form, 數據 his shooting,
    // per 36, his highs; his splits read behind the page.
    const hoopsLog = sport === 'basketball' && ov?.seasonLog?.labels?.includes('FG') ? ov.seasonLog : null;
    const hoopsGame = g => openLogGame({ ...g, league: g.league || league });
    let hoops = hoopsLog ? hoopsSeason(hoopsLog) : null;
    let hoopsForm = hoops ? hoopsFormCard(hoops, heroColor, en, hoopsGame) : null;
    const hoopsMoreOf = () => (hoops ? keep([hoopsShootingCard(hoops, en), hoopsMoreCard(hoops, en), hoopsHighsCard(hoops, en, hoopsGame)]) : []);
    let hoopsMore = hoopsMoreOf();
    // 概況 (a driver): his season as a line, his next weekend as 賽事 shows it, his teammate.
    // (Not a stand-in's next race: he isn't in it.)
    const nextWeekend = nextRace && !guest ? ctx.weekendCard(splitWeekend(nextRace, Date.now(), L())) : null;
    const overview = keep([
      racing ? f1FormCard(runs, heroColor, en, { gap: champ?.pos > 1 ? champ.gap : '', sums }) : null,
      nextWeekend ? el('div', { class: 'team-next' }, [el('p', { class: 'mini-h', text: W('下一站', 'Next race') }), nextWeekend]) : null,
      outings.length ? outingsCard(outings, en) : null,
      guest?.about ? aboutCard(guest.about, en) : null,
      mateCard,
      seasonCard,
      hoopsForm
    ]);
    // A team sport's player as his team's page has it (Jay 2026-10-30, one
    // shape for every page): 概況 opens on his team's next game and his last
    // line, 賽程 the next game then his game log.
    const nextBox = el('div', { class: 'team-next', hidden: true });
    // (上一場 is the last game over: the one on now is 正在進行 above it, never both, Jay 2026-11-09.)
    const lastOf = lg => { const done = (lg?.games || []).filter(g => !g.live); return done.length ? logCardOf({ ...lg, games: done.slice(0, 1) }, W('上一場', 'Last game')) : null; };
    let lastCard = racing ? null : lastOf(log);
    if (!racing) overview.unshift(...[nextBox, lastCard].filter(Boolean));
    // His career, read once: 資料's and 數據's cards below, his country's games here.
    const careerRead = (tries = 0) => playerCareer(league, id, a).catch(e => (tries < 2 && s.dialog.isConnected && (e?.status === 429 || !(e?.status >= 400)) ? new Promise(r => setTimeout(r, e?.status === 429 ? 65_000 : 8_000)).then(() => (s.dialog.isConnected ? careerRead(tries + 1) : null)) : Promise.reject(e)));
    let careerP = null;
    const careerOnce = () => (careerP ??= careerRead());
    // 下一場: his club's next game, and his country's before it (a capped
    // footballer still in its side, his career's: Haaland's Norway in the
    // Nations League while City wait, Jay 11-12), each its competition said.
    let box2 = null;
    const paintNext = (clubGames, country = []) => {
      // (His club's never a friendly, as the club's own page: New England's preseason game at Brøndby his 下一場
      // in December, Jay 12-19. His country's friendlies are its games.)
      const list = clubGames.filter(x => !x.friendly);
      const soon = l => l.filter(x => x.status.state !== 'post' && !x.status.void && Date.parse(x.start) > Date.now() - 4 * 3_600_000);
      const club = soon(list)[0];
      const all = [...soon(country).filter(x => !club || Date.parse(x.start) < Date.parse(club.start)), club].filter(Boolean).sort((x, y) => Date.parse(x.start) - Date.parse(y.start));
      if (!all.length || !s.dialog.isConnected) return;
      // (A game on now is 正在進行, not 下一場, alone.)
      const rows = onAir(all[0]) ? all.slice(0, 1) : all.slice(0, 3);
      const nextTitle = rows.length > 1 ? W('接下來', 'Coming up') : nextWord(rows[0], L());
      const mixed = all.some(x => country.includes(x));
      const fill = (box, shown = rows, title = nextTitle) => put(box, el('p', { class: 'mini-h', text: title }), el('div', { class: 'q-card list' }, shown.map(x => eventRow(x, { league: mixed || ahead.some(y => country.includes(y)), round: true }))));
      // 賽程: what's ahead, his club's and his country's, up to 15 (概況 has the next one to three).
      const ahead = [...soon(country), ...soon(list)].sort((x, y) => Date.parse(x.start) - Date.parse(y.start)).slice(0, 15);
      fill(nextBox);
      nextBox.hidden = false;
      if (!box2) {
        box2 = nextBox.cloneNode(false);
        games.unshift(box2);
      }
      fill(box2, ahead, ahead.length > 1 ? W('接下來', 'Coming up') : nextTitle);
      box2.hidden = false;
      if (view === 'overview') paintTab();
      if (!views.some(v => v[0] === 'games')) {
        const at = views.findIndex(v => v[0] === 'numbers' || v[0] === 'bio');
        views.splice(at >= 0 ? at : views.length, 0, ['games', W('賽程', 'Games'), games]);
        paintTab();
      }
      if (view === 'games') paintTab();
    };
    if (!racing && a.teamId)
      scheduleOf().then(list => {
        paintNext(list);
        if (sport === 'soccer')
          careerOnce()
            .then(c => {
              const side = c?.national?.[0];
              return side && side.to == null ? nationalGames(side.team.name) : [];
            })
            .then(country => country.length && paintNext(list, country))
            .catch(() => {});
      });
    const numbers = keep([
      og.gp ? card(W('正賽', 'Grand Prix'), f1Tiles(og.gp, en)) : summaryTiles.length ? card(W('本季表現', 'This season'), el('div', { class: 'q-rows-full q-rows-keep stat-grid' }, summaryTiles)) : null,
      og.sprint ? card(W('衝刺賽', 'Sprint'), f1Tiles(og.sprint, en)) : null,
      rowsCard,
      ...hoopsMore,
      ov?.rankings?.length ? card(T('rankings'), el('div', { class: 'q-rows-full q-rows-keep stat-grid' }, ov.rankings.map(x => tile(statName(x.label, L(), { sport, long: x.long }), x.value, x.rank)))) : null,
      og.career ? card(W('生涯數據', 'Career'), f1Tiles(og.career, en)) : null
    ]);
    const games = keep([
      logCard,
      // A driver's races, a row each (two columns on a wide sheet: twoCols).
      runs.length ? el('div', { class: 'team-next' }, [el('p', { class: 'mini-h', text: W('本季每站', 'Race by race') }), twoCols(el('div', { class: 'q-card list results-list f1-runs' }, f1RunRows(runs, en)))]) : null
    ]);
    // 資料: who he is and how he got here: the profile, every team he has
    // played for (his career, read behind the page), his honours.
    const profileCard = facts.length ? card(T('profile'), el('ul', { class: 'info-list' }, facts.map(([k, v]) => el('li', {}, [el('span', { class: 'info-k', text: k }), el('span', { class: 'info-v' }, [v])])))) : null;
    const teamBtn = driver?.team || guestTeam ? el('button', { class: 'q-btn block with-mark', type: 'button', onclick: () => openConstructor({ id: '', name: driver?.team || guestTeam, en: driver?.team || guestTeam }) }, [constructorBadge(driver?.team || guestTeam, 'sm'), el('span', { text: `${en ? driver?.team || guestTeam : f1Constructor(driver?.team || guestTeam).zh} ›` })]) : null;
    // 生涯車隊 / 生涯球隊 held in its shape while the career is read (as
    // many rows as last time, three the first), so 資料 never jumps when it lands.
    const careerKey = `sports.careerN.v1:${league}:${id}`;
    const careerN = (() => {
      try {
        return Number(localStorage.getItem(careerKey)) || 3;
      } catch {
        return 3;
      }
    })();
    let teamsCard = holdShape(card(sport === 'racing' ? W('生涯車隊', 'Teams') : W('生涯球隊', 'Teams'), el('ul', { class: 'info-list results career-teams' }, Array.from({ length: careerN }, () => el('li', {}, [el('span', { class: 'info-k' }, [el('span', { class: 'fact-mark' }, [el('span', { class: 'logo xs' }), el('strong', { text: 'Team' })]), el('small', { class: 'muted', text: '3 季' })]), el('span', { class: 'info-v num', text: '2019' })])))));
    const bioOf = () => keep([profileCard, teamsCard, awardsCard, teamBtn]);
    const bio = bioOf();
    // 本場 first when opened from a game: his numbers in it, live (drawn
    // again with each of the game page's refreshes while this one is open).
    const views = [
      game ? ['game', W('本場', 'This game'), () => gameCards(game, id, league)] : null,
      ['overview', W('概況', 'Overview'), overview],
      ['games', W('賽程', 'Games'), games],
      ['numbers', W('數據', 'Stats'), numbers],
      ['bio', W('資料', 'Bio'), bio]
    ].filter(v => v && (typeof v[2] === 'function' || v[2].length));
    let view = views[0]?.[0];
    const tabsBox = el('div');
    const tabBody = el('div', { class: 'team-tab' });
    swipeTabs(tabBody, () => ({ list: views.map(v => v[0]), now: view, go: k => ((view = k), paintTab()) }));
    const paintTab = () => {
      // (One full-width row as a team's, never a few pills and a gap: MAP.md.)
      put(tabsBox, views.length > 1 ? segmented(views.map(([k, label]) => [k, label]), view, v => ((view = v), paintTab()), '', { seg: true }) : null);
      tabLayout(tabBody, view, PLAYER_FLOW);
      const v = views.find(x => x[0] === view)?.[2];
      put(tabBody, ...((typeof v === 'function' ? v() : v) || []));
    };
    // His career, read behind the page (資料 and 數據 aren't what it opens
    // on): 資料's teams and honours, 數據's seasons, the draft's team.
    // (Jolpica's too-many, 429: asked again a minute on, twice, while the page is open; any other
    // refusal, a 401 or a 404, is final at once: the held card goes, never a minute of grey, Jay 12-09.)
    careerOnce()
      .then(c => {
        if (!s.dialog.isConnected) return;
        if (!c) return Promise.reject(new Error('no career'));
        const draftTeam = c.draftTeam;
        if (draftTeam && draftNode) draftNode.after(el('span', { class: 'info-sub', text: `${en ? draftTeam.name : teamNameZh(LEAGUES[league]?.play || league, draftTeam.name, sport)?.short || draftTeam.short || draftTeam.name}` }));
        teamsCard = careerTeams(c, a, league, sport, en);
        try {
          localStorage.setItem(careerKey, String(teamsCard?.querySelectorAll('.career-teams > li').length || 0));
        } catch {}
        if (!awardsCard && (c.awards?.length || c.individual?.length)) awardsCard = c.individual ? footballAwards(c.awards || [], c.individual) : awardsOf(c.awards, true);
        bio.splice(0, bio.length, ...bioOf());
        const table = seasonsCard(c, sport, en);
        if (table) numbers.push(table);
        let added = false;
        for (const [k, label, list] of [['numbers', W('數據', 'Stats'), numbers], ['bio', W('資料', 'Bio'), bio]]) {
          if (!list.length || views.some(v => v[0] === k)) continue;
          const at = k === 'numbers' ? views.findIndex(v => v[0] === 'bio') : -1;
          views.splice(at < 0 ? views.length : at, 0, [k, label, list]);
          added = true;
        }
        if (added || view === 'bio' || view === 'numbers') paintTab();
      })
      .catch(() => {
        // (No career: the held card goes.)
        teamsCard = null;
        bio.splice(0, bio.length, ...bioOf());
        if (view === 'bio') paintTab();
      });
    if (game) {
      const live = () => (s.dialog.isConnected ? view === 'game' && tabBody.isConnected && put(tabBody, ...gameCards(game, id, league)) : game.subs.delete(live));
      game.subs.add(live);
      s.dialog.addEventListener('close', () => game.subs.delete(live));
    }
    put(
      content,
      el('div', { class: `team-head player-hero${cardColor(heroColor) ? ' tinted' : ''}`, style: cardColor(heroColor) ? `--hero:${cardColor(heroColor)}` : null }, [
        pic,
        el('div', { class: 'team-head-text' }, [
          // The name a little smaller where long (fitNumbers on .team-head h3); a long
          // one on two lines, the given names over the surname (Donovan / Mitchell,
          // never Samir El / Mourabet); the number with the position under it.
          el('h3', {}, heroName(playerName(name, 'full', name))),
          // (The box scores' form under it, where it differs.)
          name !== a.name ? el('small', { class: 'muted', text: a.name || name }) : null,
          teamChip,
          el('p', { class: 'muted' }, joinNodes(sub, ' · ')),
          // Why he's out and when he's back, as the team's page says it (Jay, 2026-10-22), the report's word under it.
          // (Not when the card under the hero says it.)
          a.injuries.length && !a.injury ? el('p', { class: 'injury-tag', text: a.injuries.map(injuryText).join(' ') }) : null,
        ]),
        followBtn
      ]),
      // Why he's out and when he's back (Jay, 2026-10-22: said only on the
      // team's page), the report's word under it: a card of its own under
      // the hero, whatever the tab.
      // (Three tiers, not one crowded line: the status and what's wrong, when he's back under it, the report's word below a hairline.)
      a.injury ? injuryCard(a.injury, league) : null,
      strip,
      tabsBox,
      tabBody
    );
    paintTab();
    // 分項數據 (ESPN's splits: home and road, wins and losses, each month), after his highs.
    if (hoops)
      athleteSplits(league, id)
        .then(sp => {
          const sc = hoopsSplitsCard(sp, en);
          if (!sc || !s.dialog.isConnected) return;
          const after = hoopsMore.at(-1);
          const k = after ? numbers.indexOf(after) : -1;
          numbers.splice(k >= 0 ? k + 1 : numbers.length, 0, sc);
          if (view === 'numbers') paintTab();
        })
        .catch(() => {});
    // 聯盟排名: where he stands in each of the league's 數據領先 lists (its
    // top hundred), the best places first, put into 概況 once read; two at least.
    if (!racing && hasLeaders(sport, LEAGUES[league]?.espn))
      leagueLeaders(league)
        .then(data => {
          // (Not those the season's card above already ranks.)
          const ranked = new Map((a.stats?.list || []).filter(x => x.rank).map(x => [statName(x.label, L(), { sport, long: x.name }), x.rank]));
          const above = new Set(ranked.keys());
          // (On 數據 the same place as the season's card: Kyshawn George's 17.9 read 第 51 there and 第 48 名 here, 11-12.)
          const rankShown = r => (ranked.has(leaderLabel(r.stat, sport, en)) ? (en ? rankText(ranked.get(leaderLabel(r.stat, sport, en))) : `${rankText(ranked.get(leaderLabel(r.stat, sport, en)))} 名`) : W(`第 ${r.rank} 名`, `#${r.rank}`));
          const every = playerRanks(data, id, a.name);
          // (His season in this league the leaders' figures where ESPN's are a game behind: one count.)
          if (sport === 'soccer' && ov?.season && freshSeasonRow(ov.season.rows, every, LEAGUES[league]?.en || '') && s.dialog.isConnected) {
            const fresh = rowsCardOf();
            const k = numbers.indexOf(rowsCard);
            if (k >= 0) numbers[k] = fresh;
            rowsCard = fresh;
            if (view === 'numbers') paintTab();
          }
          const ranks = every.filter(r => !above.has(leaderLabel(r.stat, sport, en))).slice(0, 6);
          // One place alone (a bench player's lone 第 74 名) says little and left a near-empty card: none then.
          if (ranks.length < 2 || !s.dialog.isConnected) return;
          // (The lists' length, not the best place's: a rate's 94 qualified made it "前 94 名".)
          const top = Math.min(100, Math.max(...every.map(r => r.of)));
          const rc = card(
            W('聯盟排名', 'League ranks'),
            el('div', {}, [
              el('div', { class: 'q-rows-full q-rows-keep stat-grid' }, ranks.map(r => tile(leaderLabel(r.stat, sport, en), r.value, W(`第 ${r.rank} 名`, `#${r.rank}`)))),
              every.length > ranks.length ? goBar(W('全部聯盟排名', 'All league ranks'), () => ((view = 'numbers'), paintTab())) : null
            ]),
            { sub: W(`各項前 ${top} 名裡`, `Within each top ${top}`) }
          );
          // 數據: every list he's in, in the lists' own order (a team's 數據 ranks every stat too).
          const all = card(W('聯盟排名', 'League ranks'), el('div', { class: 'q-rows-full q-rows-keep stat-grid dense' }, [...every].sort((x, y) => (String(rankShown(x)).match(/\d+/)?.[0] ?? x.rank) - (String(rankShown(y)).match(/\d+/)?.[0] ?? y.rank)).map(r => tile(leaderLabel(r.stat, sport, en), r.value, rankShown(r)))), { sub: W(`各項前 ${top} 名裡`, `Within each top ${top}`) });
          const rowsAt = numbers.indexOf(rowsCard);
          numbers.splice(rowsAt >= 0 ? rowsAt + 1 : numbers.length, 0, all);
          if (!views.some(v => v[0] === 'numbers')) views.splice(views.findIndex(v => v[0] === 'bio') >= 0 ? views.findIndex(v => v[0] === 'bio') : views.length, 0, ['numbers', W('數據', 'Stats'), numbers]);
          const at = overview.findIndex(c => c?.dataset?.kind === 'season');
          overview.splice(at >= 0 ? at + 1 : overview.length, 0, rc);
          if (!views.some(v => v[0] === 'overview')) views.splice(game ? 1 : 0, 0, ['overview', W('概況', 'Overview'), overview]);
          if (view === 'overview' || view === 'numbers') paintTab();
        })
        .catch(() => {});
    // The games ESPN's log hasn't caught up with (it's a day behind, and
    // MLB's leaves the postseason out): the team's games over since its
    // newest, his line from each one's box score, at once.
    if (log && a.teamId && !racing)
      newerGames(league, id, a.teamId, log, scheduleOf, a.name).then(newer => {
        // (This season begun: its preseason left out here too.)
        if (ov?.now) newer = newer.filter(g => !g.pre);
        if (!newer.length || !s.dialog.isConnected) return;
        const all = [...newer, ...log.games];
        const swap = (list, old, fresh) => {
          const at = list.indexOf(old);
          if (at >= 0) list[at] = fresh;
          else list.unshift(fresh);
          if (old?.isConnected) old.replaceWith(fresh);
          return fresh;
        };
        const ids = new Set(newer.map(g => String(g.id)));
        logCard = swap(games, logCard, ov?.allLog ? logBox({ ...ov.allLog, games: [...newer, ...ov.allLog.games.filter(g => !ids.has(String(g.id)))] }, { head: allHead, page: true }) : logBox({ ...log, games: all.slice(0, Math.max(log.games.length, 5)) }));
        if (lastCard) lastCard = swap(overview, lastCard, lastOf({ ...log, games: all }));
        if (!views.some(v => v[0] === 'games')) {
          const at = views.findIndex(v => v[0] === 'numbers' || v[0] === 'bio');
          views.splice(at >= 0 ? at : views.length, 0, ['games', W('賽程', 'Games'), games]);
          paintTab();
        }
        // ESPN's card still last season's: this season's numbers with these games (the one on now counted, said so).
        // (Added up from this season's own log and the games newer than it,
        // in its columns: the log shown can be the overview's, rates alone,
        // last season's games in it, and the season read 0.0 for every rate.)
        const own = ov?.seasonLog?.labels?.includes('FG') ? ov.seasonLog : log;
        const ownIds = new Set(own.games.map(g => String(g.id)));
        const ownNewer = newer.filter(g => !ownIds.has(String(g.id))).map(g => ({ ...g, stats: (own !== log && g.statsFor?.(own.labels)) || g.stats }));
        const line = ov?.now ? logSeasonLine({ labels: own.labels, games: [...ownNewer, ...own.games.filter(g => !g.pre)] }, logSeason(league)) : null;
        if (!line) return;
        a.stats = { ...line.stats, live: all.some(g => g.live) };
        ov.season = { ...ov.season, rows: [line.row, ...ov.season.rows.filter(r => /career/i.test(r.name))] };
        seasonCard = swap(overview, seasonCard, seasonCardOf());
        rowsCard = swap(numbers, rowsCard, rowsCardOf());
        // (His shooting, highs and points by game with the games ESPN's log hasn't yet: the one on now left out.)
        if (hoopsLog && own === hoopsLog) {
          hoops = hoopsSeason({ labels: own.labels, games: [...ownNewer, ...own.games] }) || hoops;
          const form = hoopsFormCard(hoops, heroColor, en, hoopsGame);
          if (hoopsForm && form) hoopsForm = swap(overview, hoopsForm, form);
          const more = hoopsMoreOf();
          if (more.length === hoopsMore.length) hoopsMore = hoopsMore.map((c, k) => swap(numbers, c, more[k]));
        }
        put(stripBox, stripOf());
      });
  } catch {
    put(content, kitUI.empty({
      cls: 'fx-unavailable',
      title: T('failed'),
      action: { label: T('schedule'), onTap: () => ctx.openLeague(league, 'games') }
    }));
  }
}

// ---- An F1 team ---------------------------------------------------------------------------
//
// ESPN has no page for a constructor: its place and points from the
// championship, its two drivers (the kit's grid) with their photos and points,
// and each weekend this season (both drivers' finishes, the points the team took).
const RACE_PTS = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1];
const SPRINT_PTS = [8, 7, 6, 5, 4, 3, 2, 1];
// A team's logo on its colour (its short name if the logo can't be had).
export const constructorBadge = (name, cls = '') => {
  const c = f1Constructor(name);
  const disc = el('span', { class: `logo team-disc ${cls}`, style: `--team:${c.color}`, 'aria-hidden': 'true' });
  disc.append(c.logo ? logoPicture(c.logo, null, 'team-disc-img', () => document.createTextNode(c.short)) : document.createTextNode(c.short));
  return disc;
};
export async function openConstructor(row) {
  // (A team with no name is no team: never a sheet that spins for ever.)
  if (!(row?.en || row?.name)) return;
  const league = 'f1';
  const c = f1Constructor(row.en || row.name);
  const en = L() === 'en';
  const W = (zh, eng) => (en ? eng : zh);
  const s = sheet(leagueName(league, L()), { league, accent: c.color });
  const content = el('div', {}, [spinner()]);
  s.body.append(content);
  try {
    const [table, races, official] = await Promise.all([freshStandings(league).catch(() => null), seasonEvents(league).then(settleScoring).catch(() => []), inTime(f1Official('constructors', { page: c.page, name: c.name }), 12_000)]);
    const og = official?.grids || {};
    const jw = (official?.weekends || []).map(w => ({ ...w, e: eventOfRace(races, w.date) }));
    const groups = table || [];
    const teams = groups.find(g => g.rows.some(r => !r.athlete))?.rows || [];
    const at = teams.findIndex(r => r.id === row.id || f1Constructor(r.en || r.name).name === c.name);
    const me = teams[at] || row;
    const drivers = (groups.find(g => g.rows.some(r => r.athlete))?.rows || []).map((r, i) => ({ ...r, pos: i + 1 })).filter(r => f1Driver(r.en || r.name).team === c.name);
    const ids = new Set(drivers.map(d => d.id));
    // The team's cars this season (most races first), named as the app names them.
    const carRank = d => {
      const i = drivers.findIndex(x => f1Driver(x.en || x.name).surname === d.familyName);
      return i < 0 ? 9 : i;
    };
    const carCount = new Map();
    for (const w of jw) for (const r of w.rows) carCount.set(r.driverId, { n: (carCount.get(r.driverId)?.n || 0) + 1, d: r.result.Driver });
    const cars = [...carCount]
      .sort((x, y) => carRank(x[1].d) - carRank(y[1].d) || y[1].n - x[1].n)
      .slice(0, 3)
      .map(([key, { d }]) => ({ key, head: d.familyName, full: `${d.givenName} ${d.familyName}`, code: d.code || String(d.familyName).slice(0, 3).toUpperCase() }));
    // Each weekend: the drivers' race finishes and the team's points (race and sprint).
    const weekends = races
      .map(e => {
        const race = (e.sessions || []).find(x => x.abbr === 'Race' && x.status.state === 'post');
        if (!race) return null;
        const sprint = (e.sessions || []).find(x => x.abbr === 'SR' && x.status.state === 'post');
        const fin = drivers.map(d => race.field.findIndex(f => f.id === d.id) + 1);
        const pts = race.field.reduce((n, f, i) => n + (ids.has(f.id) ? RACE_PTS[i] || 0 : 0), 0) + (sprint?.field || []).reduce((n, f, i) => n + (ids.has(f.id) ? SPRINT_PTS[i] || 0 : 0), 0);
        return { e, start: race.start, fin, pts };
      })
      .filter(Boolean)
      .sort((x, y) => y.start.localeCompare(x.start));
    const all = weekends.flatMap(w => w.fin.filter(p => p > 0));
    const wins = weekends.filter(w => w.fin.includes(1)).length;
    const podiums = all.filter(p => p <= 3).length;
    // Both cars on the podium: said beside the drivers (車手 · 雙登台 5 次).
    const doubles = weekends.filter(w => w.fin.length === 2 && w.fin.every(p => p > 0 && p <= 3)).length;
    const next = races.find(e => e.status.state !== 'post' && (e.sessions || []).some(x => x.status.state !== 'post'));
    const pts = me.stats?.PTS ?? '';
    // Followed by the kit's name (ESPN's constructor ids aren't kept anywhere else).
    const side = { id: `f1team:${c.name}`, name: c.name, en: c.name, f1team: true };
    const followBtn = followButton(() => ctx.isFollowed(league, side.id), () => ctx.toggleFollow(league, side));
    put(
      content,
      el('div', { class: `team-head player-hero wide-sub${cardColor(c.color) ? ' tinted' : ''}`, style: cardColor(c.color) ? `--hero:${cardColor(c.color)}` : null }, [
        constructorBadge(c.name, 'xl'),
        el('div', { class: 'team-head-text' }, [
          el('h3', { text: en ? c.name : c.zh }),
          !en && c.zh !== c.name ? el('small', { class: 'muted', text: c.name }) : null,
          el('p', { class: 'muted team-place', text: [at >= 0 ? W(`車隊積分榜第\u00a0${at + 1}`, `P${at + 1} in the constructors'`) : '', pts !== '' ? W(`${pts}\u00a0分`, `${pts}\u00a0pts`) : ''].filter(Boolean).join(' · ') })
        ]),
        followBtn
      ]),
      el('div', { class: 'team-tiles' }, [
        tile(W('排名', 'Place'), at >= 0 ? `P${at + 1}` : '–'),
        tile(W('積分', 'Points'), String(pts || '–')),
        tile(W('分站冠軍', 'Wins'), String(wins)),
        tile(W('頒獎台', 'Podiums'), String(podiums))
      ]),
      drivers.length
        ? card(
            W('車手', 'Drivers'),
            el(
              'div',
              { class: 'team-drivers' },
              drivers.map(d =>
                el('button', { class: 'team-driver', type: 'button', onclick: () => ctx.openPlayer(league, d.id, d) }, [
                  personPic(d, league, 'lg round'),
                  el('strong', { text: en ? d.en || d.name : f1Driver(d.en || d.name).zh }),
                  el('small', { class: 'muted num', text: `P${d.pos} · ${d.stats?.PTS ?? 0} ${W('分', 'pts')}` }),
                ])
              )
            ),
            { sub: doubles ? W(`雙登台 ${doubles} 次`, `${doubles} double podium${doubles > 1 ? 's' : ''}`) : '' }
          )
        : null,
      og.gp ? card(W('正賽', 'Grand Prix'), f1Tiles(og.gp, en)) : null,
      og.sprint ? card(W('衝刺賽', 'Sprint'), f1Tiles(og.sprint, en)) : null,
      next ? el('h3', { class: 'section-h', text: W('下一站', 'Next') }) : null,
      next ? el('div', { class: 'q-card list' }, splitWeekend(next, Date.now(), L()).filter(x => x.status.state !== 'post').map(x => eventRow(x, { league: false }))) : null,
      jw.length && cars.length ? f1Weekends(jw, en, cars) : null,
      og.career ? card(W('車隊歷史', 'Highlights'), f1Tiles(og.career, en)) : null,
      og.profile ? card(W('車隊資料', 'Team profile'), el('ul', { class: 'info-list' }, og.profile.map(([k, v]) => el('li', {}, [el('span', { class: 'info-k', text: f1Label(k, en) }), el('span', { class: 'info-v' }, [k === 'Base' && !en ? zhLater(v) : v])])))) : null,
      // (Jolpica's results not in: ESPN's race finishes, drawn the same way.)
      !jw.length && weekends.length
        ? f1Weekends(
            weekends.map((w, i) => ({ e: w.e, round: w.e.round || weekends.length - i, points: w.pts, rows: drivers.map((d, k) => ({ driverId: d.id, result: w.fin[k] > 0 ? { position: String(w.fin[k]), positionText: String(w.fin[k]) } : null })) })),
            en,
            drivers.map(d => { const full = d.en || d.name; const last = f1Driver(full).surname || full.split(' ').at(-1); return { key: d.id, head: last, full, code: last.slice(0, 3).toUpperCase() }; })
          )
        : null
    );
  } catch {
    put(content, empty(T('failed')));
  }
}


// ---- Standings tables -----------------------------------------------------------------------

// mark: team ids to highlight (a match's two sides); followed teams always are.
// The race above a table (title.mjs standingsRace), a line each, like a
// sports app's "what's still to play for": the title (won; close: what the
// leader still needs; early: the soonest it can be), the next places still
// open (F1's runner-up, or once the title's gone), and what ESPN's zones
// (Champions League, relegation…) have settled. Settled places get a lock.
const GLYPH = {
  trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5.5a2.5 2.5 0 0 0 2.6 3.6M16 6h2.5a2.5 2.5 0 0 1-2.6 3.6M12 13v4M8.5 20h7"/>',
  clock: '<circle cx="12" cy="12" r="8"/><path d="M12 8v4l2.5 2"/>',
  medal: '<circle cx="12" cy="14.5" r="4.5"/><path d="M8.5 3.5 12 10l3.5-6.5"/>',
  lock: '<rect x="6.5" y="11" width="11" height="8.5" rx="2"/><path d="M9 11V8.5a3 3 0 0 1 6 0V11"/>'
};
const glyph = (k, cls = '') => el('span', { class: `race-g ${cls}`.trim(), html: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${GLYPH[k]}</svg>` });
// ESPN's zone notes in Chinese, each its own name (every note the leagues
// use, checked 2026-10: two zones never read the same in a legend).
const ZONE_ZH = [
  [/qualif\w* for (the )?(qfs?|quarter-?finals?)/i, '晉級八強'],
  [/qualif\w* for (the )?round of 16/i, '晉級16強'],
  [/knockout phase play-?offs?.*\bunseeded/i, '淘汰附加賽（非種子）'],
  [/knockout phase play-?offs?.*\bseeded/i, '淘汰附加賽（種子）'],
  [/knockout phase play-?offs?/i, '淘汰附加賽'],
  [/wild ?card/i, '季後賽外卡'],
  [/play-?offs?.*round one|round one/i, '季後賽首輪'],
  [/relegation or play-?offs?/i, '降級或附加賽'],
  [/champions league qualif/i, '歐冠資格賽'],
  [/europa league qualif/i, '歐霸資格賽'],
  [/conference league qualif/i, '歐協聯資格賽'],
  [/champions league/i, '歐冠'],
  [/europa league/i, '歐霸'],
  [/conference league/i, '歐協聯'],
  [/relegation play/i, '降級附加賽'],
  [/relegat/i, '降級'],
  [/promotion play/i, '升級附加賽'],
  [/promotion/i, '升級'],
  [/eliminated/i, '淘汰'],
  [/play-?offs?/i, '季後賽'],
  [/play-?in/i, '附加賽']
];
// And in English, as short (ESPN's "Qualifies for MLS Cup Playoffs - Wild Card Matches" is a wild card).
const ZONE_EN = { 晉級八強: 'quarter-finals', 晉級16強: 'last 16', '淘汰附加賽（非種子）': 'play-offs (unseeded)', '淘汰附加賽（種子）': 'play-offs (seeded)', 淘汰附加賽: 'play-offs', 季後賽外卡: 'wild card', 季後賽首輪: 'playoffs', 降級或附加賽: 'relegation or play-off', 歐冠資格賽: 'UCL qualifying', 歐霸資格賽: 'UEL qualifying', 歐協聯資格賽: 'UECL qualifying', 歐冠: 'Champions League', 歐霸: 'Europa League', 歐協聯: 'Conference League', 降級附加賽: 'relegation play-off', 降級: 'relegation', 升級附加賽: 'promotion play-off', 升級: 'promotion', 淘汰: 'elimination', 季後賽: 'playoffs', 附加賽: 'play-in' };
export const zoneName = n => {
  const zh = ZONE_ZH.find(([re]) => re.test(n))?.[1];
  return L() === 'en' ? ZONE_EN[zh] || n : zh || n;
};
// A list of games to come, a line where it crosses into the league's next
// season (Jay 2026-11-01: 11/8 straight into 2/20 read as one season):
// "2027 賽季", and in a league with playoffs, that they come first.
function withSeasonBreak(games, league, row) {
  const W = (zh, eng) => (L() === 'en' ? eng : zh);
  const cut = seasonBreak(games, league);
  const rows = games.map(row);
  if (!cut || cut.at <= 0) return rows;
  const post = FORMATS[league] && !LEAGUES[league]?.cup;
  const sep = el('div', { class: 'season-break', role: 'separator' }, [
    el('b', { text: W(`${cut.name} 賽季`, `${cut.name} season`) }),
    post ? el('small', { text: W('季後賽後開打', 'after the playoffs') }) : null
  ]);
  rows.splice(cut.at, 0, sep);
  return rows;
}
// The day a side plays its n-th game from now, from its own schedule (Jay,
// 2026-10-28: "第 44 場" says nothing in the NBA; the Premier League's
// 第 12 輪 does, a league without rounds has its calendar). null till it's in.
// (Its opponent too: a game against the rival is a win for one, never both.)
const clinchGames = new Map();
// Every block waiting on a side's schedule is told when it's in (Jay
// 2026-11-01: a table drawn again while the first read was out kept "下一場後
// 需領先 4 分", only the first block was ever told; the head-to-head with Miami
// never said). A read that fails is tried again on the next draw, not kept
// as "none" for the session.
const clinchWaits = new Map();
// (A read that failed or found no such game: the card says it without the
// day, never held waiting again while it's tried once more.)
const clinchNone = new Set();
// Is a card's day still on its way (the first read out, none failed yet)?
// Its line is then drawn waiting, never "第 8 場" switched to "1/28" (Jay
// 2026-11-04: the clinch card's words jumped from one to the other).
const clinchPending = (league, id, n) => {
  const key = `${league}:${id}:${n}`;
  return clinchWaits.has(key) && !clinchGames.has(key) && !clinchNone.has(key);
};
function clinchGame(league, id, n, redo) {
  const key = `${league}:${id}:${n}`;
  const had = clinchGames.get(key);
  // (Once that game's begun, read again: after it, the next one is another.)
  const stale = had && Date.parse(had.start) <= Date.now();
  if (had && !stale) return had;
  const waits = clinchWaits.get(key);
  if (waits) {
    waits.push(redo);
    return had || null;
  }
  clinchWaits.set(key, [redo]);
  // (A league read from its own site: months ahead, the leader's n-th game can be two months out.)
  gamesOf(league, id, 4).then(
    games => {
      const all = clinchWaits.get(key) || [];
      clinchWaits.delete(key);
      const e = nthGameAhead(games, league, n);
      if (!e?.start || Number.isNaN(Date.parse(e.start))) return void none(all);
      const moved = e.id !== had?.id;
      clinchGames.set(key, e);
      clinchNone.delete(key);
      if (moved) for (const f of all) f();
    },
    () => none(clinchWaits.get(key) || [])
  );
  // (Every card held waiting told: it's drawn without the day.)
  function none(all) {
    const told = clinchNone.has(key);
    clinchWaits.delete(key);
    clinchGames.delete(key);
    clinchNone.add(key);
    if (!told) for (const f of all) f();
  }
  return had || null;
}
// `asIs`: a race on now, the table as it stands (a title won is "would be": not till the flag).
function raceBlock(race, g, league, many, asIs = false) {
  if (!race) return null;
  const W = (zh, eng) => (L() === 'en' ? eng : zh);
  const sport = LEAGUES[league]?.sport;
  const nm = r => r.short || r.name;
  // A driver by family name on a card's second line (one row at 375 px), a team as it is.
  const last = r => (r?.athlete ? String(nm(r)).split(' ').at(-1) : nm(r));
  // A space between Chinese and a Latin name or a number (Russell 沒贏, 前 8 名), none twice.
  const spaced = x => (L() === 'en' ? x : x.replace(/([\u3400-\u9fff])([A-Za-z0-9])/g, '$1 $2').replace(/([A-Za-z0-9.])([\u3400-\u9fff])/g, '$1 $2'));
  // A side playing now (its game isn't in the table till it's over: liveTable).
  const onNow = id => (ctx.recentOf?.(league) || []).some(e => e.status?.state === 'in' && (e.home?.id === id || e.away?.id === id));
  // (`sub` said several ways, fullest first: the first that fits one line.)
  // (`main` too: several ways, fullest first, e.g. the leader's full name then the family name.)
  const line = (icon, main, sub = '', cls = '') => {
    const ways = [].concat(sub).filter(Boolean);
    const mains = [].concat(main).filter(Boolean);
    return el('div', { class: `race-line ${cls}`.trim() }, [glyph(icon), el('span', { class: 'race-t' }, [mains.length > 1 ? fitChoice(el('span', { class: 'race-main' }), mains.map(html => ({ html }))) : el('span', { html: mains[0] || '' }), ways.length > 1 ? fitChoice(el('small'), ways) : ways.length ? el('small', { text: ways[0] }) : null])]);
  };
  // (Its words go in as HTML for the <b>: every name and word from a feed escaped, never read as markup, an & kept.)
  const b = x => `<b>${esc(x)}</b>`;
  // Football, settled by the next game: as results, never points (Jay
  // 2026-10-30): "新英格蘭革命下一場贏邁阿密國際即可" when the two meet (a win
  // is 3 for one and none for the other), else each side's own next game
  // ("納什維爾下一場贏，或邁阿密國際下一場沒贏"). One rival to name (any other
  // stopped by the same results); the opponent from the holder's schedule
  // (said once it's in).
  const resultLine = t => {
    if (sport !== 'soccer' || t.soonest !== 1 || !t.margins?.length) return [];
    const game = clinchGame(league, t.leader.id, 1, () => redo());
    if (!game) return [];
    const vs = game.home?.id === t.leader.id ? game.away?.id : game.away?.id === t.leader.id ? game.home?.id : null;
    const needs = nextNeeds(t.margins, vs);
    if (needs?.length !== 1) return [];
    const [{ row, need }] = needs;
    // A side playing now: its next game is this one (這場).
    const nx = r => (onNow(r.id) ? W('這場', ' this game') : W('下一場', ' next'));
    const [me, R] = [nx(t.leader), nm(row)];
    const they = nx(row);
    const say = L => ({
      beat: W(`${L}${me}贏${R}`, `${L} beat ${R}${me}`),
      unbeaten: W(`${L}${me}對${R}不敗`, `${L} avoid defeat to ${R}${me}`),
      winOrTheyDont: W(`${L}${me}贏，或${R}${they}沒贏`, `${L} win${me}, or ${R} don't win`),
      unbeatenOrTheyDont: W(`${L}${me}不敗，或${R}${they}沒贏`, `${L} avoid defeat${me}, or ${R} don't win`),
      noWorse: W(`${L}${me}戰果不比${R}差`, `${L} do no worse than ${R}${me}`),
      better: W(`${L}${me}戰果比${R}好`, `${L} do better than ${R}${me}`),
      winTheyDont: W(`${L}${me}贏且${R}${they}沒贏`, `${L} win${me} and ${R} don't`),
      winTheyLose: W(`${L}${me}贏且${R}${they}輸`, `${L} win${me} and ${R} lose`)
    })[need].trim();
    return [say(nm(t.leader)) + W('即可', ''), say(nm(t.leader)), say(last(t.leader)), say('')].map(x => spaced(x[0].toUpperCase() + x.slice(1)));
  };
  // What the soonest clinch takes, as one number (the owner, 2026-10-16:
  // the lead it takes then, over everyone: 領先 102 分，美國站後領先達
  // 126 分即封王; a sum against the runner-up was wrong, a third can catch up).
  const leadLine = t => {
    const span = sport === 'racing' ? (t.at || (t.soonest === 1 ? W('下一站', 'the next race') : W(`${t.soonest} 站`, `${t.soonest} races`))) : t.soonest === 1 ? (perRound ? W('這一輪', 'this round') : W('下一場', 'the next game')) : W(`${t.soonest} ${perRound ? '輪' : '場'}`, `${t.soonest} ${perRound ? 'rounds' : 'games'}`);
    const now = t.gap > 0 ? W(`領先 ${t.gap} 分`, `${t.gap} pts ahead`) : W(`與第${'二三四五六七八九十'[t.place || 0] || ` ${(t.place || 0) + 2} `}名同分`, 'level on points');
    // (Short, on one line: the title above says what for; a lead is over everyone.
    // Shorter where a long race's name runs past a phone's line at 320: 拉斯維加斯站.)
    return [W(`${now}，${span}後需領先 ${t.leadAt} 分`, `${now}; needs ${t.leadAt} after ${span}`), W(`${span}後需領先 ${t.leadAt} 分`, `Needs ${t.leadAt} after ${span}`), W(`需領先 ${t.leadAt} 分`, `Needs a ${t.leadAt}-pt lead`)];
  };
  // F1's next weekend as results (title.mjs weekend): "Antonelli 前 8 名完賽，
  // 或 Russell 沒贏即可"; a place on a race-only weekend, else points.
  const weekendLine = t => {
    const x = t.weekend;
    if (!x || (!x.mine && !x.theirs)) return [];
    if (x.mine?.pts === 0) return [W('無論結果', 'whatever happens')];
    // (The holder's part with its name, and without: the line above names it.)
    const mineOf = me => x.mine && (x.mine.place === 1 ? W(`${me}贏下這站`, `${me} win${me ? '' : ' it'}`.trim()) : x.mine.place ? W(`${me}前${x.mine.place}名`, `${me} top ${x.mine.place}`.trim()) : W(`${me}拿到${x.mine.pts}分`, `${me} score ${x.mine.pts}`.trim()));
    const stop = r => (r.place === 1 ? W('沒贏', " doesn't win") : r.place ? W(`沒進前${r.place}`, ` misses the top ${r.place}`) : W(`拿不到${r.pts}分`, ` scores under ${r.pts}`));
    // (Two rivals held to the same: "Russell、Hamilton 都沒贏".)
    const same = x.theirs && x.theirs.every(r => stop(r) === stop(x.theirs[0]));
    const theirs = x.theirs && (same && x.theirs.length > 1 ? W(`${x.theirs.map(r => last(r.row)).join('、')}都${stop(x.theirs[0])}`, `${x.theirs.map(r => last(r.row)).join(' and ')} both${stop(x.theirs[0]).replace("doesn't", "don't").replace('misses', 'miss').replace('scores', 'score')}`) : x.theirs.map(r => `${last(r.row)}${stop(r)}`).join(W('且', ' and ')));
    const both = me => [mineOf(me), theirs].filter(Boolean).join(W('，或', ', or '));
    const ways = [both(last(t.leader)) + W('即可', ''), both(last(t.leader)), both('')];
    // Narrowest: the holder's part alone ("墨西哥站前 8 名即可": enough by itself).
    if (x.mine) ways.push(W(`${spanWord(t)}${mineOf('')}即可`, `${spanWord(t)}: ${mineOf('')}`));
    return ways.map(spaced);
  };
  const lines = [];
  const t = race.title;
  // A cup's league phase has no champion: its first place is said as that.
  // A table under its own heading (a group, a half, the league phase) is
  // said plainly: 第一 (the heading says of what), the line kept to one row.
  const phase = Boolean(LEAGUES[league]?.cup) && !many;
  many = many || phase;
  // A division's first is its title (MLB's 美聯東區: 拿下分區冠軍).
  const top = many ? (g?.parent ? W('分區冠軍', 'the division') : W('第一', 'first place')) : '';
  const unit = race.unit === 'pts' ? W(' 分', ' pts') : W(' 場', '');
  // Football's rounds as the league counts them: a matchweek league's and a
  // cup's league phase are each side's games (第 N 輪, 第 N 比賽日); MLS's
  // matchdays are its calendar's (a side sits some out): said in games.
  const perRound = sport === 'soccer' && (roundKind(league) === 'matchweek' || Boolean(LEAGUES[league]?.cup));
  const roundAt = (n, bold = x => x) => (L() === 'en' ? `${roundLabel(league, n, n, 'en').replace(/\d+/, bold)}` : roundLabel(league, n).replace(/\d+/, bold));
  const leftWord = n => (sport === 'racing' ? W(`還剩 ${n} 站`, `${n} to go`) : perRound ? W(`還剩 ${n} ${roundKind(league) === 'matchday' ? '個比賽日' : '輪'}`, `${n} ${roundKind(league) === 'matchday' ? 'matchday' : 'matchweek'}${n === 1 ? '' : 's'} to go`) : W(`還剩 ${n} 場`, `${n} game${n === 1 ? '' : 's'} to go`));
  // The soonest as the leader's game day (4/2), once its schedule's in, in a league counted in rounds
  // too (Jay 12-13: 第 17 輪 alone couldn't be found on a team's games; 12-14: the day alone, short).
  let redo = () => {};
  const dayOf = t => {
    if (sport === 'racing' || !(t.soonest > 0) || !t.leader?.id) return '';
    const e = clinchGame(league, t.leader.id, t.soonest, () => redo());
    if (!e) return '';
    const d = new Date(Date.parse(e.start));
    return L() === 'en' ? d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : `${d.getMonth() + 1}/${d.getDate()}`;
  };
  const when = t => (t.soonest == null ? '' : sport === 'racing' ? (t.at ? W(`最快${t.at}`, `${t.at} at the earliest`) : W(`最快再 ${t.soonest} 站`, `${t.soonest} race weekends from now at the earliest`)) : soonestWord({ day: dayOf(t), round: perRound ? roundAt(t.round) : '', game: t.round, en: L() === 'en' }));
  // The span to the soonest: 墨西哥站, 接下來 2 站, 這一輪, 下一場.
  const spanWord = t => (sport === 'racing' ? (t.soonest === 1 ? t.at || W('下一站', 'the next race') : W(`接下來 ${t.soonest} 站`, `the next ${t.soonest} races`)) : t.soonest === 1 ? (perRound ? W('這一輪', 'this round') : W('下一場', 'the next game')) : W(`接下來 ${t.soonest} ${perRound ? '輪' : '場'}`, `the next ${t.soonest} ${perRound ? 'rounds' : 'games'}`));
  // What it takes by then against each rival who could still stop it
  // (title.mjs margins): "墨西哥站比 Russell 多拿 7 分即可", "接下來 2 站不被
  // Russell 多拿 30 分即可"; two rivals at most, else the lead it takes.
  const marginLine = t => {
    const ms = t.margins;
    if (!ms?.length || ms.length > 2) return [];
    const part = ({ row, d }) => (d > 0 ? W(`比${last(row)}多拿${d}分`, `outscore ${last(row)} by ${d}`) : d === 0 ? W(`得分不少於${last(row)}`, `match ${last(row)}`) : W(`不被${last(row)}多拿${1 - d}分`, `not be outscored by ${last(row)} by ${1 - d}`));
    return [spaced(W(`${spanWord(t)}${ms.map(part).join('、')}即可`, `${spanWord(t)}: ${ms.map(part).join(', ')}`)), spaced(W(`${spanWord(t)}${ms.map(part).join('、')}`, `${spanWord(t)}: ${ms.map(part).join(', ')}`))];
  };
  // A place's race (the title's; F1's runner-up's once it's won): its clock
  // line by the soonest it can be settled, what it takes under it.
  const chaseLine = (t, k = 0) => {
    const name = k ? W(`第 ${k + 1} 名`, `P${k + 1}`) : many ? top : W('冠軍', 'The title');
    if (t.soonest != null && t.soonest <= 5) {
      // Wins: baseball's magic number (the leader's wins and the rivals' losses together).
      // Points: a title closes from both sides (the leader scoring, the rival
      // not), so say when at the soonest, and what it takes by then.
      if (race.unit === 'wins') return line('clock', W(`${b(nm(t.leader))} ${k ? `第 ${k + 1} 名` : many ? top : '封王'}魔術數字 ${b(t.magic)}`, `${b(nm(t.leader))}: ${k ? `P${k + 1} ` : ''}magic number ${b(t.magic)}`), when(t));
      const what = k ? W(`確定第 ${k + 1} 名`, `clinch P${k + 1}`) : many ? W(`確定${top}`, 'clinch 1st') : W('封王', 'clinch the title');
      const at = sport === 'racing' ? (t.at ? W(`最快在${b(t.at)}`, `at ${b(t.at)} at the earliest`) : t.soonest === 1 ? W('最快下一站就', 'at the next race at the earliest') : W(`最快再 ${b(t.soonest)} 站`, `${b(t.soonest)} race weekends from now at the earliest`)) : t.soonest === 1 && onNow(t.leader.id) ? W('最快這場', 'this game') : `${soonestWord({ day: dayOf(t), round: perRound ? roundAt(t.round, b) : '', game: t.round, en: L() === 'en', bold: b })}${dayOf(t) && L() !== 'en' ? ' ' : ''}`;
      // (English runs long: last, the place alone, "at the earliest" left to "could".)
      const near = sport === 'racing' && t.at ? `at ${b(t.at)}` : at;
      const says = (who, short) => W(`${b(who)} ${at}${what}`, `${b(who)} could ${what} ${short ? near : at}`);
      // (Chinese short of room: without the spaces, 最快11/2確定第2名, then made smaller: one row.)
      const tight = x => (L() === 'en' ? x : x.replace(/ (?=[\d<])|(?<=[\d>]) /g, '').replace(/(?<=最快) |(?<=第) | (?=名)/g, ''));
      return line('clock', [...new Set([says(nm(t.leader)), says(last(t.leader)), says(last(t.leader), true), ...(L() === 'en' ? [] : [tight(says(last(t.leader)))])])], [...resultLine(t), ...weekendLine(t), ...(sport === 'soccer' ? [] : marginLine(t)), ...leadLine(t)]);
    }
    if (t.soonest == null) return null;
    const next = g.rows[k + 1];
    // (The lead as the title's own sums have it: a table's points column isn't named alike in every league, and the line went blank.)
    const gap = next ? (race.unit === 'wins' ? Number(next.stats.GB) - (k ? Number(t.leader.stats.GB) || 0 : 0) : t.gap) : 0;
    // (The game is the season's, 82 a side in the NBA; the leader's record under it says how far off: 活塞 5 勝 1 敗.)
    // (Early on several share first: 與 76 人 等 3 隊 同勝.)
    const level = race.unit === 'wins' ? g.rows.slice(k + 1).filter(r => r.stats.W === t.leader.stats.W && r.stats.L === t.leader.stats.L).length : 1;
    const rec = race.unit === 'wins' ? W(` ${t.leader.stats.W} 勝 ${t.leader.stats.L} 敗，`, ` ${t.leader.stats.W}–${t.leader.stats.L},`) : '';
    // (A phone 320 wide: 才會 goes, then the spaces; the round's day stays.)
    const settles = W(`${name}${esc(when(t))}${dayOf(t) ? ' ' : ''}才會確定`, `${name}: ${esc(when(t))}`);
    const ways = L() === 'en' ? [settles] : [...new Set([settles, settles.replace('才會確定', '確定'), settles.replace('才會確定', '確定').replace(/ (?=\d)|(?<=\d) /g, '')])];
    return line('clock', ways.length > 1 ? ways : settles, !next ? '' : gap > 0 ? [true, false].map(full => W(`${nm(t.leader)}${full ? rec : ''} 領先 ${gap}${unit}`.replace('， ', '，'), `${nm(t.leader)}${full ? rec : ''} lead by ${gap}`)) : [true, false].map(full => W(`${nm(t.leader)}${full ? rec : ''} 與 ${nm(next)}${level > 1 ? ` 等 ${level} 隊` : ''} 同${race.unit === 'pts' ? '分' : '勝'}`.replace('， ', '，'), `${nm(t.leader)}${full ? rec : ''} level with ${nm(next)}${level > 1 ? ` +${level - 1}` : ''}`)));
  };
  // A line said again once its day is in (the schedule comes after the table).
  // (A line whose day or next game is still being read is drawn in its shape, waiting: kit waiting.)
  const pendingOf = t => Boolean(t?.leader?.id && t.soonest > 0 && clinchPending(league, t.leader.id, t.soonest));
  const drawn = (t, k) => {
    const l = chaseLine(t, k);
    return l && pendingOf(t) ? kitUI.waiting(l, { keep: '.race-g' }) : l;
  };
  const chase = (t, k = 0) => {
    let shown = drawn(t, k);
    let tries = 0;
    redo = () => {
      const fresh = drawn(t, k);
      if (!fresh || !shown) return;
      if (!shown.isConnected) return tries++ < 20 && setTimeout(redo, 250);
      shown.replaceWith(fresh);
      shown = fresh;
    };
    return shown;
  };
  if (t.done) {
    const early = t.left > 0;
    lines.push(asIs ? line('trophy', W(`照目前名次 ${b(nm(t.leader))} 封王`, `${b(nm(t.leader))} would clinch the title`), W('衝線後確定', 'once the flag falls'), 'won') : line('trophy', many ? W(`${b(nm(t.leader))} 拿下${top}`, `${b(nm(t.leader))} have clinched ${top}`) : W(`${b(nm(t.leader))} ${early ? '提前封王' : '奪冠'}`, `${b(nm(t.leader))} ${early ? 'have clinched the title' : 'are champions'}`), early ? leftWord(t.left) : '', 'won'));
    // Then the next place still open (第 2 名, then 第 3 名… as each is settled).
    const second = t.second && chase(t.second, t.second.place);
    if (second) lines.push(second);
  } else {
    const l = chase(t);
    if (l) lines.push(l);
  }
  // The next places still open: F1's always (a championship's 2nd and 3rd
  // matter), a league's once its title is settled.
  // The close fights still on (F1's, once the champion's decided).
  const team = !g.rows.some(r => r.athlete);
  for (const p of race.places) {
    const names = p.rows.slice(0, 3).map(nm).join(W('、', ', ')) + (p.rows.length > 3 ? W(` 等 ${p.rows.length} ${team ? '隊' : '位'}`, ` +${p.rows.length - 3}`) : '');
    const span = p.to > p.pos ? `${p.pos}–${p.to}` : `${p.pos}`;
    const fight = line('medal', W(`${b(`第 ${span} 名之爭`)} ${esc(names)}`, `${b(`Fight for P${span}`)} ${esc(names)}`), p.spread > 0 ? W(`前後相差 ${p.spread}${unit}`, `${p.spread}${unit} apart`) : W('同分', 'level on points'));
    fight.classList.add('fight');
    lines.push(fight);
  }
  // What the zones have settled.
  for (const z of race.zones) {
    if (!z.sure.length || z.sure.length === g.rows.length) continue;
    const who = z.sure.map(id => g.rows.find(r => r.id === id)).filter(Boolean);
    const names = who.slice(0, 4).map(nm).join(W('、', ', ')) + (who.length > 4 ? W(` 等 ${who.length} 隊`, ` +${who.length - 4}`) : '');
    const zn = zoneName(z.note);
    const row = line('lock', z.bottom ? W(`${b(`確定${zn}`)} ${esc(names)}`, `${b(`Confirmed: ${zn}`)} ${esc(names)}`) : W(`${b(`確定${zn}`)} ${esc(names)}`, `${b(`Sure of ${zn}`)} ${esc(names)}`));
    if (z.color) row.style.setProperty('--zone', z.color);
    row.classList.add('zone');
    lines.push(row);
  }
  // The zones' fights in the run-in: the way into anything (the last good
  // zone's edge) and out of the bottom first, then any other edge whose
  // sides are others. One row each: how many and how close; their names under it.
  const good = race.zones.filter(z => !z.bottom && !/relegat|eliminat/i.test(z.note));
  const order = z => (z.bottom ? 0 : z === good.at(-1) ? 0 : 1);
  const shown = new Set();
  for (const z of race.zones.filter(x => x.fight).sort((a, b) => order(a) - order(b) || a.fight.spread - b.fight.spread)) {
    if (z.fight.rows.some(r => shown.has(r.id))) continue;
    z.fight.rows.forEach(r => shown.add(r.id));
    // (The name without its bracket, 淘汰附加賽 not 淘汰附加賽（非種子）: one line.)
    const zn = zoneName(z.note).replace(/（.*）|\s*\(.*\)/, '');
    const n = z.fight.rows.length;
    const head = z.bottom ? W(`避開${zn}`, `Avoiding ${zn}`) : W(`${zn}之爭`, `${zn[0].toUpperCase()}${zn.slice(1)} race`);
    const how = W(` ${n} 隊・${z.fight.spread > 0 ? `相差 ${z.fight.spread} 分` : '同分'}`, ` · ${n} teams, ${z.fight.spread > 0 ? `${z.fight.spread} pts apart` : 'level'}`);
    // (Short of room: 外卡之爭 for 季後賽外卡之爭, the count alone.)
    const short = z.bottom ? head : W(`${zn.replace(/^季後賽/, '')}之爭`, head);
    const row = line('medal', [...new Set([`${b(head)}${esc(how)}`, `${b(short)}${esc(how)}`, `${b(short)}${esc(W(` ${n} 隊`, ` · ${n} teams`))}`])], '');
    // (Four names at most, the rest counted, on one line: fewer named where
    // four don't fit, "另 2 隊" never split off onto a line of its own, Jay
    // 2026-10-30; the head says how many.)
    const names = z.fight.rows.map(nm);
    const ways = [4, 3, 2, 1].filter(k => k <= names.length).map(k => {
      const shownNames = names.length > k && k === 4 ? names.slice(0, 3) : names.slice(0, k);
      const more = names.length - shownNames.length;
      return shownNames.join(W('、', ', ')) + (more ? W(`，另 ${more} 隊`, ` +${more}`) : '');
    });
    const small = row.querySelector('.race-t small') || row.querySelector('.race-t').appendChild(el('small'));
    small.replaceWith(fitChoice(el('small'), [...new Set(ways)]));
    if (z.color) row.style.setProperty('--zone', z.color);
    row.classList.add('zone', 'fight');
    lines.push(row);
  }
  // Two lines at most: the race still open first (the title's, or the next
  // place's once it's won), then a fight (F1's constructors', a zone's), then
  // a conference's or group's first already won (its row has the lock), then
  // what's been locked in.
  // (Jay 2026-10-30: the East said "Nashville have clinched first" and 2nd's
  // race, the West 1st's race and the wild cards: each the open race and its
  // fight now.) A league's own champion stays first: the season's news.
  const rank = l => (l.classList.contains('fight') ? 1 : many && l.classList.contains('won') ? 2 : l.classList.contains('zone') ? 3 : 0);
  const kept = lines.map((l, k) => [l, k]).sort((x, y) => rank(x[0]) - rank(y[0]) || x[1] - y[1]).slice(0, 2).map(([l]) => l);
  return kept.length ? el('div', { class: 'title-race' }, kept) : null;
}
// `open: false`: rows that open nothing (a club's own league, not one of ours).
// (`cols`: a table's own columns, the NBA Cup's groups' 勝 敗 得失分.)
// (`liveNote: false`: the tables' one note said over them all, not over each: the NBA Cup's eight;
// `legend: false` its key said once too; `quiet`: a side playing now its score small and plain, no red
// pill (Jay 2026-11-14, the cup card "too messy"); `scoreOf(row)`: false for a row whose score not to show.)
export const liveTableNote = (race = '') => el('p', { class: 'live-table-note' }, [el('i', { class: 'live-dot', 'aria-hidden': 'true' }), document.createTextNode(race ? (L() === 'en' ? `Live: the ${race === 'SR' ? 'sprint' : 'race'}'s points as the cars run` : `即時排名：${race === 'SR' ? '衝刺賽' : '正賽'}依目前名次計分`) : L() === 'en' ? 'Live: games on count as they stand' : '即時排名：進行中的比賽依目前比分計算')]);
// (`liveFirst`: a competition of many groups, the Nations League's or the NBA Cup's: the
// groups with a game on go first, a game page's own group above them; Jay 2026-11-14 "move live one up".)
export const liveGroupsFirst = (league, groups) => groups.length > 2 && Boolean(LEAGUES[league]?.cup);
export function standingsTables(groups, league, { mark = [], top = 0, compact = false, races = [], many = false, open = true, cols: own = null, liveNote = true, legend = true, quiet = false, scoreOf = null, liveFirst = liveGroupsFirst(league, groups) } = {}) {
  const sport = LEAGUES[league]?.sport;
  const want = own || STANDING_COLUMNS[sport] || ['W', 'L'];
  const small = own || COMPACT_COLUMNS[sport] || want;
  // Short headers in the reader's language.
  const colName = colLabel;
  const ids = mark.map(String);
  const lead = g => (ids.length && ids.every(id => g.rows.some(r => r.id === id)) ? 0 : g.rows.some(r => r.live) ? 1 : 2);
  const shown = liveFirst ? groups.map((g, i) => [g, i]).sort((a, b) => lead(a[0]) - lead(b[0]) || a[1] - b[1]).map(([g]) => g) : groups;
  return el(
    'div',
    { class: `stack tables${groups.length > 1 && many ? ' many q-sheet-pair' : ''}` },
    shown.map(g => {
      const cols = want.filter(c => g.rows.some(r => r.stats[c] != null && r.stats[c] !== ''));
      const rows = top ? g.rows.filter((r, i) => i < top || ctx.isFollowed(league, r.id)) : g.rows;
      // Columns beyond the essentials go on narrow screens (and in compact tables).
      // (場 the first to go on the narrowest screens where 落後 is there too: every side's mostly the same, and 落後 was cut at 320.)
      const cls = c => `num${!small.includes(c) ? ' extra' : ''}${c === 'GAP' || c === 'GB' ? ' gap' : ''}${c === 'GP' && cols.includes('GAP') ? ' gp' : ''}`;
      const race = races[groups.indexOf(g)];
      // A lock on a settled place (not when the whole table is: the season's over).
      // (A table whose rows know their own fate, the NBA Cup's groups: sure of the quarterfinals locked, out of them grey.)
      const fated = g.rows.some(r => r.fate != null);
      const W = (zh, eng) => (L() === 'en' ? eng : zh);
      const settled = fated ? Object.assign(new Set(g.rows.filter(r => r.fate === 'lead' || r.fate === 'in').map(r => r.id)), { why: W('已晉級八強', 'Through to the quarterfinals') }) : new Set(race && race.rows.some(x => !x.settled) ? race.rows.filter(x => x.settled).map(x => x.id) : []);
      const out = fated ? Object.assign(new Set(g.rows.filter(r => r.fate === 'out').map(r => r.id)), { why: W('已遭淘汰', 'out') }) : outOfIt(g, race, league);
      // Games on now counted as they stand (tableNow's live): said so over the table, each such row its score and its move.
      const onNow = g.rows.filter(r => r.live).length / 2;
      return el('div', { class: 'q-card pad fx-card' }, [
        g.name ? el('p', { class: 'mini-h', text: g.name }) : null,
        onNow && liveNote ? liveTableNote(g.rows.find(r => r.live?.race)?.live.race) : null,
        raceBlock(race, g, league, many),
        el('div', { class: 'table-wrap' }, [
          el('table', { class: `data standings${compact ? ' compact' : ''}` }, [
            el('thead', {}, [el('tr', {}, [el('th', { class: 'left rank-cell', text: '#' }), el('th', { class: 'left name-cell' }), ...cols.map(c => el('th', { class: cls(c), text: colName(c) }))])]),
            el(
              'tbody',
              {},
              rows.map(r => {
                const i = g.rows.indexOf(r);
                const name = [el('span', { class: 'nm-full' }, [playerName(r.full || r.name, 'full', r.name)]), el('span', { class: 'nm-short', text: r.short || r.name })];
                const rowCls = [ctx.isFollowed(league, r.id) ? 'mine' : mark.includes(r.id) ? 'marked' : '', out.has(r.id) && !settled.has(r.id) ? 'out' : '', r.live ? 'live' : ''].filter(Boolean).join(' ');
                // A side playing now: its score as it stands beside its name; up or down from the table at kick-off by its place.
                // (A race on: a driver's place now, a team's points from it; Jay 12-06.)
                const raceNow = r.live?.race ? (r.live.pos != null ? (r.live.pos ? `P${r.live.pos}` : L() === 'en' ? 'Out' : '退賽') : `+${r.live.add}`) : '';
                const now = r.live && (!scoreOf || scoreOf(r)) ? el('small', { class: `num live-score${quiet || (r.live.race && !r.live.add) ? ' quiet' : ''} ${r.live.race ? (r.live.add ? 'ahead' : 'level') : r.live.for > r.live.against ? 'ahead' : r.live.for < r.live.against ? 'behind' : 'level'}`, text: raceNow || `${r.live.for}-${r.live.against}` }) : null;
                const move = r.moved ? el('small', { class: `moved ${r.moved > 0 ? 'up' : 'down'}`, 'aria-label': String(r.moved), text: r.moved > 0 ? '▲' : '▼' }) : null;
                return el('tr', { class: rowCls }, [
                  el('td', { class: 'left num rank-cell', style: r.color ? `box-shadow: inset 3px 0 0 ${r.color}` : null }, [String(i + 1), move, settled.has(r.id) && !r.live ? glyph('lock', 'rank-lock') : null]),
                  el('th', { class: 'left name-cell' }, [
                    el(open ? 'button' : 'span', open ? { class: 'link team-link', type: 'button', onclick: () => (r.athlete ? r.id && ctx.openPlayer(league, r.id, r) : league === 'f1' ? openConstructor(r) : r.id && openTeam(league, r.id, r)) } : { class: 'team-link' }, [r.athlete ? personPic(r, league, 'xs round') : league === 'f1' ? constructorBadge(r.en || r.name, 'xs') : logo(r.logo, r.name, 'xs'), el('span', { class: 'nm' }, name), now])
                  ]),
                  ...cols.map(c => el('td', { class: cls(c), text: (c === 'GB' ? gbShown(r.stats[c]) : r.stats[c]) ?? '' }))
                ]);
              })
            )
          ])
        ]),
        // (No 同分 line under a table: the order is the league's tiebreaks, never said; Jay 2026-11-06: it made the cards uneven.)
        legend ? zoneLegend(g.rows, out, settled) : null
      ]);
    })
  );
}
// The sides greyed out in a table: those with no chance left at all. A
// league with playoffs (MLB, the NBA, MLS) keeps them greyed once its
// season's over: everyone who missed the playoffs, everyone in (wild cards
// too) not, their results the playoffs tab's. MLB's and the NBA's by ESPN's
// own mark (e: eliminated, its math with the divisions in); a points
// table's by every point a side can still win (a tie counted as a chance)
// against the lowest good zone (Europe, playoffs, promotion: MLS's 9th, the
// wild card) and the relegation line, and once over, by its zones; a
// championship's (F1's) against the title, then its places.
export function outOfIt(g, race, league) {
  const W = (zh, eng) => (L() === 'en' ? eng : zh);
  // (Each set says why, for the key under the table: Jay 2026-11-01 asked what the grey meant.)
  const why = (set, zh, eng) => Object.assign(set, { why: set.size ? W(zh, eng) : '' });
  const rows = g?.rows || [];
  const sport = LEAGUES[league]?.sport;
  const total = SEASON_GAMES[league];
  const played = r => (sport === 'soccer' ? Number(r.stats.GP) : Number(r.stats.W) + Number(r.stats.L) + (Number(r.stats.T) || 0));
  const over = race ? race.rows.every(x => x.settled) && race.title.done : total ? rows.every(r => played(r) >= total) : false;
  // ESPN's e: out of the playoffs, during the season and after it.
  if (rows.some(r => r.clincher)) return why(new Set(rows.filter(r => r.clincher === 'e').map(r => r.id)), '已無緣季後賽', 'Out of the playoffs');
  // A division's or a league's seeds (MLB's): its bars are the playoff seeds, out only by ESPN's e.
  if (g.parent || g.picture) return new Set();
  const zones = rows.some(r => r.note && !/relegat|eliminat/i.test(r.note));
  const ended = over || (total && rows.every(r => played(r) >= total));
  // A playoff league's season over: the sides outside its playoff zones.
  if (ended && zones && FORMATS[league] && !LEAGUES[league]?.cup) return why(new Set(rows.filter(r => !r.note || /relegat|eliminat/i.test(r.note)).map(r => r.id)), '未進季後賽', 'Missed the playoffs');
  if (!race || ended) return new Set();
  // A championship (F1's): those who can't win it; once it's won, each
  // one whose place is settled (the race moves down the places still open).
  if (sport === 'racing') {
    if (!race.title.done) return why(new Set(race.rows.filter(x => x.best > 1).map(x => x.id)), '已無緣冠軍', "Can't win the title");
    return why(new Set(race.rows.filter((x, i) => i > 0 && x.settled).map(x => x.id)), '名次已確定', 'Place settled');
  }
  if (!zones) return new Set();
  // Nothing left to play for (Jay, 2026-10-26): no good zone in reach, and
  // not still in or out of the bottom one (a relegation fight keeps its colour).
  const reach = goodZoneReach(rows);
  const bottom = rows.findIndex(r => r.note && /relegat|eliminat/i.test(r.note)) + 1;
  const gone = race.rows.filter(x => x.best > reach && !(bottom && x.best < bottom && x.worst >= bottom));
  // (MLS: 9th's wild card the lowest good zone, so 已無緣季後賽外卡; one sure of the drop too, nothing left to play for.)
  const zone = zoneName(rows[reach - 1]?.note || '').replace(/^(季後賽).+$/, '$1').replace(/^(playoffs?)\b.+$/i, '$1');
  const down = bottom && gone.some(x => x.best >= bottom);
  return why(new Set(gone.map(x => x.id)), down || !zone ? '已無可爭' : `已無緣${zone}`, down || !zone ? 'Nothing left to play for' : `Can't reach ${zone}`);
}
// The lowest place a table's good zones reach (its last row with a zone
// that isn't relegation or elimination), 1 when it has none.
export function goodZoneReach(rows) {
  let reach = 1;
  rows.forEach((r, i) => {
    if (r.note && !/relegat|eliminat/i.test(r.note)) reach = i + 1;
  });
  return reach;
}
// What a table's coloured bars mean (晉級八強, 降級附加賽…), each once, in
// the order they come down the table.
// Then the faded rows and the lock, when the table has them (Jay 2026-11-01:
// "what even is the grey out rule"): 出局 drawn faded, 🔒 已確定.
export function zoneLegend(rows, out = null, settled = null) {
  const W = (zh, eng) => (L() === 'en' ? eng : zh);
  const seen = new Map();
  for (const r of rows) if (r.note && r.color && !seen.has(r.note)) seen.set(r.note, r.color);
  // Two rows, each whole (Jay 2026-11-01: "wrap and too many text", then
  // "wtf is 出局, it's text floating there alone"): the bars on the first
  // (季後賽 ▍首輪 ▍外卡: their shared word once), then what grey and the
  // lock mean in words (灰色：已無緣季後賽　🔒 名次已確定).
  const names = [...seen.keys()].map(n => zoneName(n).replace(/^[a-z]/, c => c.toUpperCase()));
  const lead = L() === 'en' || names.length < 2 ? '' : names.every(n => n.startsWith('季後賽') && n.length > 3) ? '季後賽' : '';
  const bars = [...seen].map(([, color], i) => el('span', { class: 'zone-key' }, [el('i', { style: `background:${color}`, 'aria-hidden': 'true' }), document.createTextNode(lead ? names[i].slice(lead.length) : names[i])]));
  const marks = [];
  if (out?.size && out.why) marks.push(el('span', { class: 'zone-key out-key' }, [el('b', { text: W('灰色', 'Grey') }), document.createTextNode(W(`：${out.why}`, `: ${out.why.replace(/^[A-Z]/, c => c.toLowerCase())}`))]));
  if (settled?.size) marks.push(el('span', { class: 'zone-key' }, [glyph('lock', 'rank-lock'), document.createTextNode(settled.why || W('名次已確定', 'Place settled'))]));
  const rowsOut = [bars.length ? el('div', { class: 'zone-row' }, [lead ? el('span', { class: 'zone-lead', text: lead }) : null, ...bars].filter(Boolean)) : null, marks.length ? el('div', { class: 'zone-row' }, marks) : null].filter(Boolean);
  return rowsOut.length ? el('div', { class: 'zone-legend' }, rowsOut) : null;
}

// ---- A playoff series or a knockout tie: every game of it ---------------------------------

// The tie (bracket.mjs): its two sides with the wins (or aggregate), who
// went through or what's next, then each game, G1 first, each opening its match.
// A match's stage and series ("國聯分區系列賽 G4 · 道奇 系列賽 3-1 獲勝"): a
// playoff series or a two-legged tie opens the whole of it, as 季後賽 does.
const warm = new Map();
function warmSeries(e) {
  const key = `${e.league}:${e.id}`;
  const had = warm.get(key);
  if (had && had.at > Date.now() - 60_000) return had;
  const got = { at: Date.now(), p: ctx.seriesOf(e).catch(() => null) };
  warm.set(key, got);
  return got;
}
function stageLine(e) {
  const parts = [stageTag(e, L()) ? el('span', { class: 'stage-tag', text: stageTag(e, L()) }) : null, seriesText(e) ? el('small', { text: seriesText(e) }) : null, weekOf(e) ? el('small', { text: roundLabel(e.league, weekOf(e), weekOf(e), L()) }) : null];
  if (!e.round || !(e.series || e.round.leg) || !ctx.seriesOf) return el('div', { class: 'mh-stage' }, parts);
  // The › at the end of the last words, never alone on a line of its own.
  const shown = parts.filter(Boolean);
  const chev = el('span', { class: 'mh-chev', 'aria-hidden': 'true', text: '\u00a0›' });
  if (shown.at(-1)?.tagName === 'SMALL') shown.at(-1).append(chev);
  else shown.push(chev);
  const btn = el('button', { class: 'mh-stage link', type: 'button', 'aria-label': L() === 'en' ? 'See the whole series' : '看整個系列賽' }, shown);
  // Read while the page is looked at, so the tap opens it at once (it had
  // waited on the bracket's first read: seconds). A redraw keeps the read.
  const ready = warmSeries(e);
  btn.addEventListener('click', async () => {
    btn.disabled = true;
    const got = await (ready.at > Date.now() - 60_000 ? ready.p : warmSeries(e).p);
    btn.disabled = false;
    if (got) openTie(got.tie, e.league, got.title);
    // Not in the bracket read (a season long gone): just the line, no more.
    else (chev.remove(), btn.replaceWith(el('div', { class: 'mh-stage' }, parts)));
  });
  return btn;
}

export function openTie(t, league, roundTitle = '') {
  const en = L() === 'en';
  const s = sheet(leagueName(league, L()), { league });
  const won = t.winner && t.sides.find(x => String(x.id) === t.winner);
  const sideRow = x => {
    const id = String(x.id);
    return el('div', { class: `tie-side${t.winner ? (t.winner === id ? ' win' : ' out') : ''}` }, [teamTap(x, league, 'tie-who', [sideLogo(x, league, 'sm'), el('strong', { class: 'tie-name', text: x.short || x.name })]), el('strong', { class: 'num tie-score', text: t.score?.[id] ?? '' })]);
  };
  const said = won ? (en ? `${won.short || won.name} through` : `${won.short || won.name} 晉級`) : t.live ? (en ? 'On now' : '進行中') : t.kind === 'agg' ? (en ? 'Aggregate' : '總比分') : t.kind === 'series' ? (en ? 'Series' : '系列賽') : '';
  // A series' games past the wins it needs, not yet played: 如需要 (MLS's game 3 of three); once
  // it's won, never listed (Jay 2026-11-10: a best of three lists its games, not only the first).
  const need = t.bestOf ? Math.ceil(t.bestOf / 2) : 0;
  const games = t.winner && need ? t.games.filter(g => g.status?.state !== 'pre') : t.games;
  // (Not once it's sure to be played: 1-1 before a game 3, as a row's tag drops its （如需）.)
  const played = Object.values(t.score || {}).reduce((n, w) => n + (Number(w) || 0), 0);
  const lead = Math.max(0, ...Object.values(t.score || {}).map(Number));
  const ifNeeded = (g, i) => need && !t.winner && i >= need && g.status?.state === 'pre' && !(lead + (i - played) < need);
  const label = (g, i) => [t.kind === 'series' ? (en ? `Game ${i + 1}` : `第 ${i + 1} 戰`) : t.kind === 'agg' ? (en ? `Leg ${i + 1}` : `第 ${i + 1} 回合`) : '', g.daySpan || dayLabel(localDate(Date.parse(g.start))), ifNeeded(g, i) ? (en ? 'if necessary' : '如需') : ''].filter(Boolean).join(' · ');
  // A place still being played for (a tie waiting on a side): both who could take it, 奧蘭多 / 辛辛那提 勝者.
  const waitRow = opts =>
    el('div', { class: 'tie-side maybe' }, [
      el('span', { class: 'tie-who' }, [
        ...(opts || []).flatMap((x, j) => [j ? el('span', { class: 'muted', text: '/' }) : null, sideLogo(x, league, 'sm'), el('strong', { class: 'tie-name', text: x.short || x.name })]).filter(Boolean),
        el('span', { class: 'muted', text: opts?.length ? (en ? 'winner' : '勝者') : en ? 'TBD' : '待定' })
      ])
    ]);
  s.body.append(
    el('div', { class: 'tie-head' }, [roundTitle ? el('p', { class: 'mini-h', text: roundTitle }) : null, ...t.sides.map((x, i) => (x ? sideRow(x) : waitRow(t.options?.[i]))), said ? el('small', { class: `muted tie-said${t.live ? ' live' : ''}`, text: said }) : null]),
    el(
      'div',
      { class: 'q-card list tie-games' },
      games.length ? games.map((g, i) => el('div', { class: 'tie-game' }, [label(g, i) ? el('small', { class: 'tie-gn', text: label(g, i) }) : null, eventRow(g, { league: false })])) : [el('p', { class: 'muted pad', text: en ? 'Schedule to come' : '賽程待公布' })]
    )
  );
}
