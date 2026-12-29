// Where a win probability line's points fall in the game: the period marks
// under the chart (Q1 Q2…, innings, halves; a clock's hours where the game
// has no plays to go by, as CPBL's) and the period a finger on it is at
// (第3節, 5局下, 上半場; never the game clock).
//
// ESPN's line is its plays in order, each point with its play's period
// ({ n, half }): spaced evenly, never by the plays' wall clocks, which ESPN
// sometimes logs late (a first quarter play stamped twenty minutes on).
// Polymarket's is by its prices' times (t, in seconds), read against the
// plays' (parseSummary's timeline: [{ t, n, half, type }]).
//
//   lineXs(points)                           → each point's place across, 0…1
//   periodMarks(timeline, sport, points, en)  → [{ x, label }]
//   pointStamp(timeline, sport, point, en)    → the period the point is in

const REGULAR = { basketball: 4, soccer: 2, baseball: 9 };

const byPlay = points => points.length > 0 && points.every(p => p.n);
const byTime = points => points.length > 1 && points.every((p, i) => Number.isFinite(p.t) && (!i || p.t >= points[i - 1].t)) && points.at(-1).t > points[0].t;

// The game's own time from the clock's: the breaks between periods (half
// time, between quarters) taken out, and nothing after the final whistle
// (a market can take a while to settle), so the halves sit side by side.
const END = new Set(['end-regular-time', 'end-extra-time', 'end-of-game', 'final']);
export function gameTime(timeline = []) {
  const at = starts(timeline);
  const breaks = [];
  for (const [n, s] of at) {
    const before = timeline.filter(e => e.n === n - 1 && e.t <= s).at(-1);
    if (before && s - before.t > 5 * 60) breaks.push([before.t, s]);
  }
  const end = timeline.find(e => END.has(e.type))?.t;
  return t => {
    const c = end != null ? Math.min(t, end + 120) : t;
    return breaks.reduce((x, [a, b]) => x - Math.max(0, Math.min(c, b) - a), c);
  };
}

// A market's line that stopped before the final whistle (no one trades a
// game that's decided: Arsenal 3–0 up, its last price at 49'): its last
// price held to the end, so the chart spans the whole game and the second
// half isn't squeezed into its last few pixels.
// A game over (`final`: the result as a point's chances, { home, draw })
// whose market stopped once it was decided (its last price 90% or more on
// the side that won: Inter Miami 3–0 up at 60', 93%) runs on to the result
// instead: a decided game isn't a market gone quiet (it was greyed, and the
// goals after it, Messi's second and a penalty at 89', went unlisted).
const DECIDED = 0.9;
export function holdToEnd(points, timeline = [], final = null) {
  if (byPlay(points) || !byTime(points)) return points;
  const end = timeline.find(e => END.has(e.type))?.t;
  if (end == null || !(end > points.at(-1).t + 60)) return points;
  const last = points.at(-1);
  const won = final && (final.home === 1 ? last.home : final.draw === 1 ? last.draw ?? 0 : 1 - last.home - (last.draw ?? 0));
  if (won >= DECIDED) {
    // On the way, a point at each of the game's moments (each goal its own
    // place on the line, not all on the result's), the chances eased there.
    const to = { ...last, home: final.home, ...(last.draw != null ? { draw: final.draw ?? 0 } : {}), t: end, settled: true };
    const mid = [...new Set(timeline.map(e => e.t).filter(t => t > last.t && t < end))].sort((a, b) => a - b).map(t => {
      const k = (t - last.t) / (end - last.t);
      return { ...last, home: last.home + (to.home - last.home) * k, ...(last.draw != null ? { draw: last.draw + (to.draw - last.draw) * k } : {}), t, settled: true };
    });
    return [...points, ...mid, to];
  }
  return [...points, { ...last, t: end, held: true }];
}

