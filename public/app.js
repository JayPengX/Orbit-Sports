// Orbit Sports (was Orbit Sports): an Orbit app, one of the everyday
// tools, signed in with the Orbit Pass. Every supported sport's scores, schedules, match details (box
// scores, plays, line-ups, win probability), standings, teams and players,
// and a day planned around what the person follows, for the leagues on
// ELTA.tv and Apple TV in Taiwan, with a tap to watch them there. The data is
// ESPN's (CPBL's own site for its games), read through the
// Orbit data proxy (lib/espn.mjs).
//
// What the person follows lives on the pass (this app's payload): leagues in
// their order of priority, teams and F1's drivers and teams. Nothing of it goes to the other
// apps; their activity doesn't steer the picks here either.
import { onScreen, screenFit, orbitSession, tabBar, topActions, installGate, watchUpdates, recordAffinity, affinityPatch, settingPatch, setting, watchFit, notify, cachedPayload, cachedWallet, readJson, writeJson, restorePlace, schedulePush, translate, proxyJson, packJson, dev, everyDev, keepOffline, onlineOnly, netState } from '#kit/orbit.mjs';
import { stripDays, chosenOf, sportBack, sportDay, tvDayHas } from './lib/strip.mjs';
import { fold } from './lib/text.mjs';
import { boundsOf, unionBounds, within, clampDay, playsWithin } from './lib/bounds.mjs';
import * as kitUI from '#kit/ui.mjs';
// (A namespace: a phone on an older kit has no finalWords, its notice then the old words.)
import * as kitEspn from '#kit/sports-espn.mjs';
import { transition, pickFinals, gameHash, readGameHash, quieted, noticeAt, oneStart } from './lib/notice.mjs';
import { gameKey, matchOnly, endedFollows, theirNext } from './lib/follows.mjs';
import { team as readTeam, winNow, leagueFutures, STANDINGS, freshGame, sessionStatus, settleSeries, notNeeded, noteSeriesGames, fixTime, fixTimes, summary, finalBox, sessionName, weekOf, flexDays, nflWeekOf, localSide, fallbackLogo, scoreboard, standings, savedStandings, gamesOf, seasonCalendar, seasonInfo, monthsBetween, yyyymmdd, settleField, seasonEvents, splitWeekend, feedStatus, dueToStart, usDayOf, onAir, asiaEvents, cpblPack, cpblSeeds, outcome, sideScore, sidesFor, athlete, athleteOverview, driverSeason, playerHome, clubHome, europeanClubs, clubOfPlayer, roundLabel, leagueLeaders, cupBadges, leagueTeamStats, finalPlayed, SESSION_NAMES } from './lib/espn.mjs';
import { hasLeaders } from './lib/leaders.mjs';
import { statName, injuryZh } from './lib/statnames.mjs';
import { eltaChannel, hasAudio, channelRank } from './lib/broadcast.mjs';
import { findLeagues, parseSearch, placeTeams, placePlayers } from './lib/search.mjs';
import { setWatchPack, prefetchHighlights, watchMonthWanted, watchMonthPath, loadWatchMonth } from './lib/highlights.mjs';
import { LEAGUES, SPORTS, leagueName, leaguesOf, hasStandings, byStakes, byStakesMine, bySeason, seasonState, seasonWithin, railOrder, offSeason } from './lib/leagues.mjs';
import { familyOfSport } from '#kit/catalog.mjs';
import { detectLocale, makeT } from './lib/i18n.mjs';
import { eventKeys, teamKey, leagueKey } from './lib/foryou.mjs';
import { standingsRace, SEASON_GAMES, COUNTS } from './lib/title.mjs';
import { FUTURES, RELEGATED } from './lib/futures.mjs';
import { homeGames } from './lib/home-shown.mjs';
import { headline, headlineWords, HEADLINE_LEAGUES } from './lib/headline.mjs';
import { join as recordJoin, same as recordSame, written as recordWritten, without as recordWithout, idsOf as recordIds, chosenOf as recordChosen, tvOf as recordTv } from './lib/pickrecord.mjs';
import { dayPlan, worth, tableIndex, SHORTEST, scoreMatch, bigGame, tableStarted, watchedLeagues, leagueChoices, HABIT, liveOrder } from './lib/picks.mjs';
import { liveTiming, settleScoring, askFinishes, weekendCircuit, racesToRun, tableBehind } from './lib/f1.mjs';
import { tpblBracket, playoffModel, openRound, FORMATS, seedPicture, PICTURE_COLOR, unlGroupColumn, optionsFor, oddsGame, tieOdds } from './lib/playoffs.mjs';
import { undecided, withBye } from './lib/bracket.mjs';
import { nbaCupRound, nbaCupGroups, isGroupPlay, cupQuarters, cupGroupColumn, cupNote, cupLetters, cupOrder } from './lib/nbacup.mjs';
import { stageOf, shortGroup } from './lib/stage.mjs';
import { nearestDay, dayReads, dayUnknown, tableSays } from './lib/days.mjs';
import { retrier } from './lib/retry.mjs';
import { SERVICE_HOME } from './lib/broadcast.mjs';
import { GUIDE_LEAGUES, hamiShows, gameShows } from './lib/tv-guide.mjs';
import { namedGames, DEFAULT_SERVICES, SERVICES, servicesOf, servicePref, onTvChange, tvOf, knownEvents, eltaSchedule, audioPref, onTv, tvReady, tvUntil, tvKnown, tvUnread, channelsOf, nbaAfterList, replayHint, eltaTime } from './lib/tv.mjs';
import { serviceIcon, shortLeague, cols, tabBoard, balanced, ctx, sidesOf, el, morph, shownStart, timeText, bestOf, put, spinner, skeleton, empty, $, localDate, today, addDays, clock, dayLabel, whenOf, eventRow, sheet, section, moreButton, goBar, moreToggle, logo, leagueMark, segmented, sideLogo, fillF1Brief, f1Live, watchLink, withWatch, scoreText, statusText, breakTick, raceFlag, audioName, guessTag, personPic, refreshBadges } from './ui.js';
import { gameRecap } from './recap.js';
import { f1Driver, f1Constructor, teamLogo } from '#kit/logos.mjs';
import { teamsByZh } from '#kit/names.mjs';
import { icon, pageHead, heroGame, scoreCard, sportRow, leagueTile } from './cards.js';
// Orbit's own look (Jay 2026-11-03, RULEBOOK §3; styles.css): the lead game's clubs on their own colours, 我的球隊.
import * as look from './look.js';
import { heroColor } from './lib/wpline.mjs';
import { testDay, dayTested } from './testing.mjs';

// Shared-Data's pack of recent games (set as the app starts, below), and the
// background look-ups of what it hasn't got, after it's in.
let watchPack = null;
const prefetchVideos = events => void (watchPack || Promise.resolve()).then(() => prefetchHighlights(events, proxyJson));

// ---- What's on: leagues with games from two weeks back to two months on ---------------
//
// A league out of season (or a tournament not being played, the Nations
// League between editions) is hidden, and a sport with none left with it. Checked
// once and kept on the device for 12 hours.
const ACTIVE_KEY = 'fx.active.v2';
let activeSet = (() => {
  try {
    const x = JSON.parse(localStorage.getItem(ACTIVE_KEY) || 'null');
    return x && Date.now() - x.at < 12 * 3_600_000 && Array.isArray(x.keys) ? new Set(x.keys) : null;
  } catch {
    return null;
  }
})();
const isActive = k => !activeSet || activeSet.has(k);
const isActiveSport = sp => shownLeaguesOf(sp).length > 0;
const shownLeaguesOf = sport => leaguesOf(sport).filter(isActive);
const shownSports = () => Object.keys(SPORTS).filter(sp => shownLeaguesOf(sp).length);
// Every sport to pick, one out of season too, last (Jay 12-14: in December a new phone's
// 選擇你的運動 had no 棒球, MLB's and CPBL's off-season; "you can't ignore any sport"):
// first run's list and 設定's 加入聯賽. Its leagues the same, those on now first.
const pickableSports = () => Object.keys(SPORTS).filter(sp => leaguesOf(sp).length).sort((a, b) => Number(!isActiveSport(a)) - Number(!isActiveSport(b)));
const pickableLeagues = sp => [...leaguesOf(sp)].sort((a, b) => Number(!isActive(a)) - Number(!isActive(b)));
const restWord = () => L({ zh: '休賽中', en: 'Off season' });
async function leagueHasGames(k, from, to) {
  const l = LEAGUES[k];
  // Shared-Data's game days first (sports/<league>/days.json, a few hundred
  // bytes, the same read 首頁 and 賽事 make): ESPN's pages only for a league
  // without them. (Each league's scoreboard and a cup's four month pages
  // were read for this: 280 KB of a first open on a phone's link, the UEFA
  // cups' months in with the first screen's reads, 2026-11-05.)
  if (l.espn) {
    const days = await packJson(`sports/${k}/days.json`, { ttl: 12 * 3_600_000 }).then(d => d?.days, () => null);
    const known = playsWithin(days, localDate(from), localDate(to));
    if (known != null) return known;
  }
  const near = list => list.some(e => {
    const t = Date.parse(e.start);
    return t >= from && t <= to;
  });
  if (l.espn && l.kind === 'match') {
    const cal = await seasonCalendar(k).catch(() => null);
    const us = d => Date.parse(`${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6, 8)}T12:00:00Z`);
    if (cal?.days) return cal.days.some(d => us(d) >= from && us(d) <= to);
    return near(await scoreboard(k, monthsBetween(from, to)));
  }
  return near(await seasonEvents(k));
}
async function checkActive() {
  if (activeSet) return;
  const now = Date.now();
  const from = now - 14 * 86_400_000;
  const to = now + 60 * 86_400_000;
  const keys = Object.keys(LEAGUES);
  // A league that couldn't be read is shown (never hidden for a failed read),
  // and only a check with every league read is kept on the device.
  let unread = 0;
  const on = await Promise.all(keys.map(k => leagueHasGames(k, from, to).catch(() => (unread++, true))));
  activeSet = new Set(keys.filter((k, i) => on[i]));
  try {
    if (!unread) localStorage.setItem(ACTIVE_KEY, JSON.stringify({ at: now, keys: [...activeSet] }));
  } catch {}
  if (state.tab === 'matches') renderScores();
  if (state.tab === 'home') renderHome();
}

const locale = detectLocale();
const t = makeT(locale);
const L = obj => (locale === 'en' ? obj.en : obj.zh);
document.documentElement.lang = locale === 'zh' ? 'zh-Hant' : 'en';
const TABS = ['home', 'matches', 'live', 'following'];

const state = {
  tab: 'home',
  prefs: { services: servicesOf(), leagues: [], follows: [], games: [], audio: 'en', fill: false, quiet: null, loud: false },
  prefsLoaded: false,
  wallet: null,
  // The days read so far: date -> { events, at, loading }.
  days: new Map(),
  live: { date: null },
  home: { date: today(), filter: 'all', shown: 20, teams: new Map(), tables: {}, sportDays: new Map(), autoDay: true, tablesPending: 0, settled: false },
  // 賽事 opens on 全部 (every league's games of a day), the leagues after it.
  scores: { sport: null, league: 'all', date: null, byDay: null, days: [], extra: 0, loading: false, mode: 'days', stage: 'all', view: 'games' },
};

const q = orbitSession('match', { lang: locale });
// The game, team and player sheets and the tables (sheets.js and what only
// it uses, 240 KB of the 560 KB of code a first opening waited for on a slow
// link, 11-18): read when first wanted, and once 首頁 is up (boot), so a
// first opening asks for its games without waiting for them. `S`: the module
// once it's in; 賽事 and 追蹤 wait for it before drawing (renderScores,
// renderFollowing), a tap that opens a sheet for its read.
let S = null;
let sheetsRead = null;
const sheets = () => (sheetsRead ||= import('./sheets.js').then(m => (S = m), error => ((sheetsRead = null), Promise.reject(error))));
const lazily = name => (...args) => sheets().then(m => m[name](...args), () => {});
const [openMatch, openFieldEvent, openTie, openTeam, openPlayer, openConstructor] = ['openMatch', 'openFieldEvent', 'openTie', 'openTeam', 'openPlayer', 'openConstructor'].map(lazily);
// (`bounds`: a league's kept days, sports/bounds.json: what a sheet can open.)
Object.assign(ctx, { t, locale, state, q, bounds: k => leagueBounds(k), openEvent, openTeam, openPlayer, openLeague, isFollowed, toggleFollow, track, isFollowedEvent, isFollowedGame, toggleFollowGame, weekendCard });

// ---- What the person follows (on the pass) ---------------------------------------------

// `leagues`: the person's leagues, in their order (the first counts most).
// `payload`: the saved string, null when the pass read says nothing is saved
// (a newcomer), undefined when nothing was read (offline, the Worker down, a
// sign-in handed over): then what's on screen stays and prefsLoaded doesn't
// turn on, so nobody is welcomed as new because a read failed.
// A copy is kept on the device too (with its time), and the pass's
// follows:match has the leagues: when the pass's own copy comes back with
// none, or older than the device's (a save that never reached it), the
// device's (else follows:match's leagues) stands and is saved again. Someone
// who has picked their sports isn't welcomed as new because a save was lost.
const LOCAL_PREFS = 'fx.prefs';
// (Its account's only: another pass signed in here starts from its own.)
const localPrefs = () => {
  try {
    const kept = JSON.parse(localStorage.getItem(LOCAL_PREFS) || 'null');
    return kept && q.pass && kept.a === q.pass ? JSON.parse(kept.p) : null;
  } catch {
    return null;
  }
};
// (Without the picks: they're kept on their own, fx.pickdays.)
const keepLocalPrefs = payload => {
  try {
    if (!q.pass) return;
    const { picks, ...rest } = JSON.parse(payload);
    localStorage.setItem(LOCAL_PREFS, JSON.stringify({ a: q.pass, p: JSON.stringify(rest) }));
  } catch {}
};
// `save`: a copy here newer than `payload` sent up (only against the Pass's
// own reply: against the device's cached copy of it, a follow made since on
// another device was written over a moment after it showed).
function applyPrefs(payload, { save = true } = {}) {
  if (payload === undefined) return;
  let p = null;
  try {
    p = payload ? JSON.parse(payload) : null;
  } catch {
    return;
  }
  // The Pass's record of each day's 推薦 laid in (whichever follows stand); this phone's days it lacks sent up.
  if (pickRecord.merge(p?.picks)) picksMoved();
  const local = localPrefs();
  const passed = setting(state.wallet, 'follows:match', null)?.leagues?.filter(k => LEAGUES[k]) || [];
  let restored = false;
  if (local?.leagues?.some(k => LEAGUES[k]) && (!p || (local.t || 0) > (p.t || 0))) {
    p = local;
    restored = true;
  } else if (!p?.leagues?.some(k => LEAGUES[k]) && passed.length) {
    p = { ...(p || {}), leagues: passed };
    restored = true;
  } else if (payload) keepLocalPrefs(payload);
  if (p) state.prefs = { services: servicesOf(p.services), leagues: (p.leagues || []).filter(k => LEAGUES[k]), follows: p.follows || [], games: p.games || [], audio: p.audio === 'zh' ? 'zh' : 'en', fill: p.fill === true, quiet: quietOf(p.quiet), loud: p.loud === true };
  // Only the leagues Orbit Sports has; an NBA team with NBA.com's logo, as everywhere.
  state.prefs.games = keptGames(state.prefs.games);
  state.prefs.follows = state.prefs.follows.filter(f => LEAGUES[f.league]).map(f => (f.league === 'nba' && !f.athlete ? { ...f, logo: teamLogo('nba', f.name) } : f));
  state.prefsLoaded = true;
  // (One followed before clubs were moved home, 11-26: moved now; its competition left followed, the person's own.)
  if (typeof rehome === 'function') for (const f of state.prefs.follows) rehome(f).catch(() => {});
  // Leagues in: not a newcomer, whatever was shown before they came.
  if (state.prefs.leagues.length) state.home.picking = false;
  if (restored && save) savePrefs();
}
// The follows from the pass when they couldn't be read at the start: the
// start's reply when it has them, else a read of its own. Changes made in
// the meantime are laid over what the pass has (not written over it).
let prefsReading = null;
function readPrefs(first) {
  if (state.prefsLoaded) return Promise.resolve();
  if (typeof first?.payload === 'string') return Promise.resolve(gotPrefs(first.payload));
  if (!first?.offline && !q.pass) return Promise.resolve();
  return (prefsReading ||= q
    .read({ data: true })
    .then(r => gotPrefs(typeof r?.payload === 'string' ? r.payload : undefined))
    .catch(() => {})
    .finally(() => (prefsReading = null)));
}
function gotPrefs(payload) {
  if (state.prefsLoaded) return;
  const local = state.prefs;
  applyPrefs(payload);
  if (!state.prefsLoaded) return;
  if (prefsEdited) {
    const p = state.prefs;
    const key = f => `${f.league}:${f.id}`;
    p.leagues = [...new Set([...p.leagues, ...local.leagues])];
    p.follows = [...p.follows, ...local.follows.filter(f => !p.follows.some(g => key(g) === key(f)))];
    p.games = keptGames([...p.games, ...local.games.filter(g => !p.games.some(h => key(h) === key(g)))]);
    if (servicesEdited) p.services = local.services;
    prefsEdited = false;
    savePrefs();
  }
  state.home.picking = false;
  if (!booted) return;
  state.days.clear();
  showTab(state.tab);
}
let booted = false;
let passStarting = false;
let servicesEdited = false;
let prefsEdited = false;
// The sports of the person's leagues, in the leagues' order.
const followedSports = () => [...new Set(state.prefs.leagues.map(k => LEAGUES[k].sport))];
let saveTimer = 0;
function savePrefs() {
  // Not read yet: kept here, and laid over the pass's copy once it's read.
  if (!state.prefsLoaded) {
    prefsEdited = true;
    readPrefs({ offline: true });
    return;
  }
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    // (What's here when it's written, not when it was asked: the Pass's copy
    // taken in between is never written over with the one before it.)
    const { leagues, follows, games, audio, fill, quiet, loud } = state.prefs;
    const payload = JSON.stringify({ v: 4, services: state.prefs.services, leagues, follows, games: keptGames(games), audio, ...(fill ? { fill: true } : {}), ...(quiet ? { quiet } : {}), ...(loud ? { loud: true } : {}), picks: pickRecord.all(), t: Date.now() });
    keepLocalPrefs(payload);
    // Not saved (another app live on the pass, offline): again when this one is live.
    savePending = true;
    q.write({ payload, wallet: followsPatch() })
      .then(() => (savePending = false))
      .catch(() => {});
  }, 800);
}
let savePending = false;
// What the person follows and opens, on the pass too (`follows:match`,
// `aff:match`): apps on a phone's home screen don't share storage. Leagues in order; teams as [league, name].
const followsValue = () => ({
  leagues: state.prefs.leagues.slice(0, 30),
  teams: state.prefs.follows
    .filter(f => f.f1team !== true)
    .map(f => [f.league, f.athlete ? f.team?.name || '' : f.name])
    .filter(x => x[1])
    .slice(0, 60)
});
const followsPatch = () => ({ settings: { ...settingPatch('follows:match', followsValue()).settings, ...affinityPatch('match').settings } });
// Once a session (and whenever the follows differ from the pass's copy).
function syncFollows() {
  if (!state.prefsLoaded) return;
  const had = setting(state.wallet, 'follows:match', null);
  // (The same follows and nothing learned on this phone yet: nothing to send,
  // and an empty map never written over the one another phone synced.)
  const same = JSON.stringify(had) === JSON.stringify(followsValue());
  if (same && (sessionStorage.getItem('fx.followsSynced') || !Object.keys(affinityPatch('match').settings['aff:match'].value).length)) return;
  q.write({ wallet: followsPatch() })
    .then(() => sessionStorage.setItem('fx.followsSynced', '1'))
    .catch(() => {});
}
// A followed team's name as shown (kept in English on the pass).
// A followed player's name in English, as he's known.
const personName = f => shownName(f);
const shownName = f => (f.athlete ? f.name : f.f1team === true ? (locale === 'en' ? f.name : f1Constructor(f.name).zh || f.name) : localSide(f.league, { name: f.name }).name);
function isFollowed(league, id) {
  return state.prefs.follows.some(f => f.league === league && f.id === id);
}
// The teams whose games the person follows: the followed teams, and a
// followed player's team.
// (A followed player's club: `via` the player, so it's said why it's there: Inter Miami for Messi, 11-26.)
const followedTeams = () => state.prefs.follows.flatMap(f => (f.f1team === true ? [] : !f.athlete ? [f] : f.team ? [{ league: f.league, id: f.team.id, name: f.team.name, via: f.name }] : []));
// Single matches followed on their own (a game between two teams the person
// doesn't follow): kept as they were when followed, the live copy laid over
// them (freshGame), and let go once over (dropEnded), at most two days after the start.
const GAME_KEEP = 2 * 86_400_000;
const keptGames = list => (list || []).filter(g => g && LEAGUES[g.league] && g.id && Date.parse(g.start) > Date.now() - GAME_KEEP);
const slimSide = x => (x ? { id: String(x.id ?? ''), name: x.name, short: x.short, en: x.en, abbr: x.abbr, logo: x.logo, color: x.color, alt: x.alt } : x);
function isFollowedGame(e) {
  return Boolean(e) && state.prefs.games.some(g => gameKey(g) === gameKey(e));
}
function toggleFollowGame(e) {
  const p = state.prefs;
  if (isFollowedGame(e)) p.games = p.games.filter(g => gameKey(g) !== gameKey(e));
  else {
    // A race weekend: kept until two days after its last session.
    const last = e.kind === 'field' ? [...(e.sessions || [])].map(x => x.start).filter(Boolean).sort().at(-1) || e.end || e.start : e.start;
    p.games = [
      ...keptGames(p.games),
      e.kind === 'field'
        ? { league: e.league, id: e.weekend || e.id, kind: 'field', name: e.name, start: last, venue: e.venue, country: e.country, status: { state: 'pre' } }
        : { league: e.league, id: e.id, kind: e.kind, name: e.name, start: e.start, status: { state: 'pre' }, away: slimSide(e.away), home: slimSide(e.home), ...(e.other ? { other: e.other } : {}) }
    ];
    // Its sides count; its league only a little (one game followed isn't
    // the league).
    recordAffinity('match', [e.away, e.home].filter(Boolean).map(x => teamKey(e.league, x.en || x.name)), 2);
    recordAffinity('match', [`league:${leagueKey(e.league)}`], 0.5);
  }
  changed();
  // Its notices now (a race weekend's sessions read from the season first).
  if (e.kind === 'field') f1Races();
  clearTimeout(pushTimer);
  pushTimer = setTimeout(syncPush, 1500);
}
// The followed matches, each its newest copy (today's board, else the one read for 追蹤).
// What 追蹤的比賽 says it'll tell: a match's start and final; a race weekend's qualifying, sprint and race.
function gamesNote(list) {
  const races = list.some(e => e.kind === 'field');
  const matches = list.some(e => e.kind !== 'field');
  if (races && matches) return L({ zh: '比賽開始和結果都會通知你（賽車：排位、衝刺、正賽）', en: 'Told when each starts and ends (races: qualifying, sprint, race)' });
  if (races) return L({ zh: '排位賽、衝刺賽、正賽開始和結果都會通知你', en: 'Told when qualifying, the sprint and the race start, and the results' });
  return L({ zh: '開賽和終場比分都會通知你', en: 'Told when it starts and the final score' });
}
// A followed race weekend: its sessions still to come (all of them over: the race).
const followedGames = () => {
  const day = new Map(dayAll(state.days.get(today())).filter(e => e.kind === 'match').map(e => [gameKey(e), e]));
  const now = Date.now();
  return keptGames(state.prefs.games).flatMap(g => {
    if (g.kind !== 'field') return [freshGame(day.get(gameKey(g)) || gameSeen.get(gameKey(g)) || g)];
    const w = f1Races().find(x => x.league === g.league && x.id === g.id);
    if (!w) return [];
    const sessions = splitWeekend(w, now, locale).filter(x => x.sessionKey);
    // The next session and the race (one row when they're the same), not the whole weekend.
    const left = sessions.filter(x => x.status.state !== 'post');
    const race = sessions.filter(x => x.sessionKey === 'Race');
    return left.length ? [...new Set([left[0], ...race])] : race;
  });
};
// Each followed match's own day read once (its score when it's over or on).
const gameSeen = new Map();
const gameDaysRead = new Set();
function loadFollowedGames() {
  const want = new Map();
  for (const g of keptGames(state.prefs.games)) {
    if (g.kind === 'field') continue;
    if (Date.parse(g.start) > Date.now() + 3_600_000 || gameSeen.get(gameKey(g))?.status?.state === 'post') continue;
    // ESPN's day is the US one: the start's UTC date, and five hours earlier's.
    for (const h of [0, 5]) {
      const d = new Date(Date.parse(g.start) - h * 3_600_000).toISOString().slice(0, 10).replaceAll('-', '');
      want.set(`${g.league}:${d}`, [g.league, d]);
    }
  }
  const asks = [...want].filter(([k]) => !gameDaysRead.has(k));
  if (!asks.length) return;
  for (const [k] of asks) gameDaysRead.add(k);
  Promise.all(asks.map(([k, [league, d]]) => scoreboard(league, [d]).catch(() => (gameDaysRead.delete(k), []))))
    .then(lists => {
      let got = false;
      for (const e of lists.flat()) if (isFollowedGame(e)) (gameSeen.set(gameKey(e), e), (got = true));
      if (got && state.tab === 'following') renderFollowing();
    })
    .catch(() => {});
}
// A game that's on again (live, or about to be): its day read again next time.
setInterval(() => {
  for (const g of followedGames()) if (g.status.state === 'in' || (g.status.state === 'pre' && Date.parse(g.start) < Date.now())) gameDaysRead.clear();
  // (Paused, Sports taken over on another device: nothing saved from here,
  // or this copy, stamped newer, beat what was followed there.)
  if (q.active) dropEnded();
}, 60_000);
// A followed match over is let go once its final's been told (follows.mjs
// endedFollows), saved without reading the day again: its league's other
// games, read for it, stay in the day but are no one's (matchOnly).
const endSeen = new Map();
function dropEnded() {
  const p = state.prefs;
  if (!state.prefsLoaded || !p.games.length) return;
  const day = new Map(dayAll(state.days.get(today())).filter(e => e.kind === 'match').map(e => [gameKey(e), e]));
  const fresh = g => {
    if (g.kind !== 'field') return freshGame(day.get(gameKey(g)) || gameSeen.get(gameKey(g)) || g);
    // A race weekend: over with its race.
    const w = f1Races().find(x => x.league === g.league && x.id === g.id);
    return w ? splitWeekend(w, Date.now(), locale).find(x => x.sessionKey === 'Race') || null : null;
  };
  const gone = endedFollows(keptGames(p.games), { fresh, told: bannered, seen: endSeen });
  if (!gone.size) return;
  p.games = p.games.filter(g => !gone.has(gameKey(g)));
  savePrefs();
  // (The days stay as read: a superset of what's needed now, not a reason to read them again.)
  for (const slot of state.days.values()) if (slot.at) slot.leagues = leaguesKey();
  if (state.tab === 'following') renderFollowing();
  else if (state.tab === 'home') renderHome();
  clearTimeout(pushTimer);
  pushTimer = setTimeout(syncPush, 1500);
}
// Leagues followed as a league (no team or player of them followed): each
// slot's chosen game is the person's as a followed team's is (picks.mjs
// leagueChoices; Jay 2026-10-23), and a race weekend's qualifying, sprint
// and race.
const watched = () => watchedLeagues(state.prefs.leagues, state.prefs.follows);
let tvGen = 0;
const chosenMemo = { key: '', set: new Set() };
// Each slot's choice as it stood before its games began (picks.mjs leagueChoices `kept`), kept
// on the device three weeks: { 'league:id': ['league:id' chosen, ms of its start] }.
const CHOSEN_KEY = 'fx.chosen.v1';
const keptChoices = (() => {
  let map = null;
  let timer = 0;
  const load = () => {
    if (map) return map;
    const old = Date.now() - 21 * 86_400_000;
    map = new Map(Object.entries(readJson(CHOSEN_KEY, {}) || {}).filter(([, v]) => Array.isArray(v) && v[1] > old));
    return map;
  };
  const save = () => {
    clearTimeout(timer);
    timer = setTimeout(() => writeJson(CHOSEN_KEY, Object.fromEntries(map)), 500);
  };
  return {
    get: k => load().get(k)?.[0] || null,
    set: (k, chosen, at = Date.now()) => {
      const had = load().get(k);
      if (had?.[0] === chosen) return;
      map.set(k, [chosen, at]);
      save();
    }
  };
})();
// Each league's playoff map read (季後賽, a series sheet): every playoff game in it.
const brackets = new Map();
function chosenGames() {
  const w = watched();
  if (!w.length) return new Set();
  const slots = [...state.days.values()];
  const key = `${state.prefs.services.join()}|${w.join()}|${tvGen}|${tvReady()}|${slots.map(x => `${x.at}:${x.events?.length}`).join()}|${[...brackets.values()].map(b => b.at).join()}|${Object.keys(state.home.tables || {}).join()}`;
  if (chosenMemo.key === key) return chosenMemo.set;
  // The days read, and the playoff games of any map read: a series' games
  // are marked on days not visited yet (all of a playoff day's games are in it).
  const all = [...slots.flatMap(x => x.events || []), ...[...brackets.values()].flatMap(b => b.model?.rounds?.flatMap(r => r.ties.flatMap(t => t?.games || [])) || [])];
  const ctx = { leagues: state.prefs.leagues, follows: state.prefs.follows, tables: state.home.tables, featured: featuredIn(all), ...theirs(Date.now()) };
  chosenMemo.key = key;
  const byKey = new Map(all.map(e => [`${e.league}:${e.id}`, e]));
  const kept = { get: keptChoices.get, set: (k, chosen) => keptChoices.set(k, chosen, Date.parse(byKey.get(k)?.start) || Date.now()) };
  chosenMemo.set = leagueChoices(all, { watched: w, onTv, tvKnown, awake: e => !asleep(officialMs(e)), ctx, kept });
  return chosenMemo.set;
}
const isChosenGame = e => e.kind === 'match' && chosenGames().has(`${e.league}:${e.id}`);
// A hero's own mark: ★ 追蹤中 only for what the person follows (a team, a player, the game
// itself); a game chosen for them (a league they watch, on a channel they have) is 推薦 (Jay
// 12-28: 灰狼 vs 金塊 said 追蹤中 though he follows neither, only its league and 愛爾達).
const ownMark = (e, picked = false) => {
  const mine = isFollowedEvent(e, { chosen: false });
  return { mine, picked: !mine && (picked || isFollowedEvent(e)) };
};
// (`chosen` false: a followed team's, player's or match's only.)
function isFollowedEvent(e, { chosen = true } = {}) {
  if (isFollowedGame(e)) return true;
  if (e.kind === 'match') return followedTeams().some(f => f.league === e.league && (f.id === e.home?.id || f.id === e.away?.id)) || (chosen && isChosenGame(e));
  // (Not one in the small hours: a 04:00 race is among 更多賽事, as a match is.)
  if (chosen && e.sessionKey && ['Qual', 'SR', 'Race'].includes(e.sessionKey) && watched().includes(e.league) && !asleep(officialMs(e))) return true;
  // A race with a followed driver in it.
  const people = (e.sessions || []).flatMap(x => x.field || []);
  if (people.some(p => p && isFollowed(e.league, p.id))) return true;
  // An F1 race with a followed team's car in it.
  const crews = state.prefs.follows.filter(f => f.f1team === true && f.league === e.league).map(f => f.name);
  return crews.length > 0 && people.some(p => p?.name && crews.includes(f1Driver(p.name).team));
}
// A club followed under a national sides' competition: moved to its own (clubHome), the league it was
// found in left as the person had it before (never followed for it).
async function rehome(f, hadLeague = true) {
  if (f.athlete || !['nationsleague', 'worldcup', 'ucl', 'uel', 'uecl'].includes(f.league)) return;
  const home = await clubHome(f.league, f.id);
  if (home === f.league || !LEAGUES[home]) return;
  const p = state.prefs;
  const was = f.league;
  p.follows = p.follows.map(x => (x.league === was && String(x.id) === String(f.id) && !x.athlete ? { ...x, league: home } : x));
  if (!p.leagues.includes(home)) p.leagues = [...p.leagues, home];
  // (Followed only for this club, and none of the person's follows left in it: not followed.)
  if (!hadLeague && !p.follows.some(x => x.league === was)) p.leagues = p.leagues.filter(k => k !== was);
  changed();
}
function toggleFollow(league, side) {
  const p = state.prefs;
  const hadLeague = p.leagues.includes(league);
  if (isFollowed(league, side.id)) p.follows = p.follows.filter(f => !(f.league === league && f.id === side.id));
  else {
    kitUI.usageCount?.('follow', league);
    p.follows = [...p.follows, { league, id: side.id, name: side.en || side.name, logo: side.logo, ...(side.athlete ? { athlete: true } : {}), ...(side.team ? { team: side.team } : {}), ...(side.f1team === true ? { f1team: true } : {}) }];
    // Following a team follows its league too.
    if (!p.leagues.includes(league)) p.leagues = [...p.leagues, league];
    recordAffinity('match', [teamKey(league, side.en || side.name), `league:${leagueKey(league)}`], 4);
    if (!side.athlete) rehome({ league, id: side.id }, hadLeague).catch(() => {});
  }
  changed();
}
function toggleSport(sport) {
  const p = state.prefs;
  if (p.leagues.some(k => LEAGUES[k].sport === sport)) p.leagues = p.leagues.filter(k => LEAGUES[k].sport !== sport);
  else {
    // Its headline leagues (or its first) to start with.
    const tops = leaguesOf(sport).filter(k => LEAGUES[k].top);
    p.leagues = [...new Set([...p.leagues, ...(tops.length ? tops : leaguesOf(sport).slice(0, 1))])];
    recordAffinity('match', [`sport:${familyOfSport(sport)}`], 3);
  }
  changed();
}
function toggleLeague(league) {
  const p = state.prefs;
  p.leagues = p.leagues.includes(league) ? p.leagues.filter(k => k !== league) : [...p.leagues, league];
  if (p.leagues.includes(league)) recordAffinity('match', [`league:${leagueKey(league)}`], 2);
  changed();
}
// One end of the quiet hours: its hour, and the phone's own picker over it.
function quietHour(end) {
  const v = quietHours()[end];
  const hh = n => `${String(n).padStart(2, '0')}:00`;
  const label = L(end === 'from' ? { zh: '安靜時段開始', en: 'Quiet from' } : { zh: '安靜時段結束', en: 'Quiet until' });
  const pick = el('select', { 'aria-label': label, onchange: () => {
    state.prefs.quiet = quietOf({ ...quietHours(), [end]: Number(pick.value) });
    shown.textContent = hh(Number(pick.value));
    pickMemo.clear();
    chosenMemo.key = '';
    changed();
  } }, Array.from({ length: 24 }, (_, n) => el('option', { value: n, selected: n === v, text: hh(n) })));
  const shown = el('span', { text: hh(v) });
  return el('label', { class: 'quiet-hour' }, [shown, pick]);
}
function changed() {
  savePrefs();
  state.home.sportDays.clear();
  // (追蹤's hero is the next of theirs across today and tomorrow: those two stay on screen while
  // they're read again. Cleared and never read there, a team followed left its own league's next
  // game as the only one known, days off, over the one tonight: Jay 12-29.)
  const near = state.tab === 'following' ? nearDays().map(d => [d, state.days.get(d)]).filter(([, x]) => x?.at) : [];
  state.days.clear();
  for (const [d, x] of near) state.days.set(d, { ...x, loading: false, fullAt: 0, othersAt: 0, restAt: 0 });
  if (state.tab === 'home' || state.tab === 'live') loadDay(state.tab === 'live' ? today() : state.home.date);
  if (state.tab === 'following') {
    for (const d of nearDays()) loadDay(d);
    renderFollowing();
  }
}
const nearDays = () => [today(), addDays(today(), 1)];
const OPENED_KEY = 'fx.openedToday';
function firstOpenToday(e) {
  const day = new Date(Date.now() + 8 * 3_600_000).toISOString().slice(0, 10);
  const id = `${e.league}:${e.id}`;
  let had = null;
  try {
    had = JSON.parse(localStorage.getItem(OPENED_KEY) || 'null');
  } catch {}
  const ids = had?.day === day ? had.ids || [] : [];
  if (ids.includes(id)) return false;
  try {
    localStorage.setItem(OPENED_KEY, JSON.stringify({ day, ids: [...ids, id].slice(-200) }));
  } catch {}
  return true;
}
function track(keys = [], weight = 1) {
  if (keys.length) recordAffinity('match', keys, weight);
}
// The leagues the person follows, in their order.
const followedLeagues = () => [...state.prefs.leagues];

function broadcasterSection(first = false) {
  const hint = L({ zh: '推薦與轉播依所選平台顯示。單場頁面列出所有台灣平台。', en: 'Picks and TV use your selections. Game pages show all Taiwan options.' });
  const list = kitUI.list(SERVICES.map(([id, zh, en]) => {
    const row = kitUI.cell({
      icon: serviceIcon(id),
      sub: id === 'cpbltv' ? L({ zh: '全賽事包（另訂）', en: 'All-games plan sold separately' }) : '',
      title: L({ zh, en }),
      trailing: el('span', { class: 'service-check', 'aria-hidden': 'true', html: kitUI.icons.check }),
      onClick: () => {
        servicesEdited = true;
        const next = new Set(state.prefs.services);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        state.prefs.services = [...next];
        row.setAttribute('aria-pressed', String(next.has(id)));
        pickMemo.clear();
        chosenMemo.key = '';
        changed();
        syncPush();
      }
    });
    row.setAttribute('aria-pressed', String(state.prefs.services.includes(id)));
    return row;
  }));
  if (first) return el('div', { class: 'set-broadcasters' }, [el('p', { class: 'section-sub', text: hint }), list]);
  return section(L({ zh: '我的轉播平台', en: 'My broadcasters' }), list, { cls: 'set-broadcasters', sub: hint });
}

// Optional on the first visit. The same selection is editable later in Settings.
function firstBroadcasters() {
  const selected = state.prefs.services;
  const defaults = selected.length === DEFAULT_SERVICES.length && DEFAULT_SERVICES.every(id => selected.includes(id));
  const names = SERVICES.filter(([id]) => selected.includes(id)).map(([, zh, en]) => L({ zh, en }));
  const summary = defaults ? L({ zh: '推薦：愛爾達、Netflix、YouTube', en: 'Suggested: ELTA, Netflix, YouTube' })
    : names.join(L({ zh: '、', en: ', ' })) || L({ zh: '未選擇平台', en: 'None selected' });
  const row = kitUI.cell({
    title: L({ zh: '轉播平台（選填）', en: 'Broadcasters (optional)' }),
    sub: summary,
    icon: kitUI.icons.tv,
    tint: '#5856d6',
    chevron: true,
    onClick: () => {
      openServices();
    }
  });
  return el('div', { class: 'sp-broadcasters' }, [kitUI.list([row])]);
}

// 我的設定 (追蹤's 設定): everything the person picks, in one sheet: a hero
// saying what's followed; their leagues as rows in their order, put in order
// by each row's grip (the kit's reorder, Jay 2026-11-03: no more tap then
// 往後) and let go with its ✕ (復原 in the toast); the rest of the leagues by
// sport, a tap to add; the teams and players followed as rows the same way
// (a tap opens the page); the commentary they like.
function openFollowEditor(toTV = false) {
  if (!S) return void sheets().then(() => openFollowEditor(toTV), () => {});
  const s = sheet(L({ zh: '我的設定', en: 'My settings' }));
  // A one-tap let-go, with 復原 (kit toast) putting it back where it was.
  const letGo = (name, undo) => kitUI.toast(L({ zh: `已取消追蹤${name}`, en: `Unfollowed ${name}` }), { action: { label: L({ zh: '復原', en: 'Undo' }), onTap: () => (undo(), changed(), paint()) } });
  const remove = (label, onTap) => el('button', { class: 'set-x', type: 'button', 'aria-label': label, html: kitUI.icons.x, onclick: onTap });
  const ordered = (rows, onKeys) => {
    const box = el('div', { class: 'q-list set-order' }, rows);
    kitUI.reorder(box, { onChange: keys => (onKeys(keys), changed(), paint()) });
    return box;
  };
  const paint = () => {
    const p = state.prefs;
    const n = p.leagues.length;
    const tile = k => {
      const box = leagueTile(k, () => {});
      box.classList.add('set-league');
      box.prepend(el('span', { class: 'set-badge add', 'aria-hidden': 'true', text: '+' }));
      box.setAttribute('aria-label', L({ zh: `加入${leagueName(k, locale)}`, en: `Add ${leagueName(k, locale)}` }));
      box.onclick = () => (toggleLeague(k), paint());
      return box;
    };
    const leagueRow = k => {
      const name = leagueName(k, locale);
      return el('div', { class: 'q-cell set-row', 'data-q-key': k }, [
        leagueMark(k, 'big'),
        el('span', { class: 'q-cell-text' }, [el('span', { text: name })]),
        remove(L({ zh: `取消追蹤${name}`, en: `Unfollow ${name}` }), () => {
          const at = state.prefs.leagues.indexOf(k);
          toggleLeague(k);
          paint();
          letGo(name, () => !state.prefs.leagues.includes(k) && state.prefs.leagues.splice(at, 0, k));
        }),
        kitUI.grip(L({ zh: `拖曳排序：${name}`, en: `Reorder ${name}` }))
      ]);
    };
    const toAdd = pickableSports()
      .map(sp => [sp, pickableLeagues(sp).filter(k => !p.leagues.includes(k))])
      .filter(([, ks]) => ks.length);
    const openOne = f => (f.athlete ? openPlayer(f.league, f.id, f) : f.f1team === true ? openConstructor({ id: '', name: f.name, en: f.name }) : openTeam(f.league, f.id, f));
    const followKey = f => `${f.league}:${f.id}`;
    const followRow = f => {
      const name = shownName(f);
      return el('div', { class: 'q-cell set-row', 'data-q-key': followKey(f) }, [
        el('button', { class: 'q-row-open', type: 'button', onclick: () => openOne(f) }, [
          el('span', { class: 'suggest-tile' }, [f.athlete ? personPic(f, f.league, 'sm round') : f.f1team === true ? S.constructorBadge(f.name, 'sm') : logo(f.logo, f.name, 'sm')]),
          el('span', { class: 'q-cell-text' }, [el('span', { text: name }), el('small', { text: leagueName(f.league, locale) })])
        ]),
        remove(L({ zh: `取消追蹤${name}`, en: `Unfollow ${name}` }), () => {
          const at = state.prefs.follows.findIndex(x => followKey(x) === followKey(f));
          toggleFollow(f.league, f);
          paint();
          letGo(name, () => !isFollowed(f.league, f.id) && state.prefs.follows.splice(at, 0, f));
        }),
        kitUI.grip(L({ zh: `拖曳排序：${name}`, en: `Reorder ${name}` }))
      ]);
    };
    const hint = L({ zh: '按住 ≡ 拖曳排序', en: 'Hold ≡ and drag to reorder' });
    const teams = p.follows.length;
    put(
      s.body,
      el('div', { class: 'q-focus' }, [
        el('div', { class: 'q-focus-label', text: L({ zh: '我的追蹤', en: 'Following' }) }),
        el('div', { class: 'q-focus-value', text: L({ zh: `${n} 個聯賽`, en: `${n} league${n === 1 ? '' : 's'}` }) }),
        teams ? el('div', { class: 'q-focus-sub', text: L({ zh: `${teams} 支球隊與選手`, en: `${teams} teams and players` }) }) : null
      ]),
      section(t('yourLeagues'), n ? ordered(p.leagues.map(leagueRow), keys => (state.prefs.leagues = keys)) : el('p', { class: 'muted small set-empty', text: t('noLeaguesYet') }), { sub: n > 1 ? hint : '' }),
      toAdd.length ? section(L({ zh: '加入聯賽', en: 'Add a league' }), el('div', { class: 'q-card pad set-add' }, toAdd.flatMap(([sp, ks]) => [el('p', { class: 'mini-h', text: isActiveSport(sp) ? L(SPORTS[sp]) : `${L(SPORTS[sp])} · ${restWord()}` }), el('div', { class: 'set-grid' }, ks.map(tile))]))) : null,
      section(
        L({ zh: '球隊與選手', en: 'Teams and players' }),
        teams ? ordered(p.follows.map(followRow), keys => (state.prefs.follows = keys.map(k => state.prefs.follows.find(f => followKey(f) === k)).filter(Boolean))) : el('p', { class: 'muted small set-empty', text: t('teamsHint') }),
        { sub: teams > 1 ? hint : '' }
      ),
      broadcasterSection(),
      section(
        t('tvAudio'),
        segmented(
          [
            ['en', t('tvAudioEn')],
            ['zh', t('tvAudioZh')]
          ],
          state.prefs.audio || 'en',
          v => {
            state.prefs.audio = v;
            savePrefs();
            if (state.tab === 'home') renderHome();
            paint();
          }
        ),
        { sub: t('tvAudioHint') }
      ),
      // 填滿空檔 (Jay 2026-11-03): off, 我的比賽 is only their own games; on,
      // the hours they leave free are filled with the game of any sport that
      // means most then (picks.mjs worth).
      kitUI.list([
        kitUI.cell({
          title: L({ zh: '填滿空檔', en: 'Fill free time' }),
          sub: L({ zh: '空檔排入各運動好比賽', en: 'Best game of any sport' }),
          trailing: kitUI.toggle({ checked: state.prefs.fill === true, label: L({ zh: '填滿空檔', en: 'Fill free time' }), onChange: on => ((state.prefs.fill = on), savePrefs(), pickMemo.clear(), state.tab === 'home' && renderHome()) })
        }),
        // 安靜時段 (Jay 2026-11-04): their own hours; in them only the teams they follow.
        kitUI.cell({
          title: L({ zh: '安靜時段', en: 'Quiet hours' }),
          sub: L({ zh: '只排追蹤', en: 'Follows only' }),
          trailing: el('span', { class: 'quiet-pick num' }, [quietHour('from'), el('span', { class: 'quiet-dash', text: '–' }), quietHour('to')])
        }),
        // (Jay 11-26: off by default, a followed team's notices wait out the quiet hours too: a start in them
        // isn't said, a final found in them comes as they end.)
        kitUI.cell({
          title: L({ zh: '追蹤的通知不受安靜時段限制', en: 'Follows notify in quiet hours' }),
          sub: L({ zh: '關閉時，安靜時段的賽果早上才通知', en: 'Off: results there wait for the morning' }),
          trailing: kitUI.toggle({ checked: state.prefs.loud === true, label: L({ zh: '追蹤的通知不受安靜時段限制', en: 'Follows notify in quiet hours' }), onChange: on => ((state.prefs.loud = on), savePrefs(), syncPush()) })
        })
      ])
    );
  };
  paint();
  if (toTV === true) requestAnimationFrame(() => s.body.querySelector('.set-broadcasters')?.scrollIntoView({ block: 'start' }));
}

// ---- Opening things ------------------------------------------------------------------------

// A game called off (延期, 取消) opens nothing: its page has only a 0-0 and
// the numbers from before (the owner, 2026-10-17: block it); its card and row
// say 延期 and aren't buttons.
// A game opened from a list that knows only its sides and score (a player's last games, the past
// meetings): its stage, round and series from the copy a day's board has, so its page says NBA 盃 or
// 季後賽 as it does opened from 賽事 (Jay 11-26: "unify it").
export const withStage = (e, known = knownGame) => {
  if (e?.kind !== 'match' || e.stage?.key) return e;
  const k = known(e.league, e.id);
  return k?.stage ? { ...e, stage: k.stage, round: e.round || k.round, series: e.series || k.series, note: e.note || k.note } : e;
};
function openEvent(e) {
  if (e?.status?.void) return;
  kitUI.usageCount?.('league', e.league);
  // Counted once a day: one game opened again and again is one game.
  if (firstOpenToday(e)) track(eventKeys(e), 1);
  // What the picks learn from (kit feedback.mjs): opened from 今日推薦, or anywhere else.
  const fromPicks = state.todayPicks?.some(p => p.league === e.league && p.id === e.id);
  feedback?.picked('match', pickItem(e), Date.now(), { from: fromPicks ? 'list' : 'elsewhere' });
  if (e.kind === 'match') return openMatch(withStage(withOptions(e)));
  return openFieldEvent(e);
}

// ---- A day's matches, for 推薦 and 直播 --------------------------------------------------

// The leagues the picks come from: the ones followed and the followed
// teams'. Only when none of them plays (or the person follows nothing yet)
// are the others read, the headline ones first.
function pickLeagues() {
  // A followed match's league too, while it's kept: its day is read with the person's own.
  return [...new Set([...followedLeagues(), ...state.prefs.follows.map(f => f.league), ...keptGames(state.prefs.games).map(g => g.league)])].filter(k => LEAGUES[k]);
}
// Which leagues a day was read for: a day read before the follows came in
// (the pass answers after the first read) is read again, never taken for "nothing on".
const leaguesKey = () => pickLeagues().join();
function otherLeagues() {
  const mine = new Set(pickLeagues());
  return Object.keys(LEAGUES)
    .filter(k => !mine.has(k))
    .sort((a, b) => Boolean(LEAGUES[b].top) - Boolean(LEAGUES[a].top));
}
const espnDaysOf = date => {
  const start = new Date(`${date}T00:00:00`).getTime();
  return [...new Set([yyyymmdd(new Date(start - 11 * 3_600_000)), yyyymmdd(new Date(start + 12 * 3_600_000)), yyyymmdd(new Date(start + 23 * 3_600_000))])];
};

// The last day read is kept on the device, so the app opens on it at once.
const DAY_KEY = 'fx.day.v4';
function saveDay(date, slot) {
  try {
    localStorage.setItem(DAY_KEY, JSON.stringify({ date, at: slot.at, events: slot.events.slice(0, 300), leagues: pickLeagues().join() }));
  } catch {}
}
function restoreDay() {
  try {
    const saved = JSON.parse(localStorage.getItem(DAY_KEY) || 'null');
    if (saved?.date === today() && saved.leagues === leaguesKey() && Date.now() - saved.at < 6 * 3_600_000) state.days.set(saved.date, { events: (saved.events || []).filter(e => LEAGUES[e.league]), at: saved.at, loading: false, stale: true, leagues: saved.leagues });
  } catch {}
}

// A day of picks is the hours the person is awake (00:00–05:00 asleep unless they set their own): a game
// starting in their quiet hours (Europe's evenings, America's afternoons)
// is while everyone sleeps, and is never 今日推薦 (nightOnly), only among
// 其他推薦, on its own day at its hour. Every one of the person's own
// leagues is there; of the others, only one worth staying up for
// (nightWorthy: a play-off, a final or a series game, an MLB wild-card
// decider at 02:00). A followed team's or match's can be 今日推薦 (a league
// followed as a league: its small hours' games stay there, or every night's
// 03:00 game would lead the day).
// The quiet hours are the person's own (我的設定 安靜時段, Jay 2026-11-04):
// [from, to) by the hour, over midnight if from > to, none if equal; 00–05 unset.
const QUIET = { from: 0, to: 5 };
function quietOf(q) {
  const ok = n => Number.isInteger(n) && n >= 0 && n < 24;
  return q && ok(q.from) && ok(q.to) && !(q.from === QUIET.from && q.to === QUIET.to) ? { from: q.from, to: q.to } : null;
}
const quietHours = () => state.prefs.quiet || QUIET;
function asleep(ms) {
  const { from, to } = quietHours();
  const h = new Date(ms).getHours();
  return from < to ? h >= from && h < to : from > to ? h >= from || h < to : false;
}
const nightWorthy = e => bigGame(e) || isFollowedEvent(e, { chosen: false });
// A race weekend's practice: in 賽事 and the race's sheet, never among 首頁's picks or days.
const practice = e => /^FP\d$/.test(e.sessionKey || '');
// (A race session by its official start, not its broadcast's titles a few
// minutes before: a 05:00 qualifying titled at 04:56 is a morning pick, not the small hours.)
const officialMs = e => Date.parse(e.official || e.start);
const nightOnly = e => asleep(officialMs(e)) && !isFollowedEvent(e, { chosen: false });
const inDay = (ms, date) => ms >= Date.parse(`${date}T00:00:00`) && ms < Date.parse(`${addDays(date, 1)}T00:00:00`);
const inPickDay = (ms, date) => inDay(ms, date) && !asleep(ms);

// A day's events of these leagues (races split into their sessions).
// `current`: each league's current scoreboard (what's on now) instead of the day's dates.
const rawDays = new Map();
// `night`: every game of the small hours kept (the person's own leagues), not only the big ones.
// `pages`: a live refresh's (livePages): only those leagues, and of a league
// by its ESPN day pages only the pages its games on now are on.
async function readDay(leagues, date, { current = false, night = false, pages = null } = {}) {
  // Only the leagues whose own kept days hold it (home's reach is every
  // league's together: a day of UECL's last season isn't asked of NBA).
  leagues = leagues.filter(k => within(date, leagueBounds(k)) && (!pages || pages.has(k)));
  // (A league not theirs with no game that day or the next by its game days, once known: not
  // read. Every league asked on every day made the first screen wait on pages of nothing, slower
  // with each league added, Jay 11-27.)
  if (!pages) {
    const mine = new Set(pickLeagues());
    leagues = leagues.filter(k => {
      const days = mine.has(k) || !LEAGUES[k].espn ? null : leagueDays(k);
      return !days || days.has(date) || days.has(addDays(date, 1)) || days.has(addDays(date, -1));
    });
  }
  const dates = espnDaysOf(date);
  const isToday = date === today();
  // A league that couldn't be read is counted, never taken for "no games";
  // one with a page unread too, its games shown (days.mjs dayReads).
  const miss = () => null;
  const results = await Promise.all(
    leagues.map(k => {
      const l = LEAGUES[k];
      const only = pages?.get(k);
      // A race weekend: what's on that day (ESPN's dated page lists the
      // events running then); the other sources' lists are the season's anyway.
      if (l.kind !== 'match') return (isToday ? scoreboard(k) : l.espn ? scoreboard(k, dates) : seasonEvents(k)).catch(miss);
      if (only && l.espn && !only.has('*')) return scoreboard(k, [...only]).catch(miss);
      // Soccer by its dated pages even for what's on now: a cup's current page can be a round long past.
      return scoreboard(k, l.espn && (!current || l.sport === 'soccer') ? dates : undefined).catch(miss);
    })
  );
  const { read, failed, unread } = dayReads(leagues, results);
  if (unread) throw new Error('unread');
  const lists = results.map(list => list || []);
  const now = Date.now();
  const raw = lists
    .flat()
    .flatMap(e => (e.sessions ? splitWeekend(e, now, locale) : [e]))
    .map(e => (e.sessions ? settleField(e, now) : e))
    .map(e => (e.at ? { ...e, start: e.at } : e));
  // Everything read, by the clock (直播 wants the small hours too).
  const kept = rawDays.get(date) || new Map();
  for (const e of raw) kept.set(dayKey(e), e);
  rawDays.set(date, kept);
  // Results are the whole day's: a game in the small hours that's over (or
  // any of a past day's) counts for its day, it just wasn't one to wake up for.
  const past = date < today();
  const out = testDay(raw.filter(e => (isToday && e.status.state === 'in') || inPickDay(officialMs(e), date) || (inDay(Date.parse(e.start), date) && (night || nightWorthy(e))) || ((past || e.status.state === 'post') && inDay(Date.parse(e.start), date)) || (!e.sessionKey && e.kind !== 'match' && e.status.state !== 'post' && e.end && Date.parse(e.start) <= Date.parse(`${date}T23:59:59`) && Date.parse(e.end) >= Date.parse(`${date}T00:00:00`))), isToday);
  out.failed = failed;
  out.read = read;
  return out;
}
// What a live refresh reads of a day held: each league with a game on or due
// to start, and the ESPN day pages those games are on ('*': the league's
// whole read, as for a race series, an Asian league, or a game kept from
// before its page was known).
function livePages(events) {
  const pages = new Map();
  for (const e of events || []) {
    if (!(e.status?.state === 'in' || dueToStart(e))) continue;
    if (!pages.has(e.league)) pages.set(e.league, new Set());
    pages.get(e.league).add(e.kind === 'match' && LEAGUES[e.league]?.espn && e.usDay ? e.usDay : '*');
  }
  return pages;
}
// A live refresh's games over the ones held: a game read takes its place; a
// game on a page read and no longer there goes (as a whole read would drop
// it); everything else (another league's, another page's, a league that
// failed this time) stays as it was.
const dayKey = e => `${e.league}:${e.id}:${e.sessionKey || ''}`;
function overHeld(held, fresh, pages) {
  const byKey = new Map(fresh.map(e => [dayKey(e), e]));
  const reread = e => fresh.read?.has(e.league) && (pages.get(e.league)?.has('*') || pages.get(e.league)?.has(e.usDay));
  const out = [];
  for (const e of held || []) {
    const k = dayKey(e);
    if (byKey.has(k)) out.push(byKey.get(k)), byKey.delete(k);
    else if (!reread(e)) out.push(e);
  }
  return Object.assign([...out, ...byKey.values()], { failed: fresh.failed, read: fresh.read });
}
// A full-height sheet open (a game's, a team's, a player's; not one beside the list): what's under it
// isn't read or drawn again every few seconds (nobody sees it); the day is
// drawn and read again once the sheet closes.
const sheetOver = () => document.querySelector('dialog.q-full[open]:not(.q-docked)');
const heldDays = new Set();
document.addEventListener(
  'close',
  ev => {
    if (!ev.target?.classList?.contains('q-full')) return;
    setTimeout(() => {
      if (sheetOver()) return;
      const days = [...heldDays];
      heldDays.clear();
      days.forEach(repaintDay);
      liveTick();
    }, 0);
  },
  true
);
function repaintDay(date) {
  noteDay(date);
  renderTabs();
  if (sheetOver()) return void heldDays.add(date);
  if (state.tab === 'home' && state.home.date === date) renderHome();
  if (state.tab === 'live' && date === liveDay()) renderLive();
  if (state.tab === 'following' && nearDays().includes(date)) renderFollowing();
  if (allShown(date)) renderScores();
}
// `live`: only the pages of the games on now or due to start (livePages),
// over the day held; a whole read (fullAt) every two minutes in any case.
async function loadDay(date, { live = false } = {}) {
  const slot = state.days.get(date) || { events: [], at: 0, loading: false };
  if (slot.loading) return;
  if (live && !slot.fullAt) live = false;
  // Marked as being read at once, before anything's awaited: a second ask in
  // the same moment doesn't read it twice, and 全部 and 轉播 ask the other
  // leagues alongside it (they waited for it before: a day there was two reads long).
  slot.loading = true;
  state.days.set(date, slot);
  // A day outside every league's (nothing kept, or next season's before its
  // schedule's in): nothing asked of the proxy.
  await boundsRead;
  if (!within(date, homeBounds())) {
    Object.assign(slot, { events: [], at: Date.now(), stale: false, leagues: leaguesKey(), partial: 0, loading: false });
    return repaintDay(date);
  }
  const isToday = date === today();
  loadTables();
  const key = leaguesKey();
  let retry = false;
  try {
    const pages = live ? livePages(slot.events) : null;
    const events = live ? (pages.size ? overHeld(slot.events, await readDay(pickLeagues(), date, { night: true, pages }), pages) : Object.assign([...slot.events], { failed: 0 })) : await readDay(pickLeagues(), date, { night: true });
    // Some leagues unread: what came is shown (with what was there of the
    // others), and the day is read again shortly.
    const kept = events.failed && !live ? [...events, ...slot.events.filter(e => !events.some(x => x.league === e.league))] : events;
    if (isToday) noticeChanges(kept);
    if (isToday) notePlayoffGames(kept);
    noteCupBadges(kept);
    // The other days held (the nightly copies of the days to come): today's results on top.
    if (isToday) for (const [d, other] of state.days) if (d !== date && other.events?.length) other.events = settleSeries(other.events);
    Object.assign(slot, { events: kept, at: Date.now(), stale: false, leagues: key, partial: events.failed || 0 }, live ? {} : { fullAt: Date.now() });
    if (isToday && !events.failed && !dayTested()) saveDay(date, slot);
    retry = events.failed > 0;
  } catch {
    // Nothing read: the last copy stays, and it's tried again shortly
    // (counted as unread, never as none: at least one).
    Object.assign(slot, { at: slot.at || Date.now(), stale: false, leagues: key, partial: Math.max(1, pickLeagues().length) });
    retry = true;
  } finally {
    slot.loading = false;
  }
  // (A quick read of the live pages that worked says nothing of the whole day's.)
  if (retry || !live) retryLater(`day:${date}`, retry, () => loadDay(date), () => dayWanted(date));
  // The follows changed while reading: read again for them.
  if (key !== leaguesKey()) return loadDay(date);
  // The others (and the rest) again too, once they've been read for this day;
  // today's rest in any case (every league's games on now, for 直播's badge
  // and 首頁's live games), a moment after the first read.
  if (slot.othersAt) loadOthers(date, live);
  if (slot.restAt && (state.tab === 'live' || allShown(date) || Date.now() - slot.restAt > 120_000)) loadRest(date, live && Date.now() - slot.restAt <= 120_000);
  else if (!slot.restAt && isToday && !slot.restLoading) setTimeout(() => !slot.restAt && loadRest(date), 2500);
  loadFollowedTeams();
  repaintDay(date);
  // (Tomorrow's too: its picks' finals go on the Worker's list ahead, pickFinals.)
  if (isToday || date === addDays(today(), 1)) {
    clearTimeout(pushTimer);
    pushTimer = setTimeout(syncPush, 1500);
  }
}
// (`live`: only the pages of their games on now, over the ones held.)
async function loadOthers(date, live = false) {
  const slot = state.days.get(date);
  if (!slot || slot.othersLoading) return;
  const pages = live ? livePages(slot.others) : null;
  if (live && !pages.size) return;
  slot.othersLoading = true;
  try {
    const got = live ? overHeld(slot.others, await readDay(otherLeagues().slice(0, 24), date, { pages }), pages) : await readDay(otherLeagues().slice(0, 24), date);
    slot.others = got;
    if (!live) slot.othersFailed = got.failed || 0;
    if (!live && state.prefs.fill) loadTables(got.map(e => e.league));
  } catch {
    slot.others = slot.others || [];
    // None of them read: unread, never "nothing else on" (dayUnknown).
    if (!live) slot.othersFailed = Math.max(1, otherLeagues().slice(0, 24).length);
  } finally {
    slot.othersLoading = false;
    if (!live) slot.othersAt = Date.now();
  }
  // Some unread: read again shortly (a day of no follows has no day's read to retry with).
  if (!live) retryLater(`others:${date}`, slot.othersFailed > 0, () => loadOthers(date), () => dayWanted(date));
  repaintDay(date);
}
// Every other league, for 直播: what's on now anywhere, not only in the
// followed and televised leagues (the others above). Each one's current
// scoreboard, read once 直播 is open.
function restLeagues() {
  const have = new Set([...pickLeagues(), ...otherLeagues().slice(0, 24)]);
  return Object.keys(LEAGUES).filter(k => !have.has(k));
}
async function loadRest(date, live = false) {
  const slot = state.days.get(date);
  if (!slot || slot.restLoading) return;
  const pages = live ? livePages(slot.rest) : null;
  if (live && !pages.size) return;
  slot.restLoading = true;
  try {
    const got = live ? overHeld(slot.rest, await readDay(restLeagues(), date, { current: true, pages }), pages) : await readDay(restLeagues(), date, { current: true });
    slot.rest = got;
    if (!live) slot.restFailed = got.failed || 0;
  } catch {
    slot.rest = slot.rest || [];
    if (!live) slot.restFailed = Math.max(1, restLeagues().length);
  } finally {
    slot.restLoading = false;
    if (!live) slot.restAt = Date.now();
  }
  if (!live) retryLater(`rest:${date}`, slot.restFailed > 0, () => loadRest(date), () => dayWanted(date));
  repaintDay(date);
}
// A read with something unread, tried again (lib/retry.mjs: backed off to
// once a minute, for as long as it fails; not while the app is out of sight;
// at once back on screen or online), or its retries ended once it's read.
const retries = retrier();
function retryLater(key, failed, again, wanted) {
  if (failed) retries.later(key, again, wanted);
  else retries.done(key);
}
// A day's retries run while it's on screen (首頁's day; 直播's today and tomorrow).
const dayWanted = date => date === today() || date === addDays(today(), 1) || (state.tab === 'home' && state.home.date === date) || (state.tab === 'live' && liveDay() === date) || allShown(date);
let pushTimer = 0;
// The followed leagues' tables, for the picks and 追蹤's places (they come in on their own).
// `also`: more leagues' (填滿空檔's games: what each side still plays for, picks.mjs raceOf).
// (Each read again once it's TABLES_MS old, the one held shown meanwhile: an
// app kept open for hours said a team was 3rd all evening after it went top.
// One that failed is read again TABLES_RETRY_MS on, never held as an empty
// table: a blip at the open left 追蹤 without places and the picks without
// stakes for the session, 11-17. Each ask is timed, a failed one too: 追蹤
// asks for the tables each time it's drawn and draws again when one comes,
// so a read failing at once (offline, a source's error page) asked again at
// once froze the page.)
const TABLES_MS = 10 * 60_000;
const TABLES_RETRY_MS = 30_000;
const tablesAt = {};
const tablesReading = new Set();
const tablesFailed = new Set();
function loadTables(also = []) {
  [...new Set([...followedLeagues(), ...also])]
    .filter(hasStandings)
    .filter(k => !tablesReading.has(k) && Date.now() - (tablesAt[k] || 0) > (state.home.tables[k] ? TABLES_MS : TABLES_RETRY_MS))
    .slice(0, 8)
    .forEach(k => {
      const first = !state.home.tables[k];
      tablesReading.add(k);
      tablesAt[k] = Date.now();
      if (first) {
        state.home.tables[k] = {};
        state.home.tablesPending++;
      }
      // (Counted in before the repaint: the last table's repaint is the one that settles the picks.)
      standings(k)
        .then(g => {
          state.home.tables[k] = tableIndex(g, k);
          tablesFailed.delete(k);
        })
        .catch(() => {
          if (first) delete state.home.tables[k];
          tablesFailed.add(k);
        })
        .finally(() => {
          tablesReading.delete(k);
          if (first) state.home.tablesPending--;
          if (state.tab === 'home' && state.days.get(state.home.date)?.at) renderHome();
          if (state.tab === 'following') renderFollowing();
          if (state.tab === 'matches' && allShown(allDay())) renderScores();
        });
    });
}
// Followed teams' schedules (their next and last games).
// Read again while the app stays open (an iPhone keeps it for hours in the
// background): every 10 minutes, a game on or not: its state and score come
// from the live scoreboards read every few seconds (freshGame), so a game
// over is never left 'on' (read every 2 minutes while one was on, each MLB
// team's 0.3 to 2.8 MB, for nothing the scoreboards hadn't said).
const teamsAt = new Map();
// The ones whose read failed: their card says so (none held), never a team
// with no games; read again by retryLater's rule, not at every repaint.
const teamsUnread = new Set();
const TEAM_MS = 10 * 60_000;
// (Every team followed, 12 at a time: past the twelfth none was read, said as 暫無賽程, and its
// game was never the next one; 12-29.)
const TEAMS_AT_ONCE = 12;
async function loadFollowedTeams() {
  for (const f of followedTeams()) {
    const key = `${f.league}:${f.id}`;
    if (LEAGUES[f.league]?.kind !== 'match') continue;
    if ([...teamsAt.values()].filter(x => x === 'loading').length >= TEAMS_AT_ONCE) return;
    const had = state.home.teams.get(key);
    if (retries.waiting(`team:${key}`)) continue;
    if (state.home.teams.has(key) && (had === null || teamsAt.get(key) === 'loading' || Date.now() - (teamsAt.get(key) || 0) < TEAM_MS)) continue;
    if (!had) state.home.teams.set(key, null);
    teamsAt.set(key, 'loading');
    gamesOf(f.league, f.id)
      .then(list => {
        teamsAt.set(key, Date.now());
        teamsUnread.delete(key);
        retries.done(`team:${key}`);
        // Followed from one of our cups (Benfica in 歐霸): its games in our
        // competitions only, not its league's that ELTA doesn't show.
        // (Only the competitions Orbit Sports has: a friendly isn't one.)
        state.home.teams.set(key, list.filter(e => !e.other && LEAGUES[e.league]));
        if (state.tab === 'home') renderHome();
        if (state.tab === 'following') renderFollowing();
        clearTimeout(pushTimer);
        pushTimer = setTimeout(syncPush, 1500);
      })
      .catch(() => {
        teamsAt.delete(key);
        if (!had) state.home.teams.delete(key);
        // Said so on 追蹤 now, and read again shortly.
        teamsUnread.add(key);
        retryLater(`team:${key}`, true, loadFollowedTeams);
        if (state.tab === 'following') renderFollowing();
      })
      .finally(() => loadFollowedTeams());
  }
}
// Followed teams' coming games, for notices while the app is closed: the
// start, and the final score (the Worker asks ESPN each 2 minutes from the
// soonest the game can end, and tells it the moment it's over).
// Finals this app showed as a banner itself (open at the time): not sent again as a phone notice.
const bannered = new Set();
function syncPush() {
  // (A 測試工具 switch turning today's games: nothing of them goes to the Worker.)
  if (dayTested()) return;
  // Only once it's known which games are on TV here, and today's games have been read: each list
  // replaces the Worker's whole list, and one sent before then left out every game on TV (and the
  // finals put on the night before). An app opened for a moment sent only that list: Jay 12-24, 火箭 v
  // 76 人's final never came. (Each read that ends here sends it again: onTvChange, loadDay.)
  const day = state.days.get(today());
  if (!tvReady() || (!day?.at && day?.loading)) return;
  const now = Date.now();
  const items = [];
  const seen = new Set();
  // The live scoreboards' copy of a game first (the schedules are minutes older).
  const games = [...(state.days.get(today())?.events || []).filter(isFollowedEvent), ...followedGames(), ...followedTeams().flatMap(f => state.home.teams.get(`${f.league}:${f.id}`) || [])].map(freshGame);
  for (const e of games) {
    const key = `${e.league}:${e.id}`;
    // (A game just over stays on the list till the Worker has told it: an app
    // opened at the final sent its list without it, and the result never
    // came, Jay 2026-10-21. The Worker sends each once; one this app showed
    // as a banner itself is left off.)
    if (e.kind !== 'match' || e.other || seen.has(key) || e.status?.void || (e.status?.state === 'post' && bannered.has(key))) continue;
    seen.add(key);
    const start = Date.parse(e.start);
    if (!(start > now - 4 * 3_600_000 && start < now + 8 * 86_400_000)) continue;
    // Its start only when it's on TV here; its final score in any case.
    // (Kept on the list for 10 minutes after the start: an open app sending its list again at the start
    // took it off before the Worker's run, and the notice never came. The Worker sends each once.)
    if (e.status?.state !== 'post' && start > now - GRACE && !e.timeTbd && (onTv(e) || isFollowedGame(e))) items.push({ at: start, title: startTitle(e), body: startLine(e), tag: `start:${key}`, hash: noticeHash(e), kind: 'start' });
    // (A followed league's game, no team of theirs in it: its final only when it was on TV here, as its
    // start; Jay 12-03, 馬刺 v 暴龍's came, ELTA not carrying it.)
    if (!ownGame(e) && !onTv(e)) continue;
    const end = resultItem(e, now);
    if (end) items.push(end);
  }
  // Today's picks, each starting (its own kind of notice, 今日推薦開賽): one
  // a followed team's or race weekend's start notice covers isn't said twice
  // (oneStart, after every start is on the list).
  for (const e of (state.todayPicks || []).map(freshGame)) {
    const start = noticeAt(e);
    if (e.status?.state === 'post' || e.status?.void || e.timeTbd || !(start > now - GRACE) || start > now + 86_400_000) continue;
    const key = `${e.league}:${e.id}`;
    items.push({ at: start, title: startTitle(e), body: startLine(e, true), tag: `pick:${key}`, hash: noticeHash(e), kind: 'pick' });
  }
  // Today's picks, each ending (今日推薦賽果): every pick of the day, the ones
  // on now too (they've left 今日推薦 for 正在進行); one a followed team's or
  // race weekend's final already covers isn't said twice.
  // (Today's and tomorrow's picks put on ahead, and a game already over never
  // put on late: lib/notice.mjs pickFinals.)
  const picked = pickedToday();
  const pickDays = [today(), addDays(today(), 1)].map(d => (state.days.get(d)?.events || []).map(freshGame).map(e => ({ e, picked: picked.has(`${e.league}:${e.id}`) || (e.status?.state !== 'post' && !e.status?.void && !e.other && isPickEvent(e)) })));
  const finals = pickFinals(pickDays.flat(), readJson(PICK_SENT_KEY, {}), now);
  writeJson(PICK_SENT_KEY, finals.sent);
  for (const e of finals.games) {
    if (e.other || e.status?.void || (e.status?.state === 'post' && bannered.has(`${e.league}:${e.id}`)) || items.some(x => x.tag === `end:${e.league}:${e.id}`)) continue;
    const end = resultItem(e, now, true);
    if (end) items.push(end);
  }
  // A followed race weekend: each qualifying, sprint and race starting, and
  // the sprint's and the race's result (the Worker reads the podium off ESPN's day).
  // (And a league followed as a league: its weekends' sessions today.)
  for (const e of [...followedGames(), ...(state.days.get(today())?.events || []).filter(e => e.kind === 'field' && isFollowedEvent(e))]) {
    if (e.kind !== 'field' || !['Qual', 'SR', 'Race'].includes(e.sessionKey) || e.status.state === 'post' || items.some(x => x.tag === `start:${e.league}:${e.id}`)) continue;
    const start = noticeAt(e);
    if (!(start > now - 4 * 3_600_000 && start < now + 8 * 86_400_000)) continue;
    if (start > now - GRACE) items.push({ at: start, title: startTitle(e), body: startLine(e), tag: `start:${e.league}:${e.id}`, hash: noticeHash(e), kind: 'start' });
    const end = resultItem(e, now);
    if (end) items.push(end);
  }
  schedulePush(q, quieted(oneStart(items), { loud: state.prefs.loud === true, hours: quietHours() }));
}
// A game's or a sprint's or race's final, for the Worker to send the moment
// it's over (it fills in the score or the podium, and who won: {result}); a
// pick's says so (今日推薦賽果, its own switch). Asked from the soonest it can
// end (SHORTEST) at every Worker run until 8 hours after the start (`until`):
// fixed times, so the list sent stays the same from one refresh to the next,
// and an app opened mid-game hands over a check that's due at once.
// A game's notice opens the game's own page (Jay 2026-11-06: "open that game").
const noticeHash = e => gameHash(e, localDate(Date.parse(e.start)));
const HOLD = 8 * 3_600_000;
function resultItem(e, now, pick = false) {
  const espn = LEAGUES[e.league].espn;
  const start = Date.parse(e.official || e.start);
  if (e.timeTbd || !(start > now - 4 * 3_600_000 && start < now + 8 * 86_400_000)) return null;
  const base = { body: [`{result}`, leagueName(e.league, locale), pick ? L(PICKED) : ''].filter(Boolean).join(' · '), tag: `end:${e.league}:${e.id}`, hash: noticeHash(e), kind: pick ? 'pickend' : 'end' };
  if (espn && e.kind === 'match' && /^\d+$/.test(e.id))
    return { ...base, at: Date.parse(e.start) + (SHORTEST[LEAGUES[e.league].sport] || 100) * 60_000, until: Date.parse(e.start) + HOLD, title: matchLine(e), check: { espn, event: e.id, names: [e.away.short || e.away.name, e.home.short || e.home.name] } };
  // CPBL (no ESPN): its game in TheSportsDB's day list, the one this app reads CPBL from.
  const tsdb = /^cpbl-tsdb-(\d+)$/.exec(String(e.id));
  if (e.league === 'cpbl' && tsdb)
    return { ...base, at: start + SHORTEST.baseball * 60_000, until: start + HOLD, title: matchLine(e), check: { tsdb: tsdb[1], day: new Date(start).toISOString().slice(0, 10), names: [e.away.short || e.away.name, e.home.short || e.home.name] } };
  if (espn && e.kind === 'field' && ['SR', 'Race'].includes(e.sessionKey) && /^\d+$/.test(String(e.weekend)))
    return { ...base, at: start + (e.sessionKey === 'Race' ? 80 : 25) * 60_000, until: start + HOLD, title: `${e.name} ${e.session}`, check: { espn, event: String(e.weekend), session: e.sessionKey, day: new Date(start).toISOString().slice(0, 10).replaceAll('-', '') } };
  return null;
}
// Every one of today's picks (今日推薦), kept on the device for the day: a
// pick leaves the list once it's on, and its final is still said, even by an
// app opened mid-game.
const PICKED_KEY = 'fx.picked.v1';
// The picks' finals put on the Worker's list, and when (lib/notice.mjs pickFinals).
const PICK_SENT_KEY = 'fx.pickends.v1';
function pickedToday() {
  try {
    const kept = JSON.parse(localStorage.getItem(PICKED_KEY) || 'null');
    if (kept?.date === today()) return new Set(kept.keys);
  } catch {}
  return new Set();
}
// Games on now in one order, every tab that lists them (首頁's 正在進行 and
// its top card, 轉播's): a followed team's first, then today's picks, then
// the picks' own score (picks.mjs scoreMatch). 轉播 had its own (the
// headline leagues, then followed), and led with the Rockets while 首頁 led
// with the World Series. `also`: picks of the day not yet noted.
function rankOnNow(list, ctx, also = new Set()) {
  const picked = new Set([...pickedToday(), ...also]);
  const k = x => `${x.event.league}:${x.event.id}`;
  // (Theirs first; among theirs the league put higher, then the one ending sooner: liveOrder.)
  const order = liveOrder(state.prefs.leagues);
  return list
    .map(e => ({ event: e, ...scoreMatch(e, ctx), mine: isFollowedEvent(e) }))
    .sort((x, y) => y.mine - x.mine || (x.mine && order(x.event, y.event)) || picked.has(k(y)) - picked.has(k(x)) || y.score - x.score);
}
// The picks' context for a day held (what rankOnNow and the plan weigh).
// What the picks showed, what was opened from them and anywhere in the app,
// and what was followed (the kit's feedback.mjs, the family's one engine,
// kept on the Pass): a team or league passed over day after day sinks, one
// opened rises, and a team opened far more than the rest is a 常看.
// (Loaded on the side.)
let feedback = null;
import('#kit/feedback.mjs')
  .then(m => {
    feedback = m;
    feedback.keep?.(q, 'match');
  })
  .catch(() => {});
const pickItem = e => ({ id: `${e.league}:${e.id}`, keys: eventKeys(e) });
const theirs = now => ({ personal: feedback?.scorer?.('match', now) || null, why: feedback?.whyOf?.('match', now, HABIT) || null });
const pickContext = (slot, now = Date.now()) => ({ leagues: state.prefs.leagues, follows: state.prefs.follows, games: state.prefs.games.map(gameKey), tables: state.home.tables, now, featured: featuredIn(dayAll(slot)), chosen: chosenGames(), ...theirs(now) });
// Every league's 推薦 of each day, as they stood that day (Jay 2026-11-20: "when standing
// changes you start recommending different game"; "save every single league so when user
// follow or not follow anything it won't just lack that past data"): for each league its
// games on TV here by id, a chosen one (as a followed league's, leagueChoices) marked '*'.
// Written while the day is today (the phone has every league's day then), never after: each
// writing is the league's day as it stands now, whole (lib/pickrecord.mjs: stamped, the newer
// stands over the older), so a choice that moved, or a game that left the TV list, isn't kept
// beside the one that stood (Jay 12-29: 12/28 kept 緯來's three games beside ELTA's one).
// A league's days kept until its season starts again. Synced on the Pass (the payload's
// `picks`, Jay: "sync should pass"), merged both ways. A day gone by shows these alone: the
// chosen games of the leagues followed now, and the followed teams' games that were on TV.
const PICK_DAYS_KEY = 'fx.pickdays.v3';
// The services the record was last written with (noteDay: a change re-reads the games begun).
const PICK_SVC_KEY = 'fx.pickdays.svc';
const pickRecord = (() => {
  let map = null;
  let timer = 0;
  const clean = all => {
    const old = addDays(today(), -400);
    const out = {};
    for (const [d, day] of Object.entries(all && typeof all === 'object' ? all : {})) {
      if (!/^\d{4}-\d\d-\d\d$/.test(d) || d < old || d > today() || !day || typeof day !== 'object') continue;
      // (A league's days before its season began: gone, the new season starts clean.)
      const keep = Object.entries(day).filter(([k, ids]) => LEAGUES[k] && Array.isArray(ids) && !(leagueBounds(k)?.from > d));
      if (keep.length) out[d] = Object.fromEntries(keep.map(([k, ids]) => [k, ids.filter(x => typeof x === 'string').slice(0, 200)]));
    }
    return out;
  };
  const load = () => (map ||= clean(readJson(PICK_DAYS_KEY, {})));
  const save = () => {
    clearTimeout(timer);
    timer = setTimeout(() => writeJson(PICK_DAYS_KEY, map), 500);
  };
  const set = (d, k, next) => {
    const day = (load()[d] ||= {});
    if (day[k] && recordSame(next, day[k])) return false;
    day[k] = next;
    return true;
  };
  return {
    get: (d, league) => {
      const ids = load()[d]?.[league];
      return ids ? { c: recordChosen(ids), t: recordTv(ids) } : null;
    },
    all: () => clean(load()),
    // Today's, from this phone, each league's day whole as it stands: true when anything moved.
    add: (d, rec) => {
      if (d !== today()) return false;
      let moved = false;
      const at = Date.now();
      for (const [k, ids] of Object.entries(rec)) {
        const had = load()[d]?.[k];
        if (had && recordSame(recordIds(had), ids)) continue;
        moved = set(d, k, recordWritten(ids, at)) || moved;
      }
      if (moved) save();
      return moved;
    },
    // Games of a day gone by that weren't on TV here, out of its record: true when anything moved.
    drop: (d, k, ids) => {
      const had = load()[d]?.[k];
      if (!had || !recordTv(had).some(id => ids.has(id))) return false;
      set(d, k, recordWithout(had, ids));
      save();
      return true;
    },
    // The Pass's copy laid in: true when this phone's differs from it (sent up).
    merge: other => {
      const got = clean(other);
      let moved = false;
      for (const [d, day] of Object.entries(got)) for (const [k, ids] of Object.entries(day)) moved = set(d, k, recordJoin(load()[d]?.[k], ids)) || moved;
      if (moved) save();
      const mine = load();
      return Object.entries(mine).some(([d, day]) => Object.entries(day).some(([k, ids]) => !recordSame(got[d]?.[k], ids)));
    }
  };
})();
// Today's record moved: on the Pass a minute on (a day's few changes, one write).
let picksTimer = 0;
const picksMoved = () => {
  clearTimeout(picksTimer);
  picksTimer = setTimeout(() => state.prefsLoaded && savePrefs(), 60_000);
};
// Today's every league, into the record (each time the day's games or what's on TV move).
let notedDay = '';
function noteDay(date) {
  if (date !== today() || !tvReady()) return;
  const slot = state.days.get(date);
  const all = dayAll(slot).filter(e => e.kind === 'match' && !e.other && !e.status?.void);
  const key = `${state.prefs.services.join()}|${date}|${slot?.at}|${all.length}|${tvGen}`;
  if (!all.length || key === notedDay) return;
  notedDay = key;
  const leagues = [...new Set(all.map(e => e.league))];
  const byKey = new Map(all.map(e => [`${e.league}:${e.id}`, e]));
  const kept = { get: keptChoices.get, set: (k, chosen) => keptChoices.set(k, chosen, Date.parse(byKey.get(k)?.start) || Date.now()) };
  const ctx = { leagues: state.prefs.leagues, follows: state.prefs.follows, tables: state.home.tables, featured: featuredIn(all), ...theirs(Date.now()) };
  const chosen = leagueChoices(all, { watched: leagues, onTv, tvKnown, awake: e => !asleep(officialMs(e)), ctx, kept });
  // (Every league of the day's whose TV is known, even one with none on TV now: its day as it
  // stands. ELTA's list unread, or a league's TV not known yet: what was put down stays. A choice
  // only when on TV here: one made while TV isn't known is never put down as a pick. A game
  // begun or over stays as it was put down, its program may have left ELTA's list since, unless
  // the services picked have changed: then only what's on theirs now.)
  if (tvUnread()) return;
  const svc = state.prefs.services.join();
  const svcChanged = readJson(PICK_SVC_KEY, null) != null && readJson(PICK_SVC_KEY, null) !== svc;
  writeJson(PICK_SVC_KEY, svc);
  const known = leagues.filter(k => all.every(e => e.league !== k || tvKnown(e)));
  const rec = Object.fromEntries(known.map(k => [k, []]));
  for (const e of all) {
    if (!rec[e.league]) continue;
    const id = String(e.id);
    if (onTv(e)) rec[e.league].push(`${chosen.has(`${e.league}:${e.id}`) ? '*' : ''}${id}`);
    else if (!svcChanged && e.status?.state && e.status.state !== 'pre') {
      const had = pickRecord.get(date, e.league);
      if (had?.t.includes(id)) rec[e.league].push(`${had.c.includes(id) ? '*' : ''}${id}`);
    }
  }
  if (pickRecord.add(date, rec)) picksMoved();
}
// A game of a day gone by: a pick when the record says so (above).
// Days written before each league's day was put down whole (to 12-29) could keep a game
// that wasn't on TV here (12/28's three 緯來 games, chosen for twenty minutes): one known
// now not to have been on a service of theirs is taken out of the record (on the Pass too).
// (A repair, for those days only and only until the end of January: a service given up later
// never takes a day's picks away.)
const RECORD_WHOLE_FROM = '2026-12-30';
const RECORD_REPAIR_UNTIL = Date.parse('2027-02-01T00:00+08:00');
const dropLater = new Map();
let dropTimer = 0;
function wasOff(e, d) {
  if (d >= RECORD_WHOLE_FROM || Date.now() >= RECORD_REPAIR_UNTIL || !tvReady() || onTv(e) || !tvKnown(e)) return false;
  const key = `${d}|${e.league}`;
  if (!dropLater.has(key)) dropLater.set(key, new Set());
  dropLater.get(key).add(String(e.id));
  clearTimeout(dropTimer);
  dropTimer = setTimeout(() => {
    let moved = false;
    for (const [k, ids] of dropLater) {
      const [day, league] = k.split('|');
      moved = pickRecord.drop(day, league, ids) || moved;
    }
    dropLater.clear();
    if (moved) picksMoved();
  }, 1000);
  return true;
}
function pastPick(e) {
  const d = localDate(e.start);
  const r = pickRecord.get(d, e.league);
  if (!r) return false;
  const id = String(e.id);
  if (isFollowedGame(e)) return true;
  if (!r.t.includes(id) || wasOff(e, d)) return false;
  return (watched().includes(e.league) && r.c.includes(id)) || ownGame(e);
}
function notePicked(events) {
  const keys = pickedToday();
  const had = keys.size;
  for (const e of events) keys.add(`${e.league}:${e.id}`);
  if (keys.size === had) return;
  try {
    localStorage.setItem(PICKED_KEY, JSON.stringify({ date: today(), keys: [...keys] }));
  } catch {}
}

// A notice's words, read at a glance on the lock screen: the title says what
// happened ("道奇 vs 費城人 開賽", "新加坡站 排位賽 開始", the final score),
// the line under it the league and why it came ("MLB 美國職棒 · 今日推薦"; no
// channel: ELTA's isn't said in a notice). Never a line that repeats the title.
const GRACE = 10 * 60_000;
const startTitle = e => (e.kind === 'match' ? `${matchLine(e)} ${L({ zh: '開賽', en: 'is on' })}` : `${e.name}${e.session ? ` ${e.session}` : ''} ${L({ zh: '開始', en: 'is on' })}`);
const PICKED = { zh: '今日推薦', en: 'Today’s pick' };
const startLine = (e, pick = false) => [leagueName(e.league, locale), pick ? L(PICKED) : ''].filter(Boolean).join(' · ');
// Who won, for the final's notice: "Yankees 贏了", or a draw.
function resultLine(e) {
  if (e.status?.void) return /POSTPONED/.test(e.status.name || '') ? L({ zh: '比賽延期', en: 'Postponed' }) : L({ zh: '比賽取消', en: 'Canceled' });
  const r = outcome(e.home, e.away);
  if (!r) return L({ zh: '比賽結束', en: 'Final' });
  if (r === 'D') return L({ zh: '平手', en: 'Draw' });
  const w = r === 'W' ? e.home : e.away;
  return locale === 'en' ? `${w.short || w.name} win` : `${w.short || w.name} 贏了`;
}
// A final's notice (Jay 2026-11-11: "塞爾提克 123 : 101 76 人" was hard to
// read): who won in the title, the score alone in the body, as the Worker's
// own final (kit finalWords): 塞爾提克 擊敗 76 人 / 123–101 · NBA.
function finalNotice(e) {
  if (e.status?.void) return null;
  const r = outcome(e.home, e.away);
  const side = x => ({ name: x.short || x.name, score: x.score });
  return kitEspn.finalWords?.({ away: side(e.away), home: side(e.home), winner: r === 'W' ? 'home' : r === 'L' ? 'away' : null }, locale) || null;
}
const matchLine = (e, score = false) => {
  const [a, b] = sidesOf(e);
  return score ? `${a.short || a.name} ${scoreText(a.score)} : ${scoreText(b.score)} ${b.short || b.name}` : `${a.short || a.name} vs ${b.short || b.name}`;
};

// A followed team's game starting or ending, or one of today's picks
// ending: a notice.
const lastState = new Map();
function noticeChanges(events) {
  const picked = pickedToday();
  for (const e of events) {
    // (A followed league's game, no team of theirs in it: said only when it's on TV here.)
    const followed = isFollowedEvent(e) && (ownGame(e) || onTv(e));
    const key = `${e.league}:${e.id}`;
    if (e.kind !== 'match' || !(followed || picked.has(key))) continue;
    const was = lastState.get(key);
    lastState.set(key, e.status.state);
    const change = transition(was, e.status);
    if (!change) continue;
    const league = leagueName(e.league, locale);
    if (followed && change === 'start' && (onTv(e) || isFollowedGame(e))) notify(q, { title: startTitle(e), body: startLine(e), tag: `start:${key}`, hash: noticeHash(e), kind: 'start' });
    if (change === 'end' && document.visibilityState === 'visible') bannered.add(key);
    const fin = change === 'end' ? finalNotice(e) : null;
    if (change === 'end') notify(q, { title: fin ? fin.title : matchLine(e, true), body: [fin ? fin.result : resultLine(e), league, followed ? '' : L(PICKED)].filter(Boolean).join(' · '), tag: `end:${key}`, hash: noticeHash(e), kind: followed ? 'end' : 'pickend' });
  }
}

// A sideways row of chips the first time it's shown: scrolled so the chosen
// one sits in the middle (the row only, never the page). After that a new
// pick never moves the row (Jay 2026-11-03: 數據's pills "jumped when you
// click further"): it stays where the person had it (the kit's keepStrips
// puts a redrawn row back), only nudged, gently, when the chosen chip is
// partly out of view (one chosen by a swipe).
// A redraw with the same chip chosen (the games coming in, a live refresh)
// leaves the row where the person scrolled it, never pulls it back to the chip.
const centered = new Map();
function centerChosen(box) {
  const rows = [...box.querySelectorAll('.q-chips')];
  // (Asked of the layout only for a newly chosen chip, every one read before any is scrolled:
  // a read after a scroll lays the page out again, a second a switch on a phone.)
  const moves = [];
  for (const chip of box.querySelectorAll('.q-chips [aria-pressed="true"]')) {
    const row = chip.parentElement;
    // A date strip places itself (dateStrip).
    if (row.classList.contains('day-strip')) continue;
    const key = `${box.id || ''}|${row.className}|${rows.indexOf(row)}`;
    const chosen = chip.textContent;
    if (centered.get(key) === chosen) continue;
    // Not laid out yet (under the loading screen): nothing to centre, and not
    // counted as done (it was, and every redraw after left the date strip on
    // its first day, a month back).
    if (!row.clientWidth) continue;
    const seen = centered.has(key);
    centered.set(key, chosen);
    if (row.scrollWidth <= row.clientWidth) continue;
    // (Seen: after keepStrips has put the row back, before it's painted.)
    if (seen) requestAnimationFrame(() => chipInView(row, chip));
    else moves.push([row, chip.offsetLeft - row.offsetLeft - row.clientWidth / 2 + chip.clientWidth / 2]);
  }
  for (const [row, left] of moves) row.scrollLeft = left;
}
function chipInView(row, chip) {
  if (!row.isConnected || !chip.isConnected) return;
  const r = row.getBoundingClientRect();
  const c = chip.getBoundingClientRect();
  const by = c.left < r.left + 12 ? c.left - r.left - 12 : c.right > r.right - 12 ? c.right - r.right + 12 : 0;
  if (by) row.scrollBy({ left: by, behavior: 'smooth' });
}

// ---- 推薦: every match of the chosen day, ranked for this person ---------------------------

const REASON = r => t(`why_${r}`);
const PLAIN_WHY = new Set(['team', 'game', 'leagueGame', 'priority', 'league', 'featured']);
// A pick on 稍後: its game's row, and why it was picked as tags under it.
function planRow(item, opts = {}) {
  const row = eventRow(item.event, opts);
  // A game 填滿空檔 put in: a quieter, smaller row with ★ 推薦, so their own stand out.
  if (item.filled) row.classList.add('filled', 'picked');
  // (Over: its score at the line's end, where the star was.)
  if (item.filled && item.event.kind === 'match' && item.event.status.state === 'post' && !item.event.status.void) row.append(el('b', { class: 'filled-score num', text: sidesOf(item.event).map(x => scoreText(x.score)).join('–') }));
  // Only what makes the game worth it (a top clash, a close one), grey like
  // the row's other facts: in 我的比賽, 我的球隊 / 我的聯賽 / 愛爾達主頻道 say
  // nothing and pushed its channel off the line (Jay 2026-11-03); a game of
  // their own team's needs no reason at all.
  const why = (ownGame(item.event) || item.filled ? [] : item.reasons).filter(r => !PLAIN_WHY.has(r)).slice(0, 1).map(r => el('span', { class: 'q-tag', text: REASON(r) }));
  // (After the 推薦 pill, hidden in 我的比賽's list: put before it, the pill's
  // no-dot rule took the dot off the league after the reason, 「關鍵戰美職足」.)
  const tags = row.querySelector('.ev-tags') || row.querySelector('.event-sides, .event-title')?.appendChild(el('div', { class: 'ev-tags' }));
  const pill = tags?.querySelector(':scope > .row-mark');
  if (why.length && tags) pill ? pill.after(...why) : tags.prepend(...why);
  return row;
}

// What the filter keeps: everything, only the followed teams' games, or one sport.
function filtered(events) {
  const f = state.home.filter;
  if (f === 'all') return events;
  if (f === 'teams') return events.filter(isFollowedEvent);
  return events.filter(e => LEAGUES[e.league]?.sport === f);
}

// The date strip: a fixed row of days, drawn once and never rebuilt while
// it's scrolled (rebuilding it under a finger was what made it jump and
// stop on iPhone). Home: a month back and six weeks ahead; a league (or a
// sport on home): its season's game days, so it ends where the season does.
// 📅 reaches any day (the strip widens to it).
const STRIP = { from: -30, to: 45 };
const stripRange = { from: STRIP.from, to: STRIP.to };
const dayOffset = d => Math.round((Date.parse(`${d}T12:00:00`) - Date.parse(`${today()}T12:00:00`)) / 86_400_000);
function reach(date, range = stripRange) {
  const n = dayOffset(date);
  if (n < range.from) range.from = n - 3;
  if (n > range.to) range.to = n + 3;
}
// The kit's strip of days (ui.mjs dayStrip). `range`:
// the stretch of days shown (home's own by default; 賽事 keeps one per
// league); it also holds the strip's record (`range.strip`), so the strip
// is made once and changed in place. `range.recenter`: the next draw brings
// the day to the middle. `bounds`: the days that can be asked for
// (lib/bounds.mjs): the strip and 📅 stop there. `follow`: 首頁's and 轉播's
// bar, every new day to the middle, a swipe's too.
function dateStrip(current, onPick, { only = null, range = stripRange, bounds = null, follow = false } = {}) {
  if (current && !only) reach(current, range);
  const days = stripDays(current, { only, range, base: today() }).filter(d => d === current || within(d, bounds));
  const s = (range.strip ??= {});
  if (range.recenter) (range.recenter = false), kitUI.dayRecenter(s);
  return kitUI.dayStrip(s, {
    days,
    current,
    today: today(),
    // (📅's day: the strip reaches it first.)
    onPick: d => (reach(d, range), onPick(d)),
    // (Each chip's two lines, 今天 or the weekday over the date, the kit's: every app's the same.)
    clamp: v => clampDay(v, bounds),
    bounds,
    follow
  });
}
// The days each league can be asked for (Shared-Data's nightly
// sports/bounds.json): read once a session; null until read (nothing locked).
let allBounds = null;
const boundsRead = packJson('sports/bounds.json', { ttl: 12 * 3_600_000 })
  .then(d => {
    allBounds = d?.leagues || null;
    // The strips drawn before it: their ends now.
    if (state.tab === 'home') renderHome();
    else if (state.tab === 'matches') renderScores();
  })
  .catch(() => null);
// Home's: every league the app has, the earliest kept day to the latest last one.
const homeBounds = () => unionBounds(allBounds, Object.keys(LEAGUES));
const leagueBounds = league => boundsOf(allBounds, league);
// A league's game days this season (Taipei dates): Shared-Data's nightly
// sports/<league>/days.json (small; the season across both year packs), a
// league without one (CPBL) from its own season. Read once a session; null
// until read (the days read so far stand in), a failed read asked again later.
const seasonDays = new Map();
function leagueDays(league, then) {
  if (!seasonDays.has(league)) {
    seasonDays.set(league, null);
    const own = () => seasonEvents(league).then(list => list.filter(e => !e.status?.void).map(e => localDate(Date.parse(e.start))));
    const read = LEAGUES[league].espn ? packJson(`sports/${league}/days.json`, { ttl: 12 * 3_600_000 }).then(d => d?.days || []) : own();
    read
      .then(list => {
        // (CPBL's own months read with no game in them: none near, never unknown. Taken as unread, a
        // season's bounds alone said it, in season all winter once they reached the new year's.)
        if (!list.length && LEAGUES[league].espn) return seasonDays.delete(league);
        seasonDays.set(league, new Set(list));
        then?.();
      })
      .catch(() => seasonDays.delete(league));
  }
  return seasonDays.get(league);
}

// Leagues in season first, on a break next, over last, each kept in the
// order given (leagues.mjs bySeason); a league's days not read yet are read
// now, and the page drawn again once they're in.
let seasonRedraw = 0;
const redrawForSeason = () => {
  clearTimeout(seasonRedraw);
  seasonRedraw = setTimeout(() => {
    if (state.tab === 'home') renderHome();
    else if (state.tab === 'matches') renderScores();
  }, 300);
};
// (Each league's last answer kept on the device for the day, so the order
// stands from the first draw instead of moving once the days are read.)
const SEASON_KEY = 'fx.season.v1';
const seasonKept = (() => {
  try {
    const x = JSON.parse(localStorage.getItem(SEASON_KEY) || 'null');
    return x?.day === today() && x.s ? x.s : {};
  } catch {
    return {};
  }
})();
function seasonOf(k) {
  const days = leagueDays(k, redrawForSeason);
  // Its days unread: its season's bounds say it (Jay 11-30: 中華職棒 over since November, near the
  // top of 賽事 as if on).
  if (!days) {
    const b = leagueBounds(k);
    if (b && today() > b.to) return 'over';
    if (b && today() < b.from) return 'break';
    return seasonKept[k] || 'on';
  }
  // (A race weekend's list day is its first: F1's last weekend read as over on its Saturday and race
  // day, at the back of 賽事 and gone from 首頁, Jay 12-05. Each weekend counts to its Sunday.)
  // (Kept to its season's bounds: a round's games not listed yet, leagues.mjs seasonWithin.)
  const listed = LEAGUES[k]?.sport === 'racing' ? [...new Set([...days].flatMap(d => [d, addDays(d, 1), addDays(d, 2)]))] : days;
  let s = seasonWithin(seasonState(listed, today()), leagueBounds(k), today(), listed);
  // (Its final played, over from that day: MLS led 賽事 the day of its MLS Cup final, its season's
  // bounds to the year's end, Jay 12-19. Asked only once no game is listed after today.)
  if (s !== 'over' && finalOver(k, listed)) s = 'over';
  if (seasonKept[k] !== s) {
    seasonKept[k] = s;
    try {
      localStorage.setItem(SEASON_KEY, JSON.stringify({ day: today(), s: seasonKept }));
    } catch {}
  }
  return s;
}
const finals = new Map();
function finalOver(k, days) {
  if (!LEAGUES[k]?.espn || [...days].some(d => d > today())) return false;
  // (Asked again every 10 minutes till it's played: the app left open through the final.)
  const got = finals.get(k);
  if (!got || (!got.done && Date.now() - got.at > 10 * 60_000)) {
    finals.set(k, { done: got?.done || false, at: Date.now() });
    finalPlayed(k)
      .then(done => (finals.set(k, { done, at: Date.now() }), done && redrawForSeason()))
      .catch(() => {});
  }
  return finals.get(k).done;
}
const inSeasonFirst = keys => bySeason(keys, seasonOf);
// 首頁's sport chips: the sports of their leagues, those in season first.
const homeSports = () => [...new Set(inSeasonFirst(byStakesMine(state.prefs.leagues, leagueBounds, today())).map(k => LEAGUES[k].sport))];

// ---- 賽事's 全部: every league's games of a day ----------------------------------------------
//
// What 賽事 opens on (it used to open on the first league followed: F1,
// every time; Jay 2026-10-21): a day's games of every league, grouped by
// league (theirs first, in the rail's order), under a strip of days like
// 首頁's (swiped too). A league's head opens its own page on that day.
// The games are everything read for the day (rawDays: the followed leagues,
// the others, the rest), small hours too.
// 賽事's (全部's and a league's): the same bar, pinned the same way.
const allBarEl = el('div', { class: 'q-day-bar day-bar' });
const scoresBarEl = el('div', { class: 'q-day-bar day-bar' });
const ALL = 'all';
const allRange = { from: STRIP.from, to: STRIP.to };
// (null: today, whichever day that is now.)
const allDay = () => state.scores.date || today();
const allShown = date => state.tab === 'matches' && state.scores.league === ALL && allDay() === date;
function openAll(date) {
  state.scores = { ...state.scores, sport: null, league: ALL, date: chosenOf(date, today()), chosen: chosenOf(date, today()), picked: false, byDay: null, days: [], extra: 0, stage: 'all', touched: true, q: '' };
  allRange.recenter = true;
  clearSearch();
  if (state.tab === 'matches') renderScores();
  else showTab('matches');
}
function pickAllDay(d) {
  if (d === allDay()) return;
  state.scores.date = state.scores.chosen = chosenOf(d, today());
  toPageTop();
  renderScores();
}
// Another day's rest of the leagues (首頁 reads the followed ones and 24
// others; today's rest is 直播's, loadRest): read once for 全部.
const restDays = new Map();
async function loadRestDay(date) {
  const r = restDays.get(date) || { at: 0, failed: 0 };
  if (r.loading) return;
  r.loading = true;
  restDays.set(date, r);
  try {
    r.failed = (await readDay(restLeagues(), date, { night: true })).failed || 0;
  } catch {
    r.failed = Math.max(1, restLeagues().length);
  } finally {
    r.loading = false;
    r.at = Date.now();
  }
  retryLater(`restday:${date}`, r.failed > 0, () => loadRestDay(date), () => allShown(date));
  if (allShown(date)) renderScores();
}
// A day's games, every league's read (by the clock: the small hours too),
// each as its newest copy; a tournament running across the day too.
function allGames(date) {
  const from = Date.parse(`${date}T00:00:00`);
  const to = Date.parse(`${addDays(date, 1)}T00:00:00`);
  const isToday = date === today();
  return [...(rawDays.get(date)?.values() || [])]
    .map(freshGame)
    .filter(e => LEAGUES[e.league] && (inDay(Date.parse(e.start), date) || (isToday && e.status.state === 'in') || (!e.sessionKey && e.kind !== 'match' && e.end && Date.parse(e.start) < to && Date.parse(e.end) >= from)));
}
const ALL_ROWS = 5;
const TABLE_HOLD_MS = 3000;
let headlineTimer = 0;
function renderAll() {
  const box = $('panel-matches');
  const date = allDay();
  const isToday = date === today();
  // The day's reads, all at once: theirs, the others', the rest's.
  let slot = state.days.get(date);
  if (!slot?.at || (slot.stale && !slot.loading)) {
    if (!slot?.loading) loadDay(date);
    slot = state.days.get(date);
  }
  if (slot && !slot.othersAt && !slot.othersLoading) loadOthers(date);
  if (slot && isToday && !slot.restAt && !slot.restLoading) loadRest(date);
  const rest = restDays.get(date);
  if (!isToday && !rest?.at && !rest?.loading) loadRestDay(date);
  // (The day's leagues' tables, asked for as its games come in: what 焦點賽事 stands on, followed or not.)
  const tabled = [...new Set(allGames(date).map(e => e.league))].filter(k => HEADLINE_LEAGUES.has(k) && hasStandings(k));
  loadTables(tabled);
  const ready = slot?.at && !slot.stale && slot.othersAt && (isToday ? slot.restAt : restDays.get(date)?.at);
  put(allBarEl, dateStrip(date, pickAllDay, { range: allRange, bounds: homeBounds() }));
  const strip = allBarEl;
  let list;
  // The title's line: the day, how many, how many on now (DESIGN §1). (Nothing read: no count,
  // "0 場" said of a day unread, 11-17.)
  let line = dayLabel(date);
  // (The day's shape while its three reads come in, never the page dropped to a spinner.)
  if (!ready) list = box.querySelector('.live-shape') || liveShape();
  else {
    const games = allGames(date);
    const unread = (slot.partial || 0) + (slot.othersFailed || 0) + ((isToday ? slot.restFailed : restDays.get(date)?.failed) || 0);
    const place = new Map(scoresRail().map((k, i) => [k, i]));
    const byLeague = new Map();
    for (const e of games) byLeague.set(e.league, [...(byLeague.get(e.league) || []), e]);
    const order = { in: 0, pre: 1, post: 2 };
    const groups = [...byLeague].sort(([a], [b]) => (place.get(a) ?? 999) - (place.get(b) ?? 999));
    const group = ([k, rows]) => {
      rows.sort((a, b) => order[a.status.state] - order[b.status.state] || a.start.localeCompare(b.start));
      // The league's head: its mark and short name (TPBL's whole name cut at 320), how many, a tap to its page that day.
      const sh = kitUI.sectionHead(shortLeague(k), { more: t('gamesN', { n: rows.length }), onMore: () => openScores(k, date) });
      sh.prepend(leagueMark(k));
      return el('section', { class: 'q-section all-league', 'data-league': k }, [sh, el('div', { class: 'q-card list' }, rows.slice(0, ALL_ROWS).map(e => eventRow(e, { league: false, day: false }))), rows.length > ALL_ROWS ? goBar(L({ zh: `還有 ${rows.length - ALL_ROWS} 場`, en: `${rows.length - ALL_ROWS} more` }), () => openScores(k, date), 'show-more') : null]);
    };
    const on = games.filter(e => e.status.state === 'in' && !e.status.void).length;
    line = [dayLabel(date), games.length || !unread ? t('gamesN', { n: games.length }) : '', on ? L({ zh: `${on} 場進行中`, en: `${on} live` }) : ''].filter(Boolean).join(' · ');
    // The hero: the day's biggest game, whatever its league and whoever looks (lib/headline.mjs), its
    // reason said, still in its league's list below (Jay 12-22); none on a day no game stands out
    // (Jay 12-28). Its place held while a league's first table is read, so nothing under it moves, TABLE_HOLD_MS at most.
    const tables = state.home.tables;
    const top = headline(games, { tables, onTv });
    const best = top?.event;
    const waits = tabled.filter(k => tablesReading.has(k) && !tablesFailed.has(k) && !Object.keys(tables[k] || {}).length).map(k => tablesAt[k] + TABLE_HOLD_MS - Date.now());
    const held = Math.max(0, ...waits);
    clearTimeout(headlineTimer);
    if (held) headlineTimer = setTimeout(() => allShown(date) && renderScores(), held);
    const hero = held
      ? el('div', { class: 'q-skel sp-hero-wait', 'aria-hidden': 'true' })
      : best
        ? look.paintHero(heroGame(best, { eyebrow: best.status.state === 'in' || onAir(best) ? '' : L({ zh: '焦點賽事', en: 'Game of the day' }), why: headlineWords(top, sidesOf(best), { tables, lang: locale }), ...ownMark(best), onOpen: openEvent }), best)
        : null;
    list = el('div', { class: 'all-day' }, [
      // (A wide screen: the hero heading the first column, the leagues beside and under it, each a card of its games.)
      games.length
        ? balanced([hero, ...groups.map(group)], g => (g === hero ? 5 : 1.6 + g.querySelectorAll('.event-row').length + (g.querySelector('.show-more') ? 0.5 : 0)))
        : unread
          ? kitUI.empty({ title: L({ zh: '這天的賽程還讀不到', en: "Couldn't read this day yet" }), body: t('retrySoon') })
          : empty(t('noGames'))
    ]);
  }
  const head = pageHead(L({ zh: '全部賽事', en: 'All games' }), null, line);
  head.dataset.all = date;
  const parts = [head, leagueRail(scoresRail()), strip, list];
  // The same day drawn again (a score changed, another league read): in place.
  if (box.firstChild?.dataset?.all === date && box.childNodes.length === parts.length) return parts.forEach((n, i) => morph(box.childNodes[i], n));
  put(box, ...parts);
  centerChosen(box);
}

// ELTA's four 體育台; MAX's channels carry the English feed. Its pick is a
// game there with its own commentators: a 體育台 can carry a game in 原音
// too, not its pick (Brighton v Palace on 愛爾達2台 in 原音 while Leeds v
// Man United had ELTA's commentary on 愛爾達1台, 2026-10-18).
const MAIN_CHANNELS = new Set([101, 105, 110, 115]);
// (A channel guessed past ELTA's list is no pick of ELTA's.)
const onMain = e => channelsOf(e).some(c => !c.guess && MAIN_CHANNELS.has(c.ch) && !['en', 'data', 'cam'].includes(c.audio));
// The broadcaster's pick: a game on a main channel while another of its
// league, starting within the hour, is on TV only on MAX. (One game on
// alone isn't a pick: there was nothing to choose from.)
const featuredIn = list => e => onMain(e) && list.some(o => o !== e && o.id !== e.id && o.league === e.league && Math.abs(Date.parse(o.start) - Date.parse(e.start)) < 3_600_000 && onTv(o) && !onMain(o));
// The day's shape kept up while the open day is still being made out, for
// up to `ms` from when it was first drawn (then what there is): false while
// it holds (the shape drawn, a redraw set for the end of the wait).
function holdDay(box, ms) {
  const h = state.home;
  const now = Date.now();
  if (h.gate?.day !== h.date) h.gate = { day: h.date, since: now };
  const left = h.gate.since + ms - now;
  if (left <= 0) return true;
  clearTimeout(h.gate.timer);
  h.gate.timer = setTimeout(() => state.tab === 'home' && state.home.date === h.gate.day && renderHome(), left);
  put(box, homeBar(), homeFilters(), box.querySelector(':scope > .live-shape') || liveShape());
  centerChosen(box);
  return false;
}
// The days either side of the open one read while it's looked at (theirs
// and the other leagues'), so a swipe lands on a day already in (Jay
// 2026-11-03: a day with nothing on kept loading; NBA's later days slow).
let aroundTimer = 0;
function readAround(date) {
  clearTimeout(aroundTimer);
  aroundTimer = setTimeout(() => {
    if (state.tab !== 'home' || state.home.date !== date || netState() !== 'online' || document.hidden) return;
    for (const d of [addDays(date, 1), addDays(date, -1)]) {
      const slot = state.days.get(d);
      // (A light day's games over: their box scores too, for its cards, once the day is read.)
      if (!slot?.at && !slot?.loading) Promise.resolve(loadDay(d)).then(() => readDayBoxes(d)).catch(() => {});
      else readDayBoxes(d);
      const read = state.days.get(d);
      if (read && !read.othersAt && !read.othersLoading) loadOthers(d);
    }
  }, 800);
}
// 推薦 in every list: a game is a pick when 首頁 picked it for its day (a
// day 首頁 hasn't drawn: the same plan worked out from the day's games of
// theirs on TV). Not "followed": every game of a followed league is theirs.
const homePicks = new Map();
const pickMemo = new Map();
// A day's read for its picks: 'asking', then 'done' (read or failed: never waited on again).
const pickAsked = new Map();
// A day's 推薦 known (its day read as 首頁 reads it), or no picks to wait
// for (a day gone by, or past the two weeks picked). Not yet: read now, and
// 賽事 drawn again once it is. 賽事 shows a day's games only once this
// holds, never the rows first and their 推薦 popping in after (Jay 11-21:
// "everything should be ready when you show it").
function picksReady(d) {
  if (d < today() || d > addDays(today(), 14) || homePicks.has(d) || state.days.get(d)?.at || pickAsked.get(d) === 'done') return true;
  if (!pickAsked.has(d)) {
    pickAsked.set(d, 'asking');
    Promise.resolve(loadDay(d))
      .catch(() => {})
      .then(() => (pickAsked.set(d, 'done'), state.tab === 'matches' && renderScores()));
  }
  return false;
}
function isPickEvent(e) {
  const d = localDate(e.start);
  const key = `${e.league}:${e.id}`;
  // A day gone by: its picks as they were, or none.
  if (d < today()) return pastPick(e);
  if (homePicks.has(d)) return homePicks.get(d).has(key);
  const slot = state.days.get(d);
  picksReady(d);
  // A game of theirs (a team, a player, the game itself) on TV here is
  // always in the day's plan (dayPlan's keep): lit at once, before that day
  // is read or 首頁 has drawn it (Jay 2026-11-04: 勇士 v 火箭 in 賽事 went
  // grey only after its day was opened on 首頁, or came in grey later).
  // (Today and on, as the plan has them: one still to come or on, not over or called off.)
  if (ownGame(e) && !practice(e) && (isFollowedGame(e) || onTv(e)) && (d < today() || (e.status?.state !== 'post' && !e.status?.void))) return true;
  if (!slot?.events?.length) return false;
  const memo = `${state.prefs.services.join()}|${d}|${slot.at}|${slot.events.length}|${state.prefs.fill ? `f${slot.others?.length || 0}` : ''}|${Object.values(state.home.tables).filter(x => Object.keys(x).length).length}`;
  if (!pickMemo.has(memo)) {
    const own = new Set([...followedLeagues(), ...state.prefs.follows.map(f => f.league)]);
    const mine = filtered(slot.events.filter(x => !practice(x) && (own.has(x.league) || isFollowedGame(x)) && (isFollowedGame(x) || onTv(x))));
    const pool = state.prefs.fill ? [...mine, ...(slot.others || []).filter(x => !practice(x) && onTv(x))] : mine;
    const pctx = pickContext(slot);
    pickMemo.set(memo, new Set(dayPlan(pool.filter(e => !nightOnly(e)), pctx, { n: 6, also: 0, keep: ownGame, only: isFollowedEvent, fill: state.prefs.fill ? e => worth(e, pctx) : null }).plan.map(x => `${x.event.league}:${x.event.id}`)));
  }
  return pickMemo.get(memo).has(key);
}
ctx.isPickEvent = isPickEvent;
ctx.isFollowedEvent = e => isFollowedEvent(e);
// What a day not drawn yet still waits for: a league of theirs unread, or
// 填滿空檔's games (every other league's) still being read. (One of the
// others unread doesn't hold it: it held the whole page 6 s for a league
// whose games are seldom a filled one.) Once drawn, a day never drops back
// to its shape (a live read that misses a league).
const dayWaits = slot => !slot?.drawn && (slot?.partial > 0 || (state.prefs.fill && state.home.filter !== 'teams' && !slot?.othersAt));
// A game the person follows by name (a team, a player, the game itself):
// always among 我的比賽, its hour taken (not a league's chosen game, which
// competes for its hour like any other).
const ownGame = e => isFollowedEvent(e, { chosen: false });
// 首頁's sections on a wide screen (ui.js tabBoard): the lead game beside what's
// theirs on now or the day's list and my teams, more games under the lead;
// what's over and the week ahead in cards across the page under them. No lead
// game: the day's list in the wide part, the rest beside it. Upright: the day
// on the left, the teams and the rest on the right.
function homeLayout([note, hero, live, past, week, empty, spin, mine], [later, more, teams, ended]) {
  const isList = x => x?.classList?.contains('q-section');
  const list = isList(mine) ? mine : null;
  const say = [note, empty, spin, list ? null : mine].filter(Boolean);
  const lists = [list, past, week, ended].filter(Boolean);
  const lead = hero || (live && lists.length ? live : null);
  const beside = lead ? (hero && live) || lists.shift() || null : null;
  // (The lead, what's beside it and my teams at the top, the lists under all three: every column ends together.)
  const top = beside && [[lead, more], [beside], [teams, later]].map(c => c.filter(Boolean)).filter(c => c.length);
  const wide = beside
    ? [{ span: top.length, parts: say, cols: top, foot: lists }]
    : [{ span: 2, parts: [...say, lead, lists.shift()] }, [teams, later, more, ...lists]];
  const left = [note, hero, live, list || mine, past, week, empty, spin];
  const right = [later, teams, more, ended];
  return tabBoard($('panel-home'), wide, left.some(Boolean) && right.some(Boolean) ? [left, right] : [[...left, ...right].filter(Boolean).slice(0, 1), [...left, ...right].filter(Boolean).slice(1)]);
}
// Behind the loading screen, the day's reads landing close together draw
// 首頁 once, not once each (13 drawings before it was up, ~80 ms each on a
// slow phone, 11-18): the first at once, the rest at most every 200 ms.
// (Not drawn yet is not settled: the opening waits for the drawing.)
const HOME_GAP = 200;
let homeDrawnAt = 0;
let homeLater = 0;
function homeHeld() {
  clearTimeout(homeLater);
  homeLater = 0;
  const wait = $('loading').hidden ? 0 : homeDrawnAt + HOME_GAP - performance.now();
  if (wait > 0) {
    state.home.settled = false;
    homeLater = setTimeout(() => ((homeLater = 0), state.tab === 'home' && renderHome()), wait);
    return true;
  }
  homeDrawnAt = performance.now();
  return false;
}
function renderHome() {
  if (homeHeld()) return;
  const box = $('panel-home');
  const h = state.home;
  const slot = state.days.get(h.date);
  h.settled = false;
  // (On today: the day it was, so a day turned under it moves on to the new one, turnHomeDay.)
  if (h.date === today()) h.todayWas = h.date;
  // The picks are only games on TV here: none until the lists saying which
  // are in (onTvChange repaints then). The day is read again only when it
  // needs it: never for the TV lists alone, or loadDay's repaint calls
  // straight back here and the page locks up.
  const unread = !slot?.at || (slot.leagues !== leaguesKey() && !slot.stale);
  // (A day none of whose leagues answered, opened again: read again now, not at the next retry.)
  const lost = slot?.at && !slot.loading && slot.partial > 0 && !slot.events.length;
  if (unread || lost || !tvReady()) {
    if ((unread || lost) && !slot?.loading) loadDay(h.date);
    // (The other leagues alongside theirs: a day with nothing of theirs
    // needs them, and reading them only after theirs made it two reads long.)
    const read = state.days.get(h.date);
    if (read && !read.othersAt && !read.othersLoading && h.filter === 'all') loadOthers(h.date);
    // The day's shape while it's read (never the page dropped to a spinner and grown back).
    // (The first run's picker stays over it: a sport picked had read its day and the picker
    // vanished under the finger for half a second, 11-19.)
    const picking = h.picking || (state.prefsLoaded && !state.prefs.leagues.length);
    put(box, homeBar(), homeFilters(), picking ? sportPicker() : null, box.querySelector(':scope > .live-shape') || liveShape());
    centerChosen(box);
    return;
  }
  const now = Date.now();
  let past = h.date < today();
  const pctx = pickContext(slot, now);

  // The picks of a list: the plan and the rest (a past day ranked as it
  // stood before, shown with the real results).
  // (`any`: a day with nothing of theirs, the others ranked on their own: every game may be a pick.)
  const rank = (list, also = 999, ctx = pctx, before = past, any = false) => {
    // (Only their own games are 我的比賽; with 填滿空檔 on, the free hours
    // take the game of any sport worth most then.)
    // (Filling keeps the quiet hours as their leagues do: never the small hours, Jay 2026-11-04.)
    const fill = state.prefs.fill;
    const { plan, also: awake } = dayPlan(list.filter(e => !nightOnly(e)), ctx, { n: 6, also: 999, asStood: before, keep: ownGame, only: any ? null : isFollowedEvent, fill: fill ? e => worth(e, ctx) : null });
    // The small hours' big games: with the rest, by their score.
    const { also: night } = dayPlan(list.filter(nightOnly), ctx, { n: 0, also: 999, asStood: before });
    const rest = [...awake, ...night].sort((x, y) => y.score - x.score);
    // (A day gone by: its picks as the record has them, nothing worked out again.)
    if (past && before) {
      const all = [...plan, ...rest];
      return [all.filter(x => pastPick(x.event)).sort((x, y) => Date.parse(x.event.start) - Date.parse(y.event.start)), all.filter(x => !pastPick(x.event)).slice(0, also)];
    }
    return [plan, rest.slice(0, also)];
  };
  // Only what's on TV in Taiwan is recommended (賽事 has every game), a game
  // over too: a result is among the picks only if it was on. Only where it
  // can't be known (before the days ELTA's list reaches) is any result kept.
  // A match followed on its own shows whether or not it's on TV here: the person asked for it.
  // (ELTA's list unread: every game of theirs, not none; tvUnread.)
  const shown = e => !practice(e) && (isFollowedGame(e) || onTv(e) || ((e.status.state === 'post' || past || tvUnread()) && !tvKnown(e)));
  // A league read only for a followed match in it (pickLeagues) gives that
  // match, not its other games: one New England v Miami followed isn't MLS
  // followed (the owner, 2026-11-01: every MLS game came up in 推薦).
  const own = new Set([...followedLeagues(), ...state.prefs.follows.map(f => f.league)]);
  const mine = slot.events.filter(e => shown(e) && (own.has(e.league) || isFollowedGame(e)));
  // What the reads left unknown (the day's leagues, the others', ELTA's
  // list): while any is, the day is never said to have nothing on.
  const gap = dayUnknown([slot], tvUnread());
  // Nothing of theirs and part of the day unread (a league, ELTA's list): the
  // day's shape while it's read again, up to 6 s, never a note about it
  // (Jay 2026-11-03: a day with nothing on kept loading, then an ugly message).
  if (gap && !past && h.filter === 'all' && !h.picking && !mine.length && !holdDay(box, 6_000)) return;
  // Today with every one of its games over: shown as any day gone by (its
  // picks as they stood, the results in them, 今天 · 已結束的推薦 and how
  // many, 更多推薦), not as a day still going with an ended corner.
  let todayOver = h.date === today() && mine.length > 0 && mine.every(e => e.status.state === 'post' || e.status.void) && !slot.stale && !slot.loading;
  // 填滿空檔: every sport's games can fill a free hour (the others read alongside).
  // (Only games on TV here, and only around games of theirs: with none of theirs the day is the
  // others' best, the same big card 填滿空檔 off gives, Jay 11-27: one filled game sat alone, small.)
  const fillPool = () => (state.prefs.fill && h.filter !== 'teams' && rank(filtered(mine), 1, pctx, past)[0].length ? filtered((slot.others || []).filter(shown).filter(onTv)) : []);
  if (state.prefs.fill && !slot.othersAt && !slot.othersLoading) loadOthers(h.date);
  // A day's first drawing waits in its shape (up to 6 s) for what its list
  // is made of, so no game pops in among the ones drawn and pushes them down
  // (Jay 2026-11-04: "the games often jump in"): every league of theirs (one
  // unread is asked again in 4 s; the filled games stood alone till then),
  // and with 填滿空檔 on, the others' too (read alongside: they came after).
  if (dayWaits(slot) && !h.picking && !holdDay(box, 6_000)) return;
  // A game 填滿空檔 put in today's plan is theirs like any other: while one is
  // still to come or on, today isn't over (Jay 11-14: it opened on tomorrow
  // while the filled-in games were still to play).
  if (todayOver && state.prefs.fill && rank([...filtered(mine), ...fillPool()], 0, pctx, false)[0].length) todayOver = false;
  if (todayOver) past = true;
  let [planList, more] = rank([...filtered(mine), ...fillPool()]);
  // Nothing of theirs on: the best of the rest.
  // Opened on a day with nothing of theirs, or with all of it over: the
  // next day they have games (only on a fresh read: a saved or half-read
  // day can't say there's none). 今天 on the strip still shows today's.
  // (A followed team playing now, on TV here or not, keeps 首頁 on today: it jumped to tomorrow
  // while the Lakers were on, and their game showed nowhere on 首頁, 11-12.)
  // (Nor while today still has what that next day would be picked for, a game
  // of their sport on TV here: lib/strip.mjs tvDayHas.)
  const nothingToday = !planList.length && !mine.some(e => e.status.state === 'in' || e.status.state === 'post') && !followedOnNow() && !(h.date === today() && pickDayHas(h.date, { left: true }));
  // (Only their own leagues and ELTA's list need to be in for it: one of the
  // other leagues unread kept it waiting for a retry, 4 s and more.)
  if ((nothingToday || todayOver) && h.filter === 'all' && h.autoDay && h.date === today() && state.prefs.leagues.length && !slot.stale && !slot.loading && !(slot.partial > 0) && !tvUnread()) {
    h.autoDay = false;
    h.jumping = true;
    let went = false;
    const go = d => {
      if (went) return;
      went = true;
      h.jumping = false;
      if (d) saveJump(d);
      if (d && state.home.date === today()) {
        state.home.date = d;
        stripRange.recenter = true;
        if (state.tab === 'home') renderHome();
      }
    };
    // Worked out already today (kept, and read at the open alongside today's): at once
    // (once this drawing's done).
    const kept = savedJump();
    if (kept) Promise.resolve().then(() => go(kept));
    else {
      // The next day any of their leagues plays (each one's small list of
      // game days): with a game of theirs on TV in the day's hours, it's that
      // day. Only a day without one has the seasons read to find the next on
      // TV here: read alongside, every followed league's season (about 540 KB
      // on a first open) held the day's own reads back for 10 s on a slow
      // link, and the picks jumped to it after the loading screen had lifted.
      const guess = nextLeagueDay();
      const seasons = () => nextPickDay().then(go);
      if (guess) (state.days.get(guess)?.at ? Promise.resolve() : loadDay(guess)).then(() => (pickDayHas(guess) ? go(guess) : seasons()), seasons);
      else seasons();
    }
  }
  let fallback = false;
  let finding = false;
  if (!planList.length && h.filter === 'all') {
    if (!slot.othersAt) {
      finding = true;
      loadOthers(h.date);
      // Nothing of theirs that day, the others still coming: the day's shape
      // for up to 3 s, then what there is (never 沒有轉播 said and the others'
      // games popping in under it a moment later, Jay 2026-11-03).
      if (!past && !h.picking && !holdDay(box, 3_000)) return;
    } else {
      // Worth watching on its own: the stakes and the sides, not the person's sport order
      // (their own small hours' big games kept first among the rest).
      const night = more;
      // (Every one may be a pick: with `only` theirs, the plan of others came back empty and 首頁 said
      // 這天沒有轉播 over the NBA on 愛爾達, 11-12.)
      [planList, more] = rank(slot.others.filter(shown), 12, { ...pctx, sports: [], leagues: [] }, past, true);
      more = [...night, ...more];
      fallback = true;
    }
  }
  // (Today over is shown as a past day: no live strip, no ended corner.)
  const isToday = h.date === today() && !todayOver;
  // Today's picks that have ended (the picks only look ahead): the day
  // ranked as it stood before, as on a past day, and what of it was on
  // show (the plan and the first of the rest) that's over now, or called
  // off (延期: still there, said so, not gone without a word).
  // (Theirs as it stood is also what their picks' finals are said for.)
  const ownWas = isToday ? rank(filtered(mine), 999, pctx, true) : [[], []];
  const [wasPlan] = isToday ? (fallback && !filtered(mine).some(e => e.status.state === 'post') ? rank(slot.others.filter(shown), 12, { ...pctx, sports: [], leagues: [] }, true, true) : ownWas) : [[], []];
  // Today's that ended: the games of theirs over (or called off), by the
  // clock, never ranked again (the tables move with each result, and a
  // ranking redone put another game in a pick's place). Only their own, and
  // with 填滿空檔 on the games filled in as the day stood (lib/home-shown.mjs):
  // never the others' results (six small-hours 歐冠 games, Jay 2026-11-04).
  const endedOf = list => list.filter(e => e.status.state === 'post' || e.status.void).sort((x, y) => Date.parse(x.start) - Date.parse(y.start));
  const filledStood = state.prefs.fill && h.filter !== 'teams' ? new Set(rank([...filtered(mine), ...fillPool()], 999, pctx, true)[0].filter(x => x.filled).map(x => `${x.event.league}:${x.event.id}`)) : new Set();
  // (A league they follow: every one of its games on TV here is theirs once over, not only the
  // one or two its plan chose; Jay 2026-11-09, MLS followed: 已結束 showed 2 of the day's 15.)
  const dayGames = homeGames([...filtered(mine), ...fillPool()], { followed: e => isFollowedEvent(e) || own.has(e.league), filled: filledStood });
  // (Videos are looked ahead only for the games the plan had: a followed league's whole day is looked up on its page.)
  const planGames = homeGames([...filtered(mine), ...fillPool()], { followed: e => isFollowedEvent(e), filled: filledStood });
  const endedGames = isToday ? endedOf(dayGames.own) : [];
  const endedFilled = isToday ? endedOf(dayGames.filled) : [];
  // A light day's games over are drawn as cards with who led each side: their
  // box scores read before the day's first drawing (its shape held meanwhile,
  // 3 s at most), so the cards come whole (Jay 2026-11-05). Only while the
  // day's shape is up anyway (the day itself was being read, or the loading
  // screen): a day that's in is drawn at once, never its shape swapped in
  // mid-slide for a swipe (Jay 2026-11-05: "look like it's flickering").
  const boxGames = dayGames.own.length <= 3 ? (past ? dayGames.own : endedGames).filter(boxCard) : [];
  boxGames.forEach(readBox);
  const shapeUp = Boolean(box.querySelector(':scope > .live-shape')) || !$('loading').hidden;
  if (!slot.drawn && !h.picking && shapeUp && boxGames.some(e => homeBest.get(boxKey(e)) === null) && !holdDay(box, 3_000)) return;
  // 正在進行: today's games on now, first on 首頁 (theirs; with none of
  // theirs on, the best of everything on now), ranked like the picks, and
  // taken out of the lists below so no game shows twice.
  const onNow = list => list.filter(e => onAir(e));
  const keyOf = x => `${x.league}:${x.id}`;
  const planKeys = new Set(isToday ? (fallback ? wasPlan : ownWas[0]).map(x => keyOf(x.event)) : []);
  const isPick = x => planKeys.has(keyOf(x.event));
  homePicks.set(h.date, new Set([...planKeys, ...planList.map(x => keyOf(x.event))]));
  let liveItems = isToday ? rankOnNow(onNow(filtered(mine)), pctx, planKeys) : [];
  const liveMine = liveItems.length > 0;
  // (Never a game of a league read only for a followed match in it: one New
  // England v Miami followed put Atlanta v Toronto at the top, Jay 2026-11-03.)
  // (With 填滿空檔 off, nothing of the others: 首頁 is theirs alone, Jay 2026-11-04.)
  if (isToday && !liveItems.length && h.filter === 'all' && state.prefs.fill) liveItems = rankOnNow(onNow(dayAll(slot).filter(e => !practice(e) && onTv(e) && !matchOnly(e, own, keptGames(state.prefs.games)))), { ...pctx, sports: [], leagues: [] }, planKeys).filter(x => x.score >= 0.3);
  const allLive = isToday ? onNow(dayAll(slot)).filter(onTv).length : 0;
  // (Videos are looked up ahead only for the games over that 首頁 shows, theirs and the ones
  // 填滿空檔 put in: every league's games on the day had a phone search YouTube through the
  // proxy 80 times, one request each, on an open after a night of European cups, 2026-11-06.
  // Any other game's comes with the pack, built every hour, or is looked up when its page
  // opens: its row says 搜尋精華影片 meanwhile, the same size, and works as a link.)
  if (slot?.at) prefetchVideos([...planGames.own, ...planGames.filled]);
  // Today's picks on now first, each marked ★ 推薦, then the rest of theirs,
  // ranked. The picks as the plan has them (picks.mjs: games that don't
  // clash, a little overlap allowed, so two can be on at once), not every
  // list a day's finals are told for (three at once read as no plan at all,
  // the owner 2026-10-18): the day's plan as it stood (ranked with the games
  // already on: the picks only look ahead).
  const liveShown = liveItems.slice(0, liveMine ? 5 : 3);
  const liveKeys = new Set(liveShown.map(x => `${x.event.league}:${x.event.id}`));
  planList = planList.filter(x => !liveKeys.has(`${x.event.league}:${x.event.id}`));
  more = more.filter(x => !liveKeys.has(`${x.event.league}:${x.event.id}`));
  // The game to lead with: the best on now, else a followed team's next, else the first pick.
  const heroItem = past || h.picking ? null : liveShown[0] || planList.find(x => isFollowedEvent(x.event) && !x.event.status.void) || planList.find(x => !x.filled && !x.event.status.void) || null;
  const heroKey = heroItem ? keyOf(heroItem.event) : '';
  const liveRest = liveShown.filter(x => x !== heroItem);
  planList = planList.filter(x => x !== heroItem);
  more = more.filter(x => keyOf(x.event) !== heroKey);
  let hero = heroItem ? look.paintHero(heroGame(heroItem.event, { ...ownMark(heroItem.event, fallback || isPick(heroItem)), onOpen: openEvent }), heroItem.event) : null;
  // The hero led with from the plan is today's first pick (its start notice, what the picks learn from).
  const heroPick = heroItem && !liveShown.includes(heroItem) ? [heroItem] : [];
  // The rest on now: a row each with 觀看; every game on is 轉播's.
  const liveBlock = liveRest.length
    ? section(t('liveNow'), el('div', { class: 'q-card list' }, liveRest.map(x => withWatch(eventRow(x.event), x.event))), {
        cls: 'live-now',
        action: allLive > liveShown.length ? moreButton(t('allN', { n: allLive }), () => showTab('live')) : null
      })
    : null;
  const hasFollows = state.prefs.leagues.length > 0;
  // A first pick keeps the picker up for the next ones (in order), until 完成.
  if (!hasFollows && state.prefsLoaded) h.picking = true;
  // Everything the picks lean on is in: the day read fresh, the tables,
  // the followed teams, and no search for other games or days going on.
  // (Today with nothing of theirs left, the move to their next day still to
  // come: not settled, so the loading screen never lifts on today's ended
  // games and then jumps to that day under the person's eyes.)
  const mayJump = (nothingToday || todayOver) && h.filter === 'all' && h.autoDay && h.date === today() && state.prefs.leagues.length > 0;
  h.settled = !slot.stale && !slot.loading && !finding && !h.jumping && !mayJump && !h.tablesPending && ![...h.teams.values()].includes(null);
  // (A league of theirs that didn't answer: the loading screen reads it again before it lifts.)
  h.partial = slot.partial > 0;
  // The best of the rest, by the clock (by score, a 02:45 sat above a 00:00): 稍後's 全部.
  const byStart = (x, y) => Date.parse(x.event.start) - Date.parse(y.event.start);
  // 更多賽事 is their own leagues' other games only: never the other sports'
  // games 填滿空檔 or a day with nothing of theirs read in (Jay 2026-11-04:
  // "flooded with filled in schedule games, most of them aren't my following").
  const moreAll = more.filter(x => own.has(x.event.league) || isFollowedGame(x.event)).sort(byStart);
  // Today's picks (the 今日推薦 list, not 更多推薦 or the others when none are
  // yours), for their start notices: kept when the list settles, and the
  // Worker's list sent again when they change. Their finals are said for the
  // day's picks as they stood too: one on now (正在進行, or about to start)
  // has left the list, or never was on it when the app opened.
  if (isToday && h.filter === 'all' && h.settled) {
    const picks = fallback ? [] : [...heroPick, ...planList].map(x => x.event);
    const sig = [...picks, ...ownWas[0].map(x => x.event)].map(e => `${e.league}:${e.id}:${e.start}`).join('|');
    if (sig !== state.todayPicksSig) {
      state.todayPicks = picks;
      state.todayPicksSig = sig;
      notePicked([...picks, ...ownWas[0].map(x => x.event)]);
      feedback?.shown('match', picks.map(pickItem));
      clearTimeout(pushTimer);
      pushTimer = setTimeout(syncPush, 1500);
    }
  }
  // Another day's rows: their time alone (the head says the day).
  const rowDay = { day: h.date === today() };
  // 已結束 is all their own games (as 我的比賽 is): no row lit grey or marked
  // ★ 推薦 in it, a busy day's list or a light day's cards alike (Jay 2026-11-05:
  // 10/31's four games, "only this page is marked all grey weird").
  const endedRow = { ...rowDay, mark: false };
  // Nothing of theirs: a quiet card saying why, and the way to every game.
  const note = (title, sub, go = true) => el('div', { class: 'home-note' }, [title ? el('strong', { text: title }) : null, sub ? el('p', { text: sub }) : null, go ? fullSchedule() : null]);
  // A day gone by: only theirs, the games of their own leagues (what the
  // day showed them), not every league's (the others' ten German and
  // Italian games were there too). Under the sport chosen; by the clock.
  const pastGames = past ? dayGames.own : [];
  const pastFilled = past ? dayGames.filled : [];
  // A light day (three games of theirs or fewer, a weekday's one or two,
  // Jay 2026-10-23): each game over as a card with who led each side; a
  // busy day stays a plain list. Only the day's own games.
  const light = dayGames.own.length <= 3;
  // Games 填滿空檔 filled in, over: the same quiet line as before they started, with the score.
  // (Over, a result like any other: the two sides and their scores, a row each, never the quiet one-line
  // form spread across the card with the score off at its end; Jay 2026-11-09.)
  const filledOver = list => (list.length ? el('div', { class: 'q-card list filled-over' }, list.map(e => eventRow(e, endedRow))) : null);
  // 已結束 in two groups when it has both (Jay 2026-11-10: "you used to categorize them by if you
  // recommended that game for me"): 推薦給你, the games the day's plan chose for them (a followed
  // team's, a league's chosen game, a race session) and the ones 填滿空檔 put in, then 其他比賽, the
  // rest of their leagues' games (every one since 11-09). Each group's rows stay unmarked (the head
  // says it; the grey ★ rows read "weird", 11-05); one group alone has no head.
  const gameKey = e => `${e.league}:${e.id}:${e.sessionKey || ''}`;
  const pickedKeys = new Set(planGames.own.map(gameKey));
  // (Split: the picks and the rest; grouped only when both are there.)
  const endedSplit = (own, fill) => {
    const picked = own.filter(e => pickedKeys.has(gameKey(e)));
    const others = own.filter(e => !pickedKeys.has(gameKey(e)));
    return { picked, others, grouped: (picked.length > 0 || fill.length > 0) && others.length > 0 };
  };
  const endedHead = text => el('h3', { class: 'q-list-head ended-head', text });
  // rowsOf draws the picks (or the one list), restOf the rest (a busy day's, 30 at a time); tail under the rest.
  const endedBody = (own, fill, rowsOf, { rest: restOf = rowsOf, tail = null } = {}) => {
    const { picked, others, grouped } = endedSplit(own, fill);
    if (!grouped) {
      const one = [own.length ? restOf(own) : null, tail, filledOver(fill)].filter(Boolean);
      return one.length === 1 ? one[0] : el('div', { class: 'ended-both' }, one);
    }
    return el('div', { class: 'ended-both ended-groups' }, [endedHead(t('endedPicked')), picked.length ? rowsOf(picked) : null, filledOver(fill), endedHead(t('endedOthers')), restOf(others), tail].filter(Boolean));
  };
  function pastDay() {
    const games = pastGames;
    const count = { action: el('span', { class: 'q-tag', text: t('gamesN', { n: games.length + pastFilled.length }) }) };
    if (light && (games.length || pastFilled.length)) return section(t('pastEvents'), endedBody(games, pastFilled, g => recapList(g, endedRow)), count);
    const title = t('pastEvents');
    if (!games.length && !pastFilled.length) return section(title, note('', gap === 'leagues' ? t('someUnread') : hasFollows ? t('noMineDay') : t('noFollowsYet')));
    // (A busy day: the picks whole, the rest of their leagues' games 30 at a time.)
    const { others, grouped } = endedSplit(games, pastFilled);
    const cut = grouped ? others : games;
    const tail = cut.length > h.shown ? moreToggle({ more: `${t('showMore')} (${cut.length - h.shown})`, less: null, cls: 'show-more', onToggle: () => ((h.shown += 30), renderHome()) }) : null;
    const rows = list => el('div', { class: 'q-card list' }, list.map(e => eventRow(e, endedRow)));
    return section(title, endedBody(games, pastFilled, rows, { rest: list => rows(list.slice(0, h.shown)), tail }), count);
  }
  // Shelves under the picks (each game once: the hero and 正在進行 first, then
  // 我的球隊, the picks, 今晚, the ended): my teams' games still to come, the
  // rest of the day's picks, my leagues, my teams' places in them.
  // (Today over is still today: what's next of theirs, their leagues and places stay;
  // a light day gone by keeps their leagues and places under its few games.)
  const gone = past && !todayOver && !light;
  const seenKeys = new Set([heroKey, ...liveRest.map(x => keyOf(x.event))]);
  // (A followed team's next game from its own schedule, whatever day is open, and the open day's.)
  const nextOf = f => (state.home.teams.get(`${f.league}:${f.id}`) || []).map(freshGame).filter(e => e.status?.state === 'pre' && !e.status.void && Date.parse(e.start) > now).sort((x, y) => Date.parse(x.start) - Date.parse(y.start))[0];
  // (A followed team's game on now, on TV here or not: 我的球隊 and the lead card said 下一場 11/16
  // while the Lakers were playing, as 追蹤 already showed, 11-12.)
  const onNowOf = f => (state.home.teams.get(`${f.league}:${f.id}`) || []).map(freshGame).find(e => e.status?.state === 'in' && !e.status.void) || null;
  const nextKeys = new Set();
  const mineNext = past || h.picking || !hasFollows
    ? []
    : followedTeams().map(nextOf).filter(Boolean)
        .filter(e => localDate(e.start) > h.date && !seenKeys.has(keyOf(e)) && !nextKeys.has(keyOf(e)) && nextKeys.add(keyOf(e)))
        .sort((x, y) => Date.parse(x.start) - Date.parse(y.start))
        .slice(0, 6);
  // 我的比賽 is the day's plan, one list: the games they follow first, then
  // the best of the rest in the hours left free (Jay 2026-11-03: "推薦 and
  // 我的比賽 are the same thing"; "you can't catch two"). Their teams' next
  // games on later days follow under it.
  const planShown = planList.filter(x => !seenKeys.has(keyOf(x.event)));
  planShown.forEach(x => seenKeys.add(keyOf(x.event)));
  mineNext.forEach(e => seenKeys.add(keyOf(e)));
  // 下一場 is always theirs (Jay 2026-11-03): a day with only filled games
  // leads with their own next game, whatever day it is, never a filled one.
  const mineOn = !hero && hasFollows && isToday && !h.picking && !liveBlock ? followedTeams().map(onNowOf).find(e => e && !seenKeys.has(keyOf(e))) : null;
  if (mineOn) {
    seenKeys.add(keyOf(mineOn));
    hero = look.paintHero(heroGame(mineOn, { mine: true, onOpen: openEvent }), mineOn);
  }
  if (!hero && hasFollows && !past && !h.picking && !liveBlock) {
    const next = followedTeams()
      .flatMap(f => (state.home.teams.get(`${f.league}:${f.id}`) || []).map(freshGame))
      .filter(e => e.status?.state === 'pre' && !e.status.void && Date.parse(e.start) > now && localDate(e.start) >= h.date)
      .sort((x, y) => Date.parse(x.start) - Date.parse(y.start))[0];
    if (next) {
      const i = mineNext.findIndex(e => keyOf(e) === keyOf(next));
      if (i >= 0) mineNext.splice(i, 1);
      hero = look.paintHero(heroGame(next, { mine: true, eyebrow: L({ zh: `下一場 · ${dayLabel(localDate(next.start), { long: true })}`, en: `Next · ${dayLabel(localDate(next.start), { long: true })}` }), onOpen: openEvent }), next);
    }
  }
  // (A wide screen shows them as a grid, not a rail: six, then 全部.)
  const restShown = moreAll.filter(x => !seenKeys.has(keyOf(x.event))).slice(0, screenFit().wide ? 6 : 12);
  // (我的聯賽 lives on 追蹤 now, Jay 2026-11-10: "Remove「我的聯賽」from Home and move followed-league content to「追蹤」": myLeaguesCard.)
  // (Each team once: a followed player's team is often followed too.)
  const placeSeen = new Set();
  const placeRows = gone || h.picking ? [] : followedTeams().filter(f => state.home.tables[f.league]?.[f.id]?.pos && !f.athlete && !placeSeen.has(`${f.league}:${f.id}`) && placeSeen.add(`${f.league}:${f.id}`)).slice(0, 6);
  const placesShelf = placeRows.length
    ? section(
        L({ zh: '我的球隊排名', en: 'My teams in the table' }),
        el('div', { class: 'q-rowcard' }, placeRows.map(f => {
          const r = state.home.tables[f.league][f.id];
          return el('button', { class: 'q-ritem chevron', type: 'button', onclick: () => openTeam(f.league, f.id, f) }, [
            el('span', { class: 'suggest-tile' }, [logo(f.logo || fallbackLogo(f.league, { id: f.id, name: f.name }), f.name, 'sm')]),
            el('span', { class: 'q-ritem-text' }, [el('span', { class: 'q-ritem-title', text: shownName(f) }), el('small', { text: [shortLeague(f.league), r.group && !/\d{4}/.test(r.group) && r.group !== leagueName(f.league, locale) ? r.group : ''].filter(Boolean).join(' · ') })]),
            el('b', { class: 'q-ritem-value rank-pos num', text: L({ zh: `第 ${r.pos} 名`, en: `#${r.pos}` }) })
          ]);
        }))
      )
    : null;
  // A day of others' picks: they're 推薦, their own teams' later games 我的比賽
  // in a section of their own after them (the Lakers' 11/16 read under 推薦, 11-12).
  const splitMine = !past && fallback && planShown.length > 0 && mineNext.length > 0;
  // A day with nothing on TV at all (theirs and the others', any hour): never
  // said while a game of the small hours is listed under 更多賽事.
  const nothing = !past && !h.picking && fallback && !planList.length && !restShown.length && !endedGames.length && !hero && !liveBlock;
  // The kit's empty state for a day: what's so in one line (its reason under
  // it only past ELTA's list), and every game; a day still unread after its
  // wait (`says` null): that, and a tap to read it again.
  const dayEmpty = says =>
    says
      ? kitUI.empty({ icon: 'tv', title: says.title, body: says.body || '', action: { label: L({ zh: '看完整賽程', en: 'Every game' }), onTap: () => openAll(h.date) }, cls: 'home-empty' })
      : kitUI.empty({ icon: 'tv', title: L({ zh: '這天的賽程還讀不到', en: "Couldn't read this day yet" }), action: { label: L({ zh: '再試一次', en: 'Try again' }), onTap: () => ((h.gate = null), loadDay(h.date), loadOthers(h.date), renderHome()) }, cls: 'home-empty' });
  // (Theirs unread: never said to have nothing on.)
  const noMine = slot.partial > 0 ? L({ zh: '我的聯賽還讀不到', en: "My leagues couldn't be read yet" }) : hasFollows || !state.prefsLoaded ? t(isToday ? 'noMineToday' : 'noMineDay') : t('noFollowsYet');
  // 我的球隊: each team's place in its table and its next game, its own
  // colour as a thin mark (else the places to watch, as before).
  const teamsShelf =
    !gone && !h.picking && hasFollows
      ? (() => {
          const seen = new Set();
          const rows = followedTeams()
            .filter(f => !f.athlete && !seen.has(`${f.league}:${f.id}`) && seen.add(`${f.league}:${f.id}`))
            .slice(0, 6)
            .map(f => {
              const r = state.home.tables[f.league]?.[f.id];
              const sub = [shortLeague(f.league), r?.group && !/\d{4}/.test(r.group) && r.group !== leagueName(f.league, locale) ? shortGroup(r.group) : ''].filter(Boolean).join(' · ');
              const side = colorSide(f.league, f.id);
              return { f: { ...f, logo: f.logo || fallbackLogo(f.league, { id: f.id, name: f.name }), shown: shownName(f) }, pos: r?.pos || null, sub, next: (isToday && onNowOf(f)) || nextOf(f) || null, side };
            });
          return rows.length ? section(L({ zh: '我的球隊', en: 'My teams' }), look.teams(rows, f => openTeam(f.league, f.id, f))) : null;
        })()
      : null;
  // (Nothing of theirs: the line saying so leads, over the others' lead card it explains.)
  const othersNote = !past && !h.picking && !finding && fallback && (planList.length || heroPick.length) && !endedGames.length ? note(noMine, t('othersSub'), false) : null;
  put(
    box,
    homeBar(),
    homeFilters(),
    h.picking ? sportPicker() : null,
    // (A wide screen: the day's answer on the left, what's next of theirs on
    // the right; a phone keeps its one column, cols.)
    (kitUI.board && screenFit().wide && (screenFit().float || screenFit().side) ? homeLayout : cols)([
      othersNote,
      h.picking ? null : hero,
      h.picking ? null : liveBlock,
      // A day gone by: its games, every one, by the clock, as they ended (no
      // picks: ranked again on today's tables, yesterday's changed; the owner,
      // 2026-10-18). Theirs and the others on TV, under the sport chosen.
      past ? pastDay() : null,
      // Today's all over, on a computer: theirs on TV in the week ahead under
      // it, not the page empty under one or two results (Jay 11-14: "fill
      // empty space"). A phone has 我的球隊's next games right under it.
      todayOver && screenFit().wide ? weekBlock(weekByDay(myGames().filter(e => e.status.state === 'pre' && localDate(Date.parse(e.start)) > h.date).slice(0, 8))) : null,
      // (Nothing followed yet: the sport picker above already says so; no note under it.)
      // Nothing of theirs: the others' picks under a line that says so (the lead card one of them:
  // with a single pick the line went with it, 11-12);
      // nothing on at all, the kit's empty state (one line and the way to
      // every game; Jay 2026-11-03: the two-line card read ugly).
      past || h.picking || othersNote ? null : finding ? note(noMine, t('findingOthers'), false) : nothing ? dayEmpty(gap ? null : noTvTitle(h.date)) : null,
      !past && finding ? spinner() : null,
      past
        ? null
        : planShown.length || mineNext.length
          ? section(fallback && planShown.length ? t('picks') : t('myGames'), el('div', { class: 'q-card list pick-list' }, [...planShown.map(x => planRow(x, rowDay)), ...(splitMine ? [] : mineNext.map(e => eventRow(e)))]), { action: !restShown.length && moreAll.length ? moreButton(t('allN', { n: moreAll.length }), () => openMore(moreAll, rowDay)) : null })
          : finding || fallback || liveBlock || hero || h.picking || mineNext.length || restShown.length
            ? null
            : dayEmpty(gap ? null : h.filter === 'all' ? noTvTitle(h.date) : { title: t('noPicksMine') })
    ], [
      splitMine ? section(t('myGames'), el('div', { class: 'q-card list pick-list' }, mineNext.map(e => eventRow(e)))) : null,
      !past && restShown.length ? section(t('moreGames'), kitRail(restShown.map(x => x.event)), { action: moreAll.length > restShown.length ? moreButton(t('allN', { n: moreAll.length }), () => openMore(moreAll, rowDay)) : null }) : null,
      teamsShelf || placesShelf,
      endedGames.length || endedFilled.length ? section(t('pastEvents'), endedBody(endedGames, endedFilled, g => (light ? recapList(g, endedRow) : kitRail(g, endedRow))), { action: el('span', { class: 'q-tag', text: t('gamesN', { n: endedGames.length + endedFilled.length }) }) }) : null
    ])
  );
  // (Drawn: what comes later for this day goes in as it is.)
  if (!slot.stale) slot.drawn = true;
  h.drawnOnce = true;
  // Back from a sport: the page where they left it, once that day is drawn.
  if (h.backY != null && slot.drawn) {
    const y = h.backY;
    h.backY = null;
    requestAnimationFrame(() => window.scrollTo({ top: y }));
  }
  // (A finished game's top players still being read, held in their shape: the loading screen waits for them.)
  if (box.querySelector('.recap-best.q-wait')) h.settled = false;
  // An F1 session on: its live timing read now, not at the next tick.
  if (!f1Live.feed && box.querySelector('[data-f1-brief]')) pollF1Live();
  // The open day in: the days either side read meanwhile.
  if (h.settled) readAround(h.date);
}
// A light day's games over: a card each, with who led each side
// (sheets.js gameRecap); each game's leaders read once.
// Read with the day (readBox: renderHome before its first drawing, readAround
// for the days either side), so a card is drawn with its leaders already in
// (Jay 2026-11-05: "more like an empty space then it jump in"). One read
// late anyway fades in where its room was kept: only its opacity, never a move.
const homeBest = new Map();
const boxKey = e => `${e.league}:${e.id}`;
const boxCard = e => e.kind === 'match' && !e.status?.void;
function readBox(e) {
  const k = boxKey(e);
  if (!boxCard(e) || homeBest.has(k)) return;
  homeBest.set(k, null);
  finalBox(e.league, e.id)
    .then(d => homeBest.set(k, d || {}))
    .catch(() => homeBest.set(k, {}))
    .finally(() => state.tab === 'home' && renderHome());
}
function readDayBoxes(d) {
  const read = state.days.get(d);
  const own = d < today() && read?.at ? (read.events || []).filter(e => ownGame(e)) : [];
  if (own.length <= 3) own.filter(e => e.status?.state === 'post').forEach(readBox);
}
// (Each card drawn while its leaders were read: when they came, to fade them in once.)
const boxLate = new Map();
const BOX_FADE = 300;
function recapList(games, opts) {
  return el('div', { class: 'recap-list' }, games.map(e => {
    const k = boxKey(e);
    readBox(e);
    const d = homeBest.get(k);
    const lines = boxCard(e) ? gameRecap(e, d) : [];
    if (d === null) boxLate.set(k, 0);
    else if (boxLate.has(k)) {
      // (A redraw while it fades carries on from where it was: never back to clear, never cut short.)
      const since = boxLate.get(k) || (boxLate.set(k, Date.now()), Date.now());
      const gone = Date.now() - since;
      if (gone < BOX_FADE) lines[0]?.classList.add('recap-in'), lines[0]?.style.setProperty('animation-delay', `-${gone}ms`);
      else boxLate.delete(k);
    }
    const row = eventRow(e, opts);
    // The card is one game: a tap anywhere on it opens the game, but a
    // player's face or name (sheets.js gameRecap), which opens the player.
    return el('div', { class: 'q-card recap', onclick: ev => recapTap(ev, row) }, [row, ...lines]);
  }));
}
function recapTap(ev, row) {
  if (row.contains(ev.target)) return;
  const lead = ev.target.closest?.('.recap-hit')?.closest('.recap-lead');
  if (lead?.openPlayer) return lead.openPlayer();
  if (row.tagName === 'BUTTON' && !row.disabled) row.click();
}
// Cards that scroll sideways (the kit's rail).
// A rail of games as cards; a lone game as a row in a full-width card (one
// card by itself in a rail looked empty, Jay 2026-10-23).
// (One game: a row on a phone; on a wide page a tile as two or more are, never one row
// stretched across the page, Jay 12-03 an iPad on its side.)
const kitRail = (games, opts = {}) => (games.length === 1 && !screenFit().wide ? el('div', { class: 'q-card list' }, [eventRow(games[0], { day: true, ...opts })]) : el('div', { class: 'q-rail score-rail' }, games.map(e => scoreCard(e, openEvent))));
// 稍後's 全部: the rest of the day worth a look, by the clock.
function openMore(items, opts) {
  const s = sheet(t('moreGames'));
  put(s.body, el('div', { class: 'q-card list' }, items.map(x => eventRow(x.event, opts))));
}
// A day with nothing on TV here, said in one line: past the end of ELTA's
// list, that end (what's after it is only guessed from its usual line-up).
function noTvTitle(date) {
  const until = tvUntil();
  if (!state.prefs.leagues.length && state.prefsLoaded) return { title: t('noFollowsYet') };
  if (until && date > until) {
    const d = new Date(`${until}T12:00:00`);
    return { title: L({ zh: `節目表只排到 ${d.getMonth() + 1}/${d.getDate()}`, en: `ELTA's guide ends ${d.getMonth() + 1}/${d.getDate()}` }), body: L({ zh: '之後的轉播是依往例預估', en: 'Later broadcasts are estimates' }) };
  }
  return { title: L({ zh: '這天沒有轉播', en: 'Nothing on TV this day' }) };
}
// Nothing on TV here that day: why (past ELTA's list, only guesses from its
// usual line-up, NBA.com's and MLS's games), and the way to every game (賽事).
function noTvText(date) {
  const until = tvUntil();
  if (until && date > until) {
    const d = new Date(`${until}T12:00:00`);
    return L({ zh: `愛爾達的節目表排到 ${d.getMonth() + 1}/${d.getDate()}，之後的轉播是依往例預估。`, en: `ELTA's schedule runs to ${d.getMonth() + 1}/${d.getDate()}; later broadcasts are estimates.` });
  }
  return t('noOthers');
}
const fullSchedule = () => goBar(L({ zh: '看完整賽程', en: 'Every game' }), () => openAll(state.home.date));
// 首頁's day: the date strip at the top, always on screen (it sticks under
// the status bar while the page scrolls), today in the middle; a swipe
// across the page goes a day either way (daySwipe). Under it, what to show
// (every game, the followed teams', one sport: then only the days it plays).
// Nothing while still picking sports.
const homeBarEl = el('div', { class: 'q-day-bar day-bar' });
function pickHomeDay(d) {
  const h = state.home;
  if (d === h.date) return;
  h.date = d;
  h.shown = 20;
  h.autoDay = false;
  // (Their own day now: 全部 or 我的比賽 stays on it, not the one before a sport's chip.)
  h.kept = null;
  toPageTop();
  renderHome();
}
function homeBar() {
  const h = state.home;
  if (h.picking) return null;
  const sport = SPORTS[h.filter] ? h.filter : null;
  const days = sport ? h.sportDays.get(sport) : null;
  const strip = dateStrip(h.date, pickHomeDay, { follow: true, only: days?.size ? days : null, bounds: sport ? unionBounds(allBounds, Object.keys(LEAGUES).filter(k => LEAGUES[k].sport === sport)) : homeBounds() });
  put(homeBarEl, strip);
  return homeBarEl;
}
function homeFilters() {
  const h = state.home;
  if (h.picking || !state.prefs.leagues.length) return null;
  const filters = [['all', t('f_all')], ...(watched().length ? [['teams', t('f_mine')]] : state.prefs.follows.length ? [['teams', t('f_teams')]] : []), ...homeSports().filter(isActiveSport).map(sp => [sp, L(SPORTS[sp])])];
  if (filters.length < 3) return null;
  return el('div', { class: 'q-chips day-filters q-texttabs', 'data-noswipe': '' }, filters.map(([k, label]) => el('button', { class: 'q-chip', type: 'button', 'aria-pressed': String(h.filter === k), text: label, onclick: () => h.filter !== k && ((stripRange.recenter = true), pickFilter(k)) })));
}
// A day changed from below the top: the page starts at its top (the strip stays in view).
function toPageTop() {
  if (window.scrollY > 0) window.scrollTo({ top: 0 });
}
// The strip sticks under the status bar, taking the page's colour there, and a
// swipe across a page goes a day either way: the kit's (.q-day-bar, daySwipe).
// The day a strip shows next to `date`, `dir` days on (among its chips: a
// sport's game days, the bounds), or null at an end.
function stripStep(range, date, dir) {
  const days = [...(range.strip?.row.children || [])].map(c => c.dataset.day);
  const i = days.indexOf(date);
  return i < 0 ? null : days[i + dir] || null;
}
// A sport's days read (again): one with a league unread is read again (15
// seconds on), keeping the days it had (a day never drops off the strip
// because a league failed once).
const needDays = sp => {
  const had = state.home.sportDays.get(sp);
  return !had || (had.failed && Date.now() - had.at > 15_000);
};
// (One read at a time per sport: the boot's early one and the jump's are the same.)
const sportDaysReading = new Map();
async function readSportDays(sp) {
  const h = state.home;
  if (!sportDaysReading.has(sp)) sportDaysReading.set(sp, sportDays(sp).catch(() => null).finally(() => sportDaysReading.delete(sp)));
  const days = await sportDaysReading.get(sp);
  if (!days) return null;
  const old = h.sportDays.get(sp);
  if (days.failed && old) for (const d of old) days.add(d);
  days.at = Date.now();
  if (days.size || !days.failed) h.sportDays.set(sp, days);
  return days;
}
// The first day after today any followed sport plays on TV here.
async function nextPickDay() {
  const h = state.home;
  const sets = await Promise.all(
    followedSports().map(async sp => {
      if (needDays(sp) && tvReady()) await readSportDays(sp);
      return h.sportDays.get(sp) || new Set();
    })
  );
  return [...new Set(sets.flatMap(x => [...x]))].filter(d => d > today()).sort()[0] || null;
}
async function pickFilter(k) {
  const h = state.home;
  // Back from a sport to 全部 or 我的比賽: the day and the place they were on (lib/strip.mjs sportBack).
  const way = sportBack(h.kept, { from: Boolean(SPORTS[h.filter]), to: Boolean(SPORTS[k]), date: h.date, y: window.scrollY });
  h.kept = way.kept;
  if (way.back) {
    h.date = way.back.date;
    h.backY = way.back.y;
    // (The day they were on stays: today's games over never moves it on to the next day now.)
    h.autoDay = false;
  }
  h.filter = k;
  h.shown = 20;
  renderHome();
  if (!SPORTS[k]) return;
  // The days are the ones on TV here: worked out once the TV lists are in
  // (they repaint, and pick again, when they come), and not kept when the
  // leagues couldn't be read.
  if (needDays(k)) {
    if (!tvReady()) return;
    const days = await readSportDays(k);
    if (!days) return;
    if (days.failed) setTimeout(() => h.filter === k && pickFilter(k), 16_000);
    if (!h.sportDays.has(k)) return;
  }
  const days = h.sportDays.get(k);
  if (h.filter !== k) return;
  // The day left from when it plays then, else its next (today included), else its latest:
  // never the day another sport's chip moved to (lib/strip.mjs sportDay).
  h.date = sportDay(days, { from: h.kept?.date || h.date, today: today() });
  renderHome();
}
// The days (the date strip's stretch so far) a followed sport's leagues play
// on TV here.
async function sportDays(sport) {
  const leagues = pickLeagues().filter(k => LEAGUES[k].sport === sport);
  const from = addDays(today(), stripRange.from);
  const to = addDays(today(), stripRange.to);
  let failed = 0;
  const miss = () => (failed++, []);
  // Each league's season from the nightly packs (one read each, not a
  // scoreboard per day of the strip's two and a half months).
  const lists = await Promise.all(leagues.map(k => seasonEvents(k).catch(miss)));
  const now = Date.now();
  const days = new Set();
  days.failed = failed;
  for (const e of lists.flat().flatMap(x => (x.sessions ? splitWeekend(x, now, locale) : [x]))) {
    if (e.status?.void || practice(e) || !(onTv(e) || ((e.status?.state === 'post' || tvUnread()) && !tvKnown(e)))) continue;
    const ms = officialMs(e);
    const d = localDate(ms);
    if (inPickDay(ms, d) && d >= from && d <= to) days.add(d);
  }
  return days;
}

// First run: the sports as one list (Jay 2026-11-26: three big colour cards and an empty
// screen "badly looking"). A row a sport: its leagues' marks, its name, its leagues by name
// (英超、歐冠、德甲…), a tap picks it (its place in the order where + was); once picked, its
// leagues as chips under it, the headline ones on, each a tap; 完成 when there's one.
function sportPicker() {
  const mine = followedSports();
  const chosen = new Set(state.prefs.leagues);
  const rows = pickableSports()
    .map(k => [k, SPORTS[k]])
    .map(([k, sp]) => {
      const i = mine.indexOf(k);
      const all = pickableLeagues(k).sort((a, b) => Number(!isActive(a)) - Number(!isActive(b)) || Boolean(LEAGUES[b].top) - Boolean(LEAGUES[a].top));
      const names = all.map(x => shortLeague(x));
      const list = names.length > 4 ? L({ zh: `${names.slice(0, 4).join('、')} 等 ${names.length} 個`, en: `${names.slice(0, 3).join(', ')} and ${names.length - 3} more` }) : names.join(L({ zh: '、', en: ', ' }));
      // (Out of season: said, its leagues after it: 休賽中 · MLB、中華職棒.)
      const line = isActiveSport(k) ? list : `${restWord()} · ${list}`;
      return sportRow({
        key: k,
        name: L(sp),
        line,
        marks: all.slice(0, 3).map(x => leagueMark(x)),
        order: i >= 0 ? i + 1 : 0,
        onclick: () => toggleSport(k),
        leagues: i >= 0 && all.length > 1 ? all.map(x => el('button', { class: 'q-chip', type: 'button', 'aria-pressed': String(chosen.has(x)), onclick: () => toggleLeague(x) }, [leagueMark(x), el('span', { text: shortLeague(x) })])) : null
      });
    });
  return el('section', { class: 'q-section sport-picker' }, [
    el('div', { class: 'q-section-head' }, [el('h2', { text: L({ zh: '選擇你的運動', en: 'Pick your sports' }) }), mine.length ? el('span', { class: 'sp-count num', text: L({ zh: `已選 ${mine.length}`, en: `${mine.length} picked` }) }) : null]),
    firstBroadcasters(),
    el('div', { class: 'q-card list sport-list' }, rows),
    mine.length ? el('button', { class: 'q-btn primary block sp-done', type: 'button', text: L({ zh: '完成', en: 'Done' }), onclick: () => ((state.home.picking = false), renderHome()) }) : null
  ]);
}

// ---- 轉播: what's on TV in Taiwan, a day at a time ---------------------------------------------
//
// The one place for when and where: a day's games on TV here (觀看 on one
// on now), and ELTA's whole guide a tap away. (首頁 recommends, 賽事
// browses a league, 追蹤 is how your teams and players are doing.)

// A day's events: the followed leagues' and, once read, the others' and the rest's.
function dayAll(slot) {
  const seen = new Set();
  return [...(slot?.events || []), ...(slot?.others || []), ...(slot?.rest || [])].filter(e => !seen.has(`${e.league}:${e.id}`) && seen.add(`${e.league}:${e.id}`));
}
const liveShape = () =>
  el('div', { class: 'live-shape', 'aria-hidden': 'true' }, [
    el('div', { class: 'skel-hero' }),
    el('div', { class: 'q-card list' }, Array.from({ length: 4 }, () => el('div', { class: 'event-row skel-row' }, [skeleton([30, 70, 60])])))
  ]);
// 轉播's days: yesterday's (replays) to two weeks on (ELTA's list), a strip like 首頁's.
const liveRange = { from: -1, to: 13 };
const liveBarEl = el('div', { class: 'q-day-bar day-bar' });
// (null: today, whichever day that is now.)
const liveDay = () => state.live.date || today();
function pickLiveDay(d) {
  if (d === liveDay()) return;
  state.live.date = d === today() ? null : d;
  toPageTop();
  renderLive();
}
function liveBar() {
  const d = liveDay();
  put(liveBarEl, dateStrip(d, pickLiveDay, { range: liveRange, bounds: homeBounds(), follow: true }));
  return liveBarEl;
}
// Theirs on TV this week, by day (首頁's on a computer once today's are over).
function weekBlock(byDay) {
  return byDay.size
    ? section(t('myGames'), el('div', { class: 'by-day mine-list' }, [...byDay].map(([d, list]) => [el('p', { class: 'day-head', text: dayLabel(d, { long: true }) }), el('div', { class: 'q-card list' }, list.map(e => eventRow(e, { day: false })))]).flatMap(x => (screenFit().float ? el('div', { class: 'day-group' }, x) : x))), {
        action: el('span', { class: 'q-tag tint', text: L({ zh: `${TV_DAYS} 天`, en: `${TV_DAYS} days` }) })
      })
    : null;
}
const weekByDay = list => {
  const byDay = new Map();
  for (const e of list) {
    const d = localDate(Date.parse(e.start));
    if (!byDay.has(d)) byDay.set(d, []);
    byDay.get(d).push(e);
  }
  return byDay;
};
// What 轉播 lists of a day, in time order: every showing on TV here (an F1
// practice too: ELTA airs every session, and 轉播's badge counted FP3 live
// while the list left it out, Jay 11-21), a followed game, and a result
// whose TV isn't known. The tab's badge counts from this same list.
function tvDay(d) {
  const past = d < today();
  const seen = new Set();
  return [...dayAll(state.days.get(d)), ...(rawDays.get(d)?.values() || [])]
    .map(freshGame)
    // (An F1 session's state again by the one rule, F1's feed first: a copy
    // split from its weekend before the feed called it over said 正在進行
    // with an empty board, and the badge 1, long after FP3 ended, 11-21.)
    .map(e => (e.sessionKey ? (st => (st === e.status ? e : { ...e, status: st }))(sessionStatus({ abbr: e.sessionKey, start: e.official || e.start, status: e.status })) : e))
    .filter(e => inDay(Date.parse(e.start), d) && !seen.has(dayKey(e)) && seen.add(dayKey(e)))
    .filter(e => onTv(e) || isFollowedGame(e) || ((e.status.state === 'post' || past) && !tvKnown(e)))
    .sort((a, b) => Date.parse(a.start) - Date.parse(b.start));
}
// A day on 轉播, today as any other (Jay 11-17: today's was the coming days'
// games, not today's own with those over): everything on TV here that day
// by the clock (the small hours too), its best game first: one on now, else
// a followed team's, else the one the picks rank highest. Games over show
// their results and replays.
function renderLive() {
  const d = liveDay();
  const box = $('panel-live');
  const slot = state.days.get(d);
  // Drawn once the day's leagues, the others' and ELTA's list are in (never filled in under the finger).
  if (!slot?.at || !slot.othersAt || !tvReady()) {
    if (!slot?.at && !slot?.loading) loadDay(d);
    // (The other leagues read alongside the day's, not after.)
    const now = state.days.get(d);
    if (now && !now.othersAt && !now.othersLoading) loadOthers(d);
    if (!box.querySelector('.live-shape')) put(box, liveBar(), liveShape());
    else put(box, liveBar(), box.querySelector('.live-shape'));
    return;
  }
  const now = Date.now();
  const past = d < today();
  const list = tvDay(d);
  const c = { leagues: state.prefs.leagues, follows: state.prefs.follows, games: state.prefs.games.map(gameKey), tables: state.home.tables, now, featured: featuredIn(list), chosen: chosenGames(), ...theirs(now) };
  const order = liveOrder(state.prefs.leagues);
  const ranked = list.filter(e => !e.status.void).map(e => ({ e, on: onAir(e, now), mine: isFollowedEvent(e), score: scoreMatch(e, c).score })).sort((x, y) => y.on - x.on || y.mine - x.mine || (x.on && x.mine && order(x.e, y.e)) || y.score - x.score);
  const top = ranked[0]?.e || null;
  // Each club's row on its own colour, as on 首頁 (it was left grey).
  const hero = top ? look.paintHero(heroGame(top, { ...ownMark(top), eyebrow: top.status.state === 'pre' ? dayLabel(d, { long: true }) : '', onOpen: openEvent }), top) : null;
  const rest = list.filter(e => e !== top);
  const gap = dayUnknown([slot], tvUnread());
  const guide = past ? null : guideLink(list, d);
  const lead = el('div', { class: 'tv-lead' }, [hero, !hero ? el('div', { class: 'home-note' }, [el('strong', { text: gap ? t('liveUnread') : d === today() ? L({ zh: '今天沒有轉播', en: 'Nothing on TV today' }) : L({ zh: '這天沒有轉播', en: 'Nothing on TV that day' }) }), d > (tvUntil() || d) ? el('p', { text: noTvText(d) }) : null]) : null, guide]);
  // (A game on now: 觀看 beside it, straight into ELTA.tv's or Apple TV's app.
  // Their own game marked ★ 追蹤中 on a lit row, the one thing in the list
  // that stands out: Jay 11-21, his NBA game lost among the day's rows.)
  const row = e => withWatch(eventRow(e, { day: false, mine: isFollowedEvent(e, { chosen: false }) }), e);
  // (What's to come or on first; those over under 已結束 at the foot, Jay
  // 11-21: "finished … in other section or below, not top". A day all over
  // or all to come is one list.)
  const up = rest.filter(e => e.status.state !== 'post');
  const done = rest.filter(e => e.status.state === 'post');
  const items = up.length && done.length ? [...up.map(row), el('p', { class: 'day-head tv-ended', text: L({ zh: '已結束', en: 'Over' }) }), ...done.map(row)] : rest.map(row);
  const sec = items.length ? section(d === today() ? L({ zh: '今天的轉播', en: 'On TV today' }) : L({ zh: '當天轉播', en: 'On TV that day' }), tvRuns(items), { action: el('span', { class: 'q-tag', text: t('gamesN', { n: list.length }) }) }) : null;
  const day = el('div', { class: 'tv-day' }, [lead, sec]);
  day.__tv = { lead, sec, head: sec?.firstElementChild || null, items };
  put(box, liveBar(), cols([day], []));
  tvColumns(day);
  // An F1 session on: its live timing read now, as 首頁's, not at the next tick.
  if (!f1Live.feed && box.querySelector('[data-f1-brief]')) pollF1Live();
}
// 轉播 on a wide page (Jay 11-21, an iPad: one long list beside the lead left
// a third of the page empty; tiles of three heights then read "messy"): the
// day's title across the top, the lead games and the guide at the head of
// the first column, and the day's list as on a phone, in time order, run on
// down the first column under them and on into the next, the columns
// ending level. Laid again when the page's width or the lead's height
// changes (a turn, an F1 board filling in).
const tvSeen = typeof ResizeObserver === 'function' ? new ResizeObserver(es => es.forEach(x => tvColumns(x.target.closest('.tv-day')))) : null;
// The list's rows, each run of them a card, a heading (已結束) between.
const tvRuns = items => {
  const out = [];
  for (const x of items) {
    if (x.classList.contains('day-head')) out.push(x);
    else if (out.at(-1)?.classList.contains('tv-part')) out.at(-1).append(x);
    else out.push(el('div', { class: 'q-card list tv-part' }, [x]));
  }
  return out;
};
function tvColumns(day) {
  const p = day?.__tv;
  if (!p || !day.isConnected) return;
  if (!day.__seen) (day.__seen = true), tvSeen?.observe(day), tvSeen?.observe(p.lead);
  const w = day.clientWidth;
  const n = !p.sec || !w ? 1 : w >= 900 ? 3 : w >= 600 ? 2 : 1;
  const key = () => `${n}|${w}|${Math.round(p.lead.offsetHeight)}|${p.items.length}`;
  if (day.__key === key()) return;
  if (n < 2) {
    day.classList.remove('tv-split');
    if (p.sec) p.sec.replaceChildren(p.head, ...tvRuns(p.items));
    day.replaceChildren(p.lead, p.sec || '');
    day.__key = key();
    return;
  }
  // (Measured at a column's width: the lead, then each row and heading.)
  day.classList.add('tv-split');
  day.style.setProperty('--tv-n', n);
  day.replaceChildren(p.head, el('div', { class: 'tv-cols' }, [el('div', { class: 'tv-col' }, [p.lead]), el('div', { class: 'tv-col' }, tvRuns(p.items))]));
  const leadH = p.lead.getBoundingClientRect().height + 16;
  const hs = p.items.map(r => r.getBoundingClientRect().height + (r.classList.contains('day-head') ? 24 : 0));
  // (The cut that leaves the tallest column shortest; the rows stay in order,
  // and a column never ends on a heading parted from its rows.)
  const sum = (a, b) => hs.slice(a, b).reduce((x, y) => x + y, 0);
  const R = hs.length;
  const ok = i => i === 0 || i === R || !p.items[i - 1].classList.contains('day-head');
  let cut = [R, R];
  let best = [Infinity, Infinity];
  for (let i = 0; i <= R; i++) {
    for (let j = n === 3 ? i : R; j <= R; j++) {
      if (!ok(i) || !ok(j)) continue;
      // (As tall either way, a lead taller than the list: the rows shared out, never a column left empty.)
      const cols = [leadH + sum(0, i), sum(i, j), n === 3 ? sum(j, R) : 0];
      const tall = Math.max(...cols);
      const uneven = cols.reduce((x, y) => x + y * y, 0);
      if (tall < best[0] - 0.5 || (tall < best[0] + 0.5 && uneven < best[1])) (best = [tall, uneven]), (cut = [i, j]);
    }
  }
  const parts = [p.items.slice(0, cut[0]), p.items.slice(cut[0], cut[1]), p.items.slice(cut[1])].slice(0, n);
  day.replaceChildren(p.head, el('div', { class: 'tv-cols' }, parts.map((r, i) => el('div', { class: 'tv-col' }, [i === 0 ? p.lead : null, ...tvRuns(r)]))));
  day.__key = key();
}
// ---- 節目表 --------------------------------------------------------------------------------
//
// Each of the person's services, its own guide (lib/tv-guide.mjs; Jay 12-29).
// Every showing on ELTA.tv's channels (its own list, about two weeks), the
// same game on several channels as one, and after the list NBA.com's ELTA
// games (channel to come). A showing reads short: the time, the league, the
// two sides (or the event), one detail (the round or stage), and each
// channel with its commentary.
const AUDIO_SHORT = { en: { zh: '英', en: 'EN' }, dual: { zh: '雙語', en: 'Dual' }, venue: { zh: '中', en: 'ZH' }, local: { zh: '雙語', en: 'ZH×2' }, zh: { zh: '中', en: 'ZH' }, data: { zh: '數據', en: 'Data' }, cam: { zh: '球員', en: 'Cam' } };
const STAGE_WORD = /(熱身賽|例行賽|季後賽|外卡賽|分區系列賽|聯盟冠軍賽|世界大賽|總冠軍賽|準決賽|決賽|\d+強|第\d+輪|第\d+比賽日|排位賽|衝刺排位賽|衝刺賽|正賽|第\d節自由練習)/;
function guideItems() {
  const shows = new Map();
  for (const p of eltaSchedule() || []) {
    if (!eltaChannel(p.ch).url) continue;
    const key = `${p.start}|${p.league}|${p.teams.join('|') || p.title}`;
    if (!shows.has(key)) shows.set(key, { ...p, channels: [] });
    shows.get(key).channels.push({ ch: p.ch, audio: p.audio, adFree: p.adFree });
  }
  // MAX (no ads) first: 觀看 opens the first.
  for (const p of shows.values()) p.channels.sort((a, b) => channelRank(a, state.prefs.audio || 'en') - channelRank(b, state.prefs.audio || 'en') || a.ch - b.ch);
  return [...shows.values(), ...nbaAfterList()].sort((a, b) => a.start - b.start);
}
// One language (Jay 11-13): the guide is ELTA's Chinese listing; in English a
// team is its game's own (matched) or its English name (a club's from the
// kit's names, a country's from the phone's own list of regions), a stage
// its English word. What has none stays as listed, marked Chinese.
const HAN = /[\u3400-\u9fff]/;
let countriesEn = null;
const countryEn = zh => {
  if (!countriesEn) {
    countriesEn = new Map([['蘇格蘭', 'Scotland'], ['英格蘭', 'England'], ['威爾斯', 'Wales'], ['北愛爾蘭', 'Northern Ireland'], ['中華台北', 'Chinese Taipei'], ['中華隊', 'Chinese Taipei'], ['南韓', 'South Korea'], ['韓國', 'South Korea'], ['北韓', 'North Korea'], ['美國', 'USA']]);
    try {
      const zhN = new Intl.DisplayNames(['zh-Hant-TW'], { type: 'region' });
      const enN = new Intl.DisplayNames(['en'], { type: 'region' });
      for (let a = 65; a < 91; a++) for (let b = 65; b < 91; b++) {
        const code = String.fromCharCode(a, b);
        const z = zhN.of(code);
        if (z && z !== code && !countriesEn.has(z)) countriesEn.set(z, enN.of(code));
      }
    } catch {}
  }
  return countriesEn.get(zh) || '';
};
// (The names table keeps some clubs' search forms in lower case, "paris saint germain": written as names, Jay 11-15.)
const asName = n => (n && !/[A-Z]/.test(n) ? n.replace(/(^|[\s-])([a-z])/g, (_, a, c) => a + c.toUpperCase()) : n);
const teamEn = t => countryEn(t) || asName(teamsByZh(t, 3).find(x => x.zh === t)?.name) || t;
const STAGE_EN = { 熱身賽: 'Preseason', 例行賽: 'Regular season', 季後賽: 'Playoffs', 外卡賽: 'Wild Card', 分區系列賽: 'Division Series', 聯盟冠軍賽: 'Championship Series', 世界大賽: 'World Series', 總冠軍賽: 'Finals', 準決賽: 'Semifinal', 決賽: 'Final', 排位賽: 'Qualifying', 衝刺排位賽: 'Sprint Qualifying', 衝刺賽: 'Sprint', 正賽: 'Race' };
const stageEn = w => STAGE_EN[w] || (/^(\d+)強$/.exec(w) ? `Round of ${w.slice(0, -1)}` : /^第(\d+)輪$/.exec(w) ? `Round ${w.replace(/\D/g, '')}` : /^第(\d+)比賽日$/.exec(w) ? `Matchday ${w.replace(/\D/g, '')}` : /^第(\d)節自由練習$/.exec(w) ? `Practice ${w.replace(/\D/g, '')}` : w);
const guideTitle = (p, e = null) => {
  const zh = p.teams.length === 2 ? `${p.teams[0]} vs ${p.teams[1]}` : p.title.replace(/[【（(][^】）)]*[】）)]/g, '').replace(STAGE_WORD, '').trim() || p.title;
  if (locale !== 'en' || !HAN.test(zh)) return zh;
  const t = p.teams.length === 2 ? p.teams.map(teamEn) : [];
  if (t.length && !t.some(x => HAN.test(x))) return `${t[0]} vs ${t[1]}`;
  if (e?.away?.name && e?.home?.name && !HAN.test(e.away.name + e.home.name)) return `${e.away.name} vs ${e.home.name}`;
  return t.length ? `${t[0]} vs ${t[1]}` : zh;
};
const guideDetail = p => (w => (w && locale === 'en' ? stageEn(w) : w))(STAGE_WORD.exec(p.title)?.[1] || '');
// The game a showing is (Jay 12-29: "make it clickable, it opens the match sheet if directly
// connected"): only one ELTA's own listing ties to it, its channel and its hour (lib/tv.mjs
// tvOf), among the games of its day; never a guess by its words. A replay, a magazine or a game
// not read: none, and the row isn't a button.
const guideGame = (p, events) => p.e || [...events, ...dayGames(localDate(p.start))].find(x => x.league === p.league && !x.status?.void && tvOf(x).some(b => b.at === p.start && p.channels.some(c => c.ch === b.ch))) || null;
// The games of the showings' leagues read for a day of the guide (once, `then` once they're in),
// so a showing on another day than today's finds its game too.
const showDaysRead = new Set();
function readShowDay(rows, d, then) {
  const leagues = [...new Set(rows.filter(p => !p.e && LEAGUES[p.league]).map(p => p.league))].sort();
  const key = `${leagues.join()}|${d}`;
  if (!leagues.length || showDaysRead.has(key)) return;
  showDaysRead.add(key);
  readDay(leagues, d, { night: true }).catch(() => showDaysRead.delete(key)).finally(then);
}
function guideRow(p, events, now) {
  const on = p.e ? onAir(p.e, now) : p.start <= now && p.end > now;
  const e = guideGame(p, events);
  const detail = p.e ? '' : guideDetail(p);
  const title = p.e ? sidesOf(e).map(s => s?.short || s?.name || '').join(' vs ') : guideTitle(p, e);
  const watch = p.e ? p.b : p.channels[0] && (p.channels[0].link || eltaChannel(p.channels[0].ch));
  return el('div', { class: `tvg-row${on ? ' on' : ''}` }, [
    el('b', { class: 'tvg-time num', text: on ? L({ zh: '播出中', en: 'Live' }) : p.e?.timeTbd ? L({ zh: '待定', en: 'TBD' }) : clock(new Date(p.start).toISOString()) }),
    el('button', { class: 'tvg-body', type: 'button', disabled: e && !e.status?.void ? null : true, onclick: () => e && openEvent(e) }, [
      el('span', { class: 'tvg-head' }, [leagueMark(p.league, 'lg-mark xs'), el('strong', { class: 'tvg-title q-fit', text: title, ...(locale === 'en' && HAN.test(title) ? { lang: 'zh-Hant' } : {}) })]),
      p.e ? null : el('span', { class: 'tvg-chs' }, [
        detail ? el('small', { class: 'tvg-detail', text: detail }) : null,
        ...(p.channels.length
          ? p.channels.map(c => el('span', { class: `tvg-ch${hasAudio(c, state.prefs.audio || 'en') ? ' mine' : ''}` }, [L(eltaChannel(c.ch).short).replace(/^愛爾達/, '體育'), el('i', { text: L(AUDIO_SHORT[c.audio] || AUDIO_SHORT.zh) })]))
          : [el('span', { class: 'tvg-ch tbd', text: p.tba ? [p.week && roundLabel('nfl', p.week, p.week, locale), L({ zh: '對戰待公布', en: 'Teams TBA' })].filter(Boolean).join(' · ') : L({ zh: '頻道待公布', en: 'Channel TBA' }) })])
      ])
    ]),
    on && watch ? watchLink(watch, { class: 'tvg-watch', text: L({ zh: '觀看', en: 'Watch' }) }) : e && !e.status?.void ? el('span', { class: 'tvg-chev', 'aria-hidden': 'true', text: '›' }) : null
  ]);
}
// A service's own programs (ELTA's list, and Hami's part of it), and the games it has on a
// day read already (`day` unread: its league's games are asked for, `then` once they're in).
const ownShows = svc => (svc === 'elta' ? guideItems() : svc === 'hami' ? hamiShows(guideItems()) : []);
const guideRead = new Map();
const guideKey = (svc, d) => `${GUIDE_LEAGUES[svc].join()}|${d}`;
// (The days that couldn't be read: said so, never 這天沒有節目, Jay 12-29.)
const guideMissed = new Set();
function readGuideDay(svc, d, then) {
  const key = guideKey(svc, d);
  if (!GUIDE_LEAGUES[svc] || (guideRead.has(key) && Date.now() - guideRead.get(key) < 10 * 60_000)) return;
  // (Kept as read while it's read again: the rows stand; the first time, held.)
  const first = !guideRead.has(key);
  guideRead.set(key, first ? NaN : Date.now());
  readDay(GUIDE_LEAGUES[svc], d, { night: true })
    .then(out => {
      if (out.failed) throw new Error('unread');
      guideMissed.delete(key);
      guideRead.set(key, Date.now());
    })
    .catch(() => (guideMissed.add(key), guideRead.set(key, Date.now() - 9.5 * 60_000)))
    .finally(then);
}
const dayGames = d => {
  const seen = new Set();
  return [...(rawDays.get(d)?.values() || []), ...dayAll(state.days.get(d))].map(freshGame).filter(e => inDay(Date.parse(e.start), d) && !seen.has(dayKey(e)) && seen.add(dayKey(e)));
};
const guideDay = (svc, d) => {
  const own = ownShows(svc).filter(p => localDate(p.start) === d);
  const games = gameShows(svc, dayGames(d), tvOf, own);
  // (Netflix's NFL games are announced by their hour before their sides are.)
  const tba = svc !== 'netflix' || games.length ? [] : namedGames(svc, 'nfl').filter(at => localDate(at) === d && at > Date.now()).map(at => ({ league: 'nfl', start: at, end: at + 210 * 60_000, teams: [], title: 'NFL', week: nflWeekOf(at), channels: [], tba: true }));
  return [...own, ...games, ...tba].sort((a, b) => a.start - b.start);
};
// The days a service has something, from today to two weeks on: its programs', and its leagues'
// game days (`reading`: one of them not known yet, `then` once it is).
function guideDays(svc, then) {
  const last = addDays(today(), liveRange.to);
  const sets = (GUIDE_LEAGUES[svc] || []).map(k => namedGames(svc, k)?.map(at => localDate(at)) || leagueDays(k, then));
  const out = new Set([...ownShows(svc).map(p => localDate(p.start)), ...sets.flatMap(x => [...(x || [])].filter(d => d <= last))].filter(d => d >= today()));
  return Object.assign([...out].sort(), { reading: sets.some(x => !x) });
}
const serviceName = svc => (([, zh, en]) => L({ zh, en }))(SERVICES.find(([id]) => id === svc));
const SHORT_SERVICE = { elta: { zh: '愛爾達', en: 'ELTA.tv' }, hami: { zh: 'Hami Video', en: 'Hami Video' }, cpbltv: { zh: 'CPBLTV', en: 'CPBLTV' }, videoland: { zh: '緯來', en: 'Videoland' }, leaguepass: { zh: 'League Pass', en: 'League Pass' }, gamepass: { zh: 'Game Pass', en: 'Game Pass' } };
const shortService = svc => (SHORT_SERVICE[svc] ? L(SHORT_SERVICE[svc]) : serviceName(svc));
// 轉播's way into them, under the hero: each of the person's services by its own mark, its line
// what's on there (Jay 12-22: it says where it stands), those with something that day first;
// then the way to add one.
function guideLink(events, day = null) {
  const now = Date.now();
  const d = day || today();
  // Nothing left that day: the next it has something.
  const later = svc => {
    const next = guideDays(svc, () => state.tab === 'live' && renderLive()).find(x => x > d);
    const when = next && dayLabel(next).split(' ')[0];
    return next ? L({ zh: `${when}${/\d/.test(when) ? ' ' : ''}有節目`, en: /\d/.test(when) ? `Next ${when}` : when }) : L({ zh: '兩週內沒有', en: 'None soon' });
  };
  const items = state.prefs.services.map(svc => {
    const shows = guideDay(svc, d);
    const live = shows.filter(p => (p.e ? onAir(p.e, now) : p.start <= now && p.end > now));
    const on = svc === 'elta' || svc === 'hami' ? new Set(live.flatMap(p => (p.channels.length ? p.channels.map(c => c.ch) : [p.b?.zh]))).size : live.length;
    const left = shows.filter(p => p.end > now).length;
    const line = on ? (svc === 'elta' ? L({ zh: `${on} 台播出中`, en: `${on} on now` }) : L({ zh: '播出中', en: 'On now' })) : left ? L({ zh: `${d === today() ? '還有' : ''} ${left} 場`.trim(), en: `${left} ${d === today() ? 'more' : left === 1 ? 'game' : 'games'}` }) : later(svc);
    return { svc, on, left, line };
  }).sort((a, b) => Boolean(b.left) - Boolean(a.left));
  const item = (pic, name, line, cls, onclick) => el('button', { class: `ml-item${cls}`, type: 'button', onclick }, [el('span', { class: 'ml-pic svc' }, [pic]), el('strong', { text: name }), el('small', { class: line.on ? 'on' : null, text: line.text })]);
  return el('div', { class: 'guide-link' }, [
    section(L({ zh: '節目表', en: 'TV guides' }), el('div', { class: 'ml-strip', 'data-noswipe': '' }, [
      ...items.map(x => item(serviceIcon(x.svc), shortService(x.svc), { text: x.line, on: x.on }, x.left ? '' : ' off', () => openGuide(events, d, x.svc))),
      item(el('span', { class: 'ml-add', html: kitUI.icons.plus }), L({ zh: '平台', en: 'Services' }), { text: L({ zh: '新增或移除', en: 'Add or remove' }) }, '', openServices)
    ]))
  ]);
}
// The person's services, picked in a sheet of their own.
function openServices() {
  const s = sheet(L({ zh: '轉播平台', en: 'Broadcasters' }));
  s.body.append(broadcasterSection(true));
  s.dialog.addEventListener('close', () => (renderHome(), state.tab === 'live' && renderLive()), { once: true });
}
// A service's whole guide, a day at a time: the person's services as chips, the kit's day strip
// (every app's), the day's showings in one card, the way into the service at the foot.
function openGuide(events, from = null, svc = state.prefs.services[0] || 'elta') {
  // Full height from the start: a day of two showings and a day of twenty
  // the same sheet, never growing or shrinking as the days go by (Jay 2026-11-05).
  const s = sheet(L({ zh: '節目表', en: 'TV guide' }), { full: true });
  // (Its body fills the sheet: a swipe on the empty space under a short day goes a day too, Jay 2026-11-18.)
  s.dialog.classList.add('tv-guide-sheet');
  const mine = [...new Set([svc, ...state.prefs.services])];
  const order = SERVICES.map(([id]) => id).filter(id => mine.includes(id));
  let day = from || today();
  let days = [];
  let strip = {};
  let picked = false;
  const again = () => s.dialog.isConnected && paint();
  const unread = d => GUIDE_LEAGUES[svc] && !(guideRead.get(guideKey(svc, d)) >= 0);
  const missed = d => GUIDE_LEAGUES[svc] && guideMissed.has(guideKey(svc, d));
  // (Opened with nothing left today, the afternoon after the morning's games: on the next day
  // with showings, not on 這天沒有節目。 under a guide full of them, 11-12.)
  const showing = (d, now = Date.now()) => guideDay(svc, d).filter(p => d !== today() || p.end > now);
  // A day of one or two showings (often a single NBA game) goes on into the
  // next days, each under its name, till the sheet holds about a screen's
  // worth (Jay 2026-11-18: "a lot of blank space"); a swipe still goes a day.
  const FILL = 8;
  const card = (rows, now) => el('div', { class: 'q-card list tv-guide' }, rows.map(p => guideRow(p, events, now)));
  const pick = id => {
    if (id === svc) return;
    svc = id;
    // (Another service starts at its own first day from today, never the day the last one was
    // scrolled to: that threw it days ahead, Jay 12-29.)
    day = today();
    picked = false;
    strip = {};
    paint();
  };
  const paint = () => {
    const now = Date.now();
    days = guideDays(svc, again);
    if (days.length && !days.includes(day)) day = days.find(d => d >= day) || days.at(-1);
    if (days.length && GUIDE_LEAGUES[svc]) readGuideDay(svc, day, again);
    if (!picked && days.length && !unread(day) && !missed(day) && !showing(day, now).length) {
      const next = days.find(d => d > day);
      if (next) return (day = next), paint();
    }
    const list = showing(day, now);
    readShowDay(list, day, again);
    const wait = (days.reading && !days.length) || (days.length && unread(day) && !list.length);
    const more = [];
    for (let i = days.indexOf(day) + 1, n = list.length; !wait && n < FILL && i < days.length && more.length < 3; i++) {
      if (GUIDE_LEAGUES[svc]) readGuideDay(svc, days[i], again);
      if (unread(days[i])) break;
      const rows = showing(days[i], now);
      readShowDay(rows, days[i], again);
      if (rows.length) more.push([days[i], rows]), (n += rows.length);
    }
    const home = SERVICE_HOME[svc];
    put(
      s.body,
      order.length > 1 ? el('div', { class: 'q-chips svc-rail', 'data-noswipe': '' }, order.map(id => el('button', { class: 'q-chip', type: 'button', 'aria-pressed': String(id === svc), onclick: () => pick(id) }, [serviceIcon(id), shortService(id)]))) : null,
      days.length ? kitUI.dayBar(strip, { flat: true, days, current: day, today: today(), bounds: { from: days[0], to: days.at(-1) }, clamp: v => days.find(d => d >= v) ?? days.at(-1), onPick: d => ((day = d), (picked = true), paint()) }) : null,
      wait ? el('div', { class: 'q-card list tv-guide', 'aria-hidden': 'true' }, [el('div', { class: 'tvg-wait' }, [skeleton([60, 80, 70, 60])])]) : list.length ? card(list, now) : missed(day) ? kitUI.empty({ icon: 'tv', title: L({ zh: '這天的節目還讀不到', en: "Couldn't read this day yet" }), action: { label: L({ zh: '再試一次', en: 'Try again' }), onTap: () => (guideRead.delete(guideKey(svc, day)), paint()) } }) : empty(days.length ? L({ zh: '這天沒有節目。', en: 'Nothing that day.' }) : L({ zh: '這兩週沒有節目。', en: 'Nothing in the next two weeks.' })),
      ...more.flatMap(([d, rows]) => [el('h3', { class: 'q-list-head tv-guide-day', text: `${kitUI.dayTop(d, { today: today() })} ${kitUI.dayNum(d, { today: today() })}` }), card(rows, now)]),
      el('div', { class: 'q-list svc-open' }, [watchLink(home, { class: 'q-cell chevron' }, [el('span', { class: 'q-cell-icon' }, [serviceIcon(svc)]), el('span', { class: 'q-cell-text' }, [el('span', { text: L({ zh: `打開 ${shortService(svc)}`, en: `Open ${shortService(svc)}` }) }), el('small', { text: home.free ? L({ zh: '免費', en: 'Free' }) : L({ zh: '需要訂閱', en: 'Needs a subscription' }) })])])])
    );
    const chip = s.body.querySelector('.svc-rail [aria-pressed="true"]');
    if (chip) chip.parentElement.scrollLeft = chip.offsetLeft - chip.parentElement.offsetLeft - (chip.parentElement.clientWidth - chip.offsetWidth) / 2;
  };
  paint();
  // A swipe across the guide: the day before or after, as on 轉播 under it
  // (Jay 2026-11-05, "愛爾達節目表 can't swipe": the page's swipe stops
  // under a sheet, and this one had none of its own).
  kitUI.daySwipe(s.body, dir => {
    const d = days[days.indexOf(day) + dir];
    return Boolean(d && ((day = d), (picked = true), paint(), true));
  });
}

// ---- 賽事: every sport, league and game day ------------------------------------------------------

function openScores(league, date, view = 'games') {
  state.scores = { ...state.scores, sport: LEAGUES[league].sport, league, date: date || null, picked: Boolean(date), chosen: date ? chosenOf(date, today()) : state.scores.chosen ?? null, byDay: null, days: [], extra: 0, stage: 'all', touched: true, view: hasStandings(league) ? view : 'games', q: '', asked: league };
  // Opened from a search: the search is done (its box emptied), the league shows.
  clearSearch();
  if (state.tab === 'matches') loadScores();
  else showTab('matches');
}

// Which days (or weeks) to read, then the games of each, grouped by the
// viewer's own day: the strip shows only days with games. Races, tours and
// fight promotions: the whole season, past and to come.
// ---- The playoffs or a cup's knockout rounds ----------------------------------------
//
// Every league with playoffs or knockout rounds (lib/playoffs.mjs): the real
// games while they're on (MLB, the NBA, MLS: the days around now; a cup:
// its season's games), the first round predicted from the table while the
// season's on, last season's when this one hasn't begun. Read once a league
// is opened, kept 10 minutes (`brackets`, kept up by chosenGames, which reads them too).
// The NBA Cup's knockout (lib/playoffs.mjs nbaCupRound): a bracket of its own
// beside the NBA's playoffs, kept as 'nbacup', drawn with the NBA's logos and sheets.
const CUP = 'nbacup';
const leagueOfBracket = k => (k === CUP ? 'nba' : k);
const hasBracket = k => k === CUP || (LEAGUES[k]?.kind === 'match' && (!LEAGUES[k].asia || k === 'cpbl' || k === 'tpbl') && Boolean(FORMATS[k]));
// The NBA Cup isn't the playoffs (Jay 2026-11-14: "not technically
// playoffs"): it's in the NBA's 排名, a chip beside the league's table
// (聯盟 · NBA 盃), its groups as live tables and its knockout under them;
// 季後賽 is the playoffs alone.
const cupShown = sc => sc.league === 'nba' && sc.view === 'table' && sc.stand === 'cup';
// The bracket 賽事 shows now: the open league's 季後賽, or the NBA Cup's in 排名.
const shownBracket = () => (state.tab !== 'matches' ? '' : cupShown(state.scores) ? CUP : state.scores.view === 'bracket' ? state.scores.league : '');
const bracketOnScreen = league => shownBracket() === league;
const played = r => Number(r.stats?.GP ?? r.stats?.gamesPlayed ?? 0) || Number(r.stats?.W || 0) + Number(r.stats?.L || 0);
// Playoff games read back a week of game days at a time from the latest of
// `days`, until a week with none (the regular season): one small batch after
// another, never a season's days at once (MLB's were 85 pages, the NBA's last
// season 70, enough to hit the proxy's limit and fail every league after).
// A week unread is a failure (thrown), never "the playoffs are over".
async function playoffWeeks(league, days, ttl) {
  const today = yyyymmdd(new Date());
  const ms = d => Date.UTC(+d.slice(0, 4), +d.slice(4, 6) - 1, +d.slice(6));
  const out = [];
  for (let i = 0; i < days.length; ) {
    let j = i;
    while (j < days.length && ms(days[j]) > ms(days[i]) - 7 * 86_400_000) j++;
    const week = days.slice(i, (i = j));
    const games = (await scoreboard(league, week, ttl)).filter(e => e.round);
    out.push(...games);
    if (!games.length && week[0] < today) break;
  }
  // (Every game of each series read: their numbers, G1 G2 G3, for the rows: lib/espn.mjs noteSeriesGames.)
  noteSeriesGames(out);
  return out;
}
// The playoffs so far: from the next two and a half weeks back (MLS's first
// round on ESPN's schedule twelve days before it, Jay 2026-11-10: "display the schedule").
// (A round begun in that time is read to its own last day: MLS's best-of-three first round runs
// 11/21–12/2, its games 2 and 3 past the 17 days, so a series showed only its first game, Jay 2026-11-10.)
async function postseason(league) {
  const cal = await seasonCalendar(league);
  const from = yyyymmdd(new Date(Date.now() - 80 * 86_400_000));
  const soon = yyyymmdd(new Date(Date.now() + 17 * 86_400_000));
  const ends = Object.values(FORMATS[league]?.official || {}).flatMap(y => Object.values(y)).filter(d => d[0].replaceAll('-', '') <= soon).map(d => d.at(-1).replaceAll('-', ''));
  const to = [soon, ...ends].sort().at(-1);
  return playoffWeeks(league, (cal?.days || []).filter(d => d >= from && d <= to).reverse());
}
// Last season's playoffs: from the end of its calendar back (kept a month on the phone: it's over).
async function lastSeason(league, info) {
  // (A season not begun yet, ESPN's next from November: the one before today's, not its first day's.)
  const start = Math.min(Date.parse(info?.season?.start || '') || Date.now(), Date.now());
  const prev = await seasonInfo(league, yyyymmdd(new Date(start - 3 * 86_400_000)));
  const events = await playoffWeeks(league, (prev?.days || []).slice(-90).reverse(), 30 * 86_400_000);
  // Every league here had playoffs: none found is a read gone wrong.
  if (!events.length) throw new Error(`${league}: last playoffs unread`);
  return { mode: 'last', events, season: prev?.season?.name || '' };
}
// CPBL's: this season's play-off games (its own lists), else the table's
// prediction while the season's on (March to October), else last year's.
async function cpblPlayoffData() {
  const [pack, groups] = await Promise.all([cpblPack(), standings('cpbl')]);
  const seeds = cpblSeeds(pack);
  const year = new Date(Date.now() + 8 * 3_600_000).getUTCFullYear();
  const events = (await asiaEvents('cpbl', 1)).filter(e => e.round && Date.parse(e.start) >= Date.UTC(year, 0, 1));
  if (events.length) return { mode: 'live', events, groups, seeds, season: String(year) };
  const month = new Date(Date.now() + 8 * 3_600_000).getUTCMonth() + 1;
  if (pack?.year === year && month >= 3 && month <= 10 && seeds) return { mode: 'projected', events: [], groups, seeds, season: String(year) };
  const lastYear = month >= 11 ? year : year - 1;
  const last = (await asiaEvents('cpbl', 0, Date.UTC(lastYear, 9, 20))).filter(e => e.round);
  // Last year's seeds aren't this pack's: its games say who met whom.
  if (!last.length) throw new Error('cpbl: last playoffs unread');
  return { mode: 'last', events: last, groups: null, seeds: null, season: String(lastYear) };
}
// TPBL's (Jay 11-30): this season's play-offs once the proxy tags them (May), the table's
// prediction while the regular season's on (October to mid-May), last season's in the summer.
async function tpblPlayoffData() {
  const tw = new Date(Date.now() + 8 * 3_600_000);
  const month = tw.getUTCMonth() + 1;
  // (The season starts in October: its year is the autumn's.)
  const y = month >= 8 ? tw.getUTCFullYear() : tw.getUTCFullYear() - 1;
  const season = `${y}-${String((y + 1) % 100).padStart(2, '0')}`;
  const events = (await asiaEvents('tpbl', 1)).filter(e => e.round);
  const groups = await standings('tpbl').catch(() => null);
  if (events.length) return tpblBracket(events, groups);
  if (month >= 10 || month <= 5) {
    if (groups?.some(g => g.rows.some(r => played(r) > 0))) return { mode: 'projected', events: [], groups, season };
  }
  const last = (await asiaEvents('tpbl', 1, Date.UTC(month === 6 || month === 7 ? y + 1 : y, 4, 15))).filter(e => e.round);
  if (!last.length) throw new Error('tpbl: last playoffs unread');
  return { ...tpblBracket(last, null), mode: 'last' };
}
// The NBA Cup's: this season's once its group play is on the schedule (the
// draw known, every record 0-0 till the first night), else last season's
// (kept a month: it's over). Group play from its nights (October 28 to
// November 30), the knockout from December 1 to 18: each day's page (ESPN
// answers no stretch of days for the NBA: "20251201-20251222" a 400), its
// 52 pages in the kit's batches of 24.
// It came up "暫時無法取得資料" now and then (Jay, 2026-10-28): one week of
// pages refused failed the whole cup. Now a week unread is asked again, days
// still missing make it `partial` (read again in a minute, what came shown),
// days three or more off are kept 30 minutes (not re-read every time), and
// the season's year never waits on another read.
async function nbaCupData() {
  const info = await seasonInfo('nba').catch(() => null);
  // (The season starts in October: from August on, this year's.)
  const tw = new Date(Date.now() + 8 * 3_600_000);
  const y = info?.season?.start ? new Date(Date.parse(info.season.start)).getUTCFullYear() : tw.getUTCMonth() >= 7 ? tw.getUTCFullYear() : tw.getUTCFullYear() - 1;
  const dates = (from, n) => Array.from({ length: n }, (_, i) => yyyymmdd(new Date(Date.UTC(from.y, from.m - 1, from.d + i, 12))));
  const missing = new Set();
  const week = async (days, keep) => {
    const got = await scoreboard('nba', days, keep, 30 * 60_000).catch(() => null);
    if (got && !got.unread) return got;
    // Asked again once (a batch's slow item, a refused minute), whatever's still unread noted.
    await new Promise(r => setTimeout(r, 1_500));
    const again = await scoreboard('nba', got ? got.unread : days, keep, 30 * 60_000).catch(() => null);
    for (const d of again ? again.unread || [] : got ? got.unread : days) missing.add(d);
    return [...(got || []), ...(again || [])];
  };
  // The weeks side by side (the kit puts them in batches of 24 a call): one
  // after another, a first read took most of a minute.
  const read = async (days, keep) => {
    const weeks = [];
    for (let i = 0; i < days.length; i += 7) weeks.push(week(days.slice(i, i + 7), keep));
    return (await Promise.all(weeks)).flat();
  };
  const ko = list => list.flatMap(e => {
    const round = nbaCupRound(e);
    // (A single game: the regular season's meetings ESPN counts as a series aren't its.)
    return round ? [{ ...e, round, series: null }] : [];
  });
  // Group play and the knockout read together.
  const season = async (year, keep) => {
    const [all, knock] = await Promise.all([read(dates({ y: year, m: 10, d: 28 }, 34), keep), read(dates({ y: year, m: 12, d: 1 }, 18), keep)]);
    const seen = new Set();
    const groupGames = all.filter(e => isGroupPlay(e) && !seen.has(e.id) && seen.add(e.id));
    return groupGames.length ? { groupGames, events: ko(knock), season: `${year}-${String(year + 1).slice(2)}` } : null;
  };
  // Last regular season's records (the cup's fifth tiebreak): ESPN numbers a season by the year it ends.
  const prevOf = year =>
    standings('nba', { season: year })
      .then(gs => Object.fromEntries(gs.flatMap(g => g.rows).map(r => [r.id, { w: Number(r.stats.W), l: Number(r.stats.L) }]).filter(([, x]) => Number.isFinite(x.w) && Number.isFinite(x.l))))
      .catch(() => null);
  // Each team's group letter (East Group A): ESPN's cup standings, by the year a season ends (none: drawn without).
  const lettersOf = year =>
    proxyJson(`${STANDINGS}/basketball/nba/standings?type=3&level=3&season=${year + 1}`, { ttl: 6 * 3_600_000 })
      .then(d => (Object.keys(cupLetters(d)).length ? cupLetters(d) : null))
      .catch(() => null);
  const [now, prev, letters] = await Promise.all([season(y), prevOf(y), lettersOf(y)]);
  if (now) return { mode: 'live', ...now, prev, letters, partial: missing.size > 0 };
  // Pages missing, none of the cup's in what came: unread, not "no cup this season".
  if (missing.size) throw new Error('nbacup: unread');
  const last = await season(y - 1, 30 * 86_400_000);
  // Every season here had its cup: none found is a read gone wrong.
  if (!last?.events.length) throw new Error('nbacup: last season unread');
  const [lastPrev, lastLetters] = await Promise.all([prevOf(y - 1), lettersOf(y - 1)]);
  return { mode: 'last', ...last, prev: lastPrev, letters: lastLetters, partial: missing.size > 0 };
}
// The cup as last read whole, kept on the phone: shown while a read fails
// (or before the first is in), never "暫時無法取得資料" once it has been read.
const CUP_KEY = 'orbit-sports-nbacup';
function keptCup() {
  try {
    const x = JSON.parse(localStorage.getItem(CUP_KEY) || 'null');
    return x?.d?.groupGames?.length ? x.d : null;
  } catch {
    return null;
  }
}
function keepCup(d) {
  try {
    localStorage.setItem(CUP_KEY, JSON.stringify({ at: Date.now(), d: { mode: d.mode, groupGames: d.groupGames, events: d.events, season: d.season, prev: d.prev || null, letters: d.letters || null } }));
  } catch {}
}
// A bracket's model from its data: the NBA Cup's with its groups too.
const bracketOf = (league, d) => {
  const model = playoffModel({ league, ...d });
  if (league === 'nationsleague') return withUnlGroups(model, d);
  if (league !== CUP) return model;
  model.groups = nbaCupGroups(d.groupGames, { prev: d.prev, letters: d.letters });
  // (Its games and their ingredients kept: 排名's tables and a game's card count the games on now, as they stand.)
  Object.assign(model, { groupGames: d.groupGames || [], prev: d.prev || null, letters: d.letters || null });
  // The quarterfinals not drawn yet: as the groups stand (this season's).
  const qf = model.rounds.find(r => r.key === 'QF');
  if (model.mode !== 'last' && qf?.ties.every(t => !t) && model.groups.length) qf.ties = cupQuarters(model.groups);
  // The groups the bracket's first column, each card beside the place it fills (its tables in it, not under it).
  const column = qf ? cupGroupColumn(model.groups, qf.ties) : [];
  if (column.length) {
    const games = (d.groupGames || []).filter(isGroupPlay);
    const times = games.map(e => Date.parse(e.start)).filter(Number.isFinite);
    const on = games.some(e => e.status?.state === 'in');
    const done = games.length && games.every(e => e.status?.state === 'post' || e.status?.void);
    model.rounds.unshift({ key: 'GROUPS', title: { zh: '小組賽', en: 'Group play' }, ties: column, dates: times.length ? { from: Math.min(...times), to: Math.max(...times) } : null, state: on ? 'live' : done ? 'done' : times.length && Math.min(...times) <= Date.now() ? 'on' : 'later' });
  }
  return model;
};
// The Nations League's League A groups in front of its quarterfinals (this season's, the draw made or not).
function withUnlGroups(model, d) {
  const qf = model.rounds.find(r => r.key === 'quarterfinals');
  const column = model.mode !== 'last' && qf ? unlGroupColumn(d.groups, qf.ties) : [];
  if (!column.length) return model;
  const games = d.groupGames || [];
  const times = games.map(e => Date.parse(e.start)).filter(Number.isFinite);
  const groups = column.filter(Boolean).map(c => c.group.rows);
  const rows = groups.flat();
  // (Each meets each of its group twice.)
  const done = groups.every(g => g.every(r => played(r) >= 2 * (g.length - 1)));
  const on = games.some(e => e.status?.state === 'in');
  model.rounds.unshift({ key: 'GROUPS', title: { zh: 'A 級小組賽', en: 'League A groups' }, ties: column, dates: times.length ? { from: Math.min(...times), to: Math.max(...times) } : null, state: on ? 'live' : done ? 'done' : rows.some(r => played(r) > 0) ? 'on' : 'later' });
  return model;
}
async function playoffData(league) {
  if (league === CUP) return nbaCupData();
  if (league === 'cpbl') return cpblPlayoffData();
  if (league === 'tpbl') return tpblPlayoffData();
  // Unread is a failure (asked again soon), never taken for "no season".
  const info = await seasonInfo(league);
  const season = info?.season || {};
  const stages = info?.stages || [];
  const table = async () => {
    const groups = await standings(league).catch(() => standings(league));
    return groups?.some(g => g.rows.some(r => played(r) > 0)) ? groups : null;
  };
  if (LEAGUES[league].cup) {
    const start = Date.parse(season.start) || 0;
    const every = await seasonEvents(league).catch(() => []);
    const all = every.filter(e => e.round);
    const now = all.filter(e => Date.parse(e.start) >= start);
    // ESPN can keep a finished season as its current one (the FA Cup's, all summer): last season, said so.
    // (The Nations League's: its table and group games too, League A's groups in its bracket.)
    const unl = league === 'nationsleague' ? { groupGames: every.filter(e => !e.round && Date.parse(e.start) >= start) } : {};
    if (now.length) {
      const mode = Date.parse(season.end) < Date.now() ? 'last' : 'live';
      return { mode, events: now, stages, season: season.name, ...unl, ...(league === 'nationsleague' && mode === 'live' ? { groups: await table().catch(() => null) } : {}) };
    }
    const groups = FORMATS[league].project ? await table() : null;
    if (groups) return { mode: 'projected', events: [], groups, stages, season: season.name, ...unl };
    // A season under way with no knockout games or table yet (the FA Cup's early rounds): its rounds' dates.
    if (season.phase && season.phase !== 'off' && stages.length && !FORMATS[league].project) return { mode: 'live', events: [], stages, season: season.name };
    let before = all.filter(e => Date.parse(e.start) < start);
    if (!before.length) before = (await seasonEvents(league, start - 30 * 86_400_000).catch(() => [])).filter(e => e.round);
    return { mode: 'last', events: before, season: '' };
  }
  if (season.phase === 'post') {
    // (MLS's games carry no seeds: the final table gives them, a moment at most.)
    const [events, groups] = await Promise.all([postseason(league), FORMATS[league]?.tableSeeds ? Promise.race([table().catch(() => null), new Promise(r => setTimeout(() => r(null), 4000))]) : null]);
    return { mode: 'live', events, groups, stages, season: season.name };
  }
  // (A season ESPN has moved on to before its first game, MLB's 2027 from November: last season's
  // playoffs, never a prediction from last season's final table, Jay 11-30.)
  if (season.phase === 'regular' && !(Date.parse(season.start) > Date.now())) {
    const groups = await table();
    const last = info?.days?.at(-1);
    if (groups) return { mode: 'projected', events: [], groups, stages, season: season.name, startsAfter: last ? Date.parse(`${last.slice(0, 4)}-${last.slice(4, 6)}-${last.slice(6, 8)}T12:00:00`) : 0 };
  }
  return lastSeason(league, info);
}
// A read that failed is asked again after a minute (the kit holds a failure
// that long), its last good model kept meanwhile; with none, the view says so.
function loadBracket(league) {
  let had = brackets.get(league);
  if (!hasBracket(league) || (had && (had.loading || Date.now() - had.at < (had.failed ? 61_000 : 10 * 60_000)))) return;
  // The NBA Cup's last whole read (this phone's), drawn at once while today's is read.
  if (league === CUP && !had?.model) {
    const kept = keptCup();
    let model = null;
    try {
      model = kept && bracketOf(league, kept);
    } catch {}
    if (model) had = { model, at: 0, shown: false };
  }
  brackets.set(league, { ...(had || {}), loading: true, again: false });
  playoffData(league)
    // A game started or ended while it was read: read again at once (at 0).
    .then(d => {
      const model = bracketOf(league, d);
      if (league === CUP && !d.partial) keepCup(d);
      // Days unread (d.partial): what came drawn, the rest asked again in a minute.
      brackets.set(league, { model, at: brackets.get(league)?.again ? 0 : d.partial ? Date.now() - 10 * 60_000 + 61_000 : Date.now() });
      if (d.partial) setTimeout(() => bracketOnScreen(league) && renderScores(), 61_500);
      // A series' games from weeks back: their watch links ready for its sheet.
      watchMonthsOf(model.rounds.flatMap(r => r.ties.flatMap(t => t?.games || [])));
    })
    .catch(() => {
      // A first failure with nothing to show: asked again in 20 seconds, its
      // shape drawn meanwhile (a refused minute isn't "no data"); a second says so.
      const fails = (had?.fails || 0) + 1;
      const wait = fails === 1 && !had?.model ? 20_000 : 61_000;
      brackets.set(league, { model: had?.model || null, at: Date.now() - 61_000 + wait, failed: true, fails });
      setTimeout(() => bracketOnScreen(league) && renderScores(), wait + 500);
    })
    .finally(() => state.tab === 'matches' && state.scores.league === leagueOfBracket(league) && renderScores());
}
// A playoff game starting or ending (seen in today's read or the open
// league's) changes its bracket (the series, who's through, on now): read
// again then, not left as it was for up to 10 minutes after a clincher.
const poState = new Map();
// A cup's games read (the FA Cup's non-league clubs ESPN has no badge for):
// its clubs' badges from Core's football file, the shields drawn so far swapped for them.
function noteCupBadges(events) {
  for (const k of new Set((events || []).map(e => e.league))) if (LEAGUES[k]?.cup) cupBadges(k).then(got => got && refreshBadges());
}
function notePlayoffGames(events) {
  const changed = new Set();
  for (const e of events) {
    const k = e.round && hasBracket(e.league) ? e.league : nbaCupRound(e) || isGroupPlay(e) ? CUP : '';
    if (!k) continue;
    const key = `${k}:${e.id}`;
    const was = poState.get(key);
    poState.set(key, e.status.state);
    if (was && was !== e.status.state) changed.add(k);
  }
  for (const league of changed) staleBracket(league);
}
function staleBracket(league) {
  const had = brackets.get(league);
  if (!had) return;
  if (had.loading) had.again = true;
  else had.at = 0;
  // Open: read now (renderScores asks for it).
  if (bracketOnScreen(league)) renderScores();
}
// A game's whole series (or two-legged tie), for its match page: from the
// league's bracket, the one 季後賽 shows (read now when not held fresh).
// The league's bracket model, held fresh 10 minutes (read now when not).
async function bracketModel(league) {
  const had = brackets.get(league);
  let model = had?.model && !had.failed && Date.now() - had.at < 10 * 60_000 ? had.model : null;
  if (!model) {
    model = bracketOf(league, await playoffData(league));
    brackets.set(league, { ...(brackets.get(league) || {}), model, at: Date.now(), loading: false, failed: false });
  }
  return model;
}
async function seriesOf(e) {
  const league = e?.league;
  if (!e?.round || !hasBracket(league)) return null;
  const model = await bracketModel(league);
  for (const r of model.rounds)
    for (const t of r.ties)
      if (t && !t.gap && !t.projected && !t.pending && t.games.some(g => g.id === e.id)) {
        // Its games' watch links (weeks back) with it, a moment at most: the sheet drawn once.
        await Promise.race([watchMonthsOf(t.games), new Promise(r => setTimeout(r, 1200))]);
        return { tie: { ...t, games: t.games.map(freshGame) }, title: locale === 'en' ? r.title.en : r.title.zh };
      }
  return null;
}
ctx.seriesOf = seriesOf;
// A playoff game's page: 季後賽 in place of 排名 (the owner, 2026-10-23), the
// same map the league's 季後賽 shows; null when there's none to show.
ctx.hasBracket = league => hasBracket(league);
// (`league`: a bracket's key, 'nbacup' the NBA Cup's: its games' pages show it.)
ctx.playoffsOf = async (league, e = null) => {
  if (!hasBracket(league)) return null;
  const model = await bracketModel(league);
  // A game of it started or ended (the sheet's own reads, while 首頁's tick waits under it): read again next time.
  notePlayoffGames(model.rounds.flatMap(r => r.ties.flatMap(t => t?.games || [])).map(freshGame));
  // The NBA Cup on a game's page: its standings as 排名 › NBA 盃 has them, the game's two marked.
  if (league === CUP) return cupStandingsView(model, { mark: e ? [e.home?.id, e.away?.id] : [] });
  return model?.rounds?.length ? playoffView(model, league) : null;
};
// An NBA Cup group game's group (Jay 2026-11-13, 勇士 v 馬刺: "this game is
// NBA cup"): its five with their records in the cup, for the game's 概況.
// The bracket's read when it's fresh; a first read waits 6 s at most, then
// this phone's last whole read stands in (null: none).
ctx.cupGroupOf = async e => {
  if (!isGroupPlay(e)) return null;
  const late = new Promise(r => setTimeout(r, 6_000)).then(() => {
    const had = brackets.get(CUP)?.model;
    if (had) return had;
    const kept = keptCup();
    try {
      return kept ? bracketOf(CUP, kept) : null;
    } catch {
      return null;
    }
  });
  const model = await Promise.race([bracketModel(CUP), late]).catch(() => late);
  if (model?.mode === 'last') return null;
  const ids = [e.home?.id, e.away?.id].map(String);
  const g = (model?.groups || []).find(x => ids.every(id => x.rows.some(r => r.id === id)));
  // (Its games, not the group as read: the card counts the game on now, and any other, as they stand.)
  return g ? { conf: g.conf, rows: g.rows, games: model.groupGames || [], prev: model.prev, letters: model.letters } : null;
};
// 排名 › NBA 盃 (Jay 2026-11-14, "inspired by live standing of the league
// and F1"): each group a table (勝 敗 得失分 剩), its first and the
// conference's best second barred, the games on now counted as they stand
// (▲▼ by each row), who's sure of the quarterfinals locked and who can't
// reach them grey (nbacup.mjs cupFates); each conference's wild card race
// (its groups' seconds); then the knockout (the quarterfinals as the groups
// stand, till they're played: then the knockout first). Last season's
// bracket once this season's is over and before the next (the bracket's banner).
function cupOf() {
  const had = brackets.get(CUP);
  if (!had?.model) return had?.failed && had.fails > 1 && !had.loading ? empty(t('failed')) : spinner();
  return cupStandingsView(had.model);
}
const cupGroupName = (g, en, i) => {
  const conf = g.conf === 'East' ? (en ? 'East' : '東區') : en ? 'West' : '西區';
  return g.letter ? (en ? `${conf} · Group ${g.letter}` : `${conf} ${g.letter} 組`) : en ? `${conf} · Group ${i + 1}` : `${conf}第 ${i + 1} 組`;
};
function cupStandingsView(model, { mark = [] } = {}) {
  const en = locale === 'en';
  if (model.mode === 'last') return playoffView(model, CUP);
  const games = (model.groupGames || []).map(freshGame);
  const groups = nbaCupGroups(games, { prev: model.prev, letters: model.letters, live: true });
  const signed = n => (n > 0 ? `+${n}` : String(n));
  const NOTE = { lead: en ? 'Group winner' : '分組第一', card: en ? 'Wild card' : '外卡' };
  const row = (r, { zone = r.zone, moved = r.moved } = {}) => ({
    id: r.id,
    name: r.name,
    // (English on a phone, a side playing now: its three letters beside its score, CLE 114-120; Cavaliers with it pushed 剩 off a 320 screen.)
    short: en && r.live && r.abbr ? r.abbr : r.short,
    logo: r.logo,
    color: zone ? PICTURE_COLOR[zone] : '',
    note: zone ? NOTE[zone] : '',
    fate: r.fate || '',
    ...(r.live ? { live: r.live } : {}),
    ...(moved ? { moved } : {}),
    stats: { W: String(r.w), L: String(r.l), PD: signed(r.pd), Left: String(r.left) }
  });
  const tables = ['East', 'West'].flatMap(conf => {
    const mine = groups.filter(g => g.conf === conf);
    // (The groups with a game on first in their conference, Jay 2026-11-14 "move live one up"; the wild card race after them.)
    const out = mine.map((g, i) => ({ name: cupGroupName(g, en, i), rows: g.rows.map(r => row(r)), on: g.rows.some(r => r.live) })).sort((a, b) => b.on - a.on);
    // The wild card race: the groups' seconds by record, then point differential (no head-to-head).
    const seconds = cupOrder(mine.map(g => g.rows[1]).filter(Boolean)).rows;
    if (mine.some(g => g.rows.some(r => r.w + r.l > 0)) && seconds.length > 1)
      out.push({ name: en ? `${conf} wild card · 2nds` : `${conf === 'East' ? '東區' : '西區'}外卡 · 各組第二`, rows: seconds.map(r => row(r, { zone: r.zone === 'card' ? 'card' : '', moved: 0 })) });
    return out;
  });
  // On a game's page: its group first.
  const ids = mark.map(String);
  const own = ids.length ? tables.findIndex(t => ids.every(id => t.rows.some(r => r.id === id)) && !/外卡|wild card/i.test(t.name)) : -1;
  if (own > 0) tables.unshift(...tables.splice(own, 1));
  // (Jay 2026-11-14, "too messy": a score small and plain, the key said once under the groups, the rule and 即時 one line over them.)
  const tablesNode = S.standingsTables(tables, 'nba', { cols: ['W', 'L', 'PD', 'Left'], many: true, mark: mark.map(String), liveNote: false, legend: false });
  const on = groups.some(g => g.rows.some(r => r.live));
  const all = tables.flatMap(t => t.rows);
  const why = (ids, text) => Object.assign(new Set(ids), { why: text });
  const key = S.zoneLegend(all, why(all.filter(r => r.fate === 'out').map(r => r.id), en ? 'out' : '已遭淘汰'), why(all.filter(r => r.fate === 'lead' || r.fate === 'in').map(r => r.id), en ? 'Through to the quarterfinals' : '已晉級八強'));
  const rule = el('p', { class: 'muted small cup-rule' }, [on ? el('span', { class: 'cup-live' }, [el('i', { class: 'live-dot', 'aria-hidden': 'true' }), document.createTextNode(en ? 'Live · ' : '即時 · ')]) : null, document.createTextNode(en ? 'Group winners and each conference’s best 2nd reach the quarterfinals' : '分組第一與各區最佳第二晉級八強')]);
  // The knockout: its rounds alone (the groups are the tables above); the
  // quarterfinals not drawn yet as the groups stand now, live too.
  const rounds = model.rounds.filter(r => r.key !== 'GROUPS').map(r => (r.key === 'QF' && r.ties.every(t => !t || (t.projected && !t.games?.length)) ? { ...r, ties: cupQuarters(groups) } : r));
  const knock = rounds.length ? playoffView({ ...model, rounds }, CUP) : null;
  const begun = rounds.some(r => r.ties.some(t => t?.games?.length));
  const head = el('h3', { class: 'cup-h', text: en ? 'Knockout' : '淘汰賽' });
  const parts = begun ? [head, knock, rule, tablesNode, key] : [rule, tablesNode, key, knock ? head : null, knock];
  const root = el('div', { class: 'cup-stand' }, parts.filter(Boolean));
  // A live refresh: changed in place (the knockout's swipe and lines kept), never put in anew.
  root.__patch = neu => {
    const [mine, theirs] = [root.__patch, neu.__patch];
    root.__patch = neu.__patch = null;
    morph(root, neu);
    [root.__patch, neu.__patch] = [mine, theirs];
    return root;
  };
  return root;
}
const cupBanner = model => el('p', { class: 'po-banner' }, [el('strong', { text: locale === 'en' ? 'Last season' : '上季' }), document.createTextNode(`${model.season ? ` ${model.season}` : ''}${locale === 'en' ? ': this season’s NBA Cup hasn’t begun.' : '　本季 NBA 盃尚未開打。'}`)]);
// The playoffs as a map you swipe across: a column a round (its name, and
// done / on now / its dates under it), the later rounds between the ties
// that feed them. Each tie: each side's seed, logo and name with its wins (or
// aggregate, or score), who went through (the other greyed), the next game,
// or 待定 with the round's dates; a predicted tie dashed. A prediction or
// last season says so on top.
const md = ms => {
  const d = new Date(ms);
  return `${d.getMonth() + 1}/${d.getDate()}`;
};
const roundDates = r => (!r.dates ? '' : r.dates.by ? (locale === 'en' ? `By ${md(r.dates.to)}` : `${md(r.dates.to)} 前`) : r.dates.about ? `${locale === 'en' ? 'c.' : '約'} ${md(r.dates.from)}${locale === 'en' ? '' : ' 起'}` : md(r.dates.from) === md(r.dates.to) ? md(r.dates.from) : `${md(r.dates.from)}–${md(r.dates.to)}`);
// How many games a round's series runs to, where its games don't say yet.
const SERIES_LEN = { mlb: { RD16: 3, QTR: 5, SEMI: 7, FINAL: 7 }, nba: { RD16: 7, QTR: 7, SEMI: 7, FINAL: 7 }, mls: { 'round-one': 3, 'conf-semis': 1, 'conf-finals': 1, final: 1 }, tpbl: { playin: 3, semis: 5, final: 7 } };
// (`key`: the bracket's, 'nbacup' for the NBA Cup; its logos and sheets the league's.)
// Each bracket game's market odds: { read (the promise), odds (once read; null: no market) }.
const bracketOdds = new Map();
function playoffView(model, key) {
  model = withBye(model);
  const league = leagueOfBracket(key);
  const en = locale === 'en';
  const banner =
    model.mode === 'projected'
      ? el('p', { class: 'po-banner' }, [el('strong', { text: en ? 'Predicted' : '預測' }), ...(model.rounds.some(r => r.ties.some(t => t?.sides?.some(x => x?.sure)))
          ? // (One line: the legend in place of 開打前會變動.)
            [document.createTextNode(en ? ' from the table as it stands' : '　依目前排名推算'), el('span', { class: 'po-sure' }, [el('span', { class: 'br-seed num', text: '1' }), document.createTextNode(en ? 'clinched' : '已確定')])]
          : [document.createTextNode(en ? ' from the table as it stands: it changes until the playoffs start.' : '　依目前排名推算，開打前會變動。')])])
      : model.mode === 'last'
        ? key === CUP
          ? cupBanner(model)
          : el('p', { class: 'po-banner' }, [el('strong', { text: en ? 'Last season' : '上季' }), document.createTextNode(`${model.season ? ` ${model.season}` : ''}${en ? ': this season’s playoffs haven’t begun.' : '　本季季後賽尚未開打。'}`)])
        : null;
  // The NBA Cup's groups in it: what their bars mean, as a table's legend says (each group's first in, and each conference's best second, the wild card).
  // (The Nations League's: each group's first two, the winner against another group's runner-up.)
  const keys = key === CUP ? [['lead', en ? 'Group winner' : '分組第一'], ['card', en ? 'Wild card: best 2nd' : '外卡・各區最佳第二']] : [['lead', en ? 'Group winner' : '分組第一'], ['card', en ? 'Runner-up: v another winner' : '分組第二・對他組第一']];
  const legend = model.rounds[0]?.key === 'GROUPS' ? el('p', { class: 'po-legend' }, keys.map(([k, w]) => el('span', { class: 'po-key', style: `--zone: ${PICTURE_COLOR[k]}`, text: w }))) : null;
  // A round's length (七戰四勝): its games' series, else the league's format.
  // (A round of single games, MLS's after Round One: 單場淘汰, its final 單場決賽, Jay 11-30: "it should show the format".)
  const single = r => SERIES_LEN[league]?.[r.key] === 1 ? (r === model.rounds.at(-1) ? (en ? 'One-game final' : '單場決賽') : en ? 'Single game' : '單場淘汰') : '';
  const lenOf = r => key === CUP ? '' : bestOf(r.ties.flatMap(t => t?.games || []).find(g => g.series?.games)) || bestOf({ series: { games: SERIES_LEN[league]?.[r.key] } }) || single(r);
  const stateText = r => (r.state === 'done' ? (en ? 'Done' : '已完成') : r.state === 'live' ? (en ? 'On now' : '進行中') : roundDates(r) || (en ? 'TBD' : '待定'));
  const sideRow = (s, t, i) => {
    const id = s ? String(s.id) : '';
    const seed = t.projected ? t.seeds?.[i] : s?.seed;
    const label = t.projected ? labelText(t.labels?.[i]) : '';
    const score = !t.projected && s ? t.score?.[id] : undefined;
    // A place still being played for: both sides that could take it.
    const maybe = !s && t.options?.[i];
    // The 8th seed game's places: both logos and what they're playing for ("🚀/🦅 敗者").
    if (maybe && t.optionWords?.[i])
      // (No seed: whoever takes it brings their own, Jay 12-03; its logos under the other row's logo.)
      return el('div', { class: 'br-side maybe' }, [
        el('span', { class: 'br-seed num' }),
        el('span', { class: 'br-maybe' }, [...maybe.flatMap((x, j) => [j ? el('span', { class: 'br-or', text: '/' }) : null, sideLogo(x, league, 'xs')]), el('span', { class: 'br-name br-word', text: en ? t.optionWords[i].en : t.optionWords[i].zh })])
      ]);
    if (maybe)
      return el('div', { class: 'br-side maybe' }, [
        el('span', { class: 'br-seed num' }),
        // Each side's logo beside its own name: "🅼 釀酒人 / 🆂 教士".
        // (Too long for its card, a phone's: the two logos and 勝者, never cut: `tight`.)
        el('span', { class: 'br-maybe' }, [...maybe.flatMap((x, j) => [j ? el('span', { class: 'br-or', text: '/' }) : null, el('span', { class: 'br-opt' }, [sideLogo(x, league, 'xs'), el('span', { class: 'br-name', text: x.short || x.name })])]), el('span', { class: 'br-name br-word br-won', text: en ? 'winner' : '勝者' })])
      ]);
    return el('div', { class: `br-side${t.winner ? (t.winner === id ? ' win' : ' out') : ''}${s ? '' : ' tbd'}${t.projected && s?.sure ? ' sure' : ''}` }, [
      el('span', { class: 'br-seed num', text: seed ? String(seed) : '' }),
      s ? sideLogo(s, league, 'xs') : el('span', { class: 'logo xs br-tbd-logo', 'aria-hidden': 'true' }),
      el('span', { class: 'br-name q-fit', text: s ? s.short || s.name : label || (en ? 'TBD' : '待定'), ...(s?.abbr ? { 'data-abbr': s.abbr } : {}) }),
      el('strong', { class: 'num br-score', text: score ?? '' })
    ]);
  };
  // A predicted place's words (playoffs.mjs has them in Chinese) in English.
  const labelText = x =>
    !en || !x
      ? x
      : x
          .replace(/^(\S+) 勝者$/, '$1 winner')
          .replace(/^(\S+) 敗者$/, '$1 loser')
          .replace(/^附加賽勝者$/, 'Play-off winner')
          .replace(/^附加賽$/, 'Play-In')
          .replace(/^(東|西)區分組第一$/, (_, c) => `${c === '東' ? 'East' : 'West'} group winner`)
          .replace(/^(東|西)區外卡$/, (_, c) => `${c === '東' ? 'East' : 'West'} wild card`)
          .replace(/^挑戰賽勝者$/, 'Challenge winner')
          .replace(/^一勝優勢$/, '1 win up')
          .replace(/^(\S+) 組$/, 'Group $1');
  const note = (t, r) => {
    if (!t) return roundDates(r) ? `${en ? 'Expected' : '預計'} ${roundDates(r)}` : en ? 'To be decided' : '待定';
    // A play-in game not decided: what winning and losing it means.
    if (t.outcome && !t.winner && !t.live && (t.projected || t.pending || !t.next)) return en ? t.outcome.en : t.outcome.zh;
    // (The 8th seed game sits in the play-in's column: named on its card; English's words too long for 預測 beside them.)
    if (t.projected && t.sure) return en ? 'Confirmed' : '已確定';
    // (Both places of one conference: said once by the column, so the line fits: 分組第一 v 外卡, not 東區分組第一 v 東區外卡 cut off. Jay 2026-10-31.)
    const ls = (t.labels || []).filter(Boolean);
    const same = ls.length === 2 && /^[東西]區/.test(ls[0]) && ls[0].slice(0, 2) === ls[1].slice(0, 2);
    const said = same ? ls.map(x => (en ? labelText(`東區${x.slice(2)}`).replace(/^East /, '') : x.slice(2))) : ls.map(labelText);
    // (English at a phone's width: "Winner v wild card", the dashed card saying it's predicted; "group winner v wild card · Predicted" was cut at 320.)
    const pair = said.length && t.sides.every(Boolean) ? (en && same ? said.map(x => x.replace(/^group winner$/, 'winner')).join(' v ').replace(/^./, c => c.toUpperCase()) : said.join(' v ')) : '';
    if (t.projected) return [t.roundTitle ? (en ? t.roundTitle.en : t.roundTitle.zh) : '', pair, en && (t.roundTitle || (same && pair)) ? '' : en ? 'Predicted' : '預測'].filter(Boolean).join(' · ');
    const won = t.winner && t.sides.find(s => String(s.id) === t.winner);
    // The last round's winner takes the title (道奇 奪冠), never "晉級".
    if (won) return `${won.short || won.name} ${r === model.rounds.at(-1) ? (en ? 'champions' : '奪冠') : en ? 'through' : '晉級'}`;
    // The game on now as it stands, each live tick: "G5 3–2 · 7局下" (the sides in the card's order).
    if (t.live) {
      const g = t.games.find(x => x.status?.state === 'in');
      if (!g) return en ? 'On now' : '進行中';
      const [a, b] = t.sides.map(x => [g.home, g.away].find(y => String(y?.id) === String(x?.id))?.score ?? '–');
      const n = Number(/\bgame (\d+)/i.exec(g.note || '')?.[1]) || t.games.indexOf(g) + 1;
      return [t.kind === 'series' ? `G${n} ${a}–${b}` : `${a}–${b}`, statusText(g)].join(' · ');
    }
    if (t.next) return `${t.kind === 'series' ? `G${Number(/\bgame (\d+)/i.exec(t.next.note || '')?.[1]) || t.games.indexOf(t.next) + 1} · ` : ''}${t.next.daySpan || dayLabel(localDate(Date.parse(t.next.start)))} ${timeText(t.next)}`;
    // A series under way with its next game not yet set: where it stands ("中信兄弟 2–1 領先", "1–1 平手").
    if (t.kind === 'series' && t.sides.every(Boolean) && t.score) {
      const [a, b] = t.sides.map(x => Number(t.score[String(x.id)]) || 0);
      if (a + b > 0) {
        if (a === b) return en ? `Level ${a}–${b}` : `系列賽 ${a}–${b} 平手`;
        const lead = a > b ? t.sides[0] : t.sides[1];
        return en ? `${lead.short || lead.name} lead ${Math.max(a, b)}–${Math.min(a, b)}` : `${lead.short || lead.name} ${Math.max(a, b)}–${Math.min(a, b)} 領先`;
      }
    }
    // A place still being played for: what it waits on ("等待季後挑戰賽勝隊").
    const before = model.rounds[model.rounds.indexOf(r) - 1];
    if (t.options?.some(Boolean) && before) return en ? `Waiting on the ${before.title.en} winner` : `等待${before.title.zh}勝隊`;
    return t.kind === 'agg' ? (en ? 'Aggregate' : '總比分') : t.pending ? (en ? 'To be decided' : '待定') : '';
  };
  // The NBA Cup's first column: a group (or its conference's wild card race)
  // as a small table, its place in the quarterfinals marked (分組第一 green,
  // the wild card blue), beside the tie it fills.
  const groupCard = g => {
    // A Nations League group: its four by points, its first two marked.
    if (g.kind === 'unl')
      return el('div', { class: 'br-tie br-group' }, [
        el('small', { class: 'br-gname', text: en ? `Group ${g.name}` : `${g.name} 組` }),
        ...g.rows.map(x => el('div', { class: 'br-grow', ...(x.zone ? { style: `--zone: ${PICTURE_COLOR[x.zone]}` } : {}) }, [sideLogo(x, league, 'xs'), el('span', { class: 'br-name', text: x.short || x.name }), el('span', { class: 'num br-rec', text: en ? `${x.stats.P} pts` : `${x.stats.P} 分` })]))
      ]);
    const conf = g.conf === 'East' ? (en ? 'East' : '東區') : en ? 'West' : '西區';
    return el('div', { class: `br-tie br-group${g.kind === 'card' ? ' br-card' : ''}` }, [
      el('small', { class: 'br-gname', text: g.kind === 'card' ? (en ? `${conf} wild card · 2nds` : `${conf}外卡・各組第二`) : en ? `${conf} group` : `${conf}小組` }),
      ...g.rows.map(x => el('div', { class: 'br-grow', ...(g.kind === 'card' ? x.zone === 'card' : x.zone === 'lead' || x.zone === 'card') ? { style: `--zone: ${PICTURE_COLOR[x.zone]}` } : {} }, [sideLogo(x, 'nba', 'xs'), el('span', { class: 'br-name', text: x.short || x.name }), el('span', { class: 'num br-rec', text: `${x.w}-${x.l}` })])),
      // Teams level on record: why the one above is above (the cup's tiebreaks; Jay, 2026-11-01).
      ...tieLines(g.notes, g.rows, g.kind === 'card' ? (en ? 'Wild card' : '外卡') : en ? '1st' : '第一')
    ]);
  };
  // (One short line, no names: the card's first place, or a seed, and the step that gave it: 第一依分差 +20/+5.)
  const tieLines = (notes, rows, what) => (notes || []).map(n => el('small', { class: 'br-why', text: `${n.seed ? (en ? 'Seed' : '種子') : what}${en ? ' by ' : '依'}${cupNote(n, () => '', en).why}` }));
  const tie = (t, r) => {
    // Its games as the newest read has them (the live tick's scoreboard), not as the bracket was read.
    if (t?.games?.length) {
      const games = t.games.map(freshGame);
      t = { ...t, games, live: games.some(g => g.status?.state === 'in') };
    }
    const blank = { projected: true, seeds: [], labels: [] };
    if (t?.group) return groupCard(t.group);
    // (The season's best, straight into the final: its one row and where it goes.)
    if (t?.bye) return el('div', { class: `br-tie bye${t.projected ? (t.sure ? ' sure' : ' projected') : ''}` }, [sideRow(t.sides[0], t, 0), el('small', { class: 'br-note', text: en ? `Straight to the ${model.rounds.at(-1).title.en}` : `直接晉級${model.rounds.at(-1).title.zh}` })]);
    // An empty row (the play-in's): a card's height, unseen, so the columns line up.
    if (t?.gap) return el('div', { class: `br-tie gap${t.through ? ' through' : ''}`, 'aria-hidden': 'true' }, [sideRow(null, blank, 0), sideRow(null, blank, 1), el('small', { class: 'br-note', text: '·' })]);
    const said = note(t, r);
    // A game on at a break (中場休息, 暫停): its countdown ticking in the note as everywhere else.
    const on = t?.live && t.games.find(g => g.status?.state === 'in');
    const body = [sideRow(t?.sides[0] || null, t || blank, 0), sideRow(t?.sides[1] || null, t || blank, 1), said ? el('small', { class: `br-note${t?.live ? ' live' : ''} q-fit`, text: said, ...(on ? breakTick(on, said) : {}) }) : null, ...(t?.notes?.length ? tieLines(t.notes.slice(0, 1)) : [])];
    // Its game to come: each side's chance (Polymarket's, read once a game) where its score will be,
    // a small figure, the likelier side's stressed; a first leg's draw at the note's end. While it's
    // read, a shimmer in each place (never figures popping in after, Jay 12-07).
    const og = oddsGame(t);
    if (og) {
      const slots = body.slice(0, 2).map(row => row.querySelector('.br-score'));
      const paint = odds => {
        const o = tieOdds(t, og, odds);
        slots.forEach((slot, i) => {
          if (!slot) return;
          slot.classList.remove('q-skel', 'br-odds-hold');
          if (!o) return void (slot.textContent = '');
          slot.replaceChildren(String(o.sides[i]), el('small', { text: '%' }));
          slot.classList.add('br-odds');
          slot.classList.toggle('fav', o.sides[i] > o.sides[1 - i]);
        });
        const n = body[2];
        if (o && n && o.draw != null && !n.querySelector('.br-draw')) n.classList.add('has-draw'), n.append(el('span', { class: 'br-draw num' }, [`${en ? 'Draw' : '和'} ${o.draw}`, el('small', { text: '%' })]));
      };
      // (Read once a game; a card drawn again while it's read is painted when it comes.)
      const k = `${league}:${og.id}`;
      let got = bracketOdds.get(k);
      if (!got) bracketOdds.set(k, (got = { read: winNow({ ...og, league }).then(o => (got.odds = o), () => (got.odds = null)) }));
      if ('odds' in got) paint(got.odds);
      else slots.forEach(slot => slot?.classList.add('q-skel', 'br-odds-hold')), got.read.then(() => paint(got.odds));
    }
    // A tie still waiting on a side whose games are set (納什維爾 v 奧蘭多/辛辛那提勝者, 11/23): its
    // sheet opens all the same, the sides as they stand and the games (Jay 2026-11-14).
    const ahead = t?.pending ? [...(t.games || []), ...(t.next && !(t.games || []).some(g => String(g.id) === String(t.next.id)) ? [t.next] : [])] : [];
    if (!t || t.projected || (t.pending && !ahead.length)) return el('div', { class: `br-tie ${t?.pending ? 'pending' : t?.sure ? 'sure' : t ? 'projected' : 'tbd'}${t?.roundTitle ? ' eighth' : ''}` }, body);
    // (Its sheet from the card as last drawn: patchPlayoffs moves __open over with the newer games.)
    const card = el('button', { class: `br-tie${t.pending ? ' pending' : ''}${t.live ? ' live' : ''}`, type: 'button', onclick: () => card.__open() }, body);
    const title = en ? (t.roundTitle || r.title).en : (t.roundTitle || r.title).zh;
    // A tie that is one game (a cup's single match): straight to that game, never a sheet listing
    // it alone; a series or two legs keep their sheet (Jay 2026-11-09).
    // (A place still being played for whose one game is all there is, MLS's: that game too, Jay 12-03.)
    card.__open = () => (t.pending ? (ahead.length === 1 ? openEvent(ahead[0]) : openTie({ ...t, games: ahead }, league, title)) : t.kind === 'single' && t.games?.length === 1 ? openEvent(t.games[0]) : openTie(t, league, title));
    return card;
  };
  const entry = brackets.get(key);
  const fade = entry && !entry.shown;
  if (entry) entry.shown = true;
  // Two rounds or fewer (CPBL's challenge series and Taiwan Series): one
  // under the other, each tie the screen's width (two columns cut its names).
  // (中華職棒's drawn as a bracket all the same: the best's own card beside the series, withBye.)
  const stacked = model.rounds.length <= 2 && !model.rounds[0].ties.some(t => t?.bye);
  const map = el(
    'div',
    { class: `bracket${stacked ? ' stacked' : ''}${model.rounds.some(r => r.ties.some(t => t?.seeds?.some(Boolean) || t?.sides?.some(x => x?.seed))) ? '' : ' no-seeds'}` },
    model.rounds.map(r => el('section', { class: `br-col ${r.state}` }, [el('div', { class: 'br-head' }, [el('strong', { text: en ? r.title.en : r.title.zh }), el('small', { text: [lenOf(r), stateText(r)].filter(Boolean).join(' · ') })]), el('div', { class: 'br-ties' }, r.undrawn ? [el('div', { class: 'br-undrawn' }, en ? 'Not drawn yet' : '尚未抽籤')] : r.ties.map(t => tie(t, r)))]))
  );
  if (!stacked) linkTies(map, model);
  // A place's two names too long for its card: its logos and 勝者 (measured as the map's width changes).
  if (map.querySelector('.br-won')) {
    const tight = () => map.querySelectorAll('.br-maybe:has(.br-won)').forEach(m => (m.classList.remove('tight'), m.classList.toggle('tight', m.scrollWidth > m.clientWidth + 1)));
    new ResizeObserver(() => requestAnimationFrame(tight)).observe(map);
  }
  // Opened on the round that's on (or next), not always the first.
  const at = stacked ? 0 : openRound(model) - 1;
  // (By the rounds themselves: the lines' drawing sits first in the map.)
  if (at > 0) requestAnimationFrame(() => map.isConnected && (map.scrollLeft = map.querySelectorAll(':scope > .br-col')[at]?.offsetLeft - map.offsetLeft - 16));
  const root = el('div', { class: `playoffs${fade ? ' fade-in' : ''}` }, [banner, legend, map]);
  root.__patch = neu => patchPlayoffs(root, neu);
  return root;
}
// A live refresh's drawing put into the bracket on screen: the same ties
// (the same sides in the same places), only their scores, notes and states
// changed in place, so the map keeps where it was swiped to and its lines;
// another shape (a series won, a round filled) put in whole. The node now shown.
function patchPlayoffs(old, neu) {
  const cards = n => [...n.querySelectorAll('.br-tie')];
  const shape = n => [n.querySelector('.po-banner')?.textContent || '', ...cards(n).map(c => `${c.tagName}:${[...c.querySelectorAll('.br-name')].map(x => x.dataset.abbr || x.textContent).join('/')}`)].join('|');
  if (!old.isConnected || shape(old) !== shape(neu)) return old.isConnected && old.replaceWith(neu), neu;
  const pairs = sel => [...old.querySelectorAll(sel)].map((n, i) => [n, neu.querySelectorAll(sel)[i]]);
  for (const [a, b] of pairs('.br-head small')) if (a.textContent !== b.textContent) a.textContent = b.textContent;
  for (const [a, b] of pairs(':scope > .bracket > .br-col')) a.className = b.className;
  const olds = cards(old);
  cards(neu).forEach((b, i) => {
    const a = olds[i];
    a.classList.toggle('live', b.classList.contains('live'));
    if (b.__open) a.__open = b.__open;
    const sides = [...b.querySelectorAll('.br-side')];
    a.querySelectorAll('.br-side').forEach((x, j) => {
      const y = sides[j];
      if (!y) return;
      for (const k of ['win', 'out']) x.classList.toggle(k, y.classList.contains(k));
      const [sx, sy] = [x.querySelector('.br-score'), y.querySelector('.br-score')];
      // (A score, an odds pill or its shimmer: what the newer drawing has, its look with it.)
      if (sx && sy && (sx.textContent !== sy.textContent || sx.className !== sy.className)) (sx.className = sy.className), sx.replaceChildren(...[...sy.childNodes].map(n => n.cloneNode(true)));
    });
    const [na, nb] = [a.querySelector('.br-note'), b.querySelector('.br-note')];
    if (na && nb) {
      if (na.textContent !== nb.textContent) na.replaceChildren(...[...nb.childNodes].map(n => n.cloneNode(true)));
      na.classList.toggle('live', nb.classList.contains('live'));
      na.classList.toggle('has-draw', nb.classList.contains('has-draw'));
      // (Its break's countdown, if any, ticking on with the newer drawing's.)
      for (const k of ['halftime', 'halftimeLabel']) nb.dataset[k] != null ? (na.dataset[k] = nb.dataset[k]) : delete na.dataset[k];
    } else if (nb) a.append(nb);
    else na?.remove();
  });
  return old;
}
// The lines from each tie to the one it feeds (a bracket's elbows), drawn
// once the columns are laid out and again when they change size. A tie goes
// where the model says (`feeds`: the NBA's play-in, 9 v 10's winner down
// and 7 v 8's loser up into the 8th seed game between them),
// else to the next one holding its winner, else where its seeds' winner
// waits ("4/5 勝者"), else the one beside it; a decided tie's line drawn
// stronger, to follow a side's way.
function linkTies(map, model) {
  const NS = 'http://www.w3.org/2000/svg';
  const ids = t => (t ? [...(t.sides || []), ...(t.options || []).flat()].filter(Boolean).map(x => String(x.id)) : []);
  const R = model.rounds;
  const target = (i, j) => {
    const t = R[i].ties[j];
    const next = R[i + 1]?.ties || [];
    const past = next[j]?.through;
    if (t.winner)
      for (const k of past ? [i + 1, i + 2] : [i + 1]) {
        const m = (R[k]?.ties || []).findIndex(x => x && !x.gap && ids(x).includes(t.winner));
        if (m >= 0) return [k, m];
      }
    const key = t.projected && t.seeds?.every(Boolean) ? `${t.seeds.join('/')} 勝者` : '';
    const waits = key ? next.findIndex(x => x?.labels?.includes(key)) : -1;
    if (waits >= 0) return [i + 1, waits];
    if (past) return R[i + 2] ? [i + 2, j] : null;
    // (Into a round that isn't two of these to one, the top clubs joining it (the FA Cup's third): no line by place.)
    if (next.length * 2 !== R[i].ties.length && next.length !== R[i].ties.length) return null;
    const m = Math.floor((j * next.length) / R[i].ties.length);
    return next.length && !next[m]?.gap ? [i + 1, m] : null;
  };
  const draw = () => {
    if (!map.isConnected) return void ro.disconnect();
    // A name too long for its column even shrunk as far as the kit goes
    // (72%: English's Timberwolves, Trail Blazers): its abbreviation, the
    // logo beside it (never cut).
    for (const n of map.querySelectorAll('.br-name[data-abbr]')) {
      const k = parseFloat(n.style.fontSize) / (Number(n.dataset.qFit) || parseFloat(getComputedStyle(n).fontSize)) || 1;
      if (n.clientWidth && (n.scrollWidth / k) * 0.72 > n.clientWidth + 1) (n.textContent = n.dataset.abbr), (n.style.fontSize = '');
    }
    map.querySelector(':scope > .br-links')?.remove();
    const nodes = [...map.querySelectorAll(':scope > .br-col')].map(c => [...c.querySelectorAll('.br-ties > .br-tie')]);
    if (!nodes[0]?.[0]?.offsetHeight) return;
    // Every head and every card the same height (the 8th seed game's two
    // lines of words ran taller than a side's logo row; 約 4/14 起 under a
    // head), so the rows line up across columns and a line between two
    // cards side by side runs straight (Jay, 2026-10-23: "not straight").
    // (The NBA Cup's group cards among themselves: a tie isn't a table's height; its wild card race, three rows, its own.)
    for (const sel of [':scope > .br-col > .br-head', ':scope > .br-col .br-tie:not(.br-group)', ':scope > .br-col .br-tie.br-group:not(.br-card)']) {
      const all = [...map.querySelectorAll(sel)];
      const tall = Math.max(...all.map(n => n.offsetHeight));
      for (const n of all) if (n.offsetHeight < tall) n.style.minHeight = `${tall}px`;
    }
    const box = map.getBoundingClientRect();
    const at = n => {
      const r = n.getBoundingClientRect();
      const top = r.top - box.top + map.scrollTop;
      return { l: r.left - box.left + map.scrollLeft, r: r.right - box.left + map.scrollLeft, x: r.left - box.left + map.scrollLeft + r.width / 2, top, bottom: top + r.height, y: Math.round(top + r.height / 2) + 0.5 };
    };
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'br-links');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('width', map.scrollWidth);
    svg.setAttribute('height', map.scrollHeight);
    R.forEach((r, i) =>
      r.ties.forEach((t, j) => {
        if (!t || t.gap || !nodes[i]?.[j]) return;
        for (const f of t.feeds || [{ to: target(i, j) }]) {
          const end = f.to && nodes[f.to[0]]?.[f.to[1]];
          if (!end) continue;
          const [a, b] = [at(nodes[i][j]), at(end)];
          const path = document.createElementNS(NS, 'path');
          // In its own column (9 v 10 and 7 v 8 into the 8th seed game between them): straight across the gap.
          // (An arrowhead at the end: which way the team goes.)
          if (f.to[0] === i) {
            const [from, to, d] = b.top > a.top ? [a.bottom, b.top, -1] : [a.top, b.bottom, 1];
            path.setAttribute('d', `M${a.x} ${from}V${to + d * 4}`);
            const head = document.createElementNS(NS, 'path');
            head.setAttribute('d', `M${a.x - 4} ${to + d * 5}L${a.x} ${to}L${a.x + 4} ${to + d * 5}Z`);
            head.setAttribute('class', 'head');
            svg.append(head);
          }
          // Side by side: one straight line.
          else if (Math.abs(a.y - b.y) < 4) path.setAttribute('d', `M${a.r} ${a.y}H${b.l}`);
          else {
            // The turn halfway across the gap before the tie fed, so a line passing a column runs straight.
            const turn = b.l - (parseFloat(getComputedStyle(map).columnGap) || 18) / 2;
            path.setAttribute('d', `M${a.r} ${a.y}H${turn}V${b.y}H${b.l}`);
          }
          if (t.winner) path.setAttribute('class', 'won');
          svg.append(path);
        }
      })
    );
    map.prepend(svg);
  };
  const ro = new ResizeObserver(() => requestAnimationFrame(draw));
  ro.observe(map);
}
// Its shape while it's read: the round chips and four ties in grey.
const bracketShape = () =>
  el('div', { class: 'playoffs waiting', 'aria-hidden': 'true' }, [el('div', { class: 'bracket' }, [4, 2, 1].map(n => el('section', { class: 'br-col' }, [el('div', { class: 'br-head' }, [el('i', { class: 'skel' }), el('i', { class: 'skel skel-short' })]), el('div', { class: 'br-ties' }, Array.from({ length: n }, () => el('div', { class: 'br-tie tbd' }, [el('i', { class: 'skel' }), el('i', { class: 'skel' }), el('i', { class: 'skel skel-short' })])))])))]);

// `quiet`: the live tick's read again: no "reading" drawing first, and only
// what changed put in on the page (a card's score and clock), never the
// whole list drawn again every few seconds.
async function loadScores({ quiet = false } = {}) {
  const sc = state.scores;
  const league = sc.league;
  if (league === ALL) return renderScores();
  const key = `${league}|${sc.extra}`;
  sc.loadingKey = key;
  sc.loading = !quiet;
  // A new league: its own stretch of days on the strip.
  if (sc.rangeOf !== league) (sc.range = { from: STRIP.from, to: STRIP.to }), (sc.rangeOf = league);
  if (!quiet) renderScores();
  track([`league:${leagueKey(league)}`], 0.3);
  let events = [];
  try {
    // A live tick between whole reads (every two minutes): only the pages with a game on.
    const live = quiet && sc.fullKey === key && Date.now() - sc.fullAt < 120_000 ? await liveScores(sc) : null;
    events = live || (await fetchScores(sc));
    if (!live) Object.assign(sc, { fullKey: key, fullAt: Date.now() });
  } catch {
    if (sc.loadingKey === key) sc.byDay = 'failed';
    // Asked again once the kit stops holding the failure (a minute), if it's still in view.
    setTimeout(() => state.scores === sc && sc.loadingKey === key && sc.byDay === 'failed' && loadScores(), 61_000);
  }
  if (sc.loadingKey !== key) return;
  sc.loading = false;
  if (sc.byDay !== 'failed' || events.length) {
    applyScores(sc, events);
    // Games past the recent pack's ten days: their months' watch links read
    // now (a small file a month), so a day picked later draws its cards with
    // 愛爾達・重播 already on them, never growing a row after.
    watchMonthsOf(sc.all.filter(e => e.status.state === 'post' && Date.parse(e.start) > Date.now() - 45 * 86_400_000));
    // The day shown: the one asked for, else one with a game on now, else
    // today's or the next game day (however far: a break opens on the next
    // round), else the latest.
    const byDay = sc.byDay;
    const liveDays = sc.days.filter(d => byDay.get(d).some(e => e.status.state === 'in'));
    const liveDay = liveDays.includes(today()) ? today() : liveDays.at(-1);
    const next = sc.days.find(d => d >= today() && byDay.get(d).some(e => e.status.state !== 'post' && !e.status.void));
    // A day picked while the league was loading stays picked (read on its own).
    if (sc.picked && sc.date && !byDay.has(sc.date)) return pickScoresDay(sc.date);
    if (!sc.date || !byDay.has(sc.date)) sc.date = liveDay || next || nearestDay(sc.days) || today();
  }
  if (quiet) quietScores();
  else renderScores();
}
// While set, renderScores changes the page in place (morph), not anew.
let scoresQuiet = false;
function quietScores() {
  scoresQuiet = true;
  try {
    renderScores();
  } finally {
    scoresQuiet = false;
  }
}
// The games grouped by the viewer's day.
function applyScores(sc, events) {
  const now = Date.now();
  events = events.flatMap(e => (e.sessions ? splitWeekend(e, now, locale) : [e]));
  const byDay = new Map();
  for (const e of events.filter(x => !x.status.void || x.kind === 'match')) {
    const d = localDate(Date.parse(e.start));
    if (!byDay.has(d)) byDay.set(d, []);
    byDay.get(d).push(e);
  }
  sc.byDay = byDay;
  sc.all = events;
  notePlayoffGames(events);
  noteCupBadges(events);
  sc.days = [...byDay.keys()].sort();
  tagGroups(sc.league, events, () => state.tab === 'matches' && state.scores === sc && renderScores());
}
// A cup with groups (the Nations League's tiers, the World Cup's): each
// game's group from its table (read once a session), so a game says which
// it is (C 級第 2 組). A league phase of one table says nothing.
const groupsRead = new Map();
function tagGroups(league, events, redraw) {
  if (!LEAGUES[league]?.cup || !hasStandings(league)) return;
  if (!groupsRead.has(league))
    groupsRead.set(
      league,
      standings(league)
        .then(gs => new Map((gs || []).length > 1 ? gs.flatMap(g => g.rows.map(r => [String(r.id), g.name])) : []))
        .catch(() => (groupsRead.delete(league), new Map()))
    );
  groupsRead.get(league).then(of => {
    let changed = false;
    for (const e of events) {
      const g = of.get(String(e.home?.id));
      if (g && g === of.get(String(e.away?.id)) && e.group !== g) {
        e.group = g;
        changed = true;
      }
    }
    if (changed) redraw();
  });
}
// A day picked on the strip or the 📅: shown at once; a day not read yet (an
// ESPN league's, far from now) is read first.
// Each month's watch links these games need (once each); never throws.
function watchMonthsOf(events) {
  const months = new Map();
  for (const e of events) if (watchMonthWanted(e) && !months.has(watchMonthPath(e))) months.set(watchMonthPath(e), e);
  return Promise.all([...months.values()].map(e => loadWatchMonth(e, packJson)));
}
async function pickScoresDay(d) {
  const sc = state.scores;
  // Another day from below the top: the page at its top, as on 首頁 and 全部 (a long day's
  // scroll held over a short one left a screen of black, Jay 2026-11-10).
  if (sc.date !== d) toPageTop();
  sc.date = d;
  sc.picked = true;
  sc.chosen = chosenOf(d, today());
  const l = LEAGUES[sc.league];
  // A day further back than the league's months read: its month's watch
  // links with it (the cards drawn once, with their 愛爾達・重播).
  const at = Date.parse(`${d}T12:00:00`);
  const month = watchMonthsOf([-1, 0, 1].map(k => ({ league: sc.league, start: new Date(at + k * 86_400_000).toISOString(), status: { state: 'post' } })));
  if (sc.byDay instanceof Map && !sc.byDay.has(d) && l.espn && sc.mode === 'days' && within(d, leagueBounds(sc.league))) {
    renderScores();
    // Its US days: the one before, the day, and the one after.
    const us = [-1, 0, 1].map(k => yyyymmdd(new Date(at + k * 86_400_000)));
    const [events] = await Promise.all([scoreboard(sc.league, us).catch(() => []), month]);
    if (state.scores !== sc) return;
    // A weekend read again replaces its sessions (kept apart by their own ids, they were doubled).
    const fresh = new Set(events.map(e => String(e.id)));
    const byId = new Map((sc.all || []).filter(e => !fresh.has(String(e.weekend))).map(e => [e.id, e]));
    for (const e of events) byId.set(e.id, e);
    applyScores(sc, [...byId.values()]);
    // Another day picked meanwhile: that one's on screen.
    if (sc.date !== d) return;
  } else if (sc.byDay instanceof Map && (sc.byDay.get(d) || []).some(e => e.status.state === 'post' && watchMonthWanted(e))) {
    // Read already, its month not yet: waited for a moment at most.
    await Promise.race([month, new Promise(r => setTimeout(r, 1200))]);
    if (state.scores !== sc || sc.date !== d) return;
  }
  renderScores();
}
// 賽事's live tick: an ESPN league's day pages its games on now (or due to
// start) are on, read again over the games held; null when there's none (or
// it isn't such a league), for a whole read. A cup's stretch is three month
// pages (800 KB): one day's page instead.
async function liveScores(sc) {
  const l = LEAGUES[sc.league];
  if (sc.mode !== 'days' || l.kind !== 'match' || !l.espn || l.asia || !Array.isArray(sc.all)) return null;
  const pages = new Set(sc.all.filter(e => e.status.state === 'in' || dueToStart(e)).map(e => e.usDay || usDayOf(e.start)).filter(Boolean));
  if (!pages.size) return null;
  const fresh = await scoreboard(sc.league, [...pages]).catch(() => null);
  // Unread this time: the games held, as they were.
  if (!fresh) return sc.all;
  const byId = new Map(fresh.map(e => [e.id, e]));
  const out = [];
  for (const e of sc.all) {
    if (byId.has(e.id)) out.push(byId.get(e.id)), byId.delete(e.id);
    else if (!pages.has(e.usDay)) out.push(e);
  }
  return [...out, ...byId.values()];
}
// Which events to read for the league as sc stands (sc.extra: how far).
async function fetchScores(sc) {
  const league = sc.league;
  const l = LEAGUES[league];
  let events = [];
  {
    if (l.kind !== 'match') {
      sc.mode = 'event';
      // The season's schedule, with the current event's live copy on top.
      const [season, current] = await Promise.all([seasonEvents(league), scoreboard(league).catch(() => [])]);
      const byId = new Map(season.map(e => [e.id, e]));
      for (const e of current) byId.set(e.id, e);
      events = [...byId.values()];
    } else if (l.asia) {
      // CPBL: the months around now, more with ‹ and ›.
      sc.mode = 'days';
      events = await asiaEvents(league, sc.extra);
      // Out of season (CPBL in December): back to its last games, as an ESPN league's strip ends on
      // its last days (Jay 11-30: "這個聯賽近期沒有比賽" and nothing else), up to four months more.
      for (let more = 1; more <= 4 && !events.some(e => e.status?.state === 'post'); more++) events = await asiaEvents(league, sc.extra + more).catch(() => events);
    } else {
      sc.mode = 'days';
      const cal = await seasonCalendar(league).catch(() => null);
      if (cal?.months) {
        // A cup: the last month, this one and the next (more with ‹ and ›).
        const now = Date.now();
        events = await scoreboard(league, monthsBetween(now - (31 + 31 * sc.extra) * 86_400_000, now + (31 + 31 * sc.extra) * 86_400_000));
      } else {
        // The game days of the last week and next fortnight, and in any case
        // the last few before today and the next few after (a break between
        // rounds never leaves the strip empty); more with ‹ and ›.
        const all = cal?.days || [];
        const tt = yyyymmdd(new Date());
        const t0 = yyyymmdd(new Date(Date.now() - 6 * 86_400_000));
        const t1 = yyyymmdd(new Date(Date.now() + 14 * 86_400_000));
        const before = all.filter(d => d < tt);
        const after = all.filter(d => d >= tt);
        const usDays = [...new Set([...all.filter(d => d >= t0 && d <= t1), ...before.slice(-(3 + 4 * sc.extra)), ...after.slice(0, 4 + 4 * sc.extra)])].sort();
        events = usDays.length ? await scoreboard(league, usDays) : await scoreboard(league);
      }
    }
  }
  return events;
}

// 賽事's search: a sheet with the field at its top (it keeps its focus and
// caret while typing), the results drawn under it.
let searchOut = null;
let clearSearch = () => {};
function openSearch() {
  const s = sheet(L({ zh: '搜尋', en: 'Search' }));
  const input = el('input', { type: 'search', inputmode: 'search', enterkeyhint: 'search', autocomplete: 'off', placeholder: t('searchPlaceholder'), 'aria-label': t('searchPlaceholder') });
  const clear = el('button', { class: 'q-search-clear', type: 'button', 'aria-label': t('close'), text: '✕', onclick: () => ((input.value = ''), input.dispatchEvent(new Event('input')), input.focus()) });
  let timer = 0;
  // The European cups' clubs, ready before a search needs them.
  europeanClubs().catch(() => {});
  searchOut = el('div', { class: 'search-out' });
  input.addEventListener('input', () => {
    state.scores.q = input.value.trim();
    clearTimeout(timer);
    // Asked once typing pauses, not at every letter (each would be a read of its own).
    timer = setTimeout(() => (state.scores.q ? runSearch(state.scores.q) : put(searchOut)), 450);
  });
  clearSearch = () => s.close();
  s.dialog.addEventListener('close', () => {
    clearTimeout(timer);
    state.scores.q = '';
    searchOut = null;
    clearSearch = () => {};
  });
  put(s.body, el('label', { class: 'q-search fx-search' }, [input, clear]), searchOut);
  input.focus();
}

// Search: leagues by name, then ESPN's teams and players (a Chinese query is
// read in English first: "洋基" finds the Yankees).
let searchSeq = 0;
// A found league, team or player: its picture on a white tile, the name, where it plays.
const findRow = (pic, title, sub, onclick) => el('button', { class: 'q-ritem chevron find-row', type: 'button', onclick }, [el('span', { class: 'pic-tile' }, [pic]), el('span', { class: 'q-ritem-text' }, [el('span', { class: 'q-ritem-title', text: title }), el('small', { text: sub })])]);
async function runSearch(query, again = false) {
  const box = searchOut;
  if (!box) return;
  const seq = ++searchSeq;
  const leagues = findLeagues(query);
  const paint = (found, busy) =>
    put(
      box,
      leagues.length ? section(t('leagues'), el('div', { class: 'q-rowcard' }, leagues.slice(0, 8).map(k => findRow(leagueMark(k, 'lg-mark mid'), leagueName(k, locale), L(SPORTS[LEAGUES[k].sport]), () => openScores(k))))) : null,
      found?.teams.length ? section(t('teamsFound'), el('div', { class: 'q-rowcard' }, found.teams.slice(0, 10).map(x => findRow(logo(x.logo, x.name, 'sm'), localSide(x.league, { name: x.name }).name, leagueName(x.league, locale), () => openTeam(x.league, x.id, x))))) : null,
      found?.players.length ? section(t('playersFound'), el('div', { class: 'q-rowcard' }, found.players.slice(0, 10).map(x => findRow(personPic(x, x.league, 'sm round'), x.name, leagueName(x.league, locale), () => openPlayer(x.league, x.id))))) : null,
      busy
        ? spinner()
        : found?.failed
          ? kitUI.empty({ title: t('searchFailed'), action: { label: t('retry'), onTap: () => runSearch(query) } })
          : !leagues.length && !found?.teams.length && !found?.players.length
            ? empty(t('noResults'))
            : null
    );
  // One letter: leagues only (ESPN's search answers nothing for one).
  if ([...query].length < 2) return paint({ teams: [], players: [] }, false);
  paint(null, true);
  let q = query;
  // In Chinese: the teams whose Chinese name has the words (皇家 → Real
  // Madrid, Real Sociedad, Real Betis…), each searched by its English name,
  // and the words translated for anything else (a player's name). A machine
  // translation alone turned 皇家 into "Royal".
  const byName = /[\u3400-\u9fff]/.test(query) ? teamsByZh(query, 5) : [];
  if (/[\u3400-\u9fff]/.test(query)) q = await translate(query, 'en', 'zh-TW').catch(() => query);
  // A search that couldn't be read says so (never "nothing matches"), and is asked again once a little later.
  const lists = await Promise.all([...byName.map(x => searchEspn(x.name).catch(() => null)), searchEspn(q).catch(() => null)]);
  const read = lists.filter(Boolean);
  const seen = new Set();
  const once = list => list.filter(x => !seen.has(`${x.league}:${x.slug || ''}:${x.id}`) && seen.add(`${x.league}:${x.slug || ''}:${x.id}`));
  const found = read.length ? { teams: once(read.flatMap(f => f.teams)), players: once(read.flatMap(f => f.players)) } : { teams: [], players: [], failed: true };
  if (seq !== searchSeq || state.scores.q !== query) return;
  const within = (p, fallback) => Promise.race([p, new Promise(r => setTimeout(() => r(fallback), 3_000))]);
  // A club or a footballer of a league Orbit Sports doesn't have (Real
  // Madrid, Benfica, their players) is shown in the European cup the club
  // plays in this season. The cups' clubs are one list, read when 賽事 opens:
  // a club is placed at once. A player takes a read of their own: the first
  // few within 3 s, on their own (a search for "madrid" finds eight
  // footballers of other leagues; waiting on them all lost Real Madrid too).
  if ([...(found.teams || []), ...(found.players || [])].some(x => !x.league)) {
    const cups = (await within(europeanClubs(), null).catch(() => null)) || new Map();
    const players = found.players.some(x => !x.league) ? await within(placePlayers(found.players, cups, clubOfPlayer), null).catch(() => null) : found.players;
    if (seq !== searchSeq || state.scores.q !== query) return;
    found.teams = placeTeams(found.teams, cups);
    found.players = players || found.players.filter(x => x.league);
  }
  // A footballer found in a cup (Haaland in the Nations League over a break)
  // is shown in their club's league, before the list is drawn (never moving
  // after it); one not read within 3 s stays where ESPN put them.
  if (found.players?.length) {
    const homes = await within(Promise.all(found.players.slice(0, 10).map(x => playerHome(x.league, x.id).catch(() => x.league))), null);
    if (seq !== searchSeq || state.scores.q !== query) return;
    if (homes) found.players = found.players.map((x, i) => (homes[i] ? { ...x, league: homes[i] } : x));
  }
  if (!box.isConnected) return;
  paint(found, false);
  if (found.failed && !again) setTimeout(() => seq === searchSeq && state.scores.q === query && runSearch(query, true), 16_000);
}

// Sessions grouped back into their weekends (in the order given).
function weekends(list) {
  const out = new Map();
  for (const e of list) {
    const key = e.weekend || e.id;
    if (!out.has(key)) out.set(key, []);
    out.get(key).push(e);
  }
  return [...out.values()];
}
// A race weekend as a card (Jay 2026-11-03: the first take, its days side by
// side, was "flat and all text"; columns of uneven height left gaps under
// short days). Now three parts, every card the same shape:
// - the head: the flag, the name, the circuit, the dates at the right;
// - a panel: what to look at now, the circuit's outline beside it: the next
//   session and a countdown that runs (to the minute), or the session on in
//   the live colour, or (over) the podium, the winner's face first;
// - the weekend as a line of stops, one even column a session: a dot on the
//   line (practice small, qualifying and sprints bigger, the race chequered),
//   the line filled as far as the weekend has run; under each its name, then
//   its day and time, or once it's over who topped it (最快 / 桿位 / 冠軍) on
//   their team's colour.
// One card, one tap: the session on, else the next to come, else (over) the
// race; its sheet has the others a tap away.
const WK_TRACKS = 'sports.wkTrack.v1';
const wkTracks = readJson(WK_TRACKS, {}) || {};
// A circuit's outline as a polyline's points in a W×H box, turned a quarter
// where that draws it bigger (from the same MultiViewer drawing the
// weekend's sheet uses).
function trackPoints(c, W = 120, H = 72, pad = 5) {
  const best = [c.rotation, c.rotation + 90]
    .map(r => {
      const a = ((Number(r) + 90) * Math.PI) / 180;
      const pts = c.x.map((x, i) => [x * Math.cos(a) - c.y[i] * Math.sin(a), c.y[i] * Math.cos(a) + x * Math.sin(a)]);
      const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
      const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
      const k = Math.min((W - pad * 2) / (x1 - x0 || 1), (H - pad * 2) / (y1 - y0 || 1));
      return { k, pts, x0, x1, y0, y1 };
    })
    .sort((a, b) => b.k - a.k)[0];
  const { k, pts, x0, x1, y0, y1 } = best;
  const ox = (W - (x1 - x0) * k) / 2, oy = (H - (y1 - y0) * k) / 2;
  const step = Math.max(1, Math.floor(pts.length / 160));
  return pts.filter((_, i) => i % step === 0).map(([x, y]) => `${(ox + (x - x0) * k).toFixed(1)},${(oy + (y - y0) * k).toFixed(1)}`).join(' ');
}
const trackSvg = pts => `<svg viewBox="0 0 120 72" aria-hidden="true"><polyline class="wk-track-edge" points="${pts}"/><polyline class="wk-track-line" points="${pts}"/><circle class="wk-track-start" cx="${pts.split(' ')[0].split(',')[0]}" cy="${pts.split(' ')[0].split(',')[1]}" r="3"/></svg>`;
// The outline's box: drawn at once from the phone's copy, else read once the
// card is near the screen and faded in (the box holds its size: nothing moves).
let wkSeen = null;
const wkWanted = new WeakMap();
function trackBox(day, start) {
  const box = el('span', { class: 'wk-track' });
  if (wkTracks[day]) {
    box.innerHTML = trackSvg(wkTracks[day]);
    return box;
  }
  const load = () =>
    weekendCircuit(start)
      .then(c => {
        if (!c?.x?.length) return;
        wkTracks[day] = trackPoints(c);
        writeJson(WK_TRACKS, wkTracks);
        for (const b of document.querySelectorAll(`.wk-track[data-day="${day}"]:empty`)) {
          b.innerHTML = trackSvg(wkTracks[day]);
          b.classList.add('in');
        }
      })
      .catch(() => {});
  box.dataset.day = day;
  if (typeof IntersectionObserver !== 'function') {
    load();
    return box;
  }
  wkSeen ||= new IntersectionObserver(
    seen => {
      for (const x of seen) {
        if (!x.isIntersecting) continue;
        wkSeen.unobserve(x.target);
        const go = wkWanted.get(x.target);
        wkWanted.delete(x.target);
        go?.();
      }
    },
    { rootMargin: '300px 0px' }
  );
  wkWanted.set(box, load);
  wkSeen.observe(box);
  return box;
}
// How long until a session starts: days and hours, hours and minutes, or minutes (numbers big, units small).
function untilParts(ms) {
  const en = locale === 'en';
  const m = Math.max(0, Math.ceil(ms / 60_000));
  const d = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60), mm = m % 60;
  const u = (zh, e) => (en ? e : zh);
  if (d >= 7) return [[d, u('天', d === 1 ? 'day' : 'days')]];
  if (d >= 1) return [[d, u('天', 'd')], [h, u('時', 'h')]];
  if (h >= 1) return [[h, u('時', 'h')], [mm, u('分', 'm')]];
  return [[mm || 1, u('分', 'm')]];
}
const countdown = at => {
  const node = el('span', { class: 'wk-count num', 'data-at': String(at) });
  paintCount(node);
  wkTick();
  return node;
};
function paintCount(node) {
  const parts = untilParts(Number(node.dataset.at) - Date.now());
  const text = parts.map(([n, u]) => `${n}${u}`).join(' ');
  if (node.dataset.text === text) return;
  node.dataset.text = text;
  node.replaceChildren(...parts.flatMap(([n, u]) => [el('b', { text: String(n) }), el('small', { text: u })]));
}
// One beat for every countdown on the page, in place (stopped when none is left).
let wkTimer = 0;
function wkTick() {
  if (wkTimer) return;
  wkTimer = setInterval(() => {
    const all = document.querySelectorAll('.wk-count[data-at]');
    if (!all.length) {
      clearInterval(wkTimer);
      wkTimer = 0;
      return;
    }
    for (const n of all) paintCount(n);
  }, 20_000);
}
// Who topped a session, and what that's called.
const topOf = x => (x.sessions?.find(s => s.abbr === x.sessionKey) || (x.sessions?.length === 1 ? x.sessions[0] : null))?.field?.[0] || null;
const codeOf = p => (/^[A-Z]{3}$/.test(p?.abbr || '') ? p.abbr : String(p?.en || p?.name || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').split(/\s+/).pop().slice(0, 3).toUpperCase());
const teamColor = p => f1Driver(p?.en || p?.name || '').color;
const SESSION_KIND = k => (k === 'Race' ? 'race' : ['Qual', 'SS', 'SQ', 'SR'].includes(k) ? 'big' : 'practice');
export function weekendCard(sessions) {
  const e = sessions[0];
  const list = [...sessions].sort((a, b) => a.start.localeCompare(b.start));
  const race = list.find(x => x.sessionKey === 'Race') || list.at(-1);
  const done = list.every(x => x.status.state === 'post');
  const on = list.find(x => x.status.state === 'in');
  const coming = on ? null : list.find(x => x.status.state === 'pre');
  const open = on || coming || race;
  const en = locale === 'en';
  const dayOf = x => localDate(Date.parse(x.start));
  const md = d => { const x = new Date(`${d}T12:00:00`); return `${x.getMonth() + 1}/${x.getDate()}`; };
  const wd = d => new Date(`${d}T12:00:00`).toLocaleDateString(en ? 'en-US' : 'zh-TW', { weekday: 'short' });
  const near = d => (d === today() ? t('today') : d === addDays(today(), 1) ? t('tomorrow') : '');
  const sname = x => { const n = SESSION_NAMES[x.sessionKey]; return n ? n.short[en ? 'en' : 'zh'] : x.session || ''; };
  const first = dayOf(list[0]), last = dayOf(list.at(-1));
  const head = el('div', { class: 'wk-card-head' }, [
    el('div', { class: 'wk-card-top' }, [raceFlag(e), el('strong', { class: 'wk-card-name', text: e.name }), el('span', { class: 'wk-when num', text: first === last ? md(first) : `${md(first)} – ${md(last)}` })]),
    e.venue ? el('small', { class: 'wk-card-line', text: e.venue }) : null
  ]);
  // The panel: on now, next (with its countdown), or the podium.
  let panel;
  if (on) {
    const mins = Math.max(0, Math.round((Date.now() - Date.parse(on.start)) / 60_000));
    panel = [
      el('span', { class: 'wk-kick live' }, [el('i', { class: 'wk-live-dot' }), L({ zh: '進行中', en: 'Live now' })]),
      el('strong', { class: 'wk-big', text: sname(on) }),
      // (「已進行 1 小時 26 分」, never 「已 86 分」: Jay 12-06.)
      el('small', { class: 'wk-sub num', text: L({ zh: `${timeText(on)} 開始・已進行 ${mins >= 60 ? `${Math.floor(mins / 60)} 小時 ${mins % 60} 分` : `${mins} 分鐘`}`, en: `Started ${timeText(on)} · ${mins >= 60 ? `${Math.floor(mins / 60)} h ${mins % 60} min` : `${mins} min`} in` }) })
    ];
  } else if (coming) {
    const d = dayOf(coming);
    const firstOne = coming === list[0];
    panel = [
      el('span', { class: 'wk-kick' }, [firstOne ? L({ zh: '首場', en: 'First up' }) : L({ zh: '下一場', en: 'Next' }), ' · ', el('b', { text: sname(coming) })]),
      countdown(Date.parse(coming.start)),
      el('small', { class: 'wk-sub num', text: `${near(d) || wd(d)} ${md(d)} ${timeText(coming)}` })
    ];
  } else {
    const field = race.sessions?.find(s => s.abbr === race.sessionKey)?.field || [];
    const [p1, p2, p3] = field;
    panel = p1
      ? [
          el('span', { class: 'wk-kick', text: L({ zh: '冠軍', en: 'Winner' }) }),
          el('span', { class: 'wk-winner' }, [personPic(p1, e.league, 'sm round'), el('strong', { class: 'wk-big', text: String(p1.short || p1.name || '').replace(/^\p{Lu}\.\s*/u, '') })]),
          el('span', { class: 'wk-sub wk-podium' }, [p2, p3].filter(Boolean).map((p, i) => el('span', { class: 'wk-pod' }, [el('em', { class: 'num', text: String(i + 2) }), el('i', { class: 'wk-team', style: `--team:${teamColor(p)}` }), codeOf(p)])))
        ]
      : [el('span', { class: 'wk-kick', text: L({ zh: '已結束', en: 'Over' }) }), el('strong', { class: 'wk-big', text: sname(race) }), el('small', { class: 'wk-sub', text: L({ zh: '成績整理中', en: 'Results to come' }) })];
  }
  // The stops.
  // (The next stop marked only on a weekend this week: every card a month ahead marked read as noise.)
  const soon = coming && Date.parse(coming.start) - Date.now() < 7 * 86_400_000;
  const state = x => (x.status.state === 'in' ? 'live' : x.status.state === 'post' ? 'done' : x === coming && soon ? 'next' : 'later');
  const ran = x => ['live', 'done'].includes(state(x));
  const stops = list.map((x, i) => {
    const st = state(x);
    const d = dayOf(x);
    const top = st === 'done' ? topOf(x) : null;
    const role = x.sessionKey === 'Race' || x.sessionKey === 'SR' ? L({ zh: '冠軍', en: 'Won' }) : ['Qual', 'SS', 'SQ'].includes(x.sessionKey) ? L({ zh: '桿位', en: 'Pole' }) : L({ zh: '最快', en: 'Top' });
    return el('span', { class: `wk-stop ${SESSION_KIND(x.sessionKey)} ${st}${i && ran(x) ? ' fill-l' : ''}${list[i + 1] && ran(list[i + 1]) ? ' fill-r' : ''}${i === 0 ? ' first' : ''}${i === list.length - 1 ? ' last' : ''}` }, [
      el('i', { class: 'wk-dot' }),
      el('small', { class: 'wk-stop-k', text: sname(x) }),
      top
        ? el('small', { class: 'wk-stop-d', text: role })
        : el('small', { class: `wk-stop-d${d === today() ? ' today' : ''}`, text: near(d) || wd(d) }),
      top
        ? el('span', { class: 'wk-stop-t wk-code', style: `--team:${teamColor(top)}`, text: codeOf(top) })
        : el('span', { class: 'wk-stop-t num', text: st === 'live' ? L({ zh: '進行中', en: 'Live' }) : st === 'done' ? '✓' : timeText(x) })
    ]);
  });
  return el('button', { class: `q-card wk-card${on ? ' live' : ''}${done ? ' done' : ''}`, type: 'button', disabled: open?.status?.void ? true : null, onclick: () => openEvent(open) }, [
    head,
    el('div', { class: `wk-panel${on ? ' live' : ''}` }, [el('span', { class: 'wk-panel-text' }, panel), trackBox(dayOf(race), race.start)]),
    el('div', { class: 'wk-rail', style: `--n:${stops.length}` }, stops)
  ]);
}

// A league's rounds read: the page drawn again once (every game on it asked
// for them, and each drew the whole page again: 18 redraws on a cup night).
let roundsTimer = 0;
const roundsIn = () => {
  clearTimeout(roundsTimer);
  roundsTimer = setTimeout(() => state.tab === 'matches' && renderScores());
};
// The league rail: made once for its leagues and language, the chosen one
// marked in place on every redraw after (made again each time, its thirty
// logos were most of a league switch's freeze on a phone; kept, it also
// keeps its scroll).
let railKept = null;
function leagueRail(rail) {
  // (A line between the leagues followed, first, and the rest.)
  const mine = rail.findIndex(k => !state.prefs.leagues.includes(k));
  const key = `${locale}|${rail.join()}|${mine}`;
  if (railKept?.key !== key) {
    const pick = k => pickLeague(k);
    const chip = k => el('button', { class: 'q-chip', type: 'button', 'data-league': k, 'aria-pressed': 'false', onclick: () => pick(k) }, [leagueMark(k), locale === 'en' ? leagueName(k, locale) : shortLeague(k)]);
    railKept = {
      key,
      node: el('div', { class: 'q-chips league-rail q-slim-rest' }, [
        el('button', { class: 'q-chip search-chip', type: 'button', 'aria-label': L({ zh: '搜尋', en: 'Search' }), html: icon('search'), onclick: openSearch }),
        el('button', { class: 'q-chip all-chip', type: 'button', 'data-league': ALL, 'aria-pressed': 'false', text: t('f_all'), onclick: () => state.scores.league !== ALL && openAll(state.scores.chosen || today()) }),
        ...rail.flatMap((k, i) => (i && i === mine ? [el('span', { class: 'rail-gap', 'aria-hidden': 'true' }), chip(k)] : [chip(k)]))
      ])
    };
  }
  railKept.node.__kept = true;
  for (const chip of railKept.node.querySelectorAll('[data-league]')) chip.setAttribute('aria-pressed', String(chip.dataset.league === state.scores.league));
  return railKept.node;
}
// A league opened from a page of it (a game's, team's or player's sheet,
// by the league's name at its top): 賽事 on that league, the sheets put
// away (Jay 2026-10-30: every page leads to the others).
function openLeague(k, view = null) {
  if (!LEAGUES[k]) return;
  kitUI.usageCount?.('standings', k);
  for (const d of document.querySelectorAll('dialog[open]')) d.close();
  if (state.scores.league !== k) pickLeague(k, view);
  else if (view) state.scores.view = view;
  if (state.tab !== 'matches') showTab('matches');
  else renderScores();
}
// A league of 賽事's rail opened (`view`: on that tab, else the one open now where it has it).
function pickLeague(k, view = null) {
  const sc = state.scores;
  if (sc.league === k) return;
  // Another league from below the top: its page at its top, as another day's (the rail sticks
  // under the status bar, so the chip tapped stayed under the finger at the long page's scroll,
  // and the league's shorter page sat above a screen of nothing; Jay 12-28).
  toPageTop();
  // (`asked`: chosen on purpose, out of season or not: never moved on to a league that's on.)
  state.scores = { ...sc, sport: LEAGUES[k].sport, league: k, asked: k, season: null, date: sc.chosen || null, picked: false, byDay: null, days: [], extra: 0, stage: 'all', touched: true, view: view || (hasStandings(k) || sc.view === 'bracket' ? sc.view : 'games') };
  loadScores();
}
function scoresRail() {
  const mine = new Set(state.prefs.leagues);
  // Every league on one rail, theirs first (in their order), then by what's
  // at stake and how watchable in Taiwan (leagues.mjs byStakes); the search
  // first of all, then 全部.
  // (Every league, out of season too, at the rail's end: never one gone, Jay 11-26: MLB followed in
  // November, then 中華職棒 after its 台灣大賽, could be found nowhere in 賽事.)
  // (Theirs together in front, in season or not: leagues.mjs railOrder.)
  const rest = Object.keys(SPORTS).flatMap(sp => leaguesOf(sp)).filter(k => !mine.has(k));
  return railOrder(byStakesMine(state.prefs.leagues.filter(k => LEAGUES[k]), leagueBounds, today()), byStakes(rest, leagueBounds, today()), seasonOf);
}
// The play-offs' games not listed yet, their days known (Jay 12-03, MLS: no 下一輪 apart, "just put
// it on schedule"): each tie's game as playoffs.mjs draws it (a side through, or the two still
// playing for the place, its time 待定) on its round's first day, as any game of that day. Not
// once the league lists the tie's own game (a side of it in a game of that round).
function bracketGames(league) {
  const model = brackets.get(league)?.model;
  if (!model || model.mode !== 'live') return [];
  const listed = [...(state.scores.byDay?.values() || [])].flat().filter(e => e?.league === league);
  const has = (r, t) => listed.some(e => e.round?.key === r.key && [e.home, e.away].some(x => !undecided(x) && (t.sides || []).some(s => s && String(s.id) === String(x.id))));
  const roundListed = r => r.ties.length === 1 && listed.some(e => e.round?.key === r.key);
  return model.rounds.flatMap(r => (roundListed(r) ? [] : r.ties.filter(t => t?.next?.tbd && !has(r, t)).map(t => t.next)));
}
// A game the league lists with a side not known yet (ESPN's TBD): that side as the bracket has it
// (playoffs.mjs optionsFor); the bracket not read yet, read now (ctx.optionsReady).
function withOptions(e) {
  if (e?.kind !== 'match' || !(undecided(e.home) || undecided(e.away)) || !hasBracket(e.league)) return e;
  const model = brackets.get(e.league)?.model;
  if (!model) return (loadBracket(e.league), e);
  return optionsFor(model, e);
}
ctx.withOptions = withOptions;
ctx.optionsReady = league => (hasBracket(league) ? bracketModel(league).catch(() => null) : Promise.resolve(null));
function renderScores() {
  if (!S) return void sheets().then(() => state.tab === 'matches' && renderScores(), () => {});
  const sc = state.scores;
  if (sc.league === ALL) return renderAll();
  // A sport or league with nothing on now: the first one that has.
  // (Not one opened on purpose, out of season or not: 搜尋's 中華職棒 opened MLB, 11-12.)
  if (activeSet && !isActive(sc.league) && sc.asked !== sc.league) {
    const sport = isActiveSport(sc.sport) ? sc.sport : shownSports()[0];
    const league = shownLeaguesOf(sport).find(k => LEAGUES[k].top) || shownLeaguesOf(sport)[0];
    if (league) {
      state.scores = { ...sc, sport, league, date: sc.chosen || null, picked: false, byDay: null, days: [], extra: 0, stage: 'all', view: hasStandings(league) ? sc.view : 'games' };
      return loadScores();
    }
  }
  const box = $('panel-matches');
  const mine = new Set(state.prefs.leagues);
  const leagueChips = leagueRail(scoresRail());
  let strip = null;
  let list;
  let stages = null;
  loadBracket(sc.league);
  warmTable(sc.league);
  // Every league with playoffs has the tab from the start (its shape while it's read).
  const po = brackets.get(sc.league);
  const rounds = po?.model?.rounds || [];
  const reading = hasBracket(sc.league) && !po?.model;
  const knockView = sc.view === 'bracket' && hasBracket(sc.league) && (rounds.length > 0 || reading);
  const poKey = sc.league;
  const shown = brackets.get(poKey);
  const shownRounds = shown?.model?.rounds || [];
  const poFailed = !shown?.model && shown?.failed && shown.fails > 1 && !shown.loading;
  const tableView = !knockView && sc.view === 'table' && hasStandings(sc.league);
  // The NBA's 排名: the league's table or the NBA Cup's, a chip each.
  const cupChips = tableView && sc.league === 'nba' ? segmented([['league', L({ zh: '聯盟', en: 'League' })], ['cup', L({ zh: 'NBA 盃', en: 'NBA Cup' })]], cupShown(sc) ? 'cup' : 'league', v => ((state.scores.stand = v), renderScores()), '', { chips: true }) : null;
  if (cupShown(sc)) loadBracket(CUP);
  const leadersView = !knockView && !tableView && sc.view === 'leaders' && leagueStats(sc.league);
  if (leadersView) list = leadersOf(sc.league);
  else if (knockView) list = el('div', { class: 'po-wrap' }, [shownRounds.length ? playoffView(shown.model, poKey) : poFailed ? empty(t('failed')) : bracketShape()]);
  else if (tableView && cupChips) list = [cupChips, cupShown(sc) ? cupOf() : tableOf(sc.league)];
  else if (tableView) list = tableOf(sc.league);
  else if (sc.byDay == null || sc.loading) list = spinner();
  else if (sc.byDay === 'failed') list = empty(t('failed'));
  else if (sc.mode === 'event') {
    const events = [...sc.byDay.values()].flat().sort((a, b) => a.start.localeCompare(b.start));
    const now = Date.now();
    const current = events.filter(e => e.status.state === 'in');
    const next = events.filter(e => e.status.state === 'pre' && Date.parse(e.end || e.start) > now - 86_400_000);
    const past = events.filter(e => e.status.state === 'post').reverse();
    // A race series: one card per weekend (its sessions inside), not a row per session.
    const racing = LEAGUES[sc.league]?.sport === 'racing';
    const block = (title, list) => section(title, el('div', { class: 'q-card list game-grid' }, list.map(e => eventRow(e, { league: false }))));
    // A race series: one card per weekend (its sessions inside), placed by
    // the whole weekend: on while a session is, to come while one is (its
    // practice over or not), over once they all are.
    const wkBlock = (title, list) => section(title, el('div', { class: 'wk-cards' }, list.map(weekendCard)));
    const wks = racing ? weekends(events) : [];
    const wkNow = wks.filter(w => w.some(x => x.status.state === 'in'));
    const wkNext = wks.filter(w => !wkNow.includes(w) && w.some(x => x.status.state === 'pre' && Date.parse(x.end || x.start) > now - 86_400_000));
    const wkPast = wks.filter(w => !wkNow.includes(w) && !wkNext.includes(w)).reverse();
    list = !events.length
      ? empty(t('noEvents'))
      : racing
        ? (() => {
            // 接下來 or 已結束, one at a time (a season's every weekend in one
            // list put the finished ones a long scroll down); the one on, in both.
            const part = sc.racePart === 'past' && wkPast.length ? 'past' : wkNext.length ? 'next' : 'past';
            const pick = wkNext.length && wkPast.length ? segmented([['next', t('upcomingEvents')], ['past', t('pastEvents')]], part, v => ((state.scores.racePart = v), renderScores()), 'views race-part') : null;
            // (Each its own part of the page: a swipe slides the weekends, never the switch.)
            return [wkNow.length ? wkBlock(t('liveNow'), wkNow) : null, pick, pick ? el('div', { class: 'wk-cards' }, (part === 'next' ? wkNext : wkPast).map(weekendCard)) : part === 'next' ? wkBlock(t('upcomingEvents'), wkNext) : wkBlock(t('pastEvents'), wkPast)].filter(Boolean);
          })()
        : el('div', {}, [
            current.length ? block(t('liveNow'), current) : null,
            next.length ? block(t('upcomingEvents'), next) : null,
            past.length ? block(t('pastEvents'), past) : null
          ]);
  } else if (!sc.days.length) list = empty(t('noGamesSeason'));
  else {
    // The same date strip as 首頁: the league's game days, more of them as
    // it's scrolled near either end, and 📅 for any day.
    // The season's game days, all of them (the nightly pack), so it scrolls
    // freely and stops at the season's ends; the days read so far meanwhile.
    const league = sc.league;
    const season = leagueDays(league, () => state.tab === 'matches' && state.scores.league === league && renderScores());
    // (The play-offs' games not listed yet on their days too: bracketGames.)
    const later = bracketGames(league);
    const only = new Set([...sc.days, ...(season || []), ...later.map(g => localDate(Date.parse(g.start)))]);
    put(scoresBarEl, dateStrip(sc.date, pickScoresDay, { only, range: sc.range, bounds: leagueBounds(league) }));
    strip = scoresBarEl;
    const order = { in: 0, pre: 1, post: 2 };
    // (A series game no longer needed gone, as the day's copy may not know it yet.)
    const games = [...(sc.byDay.get(sc.date) || []), ...later.filter(g => localDate(Date.parse(g.start)) === sc.date)].filter(e => !notNeeded(freshGame(e))).sort((a, b) => order[a.status.state] - order[b.status.state] || a.start.localeCompare(b.start));
    // A filter by stage only when this day has games of more than one (a cup
    // night among regular-season games): the season's preseason and regular
    // season are never on the same day, so a filter by those picks nothing.
    const keys = [...new Set(games.map(e => stageOf(e).key).filter(Boolean))];
    if (!keys.includes(sc.stage)) sc.stage = 'all';
    if (keys.length > 1) {
      stages = segmented([['all', t('f_all')], ...keys.map(k => [k, stageOf(games.find(e => stageOf(e).key === k))[locale === 'en' ? 'en' : 'zh']])], sc.stage, v => ((state.scores.stage = v), renderScores()), 'scroll stage-filter');
    }
    const shown = sc.stage === 'all' ? games : games.filter(e => stageOf(e).key === sc.stage);
    // A football league's day: its matchweek (第 6 輪, or 第 6–7 輪 across a
    // postponed game), a cup's league-phase matchday (第 2 比賽日).
    const weeks = [...new Set(shown.map(e => weekOf(e, roundsIn)).filter(Boolean))].sort((a, b) => a - b);
    const wk = weeks.length ? roundLabel(sc.league, weeks[0], weeks.at(-1), locale) : '';
    // The first screen's games at once, the rest a few at a time after (a
    // cup night's 18 drawn at once froze a league switch for most of a second
    // on a phone). A quiet refresh redraws in place, every game at once.
    const row = e => eventRow(e, { league: false, day: false });
    // (On a wide page the games stand in columns, filled down each in turn:
    // there every game at once, since each few added after dealt the columns
    // again and the cards hopped from one to another: Jay 2026-11-06, an iPad.)
    const whole = scoresQuiet || document.documentElement.classList.contains('q-wide');
    const card = shown.length ? el('div', { class: 'q-card list game-grid' }, (whole ? shown : shown.slice(0, FIRST_ROWS)).map(row)) : null;
    // (Its 推薦 not known yet: the rows in their shape, drawn whole with their pills once read.)
    if (card && !picksReady(sc.date)) kitUI.waiting(card);
    else if (card && !whole) moreRows(card, shown.slice(FIRST_ROWS), row);
    // (The NFL's last weeks: days the league hasn't set yet, all on one day in ESPN's list, Jay 12-29.)
    const flex = [...new Set(shown.flatMap(flexDays))].sort();
    const unset = flex.length ? el('p', { class: 'day-note', text: L({ zh: `日期和時間還沒排定，會在 ${flex.map(d => dayLabel(d).split(' ')[0]).join(' 或 ')} 開打`, en: `Day and time not set yet: ${flex.map(d => dayLabel(d).split(' ')[0]).join(' or ')}` }) }) : null;
    list = el('div', {}, [el('p', { class: 'day-head', text: [dayLabel(sc.date, { long: true }), wk, t('gamesN', { n: shown.length })].filter(Boolean).join(' · ') }), unset, card || empty(t('noGames'))]);
  }
  // The league as the page's head: its name, following it at the right.
  const name = leagueName(sc.league, locale);
  const head = pageHead(name, S.followButton(() => mine.has(sc.league), () => (toggleLeague(sc.league), renderScores()), t('followLeague')));
  if (name.length > (locale === 'en' ? 14 : 7)) head.classList.add('long');
  const viewList = [['games', t('schedule')], ...(hasStandings(sc.league) ? [['table', t('table')]] : []), ...(rounds.length || reading ? [['bracket', LEAGUES[sc.league].cup ? L({ zh: '淘汰賽', en: 'Knockouts' }) : L({ zh: '季後賽', en: 'Playoffs' })]] : []), ...(leagueStats(sc.league) ? [['leaders', L({ zh: '數據', en: 'Stats' })]] : [])];
  const viewNow = knockView ? 'bracket' : tableView ? 'table' : leadersView ? 'leaders' : 'games';
  // (Its picks set on the page's state as it is then, never this drawing's: replaced meanwhile (a read on
  // coming back to the app), a tap on 排名 or 季後賽 set the old one and nothing moved, Jay 12-19.)
  const views = viewList.length > 1 ? segmented(viewList, viewNow, v => ((state.scores.view = v), renderScores()), 'views') : null;
  const other = tableView || knockView || leadersView;
  // (For the page's swipe: days only, on 賽程 with its date strip; a race series has none.)
  sc.views = { list: viewList.map(([k]) => k), now: viewNow, strip: !other && LEAGUES[sc.league].kind === 'match' };
  const parts = [head, leagueChips, views, other ? null : strip, other ? null : stages, ...[list].flat()].filter(Boolean);
  if (scoresQuiet && box.childNodes.length === parts.length) return parts.forEach((n, i) => morph(box.childNodes[i], n));
  put(box, ...parts);
  centerChosen(box);
}

// A long list's rows past the first screen, added a few at a time, each
// batch its own moment (the page answers a tap in between); none once the
// list has been drawn again.
const FIRST_ROWS = 8;
function moreRows(card, rest, row, step = 6) {
  if (!rest.length) return;
  setTimeout(() => {
    if (!card.isConnected) return;
    card.append(...rest.slice(0, step).map(row));
    moreRows(card, rest.slice(step), row, step);
  }, 0);
}

const searchEspn = q => proxyJson(`https://site.api.espn.com/apis/search/v2?query=${encodeURIComponent(q)}&limit=12`, { ttl: 10 * 60_000 }).then(parseSearch);

// ---- 追蹤: what you follow, at a glance ------------------------------------------------------
//
// How your teams and players are doing: the matches followed on their own,
// then each team (its place, form, next game and where it's on, last
// result), then the players. Their week on TV is 轉播's (one place for when
// and where), their leagues 賽事's. Nothing followed yet: popular teams of
// the leagues on TV, a tap each.
const TV_DAYS = 7;
// (In English by the short name fans use: "Los Angeles Dodgers" was cut to "Los Angeles …" in its half-width card.)
const SUGGEST = [
  ['mlb', '19', 'Los Angeles Dodgers', 'Dodgers'], ['mlb', '10', 'New York Yankees', 'Yankees'], ['cpbl', 'CTBC Brothers', null, 'Brothers'], ['cpbl', 'Rakuten Monkeys', null, 'Monkeys'],
  ['nba', '13', 'Los Angeles Lakers', 'Lakers'], ['nba', '9', 'Golden State Warriors', 'Warriors'], ['nba', '2', 'Boston Celtics', 'Celtics'],
  ['epl', '359', 'Arsenal'], ['epl', '382', 'Manchester City', 'Man City'], ['epl', '364', 'Liverpool'], ['mls', '20232', 'Inter Miami CF', 'Inter Miami']
].map(([league, id, name, short]) => ({ league, id, name: name || id, short }));

// F1's season (every weekend), read once for 追蹤.
let f1Season = null;
function f1Races() {
  if (f1Season === null) {
    f1Season = undefined;
    seasonEvents('f1')
      .then(list => (f1Season = list || []))
      .catch(() => (f1Season = []))
      .then(() => state.tab === 'following' && renderFollowing());
  }
  return f1Season || [];
}
const teamGames = f => state.home.teams.get(`${f.league}:${f.id}`)?.map(freshGame);
// A team's colours: a day's scoreboard carries them, its own league's first (a team's own
// schedule carries none).
function colorSide(league, id) {
  const sides = [...state.days.values()].flatMap(dayAll).filter(e => LEAGUES[e.league]?.sport === LEAGUES[league]?.sport).sort((a, b) => (b.league === league) - (a.league === league)).flatMap(e => [e.home, e.away]);
  return sides.find(x => String(x?.id) === String(id) && x.color) || null;
}
// A game from a team's own schedule in its sides' colours (colorSide), for a hero.
const dressed = e => {
  if (e.kind !== 'match') return e;
  const dress = s => (s && !s.color && colorSide(e.league, s.id) ? { ...s, color: colorSide(e.league, s.id).color, alt: colorSide(e.league, s.id).alt } : s);
  return { ...e, home: dress(e.home), away: dress(e.away) };
};
// The followed teams' (and F1's) games on TV in the next week, live first, by start.
// (tv: false, 追蹤's hero: every game of theirs to come, on TV here or not, however far off.)
function myGames({ tv = true } = {}) {
  const now = Date.now();
  const fresh = new Map(dayAll(state.days.get(today())).map(e => [`${e.league}:${e.id}`, e]));
  const games = followedTeams().flatMap(f => teamGames(f) || []).map(e => fresh.get(`${e.league}:${e.id}`) || e);
  // F1's qualifying, sprint and race (practice is on 賽事 and the guide, not among yours).
  const f1 = state.prefs.follows.some(f => f.league === 'f1') || watched().includes('f1') ? f1Races().flatMap(e => splitWeekend(e, now, locale)).filter(e => e.sessionKey && !practice(e)) : [];
  // A match followed on its own is theirs, on TV here or not.
  const own = followedGames();
  const seen = new Set();
  const key = e => `${e.league}:${e.id}:${e.sessionKey || ''}`;
  // A league followed as a league: its chosen games (the days read so far).
  const chosen = [...state.days.values()].flatMap(x => x.events || []).filter(isChosenGame).map(e => fresh.get(`${e.league}:${e.id}`) || e);
  return [...own, ...games, ...chosen, ...f1]
    .filter(e => !e.status?.void && e.status?.state !== 'post' && Date.parse(e.start) > now - 4 * 3_600_000 && (!tv || Date.parse(e.start) < now + TV_DAYS * 86_400_000))
    .filter(e => (!tv || onTv(e) || own.includes(e)) && !seen.has(key(e)) && seen.add(key(e)))
    .sort((a, b) => (b.status.state === 'in') - (a.status.state === 'in') || a.start.localeCompare(b.start));
}
// An opponent on a followed card: in English by the name fans use (Brewers, not Milwaukee Brewers).
const oppName = (league, side) => (locale === 'en' ? side.short || side.name : localSide(league, side).name);
// A game's when on a followed card: its weekday within the week ahead (週四 03:00), else as every list says it.
const soonOf = e => {
  const d = localDate(Date.parse(shownStart(e)));
  const n = dayOffset(d);
  return n > 1 && n < 7 ? `${new Date(`${d}T12:00:00`).toLocaleDateString(locale === 'en' ? 'en-US' : 'zh-TW', { weekday: 'short' })} ${timeText(e)}` : whenOf(e);
};
// Where a game is on: its channel and commentary, else whether it's known to be on nowhere.
function whereTv(e) {
  const b = channelsOf(e)[0];
  if (b) return el('span', { class: 'tf-tv' }, [document.createTextNode(b.short[locale === 'en' ? 'en' : 'zh']), b.guess ? guessTag() : b.audio ? el('span', { class: 'au-tag', text: audioName(b) }) : null]);
  if (tvOf(e).some(x => x.exact)) return el('span', { class: 'tf-tv none', text: L({ zh: '其他平台', en: 'Other services' }) });
  return el('span', { class: 'tf-tv none', text: tvKnown(e) ? L({ zh: '沒有轉播', en: 'Not on TV' }) : L({ zh: '轉播待公布', en: 'TV to come' }) });
}

// 我的聯賽: a strip under the hero, a league its logo, its name and how many games today has, its
// 賽事 a tap away (Jay 12-29: the teams are what the page is for, and tiles of the leagues filled
// the first screen over them; 12-22's tiles before).
function myLeaguesCard() {
  const slot = state.days.get(today());
  const dayCount = k => (slot ? dayAll(slot).filter(e => e.league === k && !practice(e)).length : 0);
  const keys = inSeasonFirst(byStakesMine(state.prefs.leagues, leagueBounds, today()));
  const lineOf = k => (!slot ? ' ' : dayCount(k) ? L({ zh: `今天 ${dayCount(k)} 場`, en: `${dayCount(k)} today` }) : seasonOf(k) === 'on' ? L({ zh: '今天休息', en: 'Off today' }) : restWord());
  return el('div', { class: 'ml-strip' }, keys.map(k => el('button', { class: `ml-item${dayCount(k) ? '' : ' off'}`, type: 'button', 'data-ml': k, onclick: () => openScores(k) }, [el('span', { class: 'ml-pic' }, [leagueMark(k, 'lg-mark ml-mark')]), el('strong', { text: shortLeague(k) }), el('small', { text: lineOf(k) })])));
}
// 追蹤's top on a wide screen: the hero and 我的聯賽 side by side (DESIGN §10: a board, never one
// card stretched across a tablet); one above the other on a phone.
const board = (hero, leagues) => (hero && leagues ? el('div', { class: 'fl-board' }, [hero, leagues]) : hero || leagues);
// 追蹤's hero: the next of theirs, on now first (a team's, a match followed, F1's, a followed
// league's pick), on TV here or not (Jay 12-22: "my next game is the hero"). While their teams'
// games (and today's and tomorrow's) are still read, its place is held, so nothing under it moves
// when it comes. Always the soonest (follows.mjs theirNext), whichever sport it is.
function nextHero() {
  for (const d of nearDays()) if (!state.days.has(d)) loadDay(d);
  const unread = f => LEAGUES[f.league]?.kind === 'match' && !state.home.teams.get(`${f.league}:${f.id}`) && !teamsUnread.has(`${f.league}:${f.id}`);
  const reading = followedTeams().some(unread) || nearDays().some(d => !state.days.get(d)?.at);
  if (reading) return el('div', { class: 'q-skel sp-hero-wait', 'aria-hidden': 'true' });
  const next = theirNext(myGames({ tv: false }), e => isFollowedEvent(e, { chosen: false }));
  if (!next) return null;
  const e = dressed(next);
  const soon = e.status.state === 'in' || onAir(e);
  return look.paintHero(heroGame(e, { eyebrow: soon ? '' : `${L({ zh: '下一場', en: 'Next' })} · ${dayLabel(localDate(Date.parse(e.start)))}`, onOpen: openEvent }), e);
}
let suggesting = false;
function renderFollowing() {
  if (!S) return void sheets().then(() => state.tab === 'following' && renderFollowing(), () => {});
  const box = $('panel-following');
  const p = state.prefs;
  loadFollowedTeams();
  loadTables();
  loadFollowedGames();
  const teams = p.follows.filter(f => !f.athlete);
  const people = p.follows.filter(f => f.athlete);
  // The matches followed one by one: on now first, then by start; one over stays until it's let go.
  const games = followedGames().sort((a, b) => (b.status.state === 'in') - (a.status.state === 'in') || (a.status.state === 'post') - (b.status.state === 'post') || a.start.localeCompare(b.start));
  const gamesBlock = games.length
    ? section(
        L({ zh: '比賽', en: 'Matches' }),
        el('div', { class: 'q-card list followed-games game-grid' }, games.map(e => el('div', { class: 'fg-row' }, [withWatch(eventRow(e), e), el('button', { class: 'fg-off', type: 'button', 'aria-label': L({ zh: '取消追蹤這場', en: 'Unfollow this match' }), text: '★', onclick: () => toggleFollowGame(e) })]))),
        { sub: gamesNote(games) }
      )
    : null;
  // 我的設定 where it's seen (the owner, 2026-10-23: not a 管理 button in
  // the head): its rows at the foot of the tab, each saying what's set now.
  // (English's names are longer: one, then the count; "Premier League, Champions League and 4 m…" ran past the row at 390.)
  const two = locale === 'en' && p.leagues.length > 2 ? 1 : 2;
  const names = p.leagues.slice(0, two).map(k => leagueName(k, locale)).join(locale === 'en' ? ', ' : '、') + (p.leagues.length > 2 ? L({ zh: ` 等 ${p.leagues.length} 個`, en: ` and ${p.leagues.length - two} more` }) : '');
  const settings = section(
    L({ zh: '設定', en: 'Settings' }),
    el('div', { class: 'q-rowcard' }, [
      el('button', { class: 'q-ritem chevron set-open', type: 'button', onclick: openFollowEditor }, [kitUI.tile(icon('list'), '#34c759'), el('span', { class: 'q-ritem-text' }, [el('span', { class: 'q-ritem-title', text: L({ zh: '聯賽與追蹤', en: 'Leagues and follows' }) }), el('small', { text: names || t('noLeaguesYet') })])]),
      el('button', { class: 'q-ritem chevron set-open', type: 'button', onclick: () => openFollowEditor(true) }, [kitUI.tile(icon('tv'), '#5856d6'), el('span', { class: 'q-ritem-text' }, [el('span', { class: 'q-ritem-title', text: L({ zh: '轉播平台與語言', en: 'TV and audio' }) })]), el('span', { class: 'q-ritem-value', text: (p.audio || 'en') === 'en' ? t('tvAudioEn') : t('tvAudioZh') })])
    ]),
    { cls: 'following-settings' }
  );
  // 我的聯賽 first, what's followed from the widest down: leagues, then
  // matches, teams, players (Jay 2026-11-10: at the foot beside 設定 it went unseen).
  const leagues = p.leagues.length ? section(t('yourLeagues'), myLeaguesCard(), { cls: 'following-leagues' }) : null;
  // The title's line: what they follow, counted (DESIGN §1).
  const n = (k, zh, en1, en) => (k ? L({ zh: `${k} ${zh}`, en: `${k} ${k === 1 ? en1 : en}` }) : '');
  const line = [n(p.leagues.length, '個聯賽', 'league', 'leagues'), n(teams.length, '支球隊', 'team', 'teams'), n(people.length, '位選手', 'player', 'players')].filter(Boolean).join(' · ');
  // (Nothing followed when the page was first seen: the popular ones stay while they're picked
  // from, those followed gone up to 球隊; they all left with the first tap before, 12-29.)
  suggesting ||= !teams.length && !people.length;
  const popular = suggesting ? inSeasonFirst([...new Set(SUGGEST.map(s => s.league))]).flatMap(k => SUGGEST.filter(s => s.league === k && !isFollowed(s.league, s.id))) : [];
  put(
    box,
    pageHead(t('tab_following'), null, line),
    board(nextHero(), leagues),
    gamesBlock,
    teams.length ? section(L({ zh: '球隊', en: 'Teams' }), teamList(teams)) : null,
    people.length ? section(L({ zh: '選手', en: 'Players' }), el('div', { class: 'team-cards' }, people.map(personRow))) : null,
    popular.length ? section(L({ zh: '熱門球隊', en: 'Popular teams' }), el('div', { class: 'q-tiles q-rows-full q-rows-even tft-grid' }, popular.map(suggestCard)), { cls: 'suggest-teams' }) : null,
    settings
  );
}
// A popular team: a tile that opens its page, + follows it (Jay 11-26).
function suggestCard(s) {
  const logoUrl = fallbackLogo(s.league, { id: s.id, name: s.name });
  const side = { id: s.id, name: s.name, en: s.name, logo: logoUrl };
  const name = locale === 'en' && s.short ? s.short : localSide(s.league, { name: s.name }).name;
  const tile = teamTile({ pic: logo(logoUrl, s.name), name, sub: [el('small', { text: shortLeague(s.league) })], next: null, color: null, onOpen: () => openTeam(s.league, s.id, side) });
  tile.classList.add('suggest');
  tile.append(el('button', { class: 'suggest-add', type: 'button', 'aria-label': L({ zh: `追蹤${name}`, en: `Follow ${name}` }), html: kitUI.icons.plus, onclick: ev => (ev.stopPropagation(), toggleFollow(s.league, side)) }));
  return tile;
}
// 球隊: a tile a team on its club's own colour, two across on a phone, more when wide (Jay 12-29:
// "team too small"; the 11-30 rows before): its logo, name, place and last result, and at its foot
// its next game (when, against whom) or the score while it's on. The team's page on a tap of the
// tile, the game's on a tap of its foot. In the person's own order, a league's together.
function teamList(teams) {
  const order = [...new Set([...state.prefs.leagues, ...teams.map(f => f.league)])];
  const list = order.flatMap(k => teams.filter(f => f.league === k));
  return el('div', { class: 'q-tiles q-rows-full q-rows-even tft-grid' }, list.map(f => (f.f1team === true ? crewLine(f) : teamLine(f))));
}
// A tile: its picture, name, the quiet line(s) under it, and the next game at its foot.
function teamTile({ pic, name, sub, next, color, onOpen }) {
  const tile = el('div', { class: 'tft', role: 'button', tabindex: '0', onclick: onOpen }, [el('span', { class: 'tft-pic' }, [pic]), el('strong', { class: 'tft-name', text: name }), el('span', { class: 'tft-sub' }, sub.filter(Boolean)), next]);
  look.onClub(tile, color);
  tile.addEventListener('keydown', ev => (ev.key === 'Enter' || ev.key === ' ') && ev.target === tile && (ev.preventDefault(), onOpen()));
  return tile;
}
// A team with no game about (its season over): its colours from its own page, read once a visit.
const clubColors = new Map();
function clubColor(f) {
  const key = `${f.league}:${f.id}`;
  if (!clubColors.has(key)) {
    clubColors.set(key, null);
    if (LEAGUES[f.league]?.espn) readTeam(f.league, f.id).then(x => x?.color && (clubColors.set(key, x), state.tab === 'following' && renderFollowing())).catch(() => {});
  }
  return clubColors.get(key);
}
function teamLine(f) {
  const games = teamGames(f);
  const id = String(f.id);
  const us = g => [g.home, g.away].find(x => String(x?.id) === id);
  const them = g => [g.home, g.away].find(x => x && String(x.id) !== id);
  const result = g => (us(g) && them(g) ? outcome(us(g), them(g)) : '');
  const word = r => (locale === 'en' ? r : { W: '勝', L: '敗', D: '和' }[r]);
  const now = Date.now();
  const played = (games || []).filter(g => g.status.state === 'post' && !g.status.void && us(g) && them(g));
  const last = played.at(-1);
  const next = (games || []).find(g => g.status.state === 'in') || (games || []).find(g => g.status.state === 'pre' && !g.status.void && Date.parse(g.start) > now - 3_600_000);
  const place = state.home.tables[f.league]?.[id];
  const group = place?.group && !/\d{4}/.test(place.group) && place.group !== leagueName(f.league, locale) && place.group !== shortLeague(f.league) ? place.group : '';
  const where = place?.pos ? L({ zh: `${group}第 ${place.pos} 名`, en: `${place.pos}${['th', 'st', 'nd', 'rd'][place.pos % 10 < 4 && Math.floor(place.pos / 10) !== 1 ? place.pos % 10 : 0]}${group ? ` in ${group}` : ''}` }) : '';
  const lastPill = last ? el('span', { class: `num result-pill sm ${result(last).toLowerCase()}`, text: `${word(result(last)) || ''} ${scoreText(us(last)?.score)}–${scoreText(them(last)?.score)}`.trim() }) : null;
  const opp = next && them(next) && !/^TBD$/i.test(them(next).name || '') ? them(next) : null;
  const vs = next ? `${next.home && String(next.home.id) === id ? 'vs' : '@'} ${opp ? oppName(next.league, opp) : L({ zh: '待定', en: 'TBD' })}` : '';
  const foot = !games && !teamsUnread.has(`${f.league}:${f.id}`)
    ? el('small', { class: 'tft-none', text: '…' })
    : !next
      ? el('small', { class: 'tft-none', text: !games && teamsUnread.has(`${f.league}:${f.id}`) ? t('failed') : L({ zh: '暫無賽程', en: 'No games set' }) })
      : el('button', { class: 'tft-next', type: 'button', onclick: ev => (ev.stopPropagation(), openEvent(next)) }, [
          next.status.state === 'in'
            ? el('strong', { class: 'num live', text: next.status?.noScore ? t('live') : `${scoreText(us(next)?.score)}–${scoreText(opp?.score)}` })
            : el('strong', { class: 'num', text: soonOf(next) }),
          el('small', { text: vs })
        ]);
  // Its tile is its club's colour (its games' sides say it), as its page's head is (Jay 12-20, 12-22).
  const me = (games || []).map(us).find(x => x?.color) || colorSide(f.league, f.id) || clubColor(f);
  return teamTile({
    pic: logo(f.logo || fallbackLogo(f.league, { id: f.id, name: f.name }), f.name),
    // (English: the club's short name, Dodgers, as its games say it.)
    name: locale === 'en' && us((games || []).find(us) || {})?.short || shownName(f),
    sub: [where ? el('small', { text: where }) : null, lastPill],
    next: foot,
    color: me ? heroColor(me.color, me.alt) : null,
    onOpen: () => openTeam(f.league, f.id, f)
  });
}
// A followed F1 team's tile: its cars' last finishes, the next session's time.
function crewLine(f) {
  const races = f1Races();
  const raceOf = e => (e.sessions || []).find(x => x.abbr === 'Race' && x.status.state === 'post');
  const last = [...races].reverse().find(raceOf);
  const next = races.find(e => (e.sessions || []).some(x => x.status.state !== 'post'));
  const mine = d => d?.name && f1Driver(d.name).team === f1Constructor(f.name).name;
  const fin = last ? raceOf(last).field.map((d, i) => (mine(d) ? `P${i + 1}` : '')).filter(Boolean).join(' · ') : '';
  const session = next && splitWeekend(next, Date.now(), locale).find(x => x.status.state !== 'post');
  return teamTile({
    pic: S.constructorBadge(f.name),
    name: shownName(f),
    sub: [fin ? el('small', { text: L({ zh: `上一站 ${fin}`, en: `Last ${fin}` }) }) : null],
    next: f1Season === undefined ? el('small', { class: 'tft-none', text: '…' }) : session ? el('button', { class: 'tft-next', type: 'button', onclick: ev => (ev.stopPropagation(), openEvent(session)) }, [el('strong', { class: 'num', text: soonOf(session) }), el('small', { text: next.name })]) : null,
    color: heroColor(f1Constructor(f.name).color),
    onOpen: () => openConstructor({ id: f.id, name: f.name, en: f.name })
  });
}
// A game's four numbers worth showing, by what the line has: a hitter's hits,
// home runs, runs batted in and walks; a pitcher's innings, hits, earned runs
// and strikeouts; points, rebounds, assists and steals; goals, assists, shots.
const GAME_STATS = [['IP', 'ER', 'H', 'K'], ['H', 'HR', 'RBI', 'BB'], ['PTS', 'REB', 'AST', 'STL'], ['G', 'A', 'SH', 'ST']];
const gameStats = labels => {
  const set = GAME_STATS.find(want => want.filter(k => labels.includes(k)).length >= 3);
  const picked = set ? set.filter(k => labels.includes(k)).map(k => labels.indexOf(k)) : [];
  return [...picked, ...labels.map((_, i) => i).filter(i => !picked.includes(i))].slice(0, 4);
};
// ---- A followed player or driver -------------------------------------------------------------
//
// A player: their team and position, an injury, the season's key numbers,
// their last game's line, and their team's next game with where it's on.
// A driver: the championship place and points, the last race's finish and
// the next session with its channel. Read once a visit (ESPN's player card
// and its overview; F1's table), drawn again as they come.
const people = new Map();
let f1Table;
function loadPerson(f) {
  const key = `${f.league}:${f.id}`;
  if (people.has(key)) return people.get(key);
  people.set(key, null);
  Promise.all([athlete(f.league, f.id), f.league === 'f1' ? null : athleteOverview(f.league, f.id).catch(() => null)])
    .then(([a, ov]) => people.set(key, { a, ov }))
    .catch(() => people.set(key, { a: null, ov: null }))
    .then(() => state.tab === 'following' && renderFollowing());
  if (f.league === 'f1' && f1Table === undefined) {
    f1Table = null;
    standings('f1')
      .then(groups => (f1Table = groups))
      .catch(() => (f1Table = []))
      .then(() => state.tab === 'following' && renderFollowing());
  }
  return null;
}
const personHead = (f, sub, tag) =>
  el('button', { class: 'tf-team', type: 'button', onclick: () => openPlayer(f.league, f.id) }, [personPic(f, f.league, 'tf-logo round'), el('span', { class: 'tf-name' }, [el('strong', {}, [personName(f)]), el('small', { class: 'muted', text: sub })]), tag]);
function personRow(f) {
  const got = loadPerson(f);
  const a = got?.a;
  if (f.league === 'f1') return driverRow(f, a);
  const injured = a?.injuries?.[0];
  const head = personHead(f, [a?.team ? localSide(f.league, { name: a.team }).name : f.team ? localSide(f.league, { name: f.team.name }).name : leagueName(f.league, locale), a?.position ? S.zhLater(a.position) : ''].filter(Boolean).join(' · '), injured ? el('span', { class: 'tf-injury', text: locale === 'en' ? injured : injuryZh(injured) }) : null);
  if (!got) return el('div', { class: 'tf-row' }, [head, el('small', { class: 'muted tf-wait', text: '…' })]);
  // Numbers as tiles: the season's, and the last game's under its result.
  // A tile's name: the Chinese when it's short, else the abbreviation (OPS, not 整體攻擊指數).
  const tileName = (label, long) => {
    const name = statName(label, locale, { sport: LEAGUES[f.league]?.sport, long });
    return locale === 'en' || name.length <= 4 ? name : label;
  };
  const tiles = list => el('div', { class: 'pf-stats' }, list.map(([v, label, long]) => el('span', { class: 'pf-stat' }, [el('b', { class: 'num', text: v }), el('small', { text: tileName(label, long) })])));
  const season = (a?.stats.list || []).slice(0, 4).map(x => [x.value, x.label, x.name]);
  // Their last game: the team's latest one over (a preseason or a cup game
  // too, today's if it's over) when it's newer than ESPN's game log (which
  // can still be last season's), their numbers from its box score.
  const teamIdOf = f.team?.id || a?.teamId;
  const teamLast = teamIdOf ? [...(teamGames({ league: f.league, id: teamIdOf }) || [])].reverse().find(x => x.status.state === 'post' && !x.status.void) : null;
  const logged = got.ov?.log?.games?.[0];
  const newer = teamLast && (!logged || Date.parse(teamLast.start) > Date.parse(logged.date || 0) + 6 * 3_600_000);
  const box = newer ? boxLine(f, teamLast) : null;
  const g = newer ? teamGameLine(teamLast, teamIdOf, box) : logged;
  // While its box score is read: the game log's labels, the numbers '–'.
  const labels = (newer && box?.labels?.length ? box.labels : got.ov?.log?.labels) || [];
  const lastLine = g
    ? el('div', { class: 'pf-block' }, [
        el('div', { class: 'pf-head' }, [
          el('small', { class: 'muted tf-k', text: L({ zh: '上一場', en: 'Last game' }) }),
          logo(g.opp.logo, g.opp.name, 'xs'),
          el('span', { class: 'tf-opp', text: `${g.at} ${localSide(f.league, { name: g.opp.name }).short || g.opp.abbr}` }),
          g.result ? el('span', { class: `num result-pill ${g.result.toLowerCase()}`, text: `${locale === 'en' ? g.result : { W: '勝', L: '敗', D: '和', T: '和' }[g.result] || g.result} ${g.score}` }) : null
        ]),
        newer && box?.out ? el('small', { class: 'muted pf-out', text: L({ zh: '沒有上場', en: 'Did not play' }) }) : tiles(gameStats(labels).map(i => [g.stats[i] ?? '–', labels[i]]))
      ])
    : null;
  // Their team's next game (the team's schedule, read for 追蹤).
  const teamId = teamIdOf;
  const next = teamId ? (teamGames({ league: f.league, id: teamId }) || []).find(x => x.status.state === 'in' || (x.status.state === 'pre' && !x.status.void && Date.parse(x.start) > Date.now() - 3_600_000)) : null;
  const opp = next && [next.home, next.away].find(x => x && String(x.id) !== String(teamId));
  const nextLine = next
    ? el('button', { class: 'tf-game', type: 'button', disabled: next.status?.void ? true : null, onclick: () => openEvent(next) }, [
        el('small', { class: 'muted tf-k', text: next.status.state === 'in' ? L({ zh: '進行中', en: 'Live' }) : L({ zh: '下一場', en: 'Next' }) }),
        opp ? logo(opp.logo, opp.name, 'xs') : el('span'),
        el('span', { class: 'tf-opp', text: opp ? `${String(next.home?.id) === String(teamId) ? 'vs' : '@'} ${oppName(next.league, opp)}` : '' }),
        next.status.state === 'in' ? el('span', { class: 'num tf-score live', text: t('live') }) : el('span', { class: 'tf-when' }, [el('small', { class: 'num', text: soonOf(next) }), whereTv(next)])
      ])
    : null;
  return el('div', { class: 'tf-row' }, [
    head,
    el('div', { class: 'tf-games' }, [season.length ? el('div', { class: 'pf-block' }, [el('small', { class: 'muted tf-k', text: L({ zh: '本季', en: 'Season' }) }), tiles(season)]) : null, nextLine, lastLine])
  ]);
}
// A team's game over as a game-log line ({ at, opp, result, score, stats }),
// the player's numbers from `box` when it's in.
// (The score from the team's side, as the game log's lines are: 1-2 lost.)
function teamGameLine(e, teamId, box) {
  const { home, us, them } = sidesFor(e, teamId);
  return { at: home ? 'vs' : '@', opp: { name: them?.en || them?.name || '', abbr: them?.abbr || '', logo: them?.logo || null }, result: outcome(us, them), score: sideScore(us, them), stats: box?.stats || [] };
}
// The player's line in a game's box score: { labels, stats } or { out: true }
// (not in it); null while it's read. Read once a game.
const boxes = new Map();
function boxLine(f, e) {
  const key = `${e.league}:${e.id}:${f.id}`;
  if (boxes.has(key)) return boxes.get(key);
  boxes.set(key, null);
  summary(e.league, e.id)
    .then(d => {
      for (const t of d?.players || [])
        for (const tb of t.tables || []) {
          const row = tb.rows.find(r => r.id === String(f.id));
          if (row && row.stats.length) return boxes.set(key, { labels: tb.labels, stats: row.stats });
        }
      boxes.set(key, { out: true, labels: [], stats: [] });
    })
    // (Failed: asked again on a redraw a minute on, not by the redraw this one makes.)
    .catch(() => setTimeout(() => boxes.delete(key), 60_000))
    .then(() => state.tab === 'following' && renderFollowing());
  return null;
}
function driverRow(f, a) {
  const champ = f1Table?.length ? driverSeason(f1Table, f.id) : null;
  const races = f1Races();
  const raceOf = e => (e.sessions || []).find(x => x.abbr === 'Race' && x.status.state === 'post');
  const last = [...races].reverse().find(raceOf);
  const at = last ? raceOf(last).field.findIndex(d => d.id === String(f.id)) : -1;
  const next = races.find(e => (e.sessions || []).some(x => x.status.state !== 'post'));
  const session = next && splitWeekend(next, Date.now(), locale).find(x => x.status.state !== 'post');
  const team = f1Driver(a?.name || f.name).team;
  const head = personHead(f, team ? (locale === 'en' ? team : f1Constructor(team).zh || team) : leagueName(f.league, locale), null);
  return el('div', { class: 'tf-row' }, [
    head,
    el('div', { class: 'tf-games' }, [
      champ ? el('div', { class: 'pf-stats' }, [el('span', { class: 'pf-stat' }, [el('b', { class: 'num', text: `P${champ.pos}` }), el('small', { text: L({ zh: '車手積分榜', en: 'Standings' }) })]), el('span', { class: 'pf-stat' }, [el('b', { class: 'num', text: champ.points }), el('small', { text: L({ zh: '積分', en: 'Points' }) })]), champ.gap && champ.pos > 1 ? el('span', { class: 'pf-stat' }, [el('b', { class: 'num', text: champ.gap }), el('small', { text: L({ zh: '落後', en: 'Behind' }) })]) : null]) : null,
      session
        ? el('button', { class: 'tf-game', type: 'button', onclick: () => openEvent(session) }, [el('small', { class: 'muted tf-k', text: L({ zh: '下一節', en: 'Next' }) }), raceFlag(next), el('span', { class: 'tf-opp', text: [next.name, session.sessionKey ? sessionName({ abbr: session.sessionKey }, locale, true) : session.session].filter(Boolean).join(' · ') }), el('span', { class: 'tf-when' }, [el('small', { class: 'num', text: soonOf(session) }), whereTv(session)])])
        : null,
      last
        ? el('button', { class: 'tf-game', type: 'button', onclick: () => openEvent(splitWeekend(last, Date.now(), locale).find(x => x.sessionKey === 'Race') || last) }, [el('small', { class: 'muted tf-k', text: L({ zh: '上一站', en: 'Last' }) }), raceFlag(last), el('span', { class: 'tf-opp', text: last.name }), el('span', { class: 'num tf-score', text: at >= 0 ? `P${at + 1}` : '–' })])
        : null
    ])
  ]);
}

// ---- 排名, in 賽事: the league's tables -------------------------------------------------------

// A league's tables this season.
const tables = new Map();
// The league's games of the last few days that the app has (the day lists
// and the league's own schedule), for the table's games not counted yet.
ctx.recentOf = league => recentOf(league);
function recentOf(league) {
  const since = Date.now() - 3 * 86_400_000;
  const sc = state.scores;
  const lists = [...[...state.days.values()].map(dayAll), ...(sc.league === league && sc.byDay instanceof Map ? [...sc.byDay.values()] : [])];
  // Each game once, its newest copy: the days held can each have one (past
  // midnight yesterday's, still 90'+1', before today's, over), and the
  // first found was taken.
  const best = new Map();
  const ORDER = { pre: 0, in: 1, post: 2 };
  for (const e of lists.flat()) {
    if (e.league !== league || !(Date.parse(e.start) > since)) continue;
    const f = freshGame(e);
    const had = best.get(f.id);
    if (!had || (ORDER[f.status?.state] ?? 0) > (ORDER[had.status?.state] ?? 0)) best.set(f.id, f);
  }
  return [...best.values()];
}
// F1: the race weekends (and sprints) still to run, for the title's maths.
let f1Rounds = null;
function racesLeft(league) {
  if (league !== 'f1') return null;
  if (f1Rounds === null) {
    f1Rounds = undefined;
    seasonEvents(league)
      .then(list => (f1Rounds = (list || []).filter(e => e.sessions?.length)))
      .catch(() => {})
      .then(() => state.tab === 'matches' && state.scores.league === league && renderScores());
  }
  if (!f1Rounds?.length) return null;
  // Each time, as F1's feed has the sessions (a race over at its flag, not when ESPN's copy says so: Singapore 2026 still counted as to come).
  // (Its season's alone: next year's calendar is on the list from November, lib/f1.mjs racesToRun.)
  return racesToRun(settleScoring(f1Rounds));
}
ctx.racesLeft = racesLeft;
// A race series' season run to its end (F1's after its last flag, till the next one's first race):
// its year, for 排名 and 數據 said as its final ones (Jay 12-13: "just show what ended and label it").
// (A table a season behind the races, the new season's first night: that one's year, over too.)
function seasonOver(league) {
  if (LEAGUES[league]?.sport !== 'racing') return null;
  const left = racesLeft(league);
  const year = Number(tables.get(league)?.year) || 0;
  if (tableBehind(year, left)) return year;
  return left && !left.races && !left.sprints && left.season ? left.season : null;
}
// The races left for a table's title race: none worked on a table a season behind (lib/f1.mjs tableBehind).
const leftFor = (league, groups) => (tableBehind(groups?.year, racesLeft(league)) ? null : racesLeft(league));
// The banner the playoffs' and tables' 上季 already have, for a season over.
const overBanner = (year, zh, en) => el('p', { class: 'po-banner' }, [el('strong', { text: locale === 'en' ? `${year} season` : `${year} 賽季` }), document.createTextNode(locale === 'en' ? `: over, ${en}.` : `　已結束，${zh}。`)]);
// The title fight going into a race weekend (its sheet): each table as 排名
// has it now (the finals in), with its race (title.mjs), or null before any.
ctx.titleFight = async league => {
  await sheets();
  const groups = tables.get(league) || (await standings(league).catch(() => null));
  if (!Array.isArray(groups) || !groups.some(tableStarted)) return null;
  if (league === 'f1' && !f1Rounds?.length) f1Rounds = ((await seasonEvents(league).catch(() => [])) || []).filter(e => e.sessions?.length);
  const sport = LEAGUES[league].sport;
  // (`left`: the races and sprints still to run, for the title fight as it stands while one runs.)
  // (A table a season behind: last season's, no fight for this one's weekends yet.)
  if (sport === 'racing' && !leftFor(league, groups) && racesLeft(league)) return null;
  const left = racesLeft(league);
  return S.tableNow(groups, league, recentOf(league)).map(g => ({ g, left, race: standingsRace(g, sport, { total: SEASON_GAMES[league] || null, left, team: sport === 'racing' && !g.rows.some(r => r.athlete) }) }));
};
// Last seasons' final tables ('<league>:<year>'), read once.
const lastTables = new Map();
// Read as soon as a league opens in 賽事 (not on the tap on 排名): the copy
// this phone has shown at once, the fresh one in its place when it comes.
// Read again after ten minutes, the table on screen kept till then.
const tableAt = new Map();
function warmTable(league) {
  if (!hasStandings(league) || Date.now() - (tableAt.get(league) ?? -Infinity) < 10 * 60_000) return;
  tableAt.set(league, Date.now());
  const shown = () => state.tab === 'matches' && state.scores.league === league && (state.scores.view === 'table' || state.scores.view === 'leaders') && renderScores();
  if (!tables.has(league)) {
    tables.set(league, null);
    savedStandings(league)
      .then(g => g?.length && tables.get(league) === null && (tables.set(league, g), shown()))
      .catch(() => {});
  }
  // Unread (and none held): said so, never "no table" (tableSays), and read
  // again shortly (while its league is open in 賽事), not in ten minutes.
  const key = `table:${league}`;
  standings(league)
    .then(g => (tables.set(league, g), retries.done(key)))
    .catch(() => {
      if (!tables.get(league)?.length) tables.set(league, Object.assign([], { failed: true }));
      retryLater(key, true, () => (tableAt.delete(league), warmTable(league)), () => state.tab === 'matches' && state.scores.league === league);
    })
    .then(shown);
}
// 數據領先 of a league (sheets.js' leagueLeadersView): read once a session
// (kept 6 h on the device), each player's team named from its table.
const leaders = new Map();
const leaderPick = new Map();
const FAILED = Symbol('failed');
// 數據 of a league: its players' leaders (球員) and, where there are any,
// its teams by their own numbers (球隊, lib/teamstats.mjs), one switch.
const teamNums = new Map();
const teamPick = new Map();
// A league with a 數據 view: ESPN's, and TPBL's from its own site (Jay 12-06).
const leagueStats = league => hasLeaders(LEAGUES[league]?.sport, LEAGUES[league]?.espn) || league === 'tpbl';
// A league's season-long markets (lib/futures.mjs): undefined while read, null where none.
const futures = new Map();
function futuresOf(league) {
  if (!FUTURES[league] && !RELEGATED[league]) return null;
  if (!futures.has(league)) {
    futures.set(league, undefined);
    leagueFutures(league)
      .catch(() => null)
      .then(f => futures.set(league, f || null))
      .then(() => state.tab === 'matches' && state.scores.league === league && (state.scores.view === 'table' || state.scores.view === 'leaders') && renderScores());
  }
  return futures.get(league);
}
function leadersOf(league) {
  const sport = LEAGUES[league]?.sport;
  const has = ['basketball', 'baseball', 'soccer'].includes(sport) && LEAGUES[league]?.espn;
  if (has && !teamNums.has(league)) {
    teamNums.set(league, undefined);
    leagueTeamStats(league)
      .then(d => teamNums.set(league, d))
      .catch(() => teamNums.set(league, null))
      .then(() => state.tab === 'matches' && state.scores.league === league && renderScores());
  }
  // (F1's teams come with its drivers, added up from the same results.)
  const lead = sport === 'racing' ? leaders.get(league) : null;
  const teams = sport === 'racing' ? (lead && typeof lead === 'object' ? lead.crews : null) : teamNums.get(league);
  const part = teams && state.scores.statPart === 'teams' ? 'teams' : 'players';
  const pick = teams ? segmented([['players', sport === 'racing' ? L({ zh: '車手', en: 'Drivers' }) : L({ zh: '球員', en: 'Players' })], ['teams', sport === 'racing' ? L({ zh: '車隊', en: 'Teams' }) : L({ zh: '球隊', en: 'Teams' })]], part, v => ((state.scores.statPart = v), renderScores()), 'views stat-part') : null;
  // 獎項機率 (MVP, 新人王, 金靴: Polymarket's) above the players, its shape held while read.
  const f = part === 'players' && FUTURES[league]?.awards.length ? futuresOf(league) : null;
  const known = leaders.get(league);
  const off = offSeason(leagueDays(league, redrawForSeason), today(), leagueBounds(league));
  const awards = f === undefined ? S.awardOddsCard([], null, league, { held: true, off }) : f?.awards.length ? S.awardOddsCard(f.awards, known && typeof known === 'object' ? known : null, league, { off }) : null;
  // (Each its own part of the page: a swipe slides the list, never the switch.)
  const over = seasonOver(league);
  return [over ? overBanner(over, '最終數據', 'the final numbers') : null, pick, awards, part === 'teams' ? teamsOf(league, teams) : playersOf(league)].filter(Boolean);
}
function teamsOf(league, d) {
  if (d.racing) return S.teamStatsView(d, league, { pick: teamPick.get(league), onPick: k => (teamPick.set(league, k), renderScores()), wide: true });
  warmTable(league);
  const rows = new Map((tables.get(league) || []).flatMap(g => g.rows || []).map(r => [String(r.id), r]));
  const st = d.stats.find(x => x.key === teamPick.get(league)) || d.stats[0];
  // (A team's name and logo as the table has them: 勇士, not Golden State Warriors; a club the
  // table hasn't, the FA Cup's, in the same words as its players' lists: 約克城.)
  const teamOf = x => {
    const r = x.id ? rows.get(String(x.id)) : null;
    return r ? { id: String(r.id), name: r.name, short: r.short, logo: r.logo || x.logo } : x.id ? localSide(league, { id: String(x.id), name: x.name, short: x.short, logo: x.logo }) : null;
  };
  return S.teamStatsView(d, league, { teamOf, pick: st.key, onPick: k => (teamPick.set(league, k), renderScores()), wide: true });
}
function playersOf(league) {
  const key = `leaders:${league}`;
  const shown = () => state.tab === 'matches' && state.scores.league === league;
  if (!leaders.has(league)) {
    leaders.set(league, undefined);
    // (A failed read says so and is asked again a little later while it's on
    // screen: forgetting it at once had the redraw read it again, a spinner
    // flickering for ever on F1's, 2026-10-27.)
    leagueLeaders(league)
      .then(d => (leaders.set(league, d), retries.done(key)))
      .catch(() => (leaders.set(league, FAILED), retryLater(key, true, () => (leaders.delete(league), shown() && renderScores()), shown)))
      .then(() => shown() && renderScores());
  }
  const d = leaders.get(league);
  if (d === FAILED) return empty(t('failed'));
  if (d === undefined) return spinner();
  if (!d) return empty(L({ zh: '本季還沒有數據。', en: 'No numbers yet this season.' }));
  warmTable(league);
  const rows = new Map((tables.get(league) || []).flatMap(g => g.rows || []).map(r => [String(r.id), r]));
  const st = d.stats.find(x => x.key === leaderPick.get(league)) || d.stats[0];
  // (A club the table hasn't (a cup's knockout, the FA Cup's): the file's own name and badge.)
  const teamOf = (id, x) => rows.get(String(id)) || (x?.teamName ? localSide(league, { id: String(id || ''), name: x.teamName, short: x.teamName, logo: x.teamLogo || '' }) : null);
  return S.leagueLeadersView(d, league, { teamOf, pick: st.key, onPick: k => (leaderPick.set(league, k), renderScores()), wide: true });
}
function tableOf(league) {
  warmTable(league);
  const groups = tables.get(league);
  const says = tableSays(groups);
  if (says === 'wait') return spinner();
  if (says !== 'table') return empty(t(says === 'failed' ? 'failed' : 'noStandings'));
  // Before this season's first counted game (a preseason's table is all
  // zeros, its order meaningless): last season's final table, said so, as
  // the playoffs tab shows last season's bracket. Not once a game that
  // counts is on or over (opening night, before ESPN's table has it): this
  // season's (its finals in: liveTable), never last season's carried on.
  const begun = recentOf(league).some(e => COUNTS(e) && ['in', 'post'].includes(e.status?.state));
  if (!groups.some(tableStarted) && groups.year && !begun) {
    const key = `${league}:${groups.year - 1}`;
    if (!lastTables.has(key)) {
      lastTables.set(key, null);
      standings(league, { season: groups.year - 1 })
        .then(g => lastTables.set(key, g))
        .catch(() => lastTables.set(key, []))
        .then(() => state.tab === 'matches' && state.scores.league === league && renderScores());
    }
    const last = lastTables.get(key);
    if (!last) return spinner();
    if (last.length && last.some(tableStarted)) {
      const en = locale === 'en';
      return el('div', {}, [
        el('p', { class: 'po-banner' }, [el('strong', { text: en ? 'Last season' : '上季' }), document.createTextNode(en ? ': the final table. This season’s starts with its first game.' : '　最終排名。本季開賽後換成本季的。')]),
        S.standingsTables(last, league, { many: LEAGUES[league].sport !== 'racing' && last.length > 1 })
      ]);
    }
  }
  // The games the official table hasn't counted yet, in; then each table's race.
  const sport = LEAGUES[league].sport;
  // (F1: a sprint or race in the moment F1's feed calls it over, in its finishing order; ESPN's copy says so an hour or more later.)
  const recent = recentOf(league);
  if (sport === 'racing') askFinishes(recent, () => state.tab === 'matches' && state.scores.league === league && renderScores());
  // (The games on now in, as they stand, marked: Jay 2026-11-09. The races below stay on the finals.)
  const now = S.tableNow(groups, league, recent, { live: true });
  // The race on the finals alone (the owner, 2026-10-18): a game on now
  // counted as it stands (納什維爾 0:0 in the first half, a draw) made the
  // "next game" the one after it, and a win tonight that settles it went
  // unsaid. The game on is the next one, said as this one (raceBlock).
  // (F1: the races over in, the one on not: its title fight is said as of the last flag.)
  const settledNow = sport === 'racing' ? S.tableNow(groups, league, recent) : S.tableNow(groups, league, recent.filter(e => e.status?.state !== 'in'));
  const races = settledNow.map(g => standingsRace(g, sport, { total: SEASON_GAMES[league] || null, left: leftFor(league, groups), team: sport === 'racing' && !g.rows.some(r => r.athlete) }));
  // A league by division (MLB's): its playoff seeds first, the divisions' rows marked by them.
  const { picture, divisions } = seedPicture(now, league, locale);
  // 奪冠機率 (Polymarket's) over the table: the few with a chance, its shape held while read.
  const f = futuresOf(league);
  // (Between seasons the market is next season's, said so: Jay 12-09.)
  const off = offSeason(leagueDays(league, redrawForSeason), today(), leagueBounds(league));
  // (Who goes down too, its second page, a swipe across: Jay 12-20.)
  const odds = f === undefined ? S.titleOddsCard([], [], league, { held: true, final: FUTURES[league]?.final, off }) : f?.title || f?.relegated ? S.titleOddsCard(f.title || [], now.flatMap(g => g.rows || []), league, { final: FUTURES[league]?.final, off, relegated: f.relegated || [], down: RELEGATED[league]?.[2] }) : null;
  const over = seasonOver(league);
  return el('div', {}, [
    over ? overBanner(over, '最終排名', 'the final standings') : null,
    odds,
    S.standingsTables([...picture, ...divisions], league, { races: [...picture.map(() => null), ...races], many: sport !== 'racing' && now.length > 1 }),
    el('p', { class: 'muted small table-note', text: t('gapHint') })
  ]);
}

// ---- Tabs, refresh, start ---------------------------------------------------------------------

const TAB_ICONS = { home: 'home', matches: 'calendar', live: 'live', following: 'star' };
const tabNav = tabBar({ tabs: TABS.map(id => ({ id, label: t(`tab_${id}`), icon: TAB_ICONS[id] })), onSelect: (tab, { again }) => (again ? tabAgain(tab) : showTab(tab)) });
function renderTabs() {
  tabNav.select(state.tab);
  tabNav.badge('live', tvDay(today()).filter(e => e.status.state === 'in' && onTv(e)).length);
}
// Each tab keeps its place (the kit's tab bar); a tap on the open tab
// scrolls it up, and at the top, home goes back to today.
function showTab(tab) {
  state.tab = tab;
  renderTabs();
  if (tab === 'home') renderHome();
  if (tab === 'matches') {
    // (It opens on 全部, never on whichever league is followed first: F1 every time.)
    // Back on it: the page as it was, changed in place only where a game
    // moved (drawn anew, its games came again a few at a time and an iPad's
    // columns dealt them again: Jay 2026-11-06, "switching back to 賽程 has
    // shuffle").
    state.scores.byDay ? quietScores() : loadScores();
  }
  if (tab === 'live') renderLive();
  if (tab === 'following') renderFollowing();
  // What's on now, at once rather than at the next beat.
  liveTick();
}
function tabAgain(tab) {
  if (tab === 'home' && state.home.date !== today()) {
    stripRange.recenter = true;
    pickHomeDay(today());
  }
  if (tab === 'live' && liveDay() !== today()) {
    liveRange.recenter = true;
    pickLiveDay(today());
  }
  if (tab === 'matches' && state.scores.league === ALL && allDay() !== today()) {
    allRange.recenter = true;
    pickAllDay(today());
  }
}
// Turned on its side, or a window made wider or narrower: 賽事's 全部 dealt
// again into as many columns as fit (ui.js balanced; the other tabs' columns
// are the stylesheet's alone).
const fitKey = f => `${f.wide}${f.w3}${f.side}`;
let screenWas = fitKey(screenFit());
onScreen(fit => {
  if (fitKey(fit) === screenWas) return;
  screenWas = fitKey(fit);
  kitUI.flowColumns(document);
  // (首頁: the board on a tablet or a computer, cols on a phone, drawn again for the new width.)
  if (state.home.drawnOnce) renderHome();
  if (state.tab === 'matches' && state.scores.league === ALL && state.prefsLoaded) renderAll();
  // (數據: the stats down the side on a wide page, the chips over the ranking on a narrow one.)
  else if (state.tab === 'matches' && state.scores.view === 'leaders') renderScores();
});
// A swipe on 首頁 or 轉播: the day before or after.
kitUI.daySwipe($('panel-home'), dir => {
  const d = !state.home.picking && stripStep(stripRange, state.home.date, dir);
  return Boolean(d && (pickHomeDay(d), true));
});
kitUI.daySwipe($('panel-live'), dir => {
  const d = stripStep(liveRange, liveDay(), dir);
  return Boolean(d && (pickLiveDay(d), true));
});
// 賽事's too: 全部's days, and a league's on its 賽程 (its date strip on top: a swipe under one is a day everywhere,
// Jay 2026-10-27). Only days: never from one tab to the next (排名, 季後賽, 數據) nor on to the next league past the
// last (Jay 2026-11-17: "disable the swipe between this"); where there's no strip, the page doesn't follow the finger.
const scoresStrip = () => state.scores.league === ALL || (state.scores.views?.now === 'games' && state.scores.views.strip);
kitUI.daySwipe(
  $('panel-matches'),
  dir => {
    const sc = state.scores;
    if (sc.league === ALL) {
      const d = stripStep(allRange, allDay(), dir);
      return Boolean(d && (pickAllDay(d), true));
    }
    if (!scoresStrip()) return false;
    const d = sc.range && stripStep(sc.range, sc.date, dir);
    return Boolean(d && (pickScoresDay(d), true));
  },
  { can: scoresStrip }
);
// The refresh button: today (or the day on screen) and the open league again.
async function reloadNow() {
  actions.refresh.disabled = true;
  try {
    // The open league's playoffs too (read again, not kept their 10 minutes).
    if (state.tab === 'matches') staleBracket(state.scores.league);
    await Promise.allSettled([loadDay(state.tab === 'home' ? state.home.date : state.tab === 'matches' && state.scores.league === ALL ? allDay() : today()), state.tab === 'matches' ? loadScores() : null]);
  } finally {
    actions.refresh.disabled = false;
  }
}

// Live games refresh every 15 seconds while on screen (the proxy keeps live
// scores 10 seconds), at once on coming back to the app or to a tab that
// shows them; today every 2 minutes in any case (so a followed team's start
// and finish are noticed).
// (Every dev('sportsList') seconds: the admin panel's 開發, 10 by default.)
// A day held, its games as the newest copy read anywhere has them (freshGame):
// true when one changed.
function freshenHeld(slot) {
  let changed = false;
  for (const k of ['events', 'others', 'rest']) {
    const list = slot[k];
    if (!list?.length) continue;
    const next = list.map(e => {
      const f = freshGame(e);
      if (f !== e && (f.status.state !== e.status.state || f.status.detail !== e.status.detail || f.home?.score !== e.home?.score || f.away?.score !== e.away?.score)) changed = true;
      return f;
    });
    if (changed) slot[k] = Object.assign(next, { failed: list.failed, read: list.read });
  }
  return changed;
}
// The day turned while 首頁 sat on today (an iPhone keeps the app open for
// hours, overnight): the new today, as a fresh open has it, once none of the
// evening's games is still on (a 23:00 kick-off watched to its end first).
// Only 首頁 kept its own day: 賽事's and 轉播's are "today, whichever day
// that is now". (11-17: left on a day whose last game ended after midnight,
// 首頁 still showed that day's results the next morning, its move to their
// next day never made: that waits on the day shown being today.)
function turnHomeDay() {
  const h = state.home;
  const was = h.todayWas;
  if (!was || h.date !== was || was === today() || h.picking) return false;
  if (dayAll(state.days.get(was)).some(e => e.status.state === 'in' || dueToStart(e))) return false;
  h.todayWas = null;
  h.date = today();
  h.shown = 20;
  h.autoDay = true;
  h.kept = null;
  stripRange.recenter = true;
  if (state.tab !== 'home') return true;
  toPageTop();
  if (SPORTS[h.filter]) pickFilter(h.filter);
  else renderHome();
  return true;
}
function liveTick() {
  if (document.visibilityState !== 'visible' || !q.active || sheetOver()) return;
  turnHomeDay();
  // Reads that failed, waiting while nobody looked: tried now they're on screen.
  retries.kick();
  const day = state.days.get(today());
  // On now, or due to start (its kickoff passed or a minute away): watched as live.
  const live = dayAll(day).some(e => e.status.state === 'in' || dueToStart(e));
  const age = Date.now() - (day?.at || 0);
  const onScreen = (state.tab === 'home' && state.home.date === today()) || state.tab === 'live' || state.tab === 'following' || allShown(today());
  // The whole day every two minutes; between, only the pages with a game on.
  if (Date.now() - (day?.fullAt || 0) > 120_000) loadDay(today());
  else if (onScreen && live && age > dev('sportsList') * 1000 - 2_000) loadDay(today(), { live: true });
  // 首頁 on another day: past midnight it still shows the evening's games,
  // some still on (a 22:00 kick-off). Those are watched as today's are (the
  // whole day every two minutes, between only their pages), and any newer
  // copy read meanwhile (today's pages, the game's own sheet) taken at once:
  // checked only every 10 minutes, a game over at 00:02 stayed 90'+1' there.
  if (state.tab === 'home' && state.home.date !== today()) {
    const held = state.days.get(state.home.date);
    if (held && freshenHeld(held) && !sheetOver()) renderHome();
    const on = dayAll(held).some(e => e.status.state === 'in' || dueToStart(e));
    const since = Date.now() - (held?.at || 0);
    if (on && Date.now() - (held?.fullAt || 0) > 120_000) loadDay(state.home.date);
    else if (on && since > dev('sportsList') * 1000 - 2_000) loadDay(state.home.date, { live: true });
    else if (!on && since > 10 * 60_000) loadDay(state.home.date);
  }
  // 比分 too: a game on, or one due to start (it had waited for another game on to be read again);
  // and a game held as still to come whose start has passed, read 10 minutes ago or more (back in
  // the morning, last night's games stayed to come, unscored, over 3 hours past their start).
  const held = state.scores.byDay instanceof Map ? [...state.scores.byDay.values()].flat() : [];
  if (state.tab === 'matches' && (held.some(e => e.status.state === 'in' || dueToStart(e)) || (Date.now() - (state.scores.fullAt || 0) > 10 * 60_000 && held.some(e => e.status.state === 'pre' && Date.parse(e.start) < Date.now())))) loadScores({ quiet: true });
  renderTabs();
}
everyDev('sportsList', liveTick);
document.addEventListener('visibilitychange', liveTick);
// Anything faded in fades once: the class goes when it has played, so a node
// moved on the page again (a column dealt anew, a tab tapped back to) never
// replays it. A live game's panel blinked three or four times as its page
// opened, its top moved each time the sections were laid out (Jay 11-21).
// (Moved mid-fade, it's cut short and shown whole: never started again.)
for (const k of ['animationend', 'animationcancel']) document.addEventListener(k, e => e.animationName === 'fade-in' && e.target.classList?.remove('fade-in'), true);

// ELTA's schedule came in: its 📺 channels appear (or go) on the open tab.
let repaintTimer = 0;
knownEvents(() => [...state.days.values()].flatMap(slot => dayAll(slot)));
servicePref(() => state.prefs.services);
audioPref(() => state.prefs.audio || 'en');
// A game whose hour isn't set yet takes ELTA's, once its list has the game.
fixTimes(eltaTime);
const repaintOpen = () => {
  clearTimeout(repaintTimer);
  repaintTimer = setTimeout(() => {
    // ELTA's list in: the hours it sets, on the days held (the same day, only the time).
    for (const slot of state.days.values()) if (slot.events?.some(e => e.timeTbd && !e.timeFrom)) slot.events = slot.events.map(fixTime);
    if (state.scores.byDay instanceof Map && state.scores.all?.some(e => e.timeTbd && !e.timeFrom)) applyScores(state.scores, state.scores.all.map(fixTime));
    // Which days a sport plays on TV here changes with the lists: worked out again.
    state.home.sportDays.clear();
    if (state.tab === 'home' && SPORTS[state.home.filter]) pickFilter(state.home.filter);
    if (kitUI.covered ? kitUI.covered() : document.querySelector('dialog[open]')) return;
    if (state.tab === 'home' && state.days.get(state.home.date)?.at) renderHome();
    if (state.tab === 'live') renderLive();
    if (state.tab === 'matches' && state.scores.byDay instanceof Map && !state.scores.q) renderScores();
    if (state.tab === 'following') renderFollowing();
    // The live count and the start notices are the games on TV: again now it's known which.
    renderTabs();
    clearTimeout(pushTimer);
    pushTimer = setTimeout(syncPush, 1500);
  }, 250);
};
onTvChange(() => (tvGen++, repaintOpen()));

// (Only those new or changed since they were last fitted, the kit's watchFit:
// every one measured at every change anywhere on the page laid the whole page
// out each time, most of a tap on 過程 and of each slice of its rows.)
watchFit('.mh-score, .team-head h3, .mh-team strong, .event-row.filled .side-name');

// An F1 session on now: F1's own live timing every 10 seconds, its cards'
// briefs (the top three) filled again in place, never the whole page.
let f1Polling = false;
async function pollF1Live() {
  if (document.visibilityState !== 'visible' || f1Polling) return;
  // On, or due to start: F1's feed says it has started minutes before ESPN does.
  // (轉播's day too: a practice it lists, kept only in the day's raw copy, was
  // never read here, its board empty and its 正在進行 never ended, 11-21.)
  const seen = new Set();
  const all = [...dayAll(state.days.get(today())), ...tvDay(today())].filter(e => e.league === 'f1' && e.sessionKey && !seen.has(e.id) && seen.add(e.id));
  const on = all.find(e => e.status.state === 'in') || all.find(e => dueToStart(e));
  if (!on) return void (f1Live.key = '');
  f1Polling = true;
  const feed = await liveTiming(on.sessionKey, on.official || on.start).catch(() => null);
  f1Polling = false;
  // Not read: the cards fall back to ESPN's leader rather than wait on.
  f1Live.failed = !feed;
  if (!feed) return void document.querySelectorAll(`[data-f1-brief="${CSS.escape(on.id)}"]`).forEach(node => fillF1Brief(node, on));
  f1Live.feed = feed;
  f1Live.key = on.id;
  for (const node of document.querySelectorAll(`[data-f1-brief="${CSS.escape(on.id)}"]`)) fillF1Brief(node, on);
  // A race or sprint on with 排名 open: its points as the cars run (tableNow's live; Jay 12-06).
  if ((on.sessionKey === 'Race' || on.sessionKey === 'SR') && state.tab === 'matches' && state.scores.league === 'f1' && state.scores.view === 'table') renderScores();
  // F1's feed says it's started or over (ESPN would minutes later): the day drawn again with it so.
  const fed = e => (e.league === 'f1' && e.sessionKey ? feedStatus(e.sessionKey, e.official || e.start, e.status) : e.status);
  if (fed(on).state !== on.status.state) {
    const turn = e => {
      const status = fed(e);
      return status === e.status ? e : { ...e, status };
    };
    for (const slot of state.days.values()) for (const k of ['events', 'others', 'rest']) if (Array.isArray(slot?.[k])) slot[k] = slot[k].map(turn);
    if (state.tab === 'home') renderHome();
    else if (state.tab === 'live') renderLive();
    else if (state.tab === 'following') renderFollowing();
    // (A race over moves the standings: an open table shows it now.)
    else if (state.tab === 'matches' && state.scores.league === 'f1') renderScores();
    renderTabs();
  }
}
everyDev('f1Feed', pollF1Live);
document.addEventListener('visibilitychange', pollF1Live);

window.__fxStarted = true;
const gated = installGate('match', locale);
watchUpdates({ current: document.querySelector('meta[name="build-version"]')?.content, key: 'orbitSports', cachePrefix: 'orbit-sports-' });
const actions = topActions(q, { refresh: reloadNow });
// Shared-Data's pack of recent games (built every few hours): each one's
// official highlights and whether ELTA has its whole game, so a sheet has
// its video at once and a card its replay. Kept on the device: an open
// after the first has it before the loading screen lifts.
watchPack = packJson('sports/watch.json', { ttl: 30 * 60_000 })
  .then(p => {
    setWatchPack(p);
    if (state.tab === 'home') renderHome();
  })
  .catch(() => {});
// Recent games over that the pack hasn't got yet: their videos looked up
// in the background, one at a time, after it's in.
renderTabs();

q.on('wallet', w => {
  state.wallet = w;
  if (state.tab === 'home' && state.days.get(state.home.date)?.at) renderHome();
});
// (The Pass turning live as Sports opens is that opening: its copy is the
// start's own reply, never read a second time while it's on its way.)
q.on('active', live => live && !passStarting && (booted && state.prefsLoaded ? takeBackPrefs() : (readPrefs({ offline: true }), savePending && state.prefsLoaded && savePrefs()), loadDay(today())));
// Live again here after Sports was used somewhere else (在這裡繼續; one
// account, many places, Jay 11-13): the Pass's follows read first and the
// newer kept, so what was followed there stays; only a newer edit here goes up.
async function takeBackPrefs() {
  const r = await q.read({ data: true }).catch(() => null);
  let p = null;
  try {
    p = r?.payload ? JSON.parse(r.payload) : null;
  } catch {}
  if (p && (p.t || 0) > (localPrefs()?.t || 0)) {
    const before = JSON.stringify(state.prefs);
    applyPrefs(r.payload);
    if (JSON.stringify(state.prefs) === before) return;
    state.days.clear();
    return showTab(state.tab);
  }
  if (r && savePending) savePrefs();
}

function firstTab() {
  const hash = location.hash.slice(1);
  if (hash === 'standings') state.scores.view = 'table';
  return TABS.includes(hash) ? hash : hash === 'scores' || hash === 'standings' ? 'matches' : 'home';
}
// A game's notice tapped (#game=<league>/<id>/<day>, lib/notice.mjs): that
// game's page, over the tab the app opens on, once the game is known (the
// day's board, a follow's or a pick's copy; its day read if it isn't one
// read already). The address is cleared after: opening the app again opens
// it where it would, and the same notice tapped again opens the game again.
let gameAsk = 0;
const sleepMs = ms => new Promise(r => setTimeout(r, ms));
function knownGame(league, id) {
  const key = `${league}:${id}`;
  const hit = e => e && `${e.league}:${e.id}` === key;
  for (const slot of state.days.values()) {
    const e = (slot?.events || []).find(hit);
    if (e) return e;
  }
  return [...followedGames(), ...(state.todayPicks || []), ...[...state.home.teams.values()].flat()].find(hit) || null;
}
async function openGameFromHash() {
  const want = readGameHash(location.hash);
  if (!want || !LEAGUES[want.league]) return;
  const n = ++gameAsk;
  const day = want.day || today();
  const until = Date.now() + 20_000;
  let e = knownGame(want.league, want.id);
  while (!e && n === gameAsk && Date.now() < until) {
    // (Once the follows are in: the day read for the leagues the person has.)
    const slot = state.days.get(day);
    const read = slot?.at && !slot.loading && slot.leagues === leaguesKey();
    if (booted && read) break;
    if (booted && !slot?.loading) loadDay(day);
    await sleepMs(150);
    e = knownGame(want.league, want.id);
  }
  if (n !== gameAsk) return;
  if (readGameHash(location.hash)) history.replaceState(null, '', location.pathname + location.search);
  if (!e) return;
  $('loading').hidden = true;
  openEvent(freshGame(e));
}
// A link or a notice's tap that points at a tab while the app is open.
window.addEventListener('hashchange', () => {
  const hash = location.hash.slice(1);
  if (readGameHash(hash)) return void openGameFromHash();
  if (!TABS.includes(hash) && hash !== 'scores' && hash !== 'standings') return;
  const tab = firstTab();
  if (tab === 'live') state.live.date = null;
  if (tab !== state.tab) showTab(tab);
  else if (tab === 'live') renderLive();
  else if (hash === 'standings' && tab === 'matches') renderScores();
});
// The loading screen stays up on the picks until they're settled, so they
// don't open half-read and fill in or reshuffle after it lifts: every
// league of theirs read (one that didn't answer read again at once, not
// in the retry's 4 s; shown as it is if it fails twice), the next day
// they play read when today's over. A cap for a connection that hangs.
const BOOT_WAIT = 12_000;
async function homeReady(until) {
  const again = new Set();
  // (A connection the kit finds slow: the saved picks at once, not the rest of the wait for fresh ones.)
  while (state.tab === 'home' && Date.now() < until && netState() === 'online') {
    const h = state.home;
    if (h.settled && !(h.partial && !again.has(h.date))) return;
    if (h.settled) {
      again.add(h.date);
      h.settled = false;
      loadDay(h.date);
    }
    await new Promise(r => setTimeout(r, 100));
  }
}
// Today's games all over, the app opens on the next day they play: that
// day, kept for today, is read alongside today's at the next open (and the
// days each sport plays with it), not one after the other.
// A followed team's game on now (its own schedule, fresh from the day's reads), or null.
// (Today's scoreboard too: the teams' own schedules come after the day's first drawing, and the jump was decided by then.)
function followedOnNow() {
  const day = state.days.get(today());
  const live = (day ? dayAll(day) : []).filter(x => x.status?.state === 'in' && !x.status.void);
  for (const f of followedTeams()) {
    const e = (state.home.teams.get(`${f.league}:${f.id}`) || []).map(freshGame).find(x => x.status?.state === 'in' && !x.status.void) || live.find(x => x.league === f.league && [x.home, x.away].some(s => String(s?.id) === String(f.id)));
    if (e) return e;
  }
  return null;
}
const JUMP_KEY = 'fx.jump.v1';
function saveJump(to) {
  try {
    localStorage.setItem(JUMP_KEY, JSON.stringify({ from: today(), to, leagues: leaguesKey() }));
  } catch {}
}
function savedJump() {
  try {
    const j = JSON.parse(localStorage.getItem(JUMP_KEY) || 'null');
    return j?.from === today() && j.leagues === leaguesKey() && j.to > today() ? j.to : null;
  } catch {
    return null;
  }
}
const pickDayHas = (date, { left = false } = {}) => {
  const slot = state.days.get(date);
  const sports = new Set(followedSports());
  const fits = e => sports.has(LEAGUES[e.league]?.sport) && !practice(e) && inPickDay(officialMs(e), date);
  return Boolean(slot?.at && !slot.partial && slot.leagues === leaguesKey() && tvDayHas(slot.events, { fits, onTv, left }));
};
const nextLeagueDay = () =>
  pickLeagues()
    .filter(k => LEAGUES[k].espn)
    .map(k => [...(leagueDays(k) || [])].filter(d => d > today()).sort()[0])
    .filter(Boolean)
    .sort()[0] || null;
function readJumpEarly() {
  // (Each league's game days, small, for nextLeagueDay.)
  pickLeagues().filter(k => LEAGUES[k].espn).forEach(k => leagueDays(k));
  // (The followed teams' own schedules beside the day's reads, not after
  // them: 首頁 waits for both before it lifts, and one after the other was
  // a whole extra round of reads, 2.5 s of a reopening on a slow link, 11-18.)
  loadFollowedTeams();
  const to = savedJump();
  if (!to) return;
  loadDay(to);
  // (That day alone: a sport's days are its chip's strip, read when the chip is tapped
  // (pickFilter), and 首頁 opens on 全部. Every followed sport's seasons were read here as well,
  // about 600 KB and parsed, most of a reopen's wait on a slow link once the day had jumped, 12-23.)
}
async function boot() {
  const until = Date.now() + BOOT_WAIT;
  // (A game's notice tapped: its page as soon as the game is known.)
  if (readGameHash(location.hash)) openGameFromHash();
  // A signed-in device opens at once on what it had: the follows and the
  // day it last read, while the Worker is asked for the fresh ones (the
  // picks wait behind the loading screen for their fresh day).
  const quick = cachedPayload('match');
  // (Opening on 賽事 or 追蹤: their code in before the loading screen lifts
  // onto them, never an empty tab first. 首頁's needs none of it.)
  const sheetsFirst = () => (firstTab() !== 'home' ? sheets().catch(() => {}) : null);
  // The TV lists (ELTA's, NBA.com's), early: the picks and rows read each
  // game's channels from them.
  tvReady();
  if (quick != null) {
    state.wallet = cachedWallet();
    applyPrefs(quick, { save: false });
    restoreDay();
    await sheetsFirst();
    if (firstTab() !== 'home') $('loading').hidden = true;
    showTab(firstTab());
    restorePlace();
  }
  passStarting = true;
  const starting = q.start().finally(() => (passStarting = false));
  // Kept on the device: today's read while the sign-in is on its way (the
  // nightly copies need none; a read through the proxy waits for that
  // sign-in, not a second one), not a round trip after it.
  // (Not under a sign-in link: its hand-off is redeemed first.)
  const early = quick != null && !/[#&]q[hp]=/.test(location.hash) ? loadDay(today()) : null;
  if (early) readJumpEarly();
  const first = await starting;
  state.wallet = first.wallet || q.wallet;
  const before = JSON.stringify(state.prefs);
  if (typeof first?.payload === 'string') applyPrefs(first.payload);
  else if (quick == null) await readPrefs(first);
  if (quick == null) await sheetsFirst();
  if (firstTab() !== 'home') $('loading').hidden = true;
  if (quick == null) {
    restoreDay();
    showTab(firstTab());
    restorePlace();
  } else if (JSON.stringify(state.prefs) !== before) {
    state.days.clear();
    showTab(state.tab);
  }
  const prefsMoved = quick != null && JSON.stringify(state.prefs) !== before;
  if (!early || prefsMoved) readJumpEarly();
  booted = true;
  setTimeout(syncFollows, 3000);
  // (Which leagues are followed, how many teams, which broadcasters: counted once a week, never whose.)
  kitUI.usageHas?.('league', state.prefs.leagues);
  kitUI.usageHas?.('team', state.prefs.follows.map(f => f.league));
  kitUI.usageHas?.('service', state.prefs.services);
  window.__bootStep?.(t('loadingGames'), 0.84);
  // Which leagues have games now (after the day's own reading, not before it).
  setTimeout(() => checkActive().catch(() => {}), 1500);
  await (early && !prefsMoved ? early : loadDay(today()));
  window.__bootStep?.(t('loadingPicks'), 0.94);
  await homeReady(until);
  $('loading').hidden = true;
  // (Every league's game days, once 首頁 is up: what the next days' reads skip by, readDay. Kept on
  // the phone, they're there from the start the next time it's opened.)
  setTimeout(() => Object.keys(LEAGUES).filter(k => LEAGUES[k].espn).forEach(k => leagueDays(k)), 1500);
  // The sheets' code once 首頁 is up (a tap on a game opens at once), not
  // ahead of the day's games on a slow link.
  sheets().catch(() => {});
  // The followed leagues' tables, read once the day's games are in: 排名 opens at once.
  setTimeout(() => followedLeagues().filter(hasStandings).slice(0, 6).forEach(warmTable), 2000);
}
if (!gated) boot();
setTimeout(() => ($('loading').hidden = true), BOOT_WAIT + 2000);

// Opens without a connection: the kit registers the worker and has it keep every file loaded.
keepOffline();
// Every screen is live (an old copy would read as now): no connection, the kit's cover, not the saved copy.
onlineOnly({ zh: '比分和賽程需要網路連線', en: 'Scores and schedules need a connection.' });
