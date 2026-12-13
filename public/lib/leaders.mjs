// 數據領先 beyond a game: a league's leaders (each stat's top hundred) and a
// team's (each stat's best of its own), the regular season's (MLB's
// postseason numbers are a handful of games).
//   - basketball and baseball: ESPN's list of every player's season
//     (common v3 statistics/byathlete, a thousand a page, trimmed by the
//     proxy: espn-athletes), MLB's batters and pitchers two lists. Each stat ranked
//     here, a rate only among those who qualify as the league counts it (an
//     NBA shooter's makes, a batter's plate appearances, a pitcher's innings);
//     a team's the same list, its own players;
//   - football: Core's file of every player's season (below); ESPN's top
//     scorers and assists (site v2 statistics, its clubs named) without it.
import { espnHeadshot } from '#kit/photo-urls.mjs';
import { f1Constructor } from '#kit/logos.mjs';
import { fold } from './text.mjs';
import { footballSeason } from './teamstats.mjs';

// Each stat: [its key, ESPN's table, ESPN's name, zh, en, how it's written, who qualifies, lower is better].
//   how: 'pg' per game (one place; 場均 said), 'pct' a percentage, 'n' a count,
//        'avg' .316, 'era' 1.80, 'one' one place;
//   who: 'games' (a fair share of the games), 'fg' | '3p' | 'ft' (the shots
//        made the NBA asks, its 300, 82 and 125 a season), 'pa' (3.1 plate
//        appearances a team game), 'ip' (an inning a team game), none: all.
export const ATHLETE_STATS = {
  // The NFL's (11-26), ESPN's byathlete categories as the NBA's: yards and touchdowns, a season's totals.
  football: [
    ['passYds', 'passing', 'passingYards', '傳球碼數', 'Passing yards', 'n'],
    ['passTd', 'passing', 'passingTouchdowns', '傳球達陣', 'Passing TDs', 'n'],
    ['qbr', 'passing', 'QBR', '四分衛評分', 'QBR', 'one', 'pass'],
    ['rushYds', 'rushing', 'rushingYards', '跑陣碼數', 'Rushing yards', 'n'],
    ['rushTd', 'rushing', 'rushingTouchdowns', '跑陣達陣', 'Rushing TDs', 'n'],
    ['rec', 'receiving', 'receptions', '接球次數', 'Receptions', 'n'],
    ['recYds', 'receiving', 'receivingYards', '接球碼數', 'Receiving yards', 'n'],
    ['recTd', 'receiving', 'receivingTouchdowns', '接球達陣', 'Receiving TDs', 'n'],
    ['tackles', 'defensive', 'totalTackles', '擒抱', 'Tackles', 'n'],
    ['sacks', 'defensive', 'sacks', '擒殺', 'Sacks', 'one'],
    ['int', 'defensiveinterceptions', 'interceptions', '抄截', 'Interceptions', 'n']
  ],
  basketball: [
    ['pts', 'offensive', 'avgPoints', '得分', 'Points', 'pg', 'games'],
    ['reb', 'general', 'avgRebounds', '籃板', 'Rebounds', 'pg', 'games'],
    ['ast', 'offensive', 'avgAssists', '助攻', 'Assists', 'pg', 'games'],
    ['stl', 'defensive', 'avgSteals', '抄截', 'Steals', 'pg', 'games'],
    ['blk', 'defensive', 'avgBlocks', '阻攻', 'Blocks', 'pg', 'games'],
    ['3pm', 'offensive', 'avgThreePointFieldGoalsMade', '三分球', '3-pointers', 'pg', 'games'],
    ['fg', 'offensive', 'fieldGoalPct', '投籃命中率', 'FG%', 'pct', 'fg'],
    ['3p', 'offensive', 'threePointFieldGoalPct', '三分命中率', '3P%', 'pct', '3p'],
    ['ft', 'offensive', 'freeThrowPct', '罰球命中率', 'FT%', 'pct', 'ft'],
    ['min', 'general', 'avgMinutes', '上場時間', 'Minutes', 'pg', 'games'],
    ['dd', 'general', 'doubleDouble', '雙十', 'Double-doubles', 'n'],
    ['td', 'general', 'tripleDouble', '大三元', 'Triple-doubles', 'n']
  ],
  baseball: [
    ['avg', 'batting', 'avg', '打擊率', 'Average', 'avg', 'pa'],
    ['hr', 'batting', 'homeRuns', '全壘打', 'Home runs', 'n'],
    ['rbi', 'batting', 'RBIs', '打點', 'RBI', 'n'],
    ['ops', 'batting', 'OPS', 'OPS', 'OPS', 'avg', 'pa'],
    ['h', 'batting', 'hits', '安打', 'Hits', 'n'],
    ['r', 'batting', 'runs', '得分', 'Runs', 'n'],
    ['sb', 'batting', 'stolenBases', '盜壘', 'Stolen bases', 'n'],
    ['obp', 'batting', 'onBasePct', '上壘率', 'On-base %', 'avg', 'pa'],
    ['slg', 'batting', 'slugAvg', '長打率', 'Slugging', 'avg', 'pa'],
    ['2b', 'batting', 'doubles', '二壘安打', 'Doubles', 'n'],
    ['3b', 'batting', 'triples', '三壘安打', 'Triples', 'n'],
    ['bb', 'batting', 'walks', '保送', 'Walks', 'n'],
    ['war', 'batting', 'WARBR', '野手 WAR', 'WAR (batting)', 'one'],
    ['era', 'pitching', 'ERA', '防禦率', 'ERA', 'era', 'ip', true],
    ['w', 'pitching', 'wins', '勝投', 'Wins', 'n'],
    ['k', 'pitching', 'strikeouts', '三振', 'Strikeouts', 'n'],
    ['sv', 'pitching', 'saves', '救援', 'Saves', 'n'],
    ['whip', 'pitching', 'WHIP', 'WHIP', 'WHIP', 'era', 'ip', true],
    ['k9', 'pitching', 'strikeoutsPerNineInnings', '每九局三振', 'K/9', 'one', 'ip'],
    ['ip', 'pitching', 'innings', '投球局數', 'Innings', 'one'],
    ['qs', 'pitching', 'qualityStarts', '優質先發', 'Quality starts', 'n'],
    ['hld', 'pitching', 'holds', '中繼成功', 'Holds', 'n'],
    ['pwar', 'pitching', 'WARBR', '投手 WAR', 'WAR (pitching)', 'one']
  ]
};
// Football's from ESPN (Core's file can't be read): [key, zh, en].
const ESPN_SOCCER = [
  ['goalsLeaders', '進球', 'Goals'],
  ['assistsLeaders', '助攻', 'Assists']
];
export const LEADER_STATS = { basketball: ATHLETE_STATS.basketball, baseball: ATHLETE_STATS.baseball, football: ATHLETE_STATS.football, soccer: ESPN_SOCCER };
// How many a league's list ranks.
export const LEAGUE_TOP = 100;
// (Racing's from Jolpica: F1 alone.)
export const hasLeaders = (sport, espn) => Boolean(espn && LEADER_STATS[sport] && (sport !== 'racing' || espn === 'racing/f1'));

