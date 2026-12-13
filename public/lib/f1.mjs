// F1 drivers and teams as the official app shows them: formula1.com's own
// figures (the season's Grand Prix and Sprint numbers, the career's, the
// biography or the team's profile; through the proxy, trimmed to its grids)
// and each weekend's results from Jolpica (the grid, the finish, a retirement
// and the sprint).
import { getJson, feedEnded, feedStarted, feedOnAt, sessionStatus } from './espn.mjs';
import { f1Driver } from '#kit/logos.mjs';
import { fold, surname } from './text.mjs';
import { POINTS } from './title.mjs';
import { F1_LIVE as LIVE, sameSession, feedParts, feedOver } from '#kit/f1live.mjs';
import { controlBands, causeOf } from '#kit/sports-winprob.mjs';
// (A newer kit export, by name off the module: a phone on the last kit has none of it, never a broken import.)
import * as kitWp from '#kit/sports-winprob.mjs';

const F1 = 'https://www.formula1.com/en';
const JOLPICA = 'https://api.jolpi.ca/ergast/f1';
const CORE = 'https://sports.core.api.espn.com/v2/sports/racing/leagues/f1';
const HOUR = 3_600_000;

// The page's grids by their first label (the page's order can change).
const GRID_OF = { 'Season Position': 'season', 'Grand Prix Races': 'gp', 'Sprint Races': 'sprint', 'Grands Prix Entered': 'career', 'Date of Birth': 'bio', 'Full Team Name': 'profile' };
export const F1_LABELS = {
  'Season Position': '排名',
  'Season Points': '積分',
  'Grand Prix Races': '出賽',
  'Grand Prix Points': '積分',
  'Grand Prix Wins': '冠軍',
  'Grand Prix Podiums': '頒獎台',
  'Grand Prix Poles': '竿位',
  'Grand Prix Top 10s': '前十名',
  'DHL Fastest Laps': '最快圈',
  DNFs: '未完賽',
  'Sprint Races': '出賽',
  'Sprint Points': '積分',
  'Sprint Wins': '冠軍',
  'Sprint Podiums': '頒獎台',
  'Sprint Poles': '竿位',
  'Sprint Top 10s': '前十名',
  'Grands Prix Entered': '參賽站數',
  'Career Points': '生涯積分',
  'Team Points': '歷年積分',
  'Highest Race Finish': '最佳完賽',
  Podiums: '頒獎台',
  'Highest Grid Position': '最佳發車位',
  'Pole Positions': '竿位',
  'World Championships': '世界冠軍',
  'Date of Birth': '出生日期',
  'Place of Birth': '出生地',
  'Full Team Name': '車隊全名',
  Base: '基地',
  'Team Chief': '領隊',
  'Technical Chief': '技術總監',
  Chassis: '底盤',
  'Power Unit': '動力單元',
  'Reserve Driver': '後備車手',
  'First Team Entry': '首次參賽'
};
// English labels shortened the way the app's tiles read inside a titled card.
const SHORT_EN = { 'Grand Prix ': '', 'Sprint ': '', 'DHL ': '', 'Season ': '' };
export function f1Label(label, en) {
  if (!en) return F1_LABELS[label] || label;
  let out = label;
  for (const [k, v] of Object.entries(SHORT_EN)) if (/^(Grand Prix|Sprint|DHL|Season) /.test(out) && out.startsWith(k)) out = out.replace(k, v);
  return out.replace(/^./, c => c.toUpperCase());
}
// "1 (x8)" → "1（8 次）", "1st" → "第 1", "25/08/2006" → "2006/08/25".
export function f1Value(value, en) {
  const v = String(value ?? '');
  const times = v.match(/^(\d+) \(x(\d+)\)$/);
  if (times) return en ? `P${times[1]} (×${times[2]})` : `P${times[1]}（${times[2]} 次）`;
  const nth = v.match(/^(\d+)(st|nd|rd|th)$/);
  if (nth) return en ? v : `第 ${nth[1]}`;
  const dmy = v.match(/^(\d\d)\/(\d\d)\/(\d{4})$/);
  if (dmy) return `${dmy[3]}/${dmy[2]}/${dmy[1]}`;
  return v;
}

// { season, gp, sprint, career, bio | profile }: each [[label, value], …].
export function f1Grids(grids) {
  const out = {};
  for (const g of grids || []) {
    const key = GRID_OF[g[0]?.[0]];
    if (key && !out[key]) out[key] = g;
  }
  return out;
}
// Where a driver was born: formula1.com's ("Stevenage, England") before
// ESPN's, which is often missing or cut (Hamilton's "England, He", read
// as 英格蘭，他; Jay 2026-11-03).
export const birthPlaceOf = (grids, espn) => grids?.bio?.find(([k]) => k === 'Place of Birth')?.[1] || espn || '';
export async function f1Page(kind, slug) {
  if (!slug) return {};
  const d = await getJson(`${F1}/${kind}/${slug}`, { ttl: 6 * HOUR });
  return f1Grids(d?.grids);
}

// A retirement in words (Jolpica's positionText and status).
const OUT = { R: ['退賽', 'DNF'], D: ['取消資格', 'DSQ'], E: ['除名', 'EXC'], W: ['未出賽', 'DNS'], F: ['未晉級', 'DNQ'], N: ['未列名次', 'NC'] };
const WHY_ZH = { Accident: '事故', Collision: '碰撞', 'Collision damage': '碰撞車損', Engine: '引擎', Gearbox: '變速箱', Transmission: '傳動系統', Hydraulics: '液壓', Brakes: '煞車', 'Power Unit': '動力單元', 'Power loss': '失去動力', 'Spun off': '打滑', Disqualified: '取消資格', Withdrew: '退出', Suspension: '懸吊', Electrical: '電子系統', Electronics: '電子系統', Overheating: '過熱', Puncture: '爆胎', Damage: '車損', Mechanical: '機械故障', 'Fuel pressure': '油壓', 'Water leak': '漏水', 'Oil leak': '漏油', Wheel: '車輪', 'Wheel nut': '輪轂螺帽', Illness: '身體不適', Driveshaft: '傳動軸', Battery: '電池', Cooling: '冷卻系統' };
// A result as a place or out. Out but classified (90% run, so a number for
// its place) is still out: Leclerc P15 "Retired" in Barcelona 2026 was a DNF
// (Jay 2026-11-06); its place kept as `place`.
const RAN = /^(Finished|Lapped|\+\d+ Laps?)$/i;
export function finishOf(r, en) {
  if (!r) return null;
  const pos = Number(r.position);
  const placed = !OUT[r.positionText] && r.status && !RAN.test(r.status);
  const out = OUT[r.positionText] || (placed ? OUT[/^Did not start$/i.test(r.status) ? 'W' : 'R'] : null);
  return out
    ? { pos: 0, text: out[en ? 1 : 0], code: out[1], out: true, ...(placed ? { place: pos } : {}), why: r.status && !/^(Retired|Did not start|Lapped|Finished)$/i.test(r.status) ? (en ? r.status : WHY_ZH[r.status] || r.status) : '' }
    : { pos, text: `P${pos}`, out: false, why: '' };
}
const mapRaces = (races, key) => new Map((races || []).map(r => [r.round, r[key] || []]));

// Jolpica's id for a driver by their name (its season's list, family name).
export async function jolpicaDriverId(name, year = new Date().getFullYear()) {
  const d = await getJson(`${JOLPICA}/${year}/drivers.json?limit=60`, { ttl: 12 * HOUR });
  const list = d?.MRData?.DriverTable?.Drivers || [];
  const n = fold(name);
  return (list.find(x => n.endsWith(fold(x.familyName)) && n.includes(fold(x.givenName).split(' ')[0])) || list.find(x => n.endsWith(fold(x.familyName))))?.driverId || '';
}
export const jolpicaConstructorId = name =>
  ({ 'Red Bull': 'red_bull', 'Racing Bulls': 'rb', RB: 'rb', 'Aston Martin': 'aston_martin', 'Kick Sauber': 'sauber', Sauber: 'sauber', Audi: 'audi', Haas: 'haas', Alpine: 'alpine', Williams: 'williams', McLaren: 'mclaren', Ferrari: 'ferrari', Mercedes: 'mercedes', Cadillac: 'cadillac' })[name] || String(name || '').toLowerCase().replace(/\s+/g, '_');

