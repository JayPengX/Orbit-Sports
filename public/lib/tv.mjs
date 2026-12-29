// Where a game is on in Taiwan, game by game: ELTA's schedule (read through
// the proxy, kept half an hour) and, for the NBA, NBA.com's Taiwan schedule
// (kept six hours), matched to the game (lib/broadcast.mjs). The page is told
// to draw again when a schedule comes in (`onTvChange`).
import { proxyJson, packJson, taipeiDay } from '#kit/orbit.mjs';
import { SERVICE_HOME, streamingFor, broadcastsOf, ELTA_LIST, parseElta, eltaDays, eltaListed, nbaEltaGames, broadcastsFor, eltaStart, inReplay, replayState, eltaVodsOf, useEltaPages, eltaVodUrl, eltaVodApp, eltaEpisode, eltaSessionEpisode, episodeLabel, episodeEnglish, hasAudio, camPlayer, withEltaNames, roundOff } from './broadcast.mjs';
import * as kitTv from '#kit/sports-broadcast.mjs';
import { teamNameZh } from '#kit/names.mjs';
import { localSide } from '#kit/sports-espn.mjs';
import { watchOf as packOf, loadWatchMonth } from './highlights.mjs';
import { NBA_ID } from '#kit/logos.mjs';
import { LEAGUES } from './leagues.mjs';

let changed = () => {};
export const onTvChange = fn => (changed = fn);
// A schedule read now and again: null until read, then what `parse` makes of
// it (an empty list when it can't be read). `keep`: the last copy kept on
// the device (12 hours at most) is the answer from the first call, the
// fresh one read behind it and drawn only if it's changed: the picks are
// the games on TV, so opening waited on both lists every time.
const KEEP_MS = 12 * 3_600_000;
function schedule(read, parse, ttl, keep = '') {
  let value = null;
  let at = 0;
  let loading = false;
  let text = '';
  // An older copy (past 12 hours): not shown first, but the answer when the
  // read fails (an empty list hid every game of ELTA's leagues, EPL's whole
  // day, until the app was opened again).
  let old = null;
  let fails = 0;
  if (keep)
    try {
      const saved = JSON.parse(globalThis.localStorage?.getItem(keep) || 'null');
      if (saved?.data && Date.now() - saved.at < KEEP_MS) {
        value = parse(saved.data);
        text = JSON.stringify(saved.data);
      } else if (saved?.data) old = saved.data;
    } catch {}
  const get = () => {
    // A failed read is tried again soon (20 s, then 40 s, … up to ttl), not after ttl.
    const wait = fails ? Math.min(ttl, 20_000 * 2 ** (fails - 1)) : ttl;
    if (!loading && Date.now() - at > wait) {
      loading = true;
      let moved = true;
      read()
        .then(data => {
          const fresh = JSON.stringify(data);
          moved = fresh !== text || value === null || get.failed;
          if (moved) value = parse(data);
          text = fresh;
          fails = 0;
          get.failed = false;
          if (keep)
            try {
              globalThis.localStorage?.setItem(keep, JSON.stringify({ at: Date.now(), data }));
            } catch {}
        })
        .catch(() => {
          fails += 1;
          if (value === null && old) value = parse(old);
          // Not read and nothing kept: known as not known (tvKnown false
          // for every game), never as "nothing on".
          get.failed = value === null || !value.length;
          value = value || [];
        })
        .finally(() => {
          loading = false;
          at = Date.now();
          if (moved) changed();
        });
    }
    return value;
  };
  get.failed = false;
  return get;
}
// ELTA.tv's season pages, found each night by their titles (Shared-Data's
// sports/elta-pages.json): read once a session (a new season is a new page;
// unread, the ones known in code).
let pagesRead = null;
const eltaPagesReady = () =>
  (pagesRead ||= packJson('sports/elta-pages.json', { ttl: 12 * 3_600_000 })
    .then(d => useEltaPages(d?.pages))
    .catch(() => (pagesRead = null)));