const SITE = 'https://site.api.espn.com/apis/site';
const COMMON = 'https://site.api.espn.com/apis/common/v3/sports';
export const athletesUrls = (sport, espn) => {
  const all = `${COMMON}/${espn}/statistics/byathlete?limit=1000&isqualified=false&seasontype=2`;
  return sport === 'baseball' ? [all, `${all}&category=pitching`] : [all];
};
export const leagueLeadersUrl = (sport, espn) => (sport === 'soccer' ? `${SITE}/v2/sports/${espn}/statistics` : athletesUrls(sport, espn)[0]);

const shot = h => (typeof h === 'string' ? h : h?.href) || null;
const person = a => ({ id: String(a?.id ?? ''), name: a?.shortName || a?.displayName || '', full: a?.displayName || a?.shortName || '', headshot: shot(a?.headshot) });
// The season by its years alone ("2026-27 English Premier League" → 2026-27).
const seasonOf = data => {
  const s = data?.requestedSeason || data?.season;
  const name = /\d{4}(?:-\d{2})?/.exec(s?.displayName || '')?.[0] || (s?.year ? String(s.year) : '');
  return name ? { name } : null;
};
// A number as its stat writes it.
export function statText(how, value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return String(value ?? '');
  if (how === 'avg') return n.toFixed(3).replace(/^0\./, '.');
  if (how === 'era') return n.toFixed(2);
  if (how === 'pct') return `${n.toFixed(1)}%`;
  if (how === 'pg' || how === 'one') return n.toFixed(1);
  return String(Math.round(n));
}
// "Luka Doncic" → "L. Doncic", as ESPN shortens its names (one name stays whole).
const shortName = n => {
  const w = String(n || '').trim().split(/\s+/);
  return w.length > 1 ? `${w[0][0]}. ${w.slice(1).join(' ')}` : w[0] || '';
};
// Innings as baseball writes them (180.1 is 180⅓).
const innings = v => {
  const n = Number(v) || 0;
  const whole = Math.trunc(n);
  return whole + Math.round((n - whole) * 10) / 3;
};