// Each weekend this season, latest first: { round, name, date, grid, finish,
// sprint, points } for a driver, or { …, cars: [{ driverId, grid, finish }],
// points } for a team (its points from the race and the sprint).
export async function seasonResults(kind, id, year = new Date().getFullYear()) {
  if (!id) return [];
  const base = `${JOLPICA}/${year}/${kind}/${id}`;
  const [race, sprint] = await Promise.all([getJson(`${base}/results.json?limit=100`, { ttl: HOUR }), getJson(`${base}/sprint.json?limit=100`, { ttl: HOUR }).catch(() => null)]);
  const sprints = mapRaces(sprint?.MRData?.RaceTable?.Races, 'SprintResults');
  return (race?.MRData?.RaceTable?.Races || [])
    .map(r => {
      const res = r.Results || [];
      const spr = sprints.get(r.round) || [];
      const points = [...res, ...spr].reduce((n, x) => n + Number(x.points || 0), 0);
      return {
        round: Number(r.round),
        name: r.raceName,
        circuit: r.Circuit?.circuitName || '',
        date: r.date,
        points,
        rows: res.map(x => ({ driverId: x.Driver?.driverId, code: x.Driver?.code, grid: Number(x.grid) || 0, result: x, sprint: spr.find(s => s.Driver?.driverId === x.Driver?.driverId) || null }))
      };
    })
    .sort((a, b) => b.round - a.round);
}

// The weekend in the app's own events (by the race's date), to open it.
export function eventOfRace(races, date) {
  const t = Date.parse(date);
  return (races || []).find(e => Math.abs(Date.parse(e.end || e.start) - t) < 3 * 86_400_000 || Math.abs(Date.parse(e.start) - t) < 3 * 86_400_000) || null;
}

// A driver's or team's official figures and this season's weekends together
// (either may be missing: the sheet falls back to ESPN's).
export async function f1Official(kind, { page, name }) {
  const id = kind === 'drivers' ? await jolpicaDriverId(name).catch(() => '') : jolpicaConstructorId(name);
  const [grids, weekends] = await Promise.all([f1Page(kind === 'drivers' ? 'drivers' : 'teams', page).catch(() => ({})), seasonResults(kind, id).catch(() => [])]);
  return { grids, weekends, id };
}

// A race's (or sprint's) full result by the session's date: [{ pos, text,
// out, why, driver: { givenName, familyName, code }, team, grid, time,
// points, laps }], empty until it's in.
// The season's round a session belongs to (Jolpica's schedule), or null.
async function roundOf(start) {
  const year = new Date(start).getFullYear();
  const sched = await getJson(`${JOLPICA}/${year}.json?limit=40`, { ttl: 12 * HOUR });
  const t = Date.parse(start);
  return (sched?.MRData?.RaceTable?.Races || []).find(r => Math.abs(Date.parse(r.date) - t) < 3 * 86_400_000) || null;
}
// ---- A race weekend's background (its sheet before and around the sessions) ----
// The circuit's figures, formula1.com's race page (by the round's slug on
// its season page): { 'Circuit Length': { v: '4.304km' }, 'Number of Laps',
// 'Race Distance', 'First Grand Prix', 'Fastest lap time': { v, sub: 'Valtteri Bottas (2021)' } }, or null.
export async function circuitFacts(start) {
  const race = await roundOf(start);
  if (!race) return null;
  const year = new Date(start).getFullYear();
  const season = await getJson(`${F1}/racing/${year}`, { ttl: 24 * HOUR });
  const slug = season?.races?.find(r => r.round === Number(race.round))?.slug;
  if (!slug) return null;
  const d = await getJson(`${F1}/racing/${year}/${slug}`, { ttl: 24 * HOUR });
  const facts = Object.fromEntries((d?.facts || []).map(([k, v, sub]) => [k, { v, sub: sub || '' }]));
  return facts['Circuit Length'] ? facts : null;
}
// Last year's podium at this weekend's circuit: [{ pos, driver, team, time }] (none: a new circuit).
export async function lastPodium(start) {
  const race = await roundOf(start);
  const id = race?.Circuit?.circuitId;
  if (!id) return { year: 0, rows: [] };
  const year = new Date(start).getFullYear() - 1;
  const d = await getJson(`${JOLPICA}/${year}/circuits/${id}/results.json?limit=3`, { ttl: 24 * HOUR });
  const r = d?.MRData?.RaceTable?.Races?.[0];
  return { year, rows: (r?.Results || []).slice(0, 3).map(x => ({ pos: Number(x.position), driver: x.Driver || {}, team: x.Constructor?.name || '', time: x.Time?.time || '' })) };
}
// The weekend's circuit outline: its key from OpenF1's meetings (by the
// weekend's dates), MultiViewer's drawing of it (this year's, else last year's).
export async function weekendCircuit(start) {
  const year = new Date(start).getFullYear();
  const meetings = await getJson(`https://api.openf1.org/v1/meetings?year=${year}`, { ttl: 24 * HOUR });
  const t = Date.parse(start);
  const m = (Array.isArray(meetings) ? meetings : []).find(x => Math.abs(Date.parse(x.date_start) - t) < 4 * 86_400_000);
  if (!m?.circuit_key) return null;
  return (await circuitMap(m.circuit_key, year).catch(() => null)) || circuitMap(m.circuit_key, year - 1).catch(() => null);
}
// ---- A driver the F1 sites don't know (a practice's stand-in) ----
// Who he is: Wikipedia's first lines ({ en, zh, url }; zh the Chinese
// article's own, '' without one), through the F1 live host (f1-people.js).
export const driverAbout = name => getJson(`https://f1-live.orbit/about.json?name=${encodeURIComponent(name)}`, { ttl: 7 * 24 * HOUR });
// Where his head is in a TheSportsDB cutout ({ x, y, s }), so his round face is head and shoulders.
export const cutoutFace = url => getJson(`https://f1-live.orbit/face.json?u=${encodeURIComponent(String(url).replace(/\/(small|medium|tiny)$/, ''))}`, { ttl: 30 * 24 * HOUR });
// The weather at the circuit on the weekend's days there (Open-Meteo, no key,
// through the proxy: one read a circuit for every phone): [{ date, code, hi,
// lo, rain, starts }] for the sessions' local dates within its 16 days, or []
// (`starts` the sessions' on that local date: a day is named by them, never
// by a weekday that isn't the one the sessions are listed under here).
export async function circuitWeather(start, starts) {
  const race = await roundOf(start);
  const loc = race?.Circuit?.Location;
  if (!loc?.lat) return [];
  const w = await getJson(`https://api.open-meteo.com/v1/forecast?latitude=${loc.lat}&longitude=${loc.long}&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=16`, { ttl: HOUR });
  const off = Number(w?.utc_offset_seconds) || 0;
  const local = s => new Date(Date.parse(s) + off * 1000).toISOString().slice(0, 10);
  const days = [...new Set(starts.map(local))];
  const d = w?.daily || {};
  const out = days
    .map(date => {
      const i = (d.time || []).indexOf(date);
      return i < 0 || d.temperature_2m_max?.[i] == null ? null : { date, code: d.weather_code[i], hi: Math.round(d.temperature_2m_max[i]), lo: Math.round(d.temperature_2m_min[i]), rain: d.precipitation_probability_max?.[i] ?? null, starts: starts.filter(s => local(s) === date) };
    })
    .filter(Boolean);
  // (The circuit's height above the sea, Open-Meteo's for the spot: Mexico City's thin air at 2,240 m.)
  out.elevation = Number.isFinite(w?.elevation) ? Math.round(w.elevation) : null;
  return out;
}
export async function raceResult(start, sprint = false, en = false) {
  const year = new Date(start).getFullYear();
  const race = await roundOf(start);
  if (!race) return [];
  const d = await getJson(`${JOLPICA}/${year}/${race.round}/${sprint ? 'sprint' : 'results'}.json?limit=40`, { ttl: HOUR });
  const r = d?.MRData?.RaceTable?.Races?.[0];
  const list = r?.[sprint ? 'SprintResults' : 'Results'] || [];
  // A car laps down said so (+1 圈), from its laps and the winner's: Jolpica's
  // 2026 rows say "Lapped" with a time that's no gap (Gasly "+2.171", a lap down).
  const lead = Math.max(0, ...list.map(x => Number(x.laps) || 0));
  const down = x => (/^(Finished|Lapped|\+\d+ Laps?)$/.test(x.status || '') ? lead - (Number(x.laps) || 0) : 0);
  return list.map(x => ({
    ...finishOf(x, en),
    driver: x.Driver || {},
    team: x.Constructor?.name || '',
    grid: Number(x.grid) || 0,
    // (Where a car out was put, and the laps it ran: drawn as the live board draws it.
    // Out but classified, 90% run: Albon P18 in Singapore 2026, its place kept, drawn as out: finishOf.)
    place: Number(x.position) || 0,
    laps: Number(x.laps) || 0,
    time: down(x) > 0 ? (en ? `+${down(x)} lap${down(x) > 1 ? 's' : ''}` : `+${down(x)} 圈`) : x.Time?.time || '',
    status: x.status || '',
    points: Number(x.points || 0),
    fastest: x.FastestLap?.rank === '1'
  }));
}