// ELTA's programs.
export const eltaSchedule = schedule(() => proxyJson(ELTA_LIST, { ttl: 30 * 60_000 }), parseElta, 30 * 60_000, 'fx.tv.elta');
// NBA.com's ELTA games, the season: the deploy's copy on this site (scripts/nba-elta.mjs).
const nbaSchedule = schedule(
  () =>
    fetch('./nba-elta.json').then(r => {
      if (!r.ok) throw new Error(String(r.status));
      return r.json();
    }),
  data => ({ games: nbaEltaGames(data), videoland: nbaEltaGames({ games: data.videoland || [] }), hami: nbaEltaGames({ games: data.hami || [] }) }),
  6 * 3_600_000,
  'fx.tv.nba'
);
// Every NBA game's own page on NBA.com, where League Pass plays it (scripts/nba-elta.mjs): read only for who has it.
const nbaPages = schedule(
  () => fetch('./nba-games.json').then(r => (r.ok ? r.json() : Promise.reject(new Error(String(r.status))))),
  data => (data.games || []).map(([id, start, home, away]) => ({ id: String(id).padStart(10, '0'), start: start * 60_000, home: 1610612700 + home, away: 1610612700 + away })),
  6 * 3_600_000
);
const nbaAll = () => (services().includes('leaguepass') ? nbaPages() : null);
// When a service's games in a league it shows only some of are, for its guide's days: the list that
// names them ([ms]), or null (it shows them all, or no list says).
export const namedGames = (svc, league) =>
  league === 'nfl' && svc === 'netflix' ? kitTv.NETFLIX_NFL || [] : league === 'nba' && (svc === 'hami' || svc === 'videoland') ? (nbaSchedule()?.[svc] || []).map(g => g.start) : null;
// NBA.com's ELTA games after ELTA's own list ends, for its guide: the game
// known, its channel not yet ({ league, start, end, teams, title, day, channels: [] }).
const NBA_NAME = Object.fromEntries(Object.entries(NBA_ID).map(([name, id]) => [1610612700 + id, name]));
export function nbaAfterList() {
  const programs = eltaSchedule();
  const games = nbaSchedule()?.games;
  const last = programs?.length ? eltaDays(programs).to : '';
  if (!games?.length) return [];
  const zh = id => teamNameZh('nba', NBA_NAME[id])?.short || NBA_NAME[id] || '';
  return games.filter(g => taipeiDay(g.start) > last).map(g => ({ league: 'nba', start: g.start, end: g.start + 150 * 60_000, teams: [zh(g.away), zh(g.home)], title: '', day: taipeiDay(g.start), channels: [] }));
}
// An NBA team's NBA.com id (the kit's NBA_ID: 38 → 1610612738), or null (a guest club).
const nbaId = side => (NBA_ID[side?.en || side?.name] ? 1610612700 + NBA_ID[side.en || side.name] : null);