// Each side's colour on the chart, readable on the card it's drawn on
// (`bg`, the card's colour) and told apart from the other side's. Each side
// tries its colours readable as they are (its own, then its second), then
// one made readable: too close to the card (the Padres' brown, the Brewers'
// navy on a dark card), lightened (on a dark card) or darkened (on a light
// one) in its own hue until it stands out. The first pair, in that order, far enough apart wins (two
// yellows aren't; brown and navy, made readable, are). None apart (Forest
// and Arsenal: two reds, white seconds) or a side with no colour: one keeps
// its own and the other takes a spare one apart from it (the owner,
// 2026-10-18: Arsenal's band came out grey, as grey as the draw's, and
// nothing said whose was whose). Always two colours, as '#rrggbb'.
const rgb = c => (/^#?[0-9a-f]{6}$/i.test(c || '') ? [0, 2, 4].map(i => parseInt(c.replace('#', '').slice(i, i + 2), 16)) : null);
const hex = c => `#${c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
// WCAG's relative luminance and contrast.
const lin = v => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const lum = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
export const contrast = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
};
const apart = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
// A line and its shading need 3:1 against the card (WCAG's for graphics).
const READABLE = 3;
// HSL, to lighten or darken a colour and keep its hue (mixing in white greys it).
function toHsl([r, g, b]) {
  [r, g, b] = [r / 255, g / 255, b / 255];
  const [max, min] = [Math.max(r, g, b), Math.min(r, g, b)];
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h / 6, l > 0.5 ? d / (2 - max - min) : d / (max + min), l];
}
function fromHsl([h, s, l]) {
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const f = t => ((t = (t + 1) % 1), t < 1 / 6 ? p + (q - p) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p);
  return [f(h + 1 / 3), f(h), f(h - 1 / 3)].map(v => v * 255);
}
// (need: 3 for a line or a band; 4.5 for text in that colour.)
export function readableOn(c, bg = '#ffffff', need = READABLE) {
  const [col, back] = [rgb(c), rgb(bg) || [255, 255, 255]];
  if (!col) return null;
  const [h, sat, l] = toHsl(col);
  const step = lum(back) < 0.18 ? 0.025 : -0.025;
  for (let x = l; x >= 0 && x <= 1; x += step) {
    const c2 = fromHsl([h, sat, x]);
    if (contrast(c2, back) >= need) return hex(c2);
  }
  return null;
}
// A colour of its own: a hue, not white, black or grey.
export const hasHue = c => {
  if (!rgb(c)) return false;
  const [, sat, l] = toHsl(rgb(c));
  return sat >= 0.25 && l > 0.08 && l < 0.92;
};
// A team's card's colour, for its gradient (styles.css .team-hero.tinted): the
// first of its two colours deep enough for white (the Warriors' blue, not their
// gold), else a light one (Dortmund's yellow, never darkened to an olive), else
// its colour deepened just enough; none for a black, white or grey club.
const WHITE = [255, 255, 255];
// (A screen's own neon, full saturation, eased off: Brøndby's #ffff00 glared, Jay 12-19. A
// lemon yellow turned to its gold, as Dortmund's.)
function eased(c) {
  const [h, sat, l] = toHsl(rgb(c));
  if (sat < 0.95) return c;
  const deg = h * 360;
  return hex(fromHsl([deg >= 50 && deg <= 64 ? 52 / 360 : h, 0.88, Math.min(l, 0.52)]));
}
export function heroColor(color, alt) {
  const hued = [color, alt].filter(hasHue);
  const light = hued.find(c => contrast(rgb(c), [0, 0, 0]) >= 9);
  return hued.find(c => contrast(rgb(c), WHITE) >= 4) || (light && eased(light)) || hued.map(c => readableOn(c, '#ffffff', 4)).find(Boolean) || null;
}
// A side's spare colours, far from each other and from a draw's grey: a blue, a red, a teal, an amber, a purple.
const SPARE = ['#2f6fdf', '#d9443a', '#0f9d8a', '#e08a00', '#8b5cf6'];
export function sideColors(home, away, bg = '#ffffff') {
  // A colour readable as it is first (Newcastle's light blue before its black lightened), then made readable.
  const ok = c => rgb(c) && contrast(rgb(c), rgb(bg) || [255, 255, 255]) >= READABLE;
  // A colour of its own: a hue, not white, black or grey (ESPN's second
  // colour is white for most clubs: Inter showed white, not its blue).
  const hued = hasHue;
  const own = c => (ok(c) ? c : readableOn(c, bg));
  // Never black, white or grey: a band in it reads as the draw's grey or as
  // nothing (two reds with white seconds: the white, made readable on a
  // light card, came out grey).
  const neutral = c => {
    const [, sat, l] = toHsl(rgb(c));
    return sat < 0.12 || l <= 0.08 || l >= 0.92;
  };
  // Its own colour as it is, then its hues (its own, then its second) made readable, then whatever's readable.
  // (The shirt worn that day first, white or black as it is where it shows on the card: Leeds's white, Jay 2026-10-23.)
  const tries = s => [...new Set([...[s?.shirt].filter(c => c && ok(c)), ...[...[s?.color].filter(ok), ...[s?.color, s?.alt].filter(hued).map(own), ...[s?.color, s?.alt].filter(ok), ...[s?.color, s?.alt].map(c => readableOn(c, bg))].filter(c => c && !neutral(c))].map(c => c.toLowerCase()))];
  const [hs, as] = [tries(home), tries(away)];
  // Told apart: far apart, or two clear hues a good way round the wheel (Genoa's navy and Fiorentina's purple).
  const hueGap = (x, y) => {
    const [[h1, s1], [h2, s2]] = [toHsl(rgb(x)), toHsl(rgb(y))];
    const d = Math.abs(h1 - h2) * 360;
    return s1 >= 0.35 && s2 >= 0.35 ? Math.min(d, 360 - d) : 0;
  };
  // (Two of one hue only when one is clearly the lighter: the Jazz's purple shirt beside the Kings' purple, Jay's 12-28 game.)
  const oneHue = (x, y) => [x, y].every(c => toHsl(rgb(c))[1] >= 0.35) && hueGap(x, y) < 40;
  const far = (x, y) => hueGap(x, y) >= 40 || (apart(rgb(x), rgb(y)) >= 90 && !(oneHue(x, y) && contrast(rgb(x), rgb(y)) < 2));
  // The home side keeps its own colour; the other its own, else its second, else a spare
  // (Brighton's blue and Palace's: Palace a spare red, never Brighton a teal from ESPN's second colour).
  // (Beside another colour, the first a good way round the wheel from it: a red's a blue, a blue's a red.)
  const spare = other => {
    const ready = SPARE.map(c => readableOn(c, bg)).filter(Boolean);
    return other ? ready.find(c => hueGap(c, other) >= 90) || ready.find(c => far(c, other)) : ready[0];
  };
  if (hs[0] && as.length) {
    const a = as.find(c => far(hs[0], c));
    return { home: hs[0], away: a || spare(hs[0]) };
  }
  if (hs[0]) return { home: hs[0], away: spare(hs[0]) };
  if (as[0]) return { home: spare(as[0]), away: as[0] };
  const first = spare(null);
  return { home: first, away: spare(first) };
}

export function lineXs(points, timeline = []) {
  if (!byPlay(points) && byTime(points)) {
    const g = gameTime(timeline);
    const [g0, g1] = [g(points[0].t), g(points.at(-1).t)];
    if (g1 > g0) return points.map(p => (g(p.t) - g0) / (g1 - g0));
  }
  return points.map((_, i) => i / Math.max(1, points.length - 1));
}

export function periodName(sport, n, en) {
  const reg = REGULAR[sport] || 4;
  if (sport === 'baseball') return en ? `${n}` : `${n}局`;
  if (sport === 'soccer') return en ? ['', '1H', '2H', 'ET', 'ET', 'Pens'][n] || 'ET' : ['', '上半', '下半', '延長', '延長', 'PK'][n] || '延長';
  if (n > reg) return en ? (n - reg > 1 ? `${n - reg}OT` : 'OT') : n - reg > 1 ? `延長${n - reg}` : '延長';
  return en ? `Q${n}` : `第${n}節`;
}

const pad = n => String(n).padStart(2, '0');
const hhmm = t => {
  const d = new Date(t * 1000);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

// Never two marks on top of each other.
// Each period's name in the middle of its stretch (`mid`), its line at its
// start (Jay 2026-10-31: 第1節 at the edge and the rest on their lines read
// as out of line).
// (Only when every period kept its name: a name left out would centre the one before over two.)
const centred = (all, marks) => (marks.length === all.filter(m => m.x >= 0 && m.x <= 1).length ? marks.map((m, i) => ({ ...m, mid: (m.x + (marks[i + 1]?.x ?? 1)) / 2 })) : marks);
function spaced(marks) {
  const kept = [];
  for (const m of marks.filter(m => m.x >= 0 && m.x <= 1)) if (!kept.length || m.x - kept.at(-1).x >= 0.08) kept.push(m);
  return kept;
}

// A period's first moment: its first play once no play is from a later one (one logged late doesn't count).
function starts(timeline) {
  const at = new Map();
  let top = 0;
  for (const e of timeline)
    if (e.n > top) {
      top = e.n;
      at.set(e.n, e.t);
    }
  return at;
}

export function periodMarks(timeline, sport, points, en) {
  const xs = lineXs(points, timeline);
  if (byPlay(points)) {
    const marks = [];
    let top = 0;
    points.forEach((p, i) => {
      if (p.n > top) marks.push({ x: xs[i], label: periodName(sport, (top = p.n), en) });
    });
    return centred(marks, spaced(marks));
  }
  if (!byTime(points)) return [];
  const [t0, t1] = [points[0].t, points.at(-1).t];
  const g = gameTime(timeline);
  const x = t => (g(t) - g(t0)) / (g(t1) - g(t0) || 1);
  if (timeline?.length) {
    const marks = [...starts(timeline)].map(([n, t]) => ({ x: Math.max(0, x(t)), label: periodName(sport, n, en) }));
    // Soccer's minutes between (the owner, 2026-10-16: no minute to go by): 15', 30', 60', 75'.
    if (sport === 'soccer') {
      const half = starts(timeline);
      for (const [n, from, ms] of [[1, 0, [15, 30]], [2, 45, [60, 75]]]) if (half.has(n)) for (const m of ms) marks.push({ x: x(half.get(n) + (m - from) * 60), label: `${m}'` });
      marks.sort((a, b) => a.x - b.x);
      return spaced(marks);
    }
    return centred(marks, spaced(marks));
  }
  // No plays: the clock's hours.
  const marks = [];
  for (let h = Math.ceil(t0 / 3600) * 3600; h <= t1; h += 3600) marks.push({ x: x(h), label: hhmm(h) });
  return spaced(marks);
}

