import { test } from 'node:test';
import assert from 'node:assert/strict';
import { worth, FILL_MIN, scoreMatch, dayPlan, clash, tableIndex, tableStarted, bigGame, watchedLeagues, leagueChoices } from '../public/lib/picks.mjs';

const at = h => new Date(Date.UTC(2026, 9, 3, h)).toISOString();
const side = (id, name) => ({ id, name, short: name });
const match = (league, id, h, away, home, extra = {}) => ({ id, league, kind: 'match', start: at(h), status: { state: 'pre' }, away, home, ...extra });
const NOW = Date.UTC(2026, 9, 3, 0);

test('a followed team outweighs everything; the first league counts more', () => {
  const ctx = { leagues: ['mlb', 'epl'], follows: [{ league: 'epl', id: '1', name: 'Arsenal' }], now: NOW };
  const ars = scoreMatch(match('epl', 'a', 11, side('1', 'Arsenal'), side('2', 'Fulham')), ctx);
  const mlb = scoreMatch(match('mlb', 'b', 11, side('3', 'Mets'), side('4', 'Braves')), ctx);
  const epl = scoreMatch(match('epl', 'c', 11, side('5', 'Brentford'), side('6', 'Everton')), ctx);
  assert.ok(ars.score > mlb.score);
  assert.equal(ars.reasons[0], 'team');
  assert.ok(mlb.score > epl.score, 'MLB comes first for this person');
  assert.ok(mlb.reasons.includes('priority'));
});

test('the table: a meeting at the top beats the bottom', () => {
  const tables = { epl: tableIndex([{ rows: Array.from({ length: 20 }, (_, i) => ({ id: String(i + 1) })) }]) };
  const ctx = { leagues: ['epl'], tables, now: NOW };
  const top = scoreMatch(match('epl', 'a', 11, side('1', 'A'), side('2', 'B')), ctx);
  const low = scoreMatch(match('epl', 'b', 11, side('19', 'S'), side('20', 'T')), ctx);
  assert.ok(top.score > low.score);
  assert.ok(top.reasons.includes('topClash'));
  assert.ok(low.reasons.includes('close'));
});

test('the plan never clashes, and runs in time order', () => {
  const ctx = { leagues: ['epl', 'nba'], now: NOW };
  const events = [
    match('epl', 'a', 11, side('1', 'A'), side('2', 'B')),
    match('epl', 'b', 11, side('3', 'C'), side('4', 'D')),
    match('epl', 'c', 14, side('5', 'E'), side('6', 'F')),
    match('nba', 'd', 23, side('7', 'G'), side('8', 'H')),
    match('epl', 'x', 9, side('9', 'I'), side('10', 'J'), { status: { state: 'post' } })
  ];
  const { plan, also } = dayPlan(events, ctx);
  for (let i = 0; i < plan.length; i++) for (let j = i + 1; j < plan.length; j++) assert.equal(clash(plan[i].event, plan[j].event), false);
  assert.deepEqual(plan.map(p => p.event.start), [...plan.map(p => p.event.start)].sort());
  assert.equal(plan.length, 3);
  assert.equal(also.length, 1);
  assert.ok(!plan.concat(also).some(p => p.event.id === 'x'), 'finished games are not picks');
});

test('a play-off or series game is worth staying up for', () => {
  assert.ok(bigGame({ note: 'NLWC - Game 3', stage: { key: 'post' } }));
  assert.ok(!bigGame({ note: '', stage: { key: 'regular' } }));
});