// The games known to the page (a program without the sides' names is only
// given to a game with no other of its league starting near it).
let known = () => [];
export const knownEvents = fn => (known = fn);
// (Worked out once a moment: a page drawn at once asks each game's channels
// three or four times, and every ask gathered all the known games again;
// half a league switch's freeze. Forgotten as soon as the drawing is done.)
let tick = null;
const now = () => {
  if (!tick) {
    tick = { tv: new WeakMap(), known: null };
    queueMicrotask(() => (tick = null));
  }
  return tick;
};
const knownNow = () => (now().known ??= known());
// A game's sides in Chinese, every way they're written (ELTA writes "海盜",
// "統一", its own for some clubs: ELTA_AS): [home's names, away's names].
// (In Chinese whatever the reader's language: an English page's sides are in
// English, and a national side has no club name, so 拉脫維亞 v 亞美尼亞 matched
// ELTA's listing in Chinese only and English 首頁 showed other games, 11-14.)
export function zhSides(e) {
  const l = LEAGUES[e.league];
  return [e.home, e.away].map(s => {
    const zh = teamNameZh(l?.play || e.league, s?.en || s?.name, l?.sport);
    const local = s ? localSide(e.league, s, 'zh') : null;
    return withEltaNames([...new Set([s?.name, s?.short, zh?.full, zh?.short, local?.name, local?.short].filter(Boolean))]);
  });
}
// The commentary the person likes ('en' 原音, 'zh' 中文): their channels sort by it.
let prefer = () => 'en';
export const audioPref = fn => (prefer = fn);
// Everything a game is on: { zh, en, short, svc, url, app?, ch?, at?, audio?,
// adFree?, exact?, note? }, the channels that suit the person best first.
export const tvOf = e => {
  if (!e) return [];
  // (Asked again only if what it's worked from changed in between.)
  const memo = now().tv;
  const from = [eltaSchedule(), nbaSchedule(), prefer(), packOf(e)?.apple, e.league === 'nba' ? nbaAll() : null];
  const had = memo.get(e);
  if (had && had.from.every((x, i) => x === from[i])) return had.found;
  const found = tvOfNow(e);
  memo.set(e, { from, found });
  return found;
};
const tvOfNow = e => {
  const nba = e.league === 'nba' ? { ...nbaSchedule(), all: nbaAll(), ids: { home: nbaId(e.home), away: nbaId(e.away) } } : null;
  const list = broadcastsFor(e, eltaSchedule(), { sides: zhSides(e), others: knownNow(), prefer: prefer(), nba, sidesOf: zhSides });
  // Apple TV's page of this very game (Shared-Data's pack, watch.mjs): the
  // TV app opens at the game, live and after (the channel's page left the
  // person to find it).
  const apple = packOf(e)?.apple;
  // (A game's own YouTube live, its league's list's: TPBL.)
  return [...list, ...streamingFor(e, list, nba)].map(b => (b.svc === 'appletv' && apple ? { ...b, url: apple, game: true } : b.svc === 'youtube' && e.watch ? { ...b, url: e.watch, game: true } : b));
};
// A game whose hour isn't set yet, placed at ELTA's (its program of the game,
// once listed): ELTA's slot is its own booking, not the league's time, so
// the game still says 待定 (`timeFrom: 'elta'`: the slot shown beside it).
// Else the game as it is.
// (`list`: the games read with it, the day's others.)
export const eltaTime = (e, list = []) => {
  const at = e?.timeTbd ? eltaStart(eltaSchedule(), e, zhSides(e), [...list, ...knownNow()].filter((o, i, all) => all.findIndex(x => x.league === o.league && x.id === o.id) === i)) : null;
  return at ? { ...e, start: new Date(at).toISOString(), timeFrom: 'elta' } : e;
};
// Only those of this very game (a schedule's, or Apple TV's every MLS game): for a row's 📺 line.
// Game pages always list every Taiwan option. Rows, watch buttons and
// recommendations use the viewer's services. Game Pass is a separate plan.
export const SERVICES = [
  ['elta', '愛爾達 ELTA.tv', 'ELTA.tv'],
  ['hami', 'Hami Video 電視運動館', 'Hami Video TV Sports'],
  ['cpbltv', 'Hami Video CPBLTV', 'Hami Video CPBLTV'],
  ['appletv', 'Apple TV', 'Apple TV'],
  ['netflix', 'Netflix', 'Netflix'],
  ['videoland', '緯來體育', 'Videoland Sports'],
  ['dazn', 'DAZN', 'DAZN'],
  ['leaguepass', 'NBA League Pass', 'NBA League Pass'],
  ['gamepass', 'DAZN NFL Game Pass', 'DAZN NFL Game Pass'],
  ['youtube', 'YouTube', 'YouTube']
];
export const DEFAULT_SERVICES = ['elta', 'netflix', 'youtube'];
export const servicesOf = saved => Array.isArray(saved) ? SERVICES.map(([id]) => id).filter(id => saved.includes(id)) : [...DEFAULT_SERVICES];
let services = () => servicesOf();
export const servicePref = fn => (services = fn);
const enabled = b => services().includes(b.svc);
export const channelsOf = e => tvOf(e).filter(b => b.exact && enabled(b));
// On TV in Taiwan, this very game: the only ones recommended.
export const onTv = e => channelsOf(e).length > 0;
// The way to watch a game now: its best channel with a link, or null.
export const watchOf = e => channelsOf(e).find(b => b.url) || null;
// Where a link to one of a game's ELTA channels goes: a game to come opens
// ELTA's timetable (節目表, ELTA.tv's sports schedule, in its app too), never
// the channel, which plays another program till then (Jay 11-17: "upcoming
// game's ELTA link should go to timetable instead of the channel"); the
// channel once the game is on, or its program there has begun.
// Hami's copy of an ELTA channel the same: its sports page till then.
export function watchLinkOf(e, b) {
  if (b?.svc === 'hami' && b.via && e?.status?.state === 'pre' && !(b.at && b.at <= Date.now())) return { ...b, url: SERVICE_HOME.hami.url };
  if (b?.svc !== 'elta' || !b.ch || !b.url || e?.status?.state !== 'pre' || (b.at && b.at <= Date.now())) return b;
  const timetable = broadcastsOf(e.league).find(x => x.svc === 'elta' && x.url && !x.ch);
  return timetable ? { ...b, url: timetable.url, app: timetable.app } : b;
}
// Whether the lists that say what's on are in (ELTA's, NBA.com's): before
// that no game can be said to be on, so nothing is recommended yet. Both
// asked for at the first ask (NBA.com's was asked only once ELTA's was in,
// at the next drawing after it: on a phone's link 5 s later, the picks and
// the move to their next day waiting on it, 2026-11-05).
export const tvReady = () => {
  const elta = eltaSchedule();
  const nba = nbaSchedule();
  return elta !== null && nba !== null;
};
// ELTA's list couldn't be read (and none kept): which games are on isn't
// known, so none is left out for not being on.
export const tvUnread = () => eltaSchedule.failed;
// The last day ELTA's list covers ('YYYY-MM-DD', Taiwan's), or null: past it
// only the NBA's (NBA.com) and MLS's games can be known to be on.
export const tvUntil = () => eltaDays(eltaSchedule() || [])?.to || null;
// Whether it's known if a game is on TV: MLS and F1 always (Apple TV's
// every game, ELTA's every session), the NBA once NBA.com's list is in, the
// rest within ELTA's list; a cup's round ELTA doesn't carry (the FA Cup's first two) always.
// (A league none of the person's services carries: known, not on; Jay 12-03, LaLiga's games over
// sat on 轉播. One a service of theirs has whole, every game, LaLiga's on DAZN: known, on.)
export const tvKnown = e =>
  broadcastsOf(e.league).some(b => b.exact && !b.note && b.svc !== 'elta' && enabled(b)) ||
  (e.league === 'nba' && services().includes('leaguepass')) ||
  (e.league === 'cpbl' && services().includes('cpbltv')) ||
  !broadcastsOf(e.league).some(b => enabled(b) || (b.svc === 'elta' && services().includes('hami'))) ||
  e.league === 'tpbl' ||
  (e.league === 'cpbl' && !services().some(id => id === 'elta' || id === 'hami')) ||
  e.league === 'nfl' || // Netflix's games are independent of ELTA's timetable.
  e.league === 'mls' ||
  roundOff(e) ||
  e.league === 'f1' || (e.league === 'nba' && ['games', 'videoland', 'hami'].some(k => nbaSchedule()?.[k]?.length)) || eltaListed(eltaSchedule() || [], e);

