// A player's or driver's career (his page's 資料 and 數據, Jay 2026-10-31):
// every team he has played for and when, each season's numbers, how he came
// into the league (draft, debut, years in it) and what he has won.
// - NBA and MLB: ESPN's seasons (athletes/<id>/stats, the proxy's
//   espn-career trim), each with its team.
// - Football: ESPN's season log (athletes/<id>/statisticslog, read by the
//   phone): each club a run of seasons, his senior national side.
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
    // (A team of the NBA today in NBA.com's primary mark, as the scoreboards: ESPN's Celtics file is the old shamrock, Jay 12-28.)
    const current = key === 'nba' && kitLogos.NBA_ID[name] ? kitLogos.teamLogo('nba', name) : '';
    if (current) return current;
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

// ---- A footballer's honours: his English Wikipedia article's 榮譽 section ----
// (FotMob's trophies went with FotMob, 12-09; ESPN keeps none for football.)
// ESPN's id to his Wikidata item (P3681, ESPNFC.com player ID), its English
// article, its Honours section's wikitext. Only what a club or his senior side
// won: no individual award, no runner-up, no youth side.
const WIKIDATA = 'https://www.wikidata.org/w/api.php';
const ENWIKI = 'https://en.wikipedia.org/w/api.php';
// A competition in the words our trophy names use (Wikipedia's link or label).
const TROPHY_KEY = [
  [/^(UEFA )?Champions League$|^European Cup$/i, 'Champions League'],
  [/^(UEFA )?Europa League$|^UEFA Cup$/i, 'Europa League'],
  [/^(UEFA )?(Europa )?Conference League$/i, 'Conference League'],
  [/^(UEFA )?Super Cup$/i, 'UEFA Super Cup'],
  [/^(FA )?Community Shield$/i, 'Community Shield'],
  [/^DFB[- ]Pokal$/i, 'DFB Pokal'],
  [/^La ?Liga$/i, 'LaLiga'],
  [/^(Fußball-)?Bundesliga( \(Germany\))?$/i, 'Bundesliga'],
  [/^(FIFA )?Club World Cup$/i, 'Club World Cup'],
  [/^FIFA World Cup$/i, 'World Cup'],
  [/^UEFA European Championship$|^UEFA Euro( \d{4})?$/i, 'EURO'],
  [/^Copa Am[ée]rica$/i, 'Copa America'],
  [/^(AFC )?Asian Cup$/i, 'Asian Cup'],
  [/^(EFL|Football League|League) Cup$/i, 'EFL Cup']
];
const trophyKey = name => TROPHY_KEY.find(([re]) => re.test(name))?.[1] || name;
// Nested templates and references out, a link as its words ([[A|B]] → B).
function wikiPlain(text) {
  let t = String(text || '').replace(/<!--[\s\S]*?-->/g, '').replace(/<ref[^>/]*\/>/gi, '').replace(/<ref[^>]*>[\s\S]*?<\/ref>/gi, '');
  for (let i = 0; i < 6 && /\{\{/.test(t); i++) t = t.replace(/\{\{[^{}]*\}\}/g, '');
  return t.replace(/\[\[(?:[^|\]]*\|)?([^\]]*)\]\]/g, '$1').replace(/'''?/g, '').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
}
// A link's own article name where it has one (the competition, not its label).
const linkTarget = text => /^\s*\[\[([^|\]#]+)/.exec(text)?.[1]?.trim() || '';
const SKIP_GROUP = /orders?\b|records?|decorations?|personal|manager|coach|\bU-?\d{2}\b|youth|reserves?|\bB\b/i;
const INDIVIDUAL_GROUP = /individual|awards?/i;
const HEADING_ONLY = /^(club|clubs|international|national team|team)$/i;
// "2022–23" → 2022/2023; a single year as it is.
const seasonOf = (a, b) => (b ? `${a}/${b.length === 2 ? a.slice(0, 2) + b : b}` : a);

// What a trophy weighs (individual awards on the same scale, INDIVIDUAL: the
// Ballon d'Or above all, a big award under a league title, over a cup).
// A footballer's page leads with what matters most, as
// an NBA player's leads with his titles and MVPs (Jay 12-28: Haaland's list
// opened on the Austrian league, the Champions League near its end).
const TEAM_RANK = [
  [/^World Cup$/, 100],
  [/^Champions League$/, 95],
  [/^(EURO|Copa America)$/, 90],
  [/^(Premier League|LaLiga|Serie A|Bundesliga|Ligue 1)$/, 85],
  [/^(Club World Cup|Africa Cup of Nations|Asian Cup)$|olympic|intercontinental cup/i, 75],
  [/^Europa League$/, 70],
  [/^(FA Cup|Copa del Rey|Coppa Italia|DFB Pokal|Coupe de France)$/, 77],
  [/^(Conference League|UEFA Super Cup)$|nations league/i, 58],
  [/^EFL Cup$/, 45],
  [/super ?cup|supercopa|supercoppa|supercup|shield|trophée des champions|supertaça/i, 30],
  [/\b(cup|pokal|coppa|copa|coupe|taça|beker|trophy)\b/i, 40],
  [/./, 50] // another country's league
];
const teamRank = name => TEAM_RANK.find(([re]) => re.test(name))[1];
// The individual awards a page names in Taiwan's words, by weight: [pattern,
// weight, name, 中文]. One not here counts for little; a month's, a goal's, a
// magazine's ranking, a team of the season and the like are left out (MINOR).
const INDIVIDUAL = [
  [/^Ballon d'Or$/i, 100, "Ballon d'Or", '金球獎'],
  [/^(The Best )?FIFA (Men's )?(World )?Player( of the Year)?$|^The Best FIFA Men's Player$/i, 96, 'The Best FIFA Player', 'FIFA 年度最佳球員'],
  [/World Cup Golden Ball/i, 88, 'World Cup Golden Ball', '世界盃金球獎'],
  [/^European Golden Shoe$/i, 84, 'European Golden Shoe', '歐洲金靴'],
  [/^UEFA (Men's )?Player of the Year|^UEFA Best Player in Europe/i, 84, 'UEFA Player of the Year', '歐足聯年度最佳球員'],
  [/World Cup Golden Boot/i, 80, 'World Cup Golden Boot', '世界盃金靴'],
  [/^Premier League Player of the Season$/i, 80, 'Premier League Player of the Season', '英超賽季最佳球員'],
  [/^La ?Liga (Best Player|Player of the Season)$/i, 80, 'LaLiga Player of the Season', '西甲賽季最佳球員'],
  [/^Serie A (Footballer of the Year|Most Valuable Player|Best Player)$/i, 80, 'Serie A Player of the Season', '義甲賽季最佳球員'],
  [/^Bundesliga Player of the Season$/i, 80, 'Bundesliga Player of the Season', '德甲賽季最佳球員'],
  [/^(UNFP )?Ligue 1 Player of the Year$/i, 80, 'Ligue 1 Player of the Year', '法甲年度最佳球員'],
  [/^PFA Players' Player of the Year$/i, 72, "PFA Players' Player of the Year", 'PFA 球員票選年度最佳'],
  [/^Gerd Müller Trophy$/i, 76, 'Gerd Müller Trophy', '蓋德穆勒獎（年度最佳射手）'],
  [/^Yashin Trophy$/i, 76, 'Yashin Trophy', '雅辛獎（年度最佳門將）'],
  [/Champions League (top scorer|top goalscorer)/i, 76, 'Champions League top scorer', '歐冠金靴'],
  [/(European Championship|EURO).*Player of the Tournament/i, 76, 'EURO Player of the Tournament', '歐洲盃最佳球員'],
  [/^FWA Footballer of the Year$/i, 76, 'FWA Footballer of the Year', '英格蘭足球記者協會年度最佳'],
  [/^Premier League Golden Boot$/i, 79, 'Premier League Golden Boot', '英超金靴'],
  [/^Pichichi Trophy$/i, 79, 'Pichichi Trophy', '西甲金靴（皮奇奇獎）'],
  [/^Capocannoniere$|^Serie A top scorer$/i, 79, 'Serie A top scorer', '義甲金靴'],
  [/^Bundesliga top scorer$|Torjägerkanone/i, 79, 'Bundesliga top scorer', '德甲金靴'],
  [/^Ligue 1 top scorer$/i, 79, 'Ligue 1 top scorer', '法甲金靴'],
  [/^Kopa Trophy$/i, 72, 'Kopa Trophy', '柯帕獎（年度最佳年輕球員）'],
  [/Champions League Forward of the Season/i, 72, 'Champions League Forward of the Season', '歐冠賽季最佳前鋒'],
  [/Champions League Midfielder of the Season/i, 72, 'Champions League Midfielder of the Season', '歐冠賽季最佳中場'],
  [/Champions League Defender of the Season/i, 72, 'Champions League Defender of the Season', '歐冠賽季最佳後衛'],
  [/Champions League Goalkeeper of the Season/i, 72, 'Champions League Goalkeeper of the Season', '歐冠賽季最佳門將'],
  [/^Premier League Young Player of the Season$/i, 60, 'Premier League Young Player of the Season', '英超賽季最佳年輕球員'],
  [/^PFA Young Player of the Year$/i, 60, 'PFA Young Player of the Year', 'PFA 年度最佳年輕球員'],
  [/^Golden Boy$/i, 60, 'Golden Boy', '金童獎'],
  [/FIFPRO (Men's )?World 11|FIFA (FIFPRO )?Men's World 11/i, 66, "FIFPRO Men's World 11", 'FIFPRO 年度世界最佳陣容'],
  [/^UEFA Team of the Year$/i, 60, 'UEFA Team of the Year', '歐足聯年度最佳陣容'],
  [/Nations League top scorer/i, 52, 'Nations League top scorer', '歐國聯射手王']
];
const MINOR = /silver (ball|boot)|bronze (ball|boot)|of the month|goal of|\bfans?'?\b|rookie|team of the|squad of the|dream|\bXI\b|breakthrough|nominee|runners?-up|third|shortlist|iffhs|\besm\b|globe soccer|guardian|fourfourtwo|onze|\bespn\b|kicker|\bvdv\b|sports personality|sportsperson|idrettsgallaen|world soccer|\bU-?\d{2}\b|youth|record|save of|best goal|puskás|golden player|laureus/i;
// (A club's own award, "Manchester City Player of the Season": the club's, not the game's.)
const CLUB_OWN = /\b(F\.?C\.?|A\.?F\.?C\.?|C\.?F\.?)(\s|#|$)|\bclub's\b/i;
const YOUTH = /\bU-?\d{2}\b|under-\d{2}|youth|olympic/i;
const individualOf = (label, target = '') => {
  if (YOUTH.test(label) || CLUB_OWN.test(target)) return null;
  const known = INDIVIDUAL.find(([re]) => re.test(label));
  if (known) return { name: known[2], zh: known[3], rank: known[1] };
  return MINOR.test(label) || /\bF\.?C\.? /.test(label) ? null : { name: label, zh: '', rank: 35 };
};
// A list's seasons newest first, and its count.
const tidy = w => {
  const seasons = [...new Set(w.seasons)].sort().reverse();
  return { ...w, seasons, count: seasons.length > 1 ? `${seasons.length}x` : '' };
};
// The section's wikitext → { team, individual }: each a list of { name,
// count, seasons (newest first), teams, rank (zh too, an individual's) }, by
// weight, then most won, then the latest.
export function parseWikiHonours(wikitext) {
  const team = new Map();
  const solo = new Map();
  let group = '';
  let mode = '';
  for (const raw of String(wikitext || '').split('\n')) {
    const line = raw.trim();
    const head = /^={2,}\s*(.+?)\s*={2,}$/.exec(line) || /^'''([^']+?)'''\s*:?\s*$/.exec(line) || /^;\s*(.+)$/.exec(line);
    if (head) {
      const name = wikiPlain(head[1]);
      if (/^honou?rs$/i.test(name)) continue;
      if (HEADING_ONLY.test(name)) {
        mode = '';
        group = '';
        continue;
      }
      mode = INDIVIDUAL_GROUP.test(name) ? 'solo' : SKIP_GROUP.test(name) ? '' : 'team';
      group = name;
      continue;
    }
    const item = /^\*+\s*(.+)$/.exec(line);
    if (!item || !mode) continue;
    // (The name to its colon: a colon inside a link isn't it.)
    // (A ref that closes itself first: read as an opening one, it ran on to the next ref's end and took the seasons between.)
    const body = item[1].replace(/<ref[^>]*\/>/gi, '').replace(/<ref(?:\s[^>]*)?>[\s\S]*?<\/ref>/gi, '');
    let depth = 0;
    let at = -1;
    for (let i = 0; i < body.length; i++) {
      if (body.startsWith('[[', i) || body.startsWith('{{', i)) depth++, i++;
      else if (body.startsWith(']]', i) || body.startsWith('}}', i)) depth--, i++;
      else if (body[i] === ':' && depth <= 0) {
        at = i;
        break;
      }
    }
    if (at < 0) continue;
    const label = wikiPlain(body.slice(0, at));
    if (!label || /\b(runners?-up|third|fourth|finalist|nominee)\b/i.test(label)) continue;
    if (mode === 'team' && /\b(place|top scorer|golden|player|team of|best|awards?)\b/i.test(label)) continue;
    // (What he won, never what he lost: the list stops at its runner-up.)
    const list = wikiPlain(body.slice(at + 1)).split(/;|\b(?:runners?-up|third place|fourth place|finalist)\b/i)[0];
    const seasons = [...list.matchAll(/\b((?:19|20)\d{2})(?:\s*[–\-\/]\s*(\d{2}(?!\d)|(?:19|20)\d{2}))?\b/g)].map(m => seasonOf(m[1], m[2]));
    if (!seasons.length) continue;
    if (mode === 'solo') {
      const a = individualOf(label, linkTarget(body.slice(0, at)));
      if (!a) continue;
      const w = solo.get(a.name) || { ...a, seasons: [], teams: [] };
      w.seasons.push(...seasons);
      solo.set(a.name, w);
      continue;
    }
    const target = linkTarget(body.slice(0, at));
    // (Ours where we name it; else the article's own name where the label leaves out its country, 'Primera División' for Uruguay's.)
    const name = target && trophyKey(target) !== target ? trophyKey(target) : target.length > label.length && target.endsWith(label) ? target : trophyKey(label);
    const w = team.get(name) || { name, seasons: [], teams: [], rank: teamRank(name) };
    w.seasons.push(...seasons);
    if (!w.teams.includes(group)) w.teams.push(group);
    team.set(name, w);
  }
  const order = (x, y) => y.rank - x.rank || y.seasons.length - x.seasons.length || (y.seasons[0] || '').localeCompare(x.seasons[0] || '');
  return { team: [...team.values()].map(tidy).sort(order), individual: [...solo.values()].map(tidy).sort(order) };
}
// His honours by ESPN's id ({ team, individual }; nothing found: both empty, no card).
const NONE = { team: [], individual: [] };
export async function footballHonours(id) {
  const opts = { ttl: 7 * DAY };
  const found = await getJson(`${WIKIDATA}?action=query&list=search&srsearch=${encodeURIComponent(`haswbstatement:P3681=${id}`)}&srlimit=1&format=json&origin=*`, opts);
  const q = found?.query?.search?.[0]?.title;
  if (!/^Q\d+$/.test(q || '')) return NONE;
  const item = await getJson(`${WIKIDATA}?action=wbgetentities&ids=${q}&props=sitelinks&sitefilter=enwiki&format=json&origin=*`, opts);
  const title = item?.entities?.[q]?.sitelinks?.enwiki?.title;
  if (!title) return NONE;
  const page = encodeURIComponent(title);
  // (tocdata: the sections' list now, prop=sections is going.)
  const toc = await getJson(`${ENWIKI}?action=parse&page=${page}&prop=tocdata&format=json&formatversion=2&origin=*`, opts);
  const at = (toc?.parse?.tocdata?.sections || toc?.parse?.sections || []).find(x => /^honou?rs$/i.test(String(x.line || '').trim()))?.index;
  if (!at) return NONE;
  const sec = await getJson(`${ENWIKI}?action=parse&page=${page}&section=${at}&prop=wikitext&format=json&formatversion=2&origin=*`, opts);
  return parseWikiHonours(sec?.parse?.wikitext || '');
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
  if (sport === 'soccer') {
    // (His honours beside it: a failed read is no card, never no career.)
    const [career, won] = await Promise.all([espnSoccerCareer(id), footballHonours(id).catch(() => NONE)]);
    const honours = { awards: won.team, individual: won.individual };
    return career ? { ...career, ...honours } : won.team.length || won.individual.length ? { teams: [], national: [], seasons: [], labels: [], ...honours } : null;
  }
  if (sport === 'basketball' || sport === 'baseball') return LEAGUES[league].espn ? espnCareer(league, id, a) : null;
  return null;
}