// ESPN's lists (each the whole, or the proxy's trim) as players: { id, name,
// full, team, by: { batting: { avg: … }, … } }, and the season.
function playersOf(pages) {
  const players = new Map();
  let season = null;
  for (const data of pages) {
    if (!data?.athletes) continue;
    season ||= seasonOf(data);
    const names = Object.fromEntries((data.categories || []).map(c => [c.name, c.names || []]));
    for (const x of data.athletes) {
      const a = x.athlete || {};
      const id = String(a.id ?? '');
      if (!id) continue;
      const p = players.get(id) || { id, name: a.shortName || shortName(a.displayName), full: a.displayName || '', team: String(a.teamId ?? ''), headshot: a.headshot?.href || null, by: {} };
      for (const c of x.categories || []) {
        if (p.by[c.name] || !(c.values || []).some(v => v != null)) continue;
        p.by[c.name] = Object.fromEntries((names[c.name] || []).map((k, i) => [k, c.values[i]]));
      }
      players.set(id, p);
    }
  }
  return { season, players: [...players.values()] };
}
// Each player's per-game minutes, points, rebounds and assists from the
// league's list (basketball): id -> ['32.1', '25.4', '7.2', '6.0'].
export function athleteAverages(pages) {
  const out = new Map();
  const f = v => (v == null || !Number.isFinite(Number(v)) ? '' : Number(v).toFixed(1));
  for (const p of playersOf(pages).players) out.set(p.id, [f(p.by.general?.avgMinutes), f(p.by.offensive?.avgPoints), f(p.by.general?.avgRebounds), f(p.by.offensive?.avgAssists)]);
  return out;
}
// Who counts for a rate, as the league counts it (`share`: of what it asks,
// a team's page asking less of a squad's few).
function qualifier(players, share = 1) {
  const most = cat => Math.max(1, ...players.map(p => Number(p.by[cat]?.gamesPlayed) || 0));
  const games = { general: most('general'), batting: most('batting'), pitching: most('batting') };
  // (A season's 82 games: the NBA's makes asked over the games so far.)
  const nba = n => (n / 82) * games.general * share;
  return (p, who) => {
    const g = p.by.general || {};
    const o = p.by.offensive || {};
    const b = p.by.batting || {};
    const pi = p.by.pitching || {};
    if (who === 'games') return (Number(g.gamesPlayed) || 0) >= games.general * 0.7 * share;
    // (The NFL's passers: 14 throws a team game, as its own leaders count them.)
    if (who === 'pass') return (Number(p.by.passing?.passingAttempts) || 0) >= 14 * games.general * share;
    if (who === 'fg') return (Number(o.fieldGoalsMade) || 0) >= nba(300);
    if (who === '3p') return (Number(o.threePointFieldGoalsMade) || 0) >= nba(82);
    if (who === 'ft') return (Number(o.freeThrowsMade) || 0) >= nba(125);
    if (who === 'pa') return (Number(b.atBats) || 0) + (Number(b.walks) || 0) >= games.batting * 3.1 * share;
    if (who === 'ip') return innings(pi.innings) >= games.pitching * share;
    return true;
  };
}
// Each stat's list, best first ({ id, name, full, headshot, team, value }),
// `top` of them; `team`: one team's own.
function rank(pages, sport, league, { top = LEAGUE_TOP, team = null } = {}) {
  const want = ATHLETE_STATS[sport];
  if (!want) return null;
  const { season, players } = playersOf(pages);
  if (!players.length) return null;
  const counts = qualifier(players, team ? 0.6 : 1);
  const mine = team ? players.filter(p => p.team === String(team)) : players;
  const stats = want
    .map(([key, cat, name, zh, en, how, who, low]) => {
      const list = mine
        .map(p => ({ p, n: p.by[cat]?.[name] }))
        .filter(({ p, n }) => n != null && Number.isFinite(Number(n)) && counts(p, who))
        // (Nothing at all is no leader: a team's 0 saves; a rate needs its qualifier, not a count.)
        .filter(({ n }) => low || Number(n) > 0)
        .sort((x, y) => (low ? x.n - y.n : y.n - x.n))
        .slice(0, top)
        // (A face its list has (TPBL's, its own site's), else ESPN's by id.)
        .map(({ p, n }) => ({ id: p.id, name: p.name, full: p.full, headshot: p.headshot || espnHeadshot(league, p.id), team: p.team, value: statText(how, n) }));
      return list.length ? { key, zh, en, perGame: how === 'pg', list } : null;
    })
    .filter(Boolean);
  return stats.length ? { season, stats } : null;
}
export const parseAthleteLeaders = (pages, sport, league) => rank(pages, sport, league);

