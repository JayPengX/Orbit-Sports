// Sports data for Orbit Sports: ESPN's public site API (CPBL from its
// own site), through the Orbit data proxy, which caches every
// answer for every viewer and answers signed-in apps only.
//
// Everything is normalized into a few shapes the page draws:
//
//   event   { id, league, kind, name, short, start, status, venue, tv,
//             home, away (kind 'match'), sessions and country (kind
//             'field'), note }
//   side    { id, name, short, abbr, logo, color, score, winner, record,
//             lines (each period's score) }
//   status  { state: 'pre' | 'in' | 'post', detail, short, completed, void }
import { cpblBoxUrl, cpblSummary, cpblLineSummary } from './cpblbox.mjs';
import { tpblBoxUrl, tpblSummary, tpblPlayerUrl, tpblRosterUrl, tpblAthlete, tpblRoster, TPBL_STATS, tpblStatsPage } from './tpblbox.mjs';
import { teamBadge, teamLogo, f1Constructor, NBA_ID } from '#kit/logos.mjs';
import { detectLocale } from './i18n.mjs';
import { polymarketLine, polymarketNow, monthPack, gameKey, unpackLine, PM_LEAGUE, raceLine, raceLaps, raceEvents, raceNow, raceKey, unpackRace } from './winprob.mjs';
import { mlbDate, mlbScheduleUrl, mlbBoxUrl, mlbLiveGames, mlbGameOf, mlbBoxTables, mlbSeasonTables, mlbSquad, emptyBox, mlbDayGames, mlbGameAt, mlbLogLine, personKey, withPitchingChange } from './mlb.mjs';
import { CORE_LINEUPS, coreRosterUrl, coreStarters, withRoster, mlbLineupsUrl, mlbLineups, byRosterName, rotowireUrl, rotowireGame } from './lineups.mjs';
import { LEAGUES, hasTeams } from './leagues.mjs';
import { ESPN_LEAGUE_ID } from './search.mjs';
import { FUTURES, FUTURES_TRIM, futuresUrl, pickFuture, RELEGATED, tagUrl } from './futures.mjs';
import { courtStop } from './onfield.mjs';
import { nbaTimeouts } from './plays.mjs';
import { athleteAverages, boxSeasonPage, hasLeaders, leagueLeadersUrl, athletesUrls, parseLeagueLeaders, parseAthleteLeaders, parseTeamAthletes, teamFromLeague, teamFromRoster, f1ResultsUrl, f1PolesUrl, parseF1Leaders, footballFile, parseFootball, noteBadges } from './leaders.mjs';
import { sideWords } from '#kit/sports-highlights.mjs';
import { teamStatsUrl, parseTeamStats, parseFootballTeams, teamRanks } from './teamstats.mjs';
import { asiaMonth, asiaMonthOf, CATALOG, TSDB_DAY, TSDB_CPBL, parseTsdbDay } from '#kit/catalog.mjs';
import { proxyJson, packJson, peekJson } from '#kit/orbit.mjs';
import { mlbPostseason, mlbPostseasonUrl, mlbGameFor as postGameFor, mlbGone } from '#kit/postseason.mjs';
import { roundName } from './stage.mjs';
import { undecided } from './bracket.mjs';
import { teamNameZh } from '#kit/names.mjs';
import { groupZh } from './statnames.mjs';
import { fold } from './text.mjs';
import { parseSplits } from './hoops.mjs';
import { pctText, gbText } from './title.mjs';
import { SITE, yyyymmdd, parseStatus, overByRule, freshHeadshot, fallbackLogo, parseSeries, knockoutRound, stageFrom, favChance, usDayOf, startOf, localSide as kitLocalSide, withLogo as kitWithLogo, parseScoreboard as kitParseScoreboard } from '#kit/sports-espn.mjs';
import * as kitEspn from '#kit/sports-espn.mjs';
export { SITE, yyyymmdd, parseStatus, overByRule, freshHeadshot, fallbackLogo, parseSeries, knockoutRound, favChance, startOf, usDayOf };

export const STANDINGS = 'https://site.api.espn.com/apis/v2/sports';
export const COMMON = 'https://site.api.espn.com/apis/common/v3/sports';

// ---- Fetching ------------------------------------------------------------------

// The kit's proxyJson: requests made together go as one batch, answers are
// remembered in memory and on the device (a list younger than `ttl` is
// never asked for again, even after the app was closed).
// `valid`: the answer's shape (kit proxyJson): one without it is a failed read, never "no games".
export const getJson = (url, { ttl = 60_000, trim = '', mirror = true, alone = false, valid = null } = {}) => proxyJson(url, { ttl, trim, mirror, alone, valid });
// A scoreboard has its list of events, an empty one on a quiet day: an empty
// object or an error's JSON is a page unread (這天的賽程還讀不到), never a day
// without games, and never kept over the day's last good copy.
export const scoreboardShaped = j => Array.isArray(j?.events);
// How long a live answer (scores, a game's summary) is kept before asking again.
// A live read kept on the phone only to share one read between the parts that want it: the refresh speed is the admin panel's (kit dev), the proxy's cache the rest.
export const LIVE_TTL = 2_000;

// ---- Parsing: statuses and sides --------------------------------------------------

const logoOf = team => team?.logo || team?.logos?.[0]?.href || null;
// A side's short name, ESPN's unless it cut the full one mid-word or
// squeezed it ("Worcester Ci", "Kid'minster": the FA Cup's non-league
// clubs, 2026-10): then the full one ("Man United" kept).
const shortName = who => {
  const [short, full] = [who.shortDisplayName || who.shortName || '', who.displayName || ''];
  if (!short) return full;
  const cut = full !== short && full.startsWith(short) && /\w$/.test(short) && /^\w/.test(full.slice(short.length));
  const squeezed = /\w'\w/.test(short) && !full.includes("'");
  return full && (cut || squeezed) ? full : short;
};
function parseSide(c) {
  if (!c) return null;
  const team = c.team || {};
  const athlete = c.athlete || {};
  const who = c.team ? team : athlete;
  const record = Array.isArray(c.records) ? c.records.find(r => r.type === 'total' || r.name === 'overall')?.summary || c.records[0]?.summary : Array.isArray(c.record) ? c.record[0]?.displayValue : '';
  return {
    id: String(who.id ?? c.id ?? ''),
    athlete: !c.team && Boolean(c.athlete),
    name: who.displayName || who.fullName || who.name || '',
    short: shortName(who),
    abbr: who.abbreviation || (who.shortName || '').slice(0, 3).toUpperCase(),
    logo: logoOf(team) || athlete.flag?.href || freshHeadshot(athlete.headshot?.href) || null,
    color: team.color ? `#${team.color}` : null,
    alt: team.alternateColor ? `#${team.alternateColor}` : null,
    score: c.score?.displayValue ?? (typeof c.score === 'string' || typeof c.score === 'number' ? String(c.score) : ''),
    winner: Boolean(c.winner),
    record: record || '',
    lines: (c.linescores || []).map(l => l.displayValue ?? String(l.value ?? '')),
    // A basketball side's timeouts left (the summary's header has them while it's on).
    timeouts: Number.isFinite(c.timeoutsRemaining) ? c.timeoutsRemaining : null,
    timeoutsUsed: Number.isFinite(c.timeoutsUsed) ? c.timeoutsUsed : null,
    // Its team fouls this period and whether the other side shoots for them now (加罰).
    fouls: Number.isFinite(c.fouls?.teamFoulsCurrent) ? { now: c.fouls.teamFoulsCurrent, bonus: Boolean(c.fouls.bonusState) && !/^none$/i.test(c.fouls.bonusState) } : null,
    homeAway: c.homeAway || null,
    order: c.order ?? null
  };
}

// ---- Scoreboards -------------------------------------------------------------------

// An NBA team's logo is always NBA.com's primary mark (the kit's): ESPN's
// files are some clubs' alternates (the Celtics' shamrock). A club from
// outside the league (a preseason guest: the London Lions) has the kit's
// own (NBA_GUESTS), else its initial.
// A guest (no NBA.com mark) is marked so: no team page, nothing to follow.
const nbaLogo = (league, side) => (league === 'nba' && side && !side.athlete ? { ...side, logo: teamLogo('nba', side.en || side.name), ...(NBA_ID[side.en || side.name] ? {} : { guest: true }) } : side);
// The kit's localSide / withLogo / parseScoreboard (kit/sports-espn.mjs), in the reader's language.
export const localSide = (league, raw, lang = detectLocale()) => kitLocalSide(league, raw, lang);
const withLogo = (league, side) => kitWithLogo(league, side, detectLocale());

// A race weekend or a tournament, as of `now`: over once its last session
// has had its time (the feed can keep a weekend "in progress" for days), and
// `at` the session that's on or next (the weekend's own date is its first
// day). Other events unchanged.
const SESSION_MS = 4 * 3_600_000;
export function settleField(e, now = Date.now()) {
  if (!e?.sessions || e.sessionKey) return e;
  // (Each session's state by the one rule, sessionStatus: F1's own feed calling it over counts here too.)
  const sessions = e.sessions
    .filter(x => x.start)
    .map(x => ({ ...x, status: sessionStatus(x, now) }))
    .sort((a, b) => Date.parse(a.start) - Date.parse(b.start));
  const live = sessions.find(x => x.status.state === 'in' && Date.parse(x.start) + SESSION_MS > now);
  const next = sessions.find(x => x.status.state === 'pre' && Date.parse(x.start) + SESSION_MS > now);
  const last = sessions.at(-1);
  const endAt = Math.max(last ? Date.parse(last.start) + SESSION_MS : 0, e.end ? Date.parse(e.end) + 24 * 3_600_000 : 0);
  const over = (sessions.length && sessions.every(x => x.status.state === 'post')) || (!live && !next && endAt && endAt < now);
  if (over) return { ...e, at: last?.start || e.start, status: { ...e.status, state: 'post', completed: true } };
  const on = live || next;
  return { ...e, at: on?.start || e.start, session: on?.name || '', status: live ? { ...e.status, state: 'in' } : e.status.state === 'in' ? { ...e.status, state: 'pre' } : e.status };
}

// A race weekend's sessions by their feed code, each listed as an event of
// its own (practice too: ELTA carries every F1 session live).
export const SESSION_NAMES = {
  FP1: { zh: '第一次練習', en: 'Practice 1', short: { zh: '一練', en: 'FP1' } },
  FP2: { zh: '第二次練習', en: 'Practice 2', short: { zh: '二練', en: 'FP2' } },
  FP3: { zh: '第三次練習', en: 'Practice 3', short: { zh: '三練', en: 'FP3' } },
  SS: { zh: '衝刺排位賽', en: 'Sprint qualifying', short: { zh: '衝刺排位', en: 'SQ' } },
  SQ: { zh: '衝刺排位賽', en: 'Sprint qualifying', short: { zh: '衝刺排位', en: 'SQ' } },
  SR: { zh: '衝刺賽', en: 'Sprint', short: { zh: '衝刺賽', en: 'Sprint' } },
  Qual: { zh: '排位賽', en: 'Qualifying', short: { zh: '排位', en: 'Quali' } },
  Race: { zh: '正賽', en: 'Race', short: { zh: '正賽', en: 'Race' } }
};
const MAIN_SESSIONS = ['FP1', 'FP2', 'FP3', 'SS', 'SQ', 'SR', 'Qual', 'Race'];
// F1 on TV here (ELTA, from Sky's coverage of F1's international feed)
// opens with the title sequence, F1's theme, a few minutes before the
// session's official time. Schedules show the official time (what every
// schedule says, 16:30 not 16:26); 轉播 and the picks use the titles' time (`at`;
// a start notice goes 5 minutes before the official start, lib/notice.mjs noticeAt),
// so they're never missed, without a second time on screen. The race's
// titles follow the anthem about 5 minutes before (the owner's watching). Minutes before; estimates (F1 publishes none: the race's come after
// the anthem, the others just before the session), tuned here.
export const TITLES_BEFORE = { Race: 5, SR: 5, Qual: 4, SS: 4, SQ: 4, FP1: 4, FP2: 4, FP3: 4 };
export const titlesAt = (league, abbr, start) => (league === 'f1' && TITLES_BEFORE[abbr] && start ? new Date(Date.parse(start) - TITLES_BEFORE[abbr] * 60_000).toISOString().replace(':00.000Z', 'Z') : start);
export const sessionName = (x, lang = 'zh', short = false) => {
  const n = SESSION_NAMES[x?.abbr];
  if (!n) return x?.name || x?.abbr || '';
  return short ? n.short[lang === 'en' ? 'en' : 'zh'] : n[lang === 'en' ? 'en' : 'zh'];
};
// A race weekend as its sessions, each an event (the weekend's other
// fields kept, so its sheet opens on that session). Anything else as it is.
// Sessions F1's own feed has said are over ('FP1|<start>'): ESPN's copy says
// so minutes later (a sprint qualifying stayed "on" well after its end).
// (Kept on the device, two days: an app opened after the flag drew the
// session as still on, until the feed's first read took it away.)
const ENDED = 'fx.f1ended';
export const feedEnded = (() => {
  let kept = {};
  try {
    kept = JSON.parse(localStorage.getItem(ENDED) || '{}') || {};
  } catch {}
  const now = Date.now();
  for (const k of Object.keys(kept)) if (now - kept[k] > 2 * 86_400_000) delete kept[k];
  const set = new Set(Object.keys(kept));
  const add = set.add.bind(set);
  set.add = k => {
    if (!set.has(k)) {
      kept[k] = Date.now();
      try {
        localStorage.setItem(ENDED, JSON.stringify(kept));
      } catch {}
    }
    return add(k);
  };
  return set;
})();
// …and the ones it has said are running ('Started'): live at once, not when
// ESPN's copy says so minutes later.
export const feedStarted = new Set();
// …and when it last said one was still on (a qualifying between its parts,
// which ESPN's copy can call over): on, while that's fresh (2 minutes).
export const feedOnAt = new Map();
// A session's status as F1's feed has it, over ESPN's ('FP1', its official start).
export function feedStatus(abbr, start, status) {
  const k = `${abbr}|${start}`;
  // (ESPN's words for it with it: "In Progress" stayed on a race over.)
  if (feedEnded.has(k) && status?.state !== 'post') return { ...status, state: 'post', completed: true, detail: 'Final', short: 'Final' };
  if (!feedEnded.has(k) && status?.state === 'post' && Date.now() - (feedOnAt.get(k) || 0) < 120_000) return { ...status, state: 'in', completed: false };
  if (feedStarted.has(k) && status?.state === 'pre') return { ...status, state: 'in' };
  return status;
}
// Due to start: its start a minute away or passed (up to 3 h), not yet said to be on.
// On air: under way, or its start come and ESPN not yet saying so (an NBA
// tip-off is minutes after the hour): one rule for the home's 直播中 and the 直播 tab.
// A game whose hour isn't set (待定, its start a stand-in) is neither until
// ESPN says it's on: its start is a guess (ELTA's slot, timeFrom, is a time).
const guessed = x => Boolean(x?.timeTbd && !x.timeFrom);
export const onAir = (x, now = Date.now()) => !x?.status?.void && (x?.status?.state === 'in' || (x?.status?.state === 'pre' && !guessed(x) && Date.parse(x.start) <= now && now - Date.parse(x.start) < 3 * 3_600_000));
// What a side's first game not over is called, one rule for every page: on now, on air and about to
// start, or 下一場 (a team's page kept 下一場 over the Knicks' second quarter, Jay 12-27).
export function nextWord(e, lang = 'zh', now = Date.now()) {
  const en = lang === 'en';
  if (e?.status?.state === 'in') return en ? 'Live now' : '正在進行';
  if (onAir(e, now)) return en ? 'On air' : '轉播中';
  return en ? 'Up next' : '下一場';
}
export const dueToStart = (x, now = Date.now()) => x?.status?.state === 'pre' && !guessed(x) && Date.parse(x.start) - now < 60_000 && now - Date.parse(x.start) < 3 * 3_600_000;
// A session's state, the one rule for every view of it (the home's cards,
// the weekend's sheet): F1's own feed where it has said, and a session long
// past its start over, whatever ESPN still says ("on", "to come").
export function sessionStatus(x, now = Date.now()) {
  const done = Date.parse(x.start) + SESSION_MS < now || feedEnded.has(`${x.abbr}|${x.start}`);
  return feedStatus(x.abbr, x.start, done && x.status.state !== 'post' ? { ...x.status, state: 'post', completed: true, detail: 'Final', short: 'Final' } : x.status);
}
export function splitWeekend(e, now = Date.now(), lang = 'zh') {
  if (e?.kind !== 'field' || LEAGUES[e.league]?.sport !== 'racing' || e.sessionKey) return [e];
  const main = (e.sessions || []).filter(x => x.start && MAIN_SESSIONS.includes(x.abbr));
  if (main.length < 2) return [settleField(e, now)];
  return main.map(x => {
    const status = sessionStatus(x, now);
    const shown = titlesAt(e.league, x.abbr, x.start);
    return { ...e, id: `${e.id}~${x.abbr}`, weekend: e.id, start: shown, at: shown, official: x.start, titles: shown, end: null, session: sessionName(x, lang), sessionKey: x.abbr, status };
  });
}

// A game's time from another list (ELTA's, the app's): set from outside, ESPN's own stands once it has one.
let timeFix = e => e;
export const fixTimes = fn => (timeFix = fn);
export const fixTime = (e, _, list = []) => (e?.timeTbd && !e.timeFrom ? timeFix(e, list) : e);
export const parseScoreboard = (data, league) => kitParseScoreboard(data, league, { lang: detectLocale() });

// The newest copy of each game read from a live list (a scoreboard, a
// match's summary): a team's schedule is kept for minutes (the proxy longer),
// and its copy of a game on now, or just over, is behind. freshGame(e) is
// `e` with the newest state and score known.
const latest = new Map();
export const noteLatest = list => {
  const at = Date.now();
  for (const e of list) if (e?.kind === 'match' && e.status) latest.set(`${e.league}:${e.id}`, { at, e });
  if (latest.size > 3000) for (const k of [...latest.keys()].slice(0, 1000)) latest.delete(k);
  return list;
};
const STATE_ORDER = { pre: 0, in: 1, post: 2 };
export function freshGame(e) {
  const got = e && latest.get(`${e.league}:${e.id}`);
  if (!got || got.e === e) return e;
  const f = got.e;
  // A game called off then put on again (postponed, moved to another day):
  // the newer copy, with its new start.
  if (e.status?.void && !f.status?.void && f.start) return { ...e, start: f.start, status: f.status, timeTbd: f.timeTbd };
  // Never backwards (a list cached longer saying 'on' after one said 'over').
  if ((STATE_ORDER[f.status.state] ?? 0) < (STATE_ORDER[e.status?.state] ?? 0)) return e;
  // The record too: a copy from before the whistle brought to 'over' kept
  // its 6-game record, and the table (liveTable: a side whose record its
  // table already has) took the game as counted, leaving it out.
  const side = (mine, theirs) => (mine && theirs && String(mine.id) === String(theirs.id) ? { ...mine, score: theirs.score, winner: theirs.winner, record: theirs.record || mine.record } : mine);
  return { ...e, status: f.status, series: f.series || e.series, live: f.live ?? e.live, home: side(e.home, f.home), away: side(e.away, f.away) };
}

// Each playoff series as the newest game over in it has it. The days to come
// are the nightly copies (Shared-Data's mirror, built before tonight's games):
// built on top of with what's been played since, a series won drops its
// "If Necessary" games, and a game that's now sure to be played loses its
// （如需）. settleSeries(list) -> the list so.
const seriesNow = new Map();
const seriesKey = e => `${e.league}|${e.round?.key}|${[e.home?.id, e.away?.id].map(String).sort().join('|')}`;
const playedOf = s => Object.values(s?.wins || {}).reduce((n, w) => n + (Number(w) || 0), 0);
// A series won, by its two sides' abbreviations (as ESPN's next-round
// placeholder names them, "CLE/CHW"): the winner. ESPN leaves the next
// round's games on the placeholder for hours after the deciding game (its
// id -2: no team page, no schedule), so the winner is put in here.
const seriesWon = new Map();
const pairKey = (league, abbrs) => `${league}|${abbrs.map(a => String(a).toUpperCase()).sort().join('/')}`;
export function seriesWinner(e) {
  const s = e?.series;
  if (!s?.completed || e.status?.state !== 'post') return null;
  const top = Math.max(...Object.values(s.wins).map(Number));
  const id = Object.keys(s.wins).find(k => Number(s.wins[k]) === top);
  return [e.home, e.away].find(x => String(x?.id) === id) || null;
}
// A side still "A/B" whose series is decided: the winner, as this game's side.
export function decidedSide(league, side) {
  if (!side || /^\d+$/.test(String(side.id ?? '')) || !String(side.abbr || '').includes('/')) return side;
  const w = seriesWon.get(pairKey(league, String(side.abbr).split('/')));
  return w ? { ...w, score: '', winner: false, lines: [], homeAway: side.homeAway, order: side.order } : side;
}
// A series' games by number where ESPN's notes don't say it (MLS's best of three: "NE leads series 1-0" on
// all of them, no "Game 3"), from a list that holds every one (the season's pack, the playoffs read):
// G1, G2, G3 by their days, and the last （如需） while the series could end before it, as MLB's are
// (Jay 2026-11-26: "no 如需"). Never from one day's list: game 3 alone there would read G1.
const seriesOrder = new Map();
// (Every list's games added to what's known, never put in its place: one missing a game can't renumber the rest.)
export function noteSeriesGames(list) {
  for (const e of list || []) {
    if (e?.kind !== 'match' || !(e.series?.games > 1) || !e.round || /\bgame \d/i.test(e.note || '')) continue;
    const k = seriesKey(e);
    if (!seriesOrder.has(k)) seriesOrder.set(k, new Map());
    seriesOrder.get(k).set(String(e.id), Date.parse(e.start) || 0);
  }
}
export function seriesGameNo(e) {
  const known = e?.series?.games && e.round ? seriesOrder.get(seriesKey(e)) : null;
  if (!known?.has(String(e.id))) return 0;
  return [...known].sort((a, b) => a[1] - b[1]).findIndex(([id]) => id === String(e.id)) + 1;
}
function numbered(e) {
  const n = seriesGameNo(e);
  const r = e.stage?.round;
  if (!n || !r || /\bG\d|（如需）/.test(r.zh) || /\bgame \d/i.test(e.note || '')) return e;
  const need = Math.ceil(e.series.games / 2);
  const lead = Math.max(0, ...Object.values(e.series.wins || {}).map(Number));
  // Sure to be played: no side can have won it before, whatever happens until then.
  const maybe = e.status?.state === 'pre' && n > need && !(lead + (n - 1 - playedOf(e.series)) < need);
  return { ...e, stage: { ...e.stage, round: { zh: `${r.zh} G${n}${maybe ? '（如需）' : ''}`, en: `${r.en} - Game ${n}${maybe ? ' If Necessary' : ''}` } } };
}
// A series as its finished games make it up to `e` (each game's own winner), where ESPN's tally lags
// a game behind (Jay 11-29: Columbus 2-0 up on Miami read 1-0 with G3 still 如需). Its line in ESPN's words.
const seriesResults = new Map();
function countedSeries(e) {
  const s = e.series;
  const games = [...(seriesResults.get(seriesKey(e))?.values() || [])].filter(g => Date.parse(g.start) <= Date.parse(e.start));
  if (!games.length) return s;
  const wins = Object.fromEntries([e.home, e.away].map(x => [String(x.id), 0]));
  for (const g of games) if (g.winner in wins) wins[g.winner]++;
  const played = Object.values(wins).reduce((n, w) => n + w, 0);
  if (played <= playedOf(s)) return s;
  const need = Math.ceil((Number(s.games) || 0) / 2);
  const [a, b] = Object.entries(wins).sort((x, y) => y[1] - x[1]);
  const abbr = id => [e.home, e.away].find(x => String(x.id) === id)?.abbr || id;
  const completed = Boolean(need) && a[1] >= need;
  const summary = a[1] === b[1] ? `Series tied ${a[1]}-${b[1]}` : `${abbr(a[0])} ${completed ? 'wins' : 'leads'} series ${a[1]}-${b[1]}`;
  return { ...s, wins, completed, summary };
}
const gameWinner = e => {
  const flagged = [e.home, e.away].find(x => x?.winner);
  if (flagged) return String(flagged.id);
  const [h, a] = [Number(e.home?.score), Number(e.away?.score)];
  return Number.isFinite(h) && Number.isFinite(a) && h !== a ? String(h > a ? e.home.id : e.away.id) : null;
};
// A series game not to be played (Jay 11-30: MLS's G3s after 2-0 read 延期 on 12/3, a nightly copy's
// "1-0" on them; ESPN's own canceled, or still "scheduled"): its series over by anything known of it —
// a game over in it, its two through to the next round, or its own words ("CIN win series 2-0").
export function notNeeded(e) {
  if (e?.kind !== 'match' || !e.round || !e.series || !(e.status?.void || e.status?.state === 'pre')) return false;
  if (seriesNow.get(seriesKey(e))?.completed) return true;
  if (e.home?.abbr && e.away?.abbr && seriesWon.has(pairKey(e.league, [e.home.abbr, e.away.abbr]))) return true;
  const said = /\bwins? series\b/i.test(`${e.note || ''} ${e.series.summary || ''}`);
  return Boolean(e.series.completed && (e.status.void || said || playedOf(e.series) >= Math.ceil((Number(e.series.games) || 0) / 2)));
}
export function settleSeries(list) {
  for (const e of list) {
    if (e?.kind !== 'match' || !e.series || !e.round || e.status?.state !== 'post') continue;
    const k = seriesKey(e);
    const w = gameWinner(e);
    if (w) (seriesResults.get(k) || seriesResults.set(k, new Map()).get(k)).set(String(e.id), { start: e.start, winner: w });
  }
  list = list.map(e => {
    if (e?.kind !== 'match' || !e.series || !e.round || e.status?.state !== 'post') return e;
    const s = countedSeries(e);
    return s === e.series ? e : { ...e, series: s };
  });
  for (const e of list) {
    if (e?.kind !== 'match' || !e.series || !e.round || e.status?.state !== 'post') continue;
    const k = seriesKey(e);
    if (playedOf(e.series) >= playedOf(seriesNow.get(k))) seriesNow.set(k, e.series);
    const w = seriesWinner(e);
    if (w) seriesWon.set(pairKey(e.league, [e.home?.abbr, e.away?.abbr]), w);
  }
  list = list.map(e => {
    if (e?.kind !== 'match' || e.status?.state === 'post') return e;
    const [home, away] = [decidedSide(e.league, e.home), decidedSide(e.league, e.away)];
    return home === e.home && away === e.away ? e : { ...e, home, away };
  });
  const out = [];
  for (const e of list) {
    // A series game not needed (Jay 11-30: MLS's G3s after 2-0, ESPN's "Canceled", read 延期; Dallas's still "scheduled"): gone.
    if (notNeeded(e)) continue;
    const s = e?.kind === 'match' && e.round && e.status?.state === 'pre' ? seriesNow.get(seriesKey(e)) : null;
    // Nothing newer than what the game itself says.
    if (!s || playedOf(s) <= playedOf(e.series)) {
      out.push(e);
      continue;
    }
    if (s.completed) continue;
    const game = Number(/\bgame (\d+)/i.exec(e.note)?.[1]) || 0;
    const need = Math.ceil((s.games || 0) / 2);
    const lead = Math.max(0, ...Object.values(s.wins).map(Number));
    // Sure to be played: neither side can have won it before, whatever happens until then.
    const sure = /if necessary/i.test(e.note) && game && need && lead + (game - 1 - playedOf(s)) < need;
    const note = sure ? e.note.replace(/\s*-?\s*if necessary/i, '') : e.note;
    out.push({ ...e, series: s, note, ...(sure && e.stage?.round ? { stage: { ...e.stage, round: { zh: roundName(note, 'zh'), en: note } } } : {}) });
  }
  return out.map(numbered);
}

