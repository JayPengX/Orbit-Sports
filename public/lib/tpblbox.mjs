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
  const feed = tpblFeed(box, e);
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
    plays: feed.filter(p => p.scoring).slice(-60),
    feed,
    keyEvents: [],
    rosters: [],
    leaders: tpblLeaders(box, ids),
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

// The game's leaders (the NBA's three: points, rebounds, assists), each side's from its box score.
export function tpblLeaders(box, ids) {
  return ['away', 'home'].flatMap(k =>
    [['pts', 'Points'], ['reb', 'Rebounds'], ['ast', 'Assists']].flatMap(([c, stat]) => {
      const top = [...(box?.[k]?.players || [])].sort((a, b) => (Number(b[c]) || 0) - (Number(a[c]) || 0) || (Number(b.pts) || 0) - (Number(a.pts) || 0))[0];
      return top && Number(top[c]) > 0 ? [{ team: ids[k], stat, id: top.id || '', name: top.name, full: top.name, headshot: top.photo || null, value: String(top[c]) }] : [];
    })
  );
}

// The game's plays (Core's box carries them: TPBL's /broadcasts, slim) as ESPN's NBA
// feed reads, in its English (`makes`, `3-pt`, `free throw 1 of 2`, `(… assists)`), so
// 過程, its folding (plays.mjs) and its Chinese (moments.mjs) are an NBA game's (Jay 12-06:
// TPBL's live data "like NBA"). TPBL logs an assist and a steal after their play and a
// block before its shot: each said on that play, as ESPN does. A quarter's first
// moment's changes (the five starting) are left out.
const SHOT_EN = { JumpShot: 'jump shot', DrivingLayup: 'driving layup', Layup: 'layup', Dunk: 'dunk', AlleyOopDunk: 'alley oop dunk', FloatingJumpShot: 'floating jump shot', ReverseLayup: 'reverse layup', TurnaroundJumpShot: 'turnaround jump shot', PullUpJumpShot: 'pullup jump shot', StepBackJumpShot: 'step back jump shot', HookShot: 'hook shot', PutbackTipIn: 'putback tip shot', PutbackLayup: 'putback layup', PutbackDunk: 'putback dunk', FadeawayJumpShot: 'fadeaway jump shot', TipIn: 'tip shot' };
const TO_EN = { BadPass: 'bad pass', BallHandling: 'lost ball', OffensiveFoul: 'offensive foul', OutOfBounds: 'out of bounds lost ball', Travel: 'traveling', SquadTwentyFourSeconds: 'shot clock', DoubleDribble: 'double dribble', ThreeSeconds: '3 second violation', EightSeconds: '8 second violation', FiveSeconds: '5 second violation', BackCourt: 'backcourt' };
const words = v => String(v || '').replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase();
const ORD = ['', '1st', '2nd', '3rd', '4th'];
// (Under a minute in tenths, as ESPN's: 8.6.)
const clockOf = left => (left < 60 ? left.toFixed(1) : `${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')}`);
export function tpblFeed(box, e) {
  const list = box?.plays || [];
  if (!list.length) return [];
  const ids = { away: String(e?.away?.id ?? ''), home: String(e?.home?.id ?? '') };
  const faces = new Map(['home', 'away'].flatMap(k => (box[k]?.players || []).map(p => [String(p.id), p.photo || null])));
  const picOf = x => (x.pid ? { id: x.pid, name: x.name, headshot: faces.get(x.pid) || null } : null);
  const pointsOf = x => (x.type === 'ThreePointer' ? 3 : x.type === 'TwoPointer' ? 2 : x.type === 'FreeThrow' ? 1 : 0) * (x.out === 'Made' || x.out === 'AndOne' ? 1 : 0);
  // Each quarter's first moment (its starting five), by the clock's most left in it.
  const top = new Map();
  for (const x of list) top.set(x.q, Math.max(top.get(x.q) ?? 0, x.left));
  const used = new Set();
  const rows = [];
  const after = i => {
    const x = list[i];
    const run = { home: x.home + (x.side === 'home' ? pointsOf(x) : 0), away: x.away + (x.side === 'away' ? pointsOf(x) : 0) };
    const next = list[i + 1];
    return next ? { home: Math.max(run.home, next.home), away: Math.max(run.away, next.away) } : run;
  };
  // A trip's free throws: the shooter's at the same moment, in turn (1 of 2, 2 of 2).
  const trip = i => {
    const x = list[i];
    const same = list.map((y, n) => n).filter(n => list[n].type === 'FreeThrow' && list[n].pid === x.pid && list[n].q === x.q && list[n].left === x.left);
    return { k: same.indexOf(i) + 1, of: same.length };
  };
  let andOne = null;
  let quarter = list[0].q;
  list.forEach((x, i) => {
    // A quarter over: said once, as its next begins.
    const prev = rows.at(-1);
    if (x.q !== quarter && prev) rows.push({ id: `tpbl-end${quarter}`, text: `End of the ${ORD[quarter] || `${quarter}th`} ${quarter > 4 ? 'Overtime' : 'Quarter'}`, type: 'End Period', kind: '', alt: '', value: 0, period: String(quarter), periodNum: quarter, periodType: '', clock: '0:00', team: '', home: prev.home, away: prev.away, scoring: false, who: '', pic: null });
    quarter = x.q;
    if (used.has(i)) return;
    const base = { id: `tpbl${i}`, period: String(x.q), periodNum: x.q, periodType: '', clock: clockOf(x.left), team: ids[x.side] || '', ...after(i), alt: '', kind: '', value: pointsOf(x), scoring: pointsOf(x) > 0, who: x.name, pic: picOf(x) };
    const n = x.name;
    const ahead = (test, span = 4) => {
      for (let j = i + 1; j < Math.min(list.length, i + 1 + span); j++) if (!used.has(j) && test(list[j])) return j;
      return -1;
    };
    // (Either side of it: TPBL logs an assist or a steal now before its play, now after.)
    const near = (test, span = 4) => {
      for (let j = i - 1; j >= Math.max(0, i - 2); j--) if (!used.has(j) && test(list[j])) return j;
      return ahead(test, span);
    };
    if (x.type === 'Rotation') {
      if (x.out !== 'Entering' || x.left === top.get(x.q)) return;
      // Who went off for him: the same side's change at the same moment.
      const off = list.findIndex((y, j) => !used.has(j) && y.type === 'Rotation' && y.out === 'Leaving' && y.side === x.side && y.q === x.q && y.left === x.left);
      if (off >= 0) used.add(off);
      const o = off >= 0 ? list[off] : null;
      rows.push({ ...base, type: 'Substitution', text: o ? `${n} enters the game for ${o.name}` : `${n} enters the game`, ...(o ? { other: o.name, otherPic: picOf(o) } : {}) });
      return;
    }
    if (x.type === 'TwoPointer' || x.type === 'ThreePointer') {
      const what = `${x.type === 'ThreePointer' ? '3-pt ' : ''}${SHOT_EN[x.shot] || words(x.shot) || 'shot'}`;
      const made = x.out === 'Made' || x.out === 'AndOne';
      // The block, logged next to the shot it stopped (before it, mostly).
      const b = made ? -1 : near(y => y.type === 'Block' && y.side !== x.side, 1);
      if (b >= 0) used.add(b);
      const blk = b >= 0 ? list[b] : null;
      // The assist, logged just after the basket.
      const a = made ? near(y => y.type === 'Assist' && y.side === x.side) : -1;
      if (a >= 0) used.add(a);
      const helper = a >= 0 ? list[a] : null;
      if (x.out === 'AndOne') andOne = { pid: x.pid, clock: base.clock };
      rows.push({ ...base, type: words(x.shot || 'Shot').replace(/^./, c => c.toUpperCase()), text: blk ? `${blk.name} blocks ${n}'s ${what}` : `${n} ${made ? 'makes' : 'misses'} ${what}${helper ? ` (${helper.name} assists)` : ''}`, ...(helper ? { helpers: [{ pic: picOf(helper), name: helper.name, role: 'assist' }] } : {}) });
      return;
    }
    if (x.type === 'Block') {
      // (Said on the shot it stopped, next.)
      if (ahead(y => /Pointer$/.test(y.type) && y.out === 'Missed' && y.side !== x.side, 1) >= 0) return;
      rows.push({ ...base, type: 'Block', text: `${n} block` });
      return;
    }
    if (x.type === 'Assist' || x.type === 'Steal') {
      // (Said on its basket or its turnover: one to come takes it; one with none, on its own.)
      if (x.type === 'Assist' ? ahead(y => /Pointer$/.test(y.type) && (y.out === 'Made' || y.out === 'AndOne') && y.side === x.side, 2) >= 0 : ahead(y => y.type === 'Turnover' && y.side !== x.side, 2) >= 0) return;
      rows.push({ ...base, type: x.type, text: `${n} ${x.type === 'Steal' ? 'steal' : 'assist'}` });
      return;
    }
    if (x.type === 'FreeThrow') {
      const { k, of } = trip(i);
      // An and-one's free throw: on its basket's moment (plays.mjs folds them into one row).
      const clock = of === 1 && andOne?.pid === x.pid ? andOne.clock : base.clock;
      if (of === 1) andOne = null;
      rows.push({ ...base, clock, type: `Free Throw - ${k} of ${of}`, text: `${n} ${x.out === 'Made' ? 'makes' : 'misses'} free throw ${k} of ${of}` });
      return;
    }
    if (x.type === 'Turnover') {
      const s = near(y => y.type === 'Steal' && y.side !== x.side, 3);
      if (s >= 0) used.add(s);
      // (An offensive foul is logged twice, the foul and the turnover: said once, as the turnover.)
      const what = TO_EN[x.out] || words(x.out) || 'turnover';
      rows.push({ ...base, type: 'Turnover', text: `${n || 'team'} ${what} turnover${s >= 0 ? ` (${list[s].name} steals)` : ''}`, ...(s >= 0 ? { other: list[s].name, otherPic: picOf(list[s]) } : {}) });
      return;
    }
    if (x.type === 'RosterFoul' || /Foul$/.test(x.type)) {
      if (/^Offensive/.test(x.out) && ahead(y => y.type === 'Turnover' && y.out === 'OffensiveFoul' && y.pid === x.pid, 3) >= 0) return;
      const kind = /Unsportsmanlike|Disqualifying/.test(x.out) ? 'flagrant foul' : /Technical/.test(x.out) ? 'technical foul' : /^Offensive/.test(x.out) ? 'offensive foul' : 'personal foul';
      rows.push({ ...base, type: kind.replace(/^./, c => c.toUpperCase()), text: `${n || 'team'} ${kind}` });
      return;
    }
    if (x.type === 'Rebound') {
      const kind = x.out === 'Offensive' ? 'offensive rebound' : 'defensive rebound';
      rows.push({ ...base, type: kind.replace(/^./, c => c.toUpperCase()), text: n ? `${n} ${kind}` : `team rebound` });
      return;
    }
    if (x.type === 'Timeout') {
      rows.push({ ...base, type: 'Full Timeout', text: 'timeout', who: '', pic: null });
      return;
    }
    rows.push({ ...base, type: words(x.type), text: [n, words(x.type), words(x.out)].filter(Boolean).join(' ') });
  });
  const last = rows.at(-1);
  if (last && e?.status?.state === 'post') rows.push({ id: 'tpbl-end', text: 'End of Game', type: 'End Game', kind: '', alt: '', value: 0, period: String(last.periodNum), periodNum: last.periodNum, periodType: '', clock: '0:00', team: '', home: last.home, away: last.away, scoring: false, who: '', pic: null });
  return rows;
}

