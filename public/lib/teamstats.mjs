// A league's teams by their own numbers this season (數據 球隊 on a league's
// page, 數據 on a team's): each stat's whole list, every team ranked in it.
// Basketball's and baseball's from ESPN (common v3 statistics/byteam, the
// proxy's espn-teams trim: each team's own numbers and its opponents');
// football's from Core's file of every club's season (ESPN's core API). A rank is counted here (ESPN's own ranks are mostly "-"):
// level on the number, level in the list.

const COMMON = 'https://site.api.espn.com/apis/common/v3/sports';
export const teamStatsUrl = espn => `${COMMON}/${espn}/statistics/byteam?limit=50&seasontype=2`;

// [category, own or opponents' (900), ESPN's name, zh, en, lower is better].
const ESPN_TEAM_STATS = {
  basketball: [
    ['offensive', '0', 'avgPoints', '得分', 'Points'],
    ['offensive', '900', 'avgPoints', '失分', 'Points allowed', true],
    ['differential', '0', 'avgPointsDifferential', '淨勝分', 'Point margin'],
    ['general', '0', 'avgRebounds', '籃板', 'Rebounds'],
    ['offensive', '0', 'avgAssists', '助攻', 'Assists'],
    ['defensive', '0', 'avgSteals', '抄截', 'Steals'],
    ['defensive', '0', 'avgBlocks', '阻攻', 'Blocks'],
    ['offensive', '0', 'avgTurnovers', '失誤', 'Turnovers', true],
    ['offensive', '0', 'fieldGoalPct', '投籃命中率', 'FG%'],
    ['offensive', '0', 'threePointFieldGoalPct', '三分命中率', '3P%'],
    ['offensive', '0', 'avgThreePointFieldGoalsMade', '三分進球', '3PM'],
    ['offensive', '0', 'freeThrowPct', '罰球命中率', 'FT%'],
    ['offensive', '900', 'fieldGoalPct', '對手命中率', 'Opp. FG%', true]
  ],
  baseball: [
    ['batting', '0', 'runs', '得分', 'Runs'],
    ['batting', '0', 'avg', '打擊率', 'AVG'],
    ['batting', '0', 'OPS', '整體攻擊指數', 'OPS'],
    ['batting', '0', 'homeRuns', '全壘打', 'Home runs'],
    ['batting', '0', 'hits', '安打', 'Hits'],
    ['batting', '0', 'stolenBases', '盜壘', 'Stolen bases'],
    ['pitching', '0', 'ERA', '防禦率', 'ERA', true],
    ['pitching', '0', 'WHIP', '每局被上壘', 'WHIP', true],
    ['pitching', '0', 'strikeouts', '三振', 'Strikeouts'],
    ['pitching', '0', 'opponentAvg', '被打擊率', 'Opp. AVG', true],
    ['pitching', '0', 'saves', '救援成功', 'Saves'],
    ['pitching', '0', 'qualityStarts', '優質先發', 'Quality starts'],
    ['fielding', '0', 'errors', '失誤', 'Errors', true],
    ['fielding', '0', 'fieldingPct', '守備率', 'Fielding %']
  ]
};
// Football's, in order: [key, zh, en, lower is better, how: 'pg' per game, 'n' the season's, 'pct'].
// (Core's file, ESPN's core API: every club's season, builders/football.js.)
export const SOCCER_TEAM_STATS = [
  ['goals', '場均進球', 'Goals per game', false, 'pg'],
  ['conceded', '場均失球', 'Conceded per game', true, 'pg'],
  ['possession', '控球率', 'Possession', false, 'pct'],
  ['xg', '預期進球', 'xG', false, 'n1'],
  ['xga', '預期失球', 'xG against', true, 'n1'],
  ['xgd', '預期進球差', 'xG difference', false, 'n1'],
  ['onTarget', '場均射正', 'Shots on target per game', false, 'pg'],
  ['bigChances', '絕佳機會', 'Big chances', false, 'n'],
  ['touchesBox', '禁區內觸球', 'Touches in the box', false, 'n'],
  ['passes', '場均傳球', 'Accurate passes per game', false, 'pg'],
  ['cleanSheets', '零封', 'Clean sheets', false, 'n'],
  ['tackles', '場均搶斷', 'Tackles per game', false, 'pg'],
  ['interceptions', '場均攔截', 'Interceptions per game', false, 'pg'],
  ['saves', '場均撲救', 'Saves per game', false, 'pg'],
  ['corners', '角球', 'Corners', false, 'n']
];

// Ranks for a list already in order (best first): level on the number, level in the list.
export function ranked(list) {
  return list.map((x, i) => ({ ...x, rank: list.findIndex(y => y.n === x.n) + 1 || i + 1 }));
}
const order = (list, low) => ranked([...list].filter(x => Number.isFinite(x.n)).sort((a, b) => (low ? a.n - b.n : b.n - a.n)));
const shown = (n, dp) => (Number.isInteger(n) ? String(n) : n.toFixed(dp));