// A page over for good (a day two or more back, or a month before the one
// two days back): kept on the phone `keep`, never asked again every few seconds.
export function pastPage(d, now = Date.now()) {
  const old = yyyymmdd(new Date(now - 2 * 86_400_000));
  return /^\d{8}$/.test(d) ? d < old : /^\d{6}$/.test(d) && d < old.slice(0, 6);
}
// A day three or more days from now (nothing on it live yet).
export const farPage = (d, now = Date.now()) => /^\d{8}$/.test(d) && d > yyyymmdd(new Date(now + 2 * 86_400_000));
// `keep`: how long a past day is kept on the phone (6 hours unless said);
// `ahead`: a day three or more days off (its schedule, nothing live), live's unless said.
export async function scoreboard(league, dates, keep = 6 * 3_600_000, ahead = LIVE_TTL) {
  const l = LEAGUES[league];
  if (l?.asia) return asiaEvents(league);
  const list = [].concat(dates || []);
  // Scores on now: read again after 10 seconds (the proxy's live copy).
  // A day or month over: kept on the phone 6 hours, not asked again every few seconds.
  const urlOf = d => `${SITE}/${l.espn}/scoreboard?dates=${d}&limit=200`;
  const pages = list.length ? await Promise.all(list.map(d => getJson(urlOf(d), { ttl: pastPage(String(d)) ? keep : farPage(String(d)) ? ahead : LIVE_TTL, valid: scoreboardShaped }).catch(() => null))) : [await getJson(`${SITE}/${l.espn}/scoreboard`, { ttl: LIVE_TTL, valid: scoreboardShaped })];
  // Not one page read: a failure, never "no games" (a day saved without the
  // league, or the league taken for out of season).
  if (!pages.some(Boolean)) throw new Error(`${league}: unread`);
  // Some pages unread: what came, said so (`unread`, the pages), so a day
  // missing a page's games is never kept as the whole day.
  const unread = list.filter((d, i) => !pages[i]).map(String);
  const said = events => (unread.length ? Object.assign(events, { unread }) : events);
  const parsed = pages.map((p, i) => (p ? parseScoreboard(p, league).map(e => ({ ...e, usDay: /^\d{8}$/.test(String(list[i] ?? '')) ? String(list[i]) : usDayOf(e.start) })) : []));
  settleSeries(parsed.flat());
  const seen = new Set();
  let events = parsed.flat().filter(e => !seen.has(e.id) && seen.add(e.id));
  // (A game to come with a side TBD on a day's page: its month's page asked too, which ESPN keeps
  // fresher; its copy there where it knows the sides. Jay 12-13: the MLS final, 新英格蘭 at 溫哥華 on
  // the month's page, read 待定 v 待定 and its time 待定 from the day's.)
  const stale = events.filter(behindPage);
  if (stale.length && list.some(d => /^\d{8}$/.test(String(d)))) {
    const months = [...new Set(stale.map(e => String(e.usDay || usDayOf(e.start)).slice(0, 6)))];
    const fresh = (await Promise.all(months.map(m => getJson(urlOf(m), { ttl: 10 * 60_000, valid: scoreboardShaped }).catch(() => null))))
      .filter(Boolean)
      .flatMap(p => parseScoreboard(p, league));
    events = fresherCopies(events, fresh);
  }
  if (league !== 'mlb') return said(noteLatest(settleSeries(events)).map(fixTime));
  const [live] = await Promise.all([withMlbLive(events), loadPostseason(events)]);
  return said(noteLatest(byMlbPostseason(settleSeries(await withMlbHours(live)))).map(fixTime));
}

// A game to come a page lists with a side TBD (ESPN's "TBD Home"): another page may know it.
export const behindPage = e => e?.kind === 'match' && e.status?.state === 'pre' && (undecided(e.home) || undecided(e.away));
// Each game a page has behind (behindPage) as another page has it, where that one knows both
// sides: its sides, start and status (the day it's on kept, `usDay`); every other game as it was.
export function fresherCopies(events, others) {
  const byId = new Map((others || []).filter(x => x?.kind === 'match' && !undecided(x.home) && !undecided(x.away)).map(x => [String(x.id), x]));
  return events.map(e => (behindPage(e) && byId.has(String(e.id)) ? { ...byId.get(String(e.id)), usDay: e.usDay } : e));
}

// One game as its day's list has it, alone (ESPN's scoreboard/<id>: the same
// game, 2-4 KB, where its day's page carries every game of the day, 6-40 KB):
// what an open game's page reads at each beat. A failure when ESPN has it no
// more (the page reads its day instead).
export async function gameNow(league, id) {
  const l = LEAGUES[league];
  const raw = await getJson(`${SITE}/${l.espn}/scoreboard/${encodeURIComponent(id)}`, { ttl: LIVE_TTL });
  const events = raw?.id ? parseScoreboard({ events: [raw] }, league).map(e => ({ ...e, usDay: usDayOf(e.start) })) : [];
  if (!events.length) throw new Error(`${league}: ${id} unread`);
  settleSeries(events);
  if (league !== 'mlb') return noteLatest(settleSeries(events)).map(fixTime)[0];
  const [live] = await Promise.all([withMlbLive(events), loadPostseason(events)]);
  return noteLatest(byMlbPostseason(settleSeries(await withMlbHours(live)))).map(fixTime)[0];
}

// ---- MLB's hours where ESPN has none ---------------------------------------------------
//
// ESPN leaves an MLB game's hour unset (待定) months after MLB has set it: Opening Day's and the
// spring's every game (Jay 11-26: "every single future MLB day has a lot of 待定"). MLB's own
// schedule for that day (statsapi, read by date, kept 6 hours) gives each game's hour; one it
// hasn't set either stays 待定. A game is its two clubs on that US date, a doubleheader's in order.
const mlbDays = new Map();
const clubIs = (name, side) => {
  const n = String(name || '').toLowerCase();
  return Boolean(n) && [side?.en, side?.full, side?.enName, side?.name].some(x => x && (String(x).toLowerCase() === n || n.endsWith(` ${String(x).toLowerCase().split(' ').pop()}`)));
};
export function mlbHours(events, days) {
  const used = new Set();
  return events.map(e => {
    if (e?.league !== 'mlb' || !e.timeTbd || e.status?.state !== 'pre') return e;
    const g = (days.get(mlbDate(e.start)) || []).find(x => !used.has(x.gamePk) && !x.status?.startTimeTBD && clubIs(x.teams?.home?.team?.name, e.home) && clubIs(x.teams?.away?.team?.name, e.away));
    if (!g) return e;
    used.add(g.gamePk);
    return { ...e, start: g.gameDate, timeTbd: undefined, timeFrom: undefined };
  });
}
export async function withMlbHours(events) {
  const tbd = [...new Set(events.filter(e => e?.league === 'mlb' && e.timeTbd && e.status?.state === 'pre').map(e => mlbDate(e.start)))];
  if (!tbd.length) return events;
  for (const d of tbd)
    if (!mlbDays.has(d)) mlbDays.set(d, getJson(`https://statsapi.mlb.com/api/v1/schedule?sportId=1&date=${d}`, { ttl: 6 * 3_600_000 }).then(x => x?.dates?.[0]?.games || [], () => (mlbDays.delete(d), [])));
  const got = new Map(await Promise.all(tbd.map(async d => [d, await mlbDays.get(d)])));
  return mlbHours(events, got);
}

// ---- MLB's postseason over the copies ------------------------------------------------
//
// The days are read through the proxy, each at its own moment, so one series could show G4 待定, G5
// timed and G6 待定. MLB's own list of the games still to come
// (kit/postseason.mjs: one small read for all of October, minutes fresh) is
// one moment for all of them: every playoff game to come takes its time,
// 待定 and 如需 from it, and one MLB no longer lists (its series over) goes.
let postNow = null;
// (A team's schedule has no round: its note says it, "ALCS - Game 3".)
const waitingPost = e => e?.league === 'mlb' && (e.round || /\bgame \d/i.test(e.note || '')) && e.status?.state === 'pre';
export async function loadPostseason(events) {
  if (!events.some(waitingPost)) return postNow;
  // Only games from yesterday's US date on are taken off (one of last night's not started yet is still listed).
  const from = mlbDate(Date.now() - 86_400_000);
  const data = await getJson(mlbPostseasonUrl(from.slice(0, 4)), { ttl: 5 * 60_000, mirror: false }).catch(() => null);
  if (data?.dates) postNow = { from, list: mlbPostseason(data) };
  return postNow;
}
export function byMlbPostseason(list, post = postNow) {
  if (!post?.list) return list;
  const out = [];
  for (const e of list) {
    if (!waitingPost(e) || !e.note) {
      out.push(e);
      continue;
    }
    const g = postGameFor(post.list, e);
    if (!g) {
      // Not on MLB's list, its series over: it won't be played.
      if (!mlbGone(post.list, e, mlbDate(e.start), post.from)) out.push(e);
      continue;
    }
    const plainNote = e.note.replace(/\s*-?\s*if necessary/i, '');
    const note = g.maybe ? `${plainNote} If Necessary` : plainNote;
    // Timed by MLB: its hour. Not yet: 待定 on MLB's day (ELTA's slot put back on after, fixTime).
    const when = g.timeTbd ? { start: e.timeTbd && mlbDate(e.start) === g.day ? e.start : g.start, timeTbd: true, timeFrom: undefined } : { start: g.start, timeTbd: undefined, timeFrom: undefined };
    out.push({ ...e, ...when, note, ...(e.stage ? { stage: { ...e.stage, round: { zh: roundName(note, 'zh'), en: note } } } : {}) });
  }
  return out;
}

// An MLB game on now without ESPN's count (its feed can go innings with the
// score alone): the count, runners, batter, pitcher and last play from MLB's own.
const blankLive = e => e.status.state === 'in' && e.live?.outs == null;
const mlbGames = async date => mlbLiveGames(await getJson(mlbScheduleUrl(date), { ttl: LIVE_TTL }));
async function withMlbLive(events) {
  const days = [...new Set(events.filter(blankLive).map(e => mlbDate(e.start)))];
  if (!days.length) return events;
  const games = (await Promise.all(days.map(d => mlbGames(d).catch(() => [])))).flat();
  return events.map(e => {
    const g = blankLive(e) && mlbGameOf(games, e);
    return g ? { ...e, live: { ...e.live, ...g.live } } : e;
  });
}

// A league's whole year of games: the nightly pack (Shared-Data, built
// at midnight), never ESPN's 6 MB year page through the proxy (a few at once
// ran the proxy out of memory, and parsing them froze the phone). Only an
// pack not built yet, reads the page itself.
export function yearPage(league, year) {
  const l = LEAGUES[league];
  const direct = () => getJson(`${SITE}/${l.espn}/scoreboard?dates=${year}&limit=500`, { ttl: 6 * 3_600_000 });
  return packJson(`sports/${league}/${year}.json`).catch(direct);
}

// A whole season of a race series (ESPN answers
// `dates=<year>` with every event of that year): past results and every
// future event, not only the current one. Late in the year, next year's too.
export async function seasonEvents(league, now = Date.now()) {
  const l = LEAGUES[league];
  if (l?.asia) return asiaEvents(league, 0, now);
  const d = new Date(now);
  const years = [d.getUTCFullYear(), ...(d.getUTCMonth() >= 10 ? [d.getUTCFullYear() + 1] : [])];
  // The year from last night's pack; this week's state (a race just run, its
  // results) from the current scoreboard over it.
  const [now0, ...pages] = await Promise.all([getJson(`${SITE}/${l.espn}/scoreboard`, { ttl: 5 * 60_000 }).catch(() => null), ...years.map(y => yearPage(league, y).catch(() => null))]);
  // A race series' last year too until a race of this one is run (F1's page from New Year read an
  // empty year and lost the whole last season, its every weekend, until ESPN listed the next, Jay 12-07).
  const begun = l.kind !== 'match' && [now0, ...pages].some(p => p && parseScoreboard(p, league).some(e => !e.status?.void && ['in', 'post'].includes(e.status?.state) && Date.parse(e.start) <= now && new Date(e.start).getUTCFullYear() === years[0]));
  if (l.kind !== 'match' && !begun) pages.push(await yearPage(league, years[0] - 1).catch(() => null));
  const seen = new Set();
  const events = [now0, ...pages]
    .filter(Boolean)
    .flatMap(p => parseScoreboard(p, league))
    .filter(e => !seen.has(e.id) && seen.add(e.id))
    .sort((a, b) => Date.parse(a.start) - Date.parse(b.start));
  noteSeriesGames(events);
  return events.length ? events : scoreboard(league);
}

// ---- A team's form (近況) --------------------------------------------------------

// A score there is to say (a number; '' or none is no score yet: a dash
// where it's shown, never a 0).
export const hasScore = v => v != null && String(v).trim() !== '' && Number.isFinite(Number(v));
// A result for one side against the other: 'W', 'L', 'D' (level), or ''
// with no score to say it by. The feed's winner first (a shootout, a
// forfeit), else the scores. Every result shown (a form pill, a team's
// last game, a player's, a notice) is this one rule.
export function outcome(us, them) {
  if (us?.winner) return 'W';
  if (them?.winner) return 'L';
  if (!hasScore(us?.score) || !hasScore(them?.score)) return '';
  const [a, b] = [Number(us.score), Number(them.score)];
  return a > b ? 'W' : a < b ? 'L' : 'D';
}
// The score from one side's view ("1-2" lost, as a player's game log has
// it, never ESPN's winner-first 2-1), '' without one.
export const sideScore = (us, them) => (hasScore(us?.score) && hasScore(them?.score) ? `${String(us.score).trim()}-${String(them.score).trim()}` : '');
// A game from one side ({ home, us, them }): `id` its team's.
export const sidesFor = (x, id) => {
  const home = String(x?.home?.id) === String(id);
  return { home, us: home ? x?.home : x?.away, them: home ? x?.away : x?.home };
};
// A game's result for one side: 'W', 'D', 'L' ('' with no score).
export function resultFor(x, id) {
  const { us, them } = sidesFor(x, id);
  return outcome(us, them);
}
// Its last five in the competition it's opened from (the owner, 2026-10-16:
// Man City's five league wins read as 勝勝勝勝敗 with a Champions League loss
// among them), wherever it's shown: the team card and 兩隊比較. games: any
// list with the team's (its schedule, the league's season); before: a game's
// start, only what came before it. Null under three games there yet: the
// caller's every-competition form then.
// (count: how many of the newest; Infinity for a streak, which runs past five.)
export function leagueForm(games, id, league, before = Infinity, count = 5) {
  const list = (games || []).filter(x => x.league === league && x.home && x.away && (x.home.id === String(id) || x.away.id === String(id)) && x.status?.state === 'post' && !x.status.void && Date.parse(x.start) < before);
  return list.length >= 3 ? list.slice(-count) : null;
}

// ---- A football league's matchweek (第 N 輪) ----------------------------------------
//
// ESPN gives none: a match's week is one more than the most league games
// either side had played before it this season (a game put back is counted
// where it's played). The season from July (Europe's) or the year's start;
// both years' lists, kept 6 hours.
export function weeksFrom(events, from) {
  const played = new Map();
  const out = new Map();
  for (const e of [...events].filter(x => x.kind === 'match' && !x.status?.void && Date.parse(x.start) >= from).sort((a, b) => Date.parse(a.start) - Date.parse(b.start))) {
    const [h, a] = [played.get(e.home?.id) || 0, played.get(e.away?.id) || 0];
    out.set(e.id, Math.max(h, a) + 1);
    played.set(e.home?.id, h + 1);
    played.set(e.away?.id, a + 1);
  }
  return out;
}
// A league whose sides don't all play each round (MLS: 35 matchdays, 34
// games each, a bye or two each) numbers its rounds by its calendar, as it
// publishes them: each window of days in a row with games (a weekend, a
// midweek; US Eastern days) one matchday, a window of a few put-back games
// none of its own (those games have none). Checked against MLS's own
// 2026 numbers: Matchday 1 (2/21), 6 (4/4), 11 (5/2), 16 (7/16), 31
// (10/18), 32 (10/25), 35 (11/7).
const CALENDAR_ROUNDS = new Set(['mls']);
export function calendarRounds(events, from) {
  const list = [...events].filter(x => x.kind === 'match' && !x.status?.void && !x.round && x.stage?.key !== 'pre' && Date.parse(x.start) >= from);
  const sides = new Set(list.flatMap(x => [x.home?.id, x.away?.id]));
  const day = x => new Date(Date.parse(x.start) - 5 * 3_600_000).toISOString().slice(0, 10);
  const byDay = new Map();
  for (const x of list) byDay.set(day(x), [...(byDay.get(day(x)) || []), x]);
  const out = new Map();
  let n = 0;
  let window = [];
  const close = () => {
    // A round: an eighth of the sides playing at least (MLS's 7/16 had 10 of 30).
    if (window.length && window.length * 2 >= Math.max(4, sides.size / 4)) {
      n++;
      for (const x of window) out.set(x.id, n);
    }
    window = [];
  };
  let prev = null;
  for (const d of [...byDay.keys()].sort()) {
    if (prev && Date.parse(d) - Date.parse(prev) > 86_400_000) close();
    window.push(...byDay.get(d));
    prev = d;
  }
  close();
  return out;
}
// A cup's league phase (the Champions League's, the Nations League's): each
// side plays once a matchday, so a game's is one more than either side's
// games before it; a matchday's day is said as most of that day's games
// have it (a side resting in a group of three would read a matchday early).
// Its knockout games have none (their round's name says it).
export function phaseRounds(events, from) {
  const counts = weeksFrom([...events].filter(x => !x.round && x.stage?.key !== 'pre'), from);
  const day = x => String(x.start).slice(0, 10);
  const votes = new Map();
  for (const x of events) {
    const n = counts.get(x.id);
    if (!n) continue;
    const v = votes.get(day(x)) || new Map();
    v.set(n, (v.get(n) || 0) + 1);
    votes.set(day(x), v);
  }
  const out = new Map();
  for (const x of events) {
    const v = counts.has(x.id) && votes.get(day(x));
    if (v) out.set(x.id, [...v].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0][0]);
  }
  return out;
}
const weekMemo = new Map();
// When the season a moment is in began: ESPN's own dates for it (MLS's
// season is the calendar year, Europe's from June or July); else, from a
// league's games in July and August, July (MLS's came back from a World
// Cup break then: its season is the year's), the year's start otherwise.
export function seasonFrom(pages, at, july) {
  for (const p of pages || []) {
    const s = p?.leagues?.[0]?.season;
    const [from, to] = [Date.parse(s?.startDate), Date.parse(s?.endDate)];
    if (from <= at && at < to) return from;
  }
  const events = (pages || []).filter(Boolean).flatMap(p => p.events || []);
  return events.some(x => Date.parse(x.date) >= july && Date.parse(x.date) < july + 60 * 86_400_000) ? july : Date.UTC(new Date(at).getUTCFullYear(), 0, 1);
}
// When that season ends: ESPN's own end for it, else a year after it began
// (the next season's games on the same year page are never counted on).
export function seasonTo(pages, at, from) {
  for (const p of pages || []) {
    const s = p?.leagues?.[0]?.season;
    const [a, b] = [Date.parse(s?.startDate), Date.parse(s?.endDate)];
    if (a <= at && at < b) return b;
  }
  const d = new Date(from);
  return Date.UTC(d.getUTCFullYear() + 1, d.getUTCMonth(), d.getUTCDate());
}
// Every match's round in the season a moment `at` is in, from that season's
// year pages (pure: weekOf reads them).
export function seasonRounds(pages, league, at, july) {
  const from = seasonFrom(pages, at, july);
  const to = seasonTo(pages, at, from);
  const events = (pages || []).filter(Boolean).flatMap(p => parseScoreboard(p, league)).filter(x => Date.parse(x.start) < to);
  return LEAGUES[league]?.cup ? phaseRounds(events, from) : CALENDAR_ROUNDS.has(league) ? calendarRounds(events, from) : weeksFrom(events, from);
}
// The round of a football match, once its season's been read (null until
// then; `onLoad` runs when it has): a league's matchweek (第 N 輪), a cup's
// league-phase matchday (第 N 比賽日). A cup without a table (the FA Cup)
// has its rounds by name. Kept by season (a game of last season's opened
// first had this season's counted on from it); a season that couldn't be
// read is asked again a minute on, never kept as "no rounds".
// (The NFL's week is on the game itself: kit nflWeek.)
export function weekOf(e, onLoad) {
  if (e?.week) return e.week;
  const l = LEAGUES[e?.league];
  if (!l?.espn || l.sport !== 'soccer' || (l.cup && !l.standings) || e.kind !== 'match' || e.round) return null;
  const d = new Date(Date.parse(e.start) || Date.now());
  const y = d.getUTCMonth() >= 6 ? d.getUTCFullYear() : d.getUTCFullYear() - 1;
  const key = `${e.league}|${y}`;
  let memo = weekMemo.get(key);
  // The season's rounds as this phone last counted them: drawn at once, counted again behind
  // (Jay 12-13: 第 16 輪 came a second after the day, its season read and counted at every open).
  if (memo === undefined) {
    const kept = keptRounds()[key];
    if (kept?.m) {
      weekMemo.set(key, (memo = new Map(Object.entries(kept.m))));
      const told = new Set();
      roundsAgain.set(key, told);
      readRounds(e.league, y, d)
        .then(fresh => {
          weekMemo.set(key, fresh);
          keepRounds(key, fresh);
          if ([...fresh].some(([id, n]) => memo.get(id) !== n) || memo.size !== fresh.size) for (const f of told) f();
        })
        .catch(() => {})
        .finally(() => roundsAgain.delete(key));
    }
  }
  if (memo instanceof Map) {
    if (onLoad) roundsAgain.get(key)?.add(onLoad);
    return memo.get(e.id) ?? null;
  }
  // (Unread: asked again after a minute, the kit's failure hold, not on every draw.)
  if (typeof memo === 'number' && Date.now() - memo < 60_000) return null;
  if (!memo || typeof memo === 'number') {
    const load = readRounds(e.league, y, d)
      .then(rounds => (weekMemo.set(key, rounds), keepRounds(key, rounds)))
      .catch(() => weekMemo.set(key, Date.now()));
    weekMemo.set(key, load);
  }
  if (onLoad) weekMemo.get(key)?.then?.(() => onLoad());
  return null;
}
// A season's rounds read and counted (its two year pages).
function readRounds(league, y, d) {
  const july = Date.UTC(y, 6, 1);
  return Promise.all([y, y + 1].map(yr => yearPage(league, yr).catch(() => null))).then(pages => {
    if (!pages.some(Boolean)) throw new Error(`${league} ${y}: unread`);
    return seasonRounds(pages, league, d.getTime(), july);
  });
}
// The rounds kept on the phone, by league and season (a few KB each; the newest 24 seasons).
const ROUNDS_KEY = 'fx.rounds';
// (Who drew from a kept copy, told if the count behind it changed anything.)
const roundsAgain = new Map();
const keptRounds = () => {
  try {
    return JSON.parse(localStorage.getItem(ROUNDS_KEY) || '{}') || {};
  } catch {
    return {};
  }
};
function keepRounds(key, rounds) {
  try {
    const all = keptRounds();
    all[key] = { at: Date.now(), m: Object.fromEntries(rounds) };
    for (const k of Object.keys(all).sort((a, b) => all[b].at - all[a].at).slice(24)) delete all[k];
    localStorage.setItem(ROUNDS_KEY, JSON.stringify(all));
  } catch {}
}
// How a league counts its rounds: 'matchday' (第 N 比賽日: a cup's league
// phase; MLS's calendar, where a side can sit one out), 'matchweek' (第 N 輪:
// a league where every side plays every round), 'week' (第 N 週: the NFL's), or null.
export function roundKind(league) {
  const l = LEAGUES[league];
  if (league === 'nfl') return 'week';
  if (!l || l.sport !== 'soccer') return null;
  return l.cup || CALENDAR_ROUNDS.has(league) ? 'matchday' : 'matchweek';
}
// An NFL game whose day isn't set: the Taiwan days it can be on, from ESPN's own note ("Flex Game: 1/9
// or 1/10", US days; an afternoon or night there is the next day here), or [].
export function flexDays(e) {
  const m = e?.league === 'nfl' && e.timeTbd && /^flex game: (\d+)\/(\d+)(?: or (\d+)\/(\d+))?/i.exec(e.note || '');
  if (!m) return [];
  const y = new Date(e.start).getUTCFullYear();
  return [[m[1], m[2]], [m[3], m[4]]].filter(x => x[0]).map(([mo, d]) => new Date(Date.UTC(y, mo - 1, Number(d) + 1)).toISOString().slice(0, 10));
}
// The week a regular-season kickoff is in: the first is the week after Labor Day (September's first
// Monday), each from its Tuesday; null out of the season's 18.
export function nflWeekOf(at) {
  const d = new Date(at - 5 * 3_600_000);
  const y = d.getUTCMonth() < 6 ? d.getUTCFullYear() - 1 : d.getUTCFullYear();
  const first = Date.UTC(y, 8, 2 + ((8 - new Date(Date.UTC(y, 8, 1)).getUTCDay()) % 7));
  const n = Math.floor((d - first) / (7 * 86_400_000)) + 1;
  return n >= 1 && n <= 18 ? n : null;
}
// A round said in the reader's words, or a span of them ("第 6–7 輪").
export function roundLabel(league, from, to = from, lang = 'zh') {
  if (!from) return '';
  const n = to && to !== from ? `${from}–${to}` : `${from}`;
  const kind = roundKind(league);
  const day = kind === 'matchday';
  if (kind === 'week') return lang === 'en' ? `Week ${n}` : `第 ${n} 週`;
  if (lang === 'en') return `${day ? 'Matchday' : 'Matchweek'} ${n}`;
  return day ? `第 ${n} 比賽日` : `第 ${n} 輪`;
}
// A game's round for a row on a team's or a player's page (第 16 輪, 第 3 比賽日), or '' (none, or its
// season not read yet: `onLoad` runs when it is). A game log's entry ({ id, league, date }) the same
// (Jay 12-13: the round was on the day's schedule only, never on a team's or a player's games).
export function roundTag(g, lang = 'zh', onLoad) {
  if (!g?.league) return '';
  const n = weekOf({ ...g, kind: g.kind || 'match', start: g.start || g.date }, onLoad);
  return n ? roundLabel(g.league, n, n, lang) : '';
}

