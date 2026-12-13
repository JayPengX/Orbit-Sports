// The title race on a league's table: the table as it stands this minute,
// and how soon the title can be won.
//
//   liveTable   ESPN's standings come in late (minutes to hours after a
//               final whistle): the finished games the table hasn't counted
//               yet added to it, marked as not settled. Never a game still
//               on (the owner, 2026-10-18: a 0:0 at 34' went in as a draw),
//               at half-time, delayed or suspended: only a final (FINAL).
//               A game is counted once only: by games played. A side's
//               record on the scoreboard (ESPN's, the team's season so far)
//               says how many games it will have played once this one is
//               in; a table that has that many already has it, and one
//               short of it gets it added (games in time order).
//               `live: true` (Jay 2026-11-09: "live standings for ongoing
//               games, including other simultaneously played games"): the
//               games on now in too, as their scores stand, each such row
//               marked (`live`: its score and clock) with how far it moved
//               from the table at kick-off (`moved`); said as provisional
//               where it's drawn, never counted silently. Halftime counts,
//               a game delayed or suspended doesn't. The races (clinches,
//               magic numbers) stay on the finals alone.
//   standingsRace  whether the top of each table is settled, the magic
//               number, and the earliest it could be: points (soccer, F1)
//               or wins (baseball, basketball).

import { tableKey } from './tiebreak.mjs';

const num = v => {
  const n = parseFloat(String(v ?? '').replace(/[^\d.-]/g, ''));
  return Number.isFinite(n) ? n : 0;
};
const has = v => v != null && v !== '';
// A win percentage as a table writes it (".667", "1.000"; ".000" before a game).
export const pctText = (w, l) => (w + l ? (w / (w + l)).toFixed(3).replace(/^0/, '') : '.000');
// Games behind the leader (each { w, l }): "-" for the leader and for any
// side not behind it (more wins and losses, a lower percentage). Every
// table's GB (ESPN's where it leaves it out, CPBL's, a count of results).
export function gbText(top, r) {
  const gb = (top.w - r.w + (r.l - top.l)) / 2;
  return gb > 0 ? String(gb) : '-';
}
// GB as a table column shows it: one decimal so whole and half games line up
// ("4" → "4.0", "+3" → "+3.0", "4.5" and "-" as given).
export const gbShown = v => (/^[+]?\d+$/.test(String(v ?? '').trim()) ? `${String(v).trim()}.0` : v);
// A season's games for each side, where it isn't each other side twice
// (CPBL's table is a half-season's: 60; a European cup's league phase is 8
// games each, not a round robin of its 36).
export const SEASON_GAMES = { mlb: 162, nba: 82, mls: 34, cpbl: 60, ucl: 8, uel: 8, uecl: 6, nfl: 17, tpbl: 36 };

// A game the table counts (the regular season: not the preseason, play-in, playoffs or all-star game).
export const COUNTS = e => !['pre', 'post', 'final', 'playin', 'allstar', 'off'].includes(e.stage?.key || '');
// A game over and done (ESPN's final, or over by the rules: overByRule):
// the only kind a table adds. Not on, at half-time, delayed, suspended or called off.
export const FINAL = e => e.status?.state === 'post' && e.status.completed === true && !e.status.void && !e.status.delayed;
const playedOf = (r, sport) => (sport === 'soccer' ? num(r.stats.GP) : num(r.stats.W) + num(r.stats.L) + num(r.stats.T));
// "4-0-1", "90-72": the games in a record.
const recordGames = rec => (/^\d+(-\d+)+$/.test(String(rec || '').trim()) ? String(rec).split('-').reduce((a, n) => a + Number(n), 0) : null);

