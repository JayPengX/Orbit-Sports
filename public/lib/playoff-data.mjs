// A league's playoffs as they're read: this season's games, the table's prediction while the
// season's on, or last season's, and the bracket made of them (playoffs.mjs). Shared by 季後賽 and
// 排名's NBA 盃 (app.js) and the AI apps' answers (ask.mjs); nothing here draws or keeps anything.
import { proxyJson } from '#kit/orbit.mjs';
import { LEAGUES } from './leagues.mjs';
import { STANDINGS, yyyymmdd, scoreboard, standings, seasonInfo, seasonCalendar, seasonEvents, asiaEvents, cpblPack, cpblSeeds, noteSeriesGames } from './espn.mjs';
import { tpblBracket, playoffModel, FORMATS, unlGroupColumn } from './playoffs.mjs';
import { nbaCupRound, nbaCupGroups, isGroupPlay, cupQuarters, cupGroupColumn, cupLetters } from './nbacup.mjs';

// The NBA Cup's knockout (lib/playoffs.mjs nbaCupRound): a bracket of its own
// beside the NBA's playoffs, kept as 'nbacup', drawn with the NBA's logos and sheets.
export const CUP = 'nbacup';
export const leagueOfBracket = k => (k === CUP ? 'nba' : k);
export const hasBracket = k => k === CUP || (LEAGUES[k]?.kind === 'match' && (!LEAGUES[k].asia || k === 'cpbl' || k === 'tpbl') && Boolean(FORMATS[k]));
export const played = r => Number(r.stats?.GP ?? r.stats?.gamesPlayed ?? 0) || Number(r.stats?.W || 0) + Number(r.stats?.L || 0);
// Playoff games read back a week of game days at a time from the latest of
// `days`, until a week with none (the regular season): one small batch after
// another, never a season's days at once (MLB's were 85 pages, the NBA's last
// season 70, enough to hit the proxy's limit and fail every league after).
// A week unread is a failure (thrown), never "the playoffs are over".
async function playoffWeeks(league, days, ttl) {
  const today = yyyymmdd(new Date());
  const ms = d => Date.UTC(+d.slice(0, 4), +d.slice(4, 6) - 1, +d.slice(6));
  const out = [];
  for (let i = 0; i < days.length; ) {
    let j = i;
    while (j < days.length && ms(days[j]) > ms(days[i]) - 7 * 86_400_000) j++;
    const week = days.slice(i, (i = j));
    const games = (await scoreboard(league, week, ttl)).filter(e => e.round);
    out.push(...games);
    if (!games.length && week[0] < today) break;
  }
  // (Every game of each series read: their numbers, G1 G2 G3, for the rows: lib/espn.mjs noteSeriesGames.)
  noteSeriesGames(out);
  return out;
}
// The playoffs so far: from the next two and a half weeks back (MLS's first
// round on ESPN's schedule twelve days before it, Jay 2026-11-10: "display the schedule").
// (A round begun in that time is read to its own last day: MLS's best-of-three first round runs
// 11/21–12/2, its games 2 and 3 past the 17 days, so a series showed only its first game, Jay 2026-11-10.)
async function postseason(league) {
  const cal = await seasonCalendar(league);
  const from = yyyymmdd(new Date(Date.now() - 80 * 86_400_000));
  const soon = yyyymmdd(new Date(Date.now() + 17 * 86_400_000));
  const ends = Object.values(FORMATS[league]?.official || {}).flatMap(y => Object.values(y)).filter(d => d[0].replaceAll('-', '') <= soon).map(d => d.at(-1).replaceAll('-', ''));
  const to = [soon, ...ends].sort().at(-1);
  return playoffWeeks(league, (cal?.days || []).filter(d => d >= from && d <= to).reverse());
}
// Last season's playoffs: from the end of its calendar back (kept a month on the phone: it's over).
async function lastSeason(league, info) {
  // (A season not begun yet, ESPN's next from November: the one before today's, not its first day's.)
  const start = Math.min(Date.parse(info?.season?.start || '') || Date.now(), Date.now());
  const prev = await seasonInfo(league, yyyymmdd(new Date(start - 3 * 86_400_000)));
  const events = await playoffWeeks(league, (prev?.days || []).slice(-90).reverse(), 30 * 86_400_000);
  // Every league here had playoffs: none found is a read gone wrong.
  if (!events.length) throw new Error(`${league}: last playoffs unread`);
  return { mode: 'last', events, season: prev?.season?.name || '' };
}
// CPBL's: this season's play-off games (its own lists), else the table's
// prediction while the season's on (March to October), else last year's.
async function cpblPlayoffData() {
  const [pack, groups] = await Promise.all([cpblPack(), standings('cpbl')]);
  const seeds = cpblSeeds(pack);
  const year = new Date(Date.now() + 8 * 3_600_000).getUTCFullYear();
  const events = (await asiaEvents('cpbl', 1)).filter(e => e.round && Date.parse(e.start) >= Date.UTC(year, 0, 1));
  if (events.length) return { mode: 'live', events, groups, seeds, season: String(year) };
  const month = new Date(Date.now() + 8 * 3_600_000).getUTCMonth() + 1;
  if (pack?.year === year && month >= 3 && month <= 10 && seeds) return { mode: 'projected', events: [], groups, seeds, season: String(year) };
  const lastYear = month >= 11 ? year : year - 1;
  const last = (await asiaEvents('cpbl', 0, Date.UTC(lastYear, 9, 20))).filter(e => e.round);
  // Last year's seeds aren't this pack's: its games say who met whom.
  if (!last.length) throw new Error('cpbl: last playoffs unread');
  return { mode: 'last', events: last, groups: null, seeds: null, season: String(lastYear) };
}
// TPBL's (Jay 11-30): this season's play-offs once the proxy tags them (May), the table's
// prediction while the regular season's on (October to mid-May), last season's in the summer.
async function tpblPlayoffData() {
  const tw = new Date(Date.now() + 8 * 3_600_000);
  const month = tw.getUTCMonth() + 1;
  // (The season starts in October: its year is the autumn's.)
  const y = month >= 8 ? tw.getUTCFullYear() : tw.getUTCFullYear() - 1;
  const season = `${y}-${String((y + 1) % 100).padStart(2, '0')}`;
  const events = (await asiaEvents('tpbl', 1)).filter(e => e.round);
  const groups = await standings('tpbl').catch(() => null);
  if (events.length) return tpblBracket(events, groups);
  if (month >= 10 || month <= 5) {
    if (groups?.some(g => g.rows.some(r => played(r) > 0))) return { mode: 'projected', events: [], groups, season };
  }
  const last = (await asiaEvents('tpbl', 1, Date.UTC(month === 6 || month === 7 ? y + 1 : y, 4, 15))).filter(e => e.round);
  if (!last.length) throw new Error('tpbl: last playoffs unread');
  return { ...tpblBracket(last, null), mode: 'last' };
}
// The NBA Cup's: this season's once its group play is on the schedule (the
// draw known, every record 0-0 till the first night), else last season's
// (kept a month: it's over). Group play from its nights (October 28 to
// November 30), the knockout from December 1 to 18: each day's page (ESPN
// answers no stretch of days for the NBA: "20251201-20251222" a 400), its
// 52 pages in the kit's batches of 24.
// It came up "暫時無法取得資料" now and then (Jay, 2026-10-28): one week of
// pages refused failed the whole cup. Now a week unread is asked again, days
// still missing make it `partial` (read again in a minute, what came shown),
// days three or more off are kept 30 minutes (not re-read every time), and
// the season's year never waits on another read.
async function nbaCupData() {
  const info = await seasonInfo('nba').catch(() => null);
  // (The season starts in October: from August on, this year's.)
  const tw = new Date(Date.now() + 8 * 3_600_000);
  const y = info?.season?.start ? new Date(Date.parse(info.season.start)).getUTCFullYear() : tw.getUTCMonth() >= 7 ? tw.getUTCFullYear() : tw.getUTCFullYear() - 1;
  const dates = (from, n) => Array.from({ length: n }, (_, i) => yyyymmdd(new Date(Date.UTC(from.y, from.m - 1, from.d + i, 12))));
  const missing = new Set();
  const week = async (days, keep) => {
    const got = await scoreboard('nba', days, keep, 30 * 60_000).catch(() => null);
    if (got && !got.unread) return got;
    // Asked again once (a batch's slow item, a refused minute), whatever's still unread noted.
    await new Promise(r => setTimeout(r, 1_500));
    const again = await scoreboard('nba', got ? got.unread : days, keep, 30 * 60_000).catch(() => null);
    for (const d of again ? again.unread || [] : got ? got.unread : days) missing.add(d);
    return [...(got || []), ...(again || [])];
  };
  // The weeks side by side (the kit puts them in batches of 24 a call): one
  // after another, a first read took most of a minute.
  const read = async (days, keep) => {
    const weeks = [];
    for (let i = 0; i < days.length; i += 7) weeks.push(week(days.slice(i, i + 7), keep));
    return (await Promise.all(weeks)).flat();
  };
  const ko = list => list.flatMap(e => {
    const round = nbaCupRound(e);
    // (A single game: the regular season's meetings ESPN counts as a series aren't its.)
    return round ? [{ ...e, round, series: null }] : [];
  });
  // Group play and the knockout read together.
  const season = async (year, keep) => {
    const [all, knock] = await Promise.all([read(dates({ y: year, m: 10, d: 28 }, 34), keep), read(dates({ y: year, m: 12, d: 1 }, 18), keep)]);
    const seen = new Set();
    const groupGames = all.filter(e => isGroupPlay(e) && !seen.has(e.id) && seen.add(e.id));
    return groupGames.length ? { groupGames, events: ko(knock), season: `${year}-${String(year + 1).slice(2)}` } : null;
  };
  // Last regular season's records (the cup's fifth tiebreak): ESPN numbers a season by the year it ends.
  const prevOf = year =>
    standings('nba', { season: year })
      .then(gs => Object.fromEntries(gs.flatMap(g => g.rows).map(r => [r.id, { w: Number(r.stats.W), l: Number(r.stats.L) }]).filter(([, x]) => Number.isFinite(x.w) && Number.isFinite(x.l))))
      .catch(() => null);
  // Each team's group letter (East Group A): ESPN's cup standings, by the year a season ends (none: drawn without).
  const lettersOf = year =>
    proxyJson(`${STANDINGS}/basketball/nba/standings?type=3&level=3&season=${year + 1}`, { ttl: 6 * 3_600_000 })
      .then(d => (Object.keys(cupLetters(d)).length ? cupLetters(d) : null))
      .catch(() => null);
  const [now, prev, letters] = await Promise.all([season(y), prevOf(y), lettersOf(y)]);
  if (now) return { mode: 'live', ...now, prev, letters, partial: missing.size > 0 };
  // Pages missing, none of the cup's in what came: unread, not "no cup this season".
  if (missing.size) throw new Error('nbacup: unread');
  const last = await season(y - 1, 30 * 86_400_000);
  // Every season here had its cup: none found is a read gone wrong.
  if (!last?.events.length) throw new Error('nbacup: last season unread');
  const [lastPrev, lastLetters] = await Promise.all([prevOf(y - 1), lettersOf(y - 1)]);
  return { mode: 'last', ...last, prev: lastPrev, letters: lastLetters, partial: missing.size > 0 };
}
// A bracket's model from its data: the NBA Cup's with its groups too.
export const bracketOf = (league, d) => {
  const model = playoffModel({ league, ...d });
  if (league === 'nationsleague') return withUnlGroups(model, d);
  if (league !== CUP) return model;
  model.groups = nbaCupGroups(d.groupGames, { prev: d.prev, letters: d.letters });
  // (Its games and their ingredients kept: 排名's tables and a game's card count the games on now, as they stand.)
  Object.assign(model, { groupGames: d.groupGames || [], prev: d.prev || null, letters: d.letters || null });
  // The quarterfinals not drawn yet: as the groups stand (this season's).
  const qf = model.rounds.find(r => r.key === 'QF');
  if (model.mode !== 'last' && qf?.ties.every(t => !t) && model.groups.length) qf.ties = cupQuarters(model.groups);
  // The groups the bracket's first column, each card beside the place it fills (its tables in it, not under it).
  const column = qf ? cupGroupColumn(model.groups, qf.ties) : [];
  if (column.length) {
    const games = (d.groupGames || []).filter(isGroupPlay);
    const times = games.map(e => Date.parse(e.start)).filter(Number.isFinite);
    const on = games.some(e => e.status?.state === 'in');
    const done = games.length && games.every(e => e.status?.state === 'post' || e.status?.void);
    model.rounds.unshift({ key: 'GROUPS', title: { zh: '小組賽', en: 'Group play' }, ties: column, dates: times.length ? { from: Math.min(...times), to: Math.max(...times) } : null, state: on ? 'live' : done ? 'done' : times.length && Math.min(...times) <= Date.now() ? 'on' : 'later' });
  }
  return model;
};
// The Nations League's League A groups in front of its quarterfinals (this season's, the draw made or not).
function withUnlGroups(model, d) {
  const qf = model.rounds.find(r => r.key === 'quarterfinals');
  const column = model.mode !== 'last' && qf ? unlGroupColumn(d.groups, qf.ties) : [];
  if (!column.length) return model;
  const games = d.groupGames || [];
  const times = games.map(e => Date.parse(e.start)).filter(Number.isFinite);
  const groups = column.filter(Boolean).map(c => c.group.rows);
  const rows = groups.flat();
  // (Each meets each of its group twice.)
  const done = groups.every(g => g.every(r => played(r) >= 2 * (g.length - 1)));
  const on = games.some(e => e.status?.state === 'in');
  model.rounds.unshift({ key: 'GROUPS', title: { zh: 'A 級小組賽', en: 'League A groups' }, ties: column, dates: times.length ? { from: Math.min(...times), to: Math.max(...times) } : null, state: on ? 'live' : done ? 'done' : rows.some(r => played(r) > 0) ? 'on' : 'later' });
  return model;
}
export async function playoffData(league) {
  if (league === CUP) return nbaCupData();
  if (league === 'cpbl') return cpblPlayoffData();
  if (league === 'tpbl') return tpblPlayoffData();
  // Unread is a failure (asked again soon), never taken for "no season".
  const info = await seasonInfo(league);
  const season = info?.season || {};
  const stages = info?.stages || [];
  const table = async () => {
    const groups = await standings(league).catch(() => standings(league));
    return groups?.some(g => g.rows.some(r => played(r) > 0)) ? groups : null;
  };
  if (LEAGUES[league].cup) {
    const start = Date.parse(season.start) || 0;
    const every = await seasonEvents(league).catch(() => []);
    const all = every.filter(e => e.round);
    const now = all.filter(e => Date.parse(e.start) >= start);
    // ESPN can keep a finished season as its current one (the FA Cup's, all summer): last season, said so.
    // (The Nations League's: its table and group games too, League A's groups in its bracket.)
    const unl = league === 'nationsleague' ? { groupGames: every.filter(e => !e.round && Date.parse(e.start) >= start) } : {};
    if (now.length) {
      const mode = Date.parse(season.end) < Date.now() ? 'last' : 'live';
      return { mode, events: now, stages, season: season.name, ...unl, ...(league === 'nationsleague' && mode === 'live' ? { groups: await table().catch(() => null) } : {}) };
    }
    const groups = FORMATS[league].project ? await table() : null;
    if (groups) return { mode: 'projected', events: [], groups, stages, season: season.name, ...unl };
    // A season under way with no knockout games or table yet (the FA Cup's early rounds): its rounds' dates.
    if (season.phase && season.phase !== 'off' && stages.length && !FORMATS[league].project) return { mode: 'live', events: [], stages, season: season.name };
    let before = all.filter(e => Date.parse(e.start) < start);
    if (!before.length) before = (await seasonEvents(league, start - 30 * 86_400_000).catch(() => [])).filter(e => e.round);
    return { mode: 'last', events: before, season: '' };
  }
  if (season.phase === 'post') {
    // (MLS's games carry no seeds: the final table gives them, a moment at most.)
    const [events, groups] = await Promise.all([postseason(league), FORMATS[league]?.tableSeeds ? Promise.race([table().catch(() => null), new Promise(r => setTimeout(() => r(null), 4000))]) : null]);
    return { mode: 'live', events, groups, stages, season: season.name };
  }
  // (A season ESPN has moved on to before its first game, MLB's 2027 from November: last season's
  // playoffs, never a prediction from last season's final table, Jay 11-30.)
  if (season.phase === 'regular' && !(Date.parse(season.start) > Date.now())) {
    const groups = await table();
    const last = info?.days?.at(-1);
    if (groups) return { mode: 'projected', events: [], groups, stages, season: season.name, startsAfter: last ? Date.parse(`${last.slice(0, 4)}-${last.slice(4, 6)}-${last.slice(6, 8)}T12:00:00`) : 0 };
  }
  return lastSeason(league, info);
}
