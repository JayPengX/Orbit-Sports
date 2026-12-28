// Every league's playoffs (or a cup's knockout rounds) as one model for the
// 季後賽 view: the rounds in order, each with its dates and state, and its
// ties: real ones from the games (bracket.mjs), predicted ones from the
// table while the season's still on, or last season's when this one hasn't
// begun. Pure: app.js reads the games, table and calendar and hands them in.
//
//   playoffModel({ league, mode, events, groups, stages, season, now })
//     -> { mode: 'live' | 'projected' | 'last', season, rounds: [{ key, title, dates, state, ties }] }
//   a predicted tie: { projected: true, sides: [side | null, side | null], seeds: [n, n], labels: ['', '8/9 勝者'] }
import { buildBracket, undecided } from './bracket.mjs';
import { standingsRace, SEASON_GAMES } from './title.mjs';

const R = (key, zh, en, n) => ({ key, zh, en, n });
const CUP = [R('knockout-round-playoffs', '淘汰附加賽', 'Knockout playoffs', 8), R('round-of-16', '16 強', 'Round of 16', 8), R('quarterfinals', '八強', 'Quarterfinals', 4), R('semifinals', '準決賽', 'Semifinals', 2), R('final', '決賽', 'Final', 1)];
// Each league's rounds (its games' round keys), and how its first rounds
// come from the table (`project`: groups -> { roundKey: [predicted tie] }).
export const FORMATS = {
  mlb: {
    rounds: [R('RD16', '外卡賽', 'Wild Card', 4), R('QTR', '分區系列賽', 'Division Series', 4), R('SEMI', '聯盟冠軍賽', 'LCS', 2), R('FINAL', '世界大賽', 'World Series', 1)],
    // Each league: seeds 4 v 5 and 3 v 6; 1 and 2 wait in the Division Series (4/5's beside 1).
    project: g => leagues2(g).reduce((o, rows) => ({ RD16: [...(o.RD16 || []), pair(rows, 4, 5), pair(rows, 3, 6)], QTR: [...(o.QTR || []), waits(rows, 1, '4/5'), waits(rows, 2, '3/6')] }), {})
  },
  nba: {
    rounds: [R('PLAYIN', '附加賽', 'Play-In', 4), R('PLAYIN2', '第八種子戰', '8th Seed Game', 2), R('RD16', '首輪', 'First Round', 8), R('QTR', '分區準決賽', 'Conf. Semifinals', 4), R('SEMI', '分區冠軍賽', 'Conf. Finals', 2), R('FINAL', '總冠軍賽', 'NBA Finals', 1)],
    // Each conference: the play-in (7 v 8, 9 v 10, then 7/8's loser v 9/10's
    // winner), then 1 v 8, 4 v 5, 3 v 6, 2 v 7: the 7 and 8 places the
    // play-in's winners' (its games beside them: mergePlayIn).
    project: g => ({
      PLAYIN: leagues2(g).flatMap(rows => [pair(rows, 7, 8), pair(rows, 9, 10)]),
      PLAYIN2: leagues2(g).map(() => ({ projected: true, sides: [null, null], seeds: [0, 0], labels: ['7/8 敗者', '9/10 勝者'] })),
      RD16: leagues2(g).flatMap(rows => [{ ...waits(rows, 1, ''), seeds: [1, 8], labels: ['', '附加賽'] }, pair(rows, 4, 5), pair(rows, 3, 6), { ...waits(rows, 2, '7/8'), seeds: [2, 7] }])
    })
  },
  // The NFL's (11-26): each conference's 7 seeds, 2 v 7, 3 v 6, 4 v 5, the 1 seed waiting for the
  // lowest left; then the conference finals and the Super Bowl (ESPN's notes as keys, kit knockoutRound).
  nfl: {
    rounds: [R('wildcard', '外卡賽', 'Wild Card', 6), R('divisional', '分區賽', 'Divisional', 4), R('conference', '聯會冠軍賽', 'Conference', 2), R('superbowl', '超級盃', 'Super Bowl', 1)],
    project: g => leagues2(g).reduce((o, rows) => ({ wildcard: [...(o.wildcard || []), pair(rows, 2, 7), pair(rows, 3, 6), pair(rows, 4, 5)], divisional: [...(o.divisional || []), waits(rows, 1, '最低種子')] }), {})
  },
  mls: {
    rounds: [R('wildcard', '外卡賽', 'Wild Card', 2), R('round-one', '首輪', 'Round One', 8), R('conf-semis', '分區準決賽', 'Conf. Semifinals', 4), R('conf-finals', '分區冠軍賽', 'Conf. Finals', 2), R('final', 'MLS 盃決賽', 'MLS Cup', 1)],
    // MLS's own round dates, set before the sides are (Jay 2026-11-01: "is
    // MLS playoff time truly not determined yet?"): mlssoccer.com's key dates,
    // US days (an evening game there is the next morning here).
    official: {
      2026: { wildcard: ['2026-11-18'], 'round-one': ['2026-11-20', '2026-12-02'], 'conf-semis': ['2026-12-05', '2026-12-06'], 'conf-finals': ['2026-12-11', '2026-12-12'], final: ['2026-12-18'] }
    },
    // ESPN's games carry no seeds: each side's place in its conference's final table.
    tableSeeds: true,
    // Round One is a best of three (each game a win, a draw to penalties); ESPN's games don't say so.
    bestOf: { 'round-one': 3 },
    // (Rounds of one game: their game drawn once both sides are known, its time 待定.)
    single: ['conf-semis', 'conf-finals', 'final'],
    // Each conference: 8 v 9 for the last place; 1 v that winner, 4 v 5, 3 v 6, 2 v 7.
    project: g => leagues2(g).reduce((o, rows) => ({ wildcard: [...(o.wildcard || []), pair(rows, 8, 9)], 'round-one': [...(o['round-one'] || []), waits(rows, 1, '8/9'), pair(rows, 4, 5), pair(rows, 3, 6), pair(rows, 2, 7)] }), {}),
    fill: (rounds, g) => mlsAdvance(rounds, g)
  },
  // The league phase: 9-24 play off for the last 8 places (9 v 24, 10 v 23…, as the draw's pots pair them); 1-8 wait.
  ucl: { rounds: CUP, project: g => cupProject(g) },
  uel: { rounds: CUP, project: g => cupProject(g) },
  uecl: { rounds: CUP, project: g => cupProject(g) },
  // League A's group winners and runners-up to the quarterfinals (winners v another group's runners-up).
  nationsleague: {
    rounds: [R('quarterfinals', '八強', 'Quarterfinals', 4), R('semifinals', '準決賽', 'Semifinals', 2), R('final', '決賽', 'Final', 1)],
    project: g => {
      const groups = (g || []).filter(x => /^group a\d/i.test(x.en || x.name));
      if (groups.length < 4) return {};
      const t = (i, k) => side(groups[i].rows[k], k + 1);
      // Each side's group by it ("A1 組"), its place as the seed.
      const name = i => (groups[i].en || groups[i].name).replace(/^group\s*/i, '');
      return { quarterfinals: [[0, 1], [1, 0], [2, 3], [3, 2]].map(([w, r]) => ({ projected: true, sides: [t(w, 0), t(r, 1)], seeds: [1, 2], labels: [`${name(w)} 組`, `${name(r)} 組`] })) };
    }
  },
  // (Its League A groups the bracket's first column: unlGroupColumn.)
  // The challenge (best of five, the half champion a win given) and the
  // Taiwan Series against the better half champion, who waits (espn.mjs cpblSeeds).
  cpbl: {
    rounds: [R('challenge', '季後挑戰賽', 'Playoff Challenge', 1), R('final', '台灣大賽', 'Taiwan Series', 1)],
    project: (g, seeds) => {
      const club = cpblClub(g);
      if (!seeds?.direct) return {};
      return {
        challenge: [{ projected: true, sides: [club(seeds.given), club(seeds.rival)], seeds: [0, 0], labels: [seeds.given ? '一勝優勢' : '', ''] }],
        final: [{ projected: true, sides: [club(seeds.direct), null], seeds: [0, 0], labels: ['', '挑戰賽勝者'] }]
      };
    },
    // The Taiwan Series before it's drawn: the club waiting in it, and the challenge's winner (or both its sides).
    fill: (rounds, g, seeds) => {
      const [ch, fin] = ['challenge', 'final'].map(k => rounds.find(r => r.key === k));
      if (!fin || fin.ties.some(Boolean) || !seeds?.direct) return;
      const t = ch?.ties.find(x => x && !x.projected);
      const waiting = t?.sides.find(x => String(x.id) === seeds.direct) ? null : cpblClub(g)(seeds.direct);
      if (!waiting) return;
      const won = t?.winner ? t.sides.find(x => String(x.id) === t.winner) : null;
      fin.ties = [
        t
          ? { id: 'final|pending|0', round: 'final', title: '', pending: true, kind: 'pending', sides: [waiting, won], options: [null, won ? null : t.sides], score: {}, winner: null, live: false, next: null, games: [] }
          : { projected: true, sides: [waiting, null], seeds: [0, 0], labels: ['', '挑戰賽勝者'] }
      ];
    }
  },
  // TPBL's (Jay 11-30; 2025-26's format): 1-3 through, 4 v 5 the 季後挑戰賽 (best of three, the 4 a win
  // given), the semifinals best of five (1 v 4/5, 2 v 3), the finals best of seven.
  tpbl: {
    rounds: [R('playin', '季後挑戰賽', 'Play-In', 1), R('semis', '準決賽', 'Semifinals', 2), R('final', '總冠軍賽', 'Finals', 1)],
    bestOf: { playin: 3, semis: 5, final: 7 },
    project: g => {
      const rows = bySeed(g).find(x => x.rows?.length >= 5)?.rows;
      if (!rows) return {};
      return { playin: [pair(rows, 4, 5, ['一勝優勢', ''])], semis: [waits(rows, 1, '4/5'), pair(rows, 2, 3)] };
    }
  },
  // The NBA Cup's knockout: each conference's four (three group winners and a wild card) in single games, the semifinals and the championship in Las Vegas.
  nbacup: { rounds: [R('QF', '八強', 'Quarterfinals', 4), R('SF', '準決賽', 'Semifinals', 2), R('F', '冠軍賽', 'Championship', 1)] },
  // (From the first round proper, the one played in November: the third, when the top clubs come in, after it.)
  // (From the second round: the first's 40 ties can't stand beside its 20, its games in 賽程.)
  facup: { rounds: [R('second-round', '第二輪', 'Second Round', 20), R('third-round', '第三輪', 'Third Round', 32), R('fourth-round', '第四輪', 'Fourth Round', 16), R('fifth-round', '第五輪', 'Fifth Round', 8), R('quarterfinals', '八強', 'Quarterfinals', 4), R('semifinals', '準決賽', 'Semifinals', 2), R('final', '決賽', 'Final', 1)] },
  worldcup: { rounds: [R('round-of-32', '32 強', 'Round of 32', 16), R('round-of-16', '16 強', 'Round of 16', 8), R('quarterfinals', '八強', 'Quarterfinals', 4), R('semifinals', '準決賽', 'Semifinals', 2), R('final', '決賽', 'Final', 1)] }
};
// A CPBL club as the table has it (any of its halves).
const cpblClub = groups => en => {
  const row = en && (groups || []).flatMap(x => x.rows || []).find(r => r.id === en || r.en === en);
  return row ? side(row, 0) : null;
};
// MLS's bracket is fixed (Jay 11-30: "you gotta advance them"): in each
// conference 1 (v 8/9) meets 4 v 5's winner, 2 v 7's meets 3 v 6's. Round
// One's ties put in that order, each conference's semifinals made from them
// as soon as either side is through (the other its two still playing),
// those ESPN has drawn kept.
export function mlsAdvance(rounds, groups) {
  const [one, semis] = ['round-one', 'conf-semis'].map(k => rounds.find(r => r.key === k));
  const confs = leagues2(groups);
  if (!one || !semis || confs.length < 2) return;
  const place = new Map(confs.flatMap((rows, c) => rows.map((r, i) => [String(r.id), { c, seed: i + 1 }])));
  const ids = t => (t && !t.gap ? [...(t.sides || []), ...(t.options || []).flat()].filter(Boolean).map(s => String(s.id)) : []);
  const top = t => Math.min(...ids(t).map(id => place.get(id)?.seed || 99));
  const confOf = t => place.get(ids(t).find(id => place.has(id)))?.c;
  const real = one.ties.filter(t => t && !t.gap && !t.projected);
  if (!real.length) return;
  const order = [];
  const made = [];
  for (const c of [0, 1]) {
    const mine = real.filter(t => confOf(t) === c);
    const by = n => mine.find(t => top(t) === n) || null;
    // (A tie whose top seed isn't 1-4, the table moved: left as it was.)
    const quads = [[by(1), by(4)], [by(2), by(3)]];
    for (const [a, b] of quads) {
      order.push(a, b);
      const drawn = semis.ties.find(x => x && !x.projected && !x.pending && [a, b].some(t => t && ids(x).some(id => ids(t).includes(id))));
      if (drawn) {
        made.push(drawn);
        continue;
      }
      const entry = t => (t?.winner ? { side: t.sides.find(s => String(s.id) === t.winner), options: null } : { side: null, options: t?.sides?.every(Boolean) ? t.sides : null });
      const [x, y] = [entry(a), entry(b)];
      // (Neither side through yet: the tie all the same, each place its two who could take it, so
      // 下一輪 lists every game of the round, Jay 12-01.)
      made.push(
        x.side || y.side || x.options || y.options
          ? { id: `conf-semis|${c}|${made.length}`, round: 'conf-semis', title: '', pending: true, kind: 'pending', sides: [x.side, y.side], options: [x.options, y.options], optionWords: [{ zh: '勝者', en: 'winner' }, { zh: '勝者', en: 'winner' }], score: {}, winner: null, live: false, next: null, games: [] }
          : null
      );
    }
  }
  if (order.filter(Boolean).length !== real.length) return;
  one.ties = order;
  semis.ties = made;
}
const side = (row, seed) => (row ? { id: row.id, name: row.name, short: row.short || row.name, abbr: row.abbr || '', logo: row.logo, seed } : null);
// The two conferences / leagues of a table, each in seed order.
// (MLB's table is by division: each league's divisions read together, by the seeds ESPN gives.)
const leagues2 = groups => bySeed(groups).filter(g => g.rows?.length >= 6).slice(0, 2).map(g => g.rows);
// How a league by division makes its playoffs (Jay, 2026-10-23: the
// division tables alone didn't say): each league's six seeds, the three
// division leaders then the three wild cards, and the next sides out, with
// the games each is ahead of (+) or behind the last wild card. And the
// divisions' own rows marked the same (a bar: 分區第一, 外卡).
// MLB's: 3 division leaders, 3 wild cards a league.
const PICTURE = { mlb: { leaders: 3, cards: 3, more: 3 }, nfl: { leaders: 4, cards: 3, more: 3 } };
export const PICTURE_COLOR = { lead: '#81D6AC', card: '#6CA6F0' };
export function seedPicture(groups, league, lang = 'zh') {
  const f = PICTURE[league];
  if (!f || !(groups || []).some(g => g.parent)) return { picture: [], divisions: groups || [] };
  const en = lang === 'en';
  const seeds = f.leaders + f.cards;
  const zone = seed => (!seed || seed > seeds ? null : seed <= f.leaders ? { note: en ? 'Division leader' : '分區第一', color: PICTURE_COLOR.lead } : { note: en ? 'Wild card' : '外卡', color: PICTURE_COLOR.card });
  const marked = r => ({ ...r, ...(zone(r.seed) || { note: '', color: '' }) });
  const divisions = groups.map(g => (g.parent ? { ...g, rows: g.rows.map(marked) } : g));
  const half = x => (Number.isInteger(x) ? String(x) : x.toFixed(1));
  const picture = bySeed(groups)
    .filter(g => g.rows.length > seeds && g.rows.every(r => r.seed))
    .map(g => {
      const last = g.rows[seeds - 1];
      const [w0, l0] = [Number(last.stats.W), Number(last.stats.L)];
      const rows = g.rows.slice(0, seeds + f.more).map((r, i) => {
        const gb = (w0 - Number(r.stats.W) + (Number(r.stats.L) - l0)) / 2;
        const GB = i < f.leaders ? '' : i === seeds - 1 || gb === 0 ? '-' : gb < 0 ? `+${half(-gb)}` : half(gb);
        return { ...marked(r), stats: { ...r.stats, GB } };
      });
      const name = en ? `${g.name} playoff picture` : `${{ 'American League': '美聯', 'National League': '國聯', 'American Football Conference': '美聯', 'National Football Conference': '國聯', AFC: '美聯', NFC: '國聯' }[g.name] || g.name}季後賽席次`;
      return { name, en: g.name, rows, picture: true };
    });
  return { picture, divisions };
}
export function bySeed(groups) {
  if (!(groups || []).some(g => g.parent)) return groups || [];
  const out = [];
  for (const g of groups) {
    const at = out.find(x => x.name === (g.parent || g.name));
    if (at) at.rows.push(...g.rows);
    else out.push({ name: g.parent || g.name, rows: [...g.rows] });
  }
  for (const g of out) g.rows = g.rows.map((r, i) => [r, i]).sort((x, y) => (x[0].seed || 99) - (y[0].seed || 99) || x[1] - y[1]).map(([r]) => r);
  return out;
}
const pair = (rows, a, b, labels = ['', '']) => ({ projected: true, sides: [side(rows[a - 1], a), side(rows[b - 1], b)], seeds: [a, b], labels });
const waits = (rows, a, from) => ({ projected: true, sides: [side(rows[a - 1], a), null], seeds: [a, 0], labels: ['', `${from} 勝者`] });
function cupProject(groups) {
  const rows = (groups || []).find(g => g.rows?.length >= 24)?.rows;
  if (!rows) return {};
  return {
    'knockout-round-playoffs': [9, 10, 11, 12, 13, 14, 15, 16].map(a => pair(rows, a, 33 - a)),
    'round-of-16': [1, 2, 3, 4, 5, 6, 7, 8].map(a => ({ projected: true, sides: [side(rows[a - 1], a), null], seeds: [a, 0], labels: ['', '附加賽勝者'] }))
  };
}
// A predicted tie the table has settled (Jay, 2026-10-26: Nashville sure of
// first, its tie still said 預測): every side clinched at its seed, by the
// table's own sums (standingsRace, as its title and zone lines say), a place
// waiting on another tie ("8/9 勝者") settled by what it is. `sure: true`
// on the tie, and on each side clinched at its seed.
// (A league by points or wins in seed order; MLB's seeds aren't its wins' order.)
const SPORT = { nationsleague: 'soccer', mls: 'soccer', ucl: 'soccer', uel: 'soccer', uecl: 'soccer', nba: 'basketball' };
function markSure(rounds, groups, league) {
  if (!SPORT[league]) return;
  const place = new Map();
  for (const g of bySeed(groups)) for (const x of standingsRace(g, SPORT[league], { total: SEASON_GAMES[league] })?.rows || []) if (x.settled) place.set(String(x.id), x.best);
  // (Each side too, `sure` on it: the bracket marks the clinched ones apart from the predicted.)
  for (const t of rounds.flatMap(r => r.ties)) {
    if (!t?.projected) continue;
    t.sides = t.sides.map(s => (s && place.get(String(s.id)) === s.seed ? { ...s, sure: true } : s));
    if (t.sides.some(Boolean) && t.sides.every((s, i) => (s ? s.sure : Boolean(t.labels?.[i])))) t.sure = true;
  }
}
// The playoffs under way with no seeds on their games (MLS's): each side's
// place in its conference's table, on it and on the sides a place waits for.
function seedFromTable(rounds, groups) {
  const place = new Map(leagues2(groups).flatMap(rows => rows.map((r, i) => [String(r.id), i + 1])));
  const seeded = x => (x && !x.seed && place.has(String(x.id)) ? { ...x, seed: place.get(String(x.id)) } : x);
  for (const t of rounds.flatMap(r => r.ties)) {
    if (!t || t.gap || t.projected) continue;
    t.sides = t.sides?.map(seeded);
    if (t.options) t.options = t.options.map(o => o?.map(seeded) || o);
  }
}
// A calendar stage's name as its round key ("Rd of 16" -> round-of-16).
export const stageKey = label =>
  String(label || '')
    .toLowerCase()
    .replace(/^rd of/, 'round of')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

