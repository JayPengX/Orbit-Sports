// A TPBL game's box score, the league's own (its site's /games/<id>/stats, read
// by the sports proxy: Orbit-Core's asia-baseball.js, its `/tpbl/box/`), in
// the shape the match sheet reads ESPN's NBA box score in (espn.mjs
// parseSummary): each quarter's points, each side's players with the NBA's
// columns and totals, the team numbers by ESPN's keys (數據), so a TPBL game's
// sheet is an NBA game's (Jay 11-30: "match the format of other sports").
import { ASIA } from './cpblbox.mjs';
import { posZh } from './statnames.mjs';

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
      // (His id and face, Core's: his page opens from here as an NBA player's does, Jay 12-06.)
      rows: rows.map(p => ({ id: p.id || '', name: p.name, full: p.name, headshot: p.photo || null, pos: p.pos, jersey: p.no, starter: p.starter, on: false, cameOn: false, dnp: !p.min && !p.pts, reason: '', stats: line(p) })),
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

// TPBL's players from its own site (Core's asia-baseball.js: `/tpbl/player/<id>`,
// `/tpbl/roster/<club>`), in the shapes ESPN's are read in (espn.mjs parseAthlete,
// parseRoster), so a TPBL player's page and a club's 陣容 are an NBA one's (Jay 12-06:
// "better coverage of 陣容, player image … NBA and MLB … the benchmark").
// A club's slug from its name (Hsinchu Toplus Lioneers: lioneers), and back.
export const tpblClub = en => String(en || '').trim().toLowerCase().split(/\s+/).at(-1) || '';
const TPBL_EN = { aquas: 'Kaohsiung Aquas', dea: 'New Taipei CTBC DEA', dreamers: 'Formosa Dreamers', kings: 'New Taipei Kings', leopards: 'Taoyuan Taiwan Beer Leopards', lioneers: 'Hsinchu Toplus Lioneers', mars: 'Taipei Taishin Mars' };
export const tpblPlayerUrl = id => (/^\d{1,7}$/.test(String(id)) ? `${ASIA}/tpbl/player/${id}.json` : null);
export const tpblRosterUrl = en => (TPBL_EN[tpblClub(en)] ? `${ASIA}/tpbl/roster/${tpblClub(en)}.json` : null);
const ageOn = (born, now) => {
  const [y, m, d] = String(born || '').split('-').map(Number);
  if (!y) return null;
  const t = new Date(now + 8 * 3_600_000);
  return t.getUTCFullYear() - y - (t.getUTCMonth() + 1 < m || (t.getUTCMonth() + 1 === m && t.getUTCDate() < d) ? 1 : 0);
};
// `zhOf(en)`: a club's name as Taiwan writes it ({ full, short }).
export function tpblAthlete(p, { zhOf = () => null, en = false, now = Date.now() } = {}) {
  const club = TPBL_EN[p?.club] || '';
  const zh = club ? zhOf(club) : null;
  const a = p?.avg;
  const one = v => (v == null ? '' : Number(v).toFixed(1));
  const list = a
    ? [
        ['PTS', 'Points', one(a.pts)],
        ['REB', 'Rebounds', one(a.reb)],
        ['AST', 'Assists', one(a.ast)],
        ['STL', 'Steals', one(a.stl)],
        ['BLK', 'Blocks', one(a.blk)],
        ['MIN', 'Minutes', one(a.min)],
        ['FG%', 'Field Goal %', a.fg == null ? '' : one(a.fg)],
        ['3P%', '3-Point %', a.tp == null ? '' : one(a.tp)],
        ['FT%', 'Free Throw %', a.ft == null ? '' : one(a.ft)]
      ]
        .filter(x => x[2] !== '')
        .map(([label, name, value]) => ({ label, name, value, rank: '' }))
    : [];
  return {
    id: String(p?.id ?? ''),
    // (His own site's name; its English one, an import's, beside it in English.)
    name: en && p?.en ? p.en : p?.name || '',
    headshot: p?.photo || p?.face || null,
    jersey: p?.no || '',
    // (PG/SG: 控衛／得分後衛, each part in words.)
    position: en ? p?.pos || '' : String(p?.pos || '').split('/').filter(Boolean).map(x => posZh(x, 'basketball')).join('／'),
    team: en ? club : zh?.full || club,
    teamShort: en ? club.split(' ').at(-1) : zh?.short || club,
    teamId: club,
    allStar: false,
    teamColor: '',
    teamLogo: '',
    age: ageOn(p?.born, now),
    born: p?.born || '',
    dob: p?.born || '',
    birthPlace: '',
    height: p?.height ? `${p.height} cm` : '',
    weight: p?.weight ? `${p.weight} kg` : '',
    status: '',
    injuries: [],
    injury: null,
    stats: { title: p?.gp ? (en ? `This season · ${p.gp} games` : `本季 · ${p.gp} 場`) : '', list },
    draft: '',
    debut: null,
    experience: '',
    college: '',
    country: '',
    flag: ''
  };
}
// A position as ESPN's NBA rosters have it (G, F, C, G-F, F-C): PG/SG a guard, SG/SF a guard-forward,
// so a club's 陣容 falls into the NBA's groups, not one for each pairing (Jay 12-06).
export const broadPos = pos => [...new Set(String(pos || '').split('/').map(x => (/G$/.test(x) ? 'G' : /F$/.test(x) ? 'F' : x === 'C' ? 'C' : '')).filter(Boolean))].join('-');
// A club's 陣容 (one group, as ESPN's NBA roster is).
export function tpblRoster(d, now = Date.now()) {
  return [{ name: '', players: (d?.players || []).map(p => ({ id: p.id, name: p.name, jersey: p.no || '', pos: broadPos(p.pos), age: ageOn(p.born, now), headshot: p.face || p.photo || null, injured: false })) }];
}
