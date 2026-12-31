// What an AI app can ask of Orbit Sports (Orbit-Core's connector, mcp/sports.js), answered by the
// app's own code: the same games, channels, pages and tables the screens are drawn from, said in
// words. Deployed with the site as a private Worker (Orbit-Core deploy/ask-worker.mjs); nothing
// here knows who asks, and what's kept is public (scores, schedules).
//
// Each answer is a plain object: the two sides in Chinese (their English beside it where another
// tool or a person may need it), times in Taiwan's, a link that opens the same thing in the app.
import { packJson, proxyJson } from '#kit/orbit.mjs';
import { espnDaysOf } from '#kit/sports-espn.mjs';
import { teamsByZh } from '#kit/names.mjs';
import { LEAGUES, leagueName } from './public/lib/leagues.mjs';
import * as espn from './public/lib/espn.mjs';
import * as tv from './public/lib/tv.mjs';
import { eltaChannel, broadcastsOf } from './public/lib/broadcast.mjs';
import { GUIDE_LEAGUES, hamiShows, gameShows } from './public/lib/tv-guide.mjs';
import { findHighlights, highlightsKind, setWatchPack, loadWatchMonth, videoUrl } from './public/lib/highlights.mjs';
import { findLeagues, parseSearch, placeTeams, placePlayers } from './public/lib/search.mjs';
import { eventMoments, playMoments, scoreAt, feedText, playText } from './public/lib/moments.mjs';
import { foldPlays, decidingPlays, whyText, liveState } from './public/lib/plays.mjs';
import { zoneName } from './public/lib/zones.mjs';
import { compName } from './public/lib/compname.mjs';
import { statName, posZh, injuryZh, injuryWhatZh, teamStatRows, standingZh, leaderValue, fixedWord } from './public/lib/statnames.mjs';
import { standingsRace, SEASON_GAMES } from './public/lib/title.mjs';
import { playoffData, bracketOf, hasBracket, CUP } from './public/lib/playoff-data.mjs';
import { playerCareer } from './public/lib/career.mjs';
import { liveTiming, raceResult, qualifyingResult, circuitFacts, weekendDrops, racesToRun } from './public/lib/f1.mjs';
import { gameHash } from './public/lib/notice.mjs';
import { followedSide, followedGame } from './public/lib/follows.mjs';
import { periodName } from './public/lib/wpline.mjs';

const TPE = 8 * 3_600_000;
const DAY = 86_400_000;
const APP = 'https://orbit.jaypengx.com/sports/';
const WEEK = '日一二三四五六';
const dayOf = ms => new Date(ms + TPE).toISOString().slice(0, 10);
const clock = ms => new Date(ms + TPE).toISOString().slice(11, 16);
const when = ms => `${new Date(ms + TPE).toISOString().slice(0, 16)}+08:00`;
const weekday = day => `星期${WEEK[new Date(`${day}T00:00:00Z`).getUTCDay()]}`;
const addDays = (day, n) => new Date(Date.parse(`${day}T00:00:00Z`) + n * DAY).toISOString().slice(0, 10);
const say = message => Object.assign(new Error(message), { say: true });
const pct = x => (x == null || !Number.isFinite(x) ? undefined : `${Math.round(x * 100)}%`);
const has = v => v !== undefined && v !== null && v !== '' && !(Array.isArray(v) && !v.length) && !(typeof v === 'object' && !Array.isArray(v) && !Object.keys(v).length);
// An object without its empty parts: an answer says only what's known.
const tidy = o => Object.fromEntries(Object.entries(o).filter(([, v]) => has(v)));
const within = (p, ms, or = null) => Promise.race([Promise.resolve(p).catch(() => or), new Promise(r => setTimeout(() => r(or), ms))]);
const leagueOf = k => (LEAGUES[k] ? k : findLeagues(k)[0]) || null;

// ---- What's on where ------------------------------------------------------------------
//
// Every service, not one person's: the door says which of them a person has.
tv.servicePref(() => tv.SERVICES.map(([id]) => id));
// (The games read lately, any league's: a program with no names is given to a game only when no
// other of its league starts near it, tv.mjs knownEvents.)
const seen = new Map();
const note = list => {
  for (const e of list || []) {
    const k = `${e.league}:${e.id}`;
    seen.delete(k);
    seen.set(k, e);
  }
  while (seen.size > 1500) seen.delete(seen.keys().next().value);
  return list;
};
tv.knownEvents(() => [...seen.values()]);
let watchAt = 0;
async function lists() {
  if (Date.now() - watchAt > 15 * 60_000) {
    watchAt = Date.now();
    packJson('sports/watch.json', { ttl: 10 * 60_000 }).then(setWatchPack).catch(() => (watchAt = 0));
  }
  // ELTA's list and NBA.com's: waited for a moment (tv.mjs reads them behind).
  for (let i = 0; i < 120 && !tv.tvReady(); i++) await new Promise(r => setTimeout(r, 50));
}
const AUDIO = { en: '原音（英文）', zh: '中文播報', dual: '雙語（中文與原音）' };
const service = id => tv.SERVICES.find(([k]) => k === id)?.[1] || id;
const channel = (e, b) => {
  const link = tv.watchLinkOf(e, b);
  return tidy({
    svc: b.svc,
    service: service(b.svc),
    channel: b.svc === 'elta' && !b.ch ? '頻道待公布' : b.zh,
    commentary: AUDIO[b.audio],
    adFree: b.adFree || undefined,
    starts: b.at && Math.abs(b.at - Date.parse(e.start)) > 60_000 ? clock(b.at) : undefined,
    expected: b.guess ? '預估：官方節目表還沒公布到這天' : undefined,
    note: b.note?.zh || (typeof b.note === 'string' ? b.note : undefined),
    url: link?.url || b.url
  });
};
// A game's channels here: { channels } (this very game's), or why there are none.
function onTv(e) {
  const list = tv.tvOf(e).filter(b => b.exact);
  if (list.length) return { channels: list.map(b => channel(e, b)) };
  if (tv.tvUnread()) return { channelsNote: '愛爾達節目表暫時讀不到，不確定這場有沒有轉播。' };
  if (!tv.tvKnown(e)) return { channelsNote: `節目表目前只公布到 ${tv.tvUntil() || '近幾天'}，這場的轉播還沒公布${broadcastsOf(e.league).length ? `；這個聯盟在台灣通常由 ${[...new Set(broadcastsOf(e.league).map(b => service(b.svc)))].join('、')} 轉播` : ''}。` };
  return { channelsNote: '台灣沒有轉播這場。' };
}

// ---- A game as a line -----------------------------------------------------------------