// A round's dates from the league's own calendar (FORMATS[league].official),
// the season's within four months of now: { from, to } in ms (US evening
// kick-offs, 23:30 UTC, the day they are here), else null.
export function officialDates(fmt, key, now = Date.now()) {
  for (const days of Object.values(fmt?.official || {})) {
    const d = days[key];
    if (!d) continue;
    const [from, to] = [d[0], d[1] || d[0]].map(x => Date.parse(`${x}T23:30:00Z`));
    if (to > now - 30 * 86_400_000 && from < now + 120 * 86_400_000) return { from, to };
  }
  return null;
}

// A place still being played for, as a side: its two who could take it (費城/邁阿密, both logos: ui.js
// sideLogo), never a team of its own to look up.
export const optionSide = (options, i = 0) => {
  const both = f => options.map(f).join('/');
  return { id: `tbd${i}`, name: both(x => x.name), short: both(x => x.short || x.name), abbr: both(x => x.abbr || ''), logo: '', tbd: true, options };
};
// A game the league lists with a side not known yet (ESPN's TBD): that side as the bracket has it
// (Jay 12-03, 12-13: "show the two possible team"), its club once through, else the two who could
// take it (費城/邁阿密), never 待定 and a blank shield. The game as it was when the bracket says
// nothing of it.
export function optionsFor(model, e) {
  if (e?.kind !== 'match' || !model?.rounds || !(undecided(e.home) || undecided(e.away))) return e;
  const known = [e.home, e.away].find(x => !undecided(x));
  const r = model.rounds.find(x => x.key === e.round?.key);
  const ties = (r?.ties || model.rounds.flatMap(x => x.ties)).filter(Boolean);
  const t = known ? ties.find(x => (x.sides || []).some(s => s && String(s.id) === String(known.id))) : ties.length === 1 ? ties[0] : null;
  if (!t) return e;
  const out = { ...e };
  // (Each place of the tie the listed game doesn't have yet: its club, else its two.)
  const free = [0, 1].filter(i => (t.sides?.[i] ? !known || String(t.sides[i].id) !== String(known.id) : t.options?.[i]?.length === 2));
  for (const side of ['home', 'away'].filter(k => undecided(e[k]))) {
    const i = free.shift();
    if (i == null) continue;
    const x = t.sides?.[i] || optionSide(t.options[i], i);
    out[side] = { ...e[side], ...x, homeAway: side, score: e[side].score };
    // (Who hosts isn't known while the home place is still open: no 🏠 on a guess.)
    if (side === 'home') out.neutral = true;
  }
  return out;
}
// A tie not drawn yet whose two feeding ties are (MLS's final while its conference finals are
// on): each place its winner once there is one, else the two who could take it.
function feedOn(rounds) {
  for (let i = 1; i < rounds.length; i++) {
    const prev = rounds[i - 1].ties;
    const r = rounds[i];
    if (prev.length !== r.ties.length * 2) continue;
    r.ties = r.ties.map((t, j) => {
      if (t && (t.games?.length || t.sides?.some(Boolean) || t.options?.some(o => o?.length))) return t;
      const from = [prev[2 * j], prev[2 * j + 1]];
      if (!from.every(x => x && !x.gap && !x.projected)) return t;
      const entry = x => (x.winner ? { side: x.sides.find(s => String(s?.id) === x.winner) || null, options: null } : { side: null, options: x.sides?.every(Boolean) ? x.sides : null });
      const [a, b] = from.map(entry);
      if (!(a.side || a.options) || !(b.side || b.options)) return t;
      return { id: `${r.key}|feed|${j}`, round: r.key, title: '', pending: true, kind: 'pending', sides: [a.side, b.side], options: [a.options, b.options], optionWords: [{ zh: '勝者', en: 'winner' }, { zh: '勝者', en: 'winner' }], score: {}, winner: null, live: false, next: null, games: [] };
    });
  }
}