// A new NBA season's first days: ESPN's list still answers with last
// season's (it fills in the new one days later), so this season's is
// added up here from its games' box scores (summaries), in the list's own
// shape: each player's games, per-game numbers, shooting and double-doubles.
// `season`: ESPN's currentSeason ({ year, displayName }).
export function boxSeasonPage(summaries, season) {
  const players = new Map();
  for (const data of summaries) {
    if (data?.header?.competitions?.[0]?.status?.type?.state !== 'post') continue;
    for (const side of data?.boxscore?.players || []) {
      const st = side.statistics?.[0];
      const at = k => (st?.keys || []).indexOf(k);
      const ix = { min: at('minutes'), pts: at('points'), fg: at('fieldGoalsMade-fieldGoalsAttempted'), tp: at('threePointFieldGoalsMade-threePointFieldGoalsAttempted'), ft: at('freeThrowsMade-freeThrowsAttempted'), reb: at('rebounds'), ast: at('assists'), stl: at('steals'), blk: at('blocks') };
      if (ix.pts < 0) continue;
      for (const x of st.athletes || []) {
        const a = x.athlete || {};
        const id = String(a.id ?? '');
        if (!id || x.didNotPlay || !x.stats?.length) continue;
        const n = i => (i < 0 ? 0 : Number(x.stats[i]) || 0);
        const pair = i => (i < 0 ? [0, 0] : String(x.stats[i]).split('-').map(v => Number(v) || 0));
        const p = players.get(id) || { a: { id, displayName: a.displayName || '', shortName: a.shortName || '', teamId: String(side.team?.id ?? '') }, g: 0, min: 0, pts: 0, reb: 0, ast: 0, stl: 0, blk: 0, fgm: 0, fga: 0, tpm: 0, tpa: 0, ftm: 0, fta: 0, dd: 0, td: 0 };
        const [fgm, fga] = pair(ix.fg);
        const [tpm, tpa] = pair(ix.tp);
        const [ftm, fta] = pair(ix.ft);
        const line = { min: n(ix.min), pts: n(ix.pts), reb: n(ix.reb), ast: n(ix.ast), stl: n(ix.stl), blk: n(ix.blk) };
        const tens = ['pts', 'reb', 'ast', 'stl', 'blk'].filter(k => line[k] >= 10).length;
        Object.assign(p, { g: p.g + 1, min: p.min + line.min, pts: p.pts + line.pts, reb: p.reb + line.reb, ast: p.ast + line.ast, stl: p.stl + line.stl, blk: p.blk + line.blk, fgm: p.fgm + fgm, fga: p.fga + fga, tpm: p.tpm + tpm, tpa: p.tpa + tpa, ftm: p.ftm + ftm, fta: p.fta + fta, dd: p.dd + (tens >= 2), td: p.td + (tens >= 3) });
        players.set(id, p);
      }
    }
  }
  if (!players.size) return null;
  const per = (v, g) => Math.round((v / g) * 10) / 10;
  const pct = (m, a) => (a ? Math.round((m / a) * 1000) / 10 : null);
  const names = { general: ['gamesPlayed', 'avgMinutes', 'avgRebounds', 'doubleDouble', 'tripleDouble'], offensive: ['avgPoints', 'avgAssists', 'avgThreePointFieldGoalsMade', 'fieldGoalsMade', 'threePointFieldGoalsMade', 'freeThrowsMade', 'fieldGoalPct', 'threePointFieldGoalPct', 'freeThrowPct'], defensive: ['avgSteals', 'avgBlocks'] };
  return {
    requestedSeason: { year: season?.year, displayName: season?.displayName || '' },
    categories: Object.entries(names).map(([name, list]) => ({ name, names: list })),
    athletes: [...players.values()].map(p => ({
      athlete: p.a,
      categories: [
        { name: 'general', values: [p.g, per(p.min, p.g), per(p.reb, p.g), p.dd, p.td] },
        { name: 'offensive', values: [per(p.pts, p.g), per(p.ast, p.g), per(p.tpm, p.g), p.fgm, p.tpm, p.ftm, pct(p.fgm, p.fga), pct(p.tpm, p.tpa), pct(p.ftm, p.fta)] },
        { name: 'defensive', values: [per(p.stl, p.g), per(p.blk, p.g)] }
      ]
    }))
  };
}
// (A team's: its own fifteen a stat, the leader on its card, the rest in 隊內排行.)
export const parseTeamAthletes = (pages, sport, league, team) => rank(pages, sport, league, { top: 15, team });

