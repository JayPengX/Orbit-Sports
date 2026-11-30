// Search in 賽事: leagues by name (in either language), and teams and players
// from ESPN's search (site.api.espn.com/apis/search/v2), each placed in the
// league Orbit Sports knows it by (ESPN's league id in the result's uid,
// "s:40~l:46~t:2" = the NBA's team 2).
import { LEAGUES } from './leagues.mjs';
import { teamLogo } from '#kit/logos.mjs';

// ESPN's league ids, by Orbit Sports' league key's (from each scoreboard's league id).
export const ESPN_LEAGUE_ID = { mlb: '10', nba: '46', epl: '700', seriea: '730', bundesliga: '720', ligue1: '710', ucl: '775', uel: '776', uecl: '20296', scotland: '735', mls: '770', facup: '3918', nationsleague: '2395', f1: '2030', laliga: '740', nfl: '28' };
const BY_ID = Object.fromEntries(Object.entries(ESPN_LEAGUE_ID).map(([k, id]) => [id, k]));
// Soccer's clubs and players carry no league id ("s:600~t:382"): their
// default league's slug ("eng.1", sport "soccer") says which one.
const BY_PATH = Object.fromEntries(Object.entries(LEAGUES).filter(([, l]) => l.espn).map(([k, l]) => [l.espn, k]));

const norm = s => String(s || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim();

// Leagues whose name (Chinese or English) or key has the words typed.
// (Also the names people type for them: 「中職」 found nothing, 11-12.)
const ALSO = { cpbl: ['中職'], mlb: ['美職', '大聯盟'], nba: ['美國職籃', '美職籃'], epl: ['英格蘭超級聯賽'], ucl: ['歐洲冠軍聯賽'], uel: ['歐洲聯賽'], mls: ['美國職業足球大聯盟'], f1: ['方程式賽車'], laliga: ['西班牙甲級聯賽', '西甲聯賽', 'La Liga'], nfl: ['美式足球', '國家美式足球聯盟', '美足', '超級盃'], tpbl: ['台灣職籃', '職籃', '台灣籃球', '臺灣職業籃球'] };
export function findLeagues(query) {
  const q = norm(query);
  if (!q) return [];
  return Object.keys(LEAGUES).filter(k => [k, LEAGUES[k].zh, LEAGUES[k].en, ...(ALSO[k] || [])].some(x => norm(x).includes(q)));
}

// ESPN's answer: { teams: [{ league, id, name, logo }], players: [...] }, only
// those of leagues Orbit Sports has, and footballers of other leagues
// unplaced ({ league: null, slug }: a European cup may have them).
export function parseSearch(data) {
  const out = { teams: [], players: [] };
  for (const r of data?.results || []) {
    const list = r.type === 'team' ? out.teams : r.type === 'player' ? out.players : null;
    if (!list) continue;
    for (const c of r.contents || []) {
      const id = /~[at]:(\d+)/.exec(c.uid || '')?.[1];
      const lid = /l:(\d+)~/.exec(c.uid || '')?.[1];
      const league = (lid && BY_ID[lid]) || (c.sport && c.defaultLeagueSlug && BY_PATH[`${c.sport}/${c.defaultLeagueSlug}`]);
      // A men's club (or its player) in a league Orbit Sports doesn't have
      // (Benfica's Portuguese Liga): kept unplaced (league null, its
      // league's slug), for its European cup to place it (placeTeams, placePlayers).
      const unplaced = !league && c.sport === 'soccer' && c.defaultLeagueSlug && !/(^|\.)w|women|youth|u\d{2}|friendly/i.test(c.defaultLeagueSlug);
      if (!id || (!unplaced && (!league || !LEAGUES[league]))) continue;
      if (unplaced) {
        list.push({ league: null, slug: c.defaultLeagueSlug, id, name: c.displayName || '', sub: c.subtitle || c.description || '', logo: c.image?.default || c.image?.defaultDark || null });
        continue;
      }
      // An NBA team's logo is NBA.com's (the kit's), as everywhere.
      const logo = league === 'nba' && r.type === 'team' ? teamLogo('nba', c.displayName) : c.image?.default || c.image?.defaultDark || null;
      list.push({ league, id, name: c.displayName || '', sub: c.subtitle || c.description || '', logo });
    }
  }
  return out;
}

// The unplaced clubs placed in the European cup they play in this season
// (`cups`: a club's id → 'ucl' | 'uel' | 'uecl'), the rest left out.
export const placeTeams = (teams, cups) => teams.map(x => (x.league ? x : cups.get(String(x.id)) ? { ...x, league: cups.get(String(x.id)) } : null)).filter(Boolean);
// The unplaced footballers placed in their club's European cup (`clubOf`:
// a player's club id, from their league's slug and id), the first few only
// (each is a read), the rest left out.
export async function placePlayers(players, cups, clubOf, most = 6) {
  let asked = 0;
  const out = await Promise.all(
    players.map(async x => {
      if (x.league) return x;
      if (asked++ >= most) return null;
      const club = await clubOf(x.slug, x.id).catch(() => null);
      return club && cups.get(String(club)) ? { ...x, league: cups.get(String(club)) } : null;
    })
  );
  return out.filter(Boolean);
}
