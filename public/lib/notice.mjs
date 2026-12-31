// What a game's change of state is, for a notice on this device: 'start'
// when it goes on, 'end' when it is truly over, else null. A game called off
// (postponed, canceled) or suspended is "post" in ESPN's state but has no
// result: it is never a final, so no score is announced for it.
export const isFinal = s => s?.state === 'post' && !s.void && !/SUSPENDED/.test(s.name || '');
export function transition(was, status) {
  if (!was || was === status?.state) return null;
  if (status?.state === 'in') return 'start';
  return isFinal(status) ? 'end' : null;
}

// Which of the picks' finals (今日推薦賽果) go on the Worker's list. The
// Worker can only tell a final it holds before the game ends, and an app
// sends its list only while it's open. So:
// - the picks of today and of tomorrow (Taiwan's days) go on it ahead: a
//   phone not opened on the morning of an NBA day still hears its picks'
//   finals the moment they end (Jay 2026-11-05: the final came at 12:43,
//   twenty minutes after the game, once he'd opened the app and seen it);
// - a game already over that was never on the list isn't put on it: the
//   person is looking at its result in the app, and a notice minutes later
//   says what they already know. One that was on it stays till the Worker
//   has told it (an app opened at the final, 2026-10-21).
// `events`: [{ e, picked }] the games to weigh; `sent`: { key: ms } the
// picks' finals put on the list before (kept 2 days). Gives the games whose
// final goes on the list and `sent` as it is now.
const SENT_MS = 2 * 86_400_000;
export function pickFinals(events, sent = {}, now = Date.now()) {
  const kept = Object.fromEntries(Object.entries(sent || {}).filter(([, at]) => at > now - SENT_MS));
  const out = [];
  const seen = new Set();
  for (const { e, picked } of events) {
    const key = `${e.league}:${e.id}`;
    if (!picked || seen.has(key)) continue;
    seen.add(key);
    const over = e.status?.state === 'post' || e.status?.void;
    if (over && !kept[key]) continue;
    out.push(e);
    if (!kept[key]) kept[key] = now;
  }
  return { games: out, sent: kept };
}

// Where a game's notice opens (its tap, kit sw.js): the game's own page,
// #game=<league>/<id>/<day> (the day it's on, the phone's: read if the app
// opens without it). The kit puts it after the app's address.
// When a start notice goes: at the start; an F1 session's 5 minutes before
// its official start, whatever its titles' estimate (Jay 11-21: qualifying's
// came at :56, its titles 4 minutes before; "at 55").
const F1_NOTICE_MIN = 5;
export const noticeAt = e => (e.league === 'f1' && e.official ? Date.parse(e.official) - F1_NOTICE_MIN * 60_000 : Date.parse(e.start));

// One start notice a game or session: a pick (pick:) that a followed team's or
// race weekend's start (start:) also says is dropped, whichever loop put it on
// first. (Jay 11-22: the 拉斯維加斯站 race came twice, the race weekend's and
// 今日推薦's, the picks put on before the followed sessions were.)
export const oneStart = items => {
  const starts = new Set(items.filter(x => x.kind === 'start').map(x => x.tag.slice('start:'.length)));
  return items.filter(x => !(x.kind === 'pick' && starts.has(x.tag.slice('pick:'.length))));
};

export const gameHash = (e, day = '') => `game=${encodeURIComponent(e.league)}/${encodeURIComponent(e.id)}${/^\d{4}-\d{2}-\d{2}$/.test(day) ? `/${day}` : ''}`;
export function readGameHash(hash) {
  const m = /^#?game=([^/&]+)\/([^/&]+)(?:\/(\d{4}-\d{2}-\d{2}))?$/.exec(String(hash || ''));
  if (!m) return null;
  try {
    return { league: decodeURIComponent(m[1]), id: decodeURIComponent(m[2]), day: m[3] || null };
  } catch {
    return null;
  }
}
// A team's or a player's own page (#team=<league>/<id>, #player=<league>/<id>): the links ask.mjs
// gives the person's AI app.
export function readPageHash(hash) {
  const m = /^#?(team|player)=([^/&]+)\/([^/&]+)$/.exec(String(hash || ''));
  if (!m) return null;
  try {
    return { page: m[1], league: decodeURIComponent(m[2]), id: decodeURIComponent(m[3]) };
  } catch {
    return null;
  }
}

// The notices in the person's quiet hours (我的設定 安靜時段, `hours` { from, to } by their clock), unless
// they let a follow's through (`loud`): a start in them isn't said (a game begun while they sleep is
// nothing to be woken for), the rest go with the hours, for the Worker to hold till they end (push.js).
export function quieted(items, { loud = false, hours = null, tz = -new Date().getTimezoneOffset() } = {}) {
  if (loud || !hours || hours.from === hours.to) return items;
  const inHours = at => {
    const h = new Date(at + tz * 60_000).getUTCHours();
    return hours.from < hours.to ? h >= hours.from && h < hours.to : h >= hours.from || h < hours.to;
  };
  return items.filter(x => !(x.kind === 'start' && inHours(x.at))).map(x => ({ ...x, quiet: { from: hours.from, to: hours.to, tz } }));
}
