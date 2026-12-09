// Every league Orbit Sports covers: the shared catalogue's (catalog.mjs,
// the kit's) that are on ELTA.tv or Apple TV in Taiwan (lib/broadcast.mjs),
// with its sport, where its data comes from and its catalogue key (`bet`).
//
//   espn    ESPN's site API path (scoreboards, match summaries, teams,
//           rosters, standings, players)
//   asia    CPBL from its own site (through the proxy)
//   play    the catalogue's key for the league's logos and names
//   kind    'match' two sides; 'field' a race weekend
import { leagueLogo as kitLeagueLogo } from '#kit/logos.mjs';
import { SPORTS as ALL_SPORTS } from '#kit/catalog.mjs';
import { LEAGUES } from '#kit/sports-espn.mjs';

// The leagues themselves are the kit's (kit/sports-espn.mjs, which the proxy's builders read too).
export { LEAGUES };
// The sports with a league left.
export const SPORTS = Object.fromEntries(Object.entries(ALL_SPORTS).filter(([k]) => Object.values(LEAGUES).some(l => l.sport === k)));

export const leagueName = (key, lang = 'zh') => LEAGUES[key]?.[lang === 'en' ? 'en' : 'zh'] || key;
export const leaguesOf = sport => Object.keys(LEAGUES).filter(k => LEAGUES[k].sport === sport);
export const TOP_LEAGUES = Object.keys(LEAGUES).filter(k => LEAGUES[k].top);
// Kinds of data each source has.
// Tables: every match league (not cups), and the drivers' and constructors'
// championship of F1; CPBL's from the league's own (Shared-Data's nightly copy).
export const hasStandings = key => (Boolean(LEAGUES[key]?.espn) && ((LEAGUES[key].kind === 'match' && !LEAGUES[key].cup) || Boolean(LEAGUES[key].standings))) || Boolean(LEAGUES[key]?.asia);
export const hasTeams = key => Boolean(LEAGUES[key]?.espn) && LEAGUES[key].kind === 'match';
// A team page: ESPN's leagues, and CPBL's built from its own schedule.
export const hasTeamPage = key => LEAGUES[key]?.kind === 'match';
// The league's logo, from the shared kit (by its catalogue key), or null.
// The Premier League's is its lion, cut whole from ESPN's logo (the kit's
// crop of it leaves the lion small).
const isEpl = key => (LEAGUES[key]?.play || key) === 'epl';
export const leagueLogo = key => (!LEAGUES[key] ? null : isEpl(key) ? new URL('../img/epl.png', import.meta.url).href : kitLeagueLogo(LEAGUES[key].play || key));
// Its dark-screen version, for the kit's logo tile (dark grey in dark mode,
// where the purple lion, Ligue 1 or the UEFA marks all but vanish): ESPN's
// 500-dark logo, and for the Premier League the white lion (cut from ESPN's
// dark logo, clear of its wordmark). Null where there's none.
export function leagueLogoDark(key) {
  if (isEpl(key)) return new URL('../img/epl-dark.png', import.meta.url).href;
  // (TPBL's white wordmark, the kit's.)
  if ((LEAGUES[key]?.play || key) === 'tpbl') return kitLeagueLogo('tpbl', true);
  const light = leagueLogo(key);
  // (The original or the kit's small one through ESPN's resizer: its path inside.)
  return /^https:\/\/a\.espncdn\.com\/(i|combiner)\b/.test(light || '') && light.includes('/500/') ? light.replace('/500/', '/500-dark/') : null;
}

// The order 賽事's leagues come in after the ones followed (Jay, 2026-10-26):
// what's at stake first, how far through its season a league is (its last
// quarter: a title or the play-offs being settled, 中華職棒's 台灣大賽,
// MLS's run-in; past half: getting there), then, stakes alike, how watchable
// it is in Taiwan (how much it's followed here and at what hour), then its level.
// (Jay 11-30: "put TPBL and NFL more back … instead of in front of active soccer seasons": how
// much a league is followed here comes first, in tiers; what's at stake orders a tier, then this list.
// TPBL after the big five football leagues, the NFL with the smaller ones.)
export const TAIWAN_WATCH = ['cpbl', 'mlb', 'nba', 'epl', 'f1', 'ucl', 'laliga', 'bundesliga', 'seriea', 'ligue1', 'tpbl', 'uel', 'mls', 'nfl', 'facup', 'nationsleague', 'uecl', 'scotland'];
// The tiers: Taiwan's most followed; the big football leagues; TPBL, under them whatever's at
// stake (Jay 12-01); the rest.
const WATCH_TIER = k => (['cpbl', 'mlb', 'nba', 'epl', 'f1', 'ucl'].includes(k) ? 0 : ['laliga', 'bundesliga', 'seriea', 'ligue1'].includes(k) ? 1 : k === 'tpbl' ? 1.5 : 2);
// `bounds`: a league's season ({ from, to } days, lib/bounds.mjs) or null; `day` today.
export function stakesOf(bounds, day) {
  if (!bounds) return 0;
  const [from, to, now] = [bounds.from, bounds.to, day].map(d => Date.parse(`${d}T00:00:00Z`));
  const gone = to > from ? (now - from) / (to - from) : 0;
  // (Past its last day: nothing at stake any more.)
  return gone > 1 ? 0 : gone >= 0.75 ? 2 : gone >= 0.5 ? 1 : 0;
}
export function byStakes(keys, boundsOf, day) {
  const watch = k => (TAIWAN_WATCH.indexOf(k) + 1 || TAIWAN_WATCH.length + 1);
  // (A cup's only at its end, the late rounds: its days span its rounds months apart, the FA Cup's two seasons.)
  const stakes = new Map(keys.map(k => [k, stakesOf(boundsOf(k), day)]).map(([k, x]) => [k, LEAGUES[k]?.cup && x < 2 ? 0 : x]));
  // (A league's last quarter, a title or play-offs being settled, lifts it a tier: MLS's run-in, the F1 finale.)
  // (Not TPBL's: under the big football leagues even in its play-offs, Jay 12-01.)
  const tier = k => (k === 'tpbl' ? WATCH_TIER(k) : Math.max(0, WATCH_TIER(k) - (stakes.get(k) === 2 ? 1 : 0)));
  return [...keys].sort((a, b) => tier(a) - tier(b) || stakes.get(b) - stakes.get(a) || watch(a) - watch(b));
}