test('live: a close game late on is the one to switch to, a rout drops; evenings beat working hours', () => {
  const ctx = { leagues: ['nba', 'mlb'], now: NOW };
  const live = (league, id, period, hs, as) => match(league, id, 0, { ...side('1', 'A'), score: String(as) }, { ...side('2', 'B'), score: String(hs) }, { status: { state: 'in', period } });
  const tight = scoreMatch(live('mlb', 'a', 8, 3, 2), ctx);
  const rout = scoreMatch(live('mlb', 'b', 8, 10, 1), ctx);
  const early = scoreMatch(live('mlb', 'c', 2, 1, 0), ctx);
  assert.ok(tight.score > early.score && early.score > rout.score);
  assert.deepEqual(tight.reasons.slice(0, 2), ['live', 'tight']);
  // Friday 3 Oct 2026, Taiwan time: 20:00 against 11:00.
  const evening = scoreMatch(match('mlb', 'd', 12, side('1', 'A'), side('2', 'B')), ctx);
  const office = scoreMatch(match('mlb', 'e', 3, side('1', 'A'), side('2', 'B')), ctx);
  assert.ok(evening.score > office.score);
});

test('a table before its first game gives no places (a preseason: every row 0-0)', () => {
  const zero = [{ name: 'East', rows: [{ id: 'atl', stats: { W: '0', L: '0', GB: '-' } }, { id: 'bos', stats: { W: '0', L: '0', GB: '-' } }] }];
  assert.equal(tableStarted(zero[0]), false);
  assert.deepEqual(tableIndex(zero), {});
  const begun = [{ name: 'East', rows: [{ id: 'bos', stats: { W: '1', L: '0' } }, { id: 'atl', stats: { W: '0', L: '1' } }] }];
  assert.equal(tableIndex(begun).atl.pos, 2);
  // A table without counts (a driver's points) is never held back.
  assert.equal(tableStarted({ rows: [{ id: 'x', stats: { PTS: '0' } }] }), true);
});

test('a match followed on its own comes first, with its reason', () => {
  const a = match('nba', 'g1', 12, side('1', 'Hawks'), side('2', 'Celtics'));
  const b = match('nba', 'g2', 12, side('3', 'Lakers'), side('4', 'Warriors'));
  const ctx = { leagues: ['nba'], games: ['nba:g1'], now: NOW };
  assert.ok(scoreMatch(a, ctx).score > scoreMatch(b, ctx).score + 1);
  assert.ok(scoreMatch(a, ctx).reasons.includes('game'));
  assert.ok(!scoreMatch(b, ctx).reasons.includes('game'));
});

test("a followed race weekend counts for each of its sessions", () => {
  const race = { id: '600~Race', weekend: '600', league: 'f1', kind: 'field', start: at(12), status: { state: 'pre' } };
  const other = { ...race, id: '601~Race', weekend: '601' };
  const ctx = { leagues: ['f1'], games: ['f1:600'], now: NOW };
  assert.ok(scoreMatch(race, ctx).reasons.includes('game'));
  assert.ok(!scoreMatch(other, ctx).reasons.includes('game'));
});

test('an F1 session takes its own length: qualifying (an hour) runs into no 22:00 kick-off', async () => {
  const { clash } = await import('../public/lib/picks.mjs');
  const quali = { league: 'f1', kind: 'field', sessionKey: 'Qual', start: '2026-10-10T13:00:00Z' };
  const epl = { league: 'epl', kind: 'match', start: '2026-10-10T14:00:00Z' };
  assert.equal(clash(quali, epl), false);
  // Two sports clash only when they start together.
  assert.equal(clash({ ...quali, sessionKey: 'Race' }, { ...epl, start: '2026-10-10T13:15:00Z' }), true);
});

test('a World Series game at 08:00 and an NBA one at 09:30 are both picks; two NBA games an hour apart are not', () => {
  const mlb = { id: 'ws1', league: 'mlb', kind: 'match', start: '2026-10-24T00:00:00Z', status: { state: 'pre' }, note: 'World Series - Game 1', away: { id: '1', name: 'A' }, home: { id: '2', name: 'B' } };
  const nba = { id: 'n1', league: 'nba', kind: 'match', start: '2026-10-24T01:30:00Z', status: { state: 'pre' }, away: { id: '3', name: 'C' }, home: { id: '4', name: 'D' } };
  assert.equal(clash(mlb, nba), false);
  assert.equal(clash(nba, { ...nba, id: 'n2', start: '2026-10-24T02:30:00Z' }), true);
  const { plan } = dayPlan([mlb, nba], { leagues: ['nba', 'mlb'], now: Date.parse('2026-10-23T12:00:00Z') });
  assert.deepEqual(plan.map(p => p.event.id), ['ws1', 'n1']);
});