// ---- The season's calendar: which days a league plays -------------------------------
//
// ESPN's scoreboard carries the season's calendar: for most leagues the US
// dates with games (a whitelist), for MLB the days without (a blacklist
// between the season's start and end). { days: ['YYYYMMDD'…] }, { months:
// true } (a cup's), or null when there's none.
export function parseCalendar(data) {
  const l = data?.leagues?.[0];
  const cal = l?.calendar;
  if (!Array.isArray(cal) || !cal.length) return null;
  const us = iso => String(iso).slice(0, 10).replaceAll('-', '');
  // A cup's or the national teams' calendar: its stages ("League Phase",
  // "Round of 16"), not days; its games come from month pages (the default
  // page can be a round long past).
  if (typeof cal[0] === 'object') return { months: true };
  if (l.calendarIsWhitelist !== false) return { days: cal.map(us) };
  // A blacklist: every day from the start to the end but those.
  const off = new Set(cal.map(us));
  const days = [];
  const end = Date.parse(l.calendarEndDate);
  for (let t = Date.parse(l.calendarStartDate); t <= end && days.length < 400; t += 86_400_000) {
    const d = us(new Date(t).toISOString());
    if (!off.has(d)) days.push(d);
  }
  return { days };
}
// The months (ESPN's `dates=YYYYMM`) from one time to another.
export function monthsBetween(fromMs, toMs) {
  const out = [];
  const d = new Date(fromMs);
  for (let y = d.getUTCFullYear(), m = d.getUTCMonth(); Date.UTC(y, m, 1) <= toMs && out.length < 24; m === 11 ? ((m = 0), y++) : m++) out.push(`${y}${String(m + 1).padStart(2, '0')}`);
  return out;
}
// A league's season as its scoreboard says, on a day (today without one):
// { season: { year, name, start, end, phase: 'pre' | 'regular' | 'post' | 'off' | '' },
//   days: ['YYYYMMDD'…] (its game days), stages: [{ label, start, end }] (a cup's rounds) }.
// A scoreboard's season phase: 'post', 'regular', 'pre', 'off' or ''.
// The play-in (the NBA's season type 5) is the postseason's start: its bracket, not last season's.
// ESPN can leave a season at its regular season once its playoffs are over, the
// scoreboard's latest games all postseason ones (MLB, 11-12: the World Series
// its latest game, the bracket drawn as a prediction from the table): the games say.
// (MLS's last stage is named only "MLS Cup" once the final is on: last season's bracket
// was shown in its place, Jay 12-19.)
export function seasonPhase(data) {
  const t = data?.leagues?.[0]?.season?.type || {};
  const name = `${t.name || ''} ${t.abbreviation || ''}`;
  const types = (data?.events || []).map(e => Number(e?.season?.type)).filter(Boolean);
  if (types.length && types.every(x => x === 3)) return 'post';
  return t.type === 3 || t.type === 5 || /post|playoff|play-?in|final|knockout|^\s*mls cup\b/i.test(name) ? 'post' : t.type === 2 || /regular|league phase|group/i.test(name) ? 'regular' : t.type === 1 || /^\s*pre/i.test(name) ? 'pre' : t.type === 4 || /off/i.test(name) ? 'off' : '';
}
// A season whose final is played: its board at its last stage (MLS's "MLS Cup", a "Final"),
// every game on it over (Jay 12-19: MLS first on 賽事's rail the day of its final, its season's
// bounds still to the year's end).
const FINAL_STAGE = /^\s*(mls cup|finals?|championship)\s*$/i;
export function seasonDone(data) {
  const t = data?.leagues?.[0]?.season?.type || {};
  const events = data?.events || [];
  return FINAL_STAGE.test(t.name || '') && events.length > 0 && events.every(e => e?.status?.type?.completed || e?.status?.type?.state === 'post');
}
export async function finalPlayed(league) {
  const l = LEAGUES[league];
  if (!l?.espn) return false;
  return seasonDone(await getJson(`${SITE}/${l.espn}/scoreboard`, { ttl: 10 * 60_000 }));
}
export async function seasonInfo(league, date = null) {
  const l = LEAGUES[league];
  if (!l?.espn) return null;
  const data = await getJson(`${SITE}/${l.espn}/scoreboard${date ? `?dates=${date}` : ''}`, { ttl: date ? 6 * 3_600_000 : 10 * 60_000 });
  const L = data?.leagues?.[0] || {};
  const phase = seasonPhase(data);
  const cal = parseCalendar(data);
  return {
    season: { year: L.season?.year || 0, name: L.season?.displayName || '', start: L.season?.startDate || '', end: L.season?.endDate || '', phase },
    days: cal?.days || [],
    stages: (L.calendar || []).flatMap(c => (c && typeof c === 'object' ? c.entries || [] : [])).map(x => ({ label: x.label || '', start: x.startDate || '', end: x.endDate || '' }))
  };
}
export async function seasonCalendar(league) {
  const l = LEAGUES[league];
  if (!l?.espn) return null;
  return parseCalendar(await getJson(`${SITE}/${l.espn}/scoreboard`, { ttl: 20_000 }));
}

// ---- CPBL (its own site, through the proxy) ---------------------------------------------

// The shared catalogue's month lists (see catalog.mjs, asiaMonth) as events.
export function parseAsia(games, league, lang = detectLocale()) {
  const play = LEAGUES[league]?.play || league;
  return (games || []).map(g => {
    const done = g.state === 'post';
    // One side scored and the other empty: the other was held to 0 (an older list's copy).
    if (g.homeScore != null || g.awayScore != null) g = { ...g, homeScore: g.homeScore ?? 0, awayScore: g.awayScore ?? 0 };
    const side = (x, key, score, other) => ({
      id: x.en,
      name: lang === 'en' ? x.en : x.zh,
      short: lang === 'en' ? x.en : teamNameZh(play, x.en)?.short || x.short || x.zh,
      en: x.en,
      abbr: x.en.slice(0, 3).toUpperCase(),
      // (The kit's first: TPBL's own addresses turn other sites away.)
      logo: teamBadge(play, x.en) || x.logo,
      color: null,
      score: score ?? '',
      winner: done && score != null && other != null && score > other,
      record: '',
      rank: null,
      lines: [],
      homeAway: key
    });
    // Its start passed since the list was read (kept two minutes): on, as the
    // list itself would say (a game past its start and not over is on), at once.
    const t = Date.parse(g.start);
    const state = g.state === 'pre' && Date.now() >= t && Date.now() - t < 5 * 3_600_000 ? 'in' : g.state;
    return {
      id: g.id,
      league,
      kind: 'match',
      name: `${g.away.en} @ ${g.home.en}`,
      short: `${g.away.zh} @ ${g.home.zh}`,
      start: g.start,
      status: { state: state === 'void' ? 'pre' : state, detail: '', short: '', completed: done, void: state === 'void' },
      venue: g.venue || '',
      tv: '',
      note: '',
      home: side(g.home, 'home', g.homeScore, g.awayScore),
      away: side(g.away, 'away', g.awayScore, g.homeScore),
      live: null,
      asia: true,
      // (Its own live, TPBL's YouTube: tv.mjs tvOf.)
      ...(g.watch ? { watch: g.watch } : {}),
      ...(g.playoff ? { playoff: g.playoff } : {}),
      ...(g.best ? { best: g.best } : {}),
      ...(g.given ? { given: g.given } : {}),
      ...(g.recap ? { recap: g.recap } : {}),
      // (A CPBL game's line score from TheSportsDB's words: its sheet's, when CPBL's own box can't be read.)
      ...(g.line ? { line: g.line } : {})
    };
  });
}
const CPBL_SERIES = {
  challenge: { key: 'post', zh: '季後挑戰賽', en: 'Playoff Challenge' },
  final: { key: 'final', zh: '台灣大賽', en: 'Taiwan Series' }
};
// The play-offs' seeds from the table pack (2024 on): the two half
// champions, the better by the year's record straight to the Taiwan Series,
// the other a win given in the challenge (best of five) against the year's
// best of the rest. One club winning both halves waits; the year's next two
// play, the better given the win. Before a half is over its leader stands
// in (`sure` false). -> { direct, given, rival, sure } (clubs' English names) | null
export function cpblSeeds(pack) {
  const tables = pack?.tables || [];
  const half = k => tables.find(t => t.key === k);
  const [first, second] = [half('first'), half('second')];
  if (!first?.rows?.length) return null;
  const year = new Map();
  const yearTable = half('year');
  for (const t of yearTable ? [yearTable] : [first, second].filter(Boolean))
    for (const r of t.rows) {
      const y = year.get(r.en) || { w: 0, l: 0 };
      year.set(r.en, { w: y.w + r.w, l: y.l + r.l });
    }
  const p = en => {
    const y = year.get(en);
    return y && y.w + y.l ? y.w / (y.w + y.l) : 0;
  };
  const order = [...year.keys()].sort((a, b) => p(b) - p(a));
  const champs = [...new Set([first.rows[0]?.en, second?.rows?.[0]?.en].filter(Boolean))];
  const over = t => t?.rows?.length && t.rows.every(r => r.gp >= 60);
  const sure = Boolean(over(first) && over(second));
  if (champs.length === 2) {
    const [direct, given] = [...champs].sort((a, b) => p(b) - p(a));
    return { direct, given, rival: order.find(en => !champs.includes(en)) || null, sure, year: pack.year || null };
  }
  const rest = order.filter(en => en !== champs[0]);
  return { direct: champs[0], given: rest[0] || null, rival: rest[1] || null, sure, year: pack.year || null };
}
// CPBL's play-offs (its own lists say which kind, TheSportsDB only that it's
// one): the games by pairing, in order, each its series' name and number
// (季後挑戰賽 G2), the first pairing the challenge (季後挑戰賽), the next the
// Taiwan Series (台灣大賽), each with its round (the 季後賽 bracket) and how
// its series stands (the challenge's given win in it, from `seeds`). The
// regular season's games are said to be so once there are play-offs (the
// scores' 例行賽 / 季後賽 filter).
const CPBL_BEST = { challenge: 5, final: 7 };
export function cpblPlayoffs(events, seeds = null) {
  const post = events.filter(e => e.playoff && !e.status.void).sort((a, b) => a.start.localeCompare(b.start));
  if (!post.length) return events;
  const pair = e => [e.home.en, e.away.en].sort().join('|');
  const tagged = new Map();
  const list = [];
  let series = null;
  let count = 0;
  for (const e of post) {
    if (!series || series.pair !== pair(e)) {
      count += 1;
      const kind = typeof e.playoff === 'string' ? e.playoff : count === 1 ? 'challenge' : 'final';
      const wins = { [e.home.id]: 0, [e.away.id]: 0 };
      // (Only the pack's own year: last year's challenge had seeds of its own.)
      const sameYear = !seeds?.year || Number(e.start.slice(0, 4)) === Number(seeds.year);
      if (kind === 'challenge' && sameYear && seeds?.given && seeds.given in wins) wins[seeds.given] = 1;
      series = { pair: pair(e), kind, n: 0, wins, games: [] };
      list.push(series);
    }
    series.n += 1;
    series.games.push(e);
    if (e.status.state === 'post') {
      const [h, a] = [Number(e.home.score), Number(e.away.score)];
      if (h !== a) series.wins[h > a ? e.home.id : e.away.id] += 1;
    }
    const s = CPBL_SERIES[series.kind];
    tagged.set(e.id, { series, n: series.n, stage: { key: s.key, zh: s.key === 'final' ? '總冠軍賽' : '季後賽', en: s.key === 'final' ? 'Finals' : 'Playoffs', round: { zh: `${s.zh} G${series.n}`, en: `${s.en} - Game ${series.n}` }, special: true } });
  }
  // A game to come that may not be played (as MLB's "If Necessary"): one side
  // could have won the series before it, whatever happens till then. 如需 on
  // it; a series won drops the games left in it.
  const maybe = t => {
    const need = (CPBL_BEST[t.series.kind] + 1) / 2;
    const over = t.series.games.filter(g => g.status.state === 'post').length;
    const lead = Math.max(...Object.values(t.series.wins));
    return lead + Math.max(0, t.n - 1 - over) >= need;
  };
  // How each series stands now, on every one of its games (as ESPN's do).
  const standing = new Map(
    list.map(x => {
      const need = (CPBL_BEST[x.kind] + 1) / 2;
      const [a, b] = Object.keys(x.wins);
      const [wa, wb] = [x.wins[a], x.wins[b]];
      const ab = id => x.games[0][x.games[0].home.id === id ? 'home' : 'away'].abbr;
      const lead = wa === wb ? null : wa > wb ? a : b;
      const done = Math.max(wa, wb) >= need;
      const score = `${Math.max(wa, wb)}-${Math.min(wa, wb)}`;
      const summary = !lead ? (wa + wb ? `Series tied ${score}` : 'Series starts') : `${ab(lead)} ${done ? 'win' : 'lead'} series ${score}`;
      return [x, { summary, completed: done, games: CPBL_BEST[x.kind], wins: { ...x.wins } }];
    })
  );
  const regular = { key: 'regular', zh: '例行賽', en: 'Regular season', round: null, special: false };
  return events.flatMap(e => {
    const t = tagged.get(e.id);
    if (!t) return [{ ...e, stage: e.playoff ? e.stage : regular }];
    const s = CPBL_SERIES[t.series.kind];
    const pre = e.status.state === 'pre';
    if (pre && standing.get(t.series).completed) return [];
    const stage = pre && maybe(t) ? { ...t.stage, round: { zh: `${t.stage.round.zh}（如需）`, en: `${t.stage.round.en} If Necessary` } } : t.stage;
    return [{ ...e, stage, round: { key: t.series.kind, title: s.en, leg: 0, through: standing.get(t.series).completed ? Object.keys(t.series.wins).filter(id => t.series.wins[id] >= (CPBL_BEST[t.series.kind] + 1) / 2) : [] }, series: standing.get(t.series) }];
  });
}
// TPBL's play-offs (Jay 11-30), the proxy's tags on each game (`playoff`:
// playin, semis, final; `best`: games; `given`: the 4 seed's win in the
// 季後挑戰賽): each series by its pairing, its games numbered, how it stands
// on every one of them, its round for the bracket; a series won drops its
// games left, one that may not be needed says 如需.
const TPBL_SERIES = { playin: ['季後挑戰賽', 'Play-In'], semis: ['準決賽', 'Semifinals'], final: ['總冠軍賽', 'Finals'] };
export function tpblPlayoffs(events) {
  const post = events.filter(e => TPBL_SERIES[e.playoff] && !e.status.void).sort((a, b) => a.start.localeCompare(b.start));
  if (!post.length) return events;
  const series = new Map();
  for (const e of post) {
    const k = `${e.playoff}|${[e.home.id, e.away.id].sort().join('|')}`;
    if (!series.has(k)) series.set(k, { kind: e.playoff, best: e.best || 7, games: [], wins: { [e.home.id]: e.given === e.home.id ? 1 : 0, [e.away.id]: e.given === e.away.id ? 1 : 0 } });
    const x = series.get(k);
    x.games.push(e);
    if (e.status.state === 'post') {
      const [h, a] = [Number(e.home.score), Number(e.away.score)];
      if (h !== a) x.wins[h > a ? e.home.id : e.away.id] += 1;
    }
  }
  const of = new Map();
  for (const x of series.values()) {
    const need = (x.best + 1) / 2;
    const [a, b] = Object.keys(x.wins);
    const top = Math.max(x.wins[a], x.wins[b]);
    const lead = x.wins[a] === x.wins[b] ? null : x.wins[a] > x.wins[b] ? a : b;
    const done = top >= need;
    const score = `${top}-${Math.min(x.wins[a], x.wins[b])}`;
    const abbr = id => x.games[0][x.games[0].home.id === id ? 'home' : 'away'].abbr;
    const summary = !lead ? (top ? `Series tied ${score}` : 'Series starts') : `${abbr(lead)} ${done ? 'win' : 'lead'} series ${score}`;
    // (The given win is the series' first game: the 季後挑戰賽's list starts at G2.)
    const given = Object.values(x.wins).reduce((n, w) => n + w, 0) - x.games.filter(g => g.status.state === 'post').length;
    x.games.forEach((e, i) => of.set(e.id, { x, n: i + 1 + Math.max(0, given > 0 && x.kind === 'playin' ? 1 : 0), stand: { summary, completed: done, games: x.best, wins: { ...x.wins } }, need, done }));
  }
  const regular = { key: 'regular', zh: '例行賽', en: 'Regular season', round: null, special: false };
  return events.flatMap(e => {
    const t = of.get(e.id);
    if (!t) return [{ ...e, stage: regular }];
    const pre = e.status.state === 'pre';
    if (pre && t.done) return [];
    const [zh, en] = TPBL_SERIES[t.x.kind];
    const played = t.x.games.filter(g => g.status.state === 'post').length;
    const lead = Math.max(...Object.values(t.x.wins));
    const before = t.x.games.indexOf(e) - played;
    const maybe = pre && lead + Math.max(0, before) >= t.need;
    const round = { zh: `${zh} G${t.n}${maybe ? '（如需）' : ''}`, en: `${en} - Game ${t.n}${maybe ? ' If Necessary' : ''}` };
    return [{ ...e, stage: { key: t.x.kind === 'final' ? 'final' : 'post', zh: t.x.kind === 'final' ? '總冠軍賽' : '季後賽', en: t.x.kind === 'final' ? 'Finals' : 'Playoffs', round, special: true }, round: { key: t.x.kind, title: en, leg: 0, through: t.done ? Object.keys(t.x.wins).filter(id => t.x.wins[id] >= t.need) : [] }, series: t.stand }];
  });
}
// A month to come with no list yet (the season over, next month's not
// drawn up): the proxy fails it, and the kit asks twice more before it says
// so, seconds every open waits on. Remembered on the device for two hours:
// no games, not asked again till then (not in a month's last two days: a
// game on the 1st that failed to read stays asked for).
const NO_MONTH = 'fx.asia.none.v1';
const NO_MONTH_MS = 2 * 3_600_000;
function noMonths() {
  try {
    return JSON.parse(globalThis.localStorage?.getItem(NO_MONTH) || '{}') || {};
  } catch {
    return {};
  }
}
function noMonth(key, now) {
  try {
    const kept = Object.fromEntries(Object.entries(noMonths()).filter(([, at]) => now - at < NO_MONTH_MS));
    kept[key] = now;
    globalThis.localStorage?.setItem(NO_MONTH, JSON.stringify(kept));
  } catch {}
}
// The months around now (and `extra` more either side): a whole stretch of
// the season, past games and the next ones.
export async function asiaEvents(league, extra = 0, now = Date.now()) {
  const [y, m] = asiaMonthOf(now).split('-').map(Number);
  const months = [];
  for (let d = -1 - extra; d <= 1 + extra; d++) months.push(new Date(Date.UTC(y, m - 1 + d, 1)).toISOString().slice(0, 7));
  // This month unread is a failure, never "no games" (the others only fill out the stretch).
  const now0 = asiaMonthOf(now);
  const none = noMonths();
  const lists = await Promise.all(
    months.map(m => {
      const key = `${league}:${m}`;
      if (m > now0 && now - (none[key] || 0) < NO_MONTH_MS) return [];
      return asiaMonth(url => getJson(url, { ttl: m < now0 ? 6 * 3_600_000 : 2 * 60_000 }), LEAGUES[league].asia, m).catch(error => (m === now0 ? Promise.reject(error) : (m > now0 && Date.parse(`${m}-01T00:00:00+08:00`) - now > 2 * 86_400_000 && noMonth(key, now), [])));
    })
  );
  const seen = new Set();
  const events = parseAsia(lists.flat(), league)
    .filter(e => !seen.has(e.id) && seen.add(e.id))
    .sort((a, b) => a.start.localeCompare(b.start));
  const shown = league === 'cpbl' ? cpblPlayoffs(events, cpblSeeds(await cpblPack().catch(() => null))) : league === 'tpbl' ? tpblPlayoffs(events) : events;
  return shown.some(e => e.status.state === 'in') ? markNoScore(await withKambiLive(shown, league)) : shown;
}

// ---- A CPBL game on now: Kambi's live feed (the bookmaker's, through the
// proxy) has its inning and the score as it happens; the league's own lists
// only say it's on. Matched by the clubs' nicknames (Kambi writes "Uni-
// President 7-Eleven Lions", the league "Uni-President Lions").
const KAMBI = 'https://eu-offering-api.kambicdn.com/offering/v2018/ub/listView';
// Kambi writes "Uni-Lions" too: the last word, hyphens splitting as well.
const nickname = name => String(name || '').trim().split(/[\s-]+/).at(-1).toLowerCase();
// A STARTED game: its inning (one period a run line has begun), the score
// (none yet is 0-0) and each inning's runs ("3-0 | 0-1", home first) as the
// sides' line score. `path`: only that league's games (the all-baseball list).
export function kambiInnings(data, path = '') {
  return (data?.events || [])
    .filter(x => x.event?.state === 'STARTED')
    .filter(x => !path || !Array.isArray(x.event.path) || x.event.path.map(p => p?.termKey ?? p).join('/') === path)
    .map(x => {
      const periods = String(x.liveData?.score?.info || '').split('|').map(p => /(\d+)\s*-\s*(\d+)/.exec(p)).filter(Boolean);
      return {
        home: nickname(x.event.homeName),
        away: nickname(x.event.awayName),
        inning: periods.length || null,
        homeScore: Number(x.liveData?.score?.home ?? 0),
        awayScore: Number(x.liveData?.score?.away ?? 0),
        homeLines: periods.map(m => m[1]),
        awayLines: periods.map(m => m[2])
      };
    });
}
// A game on now whose score no feed gave (the league's list has none, Kambi
// didn't match): marked, so it says "score unavailable", not 進行中 over "–".
export const markNoScore = events => events.map(e => (e.asia && e.status.state === 'in' && e.home.score === '' && e.away.score === '' ? { ...e, status: { ...e.status, noScore: true } } : e));
export function applyKambiLive(events, live) {
  return events.map(e => {
    const [h, a] = [nickname(e.home.en), nickname(e.away.en)];
    const k = e.status.state === 'in' && live.find(x => (x.home === h && x.away === a) || (x.home === a && x.away === h));
    if (!k) return e;
    // Kambi may list the clubs the other way round.
    const same = k.home === h;
    const [hs, as] = same ? [k.homeScore, k.awayScore] : [k.awayScore, k.homeScore];
    const [hl, al] = same ? [k.homeLines, k.awayLines] : [k.awayLines, k.homeLines];
    const side = (x, v, lines) => ({ ...x, ...(Number.isFinite(v) ? { score: v } : {}), ...(lines?.length ? { lines } : {}) });
    return { ...e, status: { ...e.status, period: k.inning || 0 }, live: { inning: k.inning }, home: side(e.home, hs, hl), away: side(e.away, as, al) };
  });
}
// Kambi's list for one league answers 404 (CPBL's, since October 2026);
// the list of all baseball on now works, and is one ask for MLB and the
// CPBL alike.
async function withKambiLive(events, league) {
  const path = CATALOG[league]?.kambi;
  if (!path) return events;
  const data = await getJson(`${KAMBI}/baseball/all/all/all/in-play.json?lang=en_GB&market=GB&useCombined=true`, { ttl: LIVE_TTL, trim: 'kambi-events' }).catch(() => null);
  return applyKambiLive(events, kambiInnings(data, path));
}

// ---- A match's summary --------------------------------------------------------------