// A lap time as written ("1:11.608", "58.112") in ms; 0 for none ("", "0.000").
export function lapMs(t) {
  const m = /^(?:(\d+):)?(\d+(?:\.\d+)?)$/.exec(String(t || '').trim());
  return m ? Math.round((Number(m[1] || 0) * 60 + Number(m[2])) * 1000) : 0;
}
// A qualifying's rows ({ pos, driver, team, q: its Q1, Q2, Q3 laps as
// written }) with each car's best lap (`time`, the last part it set one in),
// the gap to pole for the cars in the last part (a Q1 lap against a Q3 one
// says nothing), and the part the others went out in (`outIn`: Q1, Q2; SQ1,
// SQ2 for the sprint's).
export function qualiRows(rows, prefix = 'Q') {
  const withBest = rows.map(r => {
    const part = [2, 1, 0].find(i => lapMs(r.q[i])) ?? -1;
    return { ...r, part, time: part >= 0 ? r.q[part] : '' };
  });
  const top = Math.max(-1, ...withBest.map(r => r.part));
  const pole = lapMs(withBest.find(r => r.part === top)?.time);
  return withBest.map(r => ({
    pos: r.pos,
    driver: r.driver,
    team: r.team,
    time: r.time,
    gap: r.part === top && r.pos > 1 && pole && lapMs(r.time) ? `+${((lapMs(r.time) - pole) / 1000).toFixed(3)}` : '',
    outIn: r.part >= 0 && r.part < top ? `${prefix}${r.part + 1}` : '',
    out: false
  }));
}
// Qualifying's numbers from Jolpica (one call), [] until they're in.
export async function qualifyingResult(start) {
  const race = await roundOf(start);
  if (!race) return [];
  const d = await getJson(`${JOLPICA}/${race.season}/${race.round}/qualifying.json?limit=40`, { ttl: HOUR });
  const list = d?.MRData?.RaceTable?.Races?.[0]?.QualifyingResults || [];
  return qualiRows(list.map(x => ({ pos: Number(x.position), driver: x.Driver || {}, team: x.Constructor?.name || '', q: [x.Q1 || '', x.Q2 || '', x.Q3 || ''] })));
}
// A qualifying's numbers from ESPN, car by car (Jolpica has no sprint
// qualifying, and its qualifying comes in later): `field` the session's
// order (ESPN's), each car's laps from its own statistics.
export async function espnQualifying(eventId, sessionId, field, prefix = 'Q') {
  const stats = await Promise.all(field.map(c => getJson(`${CORE}/events/${eventId}/competitions/${sessionId}/competitors/${c.id}/statistics`, { ttl: 6 * HOUR }).catch(() => null)));
  const rows = field.map((c, i) => {
    const s = Object.fromEntries((stats[i]?.splits?.categories || []).flatMap(k => k.stats || []).map(x => [x.name, x.displayValue]));
    const [given, ...family] = String(c.name || '').split(' ');
    return { pos: i + 1, driver: { givenName: given, familyName: family.join(' ') }, team: f1Driver(c.name).team, q: [s.qual1TimeMS, s.qual2TimeMS, s.qual3TimeMS].map(v => v || '') };
  });
  return rows.some(r => r.q.some(lapMs)) ? qualiRows(rows, prefix) : [];
}

// A session on now, from F1's own live timing (the sports proxy's
// f1-live.js: ESPN's copy is minutes behind and its gaps stand still): the
// part and the clock, the flag, the race's lap, race control's latest, and
// each car. Null when the feed's session isn't this one (`abbr`, `start`).
// Which session a reading is, and whether it's over, are the kit's
// (the kit's f1live.mjs).
export { sameSession, feedParts, feedOver };

// The last reading, kept on the device (a reload, a reopen or a sheet opened
// from a card draws it at once, not after the read; a session just over
// shows its last reading until the official numbers are in).
const KEPT = 'fx.f1live.v2';
let last = null;
try {
  last = JSON.parse(localStorage.getItem(KEPT) || 'null');
} catch {}