// Who a game's 球員視角 follows (`b`: its channel): ELTA's listing when it
// names him, else its video of that view on ELTA.tv once up ("…(Joao Pedro
// 球員特寫視角)"); '' while neither says (asked again after half an hour).
const camKnown = new Map();
export const camKnownOf = (e, b) => camPlayer(b?.title) || camKnown.get(`${e.league}:${e.id}`)?.name || '';
export async function camPlayerOf(e, b, now = Date.now()) {
  const said = camKnownOf(e, b);
  if (said) return said;
  const key = `${e.league}:${e.id}`;
  const had = camKnown.get(key);
  if (had && now - had.at < 30 * 60_000) return had.name;
  camKnown.set(key, { name: '', at: now });
  await eltaPagesReady();
  const sides = zhSides(e);
  let name = '';
  for (const v of eltaVodsOf(e, sides[0])) {
    const episodes = await proxyJson(eltaVodUrl(v), { ttl: 30 * 60_000 })
      .then(d => d?.episodes || [])
      .catch(() => []);
    name = camPlayer(eltaEpisode(episodes, e, sides, { cam: true })?.title);
    if (name) break;
  }
  camKnown.set(key, { name, at: now });
  return name;
}

// Games whose whole video was found on ELTA.tv, kept on the device (the
// newest 500): a row says so without reading ELTA's lists for it.
const REPLAYS = 'fx.replays.v1';
const replayKey = e => `${e.league}:${e.id}:${e.sessionKey || ''}`;
function keptReplays() {
  try {
    return JSON.parse(localStorage.getItem(REPLAYS) || '[]') || [];
  } catch {
    return [];
  }
}
let replaySet = null;
function keepReplay(e) {
  const key = replayKey(e);
  replaySet ??= new Set(keptReplays());
  if (replaySet.has(key)) return;
  replaySet.add(key);
  try {
    localStorage.setItem(REPLAYS, JSON.stringify([...replaySet].slice(-500)));
  } catch {}
}
// The person's services that keep a finished game whole, at its link: Apple TV every MLS game,
// League Pass every NBA game, NFL Game Pass every NFL game, YouTube a TPBL game's own live.
const WHOLE = { appletv: () => true, leaguepass: () => true, gamepass: () => true, youtube: b => b.game };
export const wholeOf = e => channelsOf(e).filter(b => b.url && WHOLE[b.svc]?.(b));
// A finished game that can be watched again on ELTA (replayState), as far
// as is known without reading anything.
export function replayHint(e, now = Date.now()) {
  if (e?.status?.state !== 'post' || e.status.void) return null;
  const whole = wholeOf(e)[0];
  if (whole) return { video: true, whole };
  replaySet ??= new Set(keptReplays());
  // Its video found: on this device, or in Shared-Data's pack of recent games.
  return replayState(e, channelsOf(e), replaySet.has(replayKey(e)) || Boolean(packOf(e)?.elta), now);
}