// groups: the standings ([{ name, rows: [{ id, stats }] }]); events: the
// league's recent games (any state). → the groups, the uncounted games in,
// re-ordered, their rows marked `fresh` ('post': a final not yet in the
// official table); `.fresh` on the array: how many games were added.
export const ON_NOW = e => e.status?.state === 'in' && !e.status.void && !e.status.delayed && !/suspend|postpone|delay/i.test(`${e.status.detail || ''} ${e.status.short || ''}`);
export function liveTable(groups, events, sport, { teamOf = null, league = '', live = false, orderOf = null } = {}) {
  if (sport === 'racing') return liveRacing(groups, events, teamOf, live ? orderOf : null);
  if (!groups?.length || !['soccer', 'baseball', 'basketball'].includes(sport)) return groups;
  // Only what the table counts: finals of the regular season (not pre-season,
  // the play-ins, play-offs or an all-star game).
  const games = (events || []).filter(e => e.kind === 'match' && FINAL(e) && e.home?.id && e.away?.id && COUNTS(e));
  games.sort((x, y) => Date.parse(x.start) - Date.parse(y.start));
  // Each side's record (as of its latest final here: ESPN's is the season so
  // far, finals in) and its finals in time order: a final is the record's
  // games less the finals after it.
  const sides = new Map();
  for (const e of games)
    for (const s of [e.home, e.away]) {
      const x = sides.get(s.id) || { list: [] };
      x.list.push(e);
      x.n = recordGames(s.record);
      sides.set(s.id, x);
    }
  const doneAfter = (e, side) => {
    const x = sides.get(side.id);
    if (x?.n == null) return null;
    return x.n - x.list.filter(g => Date.parse(g.start) > Date.parse(e.start)).length;
  };
  const out = groups.map(g => ({ ...g, rows: g.rows.map(r => ({ ...r, stats: { ...r.stats } })) }));
  const rowOf = id => {
    for (const g of out) {
      const r = g.rows.find(x => x.id === id);
      if (r) return [g, r];
    }
    return [];
  };
  // A result put into its two rows (a game on: as it stands): false where its score isn't a number.
  const add = (h, a, e) => {
    const [hs, as] = [Number(e.home.score), Number(e.away.score)];
    if (!Number.isFinite(hs) || !Number.isFinite(as) || !has(e.home.score) || !has(e.away.score)) return false;
    if (sport === 'soccer') {
      for (const [r, f, ag] of [[h, hs, as], [a, as, hs]]) {
        r.stats.GP = String(num(r.stats.GP) + 1);
        const k = f > ag ? 'W' : f === ag ? 'D' : 'L';
        r.stats[k] = String(num(r.stats[k]) + 1);
        r.stats.P = String(num(r.stats.P) + (f > ag ? 3 : f === ag ? 1 : 0));
        if (has(r.stats.F)) r.stats.F = String(num(r.stats.F) + f);
        if (has(r.stats.A)) r.stats.A = String(num(r.stats.A) + ag);
        const gd = num(r.stats.GD) + f - ag;
        r.stats.GD = gd > 0 ? `+${gd}` : String(gd);
      }
    } else if (hs !== as) {
      // (A tie: no win or loss, only marked.)
      const [w, l] = hs > as ? [h, a] : [a, h];
      w.stats.W = String(num(w.stats.W) + 1);
      l.stats.L = String(num(l.stats.L) + 1);
      for (const r of [w, l]) r.stats.PCT = pctText(num(r.stats.W), num(r.stats.L));
    }
    return true;
  };
  let fresh = 0;
  const touched = new Set();
  for (const e of games) {
    const [gh, h] = rowOf(e.home.id);
    const [ga, a] = rowOf(e.away.id);
    if (!h || !a) continue;
    const [dh, da] = [doneAfter(e, e.home), doneAfter(e, e.away)];
    if (dh == null || da == null) continue;
    // In the table already (both sides), or the record not caught up yet: as it is.
    if (playedOf(h, sport) >= dh || playedOf(a, sport) >= da) continue;
    if (playedOf(h, sport) !== dh - 1 || playedOf(a, sport) !== da - 1) continue;
    if (!add(h, a, e)) continue;
    h.fresh = a.fresh = 'post';
    touched.add(gh).add(ga);
    fresh++;
  }
  const order = g => {
    // The league's own tiebreaks as far as the table holds them (Serie A's head-to-head first: points alone, ESPN's order kept between those level).
    const key = tableKey(league, sport);
    // A zone (the Champions League's, the drop) is a place's, not a side's:
    // kept by place through the new order (a side moved up into 5th came
    // without the colour, the one it passed took 5th's down to 6th).
    const zones = g.rows.map(r => [r.note, r.color]);
    g.rows.sort((x, y) => {
      const [p, q] = [key(x), key(y)];
      for (let i = 0; i < p.length; i++) if (p[i] !== q[i]) return q[i] - p[i];
      return 0;
    });
    g.rows.forEach((r, i) => ([r.note, r.color] = zones[i]));
    const top = g.rows[0];
    for (const [i, r] of g.rows.entries()) {
      if (sport === 'soccer') r.stats.GAP = i === 0 ? '-' : String(num(top.stats.P) - num(r.stats.P));
      else r.stats.GB = gbText({ w: num(top.stats.W), l: num(top.stats.L) }, { w: num(r.stats.W), l: num(r.stats.L) });
    }
  };
  for (const g of touched) order(g);
  // The games on now, as they stand (`live`).
  if (live) {
    const on = (events || []).filter(e => e.kind === 'match' && ON_NOW(e) && e.home?.id && e.away?.id && COUNTS(e) && has(e.home.score) && has(e.away.score));
    const moving = new Set();
    for (const e of on) {
      const [gh, h] = rowOf(e.home.id);
      const [ga, a] = rowOf(e.away.id);
      if (!h || !a || h.live || a.live) continue;
      for (const g of [gh, ga]) if (!moving.has(g)) (moving.add(g), g.rows.forEach((r, i) => (r.was = i)));
      if (!add(h, a, e)) continue;
      const clock = e.status?.short || e.status?.detail || '';
      h.live = { for: Number(e.home.score), against: Number(e.away.score), clock, id: e.id };
      a.live = { for: Number(e.away.score), against: Number(e.home.score), clock, id: e.id };
    }
    for (const g of moving) {
      order(g);
      g.rows.forEach((r, i) => ((r.moved = r.was - i), delete r.was));
    }
    out.live = on.length;
  }
  out.fresh = fresh;
  // (The season's year with it, as the table it was made from.)
  out.year = groups.year;
  return out;
}