// `startsAfter`: the regular season's last day (ms), for a first round no calendar dates yet (about 3 days after it).
export function playoffModel({ league, mode = 'live', events = [], groups = null, seeds = null, stages = [], season = '', startsAfter = 0, now = Date.now() }) {
  const fmt = FORMATS[league] || null;
  const shape = fmt?.rounds?.map(r => [r.key, r.zh, r.en, r.n]);
  // Only the rounds the view shows (a cup's early rounds, before its third, left out).
  const shown = shape ? events.filter(e => shape.some(r => r[0] === e.round?.key)) : events;
  let rounds = buildBracket(shown, league, { shape, bestOf: fmt?.bestOf });
  if (!rounds.length && shape) rounds = shape.map(([key, zh, en, n]) => ({ key, title: { zh, en }, ties: Array(n).fill(null) }));
  // The table's prediction in the rounds it decides.
  if (mode === 'projected' && fmt?.project) {
    const p = fmt.project(groups, seeds) || {};
    for (const r of rounds) if (p[r.key]?.length && r.ties.every(t => !t)) r.ties = p[r.key];
    markSure(rounds, groups, league);
  }
  if (mode !== 'projected') fmt?.fill?.(rounds, groups, seeds);
  if (mode === 'live' && fmt?.tableSeeds && groups) seedFromTable(rounds, groups);
  mergePlayIn(rounds);
  alignFeeders(rounds);
  // (A league of one-game rounds, live: a tie not drawn yet takes who could reach it, MLS's final
  // while its conference finals are on; its game then goes on the schedule, Jay 12-03.)
  if (mode === 'live' && fmt?.single) feedOn(rounds);
  // A big round nothing of which is drawn yet (the FA Cup's 32 of the third,
  // in November): one place saying so, not a column of empty ties.
  for (const r of rounds) if (r.ties.length > 8 && r.ties.every(t => !t)) (r.ties = []), (r.undrawn = true);
  // Each round's dates: its games' (games not drawn yet count too), else the calendar's stage.
  for (const r of rounds) {
    const games = events.filter(e => (r.keys || [r.key]).includes(e.round?.key));
    const stage = stages.find(s => stageKey(s.label) === r.key);
    const times = games.map(e => Date.parse(e.start)).filter(Number.isFinite);
    // (A stage over a month and a half long is ESPN's window, not the games' days: the Nations League's quarterfinals "11/19–4/1", played 3/25–3/30. Said as by its end.)
    const window = stage?.start ? { from: Date.parse(stage.start), to: Date.parse(stage.end) - 1 } : null;
    r.dates = times.length ? { from: Math.min(...times), to: Math.max(...times) } : window ? (window.to - window.from > 45 * 86_400_000 ? { ...window, by: true } : window) : null;
    if (!r.dates) r.dates = officialDates(fmt, r.key, now);
    if (!r.dates && r === rounds[0] && startsAfter) r.dates = { from: startsAfter + 3 * 86_400_000, to: startsAfter + 3 * 86_400_000, about: true };
    const real = r.ties.filter(t => t && !t.projected && !t.gap);
    const live = real.some(t => t.live) || games.some(e => e.status?.state === 'in' && !undecided(e.home) && !undecided(e.away));
    const done = real.length === r.ties.filter(t => !t?.gap).length && real.length > 0 && real.every(t => t.winner);
    r.state = live ? 'live' : done ? 'done' : real.length || (r.dates && r.dates.from <= now) ? 'on' : 'later';
  }
  // A tie of one game whose sides are known and whose days are, its time not yet (MLS's semifinals,
  // Jay 11-30): its game as any other, the better seed at home, its day the round's first and its
  // time 待定, so the card opens the usual sheet and the game's row says 待定.
  if (mode === 'live' && fmt?.single)
    for (const r of rounds) {
      if (!fmt.single.includes(r.key) || !r.dates || r.dates.from <= now) continue;
      for (const t of r.ties) {
        // (A place still being played for: its two who could take it, 費城/邁阿密, as the bracket says it;
        // Jay 12-01, only the round's one tie of known sides was listed.)
        if (!t?.pending || t.next || t.games?.length || ![0, 1].every(i => t.sides?.[i] || t.options?.[i]?.length)) continue;
        const [a, b] = [0, 1].map(i => t.sides[i] || optionSide(t.options[i], i));
        // The better seed at home; a place still open, its two seeds: home only when both are on one side of the other's.
        const seeds = x => (x.tbd ? x.options.map(o => Number(o.seed) || 99) : [Number(x.seed) || 99]);
        const below = (x, y) => Math.max(...seeds(x)) < Math.min(...seeds(y));
        // (A final's places come from both halves: a conference's seeds say nothing of who hosts it.)
        const neutral = (r.ties.length === 1 && (a.tbd || b.tbd)) || (!below(a, b) && !below(b, a));
        const [home, away] = below(b, a) ? [b, a] : [a, b];
        const title = { zh: r.title.zh, en: r.title.en };
        // (Its day isn't set either: the round's days, Taipei's, said in its place.)
        const md = ms => { const d = new Date(ms + 8 * 3_600_000); return `${d.getUTCMonth() + 1}/${d.getUTCDate()}`; };
        const daySpan = md(r.dates.from) === md(r.dates.to) ? md(r.dates.from) : `${md(r.dates.from)}–${md(r.dates.to)}`;
        t.next = { id: `tbd-${league}-${r.key}-${t.id || ''}-${home.id}-${away.id}`, tbd: true, daySpan, kind: 'match', league, ...(neutral ? { neutral: true } : {}), name: `${away.name} @ ${home.name}`, start: new Date(r.dates.from).toISOString(), timeTbd: true, status: { state: 'pre', detail: '', short: '' }, home: { ...home, homeAway: 'home', score: '' }, away: { ...away, homeAway: 'away', score: '' }, round: { key: r.key, title: title.en, leg: 0, through: [] }, stage: { key: 'post', zh: '季後賽', en: 'Playoffs', round: title, special: true }, note: '', venue: '' };
      }
    }
  return { mode, season, rounds };
}