// Where one player stands in a league's lists: [{ stat, rank, value, of }],
// best place first (level on the number, level in the place). One without
// an id (an F1 driver ESPN's table hasn't) by name.
export function playerRanks(data, id, name = '') {
  const out = [];
  for (const st of data?.stats || []) {
    const i = st.list.findIndex(x => (x.id && String(x.id) === String(id)) || (!x.id && name && fold(x.full || x.name) === fold(name)));
    if (i < 0) continue;
    out.push({ stat: st, rank: st.list.findIndex(y => y.value === st.list[i].value) + 1, value: st.list[i].value, of: st.list.length });
  }
  return out.sort((a, b) => a.rank - b.rank);
}

// Football's from ESPN (site v2 statistics, or the proxy's trim: espn-leaders):
// { season, stats: [{ key, zh, en, list: [{ id, name, full, headshot, team, value, games }] }] }, or null.
export function parseLeagueLeaders(data, sport = 'soccer') {
  if (sport !== 'soccer' || !data) return null;
  const cats = data.leaders?.categories || data.categories || data.stats || [];
  const stats = ESPN_SOCCER.map(([key, zh, en]) => {
    const c = cats.find(x => x?.name === key);
    const list = (c?.leaders || [])
      .map(l => {
        const a = l.athlete || {};
        // ESPN says "Matches: 6, Goals: 6": its number, and the games.
        const games = /Matches:\s*(\d+)/.exec(l.displayValue || '')?.[1];
        return { ...person(a), team: String(l.team?.id ?? a.team?.id ?? a.teamId ?? ''), value: l.value != null ? statText('n', l.value) : '', games: games ? Number(games) : null };
      })
      .filter(x => x.id && x.name && x.value !== '');
    return list.length ? { key, zh, en, list } : null;
  }).filter(Boolean);
  return stats.length ? { season: seasonOf(data), stats } : null;
}

// A football team's from its league's lists: its own players, the top three of each.
export function teamFromLeague(league, teamId) {
  if (!league) return null;
  const stats = league.stats.map(s => ({ ...s, list: s.list.filter(x => x.team === String(teamId)).slice(0, 3) })).filter(s => s.list.length);
  return stats.length ? { season: league.season, stats } : null;
}
// How many rows 本季數據領先 holds while it's read: as many as its league's last card showed (`seen`:
// a card drawn, noted), else the card's most, eight, every sport (a football side has eight too: a
// held card of two grew by a screen and pushed the page down, Jay 12-13).
export const LEAD_ROWS = 8;
const leadSeen = new Map();
export function leadRows(league, seen) {
  if (seen > 0) leadSeen.set(league, Math.min(LEAD_ROWS, seen));
  return leadSeen.get(league) ?? LEAD_ROWS;
}
// A football team's from its own squad's season numbers (ESPN's roster for
// the competition, the proxy's trim: espn-roster), when Core's file can't be read:
// every one of its scorers, where the league's lists above hold only the
// league's top few (Arsenal had no scorer in the Champions League's, so its
// 本季數據領先 showed 助攻 alone; Jay 2026-12-07). Same shape as teamFromLeague.
const ROSTER_SOCCER = { goalsLeaders: 'totalGoals', assistsLeaders: 'goalAssists' };
// A squad's other numbers: [ESPN's name, zh, en].
export const ROSTER_MORE = [
  ['totalShots', '射門', 'Shots'],
  ['shotsOnTarget', '射正', 'Shots on target'],
  ['saves', '撲救', 'Saves'],
  ['foulsSuffered', '被犯規', 'Fouled'],
  ['foulsCommitted', '犯規', 'Fouls'],
  ['offsides', '越位', 'Offsides'],
  ['yellowCards', '黃牌', 'Yellow cards'],
  ['redCards', '紅牌', 'Red cards']
];
const squadOf = data => (data?.athletes || []).flatMap(x => (Array.isArray(x?.items) ? x.items : [x])).filter(a => a?.id);
const squadNum = (a, name) => {
  for (const c of a.statistics?.splits?.categories || []) for (const x of c.stats || []) if (x.name === name && Number.isFinite(Number(x.value))) return Number(x.value);
  return null;
};
// Squads' players ranked by one number: the top `most`, each with its team.
const rankSquads = (squads, name, most) =>
  squads
    .flatMap(data => squadOf(data).map(a => ({ a, team: String(data.team?.id ?? ''), v: squadNum(a, name) })))
    .filter(x => x.v > 0)
    .sort((x, y) => y.v - x.v || (squadNum(x.a, 'appearances') ?? 99) - (squadNum(y.a, 'appearances') ?? 99))
    .slice(0, most)
    .map(({ a, team, v }) => ({ ...person(a), team, value: statText('n', v), games: squadNum(a, 'appearances') }));