function label(sport, { n, half, type }, en) {
  if (sport === 'soccer') {
    if (type === 'halftime') return en ? 'Half time' : '中場休息';
    if (type === 'end-regular-time' || type === 'end-extra-time') return en ? 'Full time' : '全場結束';
    return en ? ['', '1st half', '2nd half', 'Extra time', 'Extra time', 'Penalties'][n] || 'Extra time' : ['', '上半場', '下半場', '延長賽', '延長賽', 'PK 大戰'][n] || '延長賽';
  }
  if (sport === 'baseball' && half) return en ? `${half === 'top' ? 'Top' : 'Bot'} ${n}` : `${n}局${half === 'top' ? '上' : '下'}`;
  return periodName(sport, n, en);
}

// Where the game had got to at t: the furthest period (half inning) of any play by then.
const rank = e => e.n * 2 + (e.half === 'bottom' ? 1 : 0);
export function stampAt(timeline, sport, t, en) {
  if (!Number.isFinite(t)) return '';
  if (!timeline?.length) return hhmm(t);
  let at = null;
  for (const e of timeline) {
    if (e.t > t) break;
    if (!at || rank(e) >= rank(at)) at = e;
  }
  if (!at) return en ? 'Before the start' : '開賽前';
  // No minute once a half's over (half time, full time); play stopped and
  // restarted (ESPN's end-delay) still counts (the owner, 2026-10-17: after
  // a stoppage the hover lost its minute, 45+2' and all).
  const minute = sport === 'soccer' && at.type !== 'halftime' && !END.has(at.type) ? soccerMinute(timeline, at.n, t) : '';
  return minute ? `${label(sport, at, en)} ${minute}` : label(sport, at, en);
}
// A soccer game's minute at t, as the broadcast counts it: from its half's
// start (the second's from 45'), the added time past its end (45+2').
const HALF_FROM = [0, 0, 45, 90, 105];
const HALF_TO = [0, 45, 90, 105, 120];
function soccerMinute(timeline, n, t) {
  const start = starts(timeline).get(n);
  if (start == null || !HALF_TO[n]) return '';
  const m = HALF_FROM[n] + Math.floor(Math.max(0, t - start) / 60) + 1;
  return m > HALF_TO[n] ? `${HALF_TO[n]}+${m - HALF_TO[n]}'` : `${m}'`;
}