// A sportsbook's prices as each outcome's chance, its margin taken out. Not
// by sharing it out evenly: a book loads more of it on the long shot, so an
// even share left the underdog and the draw too high (Jay 2026-10-31,
// 新英格蘭革命 v 邁阿密國際: DraftKings +165/+290/+125 read 35/24/41,
// Polymarket's 35/23.5/42.5). Each price raised to the one power that makes
// them sum to 1 (the "power" method), which takes more off the long shots.
export function fairChances(prices) {
  if (!prices.length || prices.some(p => !(p > 0 && p < 1))) return prices;
  const sum = k => prices.reduce((s, p) => s + p ** k, 0);
  let [lo, hi] = sum(1) > 1 ? [1, 20] : [0.05, 1];
  for (let i = 0; i < 60; i++) {
    const k = (lo + hi) / 2;
    if (sum(k) > 1) lo = k;
    else hi = k;
  }
  return prices.map(p => p ** ((lo + hi) / 2));
}
export function parseSummary(data, league) {
  // An NFL game's plays come by drive, not as one list (its 過程 had only the scores, Jay 12-01):
  // every drive's plays in order, each with the drive's side.
  if (!data?.plays?.length && data?.drives) {
    const drives = [...(data.drives.previous || []), ...(data.drives.current && !(data.drives.previous || []).some(d => d.id === data.drives.current.id) ? [data.drives.current] : [])];
    // (A kickoff opens the other side's drive: it's the kicking side's play, not the drive's.)
    const ids = (data.header?.competitions?.[0]?.competitors || []).map(c => String(c.id ?? c.team?.id ?? ''));
    const sideOf = (d, p) => {
      const own = String(d.team?.id ?? '');
      const kick = /kickoff/i.test(p.type?.text || '') || /\bkicks \d+ yards? from\b/i.test(p.text || '');
      const id = kick && ids.length === 2 && ids.includes(own) ? ids.find(x => x !== own) : own;
      return id ? { id } : undefined;
    };
    const plays = drives.flatMap(d => (d.plays || []).map(p => ({ ...p, team: p.team || sideOf(d, p) })));
    if (plays.length) data = { ...data, plays };
  }
  const header = data?.header?.competitions?.[0];
  const sides = (header?.competitors || []).map(c => localSide(league, parseSide(c)));
  const byId = Object.fromEntries(sides.map(s => [s.id, s]));
  const box = data?.boxscore || {};
  // Team stats, paired: [{ label, home, away }].
  const teamStats = [];
  const home = box.teams?.find(t => t.homeAway === 'home') || box.teams?.[1];
  const away = box.teams?.find(t => t.homeAway === 'away') || box.teams?.[0];
  const flat = t => {
    const out = new Map();
    for (const s of t?.statistics || []) {
      // Grouped (baseball's batting, pitching, fielding): the same name means a different thing in each.
      if (Array.isArray(s.stats)) for (const x of s.stats) out.set(`${s.name}.${x.name}`, { label: x.displayName || x.label || x.name, value: x.displayValue, group: s.name });
      else out.set(s.name, { label: s.label || s.displayName || s.name, value: s.displayValue });
    }
    return out;
  };
  const hs = flat(home);
  const as = flat(away);
  for (const [key, h] of hs) if (as.has(key) && h.value !== undefined) teamStats.push({ key, label: h.label, group: h.group || '', home: h.value, away: as.get(key).value });
  // A game's notes per team (baseball's: 2B, HR, RBI, team LOB, SB, DP,
  // HBP… as the league's own box score lists them under its tables):
  // [{ team, groups: [{ name, items: [{ key, abbr, label, text }] }] }].
  const details = (box.teams || [])
    .map(t => ({ team: String(t.team?.id ?? ''), groups: (t.details || []).map(g => ({ name: g.name || '', items: (g.stats || []).filter(x => x.displayValue).map(x => ({ key: x.name || '', abbr: x.abbreviation || x.shortDisplayName || '', label: x.displayName || '', text: x.displayValue })) })).filter(g => g.items.length) }))
    .filter(t => t.groups.length);
  // Who came on (basketball): each substitution names who enters first, who
  // leaves second; a player's last one says whether he's on from the bench
  // now, a starter back from a rest too (the owner, 2026-10-16: every one
  // who came on gets the green ↑).
  const cameOn = new Map();
  for (const q of data?.plays || []) {
    if (!/substitution/i.test(q.type?.text || '')) continue;
    const [inn, out] = (q.participants || []).map(x => String(x.athlete?.id ?? ''));
    if (inn) cameOn.set(inn, true);
    if (out) cameOn.set(out, false);
  }
  // Player tables per team: [{ team, tables: [{ name, labels, rows: [{ id, name, stats }] }] }].
  const players = (box.players || []).map(p => ({
    team: String(p.team?.id ?? ''),
    tables: (p.statistics || []).map(st => ({
      name: st.name || st.type || st.text || '',
      labels: st.labels || st.names || [],
      longs: st.descriptions || [],
      rows: (st.athletes || []).map(a => ({ id: String(a.athlete?.id ?? ''), name: a.athlete?.shortName || a.athlete?.displayName || '', full: a.athlete?.displayName || '', headshot: freshHeadshot(a.athlete?.headshot?.href) || null, pos: a.position?.abbreviation || '', jersey: a.athlete?.jersey || '', starter: Boolean(a.starter), on: a.active === true, cameOn: cameOn.get(String(a.athlete?.id ?? '')) === true, dnp: Boolean(a.didNotPlay), reason: a.reason || '', stats: a.stats || [] })),
      totals: st.totals || []
    }))
  }));
  // Scoring and key moments.
  // What each play was, for the chart's key moments (lib/moments.mjs): who (the batter, the shooter, the scorer), what, the score after it.
  // Each player by id: { short, name, headshot } (the box score's, the soccer rosters').
  const people = new Map();
  const know = a => a?.id && people.set(String(a.id), { short: a.shortName || a.displayName, name: a.displayName || a.shortName, headshot: freshHeadshot(a.headshot?.href) || null });
  for (const t of data?.boxscore?.players || []) for (const st of t.statistics || []) for (const a of st.athletes || []) know(a.athlete);
  for (const r of data?.rosters || []) for (const x of r.roster || []) know(x.athlete);
  const picOf = x => ({ id: String(x.id), name: x.name || '', headshot: x.headshot || null });
  const whoOf = p => {
    // The batter; with none (a steal, a wild pitch) the runner, never the pitcher ESPN lists first.
    const ps = p.participants || [];
    // Who helped (a player with a face, a tap to their page; the owner,
    // 2026-10-18): a basket's assist (football's come from its commentary).
    const helpers = ps[1]?.athlete?.id && /assists?\)/i.test(String(p.text || '')) ? [{ pic: picOf({ id: ps[1].athlete.id, ...(people.get(String(ps[1].athlete.id)) || { name: ps[1].athlete.displayName }) }), name: people.get(String(ps[1].athlete.id))?.short || ps[1].athlete.shortName || ps[1].athlete.displayName || '', role: 'assist' }] : [];
    const a = (ps.find(q => q.type === 'batter') || ps.find(q => /^on(first|second|third)$/i.test(q.type || '')) || ps.find(q => q.type !== 'pitcher') || ps[0])?.athlete;
    const known = people.get(String(a?.id ?? ''));
    const b = p.participants?.[1]?.athlete;
    const other = b ? people.get(String(b.id ?? ''))?.short || b.shortName || b.displayName || '' : '';
    // (Who that is, for their face: an assist is a player too, a tap to their page.)
    const otherPic = b?.id ? { id: String(b.id), name: people.get(String(b.id))?.name || b.displayName || '', headshot: people.get(String(b.id))?.headshot || null } : null;
    // Baseball: the pitcher too (a strikeout with the bases loaded is his moment).
    const pa = ps.find(q => q.type === 'pitcher')?.athlete;
    const pk = pa ? people.get(String(pa.id ?? '')) : null;
    const pitcher = pa ? { who: pk?.short || pa.shortName || pa.displayName || '', pic: pa.id ? { id: String(pa.id), name: pk?.name || pa.displayName || '', headshot: pk?.headshot || null } : null } : null;
    return { who: known?.short || a?.shortName || a?.displayName || '', pic: a?.id ? { id: String(a.id), name: known?.name || a.displayName || '', headshot: known?.headshot || null } : null, ...(other ? { other, ...(otherPic ? { otherPic } : {}) } : {}), ...(helpers.length ? { helpers } : {}), ...(pitcher?.who ? { pitcher } : {}) };
  };
  // A play's what and who, for 過程 (lib/moments.mjs's feedText says it in Chinese; the player's face beside it).
  // Football's scoring plays name no one (no participants): who from the words ("Trey McBride 6 Yd pass from
  // Kedon Slovis"), by name against the box score's, for their face and page (Jay 11-30: "clickable like the NBA");
  // the passer as the helper.
  const byFull = new Map([...people].map(([id, x]) => [fold(x.name), { id, ...x }]));
  const footballWho = p => {
    const m = /^(.+?) \d+ Yd (?:pass from (.+?)\s*(?:\(|$))?/i.exec(String(p.text || ''));
    const k = m && byFull.get(fold(m[1]));
    if (!k) return {};
    const q = m[2] && byFull.get(fold(m[2].trim()));
    return { who: k.short, pic: picOf(k), ...(q ? { helpers: [{ pic: picOf(q), name: q.short, role: 'pass' }] } : {}) };
  };
  const detailOf = p => ({ kind: p.type?.type || '', type: p.type?.text || '', alt: p.alternativeType?.text || '', value: Number(p.scoreValue) || 0, ...whoOf(p), ...(!p.participants?.length && /\d+ Yd /.test(p.text || '') ? footballWho(p) : {}) });
  const plays = (data?.scoringPlays || data?.plays?.filter(p => p.scoringPlay) || [])
    .slice(-60)
    .map(p => ({ text: p.text || p.type?.text || '', period: p.period?.displayValue || (p.period?.number ? `${p.period.number}` : ''), periodNum: p.period?.number || 0, periodType: p.period?.type || '', clock: p.clock?.displayValue || '', team: String(p.team?.id ?? ''), home: p.homeScore, away: p.awayScore, ...detailOf(p) }));
  // A football game's whole commentary (every shot, corner, foul and stoppage; key events are a third of it):
  // its players by name (it names them, no ids) for their faces, its team by name, the score after a goal.
  // (Its words write "Brighton and Hove Albion" for the header's "Brighton & Hove Albion".)
  const nameKey = x => fold(String(x || '').replace(/\s*&\s*/g, ' and '));
  const byName = new Map();
  for (const [id, x] of people) byName.set(nameKey(x.name), { id, ...x });
  const comps = (header?.competitors || []).map(c => ({ id: String(c.team?.id ?? ''), home: c.homeAway === 'home', names: [c.team?.displayName, c.team?.shortDisplayName, c.team?.name].filter(Boolean) }));
  const teamOf = name => comps.find(c => c.names.some(n => nameKey(n) === nameKey(name)))?.id || '';
  // "Goal! Chelsea 1, Brighton and Hove Albion 0.": each side's number after its name.
  const scoreIn = text => {
    const said = nameKey(text);
    const got = comps.map(c => c.names.map(n => new RegExp(`${nameKey(n).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} (\\d+)[,.]`).exec(said)).find(Boolean)?.[1]);
    return got.every(v => v != null) ? Object.fromEntries(comps.map((c, i) => [c.home ? 'home' : 'away', Number(got[i])])) : {};
  };
  const commentary = (data?.commentary || [])
    .filter(c => c.play?.type?.type)
    .map(c => {
      const p = c.play;
      const [a, b] = (p.participants || []).map(x => x.athlete?.displayName || '');
      const k = byName.get(nameKey(a));
      // (A penalty scored too: Picault's at 89' wasn't marked, 2026-10-18.)
      const scoring = /^goal|own-goal|penalty---scored/.test(p.type.type);
      // A goal's assist by name ("Assisted by Luis Suárez"), for their face.
      const helper = byName.get(nameKey(/Assisted by ([^.]+?)(?: with| following|\.|$)/.exec(c.text || '')?.[1] || ''));
      return { ...(helper ? { helpers: [{ pic: { id: helper.id, name: helper.name, headshot: helper.headshot }, name: helper.short, role: 'assist' }] } : {}), id: String(p.id ?? ''), text: c.text || p.text || '', commentary: true, kind: p.type.type, type: p.type.text || '', clock: c.time?.displayValue || p.clock?.displayValue || '', periodNum: p.period?.number || 0, team: teamOf(p.team?.displayName), scoring, who: k?.short || a || '', pic: k ? { id: k.id, name: k.name, headshot: k.headshot } : null, ...(b ? { other: byName.get(nameKey(b))?.short || b } : {}), ...(scoring ? scoreIn(c.text || '') : {}) };
    })
    // A foul is two lines (the free kick won, then "Foul by"): one, the player fouled kept on it.
    .reduce((out, p) => {
      const prev = out.at(-1);
      const won = /^(.+?) \([^)]*\) wins a free kick/.exec(p.text)?.[1];
      const by = /^Foul by /.test(p.text);
      if (prev && prev.clock === p.clock && ((by && prev.wonBy) || (won && prev.foulLine))) {
        const foul = by ? p : prev;
        const fouled = by ? prev.wonBy : won;
        out[out.length - 1] = { ...foul, fouled: byName.get(nameKey(fouled))?.short || fouled, foulLine: false, wonBy: '' };
        return out;
      }
      out.push(won ? { ...p, wonBy: won } : by ? { ...p, foulLine: true } : p);
      return out;
    }, []);
  const keyEvents = (data?.keyEvents || [])
    .filter(k => k.type?.type !== 'kickoff' && k.type?.type !== 'halftime' && k.type?.type !== 'end-regular-time')
    .map(k => ({ text: k.text || k.type?.text || '', clock: k.clock?.displayValue || '', team: String(k.team?.id ?? ''), scoring: Boolean(k.scoringPlay), ...detailOf(k), type: k.type?.type || '' }));
  const rosters = (data?.rosters || []).map(r => ({
    team: String(r.team?.id ?? ''),
    formation: r.formation || '',
    players: (r.roster || []).map(x => ({ id: String(x.athlete?.id ?? ''), name: x.athlete?.displayName || '', short: x.athlete?.shortName || '', headshot: freshHeadshot(x.athlete?.headshot?.href) || null, jersey: x.jersey || '', pos: x.position?.abbreviation || '', starter: Boolean(x.starter), played: Boolean(x.starter || x.subbedIn), stats: Object.fromEntries((x.stats || []).map(s => [s.name, s.displayValue])),
      // Who's on the pitch now (lib/onfield.mjs): the formation's slot, who came on for whom and when, who went off.
      place: Number(x.formationPlace) || 0,
      subbedIn: Boolean(x.subbedIn),
      subbedOut: Boolean(x.subbedOut),
      inFor: String(x.subbedInFor?.athlete?.id ?? ''),
      subAt: (x.plays || []).find(q => q.substitution)?.clock?.displayValue || '',
      sentOff: (x.plays || []).some(q => q.redCard) || Number((x.stats || []).find(s => s.name === 'redCards')?.value) > 0,
      sentAt: (x.plays || []).find(q => q.redCard)?.clock?.displayValue || ''
    }))
  }));
  const leaders = (data?.leaders || []).flatMap(t =>
    (t.leaders || []).map(l => ({ team: String(t.team?.id ?? ''), stat: l.displayName || l.name, id: String(l.leaders?.[0]?.athlete?.id ?? ''), name: l.leaders?.[0]?.athlete?.shortName || l.leaders?.[0]?.athlete?.displayName || '', full: l.leaders?.[0]?.athlete?.displayName || '', headshot: freshHeadshot(l.leaders?.[0]?.athlete?.headshot?.href) || null, value: l.leaders?.[0]?.displayValue || '' }))
  );
  const injuries = (data?.injuries || []).map(t => ({ team: String(t.team?.id ?? ''), list: (t.injuries || []).map(i => ({ id: String(i.athlete?.id ?? ''), headshot: freshHeadshot(i.athlete?.headshot?.href) || null, name: i.athlete?.displayName || '', jersey: i.athlete?.jersey || '', status: i.status || i.type?.description || '', detail: i.details?.type || '', what: [i.details?.type, i.details?.detail].filter(x => x && x !== 'Other' && x !== 'Not Specified' && !/^rest$/i.test(x)).join(' '), back: i.details?.returnDate || '', comment: i.shortComment || i.longComment || '', date: i.date || '' })) }));
  // ESPN's win probability, play by play: the home side's chance (and a draw's, where there can be one).
  // The game's plays by the wall clock (t in seconds): what the chart's marks and a finger on it go by.
  const wall = p => Date.parse(p?.wallclock || '') / 1000;
  const timed = [...(data?.plays || []), ...(data?.keyEvents || [])].filter(p => Number.isFinite(wall(p)) && p.period?.number);
  const playOf = p => ({ id: String(p.id ?? ''), text: p.text || '', type: p.type?.text || '', kind: p.type?.type || '', alt: p.alternativeType?.text || '', scoring: Boolean(p.scoringPlay), value: Number(p.scoreValue) || 0, team: String(p.team?.id ?? ''), ...whoOf(p), home: p.homeScore, away: p.awayScore, clock: p.clock?.displayValue || '' });
  // The plays that move a market (a game drawn from Polymarket's): the scores, a red card, a penalty missed.
  // Soccer's VAR decisions, from the commentary (the key events leave them
  // out): a goal ruled out (deleted-after-review), a decision overturned
  // (var---…), each with its player (Leeds v Palace 52', 2026-09-20:
  // Mitchell's goal ruled out). One a check (the ruling the more telling).
  const told = new Map(commentary.map(c => [c.id, c]));
  const VAR = /^var---|^deleted-after-review$/;
  const vars = [];
  for (const p of (data?.commentary || []).map(c => c.play).filter(p => VAR.test(p?.type?.type || '') && Number.isFinite(wall(p)) && p.period?.number).sort((a, b) => wall(a) - wall(b))) {
    const c = told.get(String(p.id ?? ''));
    const ev = { t: wall(p), n: p.period.number, kind: 'var', play: { text: p.text || '', kind: p.type.type, type: p.type.text || '', team: c?.team || '', who: c?.who || p.participants?.[0]?.athlete?.displayName || '', pic: c?.pic || null, clock: p.clock?.displayValue || '' } };
    const same = vars.find(v => Math.abs(v.t - ev.t) < 180);
    if (!same) vars.push(ev);
    else if (ev.play.kind === 'deleted-after-review') Object.assign(same, ev);
  }
  // And play stopped (start-delay: ESPN logs one per side, an injury said
  // in its words): kept by eventMoments only where the prices swung, and
  // never beside a VAR decision (that's what it was).
  const stops = new Set();
  const events = timed
    .filter(p => p.scoringPlay || /red-card|penalty---(missed|saved)/.test(p.type?.type || '') || (p.type?.type === 'start-delay' && !vars.some(v => Math.abs(v.t - wall(p)) < 300) && !stops.has(Math.round(wall(p) / 60)) && stops.add(Math.round(wall(p) / 60))))
    .map(p => ({ t: wall(p), n: p.period.number, ...(/^(top|bottom)$/i.test(p.period.type || '') ? { half: p.period.type.toLowerCase() } : {}), kind: /red-card/.test(p.type?.type || '') ? 'red' : p.type?.type === 'start-delay' ? 'stop' : /penalty---/.test(p.type?.type || '') && !p.scoringPlay ? 'miss' : 'score', play: playOf(p) }))
    .concat(vars)
    .sort((a, b) => a.t - b.t);
  const timeline = timed.map(p => ({ t: wall(p), n: p.period.number, half: /^(top|bottom)$/i.test(p.period.type || '') ? p.period.type.toLowerCase() : '', type: p.type?.type || '' })).sort((a, b) => a.t - b.t);
  // Each of ESPN's points takes its play's period (its wall clock can be off: a play logged late).
  const playAt = new Map(timed.map(p => [String(p.id), { n: p.period.number, ...(/^(top|bottom)$/i.test(p.period.type || '') ? { half: p.period.type.toLowerCase() } : {}), play: playOf(p) }]));
  // In the plays' own order: ESPN's list sometimes files a play late (a first quarter turnover among the plays at 3:41, one after the final
  // buzzer), with its chance from when it happened, a spike on the line. A point with no play keeps its place after the one before it.
  const seq = new Map(timed.map((p, i) => [String(p.id), i]));
  let at = -1;
  const winProb = (data?.winprobability || [])
    .filter(w => Number.isFinite(w.homeWinPercentage))
    .map((w, k) => ({ w, k, at: (at = seq.get(String(w.playId)) ?? at + 1e-6 * (k + 1)) }))
    .sort((a, b) => a.at - b.at || a.k - b.k)
    .map(({ w }) => ({ home: w.homeWinPercentage, ...(w.tiePercentage > 0 ? { draw: w.tiePercentage } : {}), ...playAt.get(String(w.playId)) }))
    // A point whose play ESPN left out: the period of the one before it (the first, of the first that has one).
    .map((p, i, all) => (p.n ? p : ((p.n = i ? all[i - 1].n : all.find(q => q.n)?.n), i && all[i - 1].half && (p.half = all[i - 1].half), p)));
  // A game to come: each side's chance, the sportsbook's moneylines (its
  // margin taken out: fairChances), else ESPN's own prediction: { home, draw?, source }.
  // The book first: it's the market's price and what
  // a search shows; ESPN's model (BPI) can disagree on the favourite (Jay
  // 2026-10-26: 76人 59% here, the Pistons favoured everywhere else).
  const predictor = data?.predictor;
  const chance = v => (Number.isFinite(parseFloat(v)) ? parseFloat(v) / 100 : null);
  const implied = ml => (!Number.isFinite(ml) || !ml ? null : ml < 0 ? -ml / (100 - ml) : 100 / (ml + 100));
  let predict = null;
  const book = (data?.pickcenter || []).find(x => implied(x.homeTeamOdds?.moneyLine) && implied(x.awayTeamOdds?.moneyLine));
  if (book) {
    const d = implied(book.drawOdds?.moneyLine);
    const [h, a, x] = fairChances([implied(book.homeTeamOdds.moneyLine), implied(book.awayTeamOdds.moneyLine), ...(d ? [d] : [])]);
    predict = { source: book.provider?.name || 'book', home: h / (h + a + (x || 0)), ...(x ? { draw: x / (h + a + x) } : {}) };
  } else if (chance(predictor?.homeTeam?.gameProjection) != null && chance(predictor?.awayTeam?.gameProjection) != null) {
    const [h, a, d] = [chance(predictor.homeTeam.gameProjection), chance(predictor.awayTeam.gameProjection), chance(predictor.homeTeam.teamChanceTie) || 0];
    predict = { source: 'espn', home: h / (h + a + d), ...(d ? { draw: d / (h + a + d) } : {}) };
  }
  // The season series (a playoff or a season's meetings), or soccer's
  // head-to-head (the last meetings, any competition): `h2h` with each
  // side's wins and the draws, by team id.
  // ESPN lists a baseball pair's preseason, regular season and playoff
  // series (preseason first: a playoff that hadn't started read "1-1" from
  // two March games). Never the preseason; the playoff once a game of it is
  // played, the regular season before.
  const played = s => (s.events || []).some(ev => ev.statusType?.completed || ev.status === 'post');
  // (This game's own kind first: a regular-season game its season series, a
  // playoff game its playoff series; a past regular-season game never shown
  // the playoff series the two played later, Jay 2026-10-21.)
  const gameType = Number(data?.header?.season?.type) || 0;
  const rank = s => (gameType === 2 ? (s.type === 'season' ? 0 : 1) : gameType === 3 ? (s.type === 'playoff' ? 0 : 1) : s.type === 'playoff' && played(s) ? 0 : s.type === 'season' ? 1 : s.type === 'playoff' ? 2 : 3);
  const listed = data?.seasonseries || [];
  const shown = (listed.length > 1 ? listed.filter(s => s.type !== 'preseason').sort((x, y) => rank(x) - rank(y)) : listed).filter(s => !(gameType === 2 && s.type === 'playoff'));
  const series = shown.map(s => {
    const events = (s.events || []).map(ev => ({ id: String(ev.id), date: ev.date, done: Boolean(ev.statusType?.completed || ev.status === 'post'), score: (ev.competitors || []).map(c => `${c.team?.abbreviation || ''} ${c.score ?? ''}`).join(' · '), league: meetingLeague(ev), ...(isFriendly(ev) ? { friendly: true } : {}), ...meetingSides(ev.competitors) }));
    if (s.type !== 'head-to-head') {
      // Each game played, both sides with their scores (the card's rows), and the wins each.
      const games = events.filter(ev => ev.done && ev.home && ev.away).map(({ id, date, home, away }) => ({ id, date, home, away }));
      const wins = {};
      for (const g of games) for (const t of [g.home, g.away]) if (t.winner) wins[t.id] = (wins[t.id] || 0) + 1;
      return { summary: s.summary || s.description || '', kind: s.type || '', events, games, wins };
    }
    const wins = {};
    let draws = 0;
    // (The meetings before this game only: a finished game's page never counts its own result among them.)
    const self = String(data?.header?.id ?? '');
    const start = Date.parse(data?.header?.competitions?.[0]?.date || '') || Infinity;
    const before = ev => String(ev.id) !== self && !(Date.parse(ev.date) >= start);
    // (The last five at most, the newest first: what ESPN lists, and all the card speaks of.)
    const done = (s.events || []).filter(ev => (ev.statusType?.completed || ev.status === 'post') && before(ev)).sort((x, y) => Date.parse(y.date) - Date.parse(x.date)).slice(0, H2H_MAX);
    for (const ev of done) {
      const { winner } = meetingResult(ev);
      if (winner) wins[winner] = (wins[winner] || 0) + 1;
      else draws++;
    }
    // (Each meeting too, both sides with their scores: the card's rows, the newest first; a shootout's `pens`.)
    const pens = new Map(done.map(ev => [String(ev.id), meetingResult(ev).pens]));
    const games = events
      .filter(ev => ev.done && ev.home && ev.away && pens.has(ev.id))
      .map(({ id, date, home, away, league, friendly }) => ({ id, date, home, away, league, ...(friendly ? { friendly } : {}), ...(pens.get(id) ? { pens: true } : {}) }))
      .sort((x, y) => Date.parse(y.date) - Date.parse(x.date));
    return { summary: '', events, games, h2h: { n: done.length, wins, draws } };
  });
  const form = (data?.lastFiveGames || []).map(t => ({ team: String(t.team?.id ?? ''), games: (t.events || []).map(ev => ({ result: ev.gameResult || '', score: ev.score || '', opp: ev.opponent?.abbreviation || ev.opponent?.displayName || '', date: ev.gameDate })) }));
  const table = (data?.standings?.groups || []).flatMap(g =>
    (g.standings?.entries || []).map(en => ({ team: en.team, id: String(en.id ?? ''), stats: Object.fromEntries((en.stats || []).map(s => [s.name || s.abbreviation, s.displayValue])) }))
  );
  // Soccer has no box score: each side's players who played, from the
  // lineups' own numbers (goals, assists, shots, cards, a keeper's saves).
  if (!players.length && rosters.some(r => r.players.some(p => p.played && Object.keys(p.stats).length))) {
    const en = detectLocale() === 'en';
    const cols = [['totalGoals', '進球', 'G'], ['goalAssists', '助攻', 'A'], ['totalShots', '射門', 'SH'], ['shotsOnTarget', '射正', 'SOT'], ['foulsCommitted', '犯規', 'FC'], ['foulsSuffered', '被犯規', 'FS'], ['offsides', '越位', 'OFF'], ['yellowCards', '黃牌', 'YC'], ['redCards', '紅牌', 'RC'], ['saves', '撲救', 'SV'], ['goalsConceded', '失球', 'GA']];
    for (const r of rosters) {
      const rows = r.players.filter(p => p.played).map(p => ({ id: p.id, name: p.short || p.name, full: p.name, headshot: p.headshot, pos: p.pos, starter: p.starter, stats: cols.map(([k]) => (/^(saves|goalsConceded)$/.test(k) && p.pos !== 'G' ? '' : p.stats[k] ?? '0')) }));
      if (rows.length) players.push({ team: r.team, tables: [{ name: en ? 'Players' : '球員', labels: cols.map(c => (en ? c[2] : c[1])), keys: cols.map(c => c[0]), rows, totals: [] }] });
    }
  }
  // Every play of the game (過程 shows it whole; the live strip its last few).
  const feed = (data?.plays || []).map(p => ({ id: String(p.id ?? ''), text: p.text || p.type?.text || '', period: p.period?.displayValue || (p.period?.number ? `${p.period.number}` : ''), periodNum: p.period?.number || 0, periodType: p.period?.type || '', clock: p.clock?.displayValue || '', team: String(p.team?.id ?? ''), home: p.homeScore, away: p.awayScore, scoring: Boolean(p.scoringPlay), ...detailOf(p) }));
  const info = data?.gameInfo || {};
  // When it ended, to the second: the last play's clock on the wall (ESPN
  // stamps every play; its 'End Game' is the horn), for a game over.
  const walls = [...(data?.plays || []), ...(data?.keyEvents || [])].map(p => Date.parse(p?.wallclock || '')).filter(Number.isFinite);
  // ESPN's summary says the status alone, no period or clock (its scoreboard
  // has them): the last play's, so "End of 4th" reads 第4節結束 and a
  // decided game counts as over by the rules, never 第0節結束 with a
  // countdown to a fifth (Jay, 2026-10-21).
  const lastP = (data?.plays || []).at(-1);
  const rawStatus = parseStatus(header?.status);
  if (!rawStatus.period && lastP?.period?.number) Object.assign(rawStatus, { period: lastP.period.number, clock: rawStatus.clock || lastP.clock?.displayValue || '' });
  const status = overByRule(rawStatus, sides.find(s => s.homeAway === 'away') || sides[1], sides.find(s => s.homeAway === 'home') || sides[0], league);
  const endedAt = status.state === 'post' && !status.void && walls.length ? new Date(Math.max(...walls)).toISOString() : null;
  // An NBA game on whose header has no timeouts (none left and none used, a
  // count no game can have): each side's from its plays (plays.mjs nbaTimeouts).
  // (No plays to count from: none, never a made-up seven.)
  if (league === 'nba' && status.state === 'in' && feed.length)
    for (const side of sides) {
      if (side.timeouts > 0 || side.timeoutsUsed > 0) continue;
      const { left, used } = nbaTimeouts(feed, side.id, status);
      Object.assign(side, { timeouts: left, timeoutsUsed: used });
    }
  // The last play's kind and id (a timeout on now: the kit's breakOf).
  const lp = (data?.plays || []).at(-1);
  const lastPlay = lp ? { type: lp.type?.text || '', id: String(lp.id ?? '') } : null;
  return {
    league,
    endedAt,
    lastPlay,
    // 1 preseason, 2 regular season, 3 playoffs (a final counts in the record only in 2).
    seasonType: Number(data?.header?.season?.type) || 0,
    status,
    sides,
    home: sides.find(s => s.homeAway === 'home') || sides[0] || null,
    away: sides.find(s => s.homeAway === 'away') || sides[1] || null,
    byId,
    // The shirts each side wore in this game (a club's third kit, Arsenal's
    // cream at Forest, 2026-10-18), by team id: { color, alt } as '#rrggbb'.
    kits: Object.fromEntries((box.teams || []).filter(t => /^[0-9a-f]{6}$/i.test(t.team?.uniform?.color || '')).map(t => [String(t.team.id), { color: `#${t.team.uniform.color}`, alt: /^[0-9a-f]{6}$/i.test(t.team.uniform.alternateColor || '') ? `#${t.team.uniform.alternateColor}` : null }])),
    teamStats,
    details,
    players,
    // Basketball at a timeout or a period's end: who came on in it (lib/onfield.mjs).
    stop: LEAGUES[league]?.sport === 'basketball' ? courtStop(data?.plays) : null,
    plays,
    feed,
    keyEvents,
    commentary,
    rosters,
    leaders,
    injuries,
    winProb,
    timeline,
    events,
    predict,
    series,
    form,
    table,
    venue: info.venue?.fullName || '',
    city: [info.venue?.address?.city, info.venue?.address?.state || info.venue?.address?.country].filter(Boolean).join(', '),
    attendance: info.attendance || null,
    officials: (info.officials || []).map(o => o.displayName || o.fullName).filter(Boolean),
    weather: info.weather ? `${info.weather.temperature ?? ''}° ${info.weather.displayValue || ''}`.trim() : ''
  };
}
// A CPBL game's box score (the league's own, lib/cpblbox.mjs), as a summary; null without one.
export async function cpblGame(e) {
  const url = cpblBoxUrl(e);
  const box = url ? await getJson(url, { ttl: e.status?.state === 'post' ? 10 * 60_000 : LIVE_TTL }).catch(() => null) : null;
  // CPBL's own site turns every server away since 10-22 (Jay 11-30: "這場的逐局比分和數據暫時讀不到"):
  // the game's line score from its list (TheSportsDB's), the runs an inning, hits and errors.
  const sm = cpblSummary(box, e, detectLocale() === 'en');
  if (sm || e.line) return sm || cpblLineSummary(e);
  // A month's list from before it carried the line (kept a week): its day from TheSportsDB, read
  // from the phone as the kit's lists are when the proxy can't (its game by its id).
  const id = /^cpbl-tsdb-(\d+)$/.exec(String(e.id || ''))?.[1];
  if (!id || e.status?.state === 'pre') return null;
  const day = new Date(Date.parse(e.start)).toISOString().slice(0, 10);
  const list = await fetch(`${TSDB_DAY}?d=${day}&l=${TSDB_CPBL}`).then(r => (r.ok ? r.json() : null)).catch(() => null);
  const g = parseTsdbDay(list).find(x => x.id === e.id);
  return g?.line ? cpblLineSummary({ ...e, line: g.line }) : null;
}
// A TPBL game's box score (its site's, lib/tpblbox.mjs), as an NBA game's summary; null without one.
export async function tpblGame(e) {
  const url = tpblBoxUrl(e);
  if (!url) return null;
  const box = await getJson(url, { ttl: e.status?.state === 'post' ? 10 * 60_000 : LIVE_TTL });
  return tpblSummary(box, e);
}
// A Taiwan league's own box score: CPBL's or TPBL's.
export const asiaGame = e => (e?.league === 'cpbl' ? cpblGame(e) : e?.league === 'tpbl' ? tpblGame(e) : Promise.resolve(null));
// A game's summary as ESPN sends it (the same read summary() makes): when
// its half ended, for 中場休息's countdown (the kit's watchHalftime).
export const espnSummary = (league, id) => getJson(`${SITE}/${LEAGUES[league].espn}/summary?event=${encodeURIComponent(id)}`, { ttl: LIVE_TTL });
// A meeting's two sides, home and away: { id, abbr, name, short, logo, score, winner }.
// Football's head-to-head: the last five meetings at most (ESPN lists five).
export const H2H_MAX = 5;
// A meeting's result by its score (Jay 2026-11-03: a 3-3 counted as 曼聯's win):
// the side with more goals won; level is a draw, even one a shootout settled
// (ESPN marks the shootout's winner: `pens`, its side's id in `shootout`).
export function meetingResult(ev) {
  const list = ev?.competitors || [];
  const goals = list.map(c => Number.parseFloat(c.score?.displayValue ?? c.score?.value ?? c.score));
  const flagged = list.find(c => c.winner);
  const id = c => String(c?.team?.id ?? c?.id ?? '');
  if (list.length !== 2 || !goals.every(Number.isFinite)) return { winner: flagged ? id(flagged) : null, pens: false };
  if (goals[0] !== goals[1]) return { winner: id(list[goals[0] > goals[1] ? 0 : 1]), pens: false };
  const pens = Boolean(flagged) || /PEN/.test(ev?.statusType?.name || '');
  return { winner: null, pens, ...(flagged ? { shootout: id(flagged) } : {}) };
}
// The app's league a meeting was played in (ESPN's league slug, or its id in the event's uid
// "s:600~l:700~e:…"), or null: a cup or league the app hasn't (sheets.js opens a meeting only in one it has).
const LEAGUE_BY_ID = Object.fromEntries(Object.entries(ESPN_LEAGUE_ID).map(([k, id]) => [id, k]));
const LEAGUE_BY_SLUG = Object.fromEntries(Object.entries(LEAGUES).filter(([, l]) => l.espn).map(([k, l]) => [l.espn, k]));
// A friendly (preseason's, a club tour's): ESPN's slug or name says so, or its id where its own list gives only that
// (club.friendly 19834, friendly.emirates_cup 11108). Never a meeting: Arsenal–Spurs in Hong Kong in July read as one.
const FRIENDLY_IDS = new Set(['19834', '11108']);
export const isFriendly = ev => /friendl/i.test(`${ev?.league?.slug || ''} ${ev?.league?.name || ''} ${ev?.league?.abbreviation || ''}`) || FRIENDLY_IDS.has(String(ev?.league?.id ?? /~l:(\d+)/.exec(ev?.uid || '')?.[1] ?? ''));
export const meetingLeague = (ev, sport = 'soccer') => LEAGUE_BY_SLUG[ev?.league?.slug ? `${sport}/${ev.league.slug}` : ''] || LEAGUE_BY_ID[String(ev?.league?.id ?? /~l:(\d+)/.exec(ev?.uid || '')?.[1] ?? '')] || null;
const meetingSide = c => ({ id: String(c.team?.id ?? c.id ?? ''), abbr: c.team?.abbreviation || '', name: c.team?.displayName || '', short: c.team?.shortDisplayName || '', logo: logoOf(c.team), score: String(c.score?.displayValue ?? c.score ?? ''), winner: Boolean(c.winner) });
function meetingSides(list = []) {
  const h = list.find(c => c.homeAway === 'home');
  const a = list.find(c => c.homeAway === 'away');
  return h && a ? { home: meetingSide(h), away: meetingSide(a) } : {};
}
// Two sides' last meetings (`max`, the newest first) from one's schedules, season by season
// back, before `before` (ms): 近期交手 past ESPN's five (soccer's, below), and for a game whose
// own ESPN page is behind (still TBD, no head-to-head of its own: Jay 12-13, the MLS final).
// Never a friendly. A shootout is a draw, as ESPN's own list counts it (`pens`). The summary's
// shape: { summary, kind, events, games, h2h: { n, wins, draws } }, or null with none.
export function meetingsFrom(schedules, a, b, before = Infinity, max = MEETINGS_MAX, own = null) {
  const side = c => ({ id: String(c.team?.id ?? ''), abbr: c.team?.abbreviation || '', name: c.team?.displayName || '', short: c.team?.shortDisplayName || '', logo: logoOf(c.team), score: String(c.score?.displayValue ?? c.score ?? ''), winner: Boolean(c.winner) });
  const seen = new Set();
  const games = (schedules || [])
    .flatMap(sc => sc?.events || [])
    .map(ev => ({ ev, comp: ev.competitions?.[0] }))
    .filter(({ ev, comp }) => comp?.status?.type?.completed && Date.parse(ev.date) < before && !isFriendly(ev) && !seen.has(String(ev.id)) && seen.add(String(ev.id)))
    .filter(({ comp }) => [a, b].every(id => (comp.competitors || []).some(c => String(c.team?.id) === String(id))))
    .map(({ ev, comp }) => {
      const [home, away] = ['home', 'away'].map(k => side(comp.competitors.find(c => c.homeAway === k) || {}));
      const { pens } = meetingResult({ competitors: comp.competitors, statusType: comp.status?.type });
      return { id: String(ev.id), date: ev.date, home, away, league: meetingLeague(ev) || own, ...(pens ? { pens: true } : {}) };
    })
    .sort((x, y) => Date.parse(y.date) - Date.parse(x.date))
    .slice(0, max);
  return games.length ? { summary: '', kind: 'head-to-head', events: [], games, h2h: tallyMeetings(games) } : null;
}
// Who won how many of `games` ({ home, away } with scores), and the draws (a shootout's one).
export function tallyMeetings(games) {
  const wins = {};
  let draws = 0;
  for (const g of games) {
    const [h, a] = [Number.parseFloat(g.home.score), Number.parseFloat(g.away.score)];
    const w = Number.isFinite(h) && Number.isFinite(a) ? (h === a ? null : h > a ? g.home : g.away) : [g.home, g.away].find(t => t.winner);
    if (w) wins[w.id] = (wins[w.id] || 0) + 1;
    else draws++;
  }
  return { n: games.length, wins, draws };
}
// (Five seasons at a time, back to fifteen, until the last five meetings are found: two sides of a
// big league may not meet for years; ESPN's own list went back to 2017 for the 2026 MLS Cup.)
// (`year`: the season ESPN files the game under, where it isn't the calendar's: NBA's 2026-27 is 2027.)
export async function meetingsOf(league, a, b, before = Date.now(), { step = 5, back = 15, year = new Date(before).getUTCFullYear(), max = MEETINGS_MAX } = {}) {
  const l = LEAGUES[league];
  if (!l?.espn || !a || !b) return null;
  // (A club's every competition, its league's, cups' and Europe's: soccer/all. A league's own was its league games only.)
  const url = y => `${SITE}/${l.sport === 'soccer' ? 'soccer/all' : l.espn}/teams/${encodeURIComponent(a)}/schedule?season=${y}`;
  // (A season over doesn't change: kept a week; this one and the last, a day.)
  const ttlOf = y => (y < year - 1 ? 7 : 1) * 24 * 3_600_000;
  const pages = [];
  for (let from = 0; from < back; from += step) {
    pages.push(...(await Promise.all(Array.from({ length: step }, (_, i) => getJson(url(year - from - i), { ttl: ttlOf(year - from - i) }).catch(() => null)))));
    if ((meetingsFrom(pages, a, b, before, max)?.h2h.n || 0) >= max) break;
  }
  // (A league's own schedule is its own games: theirs, where ESPN doesn't name it; soccer/all's each names its own.)
  return meetingsFrom(pages, a, b, before, max, l.sport === 'soccer' ? null : league);
}
// Every other sport's 近期交手 (Jay 12-14: NBA's "most team only play a few against each other,
// like soccer"): a regular-season game's last ten meetings before it, across seasons (two sides
// meet two to four times a season: about three seasons), from one side's schedules. A playoff
// game keeps its series. Soccer's is ESPN's own list, five at most, made ten below (soccerMeetings).
export const MEETINGS_MAX = 10;
export function recentMeetings(league, data) {
  const head = data?.header;
  const sides = (head?.competitions?.[0]?.competitors || []).map(c => String(c.team?.id ?? ''));
  if (LEAGUES[league]?.sport === 'soccer' || !LEAGUES[league]?.espn || Number(head?.season?.type) === 3 || sides.length !== 2 || !sides.every(Boolean)) return Promise.resolve(null);
  const before = Date.parse(head.competitions[0].date || '') || Date.now();
  return meetingsOf(league, sides[0], sides[1], before, { year: Number(head.season?.year) || undefined, step: 3, back: 9, max: MEETINGS_MAX });
}
// A finished game's box score alone, for 首頁's cards of who led each side
// (Jay 2026-11-05: "an empty space then it jump in"): the phone's copy at
// once if it's of the game over, else read; none of the game page's other
// reads (last season's meetings, MLB's rosters) held before it answers.
export async function finalBox(league, id) {
  if (!LEAGUES[league]?.espn) return summary(league, id);
  const url = `${SITE}/${LEAGUES[league].espn}/summary?event=${encodeURIComponent(id)}`;
  // (peekJson gives the copy, { at, data }: the summary is its data. Read as the summary, it was never
  // of a game over, so every finished game's card waited for a read, 12-22.)
  const kept = (await peekJson(url).catch(() => null))?.data;
  const over = kept?.header?.competitions?.[0]?.status?.type?.completed === true;
  return parseSummary(over ? kept : await espnSummary(league, id), league);
}
// CPBL's and TPBL's 近期交手 (Jay 12-14: "you can't ignore any sport"): ESPN has neither; their own
// month lists (the proxy's, asiaMonth, as the schedule reads them) back from the game's month, six
// at a time, until the last ten meetings or three years (CPBL's sides meet about 24 times a season,
// TPBL's about six). A game called off never counts; a tie (CPBL's after 12 innings) is a draw.
export async function asiaMeetings(league, a, b, before = Date.now(), { max = MEETINGS_MAX, back = 36, step = 6, monthOf = m => asiaMonth(url => getJson(url, { ttl: 6 * 3_600_000 }), LEAGUES[league].asia, m) } = {}) {
  if (!LEAGUES[league]?.asia || !a || !b) return null;
  const [y, m] = asiaMonthOf(before).split('-').map(Number);
  const pair = [a, b].map(String).sort().join('|');
  const lists = [];
  const pick = () => {
    const seen = new Set();
    return parseAsia(lists.flat(), league)
      .filter(e => e.status?.state === 'post' && !e.status.void && Date.parse(e.start) < before && [e.home?.id, e.away?.id].map(String).sort().join('|') === pair && !seen.has(e.id) && seen.add(e.id))
      .sort((x, z) => Date.parse(z.start) - Date.parse(x.start))
      .slice(0, max);
  };
  for (let from = 0; from < back; from += step) {
    lists.push(...(await Promise.all(Array.from({ length: step }, (_, i) => monthOf(new Date(Date.UTC(y, m - 1 - from - i, 1)).toISOString().slice(0, 7)).catch(() => [])))));
    if (pick().length >= max) break;
  }
  const side = t => ({ id: String(t.id), abbr: t.abbr, name: t.name, short: t.short, logo: t.logo, score: String(t.score ?? ''), winner: Boolean(t.winner) });
  const games = pick().map(e => ({ id: String(e.id), date: e.start, league, home: side(e.home), away: side(e.away) }));
  return games.length ? { summary: '', kind: 'head-to-head', events: [], games, h2h: tallyMeetings(games) } : null;
}
// Soccer's 近期交手 the last ten, as every sport's (Jay 12-14: "soccer only provide match up history
// up to last 5"): ESPN's own list stops at five; when it's full, the older ones from the clubs'
// schedules (every competition), made one with it. Fewer than five: they've met no more, nothing read.
// Never a friendly (ESPN's own list has them), the count made again without.
export async function soccerMeetings(league, data, sm) {
  // (ESPN's own head-to-head: the series with a tally, `h2h`; its kind is unnamed.)
  const at = (sm.series || []).findIndex(x => x.h2h);
  const own = sm.series[at];
  if (LEAGUES[league]?.sport !== 'soccer' || !own) return sm;
  const sides = (data?.header?.competitions?.[0]?.competitors || []).map(c => String(c.team?.id ?? ''));
  const full = own.games.length >= H2H_MAX && sides.length === 2 && sides.every(Boolean);
  if (!full && !own.games.some(g => g.friendly)) return sm;
  const start = Date.parse(data.header.competitions[0].date || '') || Date.now();
  const self = String(data.header.id ?? '');
  // (Eighteen seasons back, six at a time: two clubs of a big league may meet once a year or less. The
  // 2026 MLS Cup's ESPN five went back to 2017, and nine seasons found nothing older: five shown where
  // they had met ten times since 2012, Jay 12-18. Three reads of six at most, as three of three were.)
  const more = full ? await meetingsOf(league, sides[0], sides[1], start, { year: Number(data.header.season?.year) || undefined, step: 6, back: 18 }).catch(() => null) : null;
  const seen = new Set();
  const games = [...own.games, ...(more?.games || [])]
    .filter(g => !g.friendly && g.id !== self && !seen.has(g.id) && seen.add(g.id))
    .sort((x, y) => Date.parse(y.date) - Date.parse(x.date))
    .slice(0, MEETINGS_MAX);
  if (!games.length) return { ...sm, series: sm.series.filter((_, i) => i !== at) };
  const series = [...sm.series];
  series[at] = { ...own, games, h2h: tallyMeetings(games) };
  return { ...sm, series };
}
export async function summary(league, id) {
  const data = await espnSummary(league, id);
  let sm = parseSummary(data, league);
  const meetings = await recentMeetings(league, data).catch(() => null);
  if (meetings) sm = { ...sm, meetings };
  sm = await soccerMeetings(league, data, sm).catch(() => sm);
  // MLB's 陣容: each side's whole active roster and who's in what role (MLB's box score).
  if (league === 'mlb') sm = await withMlbSquads(sm, data?.header?.competitions?.[0]?.date).catch(() => sm);
  // A game to come: no box score (ESPN's holds season totals under a game's
  // heads, its totals blank); MLB's season numbers for its lineups instead.
  if (sm.status.state === 'pre') {
    sm = { ...sm, players: [] };
    return league === 'mlb' ? withMlbSeason(sm, data?.header?.competitions?.[0]?.date, data?.header?.season?.type).catch(() => sm) : sm;
  }
  if (league !== 'mlb' || sm.status.state !== 'in') return sm;
  const start = data?.header?.competitions?.[0]?.date;
  if (emptyBox(sm.players)) sm = await withMlbBox(sm, start).catch(() => sm);
  // Who's on the field now (場上球員's diamond): MLB's own, from the day's
  // schedule the scoreboard reads too (one read, kept as briefly).
  const g = start && sm.home && sm.away ? mlbGameOf(await mlbGames(mlbDate(start)).catch(() => []), sm) : null;
  return g?.field ? { ...sm, field: g.field, feed: withPitchingChange(sm.feed, g.field, { home: sm.home.id, away: sm.away.id }) } : sm;
}
// Each side's squad (mlbSquad) by its ESPN id, every person matched to the
// team's ESPN roster by name (their page, their face): squads { id: squad }.
// An event's game in MLB's schedule, whatever its state (mlbGames lists only those on now: a game to come had none).
const mlbGameFor = async (sm, start) => mlbGameAt(mlbDayGames(await getJson(mlbScheduleUrl(mlbDate(start)), { ttl: 10 * 60_000 })), { ...sm, start });
async function withMlbSquads(sm, start) {
  if (!start || !sm.home || !sm.away) return sm;
  const g = await mlbGameFor(sm, start);
  if (!g) return sm;
  const box = await getJson(mlbBoxUrl(g.pk), { ttl: sm.status.state === 'post' ? 10 * 60_000 : LIVE_TTL });
  const squads = {};
  for (const side of [sm.away, sm.home]) {
    const sq = mlbSquad(box, side === sm.home ? 'home' : 'away');
    if (!sq) continue;
    const r = await roster('mlb', side.id).catch(() => []);
    const mine = list => byRosterName(list, r);
    squads[side.id] = { order: mine(sq.order), pitched: mine(sq.pitched), bullpen: mine(sq.bullpen), bench: mine(sq.bench), all: mine(sq.all) };
  }
  return Object.keys(squads).length ? { ...sm, squads } : sm;
}
// A game to come's lineups with their season numbers (seasonPlayers: [{ team,
// season, tables }]), each player kept as ESPN's where ESPN lists them.
// (In the postseason MLB's season numbers are the postseason's: `type` 3 says so.)
async function withMlbSeason(sm, start, type) {
  if (!start || !sm.home || !sm.away) return sm;
  const g = await mlbGameFor(sm, start);
  if (!g) return sm;
  const box = await getJson(mlbBoxUrl(g.pk), { ttl: 2 * 60_000 });
  const seasonPlayers = [];
  for (const side of [sm.away, sm.home]) {
    const tables = mlbSeasonTables(box, side === sm.home ? 'home' : 'away');
    if (!tables) continue;
    const people = (await roster('mlb', side.id).catch(() => [])).flatMap(g => g.players);
    const espn = new Map(people.map(r => [personKey(r.name), r]));
    const rows = list => list.map(r => {
      const mine = espn.get(personKey(r.full));
      return { id: mine?.id || '', name: r.name, full: r.full, headshot: mine?.headshot || r.headshot, pos: r.pos || mine?.pos || '', stats: r.stats };
    });
    const out = ['batting', 'pitching'].map(k => ({ name: k, labels: tables[k].labels, rows: rows(tables[k].rows), totals: [] })).filter(tb => tb.rows.length);
    if (out.length) seasonPlayers.push({ team: side.id, season: { name: '', type: Number(type) || 2 }, tables: out });
  }
  return seasonPlayers.length ? { ...sm, seasonPlayers } : sm;
}
// ESPN's box score of a game on now with no numbers in it: MLB's own, each
// player kept as ESPN's (their page, their picture) where ESPN lists them.
// A player's line in a finished MLB game, in his game log's columns (MLB's
// own box score: ESPN's has no 2B, 3B, GS, CG, SHO), or null.
export async function mlbGameLog(e, name, labels) {
  const g = mlbGameAt(mlbDayGames(await getJson(mlbScheduleUrl(mlbDate(e.start)), { ttl: 10 * 60_000 })), e);
  if (!g) return null;
  return mlbLogLine(await getJson(mlbBoxUrl(g.pk), { ttl: 10 * 60_000 }), name, labels);
}
async function withMlbBox(sm, start) {
  if (!start || !sm.home || !sm.away) return sm;
  const g = mlbGameOf(await mlbGames(mlbDate(start)), sm);
  if (!g) return sm;
  const box = await getJson(mlbBoxUrl(g.pk), { ttl: LIVE_TTL });
  const players = [];
  for (const side of [sm.away, sm.home]) {
    const tables = mlbBoxTables(box, side === sm.home ? 'home' : 'away');
    if (!tables) continue;
    const espn = new Map(sm.players.filter(p => p.team === side.id).flatMap(p => p.tables.flatMap(tb => tb.rows)).map(r => [personKey(r.full || r.name), r]));
    const rows = list => list.map(r => {
      const mine = espn.get(personKey(r.full));
      return { id: mine?.id || '', name: r.name, full: r.full, headshot: mine?.headshot || r.headshot, pos: r.pos || mine?.pos || '', starter: r.starter, stats: r.stats };
    });
    players.push({ team: side.id, tables: ['batting', 'pitching'].map(k => ({ name: k, labels: tables[k].labels, rows: rows(tables[k].rows), totals: [] })) });
  }
  return players.length ? { ...sm, players } : sm;
}