test("seven games in, the table counts for a share; the broadcaster's pick of the games then counts more", () => {
  const side = id => ({ id, name: id });
  const game = (id, away, home) => ({ id, league: 'epl', kind: 'match', start: '2026-10-10T14:00:00Z', status: { state: 'pre' }, away: side(away), home: side(home) });
  const row = (pos, gp) => ({ pos, n: 20, gp });
  const early = { epl: { BHA: row(3, 7), SUN: row(14, 7), CHE: row(10, 7), BOU: row(17, 7) } };
  const ctx = { leagues: ['epl'], tables: early, now: Date.parse('2026-10-08T12:00:00Z') };
  const bha = game('1', 'BHA', 'SUN');
  const che = game('2', 'BOU', 'CHE');
  const gap = (c, t) => scoreMatch(bha, { ...ctx, tables: t, featured: c }).score - scoreMatch(che, { ...ctx, tables: t, featured: c }).score;
  // The table alone still prefers Brighton's game, by less than a full season's table would.
  const late = { epl: Object.fromEntries(Object.entries(early.epl).map(([k, r]) => [k, { ...r, gp: 30 }])) };
  assert.ok(gap(null, early) > 0 && gap(null, early) < gap(null, late));
  // ELTA's main channel for Chelsea's: that one first.
  const elta = e => e.id === '2';
  assert.ok(gap(elta, early) < 0);
  assert.ok(scoreMatch(che, { ...ctx, featured: elta }).reasons.includes('featured'));
  // No "前段班對決" from a table seven games old.
  const top = { epl: { BHA: row(3, 7), SUN: row(2, 7) } };
  assert.ok(!scoreMatch(bha, { ...ctx, tables: top }).reasons.includes('topClash'));
});

// The bookmakers' prices say how open a game is (the owner, 2026-10-16): ESPN's 2026-10-17 odds.
test('favChance: the favourite’s chance from both moneylines and the draw, else soccer’s line', async () => {
  const { favChance } = await import('../public/lib/espn.mjs');
  const ml = (h, a) => ({ home: { close: { odds: h } }, away: { close: { odds: a } } });
  assert.equal(favChance({ odds: [{ details: 'MNC -425', moneyline: ml('-425', '+1000'), drawOdds: { moneyLine: 600 } }] }), 0.776);
  assert.equal(favChance({ odds: [{ details: 'BRE +140' }] }), 0.417);
  assert.equal(favChance({ odds: [{ details: 'ORL -2.5', moneyline: ml('-130', '+110') }] }), 0.543);
  assert.equal(favChance({ odds: [{ details: 'ORL -2.5' }] }), null, 'a spread is no price');
  assert.equal(favChance({}), null);
});

test('scoreMatch: an open game over a walkover at the same time, though the broadcaster put the walkover on its main channel', () => {
  const tables = { 'epl': Object.fromEntries(Object.entries({ mci: 1, brn: 4, liv: 9, ips: 10 }).map(([k, pos]) => [k, { pos, n: 20, gp: 6 }])) };
  const g = (id, home, away, fav) => ({ id, league: 'epl', kind: 'match', status: { state: 'pre' }, start: '2026-10-17T14:00:00Z', home: { id: home, name: home }, away: { id: away, name: away }, fav });
  const city = scoreMatch(g('1', 'mci', 'ips', 0.773), { leagues: ['epl'], tables, featured: () => true });
  const pool = scoreMatch(g('2', 'brn', 'liv', 0.399), { leagues: ['epl'], tables, featured: () => false });
  assert.ok(pool.score > city.score, `${pool.score} > ${city.score}`);
  assert.ok(pool.reasons.includes('close'));
});