export function teamFromRoster(data) {
  const cols = [...ESPN_SOCCER.map(([key, zh, en]) => [key, ROSTER_SOCCER[key], zh, en]), ...ROSTER_MORE.map(([name, zh, en]) => [name, name, zh, en])];
  const stats = cols.map(([key, name, zh, en]) => {
    const list = rankSquads([data], name, 3);
    return list.length ? { key, zh, en, list } : null;
  }).filter(Boolean);
  return stats.length ? { season: seasonOf(data), stats } : null;
}
// One stat whichever source named it (the file's totalGoals, ESPN's goalsLeaders),
// so two teams read from the two still line up row by row.
export const statKind = key => FRESH[key] || key;

// ---- F1: the season's races counted (Jolpica) -------------------------------------
//
// ESPN's table has each round's points alone; Jolpica has every result (a
// hundred a page, the proxy's trim: jolpica-results) and each pole sitter.
// Each stat: [key, zh, en, how, lower is better].
// (No points: 排名 has them.)
export const F1_STATS = [
  ['wins', '分站冠軍', 'Wins', 'n'],
  ['pod', '頒獎台', 'Podiums', 'n'],
  ['pole', '竿位', 'Poles', 'n'],
  ['top10', '前十完賽', 'Top-10 finishes', 'n'],
  ['fl', '最快圈速', 'Fastest laps', 'n'],
  ['avg', '平均完賽名次', 'Average finish', 'one', true],
  ['grid', '平均起跑位置', 'Average grid', 'one', true],
  ['gain', '名次推進', 'Places gained', 'n'],
  ['dnf', '退賽', 'Retirements', 'n']
];
LEADER_STATS.racing = F1_STATS;
const JOLPICA = 'https://api.jolpi.ca/ergast/f1';
export const f1ResultsUrl = (offset = 0) => `${JOLPICA}/current/results.json?limit=100${offset ? `&offset=${offset}` : ''}`;
export const f1PolesUrl = () => `${JOLPICA}/current/qualifying/1.json?limit=100`;
// `pages`: the results' pages; `poles`: the pole sitters'; `drivers`: ESPN's
// table's rows (each driver's id, to open him, and his face).
export function parseF1Leaders(pages, poles, drivers = []) {
  const by = new Map();
  let season = '';
  const races = new Set();
  const one = d => {
    const id = d?.driverId;
    if (!id) return null;
    if (!by.has(id)) {
      const full = `${d.givenName || ''} ${d.familyName || ''}`.trim();
      const row = drivers.find(r => fold(r.en || r.name) === fold(full)) || drivers.find(r => fold(r.en || r.name).endsWith(` ${fold(d.familyName)}`));
      // (By ESPN's name for him where the table has him: Kimi Antonelli, not
      // Jolpica's Andrea Kimi Antonelli, the same name and so the same photo as his page.)
      const own = row ? row.en || row.name : full;
      by.set(id, { id: row?.id || '', name: shortName(own), full: own, team: '', teamName: '', headshot: null, n: { wins: 0, pod: 0, pole: 0, top10: 0, fl: 0, gain: 0, dnf: 0 }, finishes: [], grids: [] });
    }
    return by.get(id);
  };
  // Each team (constructor) the same way, every car of it counted.
  const crews = new Map();
  const crew = c => {
    const name = c?.name;
    if (!name) return null;
    if (!crews.has(name)) crews.set(name, { name, n: { wins: 0, pod: 0, pole: 0, top10: 0, fl: 0, gain: 0, dnf: 0 }, finishes: [], grids: [] });
    return crews.get(name);
  };
  for (const page of pages) {
    const t = page?.MRData?.RaceTable;
    season ||= t?.season || '';
    for (const race of t?.Races || []) {
      races.add(race.round);
      for (const x of race.Results || []) {
        const p = one(x.Driver);
        if (!p) continue;
        if (x.Constructor?.name) p.teamName = x.Constructor.name;
        const pos = /^\d+$/.test(x.positionText || '') ? Number(x.positionText) : null;
        for (const q of [p, crew(x.Constructor)]) {
          if (!q) continue;
          if (Number(x.grid) > 0) q.grids.push(Number(x.grid));
          if (pos === 1) q.n.wins++;
          if (pos && pos <= 3) q.n.pod++;
          if (pos && pos <= 10) q.n.top10++;
          if (x.FastestLap?.rank === '1') q.n.fl++;
          if (pos) {
            q.finishes.push(pos);
            const grid = Number(x.grid) || 0;
            if (grid > 0) q.n.gain += grid - pos;
          } else if (x.positionText === 'R') q.n.dnf++;
        }
      }
    }
  }
  for (const race of poles?.MRData?.RaceTable?.Races || []) {
    const first = (race.Results || race.QualifyingResults || [])[0];
    const p = one(first?.Driver);
    if (p) p.n.pole++;
    const c = first?.Constructor ? crew(first.Constructor) : p?.teamName ? crew({ name: p.teamName }) : null;
    if (c) c.n.pole++;
  }
  const all = [...by.values()];
  if (!all.length) return null;
  // An average finish counts those classified in half the races at least.
  const enough = Math.max(1, races.size / 2);
  const mean = xs => xs.reduce((a, b) => a + b, 0) / xs.length;
  for (const p of [...all, ...crews.values()]) {
    p.n.avg = p.finishes.length >= enough ? mean(p.finishes) : null;
    p.n.grid = p.grids.length >= enough ? mean(p.grids) : null;
  }
  const order = (xs, key, low) => xs.filter(p => p.n[key] != null).sort((a, b) => (low ? a.n[key] - b.n[key] : b.n[key] - a.n[key]));
  const stats = F1_STATS.map(([key, zh, en, how, low]) => {
    const list = order(all, key, low)
      .filter(p => low || p.n[key] > 0)
      .map(p => ({ id: p.id, name: p.name, full: p.full, headshot: p.headshot, team: '', teamName: p.teamName, teamZh: p.teamName ? f1Constructor(p.teamName).zh : '', value: statText(how, p.n[key]) }));
    return list.length ? { key, zh, en, low: Boolean(low), list } : null;
  }).filter(Boolean);
  // The teams by the same numbers (數據's 球隊, as every other sport has):
  // every team in each list (a team on none is 0, as a league's table has
  // it), ranked level on the number; a stat no team has yet left out.
  const teams = F1_STATS.map(([key, zh, en, how, low]) => {
    const xs = order([...crews.values()], key, low);
    if (!xs.length || (!low && !xs.some(c => c.n[key] > 0))) return null;
    const list = xs.map((c, i) => ({ id: '', name: c.name, en: c.name, value: statText(how, c.n[key]), n: c.n[key], rank: xs.findIndex(y => y.n[key] === c.n[key]) + 1 || i + 1 }));
    return { key, zh, en, low: Boolean(low), list };
  }).filter(Boolean);
  if (!stats.length) return null;
  const out = { season: season ? { name: season } : null, stats };
  if (teams.length) out.crews = { season: out.season, racing: true, stats: teams };
  return out;
}