// The NBA's play-in in the bracket itself (Jay, 2026-10-23: two graphs
// read as two things, when one leads to the other), one column before the
// first round, each game beside where its winner goes. Each conference's
// first round put 3 v 6, 2 v 7, 1 v 8, 4 v 5 (2 v 7 and 1 v 8 side by
// side, each with its pair), the play-in beside them read from the top:
// an empty row, 7 v 8 (by the 2 v 7), the 8th seed game (by the 1 v 8 it
// feeds), 9 v 10. 9 v 10's winner and 7 v 8's loser go to the 8th seed game between
// them in the same column, a short line each (`feeds`: [{ to: [round, tie] }],
// drawn by app.js).
// (Drawn as two columns, 2026-10-21, it was mostly empty rows; apart, it
// stood on its own.)
export function mergePlayIn(rounds) {
  const [a, b, first] = ['PLAYIN', 'PLAYIN2', 'RD16'].map(k => rounds.find(r => r.key === k));
  if (!a || !b || !first) return;
  const halves = ['東區', '西區'];
  const ids = t => (t && !t.gap ? [...(t.sides || []), ...(t.options || []).flat()].filter(Boolean).map(s => String(s.id)) : []);
  const per = Math.max(1, Math.floor(first.ties.length / 2));
  // A conference: its tie's own half, else the first round's (the table's order, East first), else its place in the list.
  const blockOf = (t, i, each) => {
    if (t?.half) return Math.max(0, halves.indexOf(t.half));
    const j = first.ties.findIndex(x => ids(x).some(id => ids(t).includes(id)));
    return j >= 0 ? Math.floor(j / per) : Math.floor(i / each);
  };
  const nine = t => /9th|9\/10/i.test(t?.games?.[0]?.note || '') || t?.seeds?.[0] === 9;
  const groups = [0, 1].map(c => {
    const pa = a.ties.filter((t, i) => t && !t.gap && blockOf(t, i, Math.max(1, a.ties.length / 2)) === c);
    return {
      seven: pa.find(t => !nine(t)) ?? null,
      ten: pa.find(t => nine(t)) ?? null,
      eighth: b.ties.find((t, i) => t && !t.gap && blockOf(t, i, Math.max(1, b.ties.length / 2)) === c) ?? null
    };
  });
  const ties = [];
  const links = [];
  groups.forEach((g, c) => {
    const block = first.ties.slice(c * per, (c + 1) * per);
    // The first round's tie a play-in game feeds: one holding its sides
    // (its winner, or both still playing for the place), else its seed's
    // place (a prediction), else the one with a side to come.
    const fedBy = (t, seed, not = -1) => {
      const won = t?.winner;
      let j = won ? block.findIndex(x => ids(x).includes(won)) : -1;
      if (j < 0 && t) j = block.findIndex((x, k) => k !== not && x?.options?.some(o => o && ids(t).some(id => ids({ sides: o }).includes(id))));
      if (j < 0) j = block.findIndex((x, k) => k !== not && x?.seeds?.[1] === seed);
      if (j < 0) j = block.findIndex((x, k) => k !== not && x && x.sides?.some(s => !s));
      return j;
    };
    let f7 = fedBy(g.seven, 7);
    let f8 = fedBy(g.eighth, 8, f7);
    if (f8 < 0 || f8 === f7) f8 = f7 === 0 ? per - 1 : 0;
    if (f7 < 0 || f7 === f8) f7 = f8 === 0 ? per - 1 : 0;
    const pairOf = j => Math.floor(j / 2);
    const order = [...block.keys()];
    if (per === 4 && pairOf(f7) !== pairOf(f8)) {
      // 7 v 8's pair on top, 7 v 8's tie on its lower row; the 8th seed
      // game's pair under it, its tie on its upper row: the two side by
      // side, the play-in read from the top (Jay, 2026-10-23: "flip it").
      const pair = j => [pairOf(j) * 2, pairOf(j) * 2 + 1];
      const [p7, p8] = [pair(f7), pair(f8)];
      order.splice(0, 4, p7.find(j => j !== f7), f7, f8, p8.find(j => j !== f8));
      // The pairs swapped: the next round's two ties of this conference too.
      const next = rounds[rounds.indexOf(first) + 1];
      if (pairOf(f7) === 1 && next?.ties.length === first.ties.length / 2) {
        const at = c * (per / 2);
        [next.ties[at], next.ties[at + 1]] = [next.ties[at + 1], next.ties[at]];
      }
      [f7, f8] = [1, 2];
    }
    const placed = order.map(j => block[j]);
    first.ties.splice(c * per, per, ...placed);
    // The play-in's column: 7 v 8, the 8th seed game, 9 v 10 under it.
    const col = Array.from({ length: per }, () => ({ gap: true }));
    const up = f8 < f7;
    const ten = up ? f8 - 1 : f8 + 1;
    const seat = (t, j, fallback) => (j >= 0 && j < per ? (col[j] = t || fallback) : null);
    seat(g.eighth, f8, { projected: true, sides: [null, null], seeds: [0, 0], labels: ['7/8 敗者', '9/10 勝者'] });
    seat(g.seven, f7, null);
    seat(g.ten, ten >= 0 && ten < per && ten !== f7 ? ten : -1, null);
    // (Each place an object of its own to hang its lines on: a game not drawn yet an empty card.)
    for (let j = 0; j < per; j++) if (col[j] === null) col[j] = { pending: true, kind: 'pending', sides: [null, null], options: [null, null], score: {}, winner: null, live: false, next: null, games: [] };
    // The 8th seed game not drawn yet: who it'll be, by the teams
    // (7 v 8's loser once it's played, else both its logos and 敗者; 9 v
    // 10's winner the same), not "7/8 敗者".
    const e8 = col[f8];
    if (e8 && !e8.gap && !e8.games?.length) {
      const known = [g.seven, g.ten].map(t => (t?.sides?.every(Boolean) ? t : null));
      const loser = known[0]?.winner ? known[0].sides.find(x => String(x.id) !== known[0].winner) : null;
      const winner = known[1]?.winner ? known[1].sides.find(x => String(x.id) === known[1].winner) : null;
      Object.assign(e8, { sides: [loser, winner], options: [loser ? null : known[0]?.sides || null, winner ? null : known[1]?.sides || null], optionWords: [{ zh: '敗者', en: 'loser' }, { zh: '勝者', en: 'winner' }] });
    }
    // The 2 v 7's 7 the same way while 7 v 8's on: its two logos and 勝者.
    const t7 = first.ties[c * per + f7];
    const k7 = t7 && !t7.gap && t7.sides ? t7.sides.findIndex(x => !x) : -1;
    if (k7 >= 0 && !t7.options?.[k7] && g.seven?.sides?.every(Boolean) && !g.seven.winner) {
      t7.options = [0, 1].map(k => (k === k7 ? g.seven.sides : t7.options?.[k] || null));
      t7.optionWords = [0, 1].map(k => (k === k7 ? { zh: '勝者', en: 'winner' } : null));
    }
    // What each game means, on its card till it's decided.
    const means = (t, zh, en) => t && !t.gap && (t.outcome = { zh, en });
    means(g.seven || col[f7], '勝者 7 種子・敗者再戰', 'W: 7 seed · L: again');
    means(col[ten], '勝者再戰・敗者淘汰', 'W: again · L: out');
    means(e8, '勝者 8 種子・敗者淘汰', 'W: 8 seed · L: out');
    const base = c * per;
    if (col[f8] && !col[f8].gap) col[f8].roundTitle = { zh: '第八種子戰', en: '8th Seed Game' };
    links.push([col[f7], [{ to: [1, base + f7] }, { to: [0, base + f8] }]], [col[f8], [{ to: [1, base + f8] }]]);
    if (ten >= 0 && ten < per && ten !== f7) links.push([col[ten], [{ to: [0, base + f8] }]]);
    ties.push(...col);
  });
  // The column's lines, once it's in place (its round first).
  for (const [t, feeds] of links) if (t && !t.gap) t.feeds = feeds;
  const merged = { key: 'PLAYIN', keys: ['PLAYIN', 'PLAYIN2'], title: a.title, ties };
  rounds.splice(0, rounds.length, merged, ...rounds.filter(r => r !== a && r !== b));
}
// A round of fewer ties than the next (MLS's wild card, 8 v 9 for the 1
// seed's place): each tie beside the one it feeds, the rows between empty,
// so its line runs straight across.
function alignFeeders(rounds) {
  const ids = t => (t && !t.gap ? [...(t.sides || []), ...(t.options || []).flat()].filter(Boolean).map(s => String(s.id)) : []);
  for (let i = 0; i + 1 < rounds.length; i++) {
    const [r, next] = [rounds[i], rounds[i + 1]];
    if (r.keys || r.ties.length >= next.ties.length || r.ties.some(t => !t)) continue;
    // (Each conference's "8/9 勝者" the same words: the first not taken, in order.)
    const at = [];
    const own = [];
    for (const t of r.ties) {
      const key = t.seeds?.every(Boolean) ? `${t.seeds.join('/')} 勝者` : '';
      const j = next.ties.findIndex((x, k) => !at.includes(k) && ids(x).some(id => ids(t).includes(id)));
      at.push(j >= 0 ? j : key ? next.ties.findIndex((x, k) => !at.includes(k) && x?.labels?.includes(key)) : -1);
      own.push(next.ties.findIndex(x => ids(x).some(id => ids(t).includes(id))));
    }
    // Two into one tie (an open draw: the FA Cup's third round, two of the second's winners drawn
    // together, Jay 12-14 "the bracket line got messed up"): the second in the nearest row free,
    // its line one row up or down.
    for (let k = 0; k < at.length; k++) {
      if (at[k] >= 0 || own[k] < 0) continue;
      for (let d = 1; d < next.ties.length && at[k] < 0; d++) for (const m of [own[k] + d, own[k] - d]) if (at[k] < 0 && m >= 0 && m < next.ties.length && !at.includes(m) && !own.includes(m)) at[k] = m;
      for (let d = 1; d < next.ties.length && at[k] < 0; d++) for (const m of [own[k] + d, own[k] - d]) if (at[k] < 0 && m >= 0 && m < next.ties.length && !at.includes(m)) at[k] = m;
    }
    if (at.some(j => j < 0) || new Set(at).size < at.length) continue;
    const col = next.ties.map(() => ({ gap: true }));
    r.ties.forEach((t, k) => (col[at[k]] = t));
    r.ties = col;
  }
}
// A tie's market odds (Jay 12-03: Polymarket's in the bracket first): the game to come of a
// tie nothing of which is decided yet (both sides known, no score, no winner), and that
// game's chances (winNow's { home, draw? }) as whole percents in the tie's sides' order,
// with a first leg's draw. Null where there's nothing to say.
//   oddsGame(t) -> the game | null;  tieOdds(t, game, odds) -> { sides: [a, b], draw } | null
export function oddsGame(t) {
  const g = t?.next;
  if (!g || g.status?.state !== 'pre' || t.projected || t.winner || !t.sides?.length || !t.sides.every(Boolean)) return null;
  if (t.sides.some(x => t.score?.[String(x.id)] != null && t.score[String(x.id)] !== '')) return null;
  return g;
}
// A draw is said only where one can stand: a first leg of two (agg). A tie
// one game decides goes on to extra time and penalties, so its draw's share
// is split between the sides as their own chances stand (Jay 12-07: "in
// playoff … there is no draw (draw is just a betting standard)").
export function tieOdds(t, game, odds) {
  if (!game || !Number.isFinite(odds?.home)) return null;
  const level = Number.isFinite(odds.draw) ? odds.draw : 0;
  const drawn = t.kind === 'agg' && level > 0;
  const rest = Math.max(0, 1 - odds.home - level);
  const home = Math.round((drawn ? odds.home : odds.home / (odds.home + rest || 1)) * 100);
  const draw = drawn ? Math.round(level * 100) : null;
  const away = Math.max(0, 100 - home - (draw ?? 0));
  const of = x => (String(x?.id) === String(game.home?.id) ? home : String(x?.id) === String(game.away?.id) ? away : null);
  const sides = t.sides.map(of);
  return sides.every(v => v != null) ? { sides, draw } : null;
}