test('clash: a baseball game at 08:00 and a basketball game at 10:30 are both watchable (2026-10-17, ALCS G4 then Nuggets v Lakers)', () => {
  const g = (league, start) => ({ id: league, league, kind: 'match', start, status: { state: 'pre' } });
  assert.equal(clash(g('mlb', '2026-10-17T00:00:00Z'), g('nba', '2026-10-17T02:30:00Z')), false);
  // An hour and a half apart is fine too across sports (the owner, 2026-10-21); together is not.
  assert.equal(clash(g('mlb', '2026-10-17T00:00:00Z'), g('nba', '2026-10-17T01:30:00Z')), false);
  assert.equal(clash(g('mlb', '2026-10-17T00:00:00Z'), g('nba', '2026-10-17T00:15:00Z')), true);
});

test('the day as it stood keeps a postponed pick and an ended one (they don’t vanish from 已結束的推薦)', () => {
  const ctx = { leagues: ['mlb'], now: NOW };
  const events = [
    match('mlb', 'pp', 0, side('1', 'Rays'), side('2', 'Guardians'), { status: { state: 'post', void: true, name: 'STATUS_POSTPONED' } }),
    match('mlb', 'f', 4, side('3', 'Mets'), side('4', 'Braves'), { status: { state: 'post', completed: true } })
  ];
  assert.equal(dayPlan(events, ctx).plan.length, 0, 'ahead: neither is a pick');
  const { plan } = dayPlan(events, ctx, { asStood: true });
  assert.deepEqual(plan.map(p => p.event.id), ['pp', 'f']);
  assert.equal(plan[0].event.status.void, true, 'shown as it is now: postponed');
});

test('a league followed as a league: the game of each hour it would be chosen, as strong as a followed team', () => {
  assert.deepEqual(watchedLeagues(['epl', 'nba', 'mlb'], [{ league: 'nba', id: '7', name: 'Lakers' }]), ['epl', 'mlb'], 'a league with a team followed goes by the team');
  const tables = { epl: tableIndex([{ rows: Array.from({ length: 20 }, (_, i) => ({ id: String(i + 1) })) }]) };
  // Saturday 22:00: three games; the bottom two on ELTA's main channel, the top two on MAX, one not on TV. Then 00:30: two on TV.
  const main = match('epl', 'm', 14, side('15', 'O'), side('16', 'P'));
  const max = match('epl', 'x', 14, side('1', 'A'), side('2', 'B'));
  const none = match('epl', 'n', 14, side('3', 'C'), side('4', 'D'));
  const late1 = match('epl', 'l1', 16, side('19', 'S'), side('20', 'T'), { start: new Date(Date.UTC(2026, 9, 3, 16, 30)).toISOString() });
  const late2 = match('epl', 'l2', 16, side('5', 'E'), side('6', 'F'), { start: new Date(Date.UTC(2026, 9, 3, 16, 30)).toISOString() });
  const nba = match('nba', 'k', 14, side('7', 'Lakers'), side('8', 'Suns'));
  const onTv = e => e.id !== 'n';
  const ctx = { leagues: ['epl', 'nba'], follows: [{ league: 'nba', id: '7', name: 'Lakers' }], tables, now: NOW, featured: e => e.id === 'm' };
  const chosen = leagueChoices([main, max, none, late1, late2, nba], { watched: ['epl'], onTv, ctx });
  assert.deepEqual([...chosen].sort(), ['epl:l2', 'epl:x'], 'the better matchup on TV (the main channel only a near tie’s decider); never the NBA (a team followed there)');
  // Live, a chosen game holds (scored as it stood before the start).
  const again = leagueChoices([main, max, { ...late1, status: { state: 'in', period: 2 }, home: { ...late1.home, score: '1' }, away: { ...late1.away, score: '1' } }, late2], { watched: ['epl'], onTv, ctx });
  assert.ok(again.has('epl:l2'));
  // A slot with nothing on TV: no choice. TV not known yet: the best anyway.
  assert.equal(leagueChoices([none], { watched: ['epl'], onTv, ctx }).size, 0);
  assert.equal(leagueChoices([none], { watched: ['epl'], onTv: () => false, tvKnown: () => false, ctx }).size, 1);
  // The small hours: never a choice.
  assert.equal(leagueChoices([main, max], { watched: ['epl'], onTv, awake: () => false, ctx }).size, 0);
  // Kept as it stood (Jay 2026-11-10: 11/7's 23:00 slot named another game once it was over):
  // chosen before the start, that choice holds after it, whatever the table says by then.
  const store = new Map();
  const kept = { get: k => store.get(k) || null, set: (k, v) => store.set(k, v) };
  assert.ok(leagueChoices([main, max], { watched: ['epl'], onTv, ctx, kept }).has('epl:x'));
  assert.equal(store.get('epl:m'), 'epl:x');
  const flipped = { ...ctx, tables: { epl: tableIndex([{ rows: Array.from({ length: 20 }, (_, i) => ({ id: String(20 - i) })) }]) } };
  const over = [main, max].map(e => ({ ...e, status: { state: 'post' } }));
  assert.ok(leagueChoices(over, { watched: ['epl'], onTv, ctx: flipped }).has('epl:m'), 'worked out again after the results, the other game');
  assert.ok(leagueChoices(over, { watched: ['epl'], onTv, ctx: flipped, kept }).has('epl:x'), 'kept: the game it was before the start');
  assert.equal(store.get('epl:m'), 'epl:x', 'never rewritten once begun');
  // A slot over before anything was kept: its first choice (the table in) is kept and holds.
  const fresh = new Map();
  const kept2 = { get: k => fresh.get(k) || null, set: (k, v) => fresh.set(k, v) };
  assert.ok(leagueChoices(over, { watched: ['epl'], onTv, ctx: flipped, kept: kept2 }).has('epl:m'));
  assert.ok(leagueChoices(over, { watched: ['epl'], onTv, ctx, kept: kept2 }).has('epl:m'), 'the first choice holds, the table moved again');
  // The chosen game scores as a followed team's.
  const s = scoreMatch(max, { ...ctx, chosen: new Set(['epl:x']) });
  const t = scoreMatch(max, ctx);
  assert.equal(s.reasons[0], 'leagueGame');
  assert.ok(s.score - t.score >= 0.99);
});