// ---- Football: every player's season, Core's file (builders/football.js) -------------
//
// ESPN's own lists have two stats (goals, assists); its core API has each
// player's whole season, which Core reads twice a day for every player in a
// league (sports/<league>/stats.json): { cols, players: [[id, team, name, pos,
// ...cols]], clubs: { id: [name, short, abbr, logo] } }. Every stat ranked
// here, a team's its own players' whole lists. ESPN's two lists are what's
// left when the file can't be read.
export const footballFile = league => `sports/${league}/stats.json`;
// The stats shown, in order: [the file's name, zh, en, on a team's page too].
export const SOCCER_STATS = [
  ['totalGoals', '進球', 'Goals', true],
  ['goalAssists', '助攻', 'Assists', true],
  ['totalShots', '射門', 'Shots', true],
  ['shotsOnTarget', '射正', 'Shots on target', true],
  ['bigChanceCreated', '製造絕佳機會', 'Big chances created'],
  ['shotAssists', '創造機會', 'Chances created', true],
  ['accuratePasses', '傳球成功', 'Accurate passes', true],
  ['accurateLongBalls', '長傳成功', 'Accurate long balls'],
  ['touchesInOppBox', '禁區內觸球', 'Touches in the box'],
  ['totalTackles', '搶斷', 'Tackles', true],
  ['interceptions', '攔截', 'Interceptions', true],
  ['effectiveClearance', '解圍', 'Clearances'],
  ['recoveries', '奪回球權', 'Recoveries'],
  ['cleanSheet', '零封', 'Clean sheets', true],
  ['saves', '撲救', 'Saves', true],
  ['_savePct', '撲救率', 'Save %'],
  ['minutes', '出場時間', 'Minutes'],
  ['foulsSuffered', '被犯規', 'Fouled'],
  ['foulsCommitted', '犯規', 'Fouls'],
  ['offsides', '越位', 'Offsides'],
  ['yellowCards', '黃牌', 'Yellow cards'],
  ['redCards', '紅牌', 'Red cards']
];
// (A keeper's own: an outfield player's clean sheet isn't his; save % among
// keepers who've played two games in five of the most anyone has.)
const KEEPERS = new Set(['cleanSheet', 'saves', '_savePct']);
// The file's players: [{ id, name, full, pos, team, teamName, teamLogo, games, n: { col: value } }].
export function footballPlayers(pack) {
  const cols = pack?.cols || [];
  const clubs = pack?.clubs || {};
  return (pack?.players || []).map(([id, team, name, pos, ...vals]) => {
    const c = clubs[team] || [];
    return { id: String(id), name: shortName(name), full: name || '', pos: pos || '', team: String(team ?? ''), teamName: c[1] || c[0] || '', teamLogo: c[3] || '', n: Object.fromEntries(cols.map((k, i) => [k, Number(vals[i]) || 0])) };
  }).filter(p => p.id && p.full);
}
// A league's lists from its file (`team`: one club's players, each stat its
// whole list): { season, stats: [{ key, zh, en, list: [{ id, name, full,
// headshot, team, teamName, teamLogo, value, games }] }] }, or null.
export function parseFootball(pack, { team = null } = {}) {
  const all = footballPlayers(pack);
  if (!all.length) return null;
  const most = Math.max(...all.map(p => p.n.appearances || 0));
  const enough = Math.max(1, Math.ceil(most * 0.4));
  const mine = team == null ? all : all.filter(p => p.team === String(team));
  if (!mine.length) return null;
  const valueOf = (p, key) => {
    if (key !== '_savePct') return p.n[key];
    const faced = p.n.saves + p.n.goalsConceded;
    return p.n.appearances >= enough && faced > 0 ? (p.n.saves / faced) * 100 : null;
  };
  const stats = SOCCER_STATS.filter(([, , , onTeam]) => team == null || onTeam)
    .map(([key, zh, en]) => {
      const list = mine
        .filter(p => !KEEPERS.has(key) || p.pos === 'G')
        .map(p => ({ p, v: valueOf(p, key) }))
        .filter(x => x.v != null && x.v > 0)
        // (Level on the number: fewer games first, as ESPN's own lists.)
        .sort((x, y) => y.v - x.v || x.p.n.appearances - y.p.n.appearances)
        .slice(0, team == null ? LEAGUE_TOP : Infinity)
        .map(({ p, v }) => ({ id: p.id, name: p.name, full: p.full, headshot: espnHeadshot(pack.league, p.id), team: p.team, teamName: p.teamName, teamLogo: p.teamLogo, value: key === '_savePct' ? `${v.toFixed(1)}%` : statText('n', v), games: p.n.appearances }));
      return list.length ? { key, zh, en, list } : null;
    })
    .filter(Boolean);
  return stats.length ? { season: footballSeason(pack), stats } : null;
}