// ESPN's answer: { season, stats: [{ key, zh, en, low, list: [{ id, name, short, abbr, logo, value, n, rank }] }] }, or null.
export function parseTeamStats(raw, sport) {
  const want = ESPN_TEAM_STATS[sport];
  if (!want || !Array.isArray(raw?.teams) || !raw.teams.length) return null;
  const names = new Map((raw.categories || []).filter(c => c.names?.length).map(c => [c.name, c.names]));
  const stats = want
    .map(([cat, split, name, zh, en, low]) => {
      const at = (names.get(cat) || []).indexOf(name);
      if (at < 0) return null;
      const list = raw.teams.map(t => {
        const c = (t.categories || []).find(x => x.name === cat && String(x.splitId ?? '0') === split);
        const n = Number(c?.values?.[at]);
        // (ESPN's own writing where it has one: 117.1, .254; a rate it writes 46.5.)
        const text = c?.totals?.[at];
        return { id: String(t.team?.id ?? ''), name: t.team?.displayName || '', short: t.team?.shortDisplayName || '', abbr: t.team?.abbreviation || '', logo: t.team?.logo || '', n, value: text != null && text !== '' ? String(text) : Number.isFinite(n) ? shown(n, 1) : '' };
      });
      const listed = order(list, low);
      return listed.length > 1 ? { key: `${cat}.${split}.${name}`, zh, en, low: Boolean(low), list: listed } : null;
    })
    .filter(Boolean);
  if (!stats.length) return null;
  const s = raw.requestedSeason;
  return { season: s?.displayName ? { name: s.displayName } : null, stats };
}

// A football file's season as the leagues write it: 2026-27 (MLS's a year, 2026).
export function footballSeason(pack) {
  const y = Number(pack?.season);
  return y ? { name: pack.league === 'mls' ? String(y) : `${y}-${String(y + 1).slice(2)}` } : null;
}
// Football's from Core's file (sports/<league>/stats.json): { season, stats }, or null.
// (Touches in the box its players' added up: ESPN counts them for a player alone.)
export function parseFootballTeams(pack) {
  const cols = pack?.tcols || [];
  const clubs = pack?.clubs || {};
  const at = k => cols.indexOf(k);
  const touches = new Map();
  const ti = (pack?.cols || []).indexOf('touchesInOppBox');
  if (ti >= 0) for (const p of pack.players || []) touches.set(String(p[1]), (touches.get(String(p[1])) || 0) + (Number(p[4 + ti]) || 0));
  const teams = (pack?.teams || [])
    .map(([id, ...v]) => {
      const n = k => (at(k) >= 0 ? Number(v[at(k)]) : NaN);
      const g = n('appearances');
      if (!(g > 0)) return null;
      const c = clubs[id] || [];
      const own = {
        goals: n('totalGoals') / g,
        conceded: n('goalsConceded') / g,
        possession: n('possessionPct'),
        xg: n('avgExpectedGoals') * g,
        xga: n('avgExpectedGoalsConceded') * g,
        onTarget: n('shotsOnTarget') / g,
        bigChances: n('bigChanceCreated'),
        touchesBox: touches.has(String(id)) ? touches.get(String(id)) : NaN,
        passes: n('accuratePasses') / g,
        cleanSheets: n('cleanSheet'),
        tackles: n('totalTackles') / g,
        interceptions: n('interceptions') / g,
        saves: n('saves') / g,
        corners: n('wonCorners')
      };
      own.xgd = own.xg - own.xga;
      return { id: String(id), name: c[0] || '', short: c[1] || c[0] || '', abbr: c[2] || '', logo: c[3] || '', own };
    })
    .filter(Boolean);
  if (teams.length < 2) return null;
  const write = (how, x) => (how === 'pct' ? `${x.toFixed(1)}%` : how === 'n' ? String(Math.round(x)) : x.toFixed(1));
  const stats = SOCCER_TEAM_STATS.map(([key, zh, en, low, how]) => {
    const list = order(
      teams.map(t => {
        const x = how === 'n' || how === 'n1' ? Math.round(t.own[key] * 10) / 10 : Math.round(t.own[key] * 100) / 100;
        return { id: t.id, name: t.name, short: t.short, abbr: t.abbr, logo: t.logo, n: x, value: Number.isFinite(x) ? (key === 'xgd' && x > 0 ? '+' : '') + write(how, x) : '' };
      }),
      low
    );
    return list.length > 1 ? { key, zh, en, low: Boolean(low), list } : null;
  }).filter(Boolean);
  if (!stats.length) return null;
  return { season: footballSeason(pack), stats };
}

// Where a team stands in each stat: [{ stat, value, rank, of }], the stat's order kept.
export function teamRanks(data, match) {
  return (data?.stats || [])
    .map(st => {
      const x = st.list.find(match);
      return x ? { stat: st, value: x.value, rank: x.rank, of: st.list.length } : null;
    })
    .filter(Boolean);
}