test('the 22:00 game: Liverpool (5th) v Brighton (3rd) on MAX over Man United (13th) v Bournemouth (15th) on ELTA 2, whatever the habit', () => {
  const ids = ['382', '359', '331', '363', '364', '337', '357', '368', '306', '373', '361', '362', '360', '384', '349', '367', '388', '370', '393', '366'];
  const tables = { epl: tableIndex([{ rows: ids.map(id => ({ id, stats: { GP: '7' } })) }]) };
  const liv = match('epl', 'liv', 14, side('331', 'Brighton & Hove Albion'), side('364', 'Liverpool'), { fav: 0.465 });
  const mun = match('epl', 'mun', 14, side('360', 'AFC Bournemouth'), side('349', 'Manchester United'), { fav: 0.476 });
  const pal = match('epl', 'pal', 14, side('384', 'Newcastle United'), side('361', 'Crystal Palace'), { fav: 0.43 });
  const ctx = { leagues: ['epl'], tables, now: NOW, featured: e => e.id === 'mun', personal: item => (item.keys.includes('team:epl:manchester united') ? 3 : 0) };
  assert.deepEqual([...leagueChoices([liv, mun, pal], { watched: ['epl'], ctx })], ['epl:liv']);
});

test("a holiday or a typhoon day off where the person works isn't working hours: its morning game counts as any day off's", async () => {
  const { keepDayOff, setPlace } = await import('#kit/dayoff.mjs');
  const ctx = { leagues: ['mlb'], now: Date.UTC(2026, 9, 9, 0) };
  const at11 = day => ({ id: day, league: 'mlb', kind: 'match', start: `${day}T03:00:00Z`, status: { state: 'pre' }, away: side('1', 'A'), home: side('2', 'B') });
  // Friday 9 Oct 2026 (國慶日補假), Saturday 10th, Thursday 8th (a workday).
  const holiday = scoreMatch(at11('2026-10-09'), ctx).score;
  assert.equal(holiday, scoreMatch(at11('2026-10-10'), ctx).score);
  assert.ok(scoreMatch(at11('2026-10-08'), ctx).score < holiday);
  // Thursday 22 Oct: 新竹 off for the typhoon.
  const place = { county: '新竹市', town: '東區' };
  keepDayOff(place, { '2026-10-22': { work: { off: true, from: null } } });
  const before = scoreMatch(at11('2026-10-22'), ctx).score;
  const mem = new Map();
  globalThis.localStorage ??= { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)), removeItem: k => mem.delete(k) };
  setPlace('work', place);
  assert.ok(scoreMatch(at11('2026-10-22'), ctx).score > before, 'a typhoon day off where they work');
});