// (A soccer line's point on now: its status's half and minute, the timeline can trail them.)
export const pointStamp = (timeline, sport, p, en) => (p.now ? [label(sport, { n: p.now.n }, en), p.now.clock].filter(Boolean).join(' ') : p.n ? label(sport, p, en) : stampAt(timeline, sport, p.t, en));

// A market that stopped trading (a thin one, or Polymarket's own history
// standing still while the game ran on): runs of the same price for half an
// hour or more, by the clock ([[first, last] point index…]). Drawn as a gap,
// never as a game that stood still.
export function quietRuns(points, least = 30 * 60) {
  if (byPlay(points) || !byTime(points)) return [];
  const same = (p, q) => p.home === q.home && p.draw === q.draw;
  const runs = [];
  for (let i = 0, j; i < points.length - 1; i = j) {
    for (j = i + 1; j < points.length && same(points[j], points[i]); j++);
    if (points[j - 1].t - points[i].t >= least) runs.push([i, j - 1]);
  }
  return runs;
}

// The key moment closest to a finger at point j (within `within` of the
// chart's width), never just the first one near it: in a close game's last
// minute the moments sit side by side.
export function nearestMoment(moments, xs, j, within = 0.025) {
  let best = null;
  for (const m of moments) {
    const d = Math.abs(xs[m.i] - xs[j]);
    if (d < within && (!best || d < Math.abs(xs[best.i] - xs[j]))) best = m;
  }
  return best;
}