// A cup's clubs' badges by name, for a club ESPN has no badge for (the FA
// Cup's non-league sides, Oxford City): TheSportsDB's, found by Core's
// football build (the file's badges), drawn where its picture fails (ui.js
// logo). Filled from the cup's file (espn.mjs cupBadges). (FC and AFC go,
// and a City or Town at the end when the name isn't there whole.)
const clubBadges = new Map();
const badgeKey = n => fold(String(n || '').replace(/&/g, ' and ')).replace(/[^a-z0-9]+/g, ' ').replace(/\b(a?fc)\b/g, ' ').replace(/\s+/g, ' ').trim();
export const badgeOf = name => {
  const k = badgeKey(name);
  return clubBadges.get(k) || clubBadges.get(k.replace(/ (city|town)$/, '')) || null;
};
// `pack`: a football file; true when it had some.
export function noteBadges(pack) {
  let got = false;
  for (const [id, url] of Object.entries(pack?.badges || {})) {
    for (const n of (pack.clubs?.[id] || []).slice(0, 2)) if (n && url && !clubBadges.has(badgeKey(n))) clubBadges.set(badgeKey(n), url);
    got ||= Boolean(url);
  }
  return got;
}

// A footballer's season row in a league (ESPN's, its competitions apart) a game behind that league's
// leaders (Core's file, fresher): its goals and assists the leaders' where theirs are more (Jay 11-29:
// Haaland 10 in 數據, 9 on his 26-27 英超). `rows` ESPN's season rows ({ name, cells: [{ label, value }] }),
// `ranks` playerRanks', `league` its English name. → true when a figure moved.
const FRESH = { totalGoals: 'G', goalsLeaders: 'G', goalAssists: 'A', assistsLeaders: 'A' };
export function freshSeasonRow(rows, ranks, league) {
  const row = (rows || []).find(r => fold(r.name).includes(fold(league)));
  if (!row) return false;
  let moved = false;
  for (const r of ranks || []) {
    const c = row.cells.find(x => x.label === FRESH[r.stat?.key]);
    const v = Number(r.value);
    if (c && Number.isFinite(v) && v > (Number(c.value) || 0)) (c.value = String(v)), (moved = true);
  }
  return moved;
}