// The family's one engine (kit feedback.mjs), on a page's storage in memory.
async function engine() {
  const F = await import('#kit/feedback.mjs');
  const mem = new Map();
  F.useStore({ getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)), removeItem: k => mem.delete(k) });
  return F;
}
const DAYMS = 86_400_000;

test('picks passed over sink and picks opened rise (the kit feedback engine, by the game\'s teams and league)', async () => {
  const F = await engine();
  const { eventKeys } = await import('../public/lib/foryou.mjs');
  const game = (id, home, away) => ({ id, league: 'epl', kind: 'match', start: '2026-11-01T15:00:00Z', status: { state: 'pre' }, home: { id: home, name: home }, away: { id: away, name: away } });
  const item = e => ({ id: `${e.league}:${e.id}`, keys: eventKeys(e) });
  const t0 = Date.parse('2026-10-01T10:00:00Z');
  // Three weeks of picks: Arsenal's games opened, Fulham's passed over.
  for (let d = 0; d < 21; d++) {
    const ars = game(`a${d}`, 'Arsenal', `X${d}`);
    const ful = game(`f${d}`, 'Fulham', `Y${d}`);
    F.shown('match', [item(ful), item(ars)], t0 + d * DAYMS);
    F.picked('match', item(ars), t0 + d * DAYMS + 60_000, { from: 'list' });
  }
  const now = t0 + 21 * DAYMS;
  const personal = F.scorer('match', now);
  const plain = e => scoreMatch(e, { now }).score;
  const theirs = e => scoreMatch(e, { now, personal });
  // A new game of each: the club opened rises, the one passed over sinks.
  const ars = game('a-new', 'Arsenal', 'Z1');
  const ful = game('f-new', 'Fulham', 'Z2');
  assert.ok(theirs(ars).score > plain(ars) + 0.5);
  assert.ok(theirs(ful).score < plain(ful) - 0.3);
  // Nothing known: as before.
  assert.equal(scoreMatch(game('n', 'P', 'Q'), { now, personal: F.scorer('none', now) }).score, plain(game('n', 'P', 'Q')));
});