// ---- Win probability where ESPN draws none ----------------------------------------------

// Polymarket's line for a game on or over (lib/winprob.mjs): a finished
// one's from Shared-Data's month of them (one read covers the month's games),
// else read through the proxy (a game just over, or one too old to be kept).
// Null where there's no market.
const PM_TTL = { game: 6 * 3_600_000, now: 5 * 60_000 };
// A league's season-long markets (lib/futures.mjs): who wins it ({ title:
// [{ name, pct }] }) and its awards ({ awards: [{ key, zh, en, list }] }),
// each null or left out where Polymarket has none. Half an hour old at most.
export async function leagueFutures(league) {
  const f = FUTURES[league];
  const down = RELEGATED[league];
  if (!f && !down) return null;
  const read = ([q, re]) => getJson(futuresUrl(q), { ttl: 30 * 60_000, trim: FUTURES_TRIM }).then(d => pickFuture(d, re), () => null);
  const relegated = down ? getJson(tagUrl(down[0]), { ttl: 30 * 60_000, trim: FUTURES_TRIM }).then(d => pickFuture(d, down[1], { decided: false }), () => null) : null;
  const [title, rel, ...awards] = await Promise.all([f?.title ? read(f.title) : null, relegated, ...(f?.awards || []).map(([, , , q, re]) => read([q, re]))]);
  return { title, relegated: rel, awards: (f?.awards || []).map(([key, zh, en], i) => (awards[i] ? { key, zh, en, list: awards[i].slice(0, 3) } : null)).filter(Boolean) };
}
// A game to come: Polymarket's chance for each side now, null where there's no market.
export async function winNow(e) {
  if (!PM_LEAGUE[e.league] || e.kind !== 'match' || e.status.state !== 'pre') return null;
  return polymarketNow(e.league, { start: e.start, home: e.home.en || e.home.name, away: e.away.en || e.away.name }, (url, { trim = '', kind }) => getJson(url, { trim, ttl: PM_TTL[kind] }));
}
export async function winLine(e) {
  if (!PM_LEAGUE[e.league] || e.kind !== 'match' || (e.status.state !== 'in' && e.status.state !== 'post')) return null;
  if (e.status.state === 'post') {
    const month = await packJson(monthPack(e.league, e.start), { ttl: 6 * 3_600_000 }).catch(() => null);
    const kept = month?.games?.[gameKey(e.league, e)];
    if (kept?.none) return null;
    if (kept) return unpackLine(kept);
  }
  return polymarketLine(e.league, { start: e.start, home: e.home.en || e.home.name, away: e.away.en || e.away.name }, (url, { trim = '', kind }) =>
    getJson(url, { trim, ttl: PM_TTL[kind] ?? (e.status.state === 'in' ? 60_000 : 6 * 3_600_000) })
  );
}

// An F1 race's chance for each driver (Polymarket's winner market): a race
// over, kept in Shared-Data (winprob/f1, by lap), else read by lap from
// OpenF1's laps; a race on, by the clock (OpenF1 is closed while it runs);
// a race to come, each driver's chance now. Null where there's no market.
// `liveLaps`: a race on, each lap's end so far (f1.mjs liveLapEnds): the line by lap, not the clock.
export async function raceWinLine(ss, liveLaps = null) {
  const state = ss.status.state;
  // A race to come: its prices as of now each time it's opened (kept half a minute, not five: a qualifying just over moves them).
  if (state === 'pre') return raceNow(ss.start, (url, { trim = '', kind }) => getJson(url, { trim, ttl: kind === 'now' ? 30_000 : PM_TTL[kind] ?? 5 * 60_000 }));
  if (state === 'post') {
    const month = await packJson(monthPack('f1', ss.start), { ttl: 6 * 3_600_000 }).catch(() => null);
    const kept = month?.games?.[raceKey(ss.start)];
    if (kept?.none) return null;
    if (kept) return unpackRace(kept);
  }
  const get = (url, { trim = '', kind }) => getJson(url, { trim, ttl: PM_TTL[kind] ?? (state === 'in' ? 60_000 : 6 * 3_600_000) });
  const laps = state === 'post' ? await raceLaps(ss.start, get).catch(() => null) : liveLaps?.length > 2 ? liveLaps : null;
  const line = await raceLine(ss.start, get, laps, state !== 'post');
  // What turned it (the safety car, the drawn drivers' stops and leads), once the race is over (OpenF1 is closed while it runs).
  if (line && laps && state === 'post') Object.assign(line, (await raceEvents(ss.start, get, laps, line.drivers).catch(() => null)) || {});
  return line;
}

// ---- Standings ------------------------------------------------------------------------