// Every place in one table, as far as the maths goes: each side's lowest
// and highest total by the end (what it has; that plus everything still to
// play for), so the best and worst place it can finish. A place is settled
// when the best and worst are the same. Ties count against certainty (a
// side level on the most it can make could still go above).
//
// opts: `total` (each side's games in the season; null: twice each other
// side), `left` (racing: { races, sprints } still to run), `team` (racing:
// a constructors' table, two cars scoring).
// → { unit ('pts' | 'wins'), rows: [{ id, best, worst, settled }], title,
// places: [{ pos, rows }] (the next places still open, who's in them),
// zones: [{ note, color, from, to, bottom, sure: [ids] }] } or null.
// A race's points by place (no point for the fastest lap since 2025).
export const RACE_POINTS = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1];
const RACE_MAX = { driver: { race: 25, sprint: 8 }, team: { race: 25 + 18, sprint: 8 + 7 } };
export function standingsRace(group, sport, { total = null, left = null, team = false } = {}) {
  const rows = group?.rows || [];
  if (rows.length < 2) return null;
  let have;
  let more;
  let unit = 'pts';
  if (sport === 'racing') {
    if (!left) return null;
    const m = RACE_MAX[team ? 'team' : 'driver'];
    have = r => num(r.stats.PTS);
    more = () => left.races * m.race + left.sprints * m.sprint;
  } else if (sport === 'soccer') {
    const games = total || (rows.length > 3 ? 2 * (rows.length - 1) : null);
    if (!games) return null;
    have = r => num(r.stats.P);
    more = r => 3 * Math.max(0, games - num(r.stats.GP));
  } else if (sport === 'baseball' || sport === 'basketball') {
    if (!total) return null;
    unit = 'wins';
    have = r => num(r.stats.W);
    more = r => Math.max(0, total - num(r.stats.W) - num(r.stats.L));
  } else return null;
  // Before a ball's been kicked (or a race run): nothing to say yet.
  const played = r => (sport === 'soccer' ? num(r.stats.GP) : sport === 'racing' ? num(r.stats.PTS) : num(r.stats.W) + num(r.stats.L));
  if (!rows.some(r => played(r) > 0)) return null;
  const lo = rows.map(have);
  const hi = rows.map((r, i) => lo[i] + more(r));
  const out = rows.map((r, i) => {
    let best = 1;
    let worst = 1;
    rows.forEach((_, j) => {
      if (j === i) return;
      if (lo[j] > hi[i]) best++;
      if (hi[j] >= lo[i]) worst++;
    });
    return { id: r.id, best, worst, settled: best === worst, row: r };
  });
  // The title: won, or how many more the leader needs if every rival wins
  // out (points, or wins and rivals' losses: baseball's magic number), and
  // the soonest it can be (each game the leader wins and the nearest rival
  // doesn't, it comes closer by both). The same for any place `k` (0 the
  // title, 1 the runner-up's once the title's won): its holder against those
  // below it.
  const m = sport === 'racing' ? RACE_MAX[team ? 'team' : 'driver'] : null;
  const weeks = sport === 'racing' && left.list?.length === left.races ? left.list : null;
  const sprintAt = k => (weeks ? Boolean(weeks[k - 1]?.sprint) : k <= left.sprints);
  // A weekend's most (a race's, its sprint's).
  const weekendMost = k => m.race + (sprintAt(k) ? m.sprint : 0);
  const crown = k => {
    const lead = rows[k];
    const rivalBest = Math.max(...hi.slice(k + 1));
    const magic = Math.max(0, rivalBest - lo[k] + 1);
    const step = sport === 'racing' ? 2 * m.race : sport === 'soccer' ? 6 : 2;
    const leadLeft = sport === 'racing' ? left.races : sport === 'soccer' ? more(lead) / 3 : more(lead);
    let soonest = magic === 0 ? 0 : Math.ceil(magic / step);
    let atName = '';
    if (sport === 'racing') {
      soonest = null;
      for (let w = 1, gain = 0; w <= left.races; w++) {
        gain += 2 * weekendMost(w);
        if (gain >= magic) {
          soonest = w;
          break;
        }
      }
      if (weeks && soonest) atName = weeks[soonest - 1].name;
      if (magic === 0) soonest = 0;
    } else if (soonest > leadLeft) soonest = null;
    // The lead over the nearest rival, and the most that rival can still score: past it, it's settled.
    const ri = hi.indexOf(rivalBest, k + 1);
    // What side j can still score after the soonest (each weekend its most: a race's, a sprint's; a game's 3).
    let span = 0;
    for (let w = 1; w <= (soonest || 0); w++) span += sport === 'racing' ? weekendMost(w) : sport === 'soccer' ? 3 : 1;
    const leftAfter = j => (sport === 'soccer' ? 3 * Math.max(0, more(rows[j]) / 3 - (soonest || 0)) : Math.max(0, hi[j] - lo[j] - span));
    const t = { leader: lead, done: out[k].settled && out[k].best === k + 1, magic, soonest, gap: lo[k] - lo[ri], avail: hi[ri] - lo[ri], leadAt: leftAfter(ri) + 1, at: atName, round: sport !== 'racing' && soonest != null ? played(lead) + soonest : null, left: leadLeft };
    if (unit !== 'pts' || !(soonest > 0)) return t;
    // How much more than each rival the holder has to score by then (the
    // lead it needs then less the lead now; under 0: how much it can be
    // outscored by), for every rival that could still stop it then (the
    // owner, 2026-10-26: one rule for every case, not a sentence for each).
    // (Most a rival can outscore the holder by: a game's 3 each, a weekend's most.)
    const swing = j => (sport === 'soccer' ? 3 * Math.min(soonest, more(rows[j]) / 3) : span);
    t.margins = rows
      .map((r, j) => ({ row: r, j, d: leftAfter(j) + 1 - (lo[k] - lo[j]) }))
      .filter(x => x.j > k && x.d > -swing(x.j))
      .sort((a, b) => b.d - a.d)
      .map(({ row, d }) => ({ row, d }));
    // F1, settled at the soonest by the next weekend: as results (the owner,
    // 2026-10-26: "領先 123 分，墨西哥站後需領先 101 分" was hard to read): the
    // holder's points that do it whatever the rest score, and the rivals'
    // that stop it should the holder score none. A race's place for them on
    // a weekend without a sprint (a driver's), else points.
    if (sport === 'racing' && soonest === 1) {
      const most = weekendMost(1);
      const mine = Math.max(0, ...t.margins.map(x => x.d + most));
      const placeFor = pts => (team || sprintAt(1) ? 0 : RACE_POINTS.findLastIndex(p => p >= pts) + 1);
      t.weekend = {
        mine: mine <= most ? { pts: mine, place: placeFor(mine) } : null,
        // (Two at most named: "Russell、Leclerc 都沒贏"; none when a rival stops it scoring nothing.)
        theirs: t.margins.length && t.margins.length <= 2 && t.margins.every(x => x.d < 0) ? t.margins.map(x => ({ row: x.row, pts: 1 - x.d, place: placeFor(1 - x.d) })) : null
      };
    }
    return t;
  };
  const title = crown(0);
  // A table not in order of what's counted (MLB's, by playoff seed), or a
  // season over: no places to work out, only the title.
  const ordered = lo.every((v, i) => i === 0 || v <= lo[i - 1]);
  const over = rows.every(r => more(r) === 0);
  if (!ordered || over) for (const x of out) x.settled = false;
  // The title won: the next place still open, its race the same way, down
  // the table as each is settled (Jay, 2026-10-26, again 10-27: Nashville
  // sure of first, the fight for second next; every place settled, only who
  // won). `place`: its index (1 second). A constructors' table has its fights instead.
  const open = out.findIndex((x, i) => i > 0 && !x.settled);
  if (!(sport === 'racing' && team) && ordered && !over && title.done && rows.length > 2 && open > 0 && open < rows.length - 1) title.second = { ...crown(open), place: open };
  // A constructors' championship's close fights, once its champion is
  // decided (every place is the team's prize money; a driver's 7th or 8th
  // is nothing in itself):
  // runs of places still open where each side can still catch the one
  // above, and the run is within one weekend's points (a race's and a
  // sprint's most) top to bottom; the closest two. A team sport's places
  // inside a zone change nothing (its zones say what's at stake): none.
  const places = [];
  if (sport === 'racing' && team && ordered && !over && out[0].settled && out[0].best === 1) {
    const m = RACE_MAX[team ? 'team' : 'driver'];
    const weekend = m.race + (left.sprints ? m.sprint : 0);
    for (let i = 1; i < rows.length; ) {
      let j = i;
      while (j + 1 < rows.length && hi[j + 1] >= lo[j] && !out[j + 1].settled && lo[i] - lo[j + 1] <= weekend) j++;
      if (j > i && !out[i].settled) places.push({ pos: i + 1, to: j + 1, rows: out.slice(i, j + 1).map(x => x.row), spread: lo[i] - lo[j] });
      i = j + 1;
    }
    places.sort((a, b) => a.spread - b.spread || a.pos - b.pos).splice(2);
    places.sort((a, b) => a.pos - b.pos);
  }
  // ESPN's zones (its notes on the rows: Champions League, relegation…): the
  // places they cover, and who's sure of being in.
  const zones = [];
  rows.forEach((r, i) => {
    if (!r.note) return;
    const z = zones.at(-1);
    if (z && z.note === r.note && z.to === i) z.to = i + 1;
    else zones.push({ note: r.note, color: r.color || '', from: i + 1, to: i + 1 });
  });
  if (!ordered || over) zones.length = 0;
  for (const z of zones) {
    z.bottom = z.to === rows.length;
    z.sure = out.filter(x => (z.bottom ? x.best >= z.from : x.worst <= z.to && x.best >= z.from)).map(x => x.id);
  }
  // A zone's fight, by the numbers alone (no point of the season set): at its edge (a good
  // zone's last place; the last place above a bottom one), the sides that
  // can still finish either side of it and are close to it. Football's tables (their zones are ESPN's notes).
  if (sport === 'soccer' && ordered && !over) {
    for (const z of zones) {
      const edge = z.bottom ? z.from - 1 : z.to;
      if (edge < 1 || edge >= rows.length) continue;
      // Close: a fifth of the points the side on the line can still win,
      // a game's at least (MLS with 7 to go: 4, Columbus and Toronto in).
      const reach = Math.max(3, Math.round(more(rows[edge - 1]) / 5));
      // (Those in: as close to the first side out; those out: to the last side in.)
      const fight = out.filter((x, k) => x.best <= edge && x.worst > edge && lo[k] >= lo[edge - 1] - reach && lo[k] <= lo[edge] + reach);
      // Two to eight sides: more is half the table bunched (a Champions
      // League table after four matchdays; any league early on), not a fight.
      const pts = fight.map(x => lo[out.indexOf(x)]);
      if (fight.length > 1 && fight.length <= 8) {
        z.fight = { rows: fight.map(x => x.row), spread: Math.max(...pts) - Math.min(...pts) };
      }
    }
  }
  return { unit, rows: out, title, places, zones };
}