// The owner, 2026-11-01: one New England v Miami followed, and every MLS game
// came up on 首頁 as 常看.
test('one followed game is no habit of its league: other MLS games get no 常看, a team opened week after week does', async () => {
  const F = await engine();
  const { eventKeys } = await import('../public/lib/foryou.mjs');
  const { HABIT } = await import('../public/lib/picks.mjs');
  const mls = (id, home, away) => ({ league: 'mls', id, start: '2026-11-01T21:30:00Z', home: { id: home, name: home }, away: { id: away, name: away }, status: { state: 'pre' } });
  const item = e => ({ id: `${e.league}:${e.id}`, keys: eventKeys(e) });
  const t0 = Date.parse('2026-10-20T10:00:00Z');
  // The one followed game's page opened day after day.
  const ne = mls('ne', 'New England Revolution', 'Inter Miami CF');
  for (let d = 0; d < 8; d++) F.picked('match', item(ne), t0 + d * DAYMS, { from: 'elsewhere' });
  const now = t0 + 9 * DAYMS;
  const ctx = () => ({ now, personal: F.scorer('match', now), why: F.whyOf('match', now, HABIT) });
  assert.ok(!scoreMatch(mls('atl', 'Atlanta United FC', 'Toronto FC'), ctx()).reasons.includes('habit'));
  // A team's games opened from the picks week after week: a 常看.
  for (let d = 0; d < 20; d++) {
    const g = mls(`m${d}`, 'Inter Miami CF', `Side ${d}`);
    const other = mls(`o${d}`, `Home ${d}`, `Away ${d}`);
    F.shown('match', [item(g), item(other)], now + d * DAYMS);
    F.picked('match', item(g), now + d * DAYMS + 60_000, { from: 'list' });
  }
  const later = now + 21 * DAYMS;
  const c2 = { now: later, personal: F.scorer('match', later), why: F.whyOf('match', later, HABIT) };
  assert.ok(scoreMatch(mls('mia', 'Inter Miami CF', 'Orlando City SC'), c2).reasons.includes('habit'));
  assert.ok(!scoreMatch(mls('atl2', 'Atlanta United FC', 'Toronto FC'), c2).reasons.includes('habit'));
});

test('我的比賽 is one plan: a followed game takes its hour, a better game then is left out (Jay 2026-11-03)', () => {
  const tables = { epl: tableIndex([{ rows: Array.from({ length: 20 }, (_, i) => ({ id: String(i + 1) })) }]) };
  const ctx = { leagues: ['epl'], tables, now: NOW };
  const big = match('epl', 'big', 14, side('1', 'Liverpool'), side('2', 'Palace'));
  const mine = match('epl', 'mine', 14, side('15', 'Brighton'), side('16', 'Brentford'));
  const later = match('epl', 'later', 17, side('3', 'C'), side('4', 'D'));
  const { plan } = dayPlan([big, mine, later], ctx, { keep: e => e.id === 'mine' });
  assert.deepEqual(plan.map(p => p.event.id), ['mine', 'later']);
});

test('填滿空檔: off, only their games; on, every free hour takes the game worth most in it, across sports', () => {
  const ctx = { leagues: ['epl'], now: NOW };
  const mine = match('epl', 'mine', 11, side('1', 'Brighton'), side('2', 'Brentford'));
  const ucl = match('ucl', 'ucl', 14, side('3', 'Real Madrid'), side('4', 'Liverpool'));
  const sco = match('scotland', 'sco', 14, side('5', 'Hibernian'), side('6', 'Kilmarnock'));
  const weak = match('scotland', 'weak', 18, side('7', 'Ross County'), side('8', 'St Mirren'));
  const only = e => e.id === 'mine';
  assert.deepEqual(dayPlan([mine, ucl, sco, weak], ctx, { keep: only, only }).plan.map(p => p.event.id), ['mine']);
  const on = dayPlan([mine, ucl, sco, weak], ctx, { keep: only, only, fill: e => worth(e, ctx) }).plan.map(p => p.event.id);
  assert.deepEqual(on, ['mine', 'ucl', 'weak'], 'every free hour filled, the best game in it');
  const final = match('mlb', 'ws', 14, side('9', 'A'), side('10', 'B'), { stage: { key: 'final' } });
  assert.ok(worth(final, ctx).score > worth(match('mlb', 'reg', 14, side('9', 'A'), side('10', 'B')), ctx).score + 0.5, 'a final means far more');
});