// Between a qualifying's parts: the last one over, the next not begun (its clock full and standing).
export const feedBreak = feed => {
  if (feedParts(feed) < 2 || feedOver(feed) || feed?.clock?.running) return false;
  const status = feed?.session?.status || '';
  const full = [0, 1080, 900, 720][feed?.part || 0] || 0;
  return /^(Finished|Inactive)$/i.test(status) || /CHEQUERED FLAG/i.test(feed?.message?.text || '') || (full > 0 && feed?.clock?.left >= full - 2);
};
// When the next part starts or the session resumes, as race control
// announced it ("Q3 WILL START AT 20:52", the circuit's own clock; the
// feed's GmtOffset "-08:00:00" puts it in UTC): ms, or 0 when none is said
// or it has passed. A break's countdown (Jay 2026-11-21: "F1 should have the
// countdown between sessions like other sport").
export function nextStartAt(feed, now = Date.now()) {
  for (const m of feed?.messages || []) {
    if (!/\b(?:Q[123]|SQ[123]|SESSION|QUALIFYING)\b.*\bWILL (?:START|RESUME) AT/i.test(m?.text || '')) continue;
    const at = resumeAt(String(m.text).toUpperCase(), feedMs(m.at), feed?.session?.gmt);
    return at && at > now - 5_000 ? at : 0;
  }
  return 0;
}
export async function liveTiming(abbr, start) {
  const feed = await getJson(LIVE, { ttl: 4_000 });
  if (!feed?.cars?.length) return null;
  last = feed;
  try {
    localStorage.setItem(KEPT, JSON.stringify(feed));
  } catch {}
  if (!sameSession(feed, abbr, start)) return null;
  const k = `${abbr}|${start}`;
  if (feedOver(feed)) feedEnded.add(k), finishOrders.set(k, orderOf(feed));
  else if (/^(Started|Aborted)$/i.test(feed.session?.status || '') || feed.clock?.running || feedBreak(feed)) feedStarted.add(k), feedOnAt.set(k, Date.now());
  return feed;
}
// A sprint's or race's finishing order the moment F1's feed calls it over
// (its last word, kept on the device too): each car's name, out or not, by
// place. ESPN's scoreboard has the race "to come", its field in the grid's
// order, for an hour or more after the flag (Singapore 2026).
const finishOrders = new Map();
const orderOf = feed => [...feed.cars].sort((a, b) => a.pos - b.pos).map(c => ({ name: c.name, out: Boolean(c.retired || c.stopped) }));
export const finishOrder = (abbr, start) => finishOrders.get(`${abbr}|${start}`) || (last?.cars?.length && feedOver(last) && sameSession(last, abbr, start) ? orderOf(last) : null);
// The league's recent weekends with each sprint and race F1's feed has
// called over, over, its field in that order (a car out takes no points:
// its place is left empty): what the championship counts at once
// (title.mjs liveTable), before ESPN's scoreboard and table have it.
export function settleScoring(events = []) {
  return events.map(e => {
    if (!e?.sessions?.some(x => POINTS[x.abbr])) return e;
    return {
      ...e,
      sessions: e.sessions.map(x => {
        if (!POINTS[x.abbr] || x.status?.state === 'post') return x;
        const order = finishOrder(x.abbr, x.start);
        if (!order?.length) return x;
        const sideOf = name => (x.field || []).find(f => fold(f.en || f.name) === fold(name)) || (x.field || []).find(f => surname(f.en || f.name) === surname(name));
        return { ...x, status: { ...x.status, state: 'post', completed: true }, field: order.map(o => (o.out ? { id: '', name: '', en: '' } : sideOf(o.name) || { id: '', name: o.name, en: o.name })) };
      })
    };
  });
}
// Is a session's list an order (places to number) or only who's entered? Run or on: its order; a
// race or sprint to come once its qualifying is run: the grid; anything else to come: the entrants,
// never numbered as if placed (Jay 12-13: next season's 一練, months off, read 1 Russell … 22 Bottas).
export function fieldIsOrder(ss, sessions = []) {
  if (ss?.status?.state !== 'pre') return true;
  const q = ss.abbr === 'Race' ? ['Qual'] : ss.abbr === 'SR' ? ['SS', 'SQ'] : null;
  return Boolean(q && sessions.some(x => q.includes(x.abbr) && x.status?.state === 'post' && x.field?.length));
}
// Is the table a season behind the races (ESPN still serving last year's the night the new season's
// first race is run)? Then it's last season's final one: no title race worked on it (Jay 12-13).
export const tableBehind = (tableYear, left) => Boolean(left?.season && Number(tableYear) > 0 && Number(tableYear) < left.season);
// A race weekend's season: its race's year (F1's seasons are calendar years).
export const weekendSeason = e => new Date(Date.parse(e?.sessions?.find(x => x.abbr === 'Race')?.start || e?.start || e?.date || 0)).getUTCFullYear();
// The races and sprints still to run in the season the table is of (the title race's `left`), and
// the weekends with a race, in order, each with whether it has a sprint, and the season (its year). That season: the one of
// the last race or sprint run (none yet: the first weekend's). Late in the year the list holds next season's
// calendar too, never counted (Jay 12-13: the season over, 冠軍最快英國站才會確定, 2027's July race).
export function racesToRun(weekends = [], now = Date.now()) {
  const left = x => x.status?.state !== 'post' && sessionStatus(x, now).state !== 'post';
  const raceOf = e => e.sessions?.find(x => x.abbr === 'Race');
  const yearOf = weekendSeason;
  const withRace = weekends.filter(raceOf).sort((a, b) => Date.parse(raceOf(a).start || a.start || 0) - Date.parse(raceOf(b).start || b.start || 0));
  // (A sprint run counts: the new season's first Saturday its table's, not the last one's.)
  const run = withRace.filter(e => e.sessions.some(x => (x.abbr === 'Race' || x.abbr === 'SR') && !left(x)));
  const season = run.length ? yearOf(run.at(-1)) : withRace.length ? yearOf(withRace[0]) : null;
  const ours = weekends.filter(e => season != null && yearOf(e) === season);
  const open = abbr => ours.filter(e => e.sessions.some(x => x.abbr === abbr && left(x))).length;
  const list = withRace.filter(e => yearOf(e) === season && left(raceOf(e))).map(e => ({ name: e.name, sprint: e.sessions.some(x => x.abbr === 'SR' && left(x)) }));
  return { races: open('Race'), sprints: open('SR'), list, season };
}
// The sprints and races the feed may have called over that ESPN hasn't yet
// (their start up to a day ago, no order kept): each asked of the feed once
// a minute, `then` called when one comes in.
const asked = new Map();
export function askFinishes(events = [], then = () => {}) {
  const now = Date.now();
  for (const e of events)
    for (const x of e?.sessions || []) {
      const k = `${x.abbr}|${x.start}`;
      const at = Date.parse(x.start);
      if (!POINTS[x.abbr] || x.status?.state === 'post' || finishOrder(x.abbr, x.start) || !(at < now && now - at < 86_400_000) || now - (asked.get(k) || 0) < 60_000) continue;
      asked.set(k, now);
      liveTiming(x.abbr, x.start).then(() => finishOrder(x.abbr, x.start) && then()).catch(() => {});
    }
}