// Football, settled by the next game: what a side needs from it against
// one rival, as results (Jay 2026-10-30: "得分不少於達拉斯" read oddly, a
// game is won, drawn or lost). `d`: how much more it must take than the
// rival from it (title.mjs margins: under 0, how much less it may). `vs`:
// the two play each other next (New England v Miami, 2026-11-01): a win is
// 3 for one and none for the other, so only a win (3 up), a draw (level)
// or a loss (3 down). → 'beat' | 'unbeaten' (vs), 'win' | 'winOrTheyDont'
// | 'unbeatenOrTheyDont' | 'noWorse' | 'better' | 'winTheyDont' |
// 'winTheyLose' (each its own next game), null: nothing needed, or no
// result does it.
export function nextNeed(d, vs) {
  if (d <= -3) return null;
  if (vs) return d <= 0 ? 'unbeaten' : d <= 3 ? 'beat' : null;
  return { '-2': 'unbeatenOrTheyDont', '-1': 'winOrTheyDont', 0: 'noWorse', 1: 'better', 2: 'winTheyDont', 3: 'winTheyLose' }[d] || null;
}

// Every rival that could still stop it (margins, [{ row, d }]), `vs` the
// id of the holder's next opponent: the needs, less those another implies
// (New England must beat Miami; Chicago, stopping it only if New England
// lose, then needn't be said). null when one can't be said as results.
export function nextNeeds(margins, vs) {
  const R = [3, 1, 0];
  const qs = (row, r) => (row.id === vs ? [{ 3: 0, 1: 1, 0: 3 }[r]] : R);
  const all = margins.map(({ row, d }) => ({ row, need: nextNeed(d, row.id === vs), sure: R.filter(r => qs(row, r).every(q => r - q >= d)), can: R.filter(r => qs(row, r).some(q => r - q >= d)) }));
  if (all.some(x => !x.need)) return null;
  return all.filter(j => !all.some(i => i !== j && i.can.every(r => j.sure.includes(r)) && !(j.can.every(r => i.sure.includes(r)) && all.indexOf(j) < all.indexOf(i)))).map(({ row, need }) => ({ row, need }));
}

