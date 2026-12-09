// A player's or driver's career (his page's 資料 and 數據, Jay 2026-10-31):
// every team he has played for and when, each season's numbers, how he came
// into the league (draft, debut, years in it) and what he has won.
// - NBA and MLB: ESPN's seasons (athletes/<id>/stats, the proxy's
//   espn-career trim), each with its team.
// - Football: ESPN's season log (athletes/<id>/statisticslog, read by the
//   phone): each club a run of seasons, his senior national side (FotMob's
//   career refuses since 12-07: never around its lock).
// - F1: Jolpica's teams for him and the years with each.
import { getJson, COMMON, standings } from './espn.mjs';
import { LEAGUES } from './leagues.mjs';
import { jolpicaDriverId } from './f1.mjs';
import { teamNameZh } from '#kit/names.mjs';
import * as kitLogos from '#kit/logos.mjs';

const DAY = 86_400_000;
const JOLPICA = 'https://api.jolpi.ca/ergast/f1';
const CORE_SOCCER = 'https://sports.core.api.espn.com/v2/sports/soccer';

// "2017: Rd 1, Pk 13 (DEN)" → { year, round, pick, abbr }, or null (undrafted, or not said).
export function draftOf(text) {
  const m = /^(\d{4}):\s*Rd\s*(\d+),\s*Pk\s*(\d+)\s*\(([A-Za-z0-9]+)\)/.exec(String(text || '').trim());
  return m ? { year: Number(m[1]), round: Number(m[2]), pick: Number(m[3]), abbr: m[4] } : null;
}
// "10th Season" → 10, or null.
export const seasonsIn = text => Number(/^(\d+)(st|nd|rd|th)\s+season/i.exec(String(text || '').trim())?.[1]) || null;

// One team's run of seasons: consecutive seasons with the same team, the
// newest first. `rows` oldest first ({ year, team: { id }, games }).
export function stintsOf(rows, sameTeam = (a, b) => a.team.id === b.team.id) {
  const out = [];
  for (const r of rows) {
    const last = out.at(-1);
    // (A run under two names that are one in Chinese is shown by its newest: Brooklyn's.)
    if (last && sameTeam(last, r) && r.year - last.to <= 1) Object.assign(last, { team: r.team, to: r.year, seasons: last.seasons + 1, games: last.games + (r.games || 0) });
    else out.push({ team: r.team, from: r.year, to: r.year, seasons: 1, games: r.games || 0 });
  }
  return out.reverse();
}

// ESPN's seasons (the regular season's category): { labels, longs, seasons
// (newest first: { season, year, team, cells }), teams (stints) }, or null.
// A season split by a trade is a row a team (ESPN's total of it left out).
// A franchise that moved or was renamed keeps its id, but each name is a
// team of its own (Durant's Seattle SuperSonics 2007–08, then the Thunder),
// unless it's the same team in Chinese (New Jersey and Brooklyn's 籃網: one).
// `key`: the league (nba, mlb), for those names and old badges.
const oneLine = n => String(n || '').replace(/\s+/g, ' ').trim();
export function parseEspnCareer(data, sport, key = '') {
  const c = data?.categories?.[0];
  if (!c?.labels?.length || !c.statistics?.length) return null;
  const byKey = new Map();
  for (const [slug, t] of Object.entries(data.teams || {})) {
    byKey.set(slug, t);
    if (t?.id != null) byKey.set(String(t.id), t);
  }
  // (ESPN's logo for a name left behind is today's, padded into a big square
  // (/guid/…/default.png): the old badge, else today's trimmed one.)
  const padded = url => /\/guid\/[^/]+\/logos\//.test(url || '');
  const logoOf = (t, id, name) => {
    const url = t.logo || t.logos?.[0]?.href || '';
    if (!padded(url)) return url;
    return kitLogos.formerLogo(key, name) || Object.values(data.teams || {}).find(o => String(o?.id) === id && o.logo && !padded(o.logo))?.logo || url;
  };
  const gp = c.labels.indexOf('GP');
  const rows = c.statistics
    .filter(x => x?.teamId && x.season?.year)
    .map(x => {
      const t = byKey.get(x.teamSlug) || byKey.get(String(x.teamId)) || {};
      const id = String(x.teamId);
      const name = oneLine(t.displayName);
      // (The NBA's season by its second year: 2017-18 is 2018.)
      return {
        season: x.season.displayName || String(x.season.year),
        year: Number(x.season.year),
        team: { id, name, short: oneLine(t.shortDisplayName), abbr: t.abbreviation || '', logo: logoOf(t, id, name) },
        games: Number(x.stats?.[gp]) || 0,
        cells: c.labels.map((label, i) => ({ label, long: c.displayNames?.[i] || '', value: x.stats?.[i] ?? '' }))
      };
    })
    .sort((a, b) => a.year - b.year);
  if (!rows.length) return null;
  // (Seasons ESPN names by one year, as MLB's, are that year alone.)
  const split = sport === 'basketball' && rows.some(r => /^\d{4}-\d{2}$/.test(r.season));
  const zhOf = t => teamNameZh(key, t.name, sport)?.short || t.name;
  const sameTeam = (a, b) => a.team.id === b.team.id && (a.team.name === b.team.name || zhOf(a.team) === zhOf(b.team));
  return {
    labels: c.labels,
    longs: c.displayNames || [],
    pitching: c.labels.includes('ERA'),
    seasons: [...rows].reverse(),
    // A stint's years as the seasons began and ended (the NBA's 2017-18 to 2021-22: 2017–2022).
    teams: stintsOf(rows, sameTeam).map(s => ({ ...s, from: split ? s.from - 1 : s.from }))
  };
}