// A session that's over, from F1's archive (f1-live.js /session.json): each
// car's best lap and gap (a practice: ESPN keeps only the order), in the live
// board's shape. Null when it isn't there (yet).
// (v=5: each session's grid drops said (drops). v=4: the copies kept before had a retired car with no place ("99" on the
// board), a practice's best a lap deleted for track limits (P2 quicker than
// P1), no deleted laps said; asked no more. Orbit-Core builders/f1kept.js
// keeps the same addresses.)
const ARCHIVE = start => `https://f1-live.orbit/session.json?start=${encodeURIComponent(new Date(start).toISOString())}&v=5`;
// Every car's laps in a session ({ cars: { no: [[lap, ms, gap, place, pit]…] } },
// f1-live.js /laps.json): again each 15 seconds while it runs, kept once over.
// Over but not in F1's archive yet (it comes an hour or more after the
// flag): the proxy's own log of it, read again each minute until it is
// (`live` says which).
// (Over: v=2, phones kept the log's part a day as the whole, Austin 2026's
// laps 42–56; now 10 minutes, the proxy's whole copy kept for good anyway.)
const lapsUrl = (start, final) => `https://f1-live.orbit/laps.json?start=${encodeURIComponent(new Date(start).toISOString())}${final ? '&final=1&v=2' : ''}`;
export const sessionLaps = async (start, over) => {
  const got = await getJson(lapsUrl(start, over), { ttl: over ? 10 * 60_000 : 2_000 }).catch(() => null);
  if (got?.cars || !over) return got?.cars ? got : null;
  const kept = await getJson(lapsUrl(start, false), { ttl: 60_000 });
  return kept?.cars ? { ...kept, live: true } : null;
};
// A circuit's outline, corners and the time a stop costs there (f1-live.js /circuit.json).
export const circuitMap = (key, year) => getJson(`https://f1-live.orbit/circuit.json?key=${Number(key)}&year=${Number(year)}`, { ttl: 7 * 24 * 3_600_000 }).then(c => (c?.x?.length ? c : null));
export const sessionTiming = start => getJson(ARCHIVE(start), { ttl: 24 * 3_600_000 }).then(b => (b?.cars?.length ? b : null));
// A race's starting grid with the stewards' and the rule book's drops in it
// (engine parts, a gearbox, a pit-lane start), OpenF1's, as the qualifying
// session's key has it: [{ pos, no, name, team, quali }] in grid order, or []
// (Brazil 2026: ESPN's field was the qualifying order, Russell's five places and
// Leclerc's ten nowhere, Jay 2026-11-09). `quali`: where the car qualified.
export async function startingGrid(qualStart) {
  const t = await sessionTiming(qualStart).catch(() => null);
  const key = t?.session?.key;
  if (!key) return [];
  const rows = await getJson(`https://api.openf1.org/v1/starting_grid?session_key=${encodeURIComponent(key)}`, { ttl: 30 * 60_000 }).catch(() => null);
  if (!Array.isArray(rows) || rows.length < 2) return [];
  const car = no => (t.cars || []).find(c => String(c.no) === String(no)) || null;
  return rows
    .filter(r => Number(r.position) > 0)
    .sort((a, b) => a.position - b.position)
    .map(r => ({ pos: Number(r.position), no: String(r.driver_number), name: car(r.driver_number)?.name || '', team: car(r.driver_number)?.team || '', quali: Number(car(r.driver_number)?.pos) || 0 }))
    .filter(r => r.name);
}
// A race's grid drops known before it starts (Jay 2026-11-21: "a lot of
// grid penalty is known well before the race start"): every one race control
// said this weekend, in each session over (F1's archive of it) and the one
// on now (`feed`), each car's once (the same said twice in two sessions).
// [{ no, kind: 'places'|'back'|'pitlane', n, at }]
export async function weekendDrops(sessions = [], feed = null) {
  const done = sessions.filter(x => x.abbr !== 'Race' && x.start && Date.parse(x.start) < Date.now() && x.status?.state === 'post');
  // (Each read 20 s at most: one archive slow to answer held every drop back; nothing waits on them, the sheet drawn again when they come.)
  const lists = await Promise.all(done.map(x => Promise.race([sessionTiming(x.start).then(t => t?.drops || []).catch(() => []), new Promise(r => setTimeout(() => r([]), 20_000))])));
  // The stewards' own documents (the FIA's, f1-fia.js: an engine part over
  // the allowance is decided days before, and race control never says it):
  // a car with one, those; race control's word only for a car with none yet
  // (said on track minutes before its document is up).
  // (The race's and the last race's names from Jolpica's schedule, read here:
  // it turns the Workers away and answers a phone.)
  const race = sessions.find(x => x.abbr === 'Race');
  const at = Date.parse(race?.start || '');
  const fia = Number.isFinite(at)
    ? await Promise.race([
        getJson(`${JOLPICA}/${new Date(at).getUTCFullYear()}.json?limit=100`, { ttl: 12 * HOUR })
          .then(sch => {
            const races = (sch?.MRData?.RaceTable?.Races || []).map(r => ({ name: r.raceName, at: Date.parse(`${r.date}T${r.time || '12:00:00Z'}`) })).sort((a, b) => a.at - b.at);
            const i = races.findIndex(r => Math.abs(r.at - at) < 86_400_000);
            if (i < 0) return [];
            const q = new URLSearchParams({ start: new Date(at).toISOString(), name: races[i].name, prev: races[i - 1]?.name || '' });
            return getJson(`https://f1-live.orbit/drops.json?${q}`, { ttl: 10 * 60_000 }).then(r => r?.drops || []);
          })
          .catch(() => []),
        new Promise(r => setTimeout(() => r([]), 30_000))
      ])
    : [];
  const told = new Set(fia.map(d => String(d.no)));
  const all = [...fia.map(d => ({ ...d, no: String(d.no) })), ...[...lists.flat(), ...(feed?.drops || [])].filter(d => !told.has(String(d.no)))];
  const seen = new Set();
  return all.filter(d => d?.no && !seen.has(`${d.no}|${d.kind}|${d.n}|${d.at || d.session}`) && seen.add(`${d.no}|${d.kind}|${d.n}|${d.at || d.session}`));
}
// The grid those drops make of a qualifying order (car numbers, first
// first), as the stewards set it: a car N places back takes the slot its
// qualifying place plus N (two drops, their sum), never moved up by others
// dropped from around it (Las Vegas 2026: Piastri 7th, ten back, 17th);
// two after one slot, the better qualifier first; every other car in the
// slots left, in qualifying order; one sent to the back of the grid after
// all of them, then the pit lane's, each in qualifying order. Projected: the
// stewards' own order can differ where the offences' order decides.
// → [{ no, pos, quali, drop }] (drop: what moved it, or null)
export function projectGrid(order = [], drops = []) {
  const by = new Map();
  for (const d of drops) {
    const x = by.get(String(d.no)) || { places: 0, back: false, pitlane: false };
    if (d.kind === 'places') x.places += d.n || 0;
    else x[d.kind] = true;
    by.set(String(d.no), x);
  }
  const rows = order.map((no, i) => ({ no: String(no), quali: i + 1, drop: by.get(String(no)) || null }));
  const tail = rows.filter(r => r.drop?.back || r.drop?.pitlane).sort((a, b) => Number(Boolean(a.drop.pitlane)) - Number(Boolean(b.drop.pitlane)) || a.quali - b.quali);
  const field = rows.filter(r => !tail.includes(r));
  const slots = new Array(field.length).fill(null);
  // (The dropped first, each to its slot or the next free behind it; past the end, the last ones free.)
  const dropped = field.filter(r => r.drop?.places).sort((a, b) => a.quali + a.drop.places - (b.quali + b.drop.places) || a.quali - b.quali);
  const late = [];
  for (const r of dropped) {
    let i = r.quali + r.drop.places - 1;
    while (i < slots.length && slots[i]) i++;
    if (i < slots.length) slots[i] = r;
    else late.push(r);
  }
  // (Past the end: the last slots free, from the back forward, the latest target last.)
  for (const r of late.reverse()) {
    let i = slots.length - 1;
    while (i >= 0 && slots[i]) i--;
    slots[i] = r;
  }
  const rest = field.filter(r => !slots.includes(r));
  for (let i = 0, k = 0; i < slots.length; i++) if (!slots[i]) slots[i] = rest[k++];
  return [...slots, ...tail].map((r, i) => ({ ...r, pos: i + 1 }));
}
// What a drop says, short: 罰退 5 位, 末位發車, 維修區起步.
export const dropLabel = (d, en = false) => (!d ? '' : d.pitlane ? (en ? 'Pit lane start' : '維修區起步') : d.back ? (en ? 'Back of grid' : '末位發車') : d.places ? (en ? `${d.places}-place drop` : `罰退 ${d.places} 位`) : '');

// The last reading of this session if it's recent (10 minutes), or its last
// word (the session over: it stands until the official numbers come), else null.
export const keptTiming = (abbr, start) => (last && sameSession(last, abbr, start) && (Date.now() - last.at < 10 * 60_000 || (feedOver(last) && Date.now() - last.at < 2 * 86_400_000)) ? last : null);
// Where a qualifying part cuts (NoEntries: [22, 16, 10]): the last place through, or 0.
export const qualiCut = (part, entries = []) => (part >= 1 && part < entries.length ? entries[part] : 0);

// A practice's two readings, as the teams' own are read: each car's long
// run (its race simulation: the most laps run in a row on one set of tyres,
// cool-down laps dropped, as an average) and its best lap on each compound
// (the short run). `laps`: [[lap, ms, gap, place, pit]…] (sessionLaps);
// `stints`: [{ c: 'SOFT', laps, new }…] in order (TimingStats).
// A run is the laps between two trips to the pits: a lap with the pit flag
// is the out-lap (and the time in the garage), the in-lap has no time. Its
// tyre is the stint in the same place when the runs and stints agree in
// number (a used set's stint counts the laps it had before, so laps can't be
// matched by counting). A long run needs MIN_RUN clean laps; laps over 104%
// of the run's median are cool-down or traffic, not pace. `gone`: the times
// taken away for track limits (f1-live.js deletedOf): still pace in a run
// (Austin 2026's Friday took most of Norris's long run), never the best a
// run is measured from.
export const MIN_RUN = 5;
// A practice's laps within this of the car's best are its running (a long
// run's fuel-heavy laps sit 6-8% off a push lap): the long runs here and
// 車手比較's timed laps (pushLaps) by the one span, so the two count the
// same laps (13 laps against 9, Austin 2026's Leclerc, the owner 2026-10-26).
export const PRACTICE_SPAN = 1.08;
export function practicePace(laps = [], stints = [], gone = []) {
  const timed = laps.filter(x => x[1] > 0).sort((a, b) => a[0] - b[0]);
  const runs = [];
  let cur = null;
  let prev = -1;
  for (const x of timed) {
    // An out-lap opens a run (and isn't in it); a lap missing (an in-lap) ends one.
    if (x[4]) runs.push((cur = []));
    else {
      if (!cur || x[0] !== prev + 1) runs.push((cur = []));
      cur.push(x);
    }
    prev = x[0];
  }
  const list = runs.filter(r => r.length);
  // Each stint's laps here, counted from the first (the feed's own count).
  const spans = [];
  let from = 1;
  for (const st of stints) spans.push([from, (from += st.laps || 0) - 1, st.c]);
  const tyreAt = lap => spans.find(([a, b]) => lap >= a && lap <= b)?.[2] || null;
  // Pace is within PRACTICE_SPAN of the driver's own best: slower is a
  // cool-down, traffic or a flag, whatever the run's median.
  const kept = list.flat().filter(x => !gone.includes(x[1]));
  const own = Math.min(...(kept.length ? kept : list.flat()).map(x => x[1]));
  const best = {};
  const long = [];
  list.forEach(run => {
    const c = tyreAt(run[Math.floor(run.length / 2)][0]);
    for (const x of run) if (c && !gone.includes(x[1]) && (!best[c] || x[1] < best[c].ms)) best[c] = { ms: x[1], lap: x[0] };
    if (run.length < MIN_RUN) return;
    const sorted = run.map(x => x[1]).sort((a, b) => a - b);
    const median = sorted[Math.floor(sorted.length / 2)];
    const clean = run.filter(x => x[1] <= median * 1.04 && x[1] <= own * PRACTICE_SPAN);
    if (clean.length < MIN_RUN) return;
    const avg = clean.reduce((n, x) => n + x[1], 0) / clean.length;
    // Falling off: the last third against the first (ms a lap, + slower).
    const third = Math.max(1, Math.floor(clean.length / 3));
    const head = clean.slice(0, third).reduce((n, x) => n + x[1], 0) / third;
    const tail = clean.slice(-third).reduce((n, x) => n + x[1], 0) / third;
    long.push({ c, laps: clean.length, avg, fade: (tail - head) / Math.max(1, clean.length - third), from: clean[0][0], to: clean.at(-1)[0] });
  });
  // The run that says most: the longest, then the quickest.
  return { long: long.sort((a, b) => b.laps - a.laps || a.avg - b.avg)[0] || null, best };
}

