// A TPBL game's box score, the league's own (its site's /games/<id>/stats, read
// by the sports proxy: Orbit-Core's asia-baseball.js, its `/tpbl/box/`), in
// the shape the match sheet reads ESPN's NBA box score in (espn.mjs
// parseSummary): each quarter's points, each side's players with the NBA's
// columns and totals, the team numbers by ESPN's keys (數據), so a TPBL game's
// sheet is an NBA game's (Jay 11-30: "match the format of other sports").
import { ASIA } from './cpblbox.mjs';

// The game's number from its id (`tpbl-27561`).
export const tpblBoxUrl = e => {
  const m = /^tpbl-(\d+)$/.exec(String(e?.id || ''));
  return m ? `${ASIA}/tpbl/box/${m[1]}.json` : null;
};
const LABELS = ['MIN', 'PTS', 'FG', '3PT', 'FT', 'REB', 'AST', 'TO', 'STL', 'BLK', 'OREB', 'DREB', 'PF', '+/-'];
const dash = v => String(v || '0/0').replace('/', '-');
const made = v => String(v || '0/0').split('/').map(Number);
export function tpblSummary(box, e) {
  if (!box?.home?.players?.length || !box?.away?.players?.length) return null;
  const ids = { away: String(e.away?.id ?? ''), home: String(e.home?.id ?? '') };
  const sideOf = k => ({ ...e[k], score: String(e[k]?.score ?? box[k].lines.reduce((a, b) => a + b, 0)), lines: box[k].lines.map(String), homeAway: k });
  const home = sideOf('home');
  const away = sideOf('away');
  const line = p => [p.min, p.pts, dash(p.fg), dash(p.tp), dash(p.ft), p.reb, p.ast, p.to, p.stl, p.blk, p.oreb, p.dreb, p.pf, p.pm > 0 ? `+${p.pm}` : p.pm].map(String);
  const table = k => {
    const rows = [...box[k].players].sort((a, b) => b.starter - a.starter || b.min - a.min);
    const sum = c => rows.reduce((n, p) => n + (Number(p[c]) || 0), 0);
    const pair = c => rows.reduce(([m, a], p) => { const [x, y] = made(p[c]); return [m + x, a + y]; }, [0, 0]).join('-');
    return {
      name: '',
      labels: LABELS,
      rows: rows.map(p => ({ id: '', name: p.name, full: p.name, headshot: null, pos: p.pos, jersey: p.no, starter: p.starter, on: false, cameOn: false, dnp: !p.min && !p.pts, reason: '', stats: line(p) })),
      totals: ['', String(sum('pts')), pair('fg'), pair('tp'), pair('ft'), String(sum('reb')), String(sum('ast')), String(sum('to')), String(sum('stl')), String(sum('blk')), String(sum('oreb')), String(sum('dreb')), String(sum('pf')), '']
    };
  };
  const players = ['away', 'home'].map(k => ({ team: ids[k], tables: [table(k)] }));
  // The team numbers by ESPN's keys (statnames.mjs names them as the NBA's).
  const team = k => {
    const t = box[k].totals || {};
    return {
      'fieldGoalsMade-fieldGoalsAttempted': dash(t.field_goals), fieldGoalPct: String(Math.round(Number(t.field_goals_percentage) || 0)),
      'threePointFieldGoalsMade-threePointFieldGoalsAttempted': dash(t.three_pointers), threePointFieldGoalPct: String(Math.round(Number(t.three_pointers_percentage) || 0)),
      'freeThrowsMade-freeThrowsAttempted': dash(t.free_throws), freeThrowPct: String(Math.round(Number(t.free_throws_percentage) || 0)),
      totalRebounds: t.rebounds, offensiveRebounds: t.offensive_rebounds, defensiveRebounds: t.defensive_rebounds, assists: t.assists, steals: t.steals, blocks: t.blocks, turnovers: t.turnovers,
      fastBreakPoints: t.fast_break_points, pointsInPaint: t.points_in_paint, fouls: t.personal_fouls
    };
  };
  const [ta, th] = [team('away'), team('home')];
  const teamStats = Object.keys(th).filter(key => th[key] != null && ta[key] != null).map(key => ({ key, label: key, home: String(th[key]), away: String(ta[key]) }));
  return {
    league: e.league,
    status: e.status,
    sides: [away, home],
    home,
    away,
    byId: { [ids.home]: home, [ids.away]: away },
    teamStats,
    details: [],
    players,
    plays: [],
    feed: [],
    keyEvents: [],
    rosters: [],
    leaders: [],
    injuries: [],
    winProb: [],
    timeline: [],
    events: [],
    predict: null,
    series: [],
    form: [],
    table: [],
    venue: e.venue || '',
    city: '',
    attendance: null,
    officials: [],
    weather: ''
  };
}