// A finished game again on ELTA.tv: { video, episode, alsoChannels? } (the game's video in
// its league's season), else for 48 hours from its start { channels } (the
// channels it was on, for their 回看: no link starts a past program, ELTA
// plays it from the channel's guide), then the season's page while it isn't
// up, or null: not on ELTA (its list says so), or a league ELTA keeps no season of.
export async function replayOf(e, now = Date.now()) {
  // A race weekend opened whole: its race, else the last session it's had.
  if (e?.kind === 'field' && !e.sessionKey && e.sessions?.length) {
    const done = e.sessions.filter(x => x.start && (x.status?.state === 'post' || Date.parse(x.start) + 4 * 3_600_000 < now));
    const x = done.find(y => y.abbr === 'Race') || done.at(-1);
    if (!x) return null;
    e = { ...e, sessionKey: x.abbr, start: x.start, official: x.start, status: { ...x.status, state: 'post' } };
  }
  if (!e || e.status?.state !== 'post' || e.status?.void) return null;
  const channels = channelsOf(e).filter(b => b.svc === 'elta' && b.ch && !b.mod);
  const replay = channels.length && inReplay(e, now);
  // A time ELTA's list covers (programs from before it: the list keeps only
  // part of its first day; its league's after it) and no program of it: ELTA didn't show it.
  const programs = eltaSchedule() || [];
  // (Shared-Data's archive first: a game it found on ELTA.tv is never said
  // to be missing because the list didn't name it.)
  if (!channels.length && programs.some(p => p.start <= Date.parse(e.start) - 3 * 3_600_000) && eltaListed(programs, e)) {
    await loadWatchMonth(e, packJson, now);
    if (!packOf(e)?.elta) return null;
  }
  const sides = zhSides(e);
  // Shared-Data's: the game's episodes on ELTA.tv, found for its season
  // (its month's file read for a game the recent pack has let go); else
  // the season's page, its newest 120, read here.
  await Promise.all([replay ? null : loadWatchMonth(e, packJson, now), eltaPagesReady()]);
  const kept = packOf(e)?.elta;
  // Its season's page (CPBL's: its home club's, then the playoffs' and warm-ups'), the first with its episode.
  const vods = kept?.v ? [kept.v] : eltaVodsOf(e, sides[0]);
  if (!vods.length) return replay ? { channels } : null;
  let vod = vods[0];
  let episode = null;
  for (const v of vods) {
    const episodes = kept?.eps?.length
      ? kept.eps.map(([id, title]) => ({ id: String(id), title }))
      : await proxyJson(eltaVodUrl(v), { ttl: 30 * 60_000 })
          .then(d => d?.episodes || [])
          .catch(() => []);
    episode = e.kind === 'match' ? eltaEpisode(episodes, e, sides, { prefer: prefer() }) : eltaSessionEpisode(episodes, e, { prefer: prefer() });
    if (episode) {
      vod = v;
      break;
    }
  }
  // Its video already up (the NBA's, 歐國聯's, the next day) plays the game
  // at once; else its channels' 回看 while they have it.
  if (!episode && replay) return { channels };
  const video = { svc: 'elta', zh: '愛爾達 ELTA.tv', en: 'ELTA.tv', short: { zh: '愛爾達', en: 'ELTA' }, url: eltaVodUrl(vod, episode?.id), app: eltaVodApp(vod, episode?.id) };
  // A video without the commentary the person likes (Chinese only, the 原音
  // not up) while a channel's 回看 has it (a 體育台's English on the second
  // track): that too.
  const english = episode && episodeEnglish(episode.title);
  const also = replay && episode && prefer() !== 'zh' && !english ? channels.filter(b => hasAudio(b, 'en')) : [];
  if (episode) keepReplay(e);
  return { video, episode: episode && { ...episode, label: episodeLabel(episode.title), english }, ...(also.length ? { alsoChannels: also } : {}) };
}