// ---- Two cars side by side (Orbit Sports' 車手比較) ---------------------------

// The laps a car came into the pits on: its stops (PitStopSeries' laps), and
// the laps flagged in or out of the pits.
// A qualifying's or a practice's timed laps, in order: each lap not into
// or out of the pits (`pits`, pitLaps), within `within` of the car's best
// (a cool-down, a lap sat in the garage, out of it; a qualifying's 105%, a
// run given up under a flag out too: Antonelli's 1:39 at Austin 2026 set
// the chart's range; a practice's PRACTICE_SPAN, its long runs in). Their
// laps by number line nobody up: one car's eighth a flying lap, another's in
// the garage. `gone`: its times taken away for track limits (f1-live.js
// deletedOf): kept, marked `.gone` (shown struck out), never the best the
// span is measured from (Verstappen's deleted 1:35.860 at Austin 2026).
export function pushLaps(laps = [], pits = new Set(), within = PRACTICE_SPAN, gone = []) {
  const run = laps.filter(x => x[1] > 0 && !pits.has(x[0])).map(x => (gone.includes(x[1]) ? Object.assign([...x], { gone: true }) : x));
  const kept = run.filter(x => !x.gone);
  const best = Math.min(...(kept.length ? kept : run).map(x => x[1]));
  return run.filter(x => x[1] <= best * within);
}
// A row of times' tick marks on round numbers (ms): 0.5s, 1s, 2s or 5s apart,
// as many as fit between `top` and `bottom` up to four, each `label`led to
// the tenth only when the step needs it (1:34.0 / 1:35.0 / 1:36.1 read as
// three different steps, the owner 2026-10-26).
export function lapTicks(top, bottom) {
  const span = bottom - top;
  const step = [500, 1000, 2000, 5000, 10000].find(s => span / s <= 4) || 20000;
  const out = [];
  for (let v = Math.ceil(top / step) * step; v <= bottom; v += step) out.push(v);
  return { ticks: out, tenths: step < 1000 };
}
export function pitLaps(laps = [], stops = [], stints = []) {
  return new Set([...stops.map(s => s[0]), ...laps.filter(x => x[4]).map(x => x[0]), ...stintStops(stints)]);
}
// How far `c` was behind `a` at the line, lap by lap ([[lap, s]…]). Live,
// the laps are a minute's looks (f1-live.js sampleLive), each gap read some
// time into the lap: the gap is the lap times' own, counted back from the
// gap now (`now`: c's gap to a on the board) one lap at a time (c's lap less
// a's), exact at every line; where a lap is missing, or there's no gap now
// (a lapped car), the gaps as read. Over (F1's archive: each gap at the line):
// as read.
export function gapsBetween(a = [], c = [], { now = null, live = false } = {}) {
  const ta = new Map(a.map(x => [x[0], x]));
  const read = c.map(x => [x[0], x[2] != null && ta.get(x[0])?.[2] != null ? x[2] - ta.get(x[0])[2] : null]).filter(x => x[1] != null);
  if (!live || now == null) return read;
  const tc = new Map(c.map(x => [x[0], x]));
  const last = Math.min(a.at(-1)?.[0] ?? 0, c.at(-1)?.[0] ?? 0);
  const out = new Map(read);
  let g = now;
  for (let lap = last; lap >= 1; lap--) {
    out.set(lap, Math.round(g * 1000) / 1000);
    const x = tc.get(lap)?.[1];
    const y = ta.get(lap)?.[1];
    if (!x || !y) break;
    g -= (x - y) / 1000;
  }
  return [...out].sort((p, q) => p[0] - q[0]);
}
// Closing or not: the gap's change a lap (s a lap, + closing), over the
// last `n` laps since either car last stopped (a stop isn't pace: Singapore
// 2026, Verstappen's stop four laps back read as Leclerc closing 4.16s a
// lap) and off the safety car (`neutral`: laps). Null with under 3 such
// laps, or a change no racing lap makes (over 2s a lap).
export function closingRate(gaps = [], pits = new Set(), n = 5, neutral = new Set()) {
  const last = gaps.at(-1)?.[0] ?? 0;
  const stop = Math.max(0, ...[...pits].filter(l => l <= last));
  const clean = gaps.filter(([lap]) => (!stop || lap > stop + 1) && !neutral.has(lap)).slice(-n);
  if (clean.length < 3) return null;
  const rate = (clean[0][1] - clean.at(-1)[1]) / (clean.at(-1)[0] - clean[0][0]);
  return Math.abs(rate) > 2 ? null : rate;
}
// The laps a car stopped on, from its tyres (each stint's laps, counted
// from the start: the lap a set came off): the feed's stops come late or
// not at all while a race runs.
export function stintStops(stints = []) {
  const out = [];
  let lap = 0;
  for (const st of stints.slice(0, -1)) out.push((lap += st.laps || 0));
  return out.filter(l => l > 0);
}
// The average of a car's last `n` racing laps (no pit laps, none over 107%
// of its best: a safety car), ms, or null.
export function recentPace(laps = [], pits = new Set(), n = 5) {
  const timed = laps.filter(x => x[1] > 0 && !pits.has(x[0]));
  if (!timed.length) return null;
  const best = Math.min(...timed.map(x => x[1]));
  const clean = timed.filter(x => x[1] <= best * 1.07).slice(-n);
  return clean.length >= 2 ? clean.reduce((s, x) => s + x[1], 0) / clean.length : null;
}
// The safety car, the virtual one and the red flag, by lap ([{ from, to,
// kind: 'sc'|'vsc'|'red' }…]), from race control's words (the board's
// `control`), as the race chart reads them (the kit's controlBands): one
// turned into another ends there, a red flag ends at the restart. One still
// out runs to `lapNow`. (Its own reading before kept Mexico 2026's safety
// car out from lap 44 to the flag: the red flag after it, and the standing
// restart, never said "SAFETY CAR IN THIS LAP".)
export function neutralLaps(control = [], lapNow = 0) {
  return controlBands(control, m => Number(m.lap) || 0, lapNow)
    .map(([from, to, kind]) => ({ from, to: Math.max(from, to), kind }))
    .filter(p => p.from > 0);
}

// ---- The flag now (the live board's head) ----