// Groups (a league table, conferences, divisions): [{ name, rows: [{ id, name,
// logo, rank, stats: { key: value } }], columns: [key…] }].
// Sports ranked by their winning share (a draw-less record), not points.
const BY_RECORD = new Set(['basketball', 'baseball']);
const shareOf = r => (([w, l]) => (w + l ? w / (w + l) : 0.5))([Number(r.stats.W), Number(r.stats.L)]);
// By the winning share, one yet to play at .500, the order given kept between equals.
const byShare = rows => rows.map((r, i) => [r, i]).sort((x, y) => shareOf(y[0]) - shareOf(x[0]) || x[1] - y[1]).map(([r]) => r);
export function parseStandings(data, league = null) {
  const groups = [];
  const walk = (node, parent = null) => {
    if (node?.standings?.entries?.length) {
      const rows = node.standings.entries.map(en => {
        const stats = Object.fromEntries((en.stats || []).map(s => [s.abbreviation || s.name, s.displayValue]));
        // A championship of drivers (F1) has athletes where a league has teams.
        if (!en.team && en.athlete) {
          const a = en.athlete;
          // A driver by their full name, on a phone too (G. Russell is George
          // Russell everywhere else in the app; an F1 table has room for it).
          const full = a.displayName || a.name || '';
          return { id: String(a.id ?? ''), name: full, short: full || a.shortName || '', en: full, logo: a.flag?.href || '', note: '', color: '', stats, athlete: true };
        }
        // ESPN's clinch mark (MLB's, the NBA's: x, y, z clinched; e eliminated, its own math, divisions in).
        const clincher = String((en.stats || []).find(x => x.name === 'clincher')?.displayValue || '').trim();
        const row = { id: String(en.team?.id ?? ''), name: en.team?.displayName || en.team?.name || '', short: en.team?.shortDisplayName || en.team?.abbreviation || '', abbr: en.team?.abbreviation || '', logo: logoOf(en.team), note: en.note?.description || '', color: en.note ? zoneColor(en.note.description, en.note.color) : en.team?.color && !en.team?.logos ? `#${en.team.color}` : '', stats, ...(clincher ? { clincher } : {}) };
        // F1's constructors in Chinese (麥拉倫, 法拉利), the English kept for matching.
        if (league === 'f1' && detectLocale() !== 'en') {
          const zh = f1Constructor(row.name).zh;
          if (zh && zh !== row.name) return { ...row, en: row.name, name: zh, short: zh };
        }
        return league ? localSide(league, row) : row;
      });
      // ESPN's list can be out of order (MLB's first seed last, a Nations
      // League group's leader last): by its playoff seed when every team has
      // one, else by the rank it gives each.
      const stat = name => node.standings.entries.map(en => Number((en.stats || []).find(x => x.name === name)?.value));
      const seeds = stat('playoffSeed');
      const ranks = stat('rank');
      const by = seeds.every(n => n > 0) ? seeds : ranks.every(n => n > 0) ? ranks : null;
      let ordered = by ? rows.map((r, i) => [r, by[i], i]).sort((x, y) => x[1] - y[1] || x[2] - y[2]).map(([r]) => r) : rows;
      // A season's first days (a team yet to play): ESPN's seeds are its
      // tie-breaks over nothing, a 0-1 side placed among the 0-0s (Jay,
      // 2026-10-21). By the winning share then, one yet to play at .500
      // (as games behind counts it), its seed kept between equals.
      const wl = r => [Number(r.stats.W), Number(r.stats.L)];
      // (The NBA's table has a PTS too, half a game a win: by the sport, not the columns.)
      if (BY_RECORD.has(LEAGUES[league]?.sport) && ordered.every(r => wl(r).every(Number.isFinite)) && ordered.some(r => wl(r)[0] + wl(r)[1] === 0)) ordered = byShare(ordered);
      // A European place ESPN marks apart from the table's top places (Jay 11-30: LaLiga's Villarreal
      // 10th in blue, the cup's place): not a zone of the table, its bar left off.
      if (LEAGUES[league]?.sport === 'soccer') {
        let gap = false;
        ordered = ordered.map(r => {
          if (!r.note) return (gap = true), r;
          return gap && !/releg|play-?off|降級/i.test(r.note) ? { ...r, note: '', color: '' } : r;
        });
      }
      // A championship's rounds (F1's: a column a weekend, its points, blank until counted).
      const rounds = (node.standings.entries[0]?.stats || []).filter(x => /^[A-Z]{3}$/.test(x.abbreviation || '') && /grand prix/i.test(x.displayName || '')).map(x => ({ key: x.abbreviation, name: x.displayName }));
      // A division's league (MLB's: 美聯東區 in 美國聯盟), each row's playoff
      // seed kept: the league's seeds read across its divisions (playoffs.mjs).
      const under = parent?.name && parent.children?.length > 1 && parent !== data ? { parent: parent.name } : {};
      if (under.parent) ordered.forEach(r => (r.seed = seeds[rows.indexOf(r)] || null));
      groups.push({ name: groupZh(node.name || node.displayName || '', detectLocale()), en: node.name || node.displayName || '', rows: ordered, ...under, ...(rounds.length ? { rounds } : {}) });
    }
    for (const child of node?.children || []) walk(child, node);
  };
  walk(data);
  return tierZones(groups);
}
// A zone's bar colour, by what it is: ESPN's own run together (Europa
// League and the Conference League both #B2BFD0) and are sometimes broken
// ("##B5E7CE"). Each of Europe's three cups its own colour (green, blue,
// purple; a qualifying round of one a paler shade), a way out red.
const ZONE_COLORS = [
  [/round of 16|\bqfs?\b|quarter-?final/i, '#81D6AC'],
  [/play-?offs?.*\bunseeded/i, '#6CA6F0'],
  [/play-?offs?.*\bseeded/i, '#B5E7CE'],
  [/champions league qualif/i, '#B5E7CE'],
  [/champions league/i, '#81D6AC'],
  [/europa league qualif/i, '#A9C8F5'],
  [/europa league/i, '#6CA6F0'],
  [/conference league qualif/i, '#C9B5F2'],
  [/conference league/i, '#A88BEB'],
  [/relegation or|relegation play/i, '#FEB4B5'],
  [/relegat|eliminat/i, '#FF7F84'],
  [/promotion play/i, '#B5E7CE'],
  [/promotion/i, '#81D6AC']
];
export function zoneColor(note, color) {
  const own = ZONE_COLORS.find(([re]) => re.test(note || ''))?.[1];
  if (own) return own;
  const c = String(color || '').replace(/^#+/, '');
  return /^[0-9a-f]{3,8}$/i.test(c) ? `#${c}` : '';
}
// A competition's zones said once for all its tiers (the Nations League's:
// only group A1's rows carry them, each place's for every tier at once, "A:
// Qualifies for QFs; B-D: Promotion"): each group's place gets the part for
// its own tier (Group B3's first: Promotion), the colour with it; a place
// with no part for its tier, none.
export function tierZones(groups) {
  const tier = g => /^Group ([A-D])\d/i.exec(g.en || '')?.[1]?.toUpperCase() || '';
  if (!groups.length || !groups.every(tier)) return groups;
  const byPlace = [];
  for (const g of groups) g.rows.forEach((r, i) => r.note && !byPlace[i] && (byPlace[i] = { note: r.note, color: r.color }));
  if (!byPlace.some(x => x && /\b[A-D](\s*[-,]\s*[A-D])*\s*:/.test(x.note))) return groups;
  const partFor = (note, t) => {
    for (const part of note.split(';')) {
      const m = /^\s*([A-D](?:\s*[-,]\s*[A-D])*)\s*:\s*(.+?)\s*$/i.exec(part);
      if (!m) continue;
      const letters = m[1].toUpperCase();
      const range = /([A-D])\s*-\s*([A-D])/.exec(letters);
      const has = range ? t >= range[1] && t <= range[2] : letters.split(/\s*,\s*/).includes(t);
      if (has) return m[2];
    }
    return '';
  };
  return Object.assign(
    groups.map(g => ({
      ...g,
      rows: g.rows.map((r, i) => {
        const z = byPlace[i];
        const note = z ? partFor(z.note, tier(g)) : '';
        return { ...r, note, color: note ? zoneColor(note, z.color) : '' };
      })
    })),
    { year: groups.year }
  );
}
// A league's tables this season. The array carries the season's year.
// `season`: a past season's (its year as ESPN numbers it), kept a day.
// The regular season's table: ESPN's default counts pre-season games in
// (the NBA's in October: Toronto 0-1 before a real game).
// MLB's by division (Jay, 2026-10-23: its league-wide list, in playoff-seed
// order with the games behind counted from the first seed, read 光芒,
// 守護者, 太空人 81-81, then 洋基 93-68 4.5 back): as MLB and ESPN show it.
const BY_DIVISION = new Set(['mlb']);
const standingsUrl = (league, season = null) => {
  const l = LEAGUES[league];
  const query = [['baseball', 'basketball'].includes(l.sport) ? 'seasontype=2' : '', BY_DIVISION.has(league) ? 'level=3' : '', season ? `season=${season}` : ''].filter(Boolean).join('&');
  return `${STANDINGS}/${l.espn}/standings${query ? `?${query}` : ''}`;
};
const standingsOf = (data, league) => {
  const groups = withGaps(parseStandings(data, league), LEAGUES[league].sport);
  groups.year = data?.season?.year ?? data?.children?.[0]?.standings?.season?.year ?? null;
  return groups;
};
export async function standings(league, { season = null } = {}) {
  if (LEAGUES[league].asia) return asiaStandings(league, season);
  // (On its own: a batch with the playoffs' game days waited on the slowest.)
  const data = await getJson(standingsUrl(league, season), { ttl: season ? 86_400_000 : 10 * 60_000, alone: true });
  return season ? standingsOf(data, league) : withLatest(league, data);
}

// ---- Records the moment a game ends -------------------------------------------------
//
// ESPN's records and tables catch up with a final minutes after it (Jay,
// 2026-10-21: every result reflects at once). A team's schedule has each
// regular-season game's result as soon as it's over: a record counting fewer
// games than it has finished is counted again from it.

// ESPN's table trails a final by minutes: only a game begun in the last 5 hours (two and more
// after a long game's end) can still be missing from it. (With 12, each opening until the evening
// read the whole season of every side of a night's slate, 20 NBA teams and 459 KB before 首頁
// lifted, for tables long caught up, 12-23.)
export const CATCH_UP_MS = 5 * 3_600_000;
export const justOver = (e, now = Date.now()) => e?.status?.state === 'post' && now - Date.parse(e.start) < CATCH_UP_MS;
// The games a league's table doesn't count, on ESPN's regular-season list all the same: the NBA
// Cup's final (the Spurs' 32 games read as 25-7 where the table had 25-6, 12-23).
const UNCOUNTED = new Set(['commissioners-cup']);
// A team's finished regular-season games in its schedule: { w, l, n }.
export function tallyOf(sched, teamId) {
  let w = 0;
  let n = 0;
  for (const ev of sched?.events || []) {
    const comp = ev.competitions?.[0];
    if (!comp?.status?.type?.completed || UNCOUNTED.has(comp.type?.slug)) continue;
    const me = (comp.competitors || []).find(c => String(c.team?.id ?? c.id) === String(teamId));
    if (!me) continue;
    n++;
    if (me.winner) w++;
  }
  return { w, l: n - w, n };
}
// Whether a schedule has the game over.
export const overIn = (sched, gameId) => (sched?.events || []).some(ev => String(ev.id) === String(gameId) && ev.competitions?.[0]?.status?.type?.completed === true);
// A team's finished regular-season games this season: { w, l, n }. With `after`, the game it has
// just played: the phone's copy of its schedule answers if it has that game over (read since,
// it counts every game up to it, and no side plays again in the hours a table trails). Each
// reopen until the evening read the same seasons again, a second and more before 首頁, 12-23.
export async function regularTally(league, teamId, after = null) {
  const espn = LEAGUES[league]?.espn;
  if (!espn || !teamId) return null;
  const url = `${SITE}/${espn}/teams/${encodeURIComponent(teamId)}/schedule?seasontype=2`;
  const kept = after == null ? null : (await peekJson(url).catch(() => null))?.data;
  const sched = kept && overIn(kept, after) ? kept : await getJson(url, { ttl: 60_000 });
  if (Number(sched?.requestedSeason?.type) !== 2) return null;
  return tallyOf(sched, teamId);
}
// A "W-L" record caught up with the tally when it counts fewer games.
export function caughtUp(rec, t) {
  const m = /^(\d+)-(\d+)$/.exec(rec || '');
  if (!m || !t || !(t.n > Number(m[1]) + Number(m[2]))) return rec;
  return `${t.w}-${t.l}`;
}
// The table with the sides of games just over put up to date: only theirs
// asked (today's finals, a handful), never every team's.
async function withLatest(league, data) {
  const sport = LEAGUES[league]?.sport;
  const parsed = parseStandings(data, league);
  const year = data?.season?.year ?? data?.children?.[0]?.standings?.season?.year ?? null;
  if (BY_RECORD.has(sport)) {
    const recent = (await scoreboard(league).catch(() => [])).filter(e => e.kind === 'match' && justOver(e));
    // (Each side's last game of them: a doubleheader's second.)
    const last = {};
    for (const e of recent.sort((a, b) => a.start.localeCompare(b.start))) for (const x of [e.home, e.away]) if (x?.id) last[String(x.id)] = e.id;
    const rowIds = parsed.flatMap(g => g.rows.map(r => r.id)).filter(id => id in last);
    const tallies = Object.fromEntries(await Promise.all(rowIds.map(id => regularTally(league, id, last[id]).then(t => [id, t], () => [id, null]))));
    for (const g of parsed) {
      let moved = false;
      g.rows = g.rows.map(r => {
        const t = tallies[r.id];
        const [w, l] = [Number(r.stats.W), Number(r.stats.L)];
        if (!t || !Number.isFinite(w) || !Number.isFinite(l) || !(t.n > w + l)) return r;
        moved = true;
        const pct = t.n ? t.w / t.n : 0;
        return { ...r, stats: { ...r.stats, W: String(t.w), L: String(t.l), PCT: pct === 1 ? '1.000' : pct.toFixed(3).replace(/^0/, '') } };
      });
      // Its place by the new record, and the games behind counted again from the top.
      if (moved) g.rows = byShare(g.rows).map(r => ({ ...r, stats: { ...r.stats, GB: '' } }));
    }
  }
  const groups = withGaps(parsed, sport);
  groups.year = year;
  return groups;
}
// The table as this phone last read it (any age), or null: shown at once
// while the fresh one is read (a tap on 排名 waited seconds for it, 2026-10-15).
export async function savedStandings(league) {
  if (LEAGUES[league].asia) return null;
  const saved = await peekJson(standingsUrl(league)).catch(() => null);
  return saved?.data ? standingsOf(saved.data, league) : null;
}
// CPBL's tables: the league's own (Shared-Data's nightly copy: the half on
// now, the other half, the year), with the games finished since it was
// built put in (a night's games before midnight). Only this season's.
export const cpblPack = async () => packJson('sports/cpbl/standings.json', { ttl: 30 * 60_000 });
// A league of its own site's (TPBL, 11-29: no 排名 at all, every other league has one): its table
// counted from its season's finished games: won, lost, percentage, games behind, the run it's on.
export function gamesTable(events, lang = 'zh') {
  const rows = new Map();
  let done = (events || []).filter(e => e.status?.state === 'post' && !e.status.void && !e.playoff).sort((a, b) => a.start.localeCompare(b.start));
  // (This season's only: the games after the summer's break, two months and more without one.)
  for (let i = done.length - 1; i > 0; i--) if (Date.parse(done[i].start) - Date.parse(done[i - 1].start) > 60 * 86_400_000) {
    done = done.slice(i);
    break;
  }
  for (const e of done) {
    const [h, a] = [Number(e.home?.score), Number(e.away?.score)];
    if (!Number.isFinite(h) || !Number.isFinite(a) || h === a) continue;
    for (const [x, mine, theirs] of [[e.home, h, a], [e.away, a, h]]) {
      const r = rows.get(x.id) || rows.set(x.id, { side: x, w: 0, l: 0, run: [] }).get(x.id);
      r[mine > theirs ? 'w' : 'l']++;
      r.run.push(mine > theirs ? 'W' : 'L');
    }
  }
  const list = [...rows.values()].sort((x, y) => y.w / (y.w + y.l || 1) - x.w / (x.w + x.l || 1) || y.w - x.w);
  if (!list.length) return [];
  const top = list[0];
  const streak = run => {
    const last = run.at(-1);
    let n = 0;
    for (let i = run.length - 1; i >= 0 && run[i] === last; i--) n++;
    return last ? `${last}${n}` : '';
  };
  return [{ name: '', rows: list.map(r => ({ id: String(r.side.id), name: r.side.name, short: r.side.short, en: r.side.en, logo: r.side.logo, note: '', color: '', stats: { GP: String(r.w + r.l), W: String(r.w), L: String(r.l), PCT: pctText(r.w, r.l), GB: gbText(top, r), STRK: streak(r.run) } })) }];
}
export async function asiaStandings(league, season = null) {
  if (league !== 'cpbl') return gamesTable(await asiaEvents(league, 6).catch(() => []), detectLocale());
  const [pack, events] = await Promise.all([cpblPack(), asiaEvents(league).catch(() => [])]);
  if (season && pack?.year && season !== pack.year) return [];
  return cpblTable(pack, events, detectLocale());
}
const HALF = { first: ['上半季', 'First half'], second: ['下半季', 'Second half'], year: ['全年', 'Full season'] };
export function cpblTable(pack, events = [], lang = 'zh') {
  const tables = pack?.tables?.length ? pack.tables : [];
  if (!tables.length) return [];
  const play = LEAGUES.cpbl?.play || 'cpbl';
  const built = Date.parse(pack.built) || 0;
  // The games since it was built, in the half on now and the year: none
  // once each side's 60 of the half are in.
  const now = tables.find(t => t.key === pack.half) || tables[0];
  const halfOver = now.rows.every(r => r.gp >= 60);
  // (Never a play-off game: the season's table is the regular season's.)
  const later = halfOver ? [] : events.filter(e => e.status?.state === 'post' && !e.status.void && !e.playoff && Date.parse(e.start) + 3 * 3_600_000 > built);
  const groups = tables.map(t => {
    const rows = t.rows.map(r => ({ ...r }));
    if (t === now || t.key === 'year') {
      const byId = new Map(rows.map(r => [r.en, r]));
      for (const e of later) {
        const [h, a] = [Number(e.home?.score), Number(e.away?.score)];
        const [hr, ar] = [byId.get(e.home?.id), byId.get(e.away?.id)];
        if (!hr || !ar || !Number.isFinite(h) || !Number.isFinite(a)) continue;
        for (const [r, mine, theirs] of [[hr, h, a], [ar, a, h]]) {
          r.gp++;
          if (mine === theirs) r.t++;
          else r[mine > theirs ? 'w' : 'l']++;
          r.streak = '';
          r.last10 = '';
        }
      }
      if (later.length) rows.sort((x, y) => y.w / (y.w + y.l || 1) - x.w / (x.w + x.l || 1) || y.w - x.w);
    }
    const top = rows[0];
    const [zhName, enName] = HALF[t.key] || [t.title, t.title];
    return {
      name: lang === 'en' ? `${enName} ${pack.year || ''}`.trim() : `${pack.year ? `${pack.year} ` : ''}${zhName}`,
      rows: rows.map(r => {
        const zh = teamNameZh(play, r.en, 'baseball');
        return {
          id: r.en,
          name: lang === 'en' ? r.en : zh?.full || r.zh,
          short: lang === 'en' ? r.en : zh?.short || r.zh,
          en: r.en,
          logo: teamBadge(play, r.en),
          note: '',
          color: '',
          stats: { GP: String(r.gp), W: String(r.w), L: String(r.l), ...(r.t ? { T: String(r.t) } : {}), PCT: pctText(r.w, r.l), GB: gbText(top, r), STRK: r.streak || '', L10: r.last10 || '' }
        };
      })
    };
  });
  groups.year = pack.year || null;
  return groups;
}
// Which columns a table shows, by sport (only those present).
export const STANDING_COLUMNS = {
  soccer: ['GP', 'W', 'D', 'L', 'GD', 'P', 'GAP'],
  baseball: ['W', 'L', 'PCT', 'GB', 'STRK'],
  basketball: ['W', 'L', 'PCT', 'GB', 'STRK'],
  football: ['W', 'L', 'T', 'PCT', 'DIFF', 'STRK'],
  racing: ['W', 'POD', 'PTS', 'GAP']
};
// The columns that matter most on a narrow screen.
export const COMPACT_COLUMNS = {
  soccer: ['GP', 'GD', 'P', 'GAP'],
  baseball: ['W', 'L', 'PCT', 'GB'],
  basketball: ['W', 'L', 'PCT', 'GB'],
  football: ['W', 'L', 'PCT'],
  racing: ['PTS', 'GAP']
};

// The gap to the top of each table: points behind the leader (soccer,
// racing) as GAP, and games behind (GB) where the feed leaves it out for a
// win-loss table. The leader shows "-".
const num = v => {
  const n = parseFloat(String(v ?? '').replace(/[^\d.-]/g, ''));
  return Number.isFinite(n) ? n : null;
};
export function withGaps(groups, sport) {
  const pointsKey = { soccer: 'P', racing: 'PTS' }[sport];
  return (groups || []).map(g => {
    const rows = g.rows;
    if (!rows.length) return g;
    if (pointsKey) {
      const top = num(rows[0].stats[pointsKey]);
      if (top == null) return g;
      return { ...g, rows: rows.map((r, i) => ({ ...r, stats: { ...r.stats, GAP: i === 0 ? '-' : num(r.stats[pointsKey]) == null ? '' : String(Math.round((top - num(r.stats[pointsKey])) * 10) / 10) } })) };
    }
    if (['baseball', 'basketball'].includes(sport) && rows.some(r => r.stats.GB == null || r.stats.GB === '')) {
      const w0 = num(rows[0].stats.W);
      const l0 = num(rows[0].stats.L);
      if (w0 == null || l0 == null) return g;
      return {
        ...g,
        rows: rows.map(r => ({ ...r, stats: { ...r.stats, GB: gbText({ w: w0, l: l0 }, { w: num(r.stats.W) ?? NaN, l: num(r.stats.L) ?? NaN }) } }))
      };
    }
    return g;
  });
}

// ---- Teams, schedules, rosters, players -------------------------------------------

export function parseTeam(data) {
  const t = data?.team || {};
  return {
    id: String(t.id ?? ''),
    name: t.displayName || '',
    short: t.shortDisplayName || t.abbreviation || '',
    // ESPN's English short name ("Man City"), kept once the Chinese one is in (a story's headline names it).
    enShort: t.shortDisplayName || '',
    abbr: t.abbreviation || '',
    logo: logoOf(t),
    color: t.color ? `#${t.color}` : null,
    alt: t.alternateColor ? `#${t.alternateColor}` : null,
    record: t.record?.items?.[0]?.summary || '',
    standing: t.standingSummary || '',
    // A club's own league (a soccer club opened from a cup plays in it): its roster is that league's.
    home: t.defaultLeague?.slug || '',
    next: (t.nextEvent || []).map(e => ({ id: String(e.id), name: e.name, short: e.shortName, start: e.date }))
  };
}
// A soccer club is read across all its competitions (ESPN's "all"): its
// record and place in its own league, whichever cup it was opened from.
const clubPath = league => (LEAGUES[league].espn.startsWith('soccer/') ? 'soccer/all' : LEAGUES[league].espn);
export async function team(league, id) {
  return localSide(league, parseTeam(await getJson(`${SITE}/${clubPath(league)}/teams/${encodeURIComponent(id)}`, { ttl: 10 * 60_000 })));
}
// Orbit Sports' league for an ESPN path ("soccer/eng.1" → epl).
const BY_PATH = Object.fromEntries(Object.entries(LEAGUES).filter(([, l]) => l.espn).map(([k, l]) => [l.espn, k]));
// A club's home league: { key, name }: key when it's one of ours (a Nations
// League player at Arsenal: epl), else null with the league's own name
// (Omonia Aradippou: "Cypriot First Division", not ours). A league's own
// clubs are its own; a cup's (a national side's player's club) asked of
// ESPN (the team's defaultLeague).
// (A league's club too, its guest in a friendly: Brøndby opened from New England's preseason game,
// Jay 12-19. Another country's own league only ("den.1"): never a cup ESPN files a club under.)
export async function homeLeague(league, id) {
  const soccer = (LEAGUES[league]?.espn || '').startsWith('soccer/');
  if (!LEAGUES[league]?.cup && !soccer) return { key: league, name: '' };
  const sport = (LEAGUES[league].espn || '').split('/')[0];
  const data = await getJson(`${SITE}/${clubPath(league)}/teams/${encodeURIComponent(id)}`, { ttl: 24 * 3_600_000 }).catch(() => null);
  const home = data?.team?.defaultLeague;
  const key = home?.slug ? BY_PATH[`${sport}/${home.slug}`] || null : null;
  if (!LEAGUES[league].cup && (key || !/^[a-z]{3}\.\d$/.test(home?.slug || ''))) return { key: league, name: '' };
  return { key, name: home?.name || '', short: home?.shortName || '', slug: home?.slug || '', logo: home?.logos?.[0]?.href || '' };
}
// A footballer's own league: ESPN's search places a player by the last
// competition they played in (a Nations League in an international break,
// Haaland "of" it), so one found in a cup is placed in their club's league
// when that's one of ours; a player whose club isn't ours stays where found.
export async function playerHome(league, id) {
  if (!LEAGUES[league]?.cup || !LEAGUES[league].espn?.startsWith('soccer/')) return league;
  const a = await athlete(league, id);
  if (!a.teamId) return league;
  const { key } = await homeLeague(league, a.teamId);
  if (key && key !== league) return key;
  // A club of another league (Pavlidis at Benfica, found in the Nations
  // League): its European cup, when it has one this season.
  if (!key) {
    const cup = (await europeanClubs().catch(() => new Map())).get(String(a.teamId));
    if (cup && cup !== league) return cup;
  }
  return league;
}
// A club followed where it was found in a national sides' competition (Barcelona under the Nations League,
// a friend's 追蹤 11-26: "歐國聯" on its card and the 歐國聯 followed with it): its own league when it's one
// of ours, else the European cup it plays in; a national side (its home league that same competition) stays.
const NATIONAL = new Set(['nationsleague', 'worldcup']);
// And a club followed under a European cup only because its own league wasn't ours then (Barcelona,
// Real Madrid in 歐冠 before LaLiga was added, 11-26): its league now.
const EURO = new Set(['ucl', 'uel', 'uecl']);
export const LATE_HOMES = new Set(['laliga']);
export async function clubHome(league, id, { home = homeLeague, cups = europeanClubs } = {}) {
  if (EURO.has(league)) {
    const { key } = await home(league, id).catch(() => ({ key: null }));
    return key && LATE_HOMES.has(key) ? key : league;
  }
  if (!NATIONAL.has(league)) return league;
  const { key, name } = await home(league, id).catch(() => ({ key: null, name: '' }));
  if (key && key !== league) return key;
  if (key === league || /nations|world cup|qualif|friendl/i.test(name || '')) return league;
  return (await cups().catch(() => new Map())).get(String(id)) || league;
}
// The clubs in each European cup this season: a club's id → 'ucl' | 'uel'
// | 'uecl' (the highest it plays in). Kept a day: a cup's clubs are set
// before its league phase.
const EURO_CUPS = ['uecl', 'uel', 'ucl'];
export async function europeanClubs() {
  const lists = await Promise.all(EURO_CUPS.map(k => getJson(`${SITE}/${LEAGUES[k].espn}/teams`, { ttl: 24 * 3_600_000 }).then(d => [k, d], () => [k, null])));
  if (lists.every(([, d]) => !d)) throw new Error('European cups unread');
  const out = new Map();
  for (const [k, d] of lists) for (const t of d?.sports?.[0]?.leagues?.[0]?.teams || []) if (t.team?.id) out.set(String(t.team.id), k);
  return out;
}
// A footballer's club id, from any soccer league's path (their own league's slug).
export async function clubOfPlayer(slug, id) {
  const data = await getJson(`${COMMON}/soccer/${slug}/athletes/${encodeURIComponent(id)}`, { ttl: 60 * 60_000 });
  return parseAthlete(data).teamId || null;
}
export function parseSchedule(data, league) {
  const sport = (LEAGUES[league]?.espn || '').split('/')[0];
  return (data?.events || []).map(e => {
    const comp = e.competitions?.[0];
    // Each game in its own competition (a club's cup and European games too);
    // one Orbit Sports doesn't have (a friendly) stays under the club's league, named, never sold.
    const own = e.league?.slug ? BY_PATH[`${sport}/${e.league.slug}`] : league;
    const lg = own || league;
    const home = withLogo(lg, parseSide(comp?.competitors?.find(c => c.homeAway === 'home')));
    const away = withLogo(lg, parseSide(comp?.competitors?.find(c => c.homeAway === 'away')));
    return { id: String(e.id), league: lg, kind: 'match', name: e.name, short: e.shortName, ...startOf(e.date, comp), ...kitEspn.nflWeek?.(e, lg), status: overByRule(parseStatus(comp?.status), away, home, lg), home, away, venue: comp?.venue?.fullName || '', note: comp?.notes?.[0]?.headline || '',
      // Its stage, round and series as a day's board has them (kit sports-espn.mjs): an NBA Cup game marked
      // in a team's 賽程 and on the game opened from it, as from 賽事 (Jay 11-26: "unify it").
      stage: stageFrom({ seasonType: Number(e.seasonType?.type ?? e.season?.type) || 0, seasonSlug: e.season?.slug || '', typeAbbr: comp?.type?.abbreviation, note: comp?.notes?.[0]?.headline || '', name: e.name, cup: LEAGUES[lg]?.cup }),
      series: parseSeries(comp?.series, comp),
      round: knockoutRound(e, comp, lg),
      ...(e.season?.year ? { seasonYear: Number(e.season.year), seasonName: e.season.displayName || '' } : {}), ...(own ? {} : { other: e.league?.name || e.league?.abbreviation || '', otherSlug: e.league?.slug || '' }), ...(isFriendly(e) ? { friendly: true } : {}) };
  });
}
// Where a team's games to come cross into its league's next season (Jay
// 2026-11-01: Miami's list ran from Decision Day 11/8 straight into 2/20,
// "is this cross season?"): the first of the club's own league's games in a
// later season than its first one to come. → { at, name: '2027' | '2026-27' }
// or null. (A cup's or a friendly's season never counts: a cup can name another year.)
export function seasonBreak(games, league) {
  const own = games.filter(g => g.league === league && g.seasonYear);
  if (!own.length) return null;
  const first = own[0].seasonYear;
  const next = own.find(g => g.seasonYear > first);
  if (!next) return null;
  const name = (String(next.seasonName).match(/\d{4}(?:[-/]\d{2,4})?/) || [String(next.seasonYear)])[0].replace('/', '-');
  return { at: games.indexOf(next), name };
}
// A side's n-th game to come in its league (the standings' soonest day, 最快 12/20; a round's day,
// 第 17 輪（12/20）): a football club's list holds its cups' and friendlies' games too, never counted.
export function nthGameAhead(games, league, n) {
  const soccer = LEAGUES[league]?.sport === 'soccer';
  return (games || []).filter(e => e.status?.state !== 'post' && !e.status?.void && (!soccer || (e.league === league && !e.other)))[n - 1] || null;
}
// A team's games to come a page at a time (Jay 12-13: an NBA side's list stopped at 1/9, its 15th
// game, where a Premier League club's ran to March): the first `shown`, and how many the next tap
// adds (0: none left). Never a cut with nothing after it.
export const AHEAD_STEP = 15;
export function aheadPage(games, shown = AHEAD_STEP, step = AHEAD_STEP) {
  return { rows: games.slice(0, shown), more: Math.max(0, Math.min(step, games.length - shown)) };
}
// A team's season: its results and the games to come. A soccer club's across
// all its competitions: ESPN gives the results, and the fixtures on their own.
export async function teamSchedule(league, id) {
  const base = `${SITE}/${clubPath(league)}/teams/${encodeURIComponent(id)}/schedule`;
  if (clubPath(league) !== 'soccer/all') {
    // In the playoffs ESPN gives only the playoff games: the regular season
    // before them too, over by then (kept a day: an MLB team's is 2.8 MB).
    const data = await getJson(base, { ttl: 3 * 60_000 });
    const earlier = data?.requestedSeason?.type === 3 ? await getJson(`${base}?seasontype=2`, { ttl: 24 * 3_600_000 }).catch(() => null) : null;
    const seen = new Set();
    const games = [...parseSchedule(earlier, league), ...parseSchedule(data, league)].filter(e => !seen.has(e.id) && seen.add(e.id)).map(freshGame);
    if (league === 'mlb') await loadPostseason(games);
    return (league === 'mlb' ? byMlbPostseason(games) : games).sort((a, b) => a.start.localeCompare(b.start));
  }
  const [first, next] = await Promise.all([getJson(base, { ttl: 10 * 60_000 }), getJson(`${base}?fixture=true`, { ttl: 10 * 60_000 }).catch(() => null)]);
  // (An MLS club's, end of October 2026: ESPN's list without a season came
  // back empty, its fixtures already next season's; the season it names
  // asked for by year has every game, its last two to come too.)
  const done = !first?.events?.length && first?.season?.year ? (await getJson(`${base}?season=${first.season.year}`, { ttl: 10 * 60_000 }).catch(() => null)) || first : first;
  const seen = new Set();
  return [...parseSchedule(done, league), ...parseSchedule(next, league)].filter(e => !seen.has(e.id) && seen.add(e.id)).map(freshGame).sort((a, b) => a.start.localeCompare(b.start));
}
// A team's games, whatever its league's source: ESPN's own list, else the league's season filtered to
// it (TPBL, CPBL: their own sites), `months` more each way (Jay 12-14: TPBL's 冠軍最快第 23 場 said
// no day, the Kings' 23rd game two months out, past the season read for the home page).
export async function gamesOf(league, id, months = 0) {
  if (hasTeams(league)) return teamSchedule(league, id);
  const all = LEAGUES[league]?.asia ? await asiaEvents(league, months) : await seasonEvents(league);
  return all.filter(e => e.home?.id === String(id) || e.away?.id === String(id)).sort((a, b) => a.start.localeCompare(b.start));
}
// A national side's ESPN id by its name (a player's career's: 「Norway」, 「USA」,
// 「Türkiye」), from ESPN's list of national sides, read once a week; null
// when not found.
const sideKey = s => String(s || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\band\b/g, '').replace(/[^a-z]/g, '');
const SIDE_ALIAS = { usa: 'unitedstates', ireland: 'republicofireland', drcongo: 'congodr', korearepublic: 'southkorea', cotedivoire: 'ivorycoast', capeverdeislands: 'capeverde', kyrgyzstan: 'kyrgyzrepublic', turkey: 'turkiye', chinapr: 'china' };
let nationalSides = null;
export async function nationalSideId(name) {
  nationalSides ??= getJson(`${SITE}/soccer/fifa.friendly/teams?limit=300`, { ttl: 7 * 86_400_000 })
    .then(d => new Map((d?.sports?.[0]?.leagues?.[0]?.teams || []).map(x => [sideKey(x.team?.displayName), String(x.team?.id ?? '')])))
    .catch(() => ((nationalSides = null), new Map()));
  const k = sideKey(name);
  return (await nationalSides).get(SIDE_ALIAS[k] || k) || null;
}
// A national side's games (Nations League, qualifiers, friendlies: ESPN's
// across all its competitions, the Nations League's as ours, the rest
// named), by its name; [] when it isn't found.
export async function nationalGames(name) {
  const id = await nationalSideId(name);
  return id ? teamSchedule('nationsleague', id) : [];
}
export function parseRoster(data) {
  const groups = Array.isArray(data?.athletes?.[0]?.items) ? data.athletes : [{ position: '', items: data?.athletes || [] }];
  return groups.map(g => ({
    name: g.position || '',
    players: (g.items || []).map(a => ({ id: String(a.id), name: a.displayName || a.fullName, jersey: a.jersey || '', pos: a.position?.abbreviation || '', age: a.age || null, headshot: freshHeadshot(a.headshot?.href) || null, injured: Boolean(a.injuries?.length) }))
  }));
}
// The squad: a soccer club's from its own league (`home`, the team's
// defaultLeague: a cup's list can be last season's).
// A team's players hurt now, from its roster: ESPN's game page leaves some
// out (LeBron James, out for rest, missing from a game's list while his own
// page says day-to-day). Read through the proxy, never the nightly copy
// (`enable=injuries` keeps it off the mirror): injuries change on game day.
export function parseRosterInjuries(data) {
  return (data?.athletes || [])
    .flatMap(x => (Array.isArray(x?.items) ? x.items : [x]))
    .filter(a => a?.injuries?.length)
    .map(a => ({ id: String(a.id ?? ''), headshot: freshHeadshot(a.headshot?.href) || null, name: a.displayName || a.fullName || '', jersey: a.jersey || '', status: a.injuries[0].status || a.injuries[0].type?.description || '', detail: '' }));
}
export async function teamInjuries(league, id) {
  return parseRosterInjuries(await getJson(`${SITE}/${LEAGUES[league].espn}/teams/${encodeURIComponent(id)}/roster?enable=injuries`, { ttl: 10 * 60_000, trim: 'espn-roster' }));
}
// A game's injuries ([{ team, list }]) with each team's own (byTeam: { id:
// list }) added: everyone on either, the game page's word first.
export function mergeInjuries(injuries = [], byTeam = {}) {
  const out = injuries.map(t => ({ ...t, list: [...t.list] }));
  for (const [team, list] of Object.entries(byTeam)) {
    let t = out.find(x => x.team === team);
    if (!t) out.push((t = { team, list: [] }));
    for (const x of list || []) {
      const i = t.list.findIndex(y => (x.id && y.id === x.id) || y.name === x.name);
      if (i < 0) t.list.push(x);
      // (The why and when back from the league's report where the game's page leaves them out.)
      else t.list[i] = { ...t.list[i], what: t.list[i].what || x.what || '', jersey: t.list[i].jersey || x.jersey || '', back: t.list[i].back || x.back || '', comment: t.list[i].comment || x.comment || '' };
    }
  }
  return out;
}
// The injured who have played this game left off (the owner, 2026-10-16:
// Durant listed day-to-day, a rest, on the court): ESPN's list catches up
// only later. Played: a box score row with his numbers and no DNP, or a
// soccer starter or sub who came on.
export function withoutPlayed(injuries = [], data) {
  const played = playedIds(data);
  return played.size ? injuries.map(t => ({ ...t, list: t.list.filter(x => !played.has(x.id)) })) : injuries;
}
// A game over a day and more ago: who was out of it hurt, from its page's injury report (kept
// as first read once it was over, so its list can be later than the game): only those reported
// out before it began (a report dated by the game's day; one after it is a later injury) who
// then didn't play it. Never the teams' rosters, which are today's.
export function pastInjuries(injuries = [], data, start) {
  const by = Date.parse(start) + 12 * 3_600_000;
  if (!Number.isFinite(by)) return [];
  return withoutPlayed(injuries, data).map(t => ({ ...t, list: t.list.filter(x => Date.parse(x.date) <= by) }));
}
// Whether a game is of the season its league is in now (its first game on or after the
// league's first day the app keeps, `bounds`): its table and season leaders are this season's
// as they stand. A game of an earlier season (one opened from 近期交手) has neither.
export function thisSeason(e, bounds) {
  const b = bounds?.(e?.league);
  if (!b?.from || !e?.start) return false;
  return new Date(Date.parse(e.start) + 8 * 3_600_000).toISOString().slice(0, 10) >= b.from;
}
// The ids of everyone who has played this game (as above).
function playedIds(data) {
  const played = new Set();
  for (const t of data?.players || []) for (const tb of t.tables || []) for (const r of tb.rows || []) if (r.id && !r.dnp && (r.on || (r.stats || []).some(v => v && v !== '0' && v !== '--' && v !== '0-0'))) played.add(r.id);
  for (const r of data?.rosters || []) for (const p of r.players || []) if (p.id && p.played) played.add(p.id);
  return played;
}
// A basketball side's players with their per-game averages (時間, 得分, 籃板,
// 助攻), in the season ESPN names (last season's until the new one's regular
// season starts), by points: 球員 before tip-off. One read per team, kept 6 h.
const AVERAGES = ['avgMinutes', 'avgPoints', 'avgRebounds', 'avgAssists'];
export function parseSeasonAverages(data) {
  const rows = (data?.results?.[0]?.leaders || [])
    .map(l => {
      const a = l?.athlete || {};
      const s = Object.fromEntries((l?.statistics || []).flatMap(c => c?.stats || []).map(x => [x.name, x.displayValue]));
      return { id: String(a.id ?? ''), name: a.shortName || a.displayName || '', full: a.displayName || '', headshot: freshHeadshot(a.headshot?.href) || null, pos: a.position?.abbreviation || '', stats: AVERAGES.map(k => s[k] ?? '') };
    })
    .filter(r => r.id && r.stats.some(v => v !== ''));
  const season = data?.requestedSeason;
  return rows.length ? { season: season?.displayName ? { name: season.displayName, type: season.type } : null, labels: ['MIN', 'PTS', 'REB', 'AST'], rows } : null;
}
export async function seasonAverages(league, id) {
  return parseSeasonAverages(await getJson(`${SITE}/${LEAGUES[league].espn}/teams/${encodeURIComponent(id)}/athletes/statistics`, { ttl: 6 * 3_600_000 }));
}
// A game to come's players: this season's roster, each with the numbers
// ESPN has (the team's list can still be last season's, its players gone:
// the owner, 2026-10-18, saw last year's roster before a new season's game).
// A player new to the team: his own from the league's list; none (a
// rookie): dashes. -> { season, labels, rows } | null
export function rosterAverages(avg, people, league = new Map()) {
  if (!people?.length) return avg;
  const mine = new Map((avg?.rows || []).map(r => [r.id, r]));
  const rows = people.map(p => {
    const id = String(p.id ?? '');
    const had = mine.get(id);
    const stats = had?.stats || league.get(id) || ['', '', '', ''];
    return { id, name: had?.name || p.short || String(p.name || '').replace(/^(\S)\S*\s+(?=\S)/, '$1. '), full: p.name || had?.full || '', headshot: p.headshot || had?.headshot || null, pos: p.pos || had?.pos || '', stats: stats.map(v => (v === '' ? '–' : v)) };
  });
  // Most minutes first; those without numbers last.
  const m = r => (r.stats[0] === '–' ? -1 : Number(r.stats[0]) || 0);
  rows.sort((a, b) => m(b) - m(a));
  return { season: avg?.season || null, labels: avg?.labels || ['MIN', 'PTS', 'REB', 'AST'], rows };
}
export async function leagueAverages(league) {
  const l = LEAGUES[league];
  if (l?.sport !== 'basketball' || !l.espn) return new Map();
  return athleteAverages(await athletePages(l));
}
// 數據領先 for a league and for a team (lib/leaders.mjs), the regular
// season's; each read kept 6 h (they change once a day).
// Football's from Core's file of every player's and club's season
// (lib/leaders.mjs), ESPN's two lists when it can't be read.
const LEADERS_TTL = 6 * 3_600_000;
const espnLeagueLeaders = l => getJson(leagueLeadersUrl('soccer', l.espn), { ttl: LEADERS_TTL, trim: 'espn-leaders' }).then(d => parseLeagueLeaders(d, 'soccer'));
// Basketball's and baseball's: every player's season (one list, MLB's two), ranked here.
// (A new NBA season under way and ESPN's list still last season's: this
// season's from its games so far, boxSeason.)
const athletePages = async l => {
  const pages = await Promise.all(athletesUrls(l.sport, l.espn).map(u => getJson(u, { ttl: LEADERS_TTL, trim: 'espn-athletes' })));
  const fresh = l.sport === 'basketball' ? await boxSeason(l, pages[0]).catch(() => null) : null;
  return fresh ? [fresh] : pages;
};
// This regular season's finished games (this month's page and last
// month's), their box scores added up; null when ESPN's list is this
// season's already, or the regular season isn't on (the summer: last
// season's is the one to show). The season from the league's scoreboard
// (the proxy's trim of the list keeps only the season it answers with).
async function boxSeason(l, page, now = Date.now()) {
  const cur = (await getJson(`${SITE}/${l.espn}/scoreboard`, { ttl: LIVE_TTL }))?.leagues?.[0]?.season;
  if (!cur?.year || !(Number(page?.requestedSeason?.year) < Number(cur.year)) || Number(cur.type?.type) !== 2) return null;
  const month = ms => new Date(ms).toISOString().slice(0, 7).replace('-', '');
  const first = month(Date.parse(cur.startDate) || 0);
  const at = new Date(now);
  const months = [...new Set([month(Date.UTC(at.getUTCFullYear(), at.getUTCMonth() - 1, 1)), month(now)])].filter(m => m >= first);
  const lists = await Promise.all(months.map(m => getJson(`${SITE}/${l.espn}/scoreboard?dates=${m}&limit=500`, { ttl: 10 * 60_000 })));
  const ids = lists
    .flatMap(d => d?.events || [])
    .filter(e => e?.status?.type?.state === 'post' && Number(e?.season?.type) === 2 && Number(e?.season?.year) === Number(cur.year))
    .map(e => e.id)
    .slice(-120);
  if (!ids.length) return null;
  const games = await Promise.all(ids.map(id => getJson(`${SITE}/${l.espn}/summary?event=${encodeURIComponent(id)}`, { ttl: LEADERS_TTL }).catch(() => null)));
  return boxSeasonPage(games, cur);
}
// Core's football file for a league (builders/football.js, twice a day), kept 6 h; null when there's none.
const footballOf = league => packJson(footballFile(league), { ttl: LEADERS_TTL }).catch(() => null);
export async function leagueLeaders(league) {
  const l = LEAGUES[league];
  // TPBL's from its own site (Core's /tpbl/stats.json), ranked as the NBA's (Jay 12-06).
  if (league === 'tpbl') return parseAthleteLeaders([tpblStatsPage(await getJson(TPBL_STATS, { ttl: LEADERS_TTL }))], 'basketball', league);
  if (!hasLeaders(l?.sport, l?.espn)) return null;
  if (l.sport === 'soccer') return parseFootball(await footballOf(league)) || espnLeagueLeaders(l);
  if (l.sport === 'racing') return f1Leaders(league);
  return parseAthleteLeaders(await athletePages(l), l.sport, league);
}
// F1's: every result this season (Jolpica, a hundred a page) and each pole,
// each driver matched to ESPN's table (to open him).
async function f1Leaders(league) {
  const opts = { ttl: LEADERS_TTL, trim: 'jolpica-results' };
  // (One after another: Jolpica allows four a second.)
  const table = standings(league).catch(() => []);
  const driversOf = async () => ((await table) || []).flatMap(g => g.rows || []).filter(r => r.athlete);
  // Core's copy first (builders/f1kept.js runF1Results, three times an hour): one small file, not six
  // of Jolpica's pages and their waits when it turns the proxy away (F1's 數據 still the slowest, Jay 12-06).
  const kept = await packJson(F1_RESULTS, { ttl: 20 * 60_000 }).catch(() => null);
  if (keptResults(kept)) return parseF1Leaders(kept.pages, kept.poles, await driversOf());
  // (A page turned away (Jolpica's four a second) asked again a little
  // later; still missing, nothing: a page lost was a whole stretch of races
  // gone, 分站冠軍 Antonelli 4 for 7, and kept so for hours.)
  // Jolpica turning the proxy away (its limit counts per address, and the
  // proxy's is shared): this phone asks it itself (it answers any page).
  const page = async url => {
    for (let k = 0; k < 2; k++) {
      try {
        const d = await getJson(url, opts);
        if (d?.MRData) return d;
      } catch {}
      await new Promise(r => setTimeout(r, 700 * (k + 1)));
    }
    const res = await fetch(url, { signal: AbortSignal.timeout(20_000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const d = await res.json();
    if (d?.MRData) return d;
    throw new Error('empty');
  };
  // The first page and the poles together, then the other pages together,
  // a quarter of a second apart (Jolpica's four a second): two waits, not
  // seven one after another (F1's 數據 was the slowest by far, Jay 2026-11-03).
  const [first, poles] = await Promise.all([page(f1ResultsUrl()), page(f1PolesUrl()).catch(() => null)]);
  const total = Number(first?.MRData?.total) || 0;
  const n = Math.min(10, Math.ceil(total / 100));
  const rest = await Promise.all(Array.from({ length: Math.max(0, n - 1) }, (_, k) => new Promise(r => setTimeout(r, 260 * k)).then(() => page(f1ResultsUrl((k + 1) * 100)))));
  return parseF1Leaders([first, ...rest], poles, await driversOf());
}
// Core's copy of the season's results (its pages as Jolpica's, trimmed), taken while under two hours old.
export const F1_RESULTS = 'sports/f1/results.json';
export const keptResults = (d, now = Date.now()) => Boolean(d?.pages?.[0]?.MRData && now - d.at < 2 * 3_600_000);
// A league's teams by their own numbers (lib/teamstats.mjs): basketball's
// and baseball's from ESPN, football's from Core's file. Kept 6 h.
export async function leagueTeamStats(league) {
  const l = LEAGUES[league];
  if (!l?.espn) return null;
  if (l.sport === 'soccer') return parseFootballTeams(await footballOf(league));
  if (l.sport !== 'basketball' && l.sport !== 'baseball') return null;
  return parseTeamStats(await getJson(teamStatsUrl(l.espn), { ttl: LEADERS_TTL, trim: 'espn-teams' }), l.sport);
}
// A team's place in each of its league's team stats: { data, ranks }, or null.
export async function teamStatRanks(league, id) {
  const data = await leagueTeamStats(league);
  if (!data) return null;
  const ranks = teamRanks(data, x => x.id === String(id));
  return ranks.length ? { data, ranks } : null;
}
export async function teamLeaders(league, id) {
  const l = LEAGUES[league];
  if (!hasLeaders(l?.sport, l?.espn) || l.sport === 'racing') return null;
  if (l.sport === 'soccer') {
    const own = parseFootball(await footballOf(league), { team: id });
    if (own) return own;
    // (No file: the team's own squad, every scorer in it; the league's top lists if that fails too.)
    const squad = await getJson(`${SITE}/${l.espn}/teams/${encodeURIComponent(id)}/roster`, { ttl: LEADERS_TTL, trim: 'espn-roster' }).then(teamFromRoster).catch(() => null);
    return squad || teamFromLeague(await espnLeagueLeaders(l).catch(() => null), id);
  }
  return parseTeamAthletes(await athletePages(l), l.sport, league, id);
}
// A run of the same result at the end of a list of results, oldest first: W5, L2 (a draw: D1).
export function streakOf(results) {
  const rs = results.filter(Boolean);
  const last = rs.at(-1);
  if (!last) return '';
  let n = 0;
  for (let i = rs.length - 1; i >= 0 && rs[i] === last; i--) n++;
  return `${last === 'T' ? 'D' : last}${n}`;
}
// A cup's clubs' badges where ESPN has none (TheSportsDB's, in Core's file: leaders.mjs badgeOf),
// read once a session; true once there are some.
const badgesRead = new Map();
export function cupBadges(league) {
  if (!LEAGUES[league]?.cup || LEAGUES[league].sport !== 'soccer') return Promise.resolve(false);
  if (!badgesRead.has(league))
    badgesRead.set(
      league,
      footballOf(league).then(d => (d ? noteBadges(d) : (badgesRead.delete(league), false)))
    );
  return badgesRead.get(league);
}
// A club's own league in Chinese, one Orbit Sports doesn't follow and ESPN has a table for (its slug → zh).
const HOME_ZH = {
  'esp.2': '西乙', 'por.1': '葡超', 'ned.1': '荷甲', 'bel.1': '比甲', 'tur.1': '土超', 'gre.1': '希超', 'aut.1': '奧甲', 'den.1': '丹超', 'nor.1': '挪超', 'swe.1': '瑞典超',
  'cyp.1': '賽普勒斯甲', 'isr.1': '以超', 'eng.2': '英冠', 'eng.3': '英甲', 'eng.4': '英乙', 'eng.5': '英格蘭全國聯賽', 'ger.2': '德乙', 'ita.2': '義乙', 'fra.2': '法乙'
};
// A club opened from a cup (or a friendly) whose own league isn't one of ours (Braga's Liga
// Portugal, Oxford City's National League North): that league from ESPN (the
// club's defaultLeague: its table, the club's games in it). `home`: homeLeague's.
// { league: { id, name, logo, dark }, place, group (its table, as a league's
// standings), games (the club's there, as a schedule's) }; null when ESPN has
// no table for it this season.
export async function clubAbroad(league, side, home, lang = detectLocale(), now = Date.now()) {
  if (LEAGUES[league]?.sport !== 'soccer' || !home?.slug || home.key) return null;
  const [data, sched] = await Promise.all([getJson(`${STANDINGS}/soccer/${home.slug}/standings`, { ttl: 10 * 60_000 }), teamSchedule(league, side.id).catch(() => [])]);
  // (A season over, last year's table all ESPN has: none.)
  if (!(Date.parse(data?.season?.endDate) > now)) return null;
  const groups = parseStandings(data, league).filter(g => g.rows?.length);
  const group = groups.find(g => g.rows.some(r => r.id === String(side.id))) || groups[0];
  if (!group) return null;
  const en = lang === 'en';
  const name = en ? home.name : HOME_ZH[home.slug] || home.name;
  const logo = home.logo || '';
  const dark = logo.replace('/500/', '/500-dark/');
  const rows = group.rows.map(r => (r.id === String(side.id) ? { ...r, name: side.name || r.name, short: side.short || side.name || r.short } : r));
  const i = rows.findIndex(r => r.id === String(side.id));
  const games = sched.filter(g => g.otherSlug === home.slug).map(g => ({ ...g, abroad: true, other: name, otherLogo: logo, otherDark: dark }));
  return { badge: side.logo, league: { id: home.slug, name, logo, dark }, place: i >= 0 ? { pos: i + 1, row: rows[i] } : null, group: { name: '', rows }, games };
}
export async function roster(league, id, home = '') {
  if (league === 'tpbl') return tpblRoster(await getJson(tpblRosterUrl(id), { ttl: 30 * 60_000 }));
  const path = home && LEAGUES[league].espn.startsWith('soccer/') ? `soccer/${home}` : LEAGUES[league].espn;
  return parseRoster(await getJson(`${SITE}/${path}/teams/${encodeURIComponent(id)}/roster`, { ttl: 60 * 60_000 }));
}
// Whether pregameLineups has anything to read for a game (a game to come:
// MLB's within three days; the NBA's and football's however far off, as
// their last game's starters stand in till the real ones: Jay 2026-11-04,
// "starters usually don't change"), so the game's page holds 先發陣容's
// place only where one is coming.
export function asksLineups(e, now = Date.now()) {
  if (e?.kind !== 'match' || e.status?.state !== 'pre') return false;
  const ahead = Date.parse(e.start) - now;
  const sides = Boolean(e.home?.id && e.away?.id);
  if (e.league === 'mlb') return ahead <= 3 * 86_400_000;
  if (LEAGUES[e.league]?.sport === 'soccer') return sides;
  return Boolean(CORE_LINEUPS[e.league] && LEAGUES[e.league]?.espn && sides);
}
// Who starts a game to come (lib/lineups.mjs): MLB's probable pitchers and
// batting orders ({ kind: 'mlb', pitchers, order }); an NBA
// side's starters once announced ({ kind: 'core', away, home, pending: none
// yet }), asked only near the start; else null.
export async function pregameLineups(e, now = Date.now()) {
  if (!asksLineups(e, now)) return null;
  const ahead = Date.parse(e.start) - now;
  if (e.league === 'mlb') {
    if (ahead > 3 * 86_400_000) return null;
    const m = mlbLineups(await getJson(mlbLineupsUrl(mlbDate(Date.parse(e.start))), { ttl: 2 * 60_000 }), e);
    if (!m || !(m.pitchers.away || m.pitchers.home || m.order.away.length || m.order.home.length)) return null;
    // Each side's people matched to its ESPN roster by name, so each row opens the player.
    const [away, home] = await Promise.all(
      [['away', e.away], ['home', e.home]].map(async ([k, t]) => {
        const r = t?.id ? await roster(e.league, t.id).catch(() => []) : [];
        const [pitcher, ...order] = byRosterName([m.pitchers[k], ...m.order[k]], r);
        return { pitcher, order };
      })
    );
    return { kind: 'mlb', pitchers: { away: away.pitcher, home: home.pitcher }, order: { away: away.order, home: home.order } };
  }
  // Football: each side's eleven as it started its last game in this
  // competition (上場先發, as the NBA's five before RotoWire's), shaped as
  // its formation; the real one replaces it about an hour before kick-off
  // (the summary's own rosters). However far off the game is.
  if (LEAGUES[e.league]?.sport === 'soccer') {
    if (!e.home?.id || !e.away?.id) return null;
    const [away, home] = await Promise.all([e.away, e.home].map(t => lastEleven(e.league, t.id, e.start).catch(() => null)));
    return away || home ? { kind: 'soccer', away, home, last: true } : null;
  }
  const far = CORE_LINEUPS[e.league];
  if (!far || !LEAGUES[e.league]?.espn || !e.home?.id || !e.away?.id) return null;
  const rosters = [e.away, e.home].map(t => roster(e.league, t.id).catch(() => []));
  // The NBA: RotoWire's five for the game's day, expected then confirmed
  // (the one place it's said before tip-off now), each matched to the
  // team's ESPN roster for its id and face; who may not play and why too.
  const rw = e.league === 'nba' && rotowireUrl(e.start, now) ? await getJson(rotowireUrl(e.start, now), { ttl: 2 * 60_000 }).then(d => rotowireGame(d, e)).catch(() => null) : null;
  if (rw && (rw.away.starters.length || rw.home.starters.length)) {
    const [ra, rh] = await Promise.all(rosters);
    const named = (list, r) => byRosterName(list, r).map(p => ({ ...p, jersey: flatRoster(r).find(x => x.id === p.id)?.jersey || '' }));
    return { kind: 'core', away: named(rw.away.starters, ra), home: named(rw.home.starters, rh), confirmed: { away: rw.away.confirmed, home: rw.home.confirmed }, out: { away: named(rw.away.out, ra), home: named(rw.home.out, rh) }, pending: false };
  }
  const sides =
    ahead > far
      ? [[], []]
      : await Promise.all(
          [e.away, e.home].map(async (t, i) => {
            const starters = coreStarters(await getJson(coreRosterUrl(LEAGUES[e.league].espn, e.id, t.id), { ttl: 60_000 }).catch(() => null));
            return starters.length ? withRoster(starters, await rosters[i]) : [];
          })
        );
  if (sides.some(x => x.length)) return { kind: 'core', away: sides[0], home: sides[1], pending: false };
  // Nothing said for this game yet: each side's five from its last game
  // (上場先發, Jay 2026-10-22), till the expected one comes, however far
  // off the game is (Jay 2026-11-04: a game 12 days off showed none).
  // (A side yet to play this season: its depth chart's first at each position, ESPN's 預計.)
  const last = await Promise.all([e.away, e.home].map(async (t, i) => {
    const five = await lastStarters(e.league, t.id, e.start, await rosters[i]).catch(() => []);
    return five.length ? { five, last: true } : { five: await depthStarters(e.league, t.id, await rosters[i]).catch(() => []), last: false };
  }));
  return last.some(x => x.five.length) ? { kind: 'core', away: last[0].five, home: last[1].five, last: last.every(x => x.last || !x.five.length), projected: last.some(x => !x.last && x.five.length), pending: false } : null;
}
// A football side's last game over before `before`, in this competition
// (a cup night's rotated side said nothing of a league game's: City's League
// Cup eleven, Rulli in goal, before a Premier League game), else any: its
// starting eleven in the formation's order, { formation, players }, or null.
async function lastEleven(league, id, before) {
  const done = (await teamSchedule(league, id)).filter(x => x.status?.state === 'post' && !x.status?.void && x.start < before);
  const g = done.filter(x => x.league === league && !x.other).at(-1) || done.at(-1);
  if (!g) return null;
  const r = parseSummary(await getJson(`${SITE}/soccer/all/summary?event=${encodeURIComponent(g.id)}`, { ttl: 6 * 3_600_000 }), league).rosters.find(x => x.team === String(id));
  const xi = (r?.players || []).filter(p => p.starter).sort((a, b) => (a.place || 99) - (b.place || 99));
  return xi.length >= 11 ? { formation: r.formation, players: xi.map(({ id, name, short, headshot, jersey, pos }) => ({ id, name, short, headshot, jersey, pos, starter: true })) } : null;
}
// A side's depth chart's first at each position (ESPN's: pg, sg, sf, pf, c), with the roster's faces and numbers.
async function depthStarters(league, id, roster) {
  const data = await getJson(`${SITE}/${LEAGUES[league].espn}/teams/${encodeURIComponent(id)}/depthcharts`, { ttl: 60 * 60_000 });
  const pos = data?.depthchart?.[0]?.positions || {};
  const people = flatRoster(roster);
  return ['pg', 'sg', 'sf', 'pf', 'c']
    .map(k => pos[k]?.athletes?.[0])
    .filter(a => a?.id)
    .map(a => {
      const p = people.find(x => x.id === String(a.id));
      return { id: String(a.id), name: a.displayName || p?.name || '', headshot: p?.headshot || null, pos: p?.pos || '', jersey: p?.jersey || '' };
    });
}
// A side's five in its last game over before `before` (its box score): [{ id, name, headshot, pos, jersey }].
async function lastStarters(league, id, before, roster) {
  const games = await teamSchedule(league, id);
  const g = games.filter(x => x.status?.state === 'post' && !x.status?.void && x.start < before).at(-1);
  if (!g) return [];
  const sm = parseSummary(await espnSummary(league, g.id), league);
  const rows = sm.players?.find(p => p.team === String(id))?.tables?.[0]?.rows || [];
  const people = flatRoster(roster);
  return rows.filter(r => r.starter && !r.dnp).slice(0, 5).map(r => {
    const p = people.find(x => x.id === r.id);
    return { id: r.id, name: r.full || r.name, headshot: r.headshot || p?.headshot || null, pos: r.pos || p?.pos || '', jersey: r.jersey || p?.jersey || '' };
  });
}
const flatRoster = r => (Array.isArray(r) ? r : []).flatMap(g => (Array.isArray(g?.players) ? g.players : [g])).filter(Boolean);
export function parseAthlete(data) {
  const a = data?.athlete || {};
  return {
    id: String(a.id ?? ''),
    name: a.displayName || '',
    headshot: freshHeadshot(a.headshot?.href) || null,
    jersey: a.jersey || '',
    position: a.position?.displayName || '',
    team: a.team?.displayName || '',
    teamShort: a.team?.shortDisplayName || '',
    teamId: String(a.team?.id ?? ''),
    // ESPN can name an all-star side as his team (Carles Gil: MLS All-Stars,
    // a New England player; Jay 2026-11-03): athlete() puts his club in.
    allStar: Boolean(a.team?.isAllStar),
    teamColor: a.team?.color ? `#${a.team.color}` : '',
    // (Its second colour: the head's tint where the first has no hue, as a team's page has.)
    teamAlt: a.team?.alternateColor ? `#${a.team.alternateColor}` : '',
    teamLogo: a.team?.logos?.[0]?.href || a.team?.logo || '',
    age: a.age || null,
    born: a.displayDOB || '',
    dob: a.dateOfBirth || '',
    birthPlace: a.displayBirthPlace || '',
    height: a.displayHeight || '',
    weight: a.displayWeight || '',
    status: a.status?.name || '',
    injuries: (a.injuries || []).map(i => i.status || i.type?.description).filter(Boolean),
    // The latest injury report: its status, what and where, when they're due back, ESPN's word on it.
    injury: a.injuries?.[0] ? { status: a.injuries[0].status || a.injuries[0].type?.description || '', date: a.injuries[0].date || '', what: [a.injuries[0].details?.type, a.injuries[0].details?.detail].filter(x => x && x !== 'Other' && x !== 'Not Specified').join(' '), back: a.injuries[0].details?.returnDate || '', ...(/^(left|right)$/i.test(a.injuries[0].details?.side || '') ? { side: a.injuries[0].details.side } : {}), comment: a.injuries[0].shortComment || a.injuries[0].longComment || '' } : null,
    stats: { title: a.statsSummary?.displayName || '', list: (a.statsSummary?.statistics || []).map(s => ({ label: s.shortDisplayName || s.abbreviation, name: s.displayName, value: s.displayValue, rank: s.rankDisplayValue || '' })) },
    // How he came into the league (career.mjs reads them): the draft ("2017: Rd 1, Pk 13 (DEN)"), his first season, his seasons in it ("10th Season"), his college.
    draft: a.displayDraft || '',
    debut: Number(a.debutYear) || null,
    experience: a.displayExperience || '',
    college: a.collegeTeam?.shortDisplayName || a.college?.name || '',
    // A driver's country.
    country: a.flag?.alt || a.citizenship || a.citizenshipCountry?.abbreviation || '',
    flag: a.flag?.href || ''
  };
}
export async function athlete(league, id) {
  // (TPBL's: its own site's, Core's /tpbl/player/.)
  if (league === 'tpbl') return tpblAthlete(await getJson(tpblPlayerUrl(id), { ttl: 30 * 60_000 }), { zhOf: en => teamNameZh('tpbl', en), en: detectLocale() === 'en' });
  const a = parseAthlete(await getJson(`${COMMON}/${LEAGUES[league].espn}/athletes/${encodeURIComponent(id)}`, { ttl: 60 * 60_000 }));
  a.stats.title = seasonNotAhead(a.stats.title);
  // (An NBA player's team in NBA.com's primary mark, as every other NBA logo: ESPN's Celtics is the old shamrock, Jay 12-28.)
  const current = () => (league === 'nba' && a.team ? Object.assign(a, { teamLogo: teamLogo('nba', a.team) || a.teamLogo }) : a);
  if (!a.allStar) return current();
  // His club: the side he played his last games for (his overview, the read
  // his page makes anyway), named by its own team record. None found: no team, never the all-stars.
  const ov = await getJson(`${COMMON}/${LEAGUES[league].espn}/athletes/${encodeURIComponent(id)}/overview`, { ttl: 60 * 60_000 }).catch(() => null);
  const clubId = clubOfOverview(ov);
  const t = clubId ? (await getJson(`${SITE}/${clubPath(league)}/teams/${encodeURIComponent(clubId)}`, { ttl: 24 * 3_600_000 }).catch(() => null))?.team : null;
  Object.assign(a, { allStar: false, team: t?.displayName || '', teamShort: t?.shortDisplayName || '', teamId: t ? String(clubId) : '', teamColor: t?.color ? `#${t.color}` : '', teamAlt: t?.alternateColor ? `#${t.alternateColor}` : '', teamLogo: t?.logos?.[0]?.href || t?.logo || '' });
  return current();
}
// The club a player's overview has him playing for: the side of his newest
// game that isn't an all-star game's.
export function clubOfOverview(ov) {
  const games = Object.values(ov?.gameLog?.events || {}).filter(g => g?.team?.id != null && !g.team.isAllStar);
  games.sort((x, y) => Date.parse(y.gameDate || 0) - Date.parse(x.gameDate || 0));
  return games[0] ? String(games[0].team.id) : '';
}
// A season named by one year can't be ahead of this one: ESPN's MLS moved to
// "2027" while 2026's numbers were still the ones on the card (32 starts, 13
// goals: "2027年MLS數據"). A split season ("2026-27") is left as it is.
export function seasonNotAhead(title, now = Date.now()) {
  const year = new Date(now + 8 * 3_600_000).getUTCFullYear();
  return String(title || '').replace(/\b(\d{4})\b(?![-–\/]\d)/, (y, n) => (Number(n) > year ? String(year) : y));
}
// A driver's championship this season, from the drivers' table: place,
// points, the gap, and each race's points in order ([code, points]; a race
// still to come is left out).
export function driverSeason(groups, id) {
  for (const g of groups || []) {
    const i = g.rows.findIndex(r => r.athlete && r.id === String(id));
    if (i < 0) continue;
    const r = g.rows[i];
    const races = Object.entries(r.stats)
      .filter(([k, v]) => /^[A-Z]{3}$/.test(k) && !['RK', 'PTS', 'GAP'].includes(k) && String(v ?? '').trim() !== '')
      .map(([k, v]) => [k, String(v).trim()]);
    return { pos: i + 1, points: r.stats.PTS ?? '', gap: r.stats.GAP ?? '', races, of: g.rows.length };
  }
  return null;
}
// A player's season and form: season numbers and rankings, the latest word
// on them, honours and their last games.
export function parseOverview(data) {
  const st = data?.statistics;
  const season = st?.labels?.length && st.splits?.length ? { title: st.displayName || '', rows: st.splits.map(sp => ({ name: sp.displayName, cells: (sp.stats || []).map((v, i) => ({ label: st.labels[i], long: st.displayNames?.[i] || '', value: v })) })) } : null;
  const rankings = (data?.seasonRankings?.categories || []).slice(0, 8).map(c => ({ label: c.shortDisplayName || c.displayName, long: c.displayName || '', value: c.displayValue, rank: c.rankDisplayValue || '' }));
  // The latest word on them (an injury, a lineup), their honours, their last
  // games with each one's numbers, and ESPN's stories about them.
  const note = data?.rotowire?.headline ? { headline: data.rotowire.headline, story: data.rotowire.story || '', date: usDate(data.rotowire.published) } : null;
  const awards = (data?.awards || []).slice(0, 8).map(w => ({ name: w.name || '', count: w.displayCount || '', seasons: w.seasons || [] })).filter(w => w.name);
  return { season, rankings, note, awards, log: parseGameLog(data?.gameLog) };
}
// "Tue Sep 29 07:02:00 PDT 2026" (RotoWire's time) as ISO, or ''.
const US_ZONES = { EDT: '-04:00', EST: '-05:00', CDT: '-05:00', CST: '-06:00', MDT: '-06:00', MST: '-07:00', PDT: '-07:00', PST: '-08:00', UTC: 'Z', GMT: 'Z' };
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export function usDate(text) {
  const m = /^\w{3} (\w{3}) (\d{1,2}) (\d\d:\d\d:\d\d) (\w{3}) (\d{4})$/.exec(String(text || '').trim());
  if (!m || !US_ZONES[m[4]] || MONTHS.indexOf(m[1]) < 0) return '';
  const iso = `${m[5]}-${String(MONTHS.indexOf(m[1]) + 1).padStart(2, '0')}-${m[2].padStart(2, '0')}T${m[3]}${US_ZONES[m[4]]}`;
  return Number.isNaN(Date.parse(iso)) ? '' : new Date(iso).toISOString();
}
// The last games (newest first): the date, the other side, the result and
// the player's numbers. ESPN repeats a soccer player's labels (one set per
// competition): only the first set.
// Our league for ESPN's full name of a competition ("English Premier League",
// "UEFA Nations League"): ours with its country or body's word in front (the
// saved copies of a player's page carry no links to read the slug from).
// Another country's "Premier League" keeps its own word, so it's no match.
const FRONT = /^(english|scottish|spanish|italian|german|french|uefa|fifa)\s+/;
const plainName = x => String(x || '').toLowerCase().replace(FRONT, '').trim();
export function leagueByName(name) {
  const n = String(name || '').toLowerCase().trim();
  if (!n) return '';
  return Object.keys(LEAGUES).find(k => LEAGUES[k].espn?.startsWith('soccer/') && [n, plainName(n)].includes(plainName(LEAGUES[k].en))) || '';
}
export function parseGameLog(log) {
  const block = log?.statistics?.[0];
  if (!block?.labels?.length || !block.events?.length) return null;
  const end = block.labels.findIndex((l, i) => block.labels.indexOf(l) !== i);
  const n = end > 0 ? end : block.labels.length;
  const seen = new Set();
  const games = block.events
    .filter(x => !seen.has(x.eventId) && seen.add(x.eventId))
    .map(x => {
      const g = log.events?.[x.eventId];
      if (!g) return null;
      // Its competition (a Nations League game among a club's), ours by the
      // slug in ESPN's app link, else only its name; and the score from the
      // player's side (1-2 lost, not ESPN's winner-first 2-1).
      const slug = /[?&]leagueAbbrev=([^&]+)/.exec((g.links || []).map(l => l.href).join(' '))?.[1] || '';
      const sport = /[?&]sportName=([^&]+)/.exec((g.links || []).map(l => l.href).join(' '))?.[1] || '';
      const own = (sport && slug ? BY_PATH[`${sport}/${decodeURIComponent(slug)}`] : '') || leagueByName(g.leagueName) || '';
      const mine = String(g.team?.id ?? '');
      const home = mine && String(g.homeTeamId) === mine;
      const [us, them] = home ? [g.homeTeamScore, g.awayTeamScore] : [g.awayTeamScore, g.homeTeamScore];
      const score = us != null && them != null && us !== '' && them !== '' ? `${us}-${them}` : g.score || '';
      return { id: String(x.eventId), date: g.gameDate || '', at: g.atVs || 'vs', league: own, leagueName: g.leagueShortName || g.leagueName || '', team: { id: mine, abbr: g.team?.abbreviation || '', logo: logoOf(g.team) }, home: mine ? home : null, opp: { id: String(g.opponent?.id ?? ''), name: g.opponent?.displayName || '', abbr: g.opponent?.abbreviation || '', logo: logoOf(g.opponent) }, result: g.gameResult || '', score, stats: (x.stats || []).slice(0, n) };
    })
    .filter(Boolean);
  return games.length ? { title: block.displayName || '', labels: block.labels.slice(0, n), longs: (block.displayNames || []).slice(0, n), games } : null;
}
// ESPN's season by its year, for a player's game log: a season across the
// new year (the NBA's) is named by its second (2026-27: 2027).
const LOG_SEASON = { nba: 'split', mlb: 'year' };
export const logSeason = (league, now = Date.now()) => {
  const d = new Date(now);
  const kind = LOG_SEASON[league];
  if (!kind) return null;
  return kind === 'split' && d.getUTCMonth() >= 8 ? d.getUTCFullYear() + 1 : d.getUTCFullYear();
};
// A season's game log (the gamelog read: its preseason, regular season and
// playoffs, newest first), in the overview's shape, each preseason game marked.
export function parseSeasonLog(data) {
  if (!data?.events || !data.labels?.length) return null;
  const pre = new Set();
  const rows = [];
  for (const t of data.seasonTypes || [])
    for (const c of t.categories || [])
      for (const x of c.events || []) {
        rows.push(x);
        if (/preseason/i.test(`${t.displayName} ${c.displayName}`)) pre.add(String(x.eventId));
      }
  rows.sort((a, b) => Date.parse(data.events[b.eventId]?.gameDate || 0) - Date.parse(data.events[a.eventId]?.gameDate || 0));
  const log = parseGameLog({ statistics: [{ displayName: '', labels: data.labels, events: rows }], events: data.events });
  if (log) log.games = log.games.map(g => (pre.has(g.id) ? { ...g, pre: true } : g));
  return log;
}
// A basketball player's regular season so far, added up from his season's
// log (its preseason left out; a game he didn't play not counted): the
// card's four (ESPN's statsSummary shape) and the season's row (the
// overview's columns), or null before his first game. `year`: ESPN's season
// (2027 is 2026-27).
export function logSeasonLine(log, year) {
  const at = k => log?.labels?.indexOf(k) ?? -1;
  if (!log || at('PTS') < 0) return null;
  // (A game he sat out, newer than ESPN's log, reads DNP and '': never a game of 0 points.)
  const games = log.games.filter(g => !g.pre && /^\d+$/.test(String(g.stats[at('PTS')] ?? '').trim()));
  if (!games.length) return null;
  const sum = k => games.reduce((n, g) => n + (Number(g.stats[at(k)]) || 0), 0);
  const pair = k => games.reduce(([m, a], g) => { const [x, y] = String(g.stats[at(k)] || '').split('-').map(Number); return [m + (x || 0), a + (y || 0)]; }, [0, 0]);
  const per = k => (at(k) < 0 ? '–' : (sum(k) / games.length).toFixed(1));
  // A rate from the made and the tried (a log with 14-27 columns), never
  // from columns that aren't there: ESPN's overview log has FG% alone, and
  // its season read 0.0 for every rate (Jay 2026-11-09); none tried, a dash.
  const pct = k => {
    if (at(k) < 0) return '–';
    const [m, a] = pair(k);
    return a ? ((m / a) * 100).toFixed(1) : '–';
  };
  const name = `${year - 1}-${String(year).slice(2)}`;
  const cells = [['GP', 'Games Played', String(games.length)], ['MIN', 'Minutes', per('MIN')], ['FG%', 'Field Goal Percentage', pct('FG')], ['3P%', '3-Point Field Goal Percentage', pct('3PT')], ['FT%', 'Free Throw Percentage', pct('FT')], ['REB', 'Rebounds', per('REB')], ['AST', 'Assists', per('AST')], ['BLK', 'Blocks', per('BLK')], ['STL', 'Steals', per('STL')], ['PF', 'Fouls', per('PF')], ['TO', 'Turnovers', per('TO')], ['PTS', 'Points', per('PTS')]];
  return {
    name,
    stats: { title: `${name} regular season stats`, list: [['PPG', 'Points Per Game', per('PTS')], ['RPG', 'Rebounds Per Game', per('REB')], ['APG', 'Assists Per Game', per('AST')], ['FG%', 'Field Goal Percentage', pct('FG')]].map(([label, n, value]) => ({ label, name: n, value, rank: '' })) },
    row: { name: 'Regular Season', cells: cells.map(([label, long, value]) => ({ label, long, value })) }
  };
}
// The season begun, not one game of his in it yet (`none`).
export function noSeasonLine(year) {
  const name = `${year - 1}-${String(year).slice(2)}`;
  return { name, none: true, stats: { title: `${name} regular season stats`, list: [], none: true }, row: { name: 'Regular Season', none: true, cells: [] } };
}
// A basketball player's splits this season (ESPN's: home and road, wins and
// losses, each month), read only for his 數據 (hoops.mjs `parseSplits`).
export const athleteSplits = (league, id) => getJson(`${COMMON}/${LEAGUES[league].espn}/athletes/${encodeURIComponent(id)}/splits`, { ttl: 60 * 60_000 }).then(parseSplits);
export async function athleteOverview(league, id) {
  if (!LEAGUES[league]?.espn) return null;
  const season = logSeason(league);
  const basketball = LEAGUES[league].sport === 'basketball';
  const soccer = LEAGUES[league].sport === 'soccer';
  const [raw, seasonLog, board, leagueLog] = await Promise.all([
    getJson(`${COMMON}/${LEAGUES[league].espn}/athletes/${encodeURIComponent(id)}/overview`, { ttl: 60 * 60_000 }),
    // ESPN's overview keeps last season's games until a player's first of the
    // new regular season (no preseason): this season's own log, its preseason too.
    season ? getJson(`${COMMON}/${LEAGUES[league].espn}/athletes/${encodeURIComponent(id)}/gamelog?season=${season}`, { ttl: 60 * 60_000 }).then(parseSeasonLog, () => null) : null,
    // (Whether this season's regular season has begun: the league's scoreboard says.)
    basketball && season ? getJson(`${SITE}/${LEAGUES[league].espn}/scoreboard`, { ttl: LIVE_TTL }).catch(() => null) : null,
    // A footballer's season in his club's league, every game of it (ESPN's gamelog has his main league only;
    // the overview's five have his cups and his country's): 賽程's whole season.
    soccer ? getJson(`${COMMON}/${LEAGUES[league].espn}/athletes/${encodeURIComponent(id)}/gamelog`, { ttl: 60 * 60_000 }).then(parseSeasonLog, () => null) : null
  ]);
  const ov = parseOverview(raw);
  // (This season's own log, its 14-27 columns: the season's line is added up from it, never from the overview's rates.)
  ov.seasonLog = seasonLog;
  const newest = l => Date.parse(l?.games?.[0]?.date || '') || 0;
  if (seasonLog && newest(seasonLog) > newest(ov.log)) ov.log = seasonLog;
  // A new regular season under way: his numbers so far from his own log
  // (ESPN's card keeps last season's till it fills in: the sheet swaps them),
  // and the preseason's games no longer among his last ones.
  // (Begun and none of his yet: this season's, not played yet, never last season's.)
  const cur = board?.leagues?.[0]?.season;
  const begun = Number(cur?.year) === season && Number(cur?.type?.type) >= 2;
  ov.now = basketball ? logSeasonLine(seasonLog, season) || (begun ? noSeasonLine(season) : null) : null;
  if (ov.log && (begun || seasonLog?.games.some(g => !g.pre))) {
    // (None left: the log kept empty, its columns for the games newer than it.)
    ov.log = { ...ov.log, games: ov.log.games.filter(g => !g.pre) };
  }
  // A game's league: the one it names, else (one league to a sport: the NBA's, MLB's) the player's own.
  // Only the competitions Orbit Sports has (a friendly, another country's
  // cup: nothing of theirs to open or name), the last five of them.
  if (ov.log) {
    ov.log.games = ov.log.games.map(g => ({ ...g, league: g.league || (LEAGUES[league].espn.startsWith('soccer/') ? '' : league), opp: nbaLogo(league, g.opp) })).filter(g => LEAGUES[g.league]);
    // 賽程: every game of his this season (Jay 2026-11-14: "not only the last five", as a team's 賽程), the five's columns.
    ov.allLog = seasonGames(ov.log, seasonLog || leagueLog, league, { noPre: Boolean(begun || seasonLog?.games.some(g => !g.pre)) });
    ov.log = { ...ov.log, games: ov.log.games.slice(0, 5) };
    if (!ov.log.games.length && !ov.now) ov.log = null;
  }
  return ov;
}
// A player's whole season as one log in `log`'s columns: `log`'s games (the
// overview's, every competition) and the season's own (`season`: the NBA's
// and MLB's season log, a footballer's league), newest first, each once,
// only the competitions Orbit Sports has.
export function seasonGames(log, season, league, { noPre = false } = {}) {
  if (!log) return null;
  const seen = new Set(log.games.map(g => String(g.id)));
  const extra = (season?.games || [])
    .filter(g => !seen.has(String(g.id)) && !(noPre && g.pre))
    .map(g => ({ ...g, league: g.league || league, opp: nbaLogo(league, g.opp), stats: log.labels.map(l => (season.labels.includes(l) ? g.stats[season.labels.indexOf(l)] : '')) }))
    .filter(g => LEAGUES[g.league]);
  const games = [...log.games, ...extra].sort((a, b) => (Date.parse(b.date) || 0) - (Date.parse(a.date) || 0));
  return games.length ? { ...log, games } : null;
}

// ---- Names, compared ---------------------------------------------------------------------

export function normalizeTeamName(name) {
  return (name || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/&/g, ' ')
    .replace(/\b(fc|afc|cf|sc|and)\b/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

// ---- Injury report (ESPN's) ----------------------------------------------------------------
//
// What a report says of his return when ESPN's date can't be trusted: it
// fills one in anyway (Knueppel "without a timetable for a return" read
// 10/31 週六 回歸, the owner 2026-10-27). 'season': out for the season;
// 'tbd': no telling when; '' the date stands.
const SEASON_OUT = /season[- ]ending|\bout for the (rest of the )?season\b|\bmiss (the )?(rest|remainder) of the( \d{4}-\d{2})? season\b|\bmiss the \d{4}-\d{2} season\b/i;
const NO_TIMETABLE = /\b(without|no|not have|n't have)\b[^.]{0,20}\b(timetable|timeline|time ?frame)\b|(\bnot|n't) ready to commit to a return\b|\bindefinitely\b/i;
export const returnWord = (comment = '') => (SEASON_OUT.test(comment) ? 'season' : NO_TIMETABLE.test(comment) ? 'tbd' : '');
// A league's whole injury report in one read ({ teamId: [player] }): the
// NBA and MLB have one; the rest answer none. Live (ten minutes):
// statuses change on game day.
export function parseLeagueInjuries(data) {
  const out = {};
  for (const t of data?.injuries || []) {
    const list = (t.injuries || [])
      .filter(i => i.athlete?.displayName)
      .map(i => ({
        id: String(i.athlete.links?.find(l => l.rel?.includes('playercard'))?.href?.match(/\/id\/(\d+)/)?.[1] ?? ''),
        name: i.athlete.displayName,
        jersey: i.athlete.jersey || '',
        headshot: freshHeadshot(i.athlete.headshot?.href) || null,
        status: i.status || i.type?.description || '',
        what: [i.details?.type, i.details?.detail].filter(x => x && x !== 'Other' && x !== 'Not Specified').join(' '),
        back: i.details?.returnDate || '',
        date: i.date || '',
        comment: i.shortComment || i.longComment || ''
      }));
    if (list.length) out[String(t.id)] = list;
  }
  return out;
}
export async function leagueInjuries(league) {
  const l = LEAGUES[league];
  if (!l?.espn || l.espn.startsWith('soccer/')) return {};
  // (Trimmed by the proxy to what's read here: MLB's 3.1 MB list is 0.14 MB.)
  return parseLeagueInjuries(await getJson(`${SITE}/${l.espn}/injuries`, { ttl: 10 * 60_000, trim: 'espn-injuries' }));
}