// The round to open on: the one on now, else the next unfinished, else the last.
export const openRound = model => model.rounds.findIndex(r => r.state === 'live') + 1 || model.rounds.findIndex(r => r.state !== 'done') + 1 || model.rounds.length;

// The Nations League's League A as the bracket's first column (Jay,
// 2026-10-26: the NBA Cup's way, the tables in the bracket): its four
// groups, each beside the quarterfinal its winner plays in (A1's winner v
// A2's runner-up, A2's v A1's: the pair of groups beside the pair of ties
// they feed), its first two marked (分組第一 green, 第二 blue).
//   unlGroupColumn(groups, quarters) -> [{ group: { kind: 'unl', name: 'A1', rows } } | null] (a tie each), or []
export function unlGroupColumn(groups, quarters) {
  const list = (groups || []).filter(g => /^group a\d/i.test(g.en || g.name) && g.rows?.length);
  if (list.length < 4 || !quarters?.length) return [];
  const name = g => (g.en || g.name).replace(/^group\s*/i, '');
  const used = new Set();
  const card = g => ({ group: { kind: 'unl', name: name(g), rows: g.rows.map((r, i) => ({ ...r, zone: i === 0 ? 'lead' : i === 1 ? 'card' : '' })) } });
  // A tie's group: the one whose winner is in it (as the table stands or the draw made it), else the one its label names (A1 組).
  const out = quarters.map(t => {
    const ids = new Set((t?.sides || []).filter(Boolean).map(x => String(x.id)));
    const g = list.find(g => !used.has(g) && ids.has(String(g.rows[0].id))) || list.find(g => !used.has(g) && t?.labels?.[0] === `${name(g)} 組`);
    if (!g) return null;
    used.add(g);
    return card(g);
  });
  // Any left over (a tie of two runners-up as the table stands): in the empty places, in order.
  for (const g of list) if (!used.has(g)) { const i = out.indexOf(null); if (i < 0) break; out[i] = card(g); used.add(g); }
  return out;
}

// The summer schedule can still contain June's finals after TPBL starts
// listing the next season. Label the bracket by the games it shows.
export function tpblBracket(events, groups, now = Date.now()) {
  const tw = ms => new Date(ms + 8 * 3_600_000);
  const autumn = d => d.getUTCFullYear() - Number(d.getUTCMonth() < 7);
  const first = tw(Date.parse(events[0].start));
  const y = autumn(first);
  const previous = y < autumn(tw(now));
  const last = previous || events.every(e => e.status?.state === 'post') && events.some(e => e.round?.key === 'final' && e.series?.completed);
  return { mode: last ? 'last' : 'live', events, groups: previous ? null : groups, season: `${y}-${String((y + 1) % 100).padStart(2, '0')}` };
}