// Every key moment at the point a finger is nearest (Jay 2026-11-06: two
// at lap 33, Norris into the lead and Piastri's stop, showed only one): the
// closest one and any others drawn at its very spot, in the list's order.
export function momentsAt(moments, xs, j, within = 0.025) {
  const near = nearestMoment(moments, xs, j, within);
  return near ? moments.filter(m => m === near || Math.abs(xs[m.i] - xs[near.i]) < 0.004) : [];
}

// A finished game's line by what it meant, not the winner at 100% (Jay
// 2026-11-09: "how much they exceeded their pre-game odds"): each side's
// chance before the start (the line's own first point, so the number at
// rest is the one a finger reads at the line's start: Jay 2026-11-10, 64%
// said, 78% at 0–0; the sportsbook's only for a line with no start), the
// winner's from that (under 40%: an upset), and
// the winner's lowest on the way (inpredictable's comeback factor, 1 in N).
// result: the home side's 'W', 'L' or 'D'. null without a chance before.
export const UPSET = 0.4;
export function gameArc(points, prior, result) {
  const side = { W: 'home', L: 'away', D: 'draw' }[result];
  if (!side || !points?.length) return null;
  const at = points[0]?.home != null ? points[0] : prior;
  if (at?.home == null) return null;
  const start = { home: at.home, draw: at.draw ?? null, away: Math.max(0, 1 - at.home - (at.draw ?? 0)) };
  const of = p => (side === 'home' ? p.home : side === 'draw' ? p.draw : p.home == null ? null : 1 - p.home - (p.draw ?? 0));
  const lows = points.filter(p => !p.settled && !p.held).map(of).filter(v => v != null && Number.isFinite(v));
  const pre = start[side];
  return pre == null ? null : { side, start, pre, low: lows.length ? Math.min(...lows) : null, upset: side !== 'draw' && pre < UPSET };
}
