// 節目表, a service at a time (Jay 12-29: "make it as extensive as existing ELTA, Apple TV").
// ELTA's is its own list of programs. Hami Video's is that list's on the channels it carries,
// with the games it has by itself. Every other service has no list of its own to read: its
// guide is its leagues' games it's known to show (tv.mjs tvOf), nothing guessed.
import { hamiChannel } from './broadcast.mjs';

// The leagues each service shows (kit BROADCAST and lib/broadcast.mjs), read a day at a time.
export const GUIDE_LEAGUES = {
  hami: ['nba', 'cpbl'],
  cpbltv: ['cpbl'],
  appletv: ['mls'],
  netflix: ['nfl'],
  videoland: ['nba', 'cpbl', 'tpbl'],
  dazn: ['laliga', 'cpbl'],
  leaguepass: ['nba'],
  gamepass: ['nfl'],
  youtube: ['tpbl']
};
// ELTA's showings on the channels Hami Video carries, each channel at its page there.
export const hamiShows = shows =>
  shows.map(p => ({ ...p, channels: p.channels.map(c => ({ ...c, link: hamiChannel(c.ch, p.league) })).filter(c => c.link) })).filter(p => p.channels.length);
// The games among `events` the service shows, by the clock (`tvOf`: tv.mjs's). A game Hami has
// from ELTA's channel is in hamiShows already (`own`), whichever list named it there. A game's end is its status, not a clock: two and
// a half hours stands in for one not begun.
export const gameShows = (svc, events, tvOf, own = []) =>
  events
    .filter(e => GUIDE_LEAGUES[svc]?.includes(e.league) && e.status?.state !== 'post' && !e.status?.void)
    .filter(e => !own.some(p => p.league === e.league && tvOf(e).some(b => b.svc === 'elta' && b.at === p.start && p.channels.some(c => c.ch === b.ch))))
    .map(e => ({ e, b: tvOf(e).find(b => b.svc === svc && b.exact && !(svc === 'hami' && b.via)) }))
    .filter(x => x.b)
    .map(({ e, b }) => ({ e, b, league: e.league, start: Date.parse(e.start), end: e.status?.state === 'in' ? Infinity : Date.parse(e.start) + 150 * 60_000, teams: [], title: '', channels: [] }))
    .sort((a, b) => a.start - b.start);