// Where a league is in its season on `day`, from its game days this season
// (Taipei dates; null not read yet): 'on' a game within two weeks, 'break'
// its next one further off (between rounds or windows), 'over' none left
// (中華職棒 the day after its 台灣大賽). Unread counts as on.
export const SEASON_NEAR = 14;
export function seasonState(days, day) {
  if (!days) return 'on';
  const near = new Date(Date.parse(`${day}T00:00:00Z`) + SEASON_NEAR * 86_400_000).toISOString().slice(0, 10);
  let next = null;
  for (const d of days) if (d >= day && (!next || d < next)) next = d;
  return !next ? 'over' : next <= near ? 'on' : 'break';
}
// Between seasons on `day` (Jay 12-09: MLB's 總冠軍機率 in December is next season's, "tag it as
// next season before next season actually started"): inside the long gap between two seasons'
// games (over two months: no mid-season break is that long, MLS's 2026 World Cup pause 52 days),
// after the last game with no next one listed, or before the first one listed.
// (No next one listed while its season's last possible day is still to come: a play-off round not
// listed yet, never between seasons; seasonWithin.)
// → false, or { opens } (the first game day listed after it, null when none is).
export const OFF_GAP = 60;
export function offSeason(days, day, bounds = null) {
  if (!days) return false;
  let prev = null;
  let next = null;
  for (const d of days) {
    if (d <= day && (!prev || d > prev)) prev = d;
    if (d > day && (!next || d < next)) next = d;
  }
  if (!prev && !next) return false;
  if (!next && bounds && day <= bounds.to) return false;
  const gap = prev && next ? (Date.parse(`${next}T00:00:00Z`) - Date.parse(`${prev}T00:00:00Z`)) / 86_400_000 : Infinity;
  return gap > OFF_GAP ? { opens: next } : false;
}
// Every list of leagues (賽事's rail, 全部's groups, 首頁's leagues and sport
// chips; Jay 2026-10-28, 中華職棒 still first the day its season ended):
// those in season first, then those on a break, those whose season is over
// last; inside each, the order they came in (the person's own, then byStakes).
const SEASON_RANK = { on: 0, break: 1, over: 2 };
export function bySeason(keys, stateOf) {
  const rank = new Map(keys.map(k => [k, SEASON_RANK[stateOf(k)] ?? 0]));
  return [...keys].sort((a, b) => rank.get(a) - rank.get(b));
}
// A league's state from its listed days, kept to its season's bounds: no game left on its list
// while its last possible day (play-offs included) is still to come is never over: in season when
// it played within the last two weeks (a play-off round's games not listed yet), else a break.
// (MLS, its conference finals unlisted on the phone's copy, read over, then a break, behind the
// leagues in season, Jay 12-08: "it's in playoff".)
export function seasonWithin(read, bounds, day, days = null) {
  if (read !== 'over' || !bounds || day > bounds.to) return read;
  const since = new Date(Date.parse(`${day}T00:00:00Z`) - SEASON_NEAR * 86_400_000).toISOString().slice(0, 10);
  return [...(days || [])].some(d => d >= since && d <= day) ? 'on' : 'break';
}
// The leagues followed, among themselves: what's at stake first (a title or play-offs being
// settled), then how watchable in Taiwan; never the order they were followed in (Jay 12-08:
// "don't put it in my order").
export function byStakesMine(keys, boundsOf, day) {
  const watch = k => TAIWAN_WATCH.indexOf(k) + 1 || TAIWAN_WATCH.length + 1;
  const stakes = new Map(keys.map(k => [k, LEAGUES[k]?.cup && stakesOf(boundsOf(k), day) < 2 ? 0 : stakesOf(boundsOf(k), day)]));
  return [...keys].sort((a, b) => stakes.get(b) - stakes.get(a) || watch(a) - watch(b));
}
// 賽事's rail (and 全部's groups): the leagues followed together in front, then the rest; each
// group in season first, then on a break, then over (Jay 12-08: "put my followed league somewhere
// separate from the long list", "still separate in and off season").
export const railOrder = (mine, rest, stateOf) => [...bySeason(mine, stateOf), ...bySeason(rest, stateOf)];