// TPBL's players from its own site (Core's asia-baseball.js: `/tpbl/player/<id>`,
// `/tpbl/roster/<club>`), in the shapes ESPN's are read in (espn.mjs parseAthlete,
// parseRoster), so a TPBL player's page and a club's 陣容 are an NBA one's (Jay 12-06:
// "better coverage of 陣容, player image … NBA and MLB … the benchmark").
// A club's slug from its name (Hsinchu Toplus Lioneers: lioneers), and back.
export const tpblClub = en => String(en || '').trim().toLowerCase().split(/\s+/).at(-1) || '';
const TPBL_EN = { aquas: 'Kaohsiung Aquas', dea: 'New Taipei CTBC DEA', dreamers: 'Formosa Dreamers', kings: 'New Taipei Kings', leopards: 'Taoyuan Taiwan Beer Leopards', lioneers: 'Hsinchu Toplus Lioneers', mars: 'Taipei Taishin Mars' };
export const tpblPlayerUrl = id => (/^\d{1,7}$/.test(String(id)) ? `${ASIA}/tpbl/player/${id}.json` : null);
// The league's 數據 (Core's `/tpbl/stats.json`: each player's season) as a page of ESPN's
// byathlete list, the NBA's, so its leaders are ranked as the NBA's are (leaders.mjs: the
// same stats, the same qualifiers); each one's face and club.
export const TPBL_STATS = `${ASIA}/tpbl/stats.json`;
export function tpblStatsPage(d, now = Date.now()) {
  const list = d?.players || [];
  if (!list.length) return null;
  const t = new Date(now + 8 * 3_600_000);
  const y = d.year ?? (t.getUTCMonth() >= 7 ? t.getUTCFullYear() : t.getUTCFullYear() - 1);
  return {
    season: { displayName: `${y}-${String((y + 1) % 100).padStart(2, '0')}` },
    categories: [
      { name: 'general', names: ['gamesPlayed', 'avgRebounds', 'avgMinutes'] },
      { name: 'offensive', names: ['avgPoints', 'avgAssists', 'avgThreePointFieldGoalsMade', 'fieldGoalPct', 'threePointFieldGoalPct', 'freeThrowPct', 'fieldGoalsMade', 'threePointFieldGoalsMade', 'freeThrowsMade'] },
      { name: 'defensive', names: ['avgSteals', 'avgBlocks'] }
    ],
    athletes: list.map(p => ({
      athlete: { id: p.id, displayName: p.name, shortName: p.name, teamId: TPBL_EN[p.club] || '', headshot: p.face ? { href: p.face } : null },
      categories: [
        { name: 'general', values: [p.g, p.reb, p.min] },
        { name: 'offensive', values: [p.pts, p.ast, p.tpm, p.fgp, p.tpp, p.ftp, p.fgm, p.tpmTotal, p.ftm] },
        { name: 'defensive', values: [p.stl, p.blk] }
      ]
    }))
  };
}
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