// The flag as the race is run, not only as the track's status says: F1's
// TrackStatus read 2 (yellow) through most of Mexico 2026's red flag (the
// track said clear two minutes in, then a sector's yellow while the
// marshals worked), the session Aborted the whole time; so the session
// first, then the track. With it: when and on which lap it came out (`at`,
// `lap`), the sectors under a yellow, the safety car in this lap, the red
// flag's restart by the clock ("RACE WILL RESUME AT 15:45", the track's time:
// `resume`, ms) and why it came out (`why`: { kind: 'out' | 'stopped' |
// 'crash', who: [names], turn, medical, recovery, debris }, from what race
// control said around it and the cars out just before). Null with no
// status read.
const KIND = { 1: 'green', 2: 'yellow', 4: 'sc', 5: 'red', 6: 'vsc', 7: 'vsc-end' };
const feedMs = at => Date.parse(/Z|[+-]\d\d:?\d\d$/.test(at || '') ? at : `${at}Z`);
const SENT = {
  red: m => String(m.flag || '').toUpperCase() === 'RED' || /^RED FLAG\b|^SESSION ABORTED$/.test(m.message),
  sc: m => /^SAFETY CAR DEPLOYED/.test(m.message),
  vsc: m => /(VIRTUAL SAFETY CAR|VSC) DEPLOYED/.test(m.message)
};
// "-06:00:00" → minutes.
const gmtMin = gmt => {
  const m = String(gmt || '').match(/^([+-])?(\d{1,2}):(\d{2})/);
  return m ? (m[1] === '-' ? -1 : 1) * (Number(m[2]) * 60 + Number(m[3])) : null;
};
// "RACE WILL RESUME AT 15:45" (said at `at`, ms) → the moment, by the track's clock (`gmt`).
export function resumeAt(text, at, gmt) {
  const m = String(text || '').match(/WILL (?:RESUME|START) AT ?(\d{1,2}):(\d{2})\b|ESTIMATED TIME OF .*RESUMPTION.*?\b(\d{1,2}):(\d{2})\b/);
  const off = gmtMin(gmt);
  if (!m || off == null || !Number.isFinite(at)) return null;
  const [h, min] = [Number(m[1] ?? m[3]), Number(m[2] ?? m[4])];
  const local = at + off * 60_000;
  let t = Math.floor(local / 86_400_000) * 86_400_000 + (h * 60 + min) * 60_000;
  // (Said before midnight for a time after it.)
  if (t < local - 6 * 3_600_000) t += 86_400_000;
  return t - off * 60_000;
}
export function flagNow(feed) {
  // (測試工具's f1Flag, testing.mjs: the feed of a session on now under the flag asked for.)
  const tested = { red: '5', sc: '4', vsc: '6' }[globalThis.ORBIT_TEST?.flags?.f1Flag];
  if (tested && feed) feed = { ...feed, track: { ...feed.track, status: tested } };
  const status = String(feed?.track?.status || '');
  const control = (feed?.control || []).map(m => ({ ...m, message: String(m.message || '').toUpperCase(), ms: feedMs(m.at) }));
  const aborted = /^Aborted$/i.test(feed?.session?.status || '');
  let kind = aborted || status === '5' ? 'red' : KIND[status] || '';
  if (!kind) return null;
  const sentBy = SENT[kind === 'vsc-end' ? 'vsc' : kind];
  const k = sentBy ? control.findLastIndex(sentBy) : -1;
  const sent = control[k] || null;
  const since = k >= 0 ? control.slice(k + 1) : [];
  if (kind === 'sc' && since.some(m => /SAFETY CAR IN THIS LAP/.test(m.message))) kind = 'sc-in';
  const out = { kind, at: sent?.ms || null, lap: sent?.lap || 0, sectors: kind === 'yellow' ? feed?.yellow || [] : [], resume: null, why: null };
  if (kind === 'green' || kind === 'yellow') return out;
  // The restart: the last time given since it came out.
  if (kind === 'red') for (const m of since) out.resume = resumeAt(m.message, m.ms, feed?.session?.gmt) ?? out.resume;
  if (!sent) return out;
  // Why: from the first of it (a red flag a few minutes after a safety car
  // came out for the same crash: the safety car's), what was said from just
  // before it till now, and the cars out of the race in the laps before.
  const before = kind === 'red' ? control.slice(0, k).findLast(m => (SENT.sc(m) || SENT.vsc(m)) && sent.ms - m.ms < 10 * 60_000) : null;
  const first = before || sent;
  const near = control.filter(m => m.ms >= first.ms - 90_000);
  const nameOf = no => feed?.cars?.find(c => String(c.no) === String(no))?.name || '';
  const lap = first.lap || feed?.lap?.now || 0;
  const gone = (feed?.cars || []).filter(c => (c.retired || c.stopped) && lap && c.laps >= lap - 4 && c.laps <= lap).map(c => c.name);
  const cause = causeOf(control.map(m => ({ t: m.ms / 1000, message: m.message })), first.ms / 1000, gone, nameOf);
  const turn = near.map(m => m.message.match(/(?:MARSHALS|RECOVERY VEHICLE) ON TRACK (?:AT|BEFORE) TURN (\d+)|STOPPED (?:ON TRACK )?AT TURN (\d+)/)).find(Boolean);
  const pitEntry = near.some(m => /(?:MARSHALS|RECOVERY VEHICLE) (?:ON TRACK )?(?:AT|IN) PIT ENTRY/.test(m.message));
  out.why = {
    kind: cause?.kind || null,
    who: cause?.who || [],
    turn: turn ? Number(turn[1] || turn[2]) : pitEntry ? 'pit' : null,
    medical: near.some(m => /^MEDICAL CAR (DEPLOYED|ON TRACK)/.test(m.message)),
    recovery: near.some(m => /^RECOVERY VEHICLE/.test(m.message)),
    debris: near.some(m => /^DEBRIS ON TRACK/.test(m.message))
  };
  return out;
}

// ---- The championship as things stand (Orbit Sports' 數據, a race or a sprint on) ----