// MLS's East before Decision Day 2026 (ESPN's table, 2026-11-04: [name, id, GP, P, note]), and its odds.
const EAST = [['Nashville SC', '18986', 33, 74, 'Round One'], ['Inter Miami CF', '20232', 33, 59, 'Round One'], ['New England Revolution', '189', 33, 58, 'Round One'], ['Chicago Fire FC', '182', 33, 55, 'Round One'], ['Charlotte FC', '21300', 33, 53, 'Round One'], ['Philadelphia Union', '10739', 33, 47, 'Round One'], ['FC Cincinnati', '18267', 33, 46, 'Round One'], ['Columbus Crew', '183', 33, 44, 'Wild Card'], ['Orlando City SC', '12011', 33, 43, 'Wild Card'], ['Red Bull New York', '190', 33, 39, ''], ['Toronto FC', '7318', 33, 39, ''], ['New York City FC', '17606', 33, 39, ''], ['D.C. United', '193', 33, 33, ''], ['Atlanta United FC', '18418', 33, 33, ''], ['CF Montréal', '9720', 33, 26, '']];
const eastTable = (gp = 33) => tableIndex([{ name: 'East', rows: EAST.map(([name, id, , p, note]) => ({ id, name, note, stats: { GP: String(gp), P: String(p) } })) }], 'mls');
const eastSide = name => {
  const [en, id] = EAST.find(r => r[0] === name);
  return { id, name: en, en, short: en };
};
const eastGame = (id, away, home, fav) => match('mls', id, 21, eastSide(away), eastSide(home), { fav, stage: { key: 'regular' } });

test("a season's last game: what each side still plays for (Jay 2026-11-04, Decision Day)", () => {
  const t = eastTable();
  assert.equal(t['18986'].idle, true, 'Nashville is first whatever happens');
  assert.equal(t['20232'].stake, 0.5, "Miami: 2nd or 3rd, round one's home games");
  assert.equal(t['18267'].stake, 1, 'Cincinnati can still drop to a wild card');
  assert.equal(t['9720'].idle, true, 'Montréal: last whatever happens');
  // Earlier in the season, none of it.
  assert.equal(eastTable(20)['18986'].stake, undefined);
});

test("Messi's Miami, both sides playing for a seed, over even odds against a side with nothing to play for", () => {
  const ctx = { tables: { mls: eastTable() }, now: NOW };
  const mia = eastGame('mia', 'Charlotte FC', 'Inter Miami CF', 0.68);
  const cin = eastGame('cin', 'Nashville SC', 'FC Cincinnati', 0.39);
  assert.ok(worth(mia, ctx).score > worth(cin, ctx).score);
  assert.ok(worth(mia, ctx).reasons.includes('star'));
  // Nashville's even odds aren't a contest: no 實力接近.
  assert.ok(!worth(cin, ctx).reasons.includes('close'));
  // Without the tables (not read yet), still Miami.
  assert.ok(worth(mia, { now: NOW }).score > worth(cin, { now: NOW }).score);
  // And as the game of the hour for someone who follows MLS as a league.
  const chosen = leagueChoices([mia, cin, eastGame('orl', 'New England Revolution', 'Orlando City SC', 0.47)], { watched: ['mls'], ctx });
  assert.deepEqual([...chosen], ['mls:mia']);
});

test("a final says it's the final, never 前段班對決 (Jay 12-14: \"it's the championship\"); a semi-final is a big game, not the final", () => {
  const tables = { mls: tableIndex([{ rows: Array.from({ length: 15 }, (_, i) => ({ id: String(i + 1) })) }]) };
  const ctx = { leagues: ['mls'], tables, now: NOW };
  const cup = scoreMatch(match('mls', 'f', 11, side('1', 'A'), side('2', 'B'), { stage: { key: 'final' } }), ctx);
  const why = cup.reasons.filter(r => !['league', 'priority'].includes(r));
  assert.equal(why[0], 'final', JSON.stringify(cup.reasons));
  assert.ok(!cup.reasons.includes('topClash') && !cup.reasons.includes('close'));
  const named = scoreMatch(match('mls', 'g', 11, side('1', 'A'), side('2', 'B'), { note: 'Carabao Cup - Final' }), ctx);
  assert.ok(named.reasons.includes('final'));
  for (const note of ['Semifinal', 'Quarter-finals', 'Conf. Finals', '準決賽']) {
    const semi = scoreMatch(match('mls', 's', 11, side('1', 'A'), side('2', 'B'), { note }), ctx);
    assert.ok(!semi.reasons.includes('final') && semi.reasons.includes('stakes') && !semi.reasons.includes('topClash'), `${note}: ${semi.reasons}`);
  }
});
