// 賽事's 焦點賽事: the day's biggest game, the same for everyone (never what a person opens: that's
// 首頁's), and only a game that stands out, its reason said on the card. A day with none has no such
// card (Jay 12-28: Grizzlies at Lakers led with no word of why, and another phone had the Warriors).
import { LEAGUES } from './leagues.mjs';
import { worth, bigGame, finalGame, bigClub, PRESTIGE } from './picks.mjs';
import { shortGroup, groupName } from './stage.mjs';

// The leagues whose tables can make a headline (a small league's top two don't lead the day).
export const HEADLINE_LEAGUES = new Set(Object.keys(PRESTIGE).filter(k => PRESTIGE[k] >= 0.2));
// Near the top of its table: the first third, never past 4th (a group of four's 3rd is no top side).
const nearTop = r => Boolean(r) && r.n > 1 && r.pos <= Math.min(4, Math.ceil(r.n / 3));
// Half a table's worth of games in before its places mean anything (picks.mjs tableWeight's 0.5).
const settled = r => !Number.isFinite(r?.gp) || r.gp >= 8;

// Why a game stands out: 'final', 'big' (a play-off, a series), 'race', 'stakes' (a season's last games,
// a place still to win), 'top' (two sides near the top), 'clubs' (two famous ones), 'tight' (close,
// late, on now); '' for an ordinary game.
export function headlineReason(e, { tables = {}, now = Date.now() } = {}) {
  if (e.kind !== 'match') return e.sessionKey === 'Race' ? 'race' : '';
  if (!HEADLINE_LEAGUES.has(e.league) && !bigGame(e)) return '';
  if (finalGame(e)) return 'final';
  if (bigGame(e)) return 'big';
  const rows = [e.away, e.home].map(s => tables[e.league]?.[s?.id]);
  if (rows.some(r => r?.stake === 1) && !rows.some(r => r?.idle)) return 'stakes';
  if (rows.every(r => nearTop(r) && settled(r))) return 'top';
  if (bigClub(e.league, e.away) && bigClub(e.league, e.home)) return 'clubs';
  return worth(e, { tables, now }).reasons.includes('tight') ? 'tight' : '';
}
// The day's headline: { event, reason }, or null. A game over leads only once no other that stands out is left.
export function headline(events, { tables = {}, now = Date.now() } = {}) {
  const ctx = { tables, now };
  const best = events
    .filter(e => !e.status?.void)
    .map(e => ({ event: e, reason: headlineReason(e, ctx) }))
    .filter(x => x.reason)
    .map(x => ({ ...x, over: x.event.status?.state === 'post' ? 1 : 0, w: worth(x.event, ctx).score }))
    .sort((x, y) => x.over - y.over || y.w - x.w)[0];
  return best ? { event: best.event, reason: best.reason } : null;
}
// The reason in words, for the sides in the order the card has them. (A final's round and a race's
// session are on the card already: nothing said twice.)
export function headlineWords({ event: e, reason }, sides, { tables = {}, lang = 'zh' } = {}) {
  const en = lang === 'en';
  const words = { stakes: ['季末搶名次', 'Places still to play for'], clubs: ['豪門對決', 'Two of the biggest clubs'], tight: ['最後關頭，比分很近', 'Close, and late on'] }[reason];
  if (words) return words[en ? 1 : 0];
  if (reason !== 'top') return '';
  const [a, b] = sides.map(s => tables[e.league][s.id]);
  const group = r => (/20\d\d/.test(r.group || '') || !r.group ? '' : shortGroup(groupName(r.group, lang)));
  const nth = n => (en ? ['1st', '2nd', '3rd', '4th'][n - 1] : `第 ${n} 名`);
  // (A table of the whole league is named after it: no group to say.)
  const whole = r => r.n > 15 || !group(r) || group(r) === LEAGUES[e.league]?.name;
  if (whole(a) && whole(b)) return en ? `${nth(a.pos)} v ${nth(b.pos)} in the table` : `${nth(a.pos)}對${nth(b.pos)}`;
  if (a.group === b.group) return en ? `${nth(a.pos)} v ${nth(b.pos)} in the ${group(a)}` : `${group(a)}${nth(a.pos)}對${nth(b.pos)}`;
  return en ? `${nth(a.pos)} in the ${group(a)} v ${nth(b.pos)} in the ${group(b)}` : `${group(a)}${nth(a.pos)}對${group(b)}${nth(b.pos)}`;
}