// The league's team for a draft's abbreviation (its table's rows), or null.
async function teamByAbbr(league, abbr) {
  const groups = await standings(league).catch(() => null);
  return (groups || []).flatMap(g => g.rows || []).find(r => r.abbr === abbr) || null;
}

async function espnCareer(league, id, a) {
  const l = LEAGUES[league];
  const [data, draft] = await Promise.all([
    getJson(`${COMMON}/${l.espn}/athletes/${encodeURIComponent(id)}/stats`, { ttl: 12 * 3_600_000, trim: 'espn-career' }).catch(() => null),
    draftOf(a.draft) ? teamByAbbr(league, draftOf(a.draft).abbr) : null
  ]);
  const career = parseEspnCareer(data, l.sport, l.play || league);
  return { ...(career || {}), draftTeam: draft };
}

// A senior national side (England, not England U21 or its Olympic team).
const SENIOR_SIDE = n => !/\bU-?\d{2}\b|olympic|\bB$/i.test(n || '');
// Leagues played in one calendar year (Norway's 2017), not across two (2019-20 the Bundesliga's "2019").
const CALENDAR = /^(nor|swe|fin|isl|irl|usa|can|bra|arg|chi|col|uru|par|per|ecu|bol|ven|jpn|kor|chn)\./;
// The season a league is in now: a split one starts in July.
const seasonNow = (slug, now) => (CALENDAR.test(slug) ? now.getFullYear() : now.getMonth() >= 6 ? now.getFullYear() : now.getFullYear() - 1);
// ESPN's season log in the page's shape: { teams (clubs, newest first), national (his senior side), seasons: [], labels: [] }.
// log: statisticslog's entries; teams: { id: { name, logo, national } }. A friendly's team is no spell.
export function parseEspnSoccerCareer(log, teams, now = new Date()) {
  const seen = [];
  for (const e of log?.entries || []) {
    const [, slug, yr] = /leagues\/([^/]+)\/seasons\/(\d{4})/.exec(e?.season?.$ref || '') || [];
    if (!slug || /friendly|challenge/.test(slug)) continue;
    for (const x of e.statistics || []) {
      const id = /teams\/(\d+)/.exec(x?.team?.$ref || '')?.[1];
      if (x?.type === 'team' && id && teams[id]) seen.push({ year: Number(yr), slug, id });
    }
  }
  const first = new Map();
  for (const r of seen) if (!first.has(r.id) || r.year < first.get(r.id)) first.set(r.id, r.year);
  // A club's own league (not a cup or Europe's): whether its seasons are years or two halves.
  const home = id => seen.find(r => r.id === id && /^[a-z]{3}\.\d$/.test(r.slug))?.slug || seen.find(r => r.id === id)?.slug || '';
  const team = id => ({ id: '', espn: id, name: teams[id].name, logo: teams[id].logo });
  const rows = [...new Map(seen.filter(r => !teams[r.id].national).map(r => [`${r.year}:${r.id}`, r])).values()].sort((x, y) => x.year - y.year || first.get(x.id) - first.get(y.id));
  // (The same club's seasons one run, a season missing from the log or not; another club between, two.)
  const runs = [];
  for (const r of rows) {
    const last = runs.at(-1);
    if (last?.id === r.id) Object.assign(last, { to: r.year, seasons: r.year - last.from + 1 });
    else runs.push({ id: r.id, from: r.year, to: r.year, seasons: 1 });
  }
  const clubs = runs.reverse().map(x => {
    const slug = home(x.id);
    return { team: team(x.id), from: x.from, to: x.to >= seasonNow(slug, now) ? null : x.to + (CALENDAR.test(slug) ? 0 : 1), seasons: x.seasons, games: 0 };
  });
  // (Only one spell open: the newest.)
  clubs.forEach((x, i) => i && x.to == null && (x.to = clubs[i - 1].from));
  const sides = [...new Set(seen.filter(r => teams[r.id].national && SENIOR_SIDE(teams[r.id].name)).map(r => r.id))];
  const national = sides.slice(0, 1).map(id => {
    const years = seen.filter(r => r.id === id).map(r => r.year);
    const to = Math.max(...years);
    return { team: team(id), from: Math.min(...years), to: to >= now.getFullYear() - 1 ? null : to, games: 0 };
  });
  return clubs.length || national.length ? { teams: clubs, national, seasons: [], labels: [] } : null;
}