// The points for each place (2026: no point for the fastest lap).
// (title.mjs's, the championship's one table of them.)
export { POINTS };
// The points a car would take if the flag fell now: its place, or none out of it.
export const pointsFor = (abbr, pos, out = false) => (out ? 0 : POINTS[abbr]?.[pos - 1] || 0);
// The first place still being fought for once the title's won (Jay 11-29, the last race: "keep the
// champion on top but focus on the third place fight and tell us how third will be determined"):
// `pts` the points in the table's order, `left` { races, sprints } still to run (this one counted),
// `team` the constructors' (two cars a race). → { place (1-based), rows: [indexes in it] } or null.
// A place is open when the one below it can still catch it; its fight is the place's holder and
// everyone below who can.
export function openPlace(pts, left, team = false) {
  const most = (left?.races || 0) * (POINTS.Race[0] + (team ? POINTS.Race[1] : 0)) + (left?.sprints || 0) * (POINTS.SR[0] + (team ? POINTS.SR[1] : 0));
  if (!most) return null;
  for (let k = 1; k < pts.length - 1; k++) {
    if (pts[k] - pts[k + 1] > most) continue;
    const rows = [k];
    for (let j = k + 1; j < pts.length && pts[k] - pts[j] <= most; j++) rows.push(j);
    return { place: k + 1, rows };
  }
  return null;
}
// The same open place read during a race (Jay 12-06: the title settled, live, the card stayed on the
// champion): who can take it from the table before the race (`before`: points; its weekends left
// with this one), those rows found in the table as it stands (`keysNow`, by `keysBefore`), in its order.
export function openPlaceNow(before, keysBefore, keysNow, left, team = false) {
  const f = openPlace(before, left, team);
  if (!f) return null;
  const keys = new Set(f.rows.map(j => keysBefore[j]));
  return { place: f.place, rows: keysNow.flatMap((k, j) => (keys.has(k) ? [j] : [])) };
}
// An out car's laps on the live board. None done: 未起跑 only for a car that never ran, else out on
// its first lap (Jay 12-06: Lindblad, out on lap 1, read 未起跑): any sector, mini-sector or speed
// trap read is a car that started.
export function outLaps(c, en) {
  if (c.laps) return en ? `${c.laps} laps` : `${c.laps} 圈`;
  const ran = (c.lastSectors || []).some(Boolean) || (c.segStatus || []).some(Boolean) || (c.sectors || []).some(x => x?.v) || Object.values(c.speeds || {}).some(x => x?.v > 0) || c.speed?.v > 0;
  return ran ? (en ? 'Lap 1' : '第 1 圈') : en ? 'DNS' : '未起跑';
}
// The last race decides it: the worst finish that still keeps the place's holder there whatever the
// others do (their best is a win), 0 when none does. (Level on points goes to the count-back: not
// counted on, so a tie needs a point more.)
export function holdWith(pts, fight) {
  if (!fight) return 0;
  const [h, ...rest] = fight.rows;
  const need = Math.max(...rest.map(j => pts[j] + POINTS.Race[0])) - pts[h] + 1;
  let pos = 0;
  POINTS.Race.forEach((p, i) => {
    if (p >= need) pos = i + 1;
  });
  return need <= 0 ? POINTS.Race.length + 1 : pos;
}
// The last race's fight for a place in plain words (Jay 11-30: "just say if he is in front"):
// { lead: the holder's row, chasers: rows, level } — the holder, ahead on points, keeps it by finishing
// ahead of every chaser (more points for them is only behind him); level, whoever scores more.
export function lastRaceFight(pts, fight) {
  if (!fight || fight.rows.length < 2) return null;
  const [h, ...rest] = fight.rows;
  return { lead: h, chasers: rest, level: rest.some(j => pts[j] >= pts[h]) };
}
// The table as it stands: each row ({ key, pts, rank, … }) with the points
// it takes now (`gains`: key → points) added, in the new order (the points,
// then the order it stood in), each with where it was and is.
// The championship just after one weekend (its column `roundKey` in ESPN's
// table, a column a weekend in the season's order): each row's points before
// it (`before`), its place then (`rank`) and that weekend's (`add`); null
// when the table has no such column. Before it is the row's total less that
// weekend and any after it, never the columns ahead added up: ESPN's
// teams' columns can be wrong (2026's Miami had Mercedes on 8 for its two
// drivers' 45, so the table after Brazil read 615 for 652 and missed
// their title, Jay 2026-11-09). `pointsAt(row, key)`: a weekend's points
// another way (a team's from its drivers', teamsAt); else its column.
const ptsNum = v => Number(String(v ?? '').replace(/[^\d.]/g, '')) || 0;
export function standingAfter(group, roundKey, pointsAt = null) {
  const keys = (group?.rounds || []).map(r => r.key);
  const i = keys.indexOf(roundKey);
  if (i < 0) return null;
  const at = (r, k) => (pointsAt ? pointsAt(r, k) : ptsNum(r.stats?.[k]));
  const hasTotal = r => /\d/.test(String(r.stats?.PTS ?? ''));
  return (group.rows || [])
    .map(r => ({ ...r, before: hasTotal(r) ? ptsNum(r.stats.PTS) - keys.slice(i).reduce((sum, k) => sum + at(r, k), 0) : keys.slice(0, i).reduce((sum, k) => sum + at(r, k), 0), add: at(r, keys[i]) }))
    .sort((a, b) => b.before - a.before || (Number(a.stats?.RK) || 0) - (Number(b.stats?.RK) || 0))
    .map((r, j) => ({ ...r, rank: j + 1 }));
}
// Each team's points at each weekend from its drivers' (the drivers'
// columns add up to their totals; the teams' can't be trusted), by the team
// each scorer drove for (`teamOf(driverRow)`, its key; null when not
// known): (teamKey, column) → points. A weekend with a scorer whose team
// isn't known gives null for every team (its own column is used then).
export function teamsAt(drivers, teamOf) {
  const cache = new Map();
  const of = k => {
    if (cache.has(k)) return cache.get(k);
    const m = new Map();
    let known = true;
    for (const d of drivers?.rows || []) {
      const p = ptsNum(d.stats?.[k]);
      if (!p) continue;
      const t = teamOf(d);
      if (!t) {
        known = false;
        break;
      }
      m.set(t, (m.get(t) || 0) + p);
    }
    cache.set(k, known ? m : null);
    return cache.get(k);
  };
  return (key, team, row) => {
    const m = of(key);
    return m ? m.get(team) || 0 : ptsNum(row?.stats?.[key]);
  };
}
export function asItStands(rows = [], gains = new Map()) {
  return rows
    .map((r, i) => ({ ...r, was: Number(r.rank) || i + 1, add: gains.get(r.key) || 0, total: (Number(r.pts) || 0) + (gains.get(r.key) || 0) }))
    .sort((a, b) => b.total - a.total || a.was - b.was)
    .map((r, i) => ({ ...r, now: i + 1 }));
}

// Each lap's end on the clock while a race runs ([{ lap, t }], t in
// seconds, lap 0 the lights going out), for the win chance by lap: counted
// back from the feed's latest reading (`feed.at`, ms) by the leader's own
// lap times (`laps`: sessionLaps' cars), less what it has run of the lap
// it's on. F1's feed puts no clock to its laps, and OpenF1, which does, is
// closed to all while a race runs. A lap the log missed takes the leader's
// usual lap. Null before the second lap is done.
export function liveLapEnds(feed, laps) {
  const lead = feed?.cars?.find(c => c.pos === 1);
  const done = lead?.laps || 0;
  if (!lead || done < 2 || !feed.at) return null;
  const ms = new Map((laps?.[lead.no] || []).filter(x => x[1] > 0).map(x => [x[0], x[1]]));
  const sorted = [...ms.values()].sort((a, b) => a - b);
  const usual = sorted[sorted.length >> 1] || lapMs(lead.best) || 95_000;
  const into = lead.seg?.[1] ? (lead.seg[0] / lead.seg[1]) * (lapMs(lead.last) || usual) : 0;
  let t = (feed.at - into) / 1000;
  const out = [{ lap: done, t }];
  for (let k = done; k >= 1; k--) out.push({ lap: k - 1, t: (t -= (ms.get(k) || usual) / 1000) });
  return out.reverse();
}

// What turned a race so far, from F1's live feed, as raceEvents has it once
// it's over (OpenF1 is closed while it runs): the drawn drivers' stops and
// retirements ([lap, 'pit' | 'out', k]), their climbs through the field
// ([lap, 'climb', k, from, to, first lap]) and who led at each lap's end
// ([lap, 'lead', k, or the name of one not drawn], lap 0 the grid). `names`: the
// drawn drivers (the market's names), k a place among them.
export function liveRaceEvents(feed, names) {
  const flat = x => String(x || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const sur = name => flat(String(name).split(' ').filter(w => !/^(jr|sr)\.?$/i.test(w)).at(-1));
  const cars = feed?.cars || [];
  const kOf = no => {
    const car = cars.find(c => String(c.no) === String(no));
    const k = car ? names.findIndex(n => flat(n).endsWith(sur(car.name))) : -1;
    return k >= 0 ? k : car?.name || null;
  };
  const ev = [];
  for (const [no, stops] of Object.entries(feed?.stops || {})) {
    const k = kOf(no);
    if (typeof k === 'number') for (const [lap] of stops) if (lap) ev.push([lap, 'pit', k]);
  }
  for (const c of cars) {
    const k = kOf(c.no);
    if (typeof k === 'number' && (c.retired || c.stopped)) ev.push([Math.max(1, c.laps || 0), 'out', k]);
  }
  const places = Object.entries(feed?.places || {});
  // Each drawn driver's climbs through the field ([lap reached, 'climb', k, from, to, first lap]).
  // (Each with how its places came, Jay 12-06: passed on the road, others' stops, others out; read
  // with a fallback while an older kit is cached.)
  const placeOf = (no, lap) => Number(feed.places[no]?.[lap]) || 0;
  const stopped = (no, a, b) => (feed?.stops?.[no] || []).some(([lap]) => lap >= a && lap <= b);
  const out = (no, lap) => cars.some(c => String(c.no) === String(no) && (c.retired || c.stopped) && (c.laps || 0) < lap);
  for (const [no, p] of places) {
    const k = kOf(no);
    if (typeof k === 'number') for (const c of kitWp.placeClimbs(p) || []) ev.push([c.lap1, 'climb', k, c.from, c.to, c.lap0, kitWp.climbHow?.(no, c.lap0, c.lap1, places.map(([n]) => n), placeOf, stopped, out)]);
  }
  const laps = Math.max(0, ...places.map(([, p]) => p.length - 1));
  let leader = null;
  for (let lap = 0; lap <= laps; lap++) {
    const now = places.find(([, p]) => p[lap] === 1)?.[0];
    if (now == null || now === leader) continue;
    leader = now;
    const k = kOf(now);
    if (k != null) ev.push([lap, 'lead', k]);
  }
  return ev.sort((a, b) => a[0] - b[0]);
}