const ended = s => (/OT|overtime|延長/i.test(s?.detail || '') ? `終場（${s.detail}）` : '終場');
function state(s) {
  if (s?.void) return ['void', '延期或取消'];
  if (s?.state === 'post' || s?.completed) return ['post', ended(s)];
  if (s?.state === 'in') return ['in', `進行中${s.detail ? `（${s.detail}）` : ''}`];
  return ['pre', s?.delayed ? '延後開賽' : '未開始'];
}
const sideOf = s => (s ? tidy({ name: s.name || s.en, en: s.en && s.en !== s.name ? s.en : '', id: s.id ? String(s.id) : '', record: s.record }) : null);
const scoreOf = e => (e.home?.score !== '' && e.home?.score != null && e.away?.score !== '' && e.away?.score != null ? `${e.away.name} ${e.away.score} – ${e.home.score} ${e.home.name}` : '');
export function gameRow(e, { channels = true } = {}) {
  const ms = Date.parse(e.start);
  const [st, words] = state(e.status);
  if (e.kind === 'field') return raceRow(e, { channels });
  return tidy({
    league: e.league,
    leagueName: e.other || leagueName(e.league),
    id: String(e.id),
    date: dayOf(ms),
    time: e.timeTbd ? (e.timeFrom === 'elta' ? `時間未定（愛爾達排在 ${clock(ms)}）` : '時間未定') : clock(ms),
    start: when(ms),
    away: sideOf(e.away),
    home: sideOf(e.home),
    status: words,
    state: st,
    ...(st === 'post' || st === 'in' ? { score: scoreOf(e), winner: st === 'post' ? (e.home?.winner ? e.home.name : e.away?.winner ? e.away.name : scoreOf(e) ? '平手' : '') : '' } : {}),
    venue: e.venue,
    note: e.note,
    round: e.round?.zh || (e.week ? espn.roundLabel(e.league, e.week) : ''),
    series: e.series?.summary,
    stage: e.stage?.zh && e.stage.key !== 'regular' ? e.stage.zh : '',
    ...(channels && st !== 'void' && !(st === 'post') ? onTv(e) : {}),
    link: LEAGUES[e.league] ? `${APP}#${gameHash(e, dayOf(ms))}` : ''
  });
}
function raceRow(e, { channels = true } = {}) {
  return tidy({
    league: e.league,
    leagueName: leagueName(e.league),
    id: String(e.id),
    name: e.name,
    en: e.enName,
    venue: e.venue,
    sessions: (e.sessions || []).map(x => {
      const ms = Date.parse(x.start);
      const [st, words] = state(espn.sessionStatus(x));
      const one = { ...e, sessionKey: x.abbr, start: x.start, status: x.status };
      return tidy({ session: espn.sessionName(x, 'zh'), key: x.abbr, date: dayOf(ms), weekday: weekday(dayOf(ms)), time: clock(ms), start: when(ms), status: words, top3: st === 'post' ? (x.field || []).slice(0, 3).map(s => s.name) : [], ...(channels && st !== 'post' ? onTv(one) : {}) });
    }),
    link: `${APP}#${gameHash(e, dayOf(Date.parse(e.start)))}`
  });
}

// A league's games of some Taiwan days, read as the app reads them.
async function read(league, from, days = 1) {
  const l = LEAGUES[league];
  const to = addDays(from, days - 1);
  const wanted = Array.from({ length: days }, (_, i) => addDays(from, i));
  let list;
  if (l.asia) {
    // (Its months: this one and the ones beside it, more for a day further off.)
    const far = Math.abs(Date.parse(`${from}T00:00:00Z`) - Date.now()) / (30 * DAY);
    list = await espn.asiaEvents(league, Math.min(6, Math.max(0, Math.ceil(far) - 1)));
  } else if (l.kind === 'field') list = await espn.seasonEvents(league, Date.parse(`${from}T12:00:00Z`));
  else list = await espn.scoreboard(league, [...new Set(wanted.flatMap(d => espnDaysOf(d)))]);
  note(list);
  const inside = ms => dayOf(ms) >= from && dayOf(ms) <= to;
  return list.map(e => tv.eltaTime(e, list)).filter(e => (e.kind === 'field' && e.sessions?.length ? e.sessions.some(x => inside(Date.parse(x.start))) : e.start && inside(Date.parse(e.start)))).sort((a, b) => a.start.localeCompare(b.start));
}
const daysOf = (from, n) => {
  const day = /^\d{4}-\d{2}-\d{2}$/.test(from || '') ? from : dayOf(Date.now());
  return [day, Math.max(1, Math.min(14, Math.round(Number(n) || 1)))];
};

// { leagues, from, days } → { leagues: [{ key, name, games }], couldNotRead }
async function games({ leagues = [], from, days = 1, channels = true }) {
  const [day, n] = daysOf(from, days);
  const keys = [...new Set(leagues)].filter(k => LEAGUES[k]);
  const [got] = await Promise.all([Promise.all(keys.map(k => read(k, day, n).catch(() => null))), channels ? lists() : null]);
  return {
    from: day,
    to: addDays(day, n - 1),
    leagues: keys.map((k, i) => ({ key: k, name: leagueName(k), games: got[i]?.map(e => gameRow(e, { channels })) || null })).filter(x => x.games),
    couldNotRead: keys.filter((k, i) => !got[i]).map(k => ({ key: k, name: leagueName(k) }))
  };
}

// ---- 節目表: a service's day, or every service's -------------------------------------------

async function guide({ day, service: svc = '', league = '' }) {
  const [d] = daysOf(day, 1);
  await lists();
  const ids = tv.SERVICES.map(([id]) => id);
  const want = svc ? ids.filter(id => id === svc) : ids;
  if (svc && !want.length) throw say(`沒有「${svc}」這個服務。可用：${tv.SERVICES.map(([id, zh]) => `${id}（${zh}）`).join('、')}`);
  const night = p => p.start && dayOf(p.start - 5 * 3_600_000) === d; // (a day runs to 5 in the morning, as the app's guide)
  const programs = tv.eltaSchedule() || [];
  const leagues = [...new Set(want.flatMap(id => GUIDE_LEAGUES[id] || []))].filter(k => !league || k === league);
  const events = (await Promise.all(leagues.map(k => read(k, d, 2).catch(() => [])))).flat();
  const now = Date.now();
  const shows = groupShows(programs.filter(night).filter(p => !league || p.league === league));
  const out = [];
  for (const id of want) {
    const own = id === 'elta' ? shows : id === 'hami' ? hamiShows(shows) : [];
    const rest = id === 'elta' ? [] : gameShows(id, events, tv.tvOf, own).filter(night);
    const rows = [
      ...own.map(p => ({ start: p.start, end: p.end, league: p.league, title: p.title || p.teams.join(' vs '), channels: p.channels.map(c => tidy({ name: (c.link || eltaChannel(c.ch)).zh || eltaChannel(c.ch).zh, commentary: AUDIO[c.audio], adFree: c.adFree || undefined, url: (c.link || eltaChannel(c.ch)).url })) })),
      ...rest.map(({ e, b }) => ({ start: Date.parse(e.start), end: Date.parse(e.start) + 150 * 60_000, league: e.league, title: `${e.away?.name} vs ${e.home?.name}`, game: String(e.id), channels: [tidy({ name: b.zh, url: b.url })] }))
    ].sort((a, b) => a.start - b.start);
    out.push({ service: id, name: service(id), programs: rows.map(r => tidy({ time: clock(r.start), date: dayOf(r.start) === d ? '' : dayOf(r.start), until: r.end ? clock(r.end) : '', onNow: (r.start <= now && r.end > now) || undefined, league: LEAGUES[r.league] ? leagueName(r.league) : '', title: r.title, game: r.game, channels: r.channels })) });
  }
  const unread = tv.tvUnread();
  return tidy({ date: d, weekday: weekday(d), note: unread ? '愛爾達節目表暫時讀不到。' : tv.tvUntil() && d > tv.tvUntil() ? `愛爾達節目表只公布到 ${tv.tvUntil()}。` : '這一天算到隔天清晨 5 點。', services: out.filter(s => s.programs.length || svc), nothingOn: svc ? [] : out.filter(s => !s.programs.length).map(s => s.name), link: `${APP}#live` });
}
// ELTA's rows, one a program: the same one on two channels is one row (each its own commentary).
function groupShows(programs) {
  const by = new Map();
  for (const p of programs) {
    const teams = p.teams || [];
    const key = `${p.start}|${p.league}|${teams.length ? teams.join('|') : p.title}`;
    if (!by.has(key)) by.set(key, { league: p.league, start: p.start, end: p.end, teams, title: p.title || '', channels: [] });
    const row = by.get(key);
    if (!eltaChannel(p.ch).mod && !row.channels.some(c => c.ch === p.ch)) row.channels.push({ ch: p.ch, audio: p.audio, adFree: p.adFree });
  }
  return [...by.values()].filter(p => p.channels.length);
}

