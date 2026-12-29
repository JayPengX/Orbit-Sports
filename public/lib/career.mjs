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
// The honours a footballer's page shows: a fixed list, as ESPN's NBA awards
// are (Jay 12-29: one page had almost none and another a wall of trivia, half
// of it in English or machine Chinese). Each: [pattern (the link's article or
// its words), our name, English, weight, team or solo, 'season' (2025/26) or
// 'year' (2025)]. Anything not here isn't shown: a youth side's, a month's,
// a magazine's, a club's own, a Golden Boy. The weights put the World Cup and
// the Ballon d'Or first, a big award above a domestic cup (雅辛獎 over the FA
// Cup), the super cups last.
const S = 'season';
const Y = 'year';
const HONOURS = [
  // Sides.
  [/^FIFA World Cup$/i, '世界盃冠軍', 'World Cup', 100, 'team', Y],
  [/^UEFA Champions League$|^European Cup$/i, '歐冠冠軍', 'Champions League', 95, 'team', S],
  [/^UEFA European Championship$|^UEFA Euro \d{4}$/i, '歐洲盃冠軍', 'EURO', 90, 'team', Y],
  [/^Copa Am[ée]rica$/i, '美洲盃冠軍', 'Copa América', 90, 'team', Y],
  [/^Premier League$/i, '英超冠軍', 'Premier League', 85, 'team', S],
  [/^La ?Liga$/i, '西甲冠軍', 'LaLiga', 85, 'team', S],
  [/^Serie A$/i, '義甲冠軍', 'Serie A', 85, 'team', S],
  [/^(Fußball-)?Bundesliga$/i, '德甲冠軍', 'Bundesliga', 85, 'team', S],
  [/^Ligue 1$|^French Division 1$/i, '法甲冠軍', 'Ligue 1', 85, 'team', S],
  [/^FIFA Club World Cup$/i, '世俱盃冠軍', 'Club World Cup', 80, 'team', Y],
  [/^UEFA Europa League$|^UEFA Cup$/i, '歐霸盃冠軍', 'Europa League', 78, 'team', S],
  [/^FIFA Intercontinental Cup$|^Intercontinental Cup$/i, '洲際盃冠軍', 'Intercontinental Cup', 75, 'team', Y],
  [/^Copa Libertadores$/i, '南美解放者盃冠軍', 'Copa Libertadores', 75, 'team', Y],
  [/^UEFA Nations League$/i, '歐國聯冠軍', 'Nations League', 74, 'team', Y],
  [/^Africa Cup of Nations$/i, '非洲國家盃冠軍', 'Africa Cup of Nations', 74, 'team', Y],
  [/^AFC Asian Cup$/i, '亞洲盃冠軍', 'Asian Cup', 74, 'team', Y],
  [/olympic.*gold|gold.*olympic|^Football at the \d{4} Summer Olympics/i, '奧運金牌', 'Olympic gold', 74, 'team', Y],
  [/^FA Cup$/i, '英足總盃冠軍', 'FA Cup', 72, 'team', S],
  [/^Copa del Rey$/i, '國王盃冠軍', 'Copa del Rey', 72, 'team', S],
  [/^Coppa Italia$/i, '義大利盃冠軍', 'Coppa Italia', 72, 'team', S],
  [/^DFB[- ]Pokal$/i, '德國盃冠軍', 'DFB-Pokal', 72, 'team', S],
  [/^Coupe de France$/i, '法國盃冠軍', 'Coupe de France', 72, 'team', S],
  [/^MLS Cup$/i, '美職聯盃冠軍', 'MLS Cup', 72, 'team', Y],
  [/^UEFA (Europa )?Conference League$/i, '歐協盃冠軍', 'Conference League', 70, 'team', S],
  [/^UEFA Super Cup$/i, '歐洲超級盃冠軍', 'UEFA Super Cup', 70, 'team', Y],
  [/^Scottish Premiership$|^Scottish Premier League$/i, '蘇超冠軍', 'Scottish Premiership', 68, 'team', S],
  [/^Eredivisie$/i, '荷甲冠軍', 'Eredivisie', 68, 'team', S],
  [/^Primeira Liga$/i, '葡超冠軍', 'Primeira Liga', 68, 'team', S],
  [/^Belgian Pro League$|^Belgian First Division A$/i, '比甲冠軍', 'Belgian Pro League', 64, 'team', S],
  [/^S[üu]per Lig$/i, '土超冠軍', 'Süper Lig', 64, 'team', S],
  [/^Austrian Football Bundesliga$/i, '奧甲冠軍', 'Austrian Bundesliga', 64, 'team', S],
  [/^Campeonato Brasileiro S[ée]rie A$/i, '巴甲冠軍', 'Brasileirão', 64, 'team', Y],
  [/^Argentine Primera Divisi[óo]n$/i, '阿甲冠軍', 'Argentine Primera', 64, 'team', Y],
  [/^Uruguayan Primera Divisi[óo]n$/i, '烏拉圭甲級聯賽冠軍', 'Uruguayan Primera', 60, 'team', S],
  [/^Saudi Pro League$/i, '沙烏地職業聯賽冠軍', 'Saudi Pro League', 60, 'team', S],
  [/^Supporters' Shield$/i, '美職聯例行賽冠軍', "Supporters' Shield", 62, 'team', Y],
  [/^(EFL|Football League) Cup$/i, '英格蘭聯賽盃冠軍', 'EFL Cup', 62, 'team', S],
  [/^Coupe de la Ligue$/i, '法國聯賽盃冠軍', 'Coupe de la Ligue', 60, 'team', S],
  [/^Scottish Cup$/i, '蘇格蘭盃冠軍', 'Scottish Cup', 60, 'team', S],
  [/^Scottish League Cup$/i, '蘇格蘭聯賽盃冠軍', 'Scottish League Cup', 58, 'team', S],
  [/^KNVB Cup$/i, '荷蘭盃冠軍', 'KNVB Cup', 58, 'team', S],
  [/^Ta[çc]a de Portugal$/i, '葡萄牙盃冠軍', 'Taça de Portugal', 58, 'team', S],
  [/^(FA )?Community Shield$/i, '英格蘭社區盾', 'Community Shield', 55, 'team', Y],
  [/^Supercopa de Espa[ñn]a$/i, '西班牙超級盃冠軍', 'Supercopa de España', 55, 'team', Y],
  [/^Supercoppa Italiana$/i, '義大利超級盃冠軍', 'Supercoppa Italiana', 55, 'team', Y],
  [/^DFL-Supercup$|^DFL Supercup$/i, '德國超級盃冠軍', 'DFL-Supercup', 55, 'team', Y],
  [/^Troph[ée]e des Champions$/i, '法國超級盃冠軍', 'Trophée des Champions', 55, 'team', Y],
  // His own.
  [/^Ballon d'Or$/i, '金球獎', "Ballon d'Or", 100, 'solo', Y],
  [/^(The Best )?FIFA (Men's )?(World )?Player( of the Year)?$|Best FIFA Men's Player/i, 'FIFA 年度最佳球員', 'The Best FIFA Player', 95, 'solo', Y],
  [/^Yashin Trophy$/i, '雅辛獎（年度最佳門將）', 'Yashin Trophy', 90, 'solo', Y],
  [/Best FIFA (Men's )?Goalkeeper|^FIFA (Men's )?Goalkeeper of the Year/i, 'FIFA 年度最佳門將', 'The Best FIFA Goalkeeper', 88, 'solo', Y],
  [/^European Golden Shoe$/i, '歐洲金靴', 'European Golden Shoe', 90, 'solo', S],
  [/^UEFA (Men's )?Player of the Year|^UEFA Best Player in Europe/i, '歐足聯年度最佳球員', 'UEFA Player of the Year', 90, 'solo', S],
  [/World Cup Golden Ball/i, '世界盃金球獎', 'World Cup Golden Ball', 90, 'solo', Y],
  [/World Cup Golden Boot/i, '世界盃金靴', 'World Cup Golden Boot', 84, 'solo', Y],
  [/World Cup Golden Glove/i, '世界盃金手套', 'World Cup Golden Glove', 84, 'solo', Y],
  [/(UEFA )?Euro(pean Championship)?( \d{4})? Player of the Tournament/i, '歐洲盃最佳球員', 'EURO Player of the Tournament', 84, 'solo', Y],
  [/(UEFA )?Euro(pean Championship)?( \d{4})? (top scorer|Golden Boot)/i, '歐洲盃金靴', 'EURO top scorer', 80, 'solo', Y],
  [/Copa Am[ée]rica (Best Player|Player of the Tournament)/i, '美洲盃最佳球員', 'Copa América best player', 82, 'solo', Y],
  [/^Kopa Trophy$/i, '柯帕獎（年度最佳年輕球員）', 'Kopa Trophy', 82, 'solo', Y],
  [/^Gerd Müller Trophy$/i, '蓋德穆勒獎（年度最佳射手）', 'Gerd Müller Trophy', 82, 'solo', Y],
  [/Champions League (top scorer|top goalscorer)/i, '歐冠金靴', 'Champions League top scorer', 82, 'solo', S],
  [/Champions League Player of the Season/i, '歐冠賽季最佳球員', 'Champions League Player of the Season', 82, 'solo', S],
  [/Champions League Goalkeeper of the Season/i, '歐冠賽季最佳門將', 'Champions League Goalkeeper of the Season', 80, 'solo', S],
  [/Champions League Defender of the Season/i, '歐冠賽季最佳後衛', 'Champions League Defender of the Season', 78, 'solo', S],
  [/Champions League Midfielder of the Season/i, '歐冠賽季最佳中場', 'Champions League Midfielder of the Season', 78, 'solo', S],
  [/Champions League Forward of the Season/i, '歐冠賽季最佳前鋒', 'Champions League Forward of the Season', 78, 'solo', S],
  [/^Premier League Player of the Season$/i, '英超賽季最佳球員', 'Premier League Player of the Season', 80, 'solo', S],
  [/^La ?Liga (Best Player|Player of the Season)$/i, '西甲賽季最佳球員', 'LaLiga Player of the Season', 80, 'solo', S],
  [/^Serie A (Footballer of the Year|Most Valuable Player|Best Player)$/i, '義甲賽季最佳球員', 'Serie A Player of the Season', 80, 'solo', S],
  [/^Bundesliga Player of the Season$/i, '德甲賽季最佳球員', 'Bundesliga Player of the Season', 80, 'solo', S],
  [/Ligue 1 Player of the Year$/i, '法甲賽季最佳球員', 'Ligue 1 Player of the Season', 80, 'solo', S],
  [/^Premier League Golden Boot$/i, '英超金靴', 'Premier League Golden Boot', 79, 'solo', S],
  [/^Pichichi Trophy$/i, '西甲金靴', 'Pichichi Trophy', 79, 'solo', S],
  [/^Capocannoniere$|^Serie A top scorer$/i, '義甲金靴', 'Serie A top scorer', 79, 'solo', S],
  [/^Bundesliga top scorer$|Torjägerkanone/i, '德甲金靴', 'Bundesliga top scorer', 79, 'solo', S],
  [/^Ligue 1 top scorer$/i, '法甲金靴', 'Ligue 1 top scorer', 79, 'solo', S],
  [/^Premier League Golden Glove$/i, '英超金手套', 'Premier League Golden Glove', 78, 'solo', S],
  [/^Zamora Trophy$|Ricardo Zamora Trophy/i, '西甲薩莫拉獎（最佳門將）', 'Zamora Trophy', 78, 'solo', S],
  [/^Serie A (Goalkeeper of the Year|Best Goalkeeper)$/i, '義甲賽季最佳門將', 'Serie A Goalkeeper of the Season', 78, 'solo', S],
  [/Ligue 1 Goalkeeper of the Year$/i, '法甲賽季最佳門將', 'Ligue 1 Goalkeeper of the Season', 78, 'solo', S],
  [/^PFA Players' Player of the Year$/i, '英格蘭球員工會年度最佳球員', "PFA Players' Player of the Year", 76, 'solo', S],
  [/^FWA Footballer of the Year$/i, '英格蘭足球記者協會年度最佳球員', 'FWA Footballer of the Year', 76, 'solo', S],
  [/FIFPRO (Men's )?World (11|XI)|FIFA (FIFPRO )?Men's World (11|XI)/i, '年度世界最佳陣容', 'FIFPRO World XI', 74, 'solo', Y],
  [/^UEFA Team of the Year$/i, '歐足聯年度最佳陣容', 'UEFA Team of the Year', 70, 'solo', Y]
];
// The entry for a row of the section, by its article first, then its words.
// (A side's trophy only on a row that names no award: "[[UEFA Nations League]] top scorer" is his, not his side's.)
const AWARD_WORDS = /\b(top (goal)?scorer|player|golden|best|team of|awards?|goalkeeper|young|forward|defender|midfielder|xi|11)\b/i;
const honourOf = (target, label) => HONOURS.find(([re, , , , kind]) => (kind === 'solo' || !AWARD_WORDS.test(label)) && ((target && re.test(target)) || re.test(label))) || null;
// Nested templates and references out, a link as its words ([[A|B]] → B).
function wikiPlain(text) {
  let t = String(text || '').replace(/<!--[\s\S]*?-->/g, '').replace(/<ref[^>]*\/>/gi, '').replace(/<ref(?:\s[^>]*)?>[\s\S]*?<\/ref>/gi, '');
  for (let i = 0; i < 6 && /\{\{/.test(t); i++) t = t.replace(/\{\{[^{}]*\}\}/g, '');
  return t.replace(/\[\[(?:[^|\]]*\|)?([^\]]*)\]\]/g, '$1').replace(/'''?/g, '').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
}
// A link's own article name where it has one (the competition, not its label).
const linkTarget = text => /^\s*\[\[([^|\]#]+)/.exec(text)?.[1]?.trim() || '';
// A youth side's or a lesser team's group of rows: none of them shown.
const SKIP_GROUP = /orders?\b|records?|decorations?|personal|manager|coach|\bU-?\d{2}\b|under-\d{2}|youth|reserves?|\bB\b/i;
const HEADING_ONLY = /^(club|clubs|international|national team|team|individual|awards?)$/i;
// Its seasons in one shape for its kind: a season "2025/26" (a season given by its
// last year, 2021, is 2020/21), a year "2025" (a season given, its second year).
function whenOf(a, b, kind) {
  const first = Number(a);
  const second = b ? Number(b.length === 2 ? a.slice(0, 2) + b : b) : null;
  if (kind === Y) return String(second || first);
  const end = second || first;
  const start = second ? first : first - 1;
  return `${start}/${String(end).slice(2)}`;
}
// The section's wikitext → [{ name (中文), en, count, seasons (newest first), rank, solo }], by weight, then most won, then the latest.
export function parseWikiHonours(wikitext) {
  const won = new Map();
  let skip = false;
  for (const raw of String(wikitext || '').split('\n')) {
    const line = raw.trim();
    const head = /^={2,}\s*(.+?)\s*={2,}$/.exec(line) || /^'''([^']+?)'''\s*:?\s*$/.exec(line) || /^;\s*(.+)$/.exec(line);
    if (head) {
      const name = wikiPlain(head[1]);
      skip = !/^honou?rs$/i.test(name) && !HEADING_ONLY.test(name) && SKIP_GROUP.test(name);
      continue;
    }
    const item = /^\*+\s*(.+)$/.exec(line);
    if (!item || skip) continue;
    // (A ref that closes itself first: read as an opening one, it ran on to the next ref's end and took the seasons between.)
    const body = item[1].replace(/<ref[^>]*\/>/gi, '').replace(/<ref(?:\s[^>]*)?>[\s\S]*?<\/ref>/gi, '');
    // (The name to its colon: a colon inside a link isn't it.)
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
    if (!label || /\b(runners?-up|second place|third|fourth|finalist|nominee|silver|bronze)\b|\bU-?\d{2}\b|under-\d{2}|youth/i.test(label)) continue;
    const h = honourOf(linkTarget(body.slice(0, at)), label);
    if (!h) continue;
    const [, zh, en, rank, kind, when] = h;
    // (What he won, never what he lost: the list stops at its runner-up.)
    const list = wikiPlain(body.slice(at + 1)).split(/;|\b(?:runners?-up|third place|fourth place|finalist)\b/i)[0];
    const seasons = [...list.matchAll(/\b((?:19|20)\d{2})(?:\s*[–\-\/]\s*(\d{2}(?!\d)|(?:19|20)\d{2}))?\b/g)].map(m => whenOf(m[1], m[2], when));
    if (!seasons.length) continue;
    const w = won.get(zh) || { name: zh, en, rank, solo: kind === 'solo', seasons: [] };
    w.seasons.push(...seasons);
    won.set(zh, w);
  }
  return [...won.values()]
    .map(w => {
      const seasons = [...new Set(w.seasons)].sort().reverse();
      return { ...w, seasons, count: seasons.length };
    })
    .sort((x, y) => y.rank - x.rank || y.count - x.count || y.seasons[0].localeCompare(x.seasons[0]));
}
// His Wikidata item: by his ESPN id (P3681), else by his name among footballers (P106),
// the one born on his day (P569), or the only one. null: none found.
async function wikidataItem(id, a, opts) {
  const search = q => getJson(`${WIKIDATA}?action=query&list=search&srsearch=${encodeURIComponent(q)}&srlimit=5&format=json&origin=*`, opts).then(j => (j?.query?.search || []).map(x => x.title).filter(t => /^Q\d+$/.test(t)));
  const byId = await search(`haswbstatement:P3681=${id}`);
  if (byId[0]) return byId[0];
  const name = String(a?.name || '').trim();
  if (!name) return null;
  const named = await search(`${name} haswbstatement:P106=Q937857`);
  if (!named.length) return null;
  const dob = String(a?.dob || '').slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dob)) return named.length === 1 ? named[0] : null;
  const items = await getJson(`${WIKIDATA}?action=wbgetentities&ids=${named.join('|')}&props=claims&format=json&origin=*`, opts);
  return named.find(q => (items?.entities?.[q]?.claims?.P569 || []).some(c => String(c?.mainsnak?.datavalue?.value?.time || '').slice(1, 11) === dob)) || null;
}

// His honours by ESPN's id (and his name and birthday, to find him where Wikidata has no ESPN id), or [] (none: no card).
export async function footballHonours(id, a = {}) {
  const opts = { ttl: 7 * DAY };
  const q = await wikidataItem(id, a, opts);
  if (!q) return [];
  const item = await getJson(`${WIKIDATA}?action=wbgetentities&ids=${q}&props=sitelinks&sitefilter=enwiki&format=json&origin=*`, opts);
  const title = item?.entities?.[q]?.sitelinks?.enwiki?.title;
  if (!title) return [];
  const page = encodeURIComponent(title);
  // (tocdata: the sections' list now, prop=sections is going.)
  const toc = await getJson(`${ENWIKI}?action=parse&page=${page}&prop=tocdata&format=json&formatversion=2&origin=*`, opts);
  const at = (toc?.parse?.tocdata?.sections || toc?.parse?.sections || []).find(x => /^honou?rs$/i.test(String(x.line || '').trim()))?.index;
  if (!at) return [];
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
    const [career, honours] = await Promise.all([espnSoccerCareer(id), footballHonours(id, a).catch(() => [])]);
    return career ? { ...career, honours } : honours.length ? { teams: [], national: [], seasons: [], labels: [], honours } : null;
  }
  if (sport === 'basketball' || sport === 'baseball') return LEAGUES[league].espn ? espnCareer(league, id, a) : null;
  return null;
}