// The soonest a place can be settled, said by the leader's game day once its schedule has it
// (最快 1/20), the round or game only without one (最快第 7 比賽日, 最快第 23 場). Jay 12-14: a round
// with its day ran past the line and lost the day; a game's number alone said nothing.
// `round`: the round's own words (第 7 比賽日), none for a league counted in games.
export function soonestWord({ day = '', round = '', game, en = false, bold = x => x }) {
  if (day) return en ? `on ${bold(day)} at the earliest` : `最快 ${bold(day)}`;
  if (round) return en ? `in ${round} at the earliest` : `最快${round}`;
  return en ? `in game ${bold(game)} at the earliest` : `最快第 ${bold(game)} 場`;
}

// F1: a race (or sprint) on now or just over, its points by the running
// order, until the championship's own column for that weekend has them.
// ESPN's table has a column a weekend (its points; "-" or blank until it's
// counted, "-" also a weekend without points): counted once any side has a
// number there. A sprint weekend's column can hold the sprint alone (its
// points, 36 in all, at most): then the race still goes in.
export const POINTS = { Race: [25, 18, 15, 12, 10, 8, 6, 4, 2, 1], SR: [8, 7, 6, 5, 4, 3, 2, 1] };
const SPRINT_TOTAL = 36;
// A weekend's column in ESPN's F1 table ({ key, name }), by the weekend's
// name: ESPN's own ("Singapore Airlines Singapore Grand Prix") or F1's
// ("Singapore Grand Prix"), the one inside the other.
export function roundOf(group, name) {
  const want = plain(name);
  return (want && group?.rounds?.find(r => plain(r.name) === want || plain(r.name).includes(want) || want.includes(plain(r.name)))) || null;
}
// Whether ESPN's table has a weekend's sprint or race in: its column has
// numbers (the race: more than a sprint's whole 36, on a sprint weekend).
// No column found: taken as in (never counted twice).
export function roundCounted(group, name, abbr, sprintWeekend = false) {
  const col = roundOf(group, name)?.key;
  if (!col) return true;
  const sum = group.rows.reduce((a, r) => a + (/\d/.test(String(r.stats?.[col] ?? '')) ? num(r.stats[col]) : 0), 0);
  const counted = group.rows.some(r => /\d/.test(String(r.stats?.[col] ?? '')));
  return abbr === 'Race' && sprintWeekend ? sum > SPRINT_TOTAL : counted;
}
function liveRacing(groups, events, teamOf, orderOf = null) {
  if (!groups?.length) return groups;
  const out = groups.map(g => ({ ...g, rows: g.rows.map(r => ({ ...r, stats: { ...r.stats } })) }));
  const weekends = new Map();
  for (const e of events || []) if (e.sessions?.length && !weekends.has(e.weekend || e.id)) weekends.set(e.weekend || e.id, e);
  let fresh = 0;
  for (const e of weekends.values()) {
    // Only a sprint or race that's over: the order while it runs isn't points
    // (the table moved with every pass during a session, 2026-10-10).
    const scoring = e.sessions.filter(x => POINTS[x.abbr] && x.status?.state === 'post' && x.field?.length);
    if (!scoring.length) continue;
    let added = false;
    for (const g of out) {
      const todo = scoring.filter(x => !roundCounted(g, e.enName || e.name, x.abbr, e.sessions.some(y => y.abbr === 'SR')));
      if (!todo.length) continue;
      const col = roundOf(g, e.enName || e.name)?.key;
      const team = !g.rows.some(r => r.athlete);
      for (const x of todo)
        x.field.forEach((side, i) => {
          const pts = POINTS[x.abbr][i];
          if (!pts) return;
          const r = team ? g.rows.find(r => teamOf && teamOf(side) && sameTeam(teamOf(side), r)) : g.rows.find(r => r.id === side.id);
          if (!r) return;
          r.stats.PTS = String(num(r.stats.PTS) + pts);
          // (The weekend's own column too: a driver's page lists each weekend's points.)
          if (col) r.stats[col] = String(num(r.stats[col]) + pts);
          r.fresh = r.fresh || 'post';
        });
      g.rows.sort((a, b) => num(b.stats.PTS) - num(a.stats.PTS));
      const top = num(g.rows[0].stats.PTS);
      g.rows.forEach((r, i) => ((r.stats.GAP = i === 0 ? '-' : String(top - num(r.stats.PTS))), r.stats.RK != null && (r.stats.RK = String(i + 1))));
      added = true;
    }
    if (added) fresh++;
  }
  // A race or sprint on now (`orderOf(weekend, session)`: its cars in order, [{ name, team, pos, out }]),
  // its points as the cars run, marked on their rows with their place and move (Jay 12-06: "live
  // leaderboard for F1 like those in NBA and soccer"; the standings stood still through a race).
  let on = 0;
  for (const e of orderOf ? weekends.values() : []) {
    for (const x of e.sessions.filter(y => POINTS[y.abbr] && y.status?.state === 'in')) {
      const cars = orderOf(e, x);
      if (!cars?.length) continue;
      on++;
      for (const g of out) {
        const team = !g.rows.some(r => r.athlete);
        g.rows.forEach((r, i) => (r.was = i));
        const byTeam = new Map();
        for (const c of cars) {
          const pts = c.out ? 0 : POINTS[x.abbr][c.pos - 1] || 0;
          const r = team ? g.rows.find(r => teamOf && sameTeam(c.team || teamOf({ name: c.name }) || '', r)) : g.rows.find(r => sameDriver(c.name, r));
          if (!r) continue;
          if (team) byTeam.set(r, (byTeam.get(r) || 0) + pts);
          else {
            r.stats.PTS = String(num(r.stats.PTS) + pts);
            r.live = { pos: c.out ? 0 : c.pos, add: pts, race: x.abbr };
          }
        }
        for (const [r, pts] of byTeam) {
          r.stats.PTS = String(num(r.stats.PTS) + pts);
          r.live = { add: pts, race: x.abbr };
        }
        g.rows.sort((a, b) => num(b.stats.PTS) - num(a.stats.PTS) || a.was - b.was);
        const top = num(g.rows[0].stats.PTS);
        g.rows.forEach((r, i) => ((r.stats.GAP = i === 0 ? '-' : String(top - num(r.stats.PTS))), r.stats.RK != null && (r.stats.RK = String(i + 1)), (r.moved = r.was - i), delete r.was));
      }
    }
  }
  out.live = on;
  out.fresh = fresh;
  out.year = groups.year;
  return out;
}
// A driver's row by the car's name ("Andrea Kimi Antonelli" to ESPN's "Kimi Antonelli"): the whole
// name, else the family name.
const sameDriver = (name, r) => {
  const [a, b] = [plain(name), plain(r.en || r.name)];
  if (!a || !b) return false;
  if (a === b) return true;
  const last = s => plain(String(s).split(' ').filter(w => !/^(jr|sr)\.?$/i.test(w)).at(-1));
  return last(name) === last(r.en || r.name);
};
const plain = s => String(s || '').toLowerCase().replace(/[^a-z]/g, '');
const sameTeam = (name, r) => {
  const [a, b] = [plain(name), plain(r.en || r.name)];
  return Boolean(a && b) && (a.includes(b) || b.includes(a));
};