// ---- A team or player by name -------------------------------------------------------------

const fold = s => String(s || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const searchEspn = q => proxyJson(`https://site.api.espn.com/apis/search/v2?query=${encodeURIComponent(q)}&limit=12`, { ttl: 60 * 60_000 }).then(parseSearch);
// The Taiwan leagues' own clubs (no ESPN): from their tables.
async function asiaTeams(q, league = '') {
  const keys = ['cpbl', 'tpbl'].filter(k => !league || k === league);
  const rows = (await Promise.all(keys.map(k => within(espn.standings(k), 8000, []).then(gs => (gs || []).flatMap(g => g.rows.map(r => ({ league: k, id: String(r.id), name: r.name, en: r.en || '' }))))))).flat();
  const f = fold(q);
  const once = new Set();
  return rows.filter(r => !once.has(`${r.league}:${r.id}`) && once.add(`${r.league}:${r.id}`)).filter(r => [r.name, r.en, r.short].some(x => x && (fold(x).includes(f) || (f.length > 2 && f.includes(fold(x))))));
}
async function findTeams(q, league = '') {
  const text = String(q || '').trim();
  if (!text) return [];
  const zh = teamsByZh(text, 5);
  const [asia, ...lists] = await Promise.all([asiaTeams(text, league).catch(() => []), ...(zh.length ? zh.map(z => searchEspn(z.name).catch(() => null)) : /[\u3400-\u9fff]/.test(text) ? [] : [searchEspn(text).catch(() => null)])]);
  const cups = lists.some(l => l?.teams.some(t => !t.league)) ? await within(espn.europeanClubs(), 6000, new Map()) : new Map();
  const out = [];
  lists.forEach((l, i) => {
    let teams = placeTeams(l?.teams || [], cups || new Map());
    // (A Chinese name's English one: that club, not every club sharing a word of it.)
    if (zh[i]) teams = teams.filter(t => fold(t.name) === fold(zh[i].name) || fold(t.name).includes(fold(zh[i].name)) || fold(zh[i].name).includes(fold(t.name)));
    out.push(...teams);
  });
  const all = [...asia, ...out].filter(t => !league || t.league === league || (LEAGUES[league]?.sport === 'soccer' && LEAGUES[t.league]?.sport === 'soccer'));
  const once = new Set();
  return all.filter(t => !once.has(`${t.league}:${t.id}`) && once.add(`${t.league}:${t.id}`)).map(t => {
    const s = t.en === undefined ? espn.localSide(t.league, { id: t.id, name: t.name, short: t.name }, 'zh') : t;
    return tidy({ league: t.league, leagueName: leagueName(t.league), id: String(t.id), name: s.name, en: t.en ?? t.name });
  });
}
async function teamFor({ league = '', id = '', team = '' }) {
  if (id && league) return { league, id: String(id) };
  const q = team || id;
  if (!q) throw say('請給球隊名稱（中文或英文都可以，例如 曼聯、Lakers）。');
  const hits = await findTeams(q, league);
  if (!hits.length) throw say(`找不到球隊「${q}」${league ? `（${leagueName(league)}）` : ''}。換個寫法試試（中文或英文全名）。`);
  const exact = hits.find(h => [h.name, h.en].some(x => fold(x) === fold(q)));
  return { ...(exact || hits[0]), others: hits.filter(h => h !== (exact || hits[0])).slice(0, 4).map(h => `${h.name}（${h.leagueName}）`) };
}
async function findPlayers(q, league = '') {
  const r = await searchEspn(q).catch(() => null);
  // (A footballer ESPN files under his country: placed by his club's European cup, then his club's own league.)
  const cups = r?.players?.some(p => !p.league) ? await within(espn.europeanClubs(), 6000, new Map()) : new Map();
  const placed = await placePlayers(r?.players || [], cups || new Map(), espn.clubOfPlayer);
  const homed = await Promise.all(placed.map(async p => (LEAGUES[p.league]?.cup ? { ...p, league: (await within(espn.playerHome(p.league, p.id), 6000)) || p.league } : p)));
  const out = homed.filter(p => !league || p.league === league);
  if (league === 'tpbl' || (!out.length && /[\u3400-\u9fff]/.test(q))) {
    const l = await within(espn.leagueLeaders('tpbl'), 8000, null);
    const once = new Set();
    for (const row of (l?.stats || []).flatMap(s => s.list)) if (!once.has(row.id) && once.add(row.id) && [row.name, row.full].some(x => fold(x).includes(fold(q)))) out.push({ league: 'tpbl', id: row.id, name: row.full || row.name, sub: '' });
  }
  return out.map(p => tidy({ league: p.league, leagueName: leagueName(p.league), id: String(p.id), name: p.name, about: p.sub }));
}

// { q } → leagues, teams and players by name.
async function find({ q, league = '' }) {
  const lg = league ? leagueOf(league) : '';
  const [teams, players] = await Promise.all([findTeams(q, lg), /[\u3400-\u9fff]/.test(q) && lg !== 'tpbl' ? [] : findPlayers(q, lg)]);
  return tidy({ leagues: findLeagues(q).map(k => ({ key: k, name: leagueName(k) })), teams: teams.slice(0, 8), players: players.slice(0, 8) });
}

// ---- A game's page ---------------------------------------------------------------------

const GAME_PARTS = ['boxscore', 'stats', 'lineups', 'plays', 'injuries', 'history', 'form'];
// The game meant: its id, or a team's on a day (its next one, the one on, or the last one over).
async function gameFor({ league = '', id = '', team = '', date = '' }) {
  if (id && league) {
    if (LEAGUES[league].asia) {
      const list = note(await espn.asiaEvents(league, 2));
      return list.find(e => String(e.id) === String(id)) || null;
    }
    return espn.gameNow(league, id).catch(() => null);
  }
  const t = await teamFor({ league, team });
  const months = date ? Math.min(12, Math.ceil(Math.abs(Date.parse(date) - Date.now()) / (30 * DAY))) : 1;
  const all = note((await espn.gamesOf(t.league, t.id, months)).filter(e => !e.status?.void));
  const pick = date ? all.find(e => dayOf(Date.parse(e.start)) === date) : all.find(e => e.status?.state === 'in') || (all.findLast(e => e.status?.state === 'post' && Date.now() - Date.parse(e.start) < 20 * 3_600_000) ?? all.find(e => e.status?.state === 'pre') ?? all.at(-1));
  if (!pick) throw say(date ? `${t.name || team} 在 ${date}（台灣時間）沒有比賽。` : `${t.name || team} 最近沒有比賽，${leagueName(t.league)}可能在休賽季；給 date 可以查過去某一天。`);
  // (A team's own list carries no channels' marks or colours: the day's copy where there is one.)
  const e = LEAGUES[pick.league].asia ? pick : await espn.gameNow(pick.league, pick.id).catch(() => pick);
  // (The last one over is what was asked as often as the next: both are said.)
  const next = !date && pick.status?.state === 'post' ? all.find(x => x.status?.state === 'pre') : null;
  return e && next ? { ...e, following: next } : e;
}
const personName = p => p?.full || p?.name || '';
function tableRows(tables, sport, most) {
  return (tables || []).map(t =>
    tidy({
      name: t.name && t.name !== 'Players' ? statName(t.name, 'zh', { sport }) : '',
      players: t.rows
        .filter(r => !r.dnp && (r.stats || r.cells))
        .slice(0, most)
        .map(r => tidy({ name: personName(r), pos: r.pos ? posZh(r.pos, sport) : '', starter: r.starter || undefined, ...Object.fromEntries((t.labels || []).map((label, i) => [label, (r.stats || r.cells)[i]]).filter(([, v]) => has(v) && v !== '-')) })),
      didNotPlay: t.rows.filter(r => r.dnp).map(personName)
    })
  );
}
// When in a game: 第4節 2:10, 9局下, 67'.
const at = (sport, p) => (sport === 'soccer' ? p.clock || '' : [p.periodNum ? `${periodName(sport, p.periodNum, false)}${sport === 'baseball' && (p.half || p.periodType) ? (/^bot/i.test(p.half || p.periodType) ? '下' : '上') : ''}` : '', sport === 'baseball' ? '' : p.clock].filter(Boolean).join(' '));
function movements(e, sm, points, events) {
  const sport = LEAGUES[e.league].sport;
  const name = s => s.short || s.name;
  const side = { home: { id: e.home.id, name: name(e.home) }, away: { id: e.away.id, name: name(e.away) }, en: false };
  if (!points?.length) return [];
  const list = points.every(p => p.n) ? playMoments(points, sport, side) : eventMoments(points, events || [], sport, side, points.map(p => p.t));
  return list.map(m => {
    const s = scoreAt(points, m.i, events || [], e.home.id);
    const p = points[m.i]?.play || m.src || {};
    return tidy({ when: at(sport, { periodNum: points[m.i]?.n, period: p.period, half: points[m.i]?.half, clock: p.clock || '' }) || (points[m.i]?.t ? clock(points[m.i].t * 1000) : ''), what: m.text, why: m.why, team: m.team ? (String(m.team) === String(e.home.id) ? name(e.home) : name(e.away)) : '', swing: Math.round(Math.abs(m.delta || 0) * 100) ? `${side[m.side].name} 勝率 +${Math.round(Math.abs(m.delta) * 100)}%` : '', score: s ? `${name(e.away)} ${s[0]} – ${s[1]} ${name(e.home)}` : '' });
  });
}
async function game(args) {
  const e = await gameFor(args);
  if (!e) throw say('找不到這場比賽。先用 sports_games 或球隊名稱查。');
  const l = LEAGUES[e.league];
  if (e.kind === 'field') return race({ id: e.id });
  const parts = new Set((args.parts || []).filter(p => GAME_PARTS.includes(p)));
  const st = e.status?.state;
  const pre = st === 'pre';
  const [sm, , winBefore, line, hl, replay, lineups] = await Promise.all([
    l.asia ? espn.asiaGame(e).catch(() => null) : espn.summary(e.league, e.id).catch(() => null),
    lists(),
    pre ? within(espn.winNow(e), 9000) : null,
    pre ? null : within(espn.winLine(e), 12_000),
    st === 'post' ? within(loadWatchMonth(e, packJson).then(() => findHighlights(e, proxyJson)), 9000) : null,
    st === 'post' ? within(tv.replayOf(e), 9000) : null,
    pre && (parts.has('lineups') || !args.parts?.length) ? within(espn.pregameLineups(e), 12_000) : null
  ]);
  const sport = l.sport;
  const name = tid => (String(tid) === String(e.home?.id) ? e.home.name : String(tid) === String(e.away?.id) ? e.away.name : '');
  const now = sm?.status && e.status?.state !== 'post' && sm.status.state === 'post' ? { ...e, status: sm.status, home: { ...e.home, score: sm.home?.score ?? e.home.score, winner: sm.home?.winner }, away: { ...e.away, score: sm.away?.score ?? e.away.score, winner: sm.away?.winner } } : e;
  const out = gameRow(now);
  if (e.following) out.nextGame = gameRow(tv.eltaTime(e.following));
  const round = await within(new Promise(r => { const t = espn.roundTag(e, 'zh', () => r(espn.roundTag(e, 'zh'))); if (t) r(t); }), 4000, '');
  if (round && !out.round) out.round = round;
  if (sm?.venue || sm?.city) out.venue = [sm.venue, sm.city].filter(Boolean).join('，') || out.venue;
  if (sm?.attendance) out.attendance = sm.attendance;
  const sides = [sm?.away || e.away, sm?.home || e.home];
  if (sides.every(s => s?.lines?.length)) out.byPeriod = Object.fromEntries(sides.map(s => [name(s.id) || s.name, s.lines.map(String)]));
  // Before it: each side's chance. On or over: the turning points and the chance now.
  const chance = winBefore || (sm?.predict?.home != null ? sm.predict : null);
  if (pre && chance) out.winChance = tidy({ [e.home.name]: pct(chance.home), ...(chance.draw != null ? { 平手: pct(chance.draw) } : {}), [e.away.name]: pct(chance.away ?? 1 - chance.home - (chance.draw || 0)), source: chance.source || 'Polymarket' });
  const pts = line?.points || (Array.isArray(line) ? line : null) || (sm?.winProb?.length ? sm.winProb : null);
  if (!pre && pts?.length) {
    const last = pts.at(-1);
    if (st === 'in') out.winChance = tidy({ [e.home.name]: pct(last.home), ...(last.draw != null ? { 平手: pct(last.draw) } : {}), [e.away.name]: pct(1 - last.home - (last.draw || 0)) });
    else out.winChanceBefore = tidy({ [e.home.name]: pct(pts[0].home), ...(pts[0].draw != null ? { 平手: pct(pts[0].draw) } : {}), [e.away.name]: pct(1 - pts[0].home - (pts[0].draw || 0)) });
    try {
      const m = movements(e, sm, pts, sm?.events);
      if (m.length) out.keyMoments = m.slice(0, 12);
    } catch {}
  }
  if (sport === 'soccer') out.goals = (sm?.keyEvents || []).filter(k => k.scoring || /red-card/.test(k.type || '')).map(k => tidy({ minute: k.clock, team: name(k.team), who: k.pic?.name || k.who, what: /red-card/.test(k.type) ? '紅牌' : /own-goal/.test(k.type) ? '烏龍球' : /penalty/.test(k.type) ? '點球' : '進球', assist: k.scoring ? k.otherPic?.name || k.other : '' }));
  if (sport === 'basketball' && !pre && sm?.feed?.length) {
    const deciding = decidingPlays(foldPlays(sm.feed), st === 'post');
    if (deciding.length) out.decidingPlays = deciding.map(p => tidy({ when: at(sport, p), team: name(p.team), what: feedText(sport, p, false, name(p.team)), why: whyText(p.why), score: `${e.away.name} ${p.away} – ${p.home} ${e.home.name}` }));
  }
  if (sm?.leaders?.length) out.leaders = sm.leaders.filter(x => x.name).map(x => tidy({ team: name(x.team), stat: statName(x.stat, 'zh', { sport }), name: x.full || x.name, value: leaderValue(x.value, 'zh') }));
  if (st === 'post') {
    if (hl) out.highlights = tidy({ url: videoUrl(hl.id), channel: hl.channel, length: hl.length, kind: { elta: '愛爾達精華', extended: '完整版精華', official: '官方精華', full: '全場精華' }[highlightsKind(hl)] });
    const whole = tv.wholeOf(e)[0];
    if (replay?.video && replay.episode) out.replay = { service: '愛爾達 ELTA.tv', url: replay.video.url, note: replay.episode.label || '' };
    else if (replay?.channels?.length) out.replay = { service: '愛爾達 ELTA.tv 回看（48 小時內）', channels: replay.channels.map(b => b.zh) };
    else if (whole) out.replay = { service: service(whole.svc), url: whole.url };
    else if (replay?.video) out.replay = { service: '愛爾達 ELTA.tv', url: replay.video.url, note: '整場影片還沒上架' };
  }
  // The rest, asked for by name.
  if (parts.has('stats')) out.teamStats = teamStatRows(sm?.teamStats || [], sport, 'zh').map(r => tidy({ stat: r.label || r.name, [e.away.name]: r.away, [e.home.name]: r.home }));
  if (parts.has('boxscore')) out.boxscore = (sm?.players || []).map(p => ({ team: name(p.team), tables: tableRows(p.tables, sport, 30) }));
  if (parts.has('lineups') || (pre && lineups)) {
    const man = p => (typeof p === 'string' ? p : [p?.jersey ? `#${p.jersey}` : '', personName(p), p?.pos ? `（${posZh(p.pos, sport)}）` : ''].filter(Boolean).join(' '));
    if (sm?.rosters?.length) out.lineups = sm.rosters.map(r => tidy({ team: name(r.team), formation: r.formation, starters: r.players.filter(p => p.starter).map(man), subs: r.players.filter(p => !p.starter).map(p => `${man(p)}${p.subbedIn ? `，${p.subAt || ''} 替換 ${p.inFor || ''}` : ''}`) }));
    else if (lineups?.kind === 'mlb') out.lineups = ['away', 'home'].map(k => tidy({ team: e[k].name, probablePitcher: lineups.pitchers[k] ? man(lineups.pitchers[k]) : '', battingOrder: (lineups.order[k] || []).map(man) }));
    else if (lineups?.kind === 'soccer') out.lineups = ['away', 'home'].filter(k => lineups[k]).map(k => tidy({ team: e[k].name, formation: lineups[k].formation, starters: lineups[k].players.map(man), note: '上一場的先發，這場還沒公布' }));
    else if (lineups) out.lineups = ['away', 'home'].map(k => tidy({ team: e[k].name, starters: (lineups[k] || []).map(man), note: lineups.confirmed?.[k] ? '已確認' : lineups.last ? '上一場的先發，這場還沒公布' : '預計先發' }));
    else if (sm?.players?.length && !pre) out.lineups = sm.players.map(p => ({ team: name(p.team), starters: (p.tables?.[0]?.rows || []).filter(r => r.starter).map(man) }));
  }
  if (parts.has('plays')) {
    const said = p => feedText(sport, p, false, name(p.team)) || p.text;
    const list = sport === 'soccer' ? sm?.commentary || [] : sport === 'basketball' ? foldPlays(sm?.feed || []) : sm?.feed?.length ? sm.feed : sm?.plays || [];
    out.plays = (list.length > 60 ? list.slice(-60) : list).map(p => tidy({ when: at(sport, p), team: name(p.team), what: said(p), score: p.scoring && p.home != null ? `${p.away}–${p.home}` : '' }));
    if (list.length > 60) out.playsNote = `最後 60 個過程（共 ${list.length} 個）。`;
  }
  if (sport === 'basketball' && st === 'in' && sm?.feed?.length) {
    const live = liveState(sm.feed, String(e.home.id), String(e.away.id));
    if (live?.run) out.run = tidy({ team: name(live.run.team), points: `${live.run.for ?? live.run.points ?? ''}-${live.run.against ?? 0}` });
  }
  const inj = sm?.injuries || [];
  if (parts.has('injuries') || pre) out.injuries = inj.map(t => ({ team: name(t.team), players: t.list.map(injured) })).filter(t => t.players.length);
  if (parts.has('history') || pre) {
    const h = sm?.meetings || sm?.series?.find(s => s.h2h) || null;
    const gs = h?.games || [];
    if (gs.length) out.meetings = tidy({ last: gs.length, wins: h.h2h ? Object.fromEntries([e.home, e.away].map(s => [s.name, h.h2h.wins?.[s.id] || 0])) : {}, draws: h.h2h?.draws || undefined, games: gs.slice(0, 10).map(g => { const a = espn.localSide(g.league || e.league, g.away, 'zh'); const b = espn.localSide(g.league || e.league, g.home, 'zh'); return `${dayOf(Date.parse(g.date))} ${a.name} ${g.away.score}–${g.home.score} ${b.name}`; }) });
  }
  if (parts.has('form') || pre) {
    if (sm?.form?.length) out.form = sm.form.map(f => ({ team: name(f.team), last: f.games.map(g => `${{ W: '勝', L: '敗', D: '和' }[g.result] || g.result} ${g.score}（${g.opp}）`) }));
  }
  if (!parts.size) out.more = `再要細節：parts 可選 ${GAME_PARTS.join(', ')}`;
  return tidy(out);
}
const injured = p => tidy({ name: p.name, status: injuryZh(p.status), what: injuryWhatZh(p.what || p.detail || '') || p.what || p.detail, back: p.back || '', report: p.comment });

// ---- Teams, players, tables ----------------------------------------------------------------

async function team(args) {
  const t = await teamFor({ league: args.league ? leagueOf(args.league) : '', id: args.id, team: args.team });
  const lg = t.league;
  const l = LEAGUES[lg];
  const parts = new Set(args.parts || []);
  const espnTeam = l.espn && !l.asia;
  const [info, gs, table, ranks, squad, inj, leaders] = await Promise.all([
    espnTeam ? espn.team(lg, t.id).catch(() => null) : null,
    espn.gamesOf(lg, t.id).catch(() => []),
    espn.standings(lg).catch(() => null),
    espnTeam && parts.has('stats') ? within(espn.teamStatRanks(lg, t.id), 9000) : null,
    parts.has('roster') ? within(espn.roster(lg, t.id), 9000) : null,
    espnTeam && (parts.has('injuries') || !parts.size) ? within(LEAGUES[lg].sport === 'soccer' ? espn.teamInjuries(lg, t.id) : espn.leagueInjuries(lg).then(all => all?.[t.id] || []), 9000) : null,
    parts.has('leaders') ? within(espn.teamLeaders(lg, t.id), 12_000) : null,
    lists()
  ]);
  note(gs);
  const place = (table || []).flatMap(g => g.rows.map((r, i) => ({ r, g, i }))).find(x => String(x.r.id) === t.id);
  const over = gs.filter(e => e.status?.state === 'post' && !e.status.void);
  const ahead = gs.filter(e => e.status?.state !== 'post' && !e.status?.void);
  const most = Math.max(1, Math.min(40, Number(args.games) || 5));
  const me = e => (String(e.home?.id) === t.id ? [e.home, e.away] : [e.away, e.home]);
  // (A game to come from the team's own list carries no TV network: the nearest few read as their day has them.)
  return tidy({
    league: lg,
    leagueName: leagueName(lg),
    id: t.id,
    name: info?.name || t.name,
    en: t.en || info?.enShort,
    record: info?.record,
    place: place ? `${place.g.name && table.length > 1 ? `${place.g.name} ` : ''}第 ${Number(place.r.stats?.R || place.r.stats?.SEED) || place.i + 1} 名` : info?.standing ? standingZh(info.standing) : '',
    onNow: ahead.filter(e => e.status?.state === 'in').map(e => gameRow(e)),
    next: ahead.filter(e => e.status?.state !== 'in').slice(0, most).map(e => gameRow(tv.eltaTime(e))),
    recent: over.slice(-most).reverse().map(e => { const [us, them] = me(e); return tidy({ id: e.id, league: e.other || leagueName(e.league), date: dayOf(Date.parse(e.start)), result: { W: '勝', L: '敗', D: '和' }[espn.outcome(us, them)] || '', score: espn.sideScore(us, them), against: them?.name, at: String(e.home?.id) === t.id ? '主場' : '客場' }); }),
    streak: over.length ? (s => (s ? `${s.n} 連${{ W: '勝', L: '敗', D: '和' }[s.r || s.result] || ''}` : ''))(streak(over, me)) : '',
    injuries: (inj || []).map(injured),
    roster: (squad || []).map(g => tidy({ unit: g.name, players: g.players.map(p => tidy({ name: p.name, id: p.id, number: p.jersey, pos: p.pos ? posZh(p.pos, l.sport) : '', age: p.age, injured: p.injured || undefined })) })),
    leaders: (leaders?.stats || []).map(s => ({ stat: s.zh, top: s.list.slice(0, 3).map(p => `${p.full || p.name} ${p.value}`) })),
    stats: (ranks?.ranks || []).map(r => ({ stat: r.stat.zh, value: r.value, rank: `${r.rank}/${r.of}` })),
    others: t.others?.length ? t.others : undefined,
    link: `${APP}#team=${encodeURIComponent(lg)}/${encodeURIComponent(t.id)}`,
    more: parts.size ? undefined : 'parts 可選 roster, injuries, leaders, stats；games 可多要幾場'
  });
}
function streak(over, me) {
  const last = over.at(-1);
  const r = espn.outcome(...me(last));
  if (!r) return null;
  let n = 0;
  for (let i = over.length - 1; i >= 0 && espn.outcome(...me(over[i])) === r; i--) n++;
  return n >= 2 ? { n, r } : null;
}

const PLAYER_PARTS = ['games', 'season', 'career', 'splits'];
async function player(args) {
  const lg = args.league ? leagueOf(args.league) : '';
  let p = args.id && lg ? { league: lg, id: String(args.id) } : null;
  let others = [];
  if (!p) {
    const hits = await findPlayers(args.player, lg);
    if (!hits.length) throw say(`找不到球員「${args.player}」。請用英文全名（例如 Luka Doncic）；台灣職籃用中文名。`);
    p = hits[0];
    others = hits.slice(1, 5).map(h => `${h.name}（${h.leagueName}${h.about ? `，${h.about}` : ''}）`);
  }
  const l = LEAGUES[p.league];
  const parts = new Set((args.parts || []).filter(x => PLAYER_PARTS.includes(x)));
  const [a, ov, career, splits] = await Promise.all([
    espn.athlete(p.league, p.id),
    within(espn.athleteOverview(p.league, p.id), 12_000),
    null,
    parts.has('splits') && l.espn ? within(espn.athleteSplits(p.league, p.id), 9000) : null
  ]);
  const story = parts.has('career') ? await within(playerCareer(p.league, p.id, a), 14_000) : career;
  const cells = row => Object.fromEntries((row?.cells || []).map(c => [statName(c.label, 'zh', { sport: l.sport, long: c.long }) || c.label, c.value]));
  const n = parts.has('games') ? 20 : 5;
  const log = ov?.log?.games?.length ? ov.log : ov?.seasonLog;
  const games = parts.has('games') && ov?.seasonLog?.games?.length ? ov.seasonLog : log;
  return tidy({
    league: p.league,
    leagueName: leagueName(p.league),
    id: p.id,
    name: a.name,
    team: a.team ? espn.localSide(p.league, { id: a.teamId, name: a.team, short: a.teamShort }, 'zh').name : '',
    teamId: a.teamId,
    number: a.jersey,
    position: a.position ? fixedWord(a.position) || posZh(a.position, l.sport) : '',
    age: a.age || undefined,
    height: a.height,
    weight: a.weight,
    from: a.birthPlace || a.country,
    draft: a.draft,
    experience: a.experience,
    injury: a.injury || a.injuries?.[0] ? injured({ ...(a.injury || a.injuries[0]), name: undefined }) : undefined,
    season: tidy({ name: ov?.now?.name || a.stats?.title, main: (a.stats?.list || []).map(s => tidy({ stat: statName(s.label, 'zh', { sport: l.sport, long: s.name }), value: s.value, rank: s.rank })), ...(parts.has('season') || !parts.size ? { all: (ov?.now ? [{ ...ov.now.row, name: ov.now.name }] : ov?.season?.rows || []).map(r => ({ of: compName(r.name, false) || r.name, ...cells(r) })) } : {}) }),
    note: ov?.note ? `${ov.note.headline}（${String(ov.note.date || '').slice(0, 10)}）` : '',
    awards: (ov?.awards || []).map(x => `${x.name}${x.count ? ` ${x.count}` : ''}`),
    recentGames: (games?.games || []).slice(0, n).map(g => tidy({ date: dayOf(Date.parse(g.date)), league: leagueName(g.league), against: g.opp?.name ? espn.localSide(g.league || p.league, { id: g.opp.id, name: g.opp.name, short: g.opp.name }, 'zh').name : '', at: g.home ? '主場' : '客場', result: { W: '勝', L: '敗', D: '和' }[g.result] || g.result, score: g.score, stats: Object.fromEntries((games.labels || []).map((x, i) => [statName(x, 'zh', { sport: l.sport }) || x, g.stats?.[i]]).filter(([, v]) => has(v))) })),
    splits: splits ? compact(splits) : undefined,
    career: story ? compact(story) : undefined,
    others,
    link: `${APP}#player=${encodeURIComponent(p.league)}/${encodeURIComponent(p.id)}`,
    more: parts.size ? undefined : `parts 可選 ${PLAYER_PARTS.join(', ')}`
  });
}
// A page's data without its pictures and colours (a career's rows are many shapes, one a sport's).
function compact(v, depth = 0) {
  if (Array.isArray(v)) return v.slice(0, 40).map(x => compact(x, depth + 1)).filter(has);
  if (!v || typeof v !== 'object') return v;
  if (depth > 6) return undefined;
  return tidy(Object.fromEntries(Object.entries(v).filter(([k]) => !/^(logo|flag|headshot|color|alt|pic|img|photo|cutout|en|key)$/i.test(k)).map(([k, x]) => [k, k === 'zh' ? x : compact(x, depth + 1)])));
}

// { league, stat, of: 'players'|'teams', limit } → who leads
async function leaders({ league, stat = '', of = 'players', limit = 10 }) {
  const lg = leagueOf(league);
  const data = of === 'teams' ? await espn.leagueTeamStats(lg) : await espn.leagueLeaders(lg);
  if (!data?.stats?.length) throw say(`${leagueName(lg)} 沒有${of === 'teams' ? '球隊' : '球員'}數據可查。`);
  const f = fold(stat);
  const some = stat ? data.stats.filter(s => [s.zh, s.en, s.key].some(x => fold(x) === f)) : data.stats;
  const hit = some.length ? some : data.stats.filter(s => [s.zh, s.en, s.key].some(x => fold(x).includes(f) || f.includes(fold(x))));
  if (!hit.length) throw say(`沒有「${stat}」這項。可查：${data.stats.map(s => s.zh).join('、')}`);
  const n = Math.max(1, Math.min(50, Number(limit) || 10));
  // (Its club in Chinese: the NBA's by id, from its table.)
  const clubs = of === 'teams' ? new Map() : new Map(((await within(espn.standings(lg), 8000, [])) || []).flatMap(g => g.rows.map(r => [String(r.id), r.short || r.name])));
  const clubOf = p => (of === 'teams' ? '' : clubs.get(String(p.team)) || p.teamName || '');
  return { league: lg, leagueName: leagueName(lg), season: data.season?.name || '', stats: hit.map(s => ({ stat: s.zh, en: s.en, ...(s.perGame ? { perGame: true } : {}), list: stat ? s.list.slice(0, n).map((p, i) => tidy({ rank: p.rank || i + 1, name: p.full || p.name, id: p.id, team: clubOf(p), value: p.value })) : s.list.slice(0, 3).map(p => `${p.full || p.name}${clubOf(p) ? `（${clubOf(p)}）` : ''} ${p.value}`) })), ...(stat ? {} : { choices: data.stats.map(s => s.zh) }), link: `${APP}#standings` };
}

const COLS = { GP: '場', W: '勝', D: '和', L: '敗', T: '和', OTL: '延長敗', PCT: '勝率', GB: '勝差', GD: '淨勝', F: '進球', A: '失球', P: '積分', PTS: '積分', STRK: '連', L10: '近10', PPG: '均得', 'OPP PPG': '均失', DIFF: '得失分', Home: '主場', Road: '客場' };
async function table({ league, live = true }) {
  const lg = leagueOf(league);
  const groups = await espn.standings(lg);
  const l = LEAGUES[lg];
  const want = l.sport === 'soccer' ? ['GP', 'W', 'D', 'L', 'F', 'A', 'GD', 'P'] : l.sport === 'racing' ? ['PTS'] : l.sport === 'basketball' ? ['W', 'L', 'PCT', 'GB', 'STRK', 'L10', 'Home', 'Road'] : ['GP', 'W', 'L', 'T', 'PCT', 'GB', 'STRK', 'L10'];
  return tidy({
    league: lg,
    leagueName: leagueName(lg),
    groups: groups.map(g => {
      let race = null;
      try {
        race = live && l.sport !== 'racing' ? standingsRace(g, l.sport, { total: SEASON_GAMES[lg] || null }) : null;
      } catch {}
      const top = race?.title;
      return tidy({
        group: g.name,
        table: g.rows.map((r, i) => tidy({ rank: Number(r.stats?.R || r.stats?.SEED) || i + 1, team: r.name, id: r.id, ...Object.fromEntries(want.filter(k => has(r.stats?.[k])).map(k => [COLS[k] || k, r.stats[k]])), zone: r.note ? zoneName(r.note) : '' })),
        titleSettled: top?.done ? `${top.leader?.name || top.name || g.rows[0].name} 已確定第一` : ''
      });
    }),
    link: `${APP}#standings`
  });
}

async function bracket({ league, cup = false }) {
  const lg = cup ? CUP : leagueOf(league);
  if (!hasBracket(lg)) throw say(`${leagueName(lg)} 沒有季後賽或淘汰賽對戰表。`);
  const model = bracketOf(lg, await playoffData(lg));
  const nm = s => (s ? `${s.seed ? `${s.seed}. ` : ''}${s.name}` : '');
  return tidy({
    league: lg === CUP ? 'nba' : lg,
    leagueName: lg === CUP ? 'NBA 盃' : leagueName(lg),
    season: model.season,
    state: { projected: '照目前排名預測，還沒開打', live: '進行中', last: '上一季' }[model.mode],
    rounds: model.rounds
      .filter(r => r.key !== 'GROUPS')
      .map(r => tidy({ round: r.title.zh, state: { live: '進行中', done: '已結束', on: '已排定', later: '未開始' }[r.state], dates: r.dates ? `${dayOf(r.dates.from)}–${dayOf(r.dates.to)}${r.dates.about ? '（約）' : ''}` : '', undrawn: r.undrawn ? '還沒抽籤' : '', ties: r.ties.filter(t => t && !t.gap).map(t => tidy({ sides: [0, 1].map(i => nm(t.sides?.[i]) || (t.options?.[i]?.length ? t.options[i].map(o => o.name).join(' / ') + ' 勝者' : '未定')), wins: t.wins ? t.wins.join('–') : '', winner: t.winner != null && t.winner !== false ? nm(typeof t.winner === 'object' ? t.winner : (t.sides || []).find((s, i) => s && (String(s.id) === String(t.winner) || i === t.winner))) : '', note: typeof t.note === 'string' ? t.note : t.note?.zh, games: (t.games || []).map(e => tidy({ id: e.id, date: dayOf(Date.parse(e.start)), score: e.status?.state === 'pre' ? '' : scoreOf(e), time: e.status?.state === 'pre' ? (e.timeTbd ? '時間未定' : clock(Date.parse(e.start))) : '' })) })) })),
    groups: (model.groups || []).map(g => ({ group: `${{ East: '東區', West: '西區' }[g.conf] || g.conf || ''} ${g.letter || ''} 組`.trim(), table: g.rows.map((r, i) => tidy({ rank: i + 1, team: r.name, 勝: r.w, 敗: r.l, 得失分: r.pd })) })),
    link: `${APP}#standings`
  });
}

async function odds({ league }) {
  const lg = leagueOf(league);
  const f = await espn.leagueFutures(lg);
  if (!f || !(f.title?.length || f.relegated?.length || f.awards?.length)) throw say(`${leagueName(lg)} 現在沒有冠軍或獎項的市場機率。`);
  const line = x => `${LEAGUES[lg].sport === 'racing' ? x.name : espn.localSide(lg, { name: x.name, short: x.name }, 'zh').name} ${x.pct}%`;
  return tidy({ league: lg, leagueName: leagueName(lg), title: (f.title || []).map(line), relegated: (f.relegated || []).map(line), awards: (f.awards || []).map(a => ({ award: a.zh, likeliest: a.list.map(x => `${x.name} ${x.pct}%`) })), source: 'Polymarket 市場價格換算的機率，不是預測，也不提供投注', link: `${APP}#standings` });
}

// ---- F1 ---------------------------------------------------------------------------------

async function race({ id = '', race: which = '', parts = [] }) {
  const season = note(await espn.seasonEvents('f1'));
  const now = Date.now();
  const last = e => Date.parse(e.sessions?.at(-1)?.start || e.start) + 3 * 3_600_000;
  const f = fold(which);
  const e = id ? season.find(x => String(x.id) === String(id)) : which && !/^(next|last|now|下一|上一)/i.test(which) ? season.find(x => [x.name, x.enName, x.venue].some(n => fold(n).includes(f))) : /^(last|上一)/i.test(which) ? season.filter(x => last(x) < now).at(-1) : season.find(x => last(x) >= now) || season.at(-1);
  if (!e) throw say(`找不到「${which || id}」這站。可查：${season.map(x => x.name).join('、')}`);
  await lists();
  const out = raceRow(e);
  const raceSession = e.sessions?.find(x => x.abbr === 'Race');
  const quali = e.sessions?.find(x => x.abbr === 'Qual');
  const live = e.sessions?.find(x => espn.onAir(x));
  const over = raceSession?.status?.state === 'post';
  const [result, q, facts, feed, drops, chance] = await Promise.all([
    over ? within(raceResult(raceSession.start), 9000) : null,
    quali?.status?.state === 'post' ? within(qualifyingResult(quali.start), 9000) : null,
    within(circuitFacts(raceSession?.start || e.start), 9000),
    live ? within(liveTiming(live.abbr, live.start), 9000) : null,
    !over ? within(weekendDrops(e.sessions || [], null), 9000) : null,
    raceSession?.status?.state === 'pre' ? within(espn.raceWinLine(raceSession), 9000) : null
  ]);
  const driver = d => [d?.givenName, d?.familyName].filter(Boolean).join(' ') || d?.name || '';
  const rows = r => (r || []).slice(0, 22).map(x => tidy({ pos: x.text || x.pos, driver: driver(x.driver), team: x.team, time: x.time, gap: x.gap, grid: x.grid, points: x.points, fastestLap: x.fastest || undefined, status: x.out ? x.why || x.status : '' }));
  const left2 = racesToRun(season, now);
  return tidy({
    ...out,
    live: live ? tidy({ session: espn.sessionName(live, 'zh'), order: (feed?.cars || []).slice(0, 22).map((c, i) => tidy({ pos: c.pos || i + 1, driver: c.name || c.driver || c.tla, gap: c.gap, tyre: c.tyre || c.compound })) }) : undefined,
    result: rows(result),
    qualifying: rows(q),
    winChance: chance?.length || chance?.drivers ? compact((chance.drivers || chance).slice(0, 8)) : undefined,
    gridPenalties: drops?.length ? compact(drops) : undefined,
    circuit: facts ? compact(facts) : undefined,
    racesLeft: left2?.races,
    season: parts.includes('season') ? season.map(x => tidy({ race: x.name, date: dayOf(Date.parse(x.sessions?.find(s => s.abbr === 'Race')?.start || x.start)), winner: x.sessions?.find(s => s.abbr === 'Race' && s.status?.state === 'post')?.field?.[0]?.name })) : undefined,
    more: parts.length ? undefined : '車手與車隊積分用 sports_standings（league: f1）；整季賽程 parts: ["season"]'
  });
}

// A team, a player or a game as the app keeps a follow of it: what the door writes to the person's
// own Orbit Sports. { team | player | game: id, league }
async function follow({ team: t = '', player: p = '', game: g = '', league = '' }) {
  const lg = league ? leagueOf(league) || '' : '';
  if (g) {
    if (!lg) throw say('追蹤一場比賽要給 league 和比賽的 id（sports_games 查得到）。');
    const e = lg === 'f1' ? (await espn.seasonEvents('f1')).find(x => String(x.id) === String(g)) : await gameFor({ league: lg, id: g });
    if (!e) throw say('找不到這場比賽。');
    if (e.status?.state === 'post') throw say('這場已經結束了。');
    return { kind: 'game', name: e.name || `${e.away?.name} vs ${e.home?.name}`, put: followedGame(e) };
  }
  if (p) {
    const [hit] = await findPlayers(p, lg);
    if (!hit) throw say(`找不到球員「${p}」。請用英文全名；台灣職籃用中文名。`);
    const a = await espn.athlete(hit.league, hit.id);
    return { kind: 'player', name: a.name, league: hit.league, leagueName: hit.leagueName, put: followedSide(hit.league, { id: String(hit.id), name: a.name, logo: a.headshot || '', athlete: true, ...(a.teamId ? { team: { id: String(a.teamId), name: a.team } } : {}) }) };
  }
  const x = await teamFor({ league: lg, team: t });
  const info = LEAGUES[x.league].espn ? await espn.team(x.league, x.id).catch(() => null) : null;
  return { kind: 'team', name: x.name, league: x.league, leagueName: leagueName(x.league), others: x.others, put: followedSide(x.league, { id: String(x.id), name: x.name, en: x.en || info?.en, logo: info?.logo || x.logo || '' }) };
}

export default { follow, games, guide, game, team, player, leaders, table, bracket, odds, race, find };