async function espnSoccerCareer(id) {
  const opts = { ttl: 12 * 3_600_000 };
  const log = await getJson(`${CORE_SOCCER}/athletes/${encodeURIComponent(id)}/statisticslog?lang=en&region=us`, opts);
  // Each team once (its newest season's record): name, badge, a country or a club.
  const refs = new Map();
  for (const e of log?.entries || []) for (const x of e.statistics || []) {
    const tid = /teams\/(\d+)/.exec(x?.team?.$ref || '')?.[1];
    if (tid && x.type === 'team' && !/friendly|challenge/.test(x.team.$ref)) refs.set(tid, x.team.$ref.replace(/^http:/, 'https:'));
  }
  const teams = Object.fromEntries(
    (await Promise.all([...refs].map(([tid, ref]) => getJson(ref, { ttl: 7 * DAY }).then(t => [tid, { name: t?.displayName || '', logo: t?.logos?.[0]?.href || '', national: Boolean(t?.isNational) }], () => null)))).filter(t => t && t[1].name)
  );
  return parseEspnSoccerCareer(log, teams);
}

// A driver's teams (Jolpica: each team he drove for, the seasons with it).
async function f1Career(a) {
  const id = await jolpicaDriverId(a.name);
  if (!id) return null;
  const opts = { ttl: 12 * 3_600_000 };
  const teams = (await getJson(`${JOLPICA}/drivers/${id}/constructors.json?limit=30`, opts))?.MRData?.ConstructorTable?.Constructors || [];
  // (One after another: Jolpica turns away more than a few at once, and a team missing would make a wrong timeline.)
  const runs = [];
  for (const c of teams) runs.push(await getJson(`${JOLPICA}/drivers/${id}/constructors/${c.constructorId}/seasons.json?limit=40`, opts).then(d => ({ c, years: (d?.MRData?.SeasonTable?.Seasons || []).map(s => Number(s.season)) })));
  const rows = runs.flatMap(({ c, years }) => years.map(year => ({ year, team: { id: c.constructorId, name: c.name }, games: 0 }))).sort((x, y) => x.year - y.year || x.team.id.localeCompare(y.team.id));
  return rows.length ? { teams: stintsOf(rows) } : null;
}

// The whole career for a player's page, or null (nothing found: no cards).
export async function playerCareer(league, id, a) {
  const sport = LEAGUES[league]?.sport;
  if (sport === 'racing') return league === 'f1' ? f1Career(a) : null;
  if (sport === 'soccer') return espnSoccerCareer(id);
  if (sport === 'basketball' || sport === 'baseball') return LEAGUES[league].espn ? espnCareer(league, id, a) : null;
  return null;
}