// A long club name's two words, so it wraps between them (巴黎 / 聖日耳曼, Jay 12-14: not
// 巴黎聖 / 日耳曼): the club's word at its end (聖日耳曼, 競技, 熱刺, 州立…) or its city at its
// start; one piece when it's short or has neither (then it shrinks, or wraps anywhere).
const NAME_ENDS = ['聖日耳曼', '馬德里', '慕尼黑', '貝蒂斯', '鹽湖城', '流浪者', '星期三', '中央陸軍', '斯巴達', '競技', '森林', '熱刺', '州立', '理工', '學院', '國際', '聯合', '礦工', '紅星', '精英', '大學'];
const NAME_HEADS = ['巴黎', '皇家', '拜仁', '曼徹斯特', '諾丁漢', '托特納姆', '謝菲爾德', '布拉格', '里斯本', '鹿特丹', '貝爾格勒', '克拉科夫', '索非亞'];
export function nameWords(name) {
  const s = String(name || '');
  if ([...s].length < 5) return [s];
  const end = NAME_ENDS.find(w => s.endsWith(w) && s.length - w.length >= 2);
  if (end) return [s.slice(0, -end.length), end];
  const head = NAME_HEADS.find(w => s.startsWith(w) && s.length - w.length >= 2);
  return head ? [head, s.slice(head.length)] : [s];
}
