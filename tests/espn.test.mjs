import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseScoreboard, parseSummary, parseStandings, parseTeam, parseSchedule, parseRoster, parseAthlete, parseCalendar , parseSeasonAverages, logSeasonLine } from '../public/lib/espn.mjs';
import { LEAGUES, SPORTS } from '../public/lib/leagues.mjs';

const fx = name => JSON.parse(readFileSync(new URL(`./fixtures/${name}.json`, import.meta.url)));

test('every league has a sport, a source and names', () => {
  for (const [key, l] of Object.entries(LEAGUES)) {
    assert.ok(SPORTS[l.sport], key);
    assert.ok(l.espn || l.asia, key);
    assert.ok(l.zh && l.en, key);
  }
});

test('team scoreboards: both sides, scores, status', () => {
  const games = parseScoreboard(fx('mlb-scoreboard'), 'mlb');
  assert.equal(games.length, 3);
  for (const g of games) {
    assert.ok(g.home.name && g.away.name);
    assert.ok(['pre', 'in', 'post'].includes(g.status.state));
  }
  const epl = parseScoreboard(fx('epl-scoreboard'), 'epl');
  assert.ok(epl.length > 0);
  assert.ok(epl[0].home.logo?.startsWith('https://'));
});

test('race sessions', () => {
  const [race] = parseScoreboard(fx('f1-scoreboard'), 'f1');
  assert.ok(race.sessions.length >= 1);
  assert.ok(race.sessions.at(-1).field.length >= 10);
  // Baku: its circuit's country, for the flag.
  assert.equal(race.country, 'AZ');
});

// ESPN's preseason game of 2026-10-12, as its scoreboard has it: the London
// Lions (a British club, ESPN's team 134478, no logo) at Portland.
const lions = { events: [{ id: '401914130', date: '2026-10-12T20:00Z', name: 'London Lions at Portland Trail Blazers', season: { type: 1 }, competitions: [{ competitors: [
  { homeAway: 'home', team: { id: '22', displayName: 'Portland Trail Blazers', abbreviation: 'POR', logo: 'https://a.espncdn.com/i/teamlogos/nba/500/scoreboard/por.png' } },
  { homeAway: 'away', team: { id: '134478', displayName: 'London Lions', abbreviation: 'LON' } }
] }] }, { id: '401898392', date: '2026-10-08T23:00Z', name: 'Boston Celtics at Cleveland Cavaliers', competitions: [{ competitors: [
  { homeAway: 'home', team: { id: '5', displayName: 'Cleveland Cavaliers', abbreviation: 'CLE', logo: 'https://a.espncdn.com/i/teamlogos/nba/500/scoreboard/cle.png' } },
  { homeAway: 'away', team: { id: '2', displayName: 'Boston Celtics', abbreviation: 'BOS', logo: 'https://a.espncdn.com/i/teamlogos/nba/500/scoreboard/bos.png' } }
] }] }] };
test("NBA teams carry NBA.com's primary logos (the Celtics' Lucky, not ESPN's shamrock); a guest club its own (the kit's), marked a guest, never a guessed NBA file", () => {
  const [lon, bos] = parseScoreboard(lions, 'nba');
  assert.equal(lon.stage.key, 'pre');
  assert.match(lon.away.logo, /upload\.wikimedia\.org\/.*London_Lions_logo/);
  assert.equal(lon.away.guest, true);
  assert.equal(lon.home.guest, undefined);
  assert.equal(lon.away.en ?? lon.away.name, 'London Lions');
  assert.equal(lon.home.logo, 'https://cdn.nba.com/logos/nba/1610612757/primary/L/logo.svg');
  assert.equal(bos.away.logo, 'https://cdn.nba.com/logos/nba/1610612738/primary/L/logo.svg');
  // A standings row and a team page the same way.
  const [row] = parseStandings({ standings: { entries: [{ team: { id: '2', displayName: 'Boston Celtics', logos: [{ href: 'https://a.espncdn.com/i/teamlogos/nba/500/bos.png' }] }, stats: [] }] } }, 'nba')[0].rows;
  assert.match(row.logo, /cdn\.nba\.com\/logos\/nba\/1610612738\//);
});

test('a match summary: box score, players, plays, rosters', () => {
  const s = parseSummary(fx('mlb-summary'), 'mlb');
  assert.ok(s.home && s.away);
  assert.equal(s.status.state, 'post');
  assert.ok(s.teamStats.length > 10);
  assert.ok(s.players[0].tables[0].rows.length > 5);
  assert.ok(s.plays.length > 0);
  // Each player's face in the box score (live too), and each play's period by number and half.
  assert.match(s.players[0].tables[0].rows[0].headshot, /headshots\/mlb\/players\/full\/\d+\.png/);
  assert.ok(s.plays[0].periodNum >= 1 && /top|bottom/i.test(s.plays[0].periodType));
  assert.ok(s.winProb.length > 10);
  const e = parseSummary(fx('epl-summary'), 'epl');
  assert.ok(e.teamStats.some(x => x.key === 'possessionPct'));
  assert.equal(e.rosters.length, 2);
  assert.ok(e.rosters[0].players.some(p => p.starter));
  assert.ok(e.keyEvents.length > 0);
});

test('standings: soccer table and baseball leagues', () => {
  const epl = parseStandings(fx('epl-standings'));
  assert.equal(epl.length, 1);
  assert.equal(epl[0].rows.length, 20);
  assert.ok(epl[0].rows[0].stats.P);
  const mlb = parseStandings(fx('mlb-standings'));
  assert.equal(mlb.length, 2);
  assert.ok(mlb[0].rows[0].stats.PCT);
});

test('team, schedule, roster and player', () => {
  const t = parseTeam(fx('mlb-team'));
  assert.ok(t.name && t.record && t.logo);
  const sched = parseSchedule(fx('mlb-team-schedule'), 'mlb');
  assert.ok(sched.length > 0 && sched[0].home);
  const r = parseRoster(fx('mlb-roster'));
  assert.ok(r.length >= 3 && r[0].players.length > 3);
  const a = parseAthlete(fx('mlb-athlete'));
  assert.equal(a.name, 'Aaron Judge');
  assert.ok(a.stats.list.length > 0);
});

test('a season calendar: game days or days off', () => {
  const white = parseCalendar({ leagues: [{ calendarIsWhitelist: true, calendar: ['2026-10-03T07:00Z', '2026-10-04T07:00Z'] }] });
  assert.deepEqual(white.days, ['20261003', '20261004']);
  const black = parseCalendar({ leagues: [{ calendarIsWhitelist: false, calendarStartDate: '2026-09-28T07:00Z', calendarEndDate: '2026-10-02T06:59Z', calendar: ['2026-09-29T07:00Z'] }] });
  assert.deepEqual(black.days, ['20260928', '20260930', '20261001']);
  assert.equal(parseCalendar({ leagues: [{}] }), null);
});

test('a race weekend is over once its last session has had its time, and counts on its next session', async () => {
  const { settleField } = await import('../public/lib/espn.mjs');
  const h = 3_600_000;
  const now = Date.parse('2026-09-28T04:00:00Z');
  const s = (name, start, state) => ({ name, start, status: { state } });
  const old = { kind: 'field', start: '2026-09-25T08:00:00Z', end: '2026-09-26T13:00:00Z', status: { state: 'in' }, sessions: [s('FP1', '2026-09-25T08:00:00Z', 'post'), s('Race', '2026-09-26T11:00:00Z', 'in')] };
  assert.equal(settleField(old, now).status.state, 'post');
  const next = { kind: 'field', start: '2026-10-09T02:30:00Z', status: { state: 'pre' }, sessions: [s('FP1', '2026-10-09T02:30:00Z', 'pre'), s('Race', '2026-10-11T05:00:00Z', 'pre')] };
  const n = settleField(next, Date.parse('2026-10-10T00:00:00Z'));
  assert.equal(n.at, '2026-10-11T05:00:00Z');
  assert.equal(n.session, 'Race');
  assert.equal(n.status.state, 'pre');
  assert.equal(settleField(next, now - h).at, '2026-10-09T02:30:00Z');
});

test('a missing logo falls back to ESPN\'s CDN', async () => {
  const { fallbackLogo } = await import('../public/lib/espn.mjs');
  assert.match(fallbackLogo('f1', { id: '5503', athlete: true }), /headshots\/rpm\/players\/full\/5503\.png$/);
  assert.equal(fallbackLogo('f1', { id: '1', logo: 'x' }), 'x');
  assert.equal(fallbackLogo('epl', { id: '359', name: 'Nobody FC' }), 'https://a.espncdn.com/i/teamlogos/soccer/500/359.png');
  assert.match(fallbackLogo('nba', { id: '134478', name: 'London Lions', abbr: 'LON' }), /London_Lions_logo/);
  assert.equal(fallbackLogo('nba', { id: '134479', name: 'Somebody Else', abbr: 'SOM' }), null);
  assert.equal(fallbackLogo('mlb', { id: '-1', name: 'TBD', abbr: 'TBD' }), null);
  assert.equal(fallbackLogo('ucl', { id: '-2', name: 'TBD' }), null);
});

test('CPBL from the proxy\'s month lists', async () => {
  const { parseAsia } = await import('../public/lib/espn.mjs');
  const games = [
    { id: 'cpbl-2026-255', start: '2026-09-30T10:35:00.000Z', home: { en: 'Fubon Guardians', zh: '富邦悍將' }, away: { en: 'Uni-President Lions', zh: '統一7-ELEVEn獅' }, homeScore: 3, awayScore: 5, state: 'post', venue: '新莊' },
    { id: 'cpbl-2026-14', start: '2026-04-04T09:05:00.000Z', home: { en: 'CTBC Brothers', zh: '中信兄弟' }, away: { en: 'Rakuten Monkeys', zh: '樂天桃猿' }, homeScore: null, awayScore: null, state: 'void', venue: '' }
  ];
  const [done, off] = parseAsia(games, 'cpbl', 'zh');
  assert.equal(done.home.name, '富邦悍將');
  assert.equal(done.away.winner, true);
  assert.equal(done.status.state, 'post');
  assert.ok(done.home.logo);
  assert.equal(off.status.void, true);
  assert.equal(done.home.en, 'Fubon Guardians');
});

test('F1 headshots: the racing ones (this season), not the 2021 F1 set', async () => {
  const { freshHeadshot } = await import('../public/lib/espn.mjs');
  assert.equal(freshHeadshot('https://a.espncdn.com/i/headshots/f1/players/full/5579.png'), 'https://a.espncdn.com/i/headshots/rpm/players/full/5579.png');
  assert.equal(freshHeadshot('https://a.espncdn.com/i/headshots/mlb/players/full/33192.png'), 'https://a.espncdn.com/i/headshots/mlb/players/full/33192.png');
  assert.equal(freshHeadshot(null), null);
  assert.equal(parseAthlete({ athlete: { id: 5579, displayName: 'Lando Norris', headshot: { href: 'https://a.espncdn.com/i/headshots/f1/players/full/5579.png' } } }).headshot, 'https://a.espncdn.com/i/headshots/rpm/players/full/5579.png');
});

test('a player overview: the latest note, awards, the last games (no news)', async () => {
  const { parseOverview, usDate } = await import('../public/lib/espn.mjs');
  assert.equal(usDate('Tue Sep 29 07:02:00 PDT 2026'), '2026-09-29T14:02:00.000Z');
  assert.equal(usDate('soon'), '');
  const ov = parseOverview({
    rotowire: { headline: 'Judge (calf) out', story: 'Moderate strain.', published: 'Tue Sep 29 07:02:00 PDT 2026' },
    awards: [{ name: 'MVP', displayCount: '3x', seasons: ['2025', '2024', '2022'] }],
    gameLog: {
      statistics: [{ displayName: 'Batting', labels: ['AB', 'H', 'HR', 'AB', 'H', 'HR'], events: [{ eventId: '1', stats: ['4', '1', '1', '0', '0', '0'] }, { eventId: 'gone', stats: [] }] }],
      events: { 1: { gameDate: '2026-09-11T23:05:00Z', atVs: '@', score: '6-4', gameResult: 'W', opponent: { id: 21, displayName: 'New York Mets', abbreviation: 'NYM', logo: 'x.png' } } }
    },
    news: [{ headline: 'A story', links: { web: { href: 'https://espn.com/s' } }, images: [{ url: 'p.jpg' }], published: '2026-09-29T00:00:00Z' }, { headline: 'No page' }]
  });
  assert.deepEqual(ov.note, { headline: 'Judge (calf) out', story: 'Moderate strain.', date: '2026-09-29T14:02:00.000Z' });
  assert.deepEqual(ov.awards, [{ name: 'MVP', count: '3x', seasons: ['2025', '2024', '2022'] }]);
  assert.deepEqual(ov.log.labels, ['AB', 'H', 'HR']);
  assert.equal(ov.log.games.length, 1);
  assert.deepEqual(ov.log.games[0], { id: '1', date: '2026-09-11T23:05:00Z', at: '@', league: '', leagueName: '', team: { id: '', abbr: '', logo: null }, home: null, opp: { id: '21', name: 'New York Mets', abbr: 'NYM', logo: 'x.png' }, result: 'W', score: '6-4', stats: ['4', '1', '1'] });
  assert.equal(ov.news, undefined);
  assert.equal(parseOverview({}).log, null);
});

test("a cup's calendar is its stages: read by month pages", async () => {
  const { parseCalendar, monthsBetween } = await import('../public/lib/espn.mjs');
  const cup = { leagues: [{ calendar: [{ label: 'UEFA Europa League', startDate: '2026-07-01T04:00Z', entries: [{ label: 'League Phase', value: '1', startDate: '2026-08-29T07:00Z', endDate: '2027-01-30T07:59Z' }] }] }] };
  assert.deepEqual(parseCalendar(cup), { months: true });
  assert.deepEqual(monthsBetween(Date.parse('2026-09-15T00:00:00Z'), Date.parse('2026-11-02T00:00:00Z')), ['202609', '202610', '202611']);
  assert.deepEqual(monthsBetween(Date.parse('2026-12-20T00:00:00Z'), Date.parse('2027-01-05T00:00:00Z')), ['202612', '202701']);
});

test("soccer's head-to-head (the last meetings) is no series: each side's wins and the draws", () => {
  const s = parseSummary(fx('epl-summary'), 'epl');
  assert.deepEqual(s.series[0].h2h, { n: 5, wins: { 349: 1, 364: 4 }, draws: 0 });
  assert.equal(s.series[0].summary, '');
});

test("a table in its playoff seeds' order, whatever order ESPN lists it in", () => {
  const raw = fx('mlb-standings');
  // ESPN's MLB list puts the first seed last: the same here.
  for (const c of raw.children) c.standings.entries.push(c.standings.entries.shift());
  const seedOf = r => Number(raw.children.flatMap(c => c.standings.entries).find(en => String(en.team.id) === r.id).stats.find(x => x.name === 'playoffSeed').value);
  for (const g of parseStandings(raw, 'mlb')) assert.deepEqual(g.rows.map(seedOf), [...g.rows.map(seedOf)].sort((a, b) => a - b));
});

test("a team schedule's game takes the newest state read live, never an older one", async () => {
  const { freshGame, noteLatest } = await import('../public/lib/espn.mjs');
  const side = (id, score, winner = false) => ({ id, name: id, score, winner });
  const sched = { id: '401918010', league: 'nba', kind: 'match', start: '2026-10-04T23:00Z', status: { state: 'in' }, away: side('9', '80'), home: side('12', '90') };
  assert.equal(freshGame(sched), sched, 'nothing read live: as it is');
  noteLatest([{ ...sched, status: { state: 'post', completed: true }, away: side('9', '96'), home: side('12', '111', true) }]);
  const f = freshGame(sched);
  assert.equal(f.status.state, 'post');
  assert.equal(f.home.score, '111');
  assert.equal(f.home.winner, true);
  // An older live copy (still on) never takes a game back from over.
  noteLatest([{ ...sched, status: { state: 'in' } }]);
  assert.equal(freshGame({ ...sched, status: { state: 'post' } }).status.state, 'post');
});

test("a game's injuries take in each team's roster: everyone out, never only the game page's list", async () => {
  const { parseRosterInjuries, mergeInjuries } = await import('../public/lib/espn.mjs');
  // The 76ers on 2026-10-05: the game page listed five, the roster eight (LeBron James, Joel Embiid, Tacko Fall too).
  const roster = parseRosterInjuries(fx('nba-roster-injuries'));
  assert.ok(roster.some(x => x.name === 'LeBron James' && x.status === 'Day-To-Day' && x.id === '1966'));
  const game = [{ team: '20', list: [{ id: '4278053', name: 'Tyrese Maxey', status: 'Day-To-Day' }] }];
  const merged = mergeInjuries(game, { 20: roster, 18: [] });
  const phi = merged.find(t => t.team === '20');
  assert.equal(phi.list[0].name, 'Tyrese Maxey');
  assert.equal(phi.list.filter(x => x.name === 'Tyrese Maxey').length, 1);
  assert.equal(phi.list.length, roster.length);
  assert.ok(phi.list.some(x => x.name === 'LeBron James'));
  assert.deepEqual(game[0].list.length, 1);
});

test("a player's latest injury report: status, what, when back, ESPN's word", () => {
  const a = parseAthlete({ athlete: { id: 3975, displayName: 'Stephen Curry', injuries: [{ status: 'Day-To-Day', date: '2026-10-07T04:47:00.000+00:00', longComment: 'Curry will be limited to roughly 20 minutes.', details: { type: 'Rest', location: 'Other', returnDate: '2026-10-10T00:00:00.000+00:00' } }] } });
  assert.deepEqual(a.injury, { status: 'Day-To-Day', date: '2026-10-07T04:47:00.000+00:00', what: 'Rest', back: '2026-10-10T00:00:00.000+00:00', comment: 'Curry will be limited to roughly 20 minutes.' });
  assert.equal(parseAthlete({ athlete: { id: 1 } }).injury, null);
});

test("過程's whole game: every play kept (not the last 80)", async () => {
  const { readFileSync } = await import('node:fs');
  const load = f => JSON.parse(readFileSync(new URL(`./fixtures/${f}`, import.meta.url), 'utf8'));
  const nba = load('nba-summary-feed.json');
  assert.equal(parseSummary(nba, 'nba').feed.length, (nba.plays || []).length);
});

test("a player's last games: each one's competition, the score from their side", async () => {
  const { parseGameLog, leagueByName } = await import('../public/lib/espn.mjs');
  assert.equal(leagueByName('English Premier League'), 'epl');
  assert.equal(leagueByName('UEFA Nations League'), 'nationsleague');
  assert.equal(leagueByName('English FA Cup'), 'facup');
  // Another country's Premier League isn't England's.
  assert.equal(leagueByName('Russian Premier League'), '');
  // As the mirror keeps it: no links (the slug), only the competition's name.
  const log = parseGameLog({
    statistics: [{ labels: ['APP', 'G'], events: [{ eventId: '401861073', stats: ['Started', '0'] }, { eventId: '401800001', stats: ['Started', '2'] }] }],
    events: {
      401861073: { gameDate: '2026-10-04T18:45:00.000+00:00', atVs: '@', score: '2-1', homeTeamId: '482', awayTeamId: '464', homeTeamScore: '2', awayTeamScore: '1', gameResult: 'L', leagueName: 'UEFA Nations League', team: { id: '464', abbreviation: 'NOR' }, opponent: { id: '482', displayName: 'Portugal', abbreviation: 'POR' } },
      401800001: { gameDate: '2026-09-20T14:00:00.000+00:00', atVs: 'vs', score: '3-0', homeTeamId: '382', awayTeamId: '359', homeTeamScore: '3', awayTeamScore: '0', gameResult: 'W', links: [{ href: 'sportscenter://x-callback-url/showGame?sportName=soccer&leagueAbbrev=eng.1&gameId=401800001' }], team: { id: '382', abbreviation: 'MNC' }, opponent: { id: '359', displayName: 'Arsenal', abbreviation: 'ARS' } }
    }
  });
  assert.deepEqual(log.games.map(g => [g.league, g.score, g.home]), [['nationsleague', '1-2', false], ['epl', '3-0', true]]);
});

test('settleSeries: the nightly copy of the days to come, built on with the games played since', async () => {
  const { settleSeries } = await import('../public/lib/espn.mjs');
  const g = (id, home, away, note, state, wins, completed = false) => ({ id, league: 'mlb', kind: 'match', start: '2026-10-08T00:00Z', note, status: { state }, home: { id: home }, away: { id: away }, round: { key: 'QTR' }, stage: { round: { zh: note, en: note } }, series: { completed, games: 5, wins } });
  const out = settleSeries([
    // Played tonight (the live read): one series won, one now 2-1.
    g('1', 'NYY', 'TB', 'ALDS - Game 3', 'post', { TB: 3, NYY: 0 }, true),
    g('2', 'CHW', 'CLE', 'ALDS - Game 3', 'post', { CHW: 2, CLE: 1 }),
    // The nightly copy, from before them.
    g('3', 'NYY', 'TB', 'ALDS - Game 4 If Necessary', 'pre', { TB: 2, NYY: 0 }),
    g('4', 'CHW', 'CLE', 'ALDS - Game 4 If Necessary', 'pre', { CHW: 2, CLE: 0 }),
    g('5', 'CLE', 'CHW', 'ALDS - Game 5 If Necessary', 'pre', { CHW: 2, CLE: 0 })
  ]);
  assert.deepEqual(out.filter(e => e.status.state === 'pre').map(e => [e.id, e.note, e.series.wins]), [
    ['4', 'ALDS - Game 4', { CHW: 2, CLE: 1 }],
    ['5', 'ALDS - Game 5 If Necessary', { CHW: 2, CLE: 1 }]
  ]);
  assert.equal(out.find(e => e.id === '4').stage.round.en, 'ALDS - Game 4');
});

test("a game ESPN has dated but not timed: Taiwan's next morning, its time 待定", async () => {
  const { startOf } = await import('../public/lib/espn.mjs');
  assert.deepEqual(startOf('2026-10-11T04:00Z', { timeValid: false }), { start: '2026-10-12T00:00:00.000Z', timeTbd: true });
  assert.deepEqual(startOf('2026-10-09T00:00Z', { timeValid: true }), { start: '2026-10-09T00:00Z' });
  assert.deepEqual(startOf('2026-10-11T19:00Z', { timeValid: false }), { start: '2026-10-11T19:00Z', timeTbd: true });
});

test("A baseball pair's season series: never the preseason; the playoff once it's begun, the regular season before", () => {
  const ev = done => ({ id: '1', date: '2026-10-11T00:00Z', statusType: { completed: done }, competitors: [] });
  const list = (playoffDone) => [
    { type: 'preseason', summary: 'Series tied 1-1', events: [ev(true), ev(true)] },
    { type: 'season', summary: 'MIL wins series 4-3', events: [ev(true)] },
    { type: 'playoff', summary: playoffDone ? 'LAD leads series 1-0' : 'Series starts 10/11', events: [ev(playoffDone), ev(false)] }
  ];
  const before = parseSummary({ ...fx('mlb-summary'), seasonseries: list(false) }, 'mlb');
  assert.equal(before.series[0].summary, 'MIL wins series 4-3');
  assert.equal(before.series[0].kind, 'season');
  assert.ok(!before.series.some(s => s.summary === 'Series tied 1-1'));
  // A playoff game: its playoff series; a regular-season game its season's, the playoff on or not (Jay, 2026-10-21).
  const base = fx('mlb-summary');
  const during = parseSummary({ ...base, header: { ...base.header, season: { ...base.header.season, type: 3 } }, seasonseries: list(true) }, 'mlb');
  assert.equal(during.series[0].kind, 'playoff');
  assert.equal(parseSummary({ ...base, seasonseries: list(true) }, 'mlb').series[0].kind, 'season');
});

test("byMlbPostseason: one series' days from different copies (G4 待定, G5 timed, G6 待定) all take MLB's one list; a finished series' game goes", async () => {
  const { byMlbPostseason } = await import('../public/lib/espn.mjs');
  const k = await import('#kit/postseason.mjs');
  const { readFile } = await import('node:fs/promises');
  const list = k.mlbPostseason(JSON.parse(await readFile(new URL('./fixtures/mlb-postseason-2026-10-10.json', import.meta.url))));
  const team = en => (en ? { en, name: en, id: en } : { en: 'TBD', name: 'TBD', abbr: 'TBD', id: '-1' });
  const g = (id, note, start, home, away, extra = {}) => ({ id, league: 'mlb', kind: 'match', note, start, status: { state: 'pre' }, home: team(home), away: team(away), round: { key: 'X' }, stage: { round: { zh: note, en: note } }, ...extra });
  const tbd = { timeTbd: true };
  const out = byMlbPostseason(
    [
      g('1', 'ALCS - Game 4', '2026-10-17T00:00:00.000Z', null, 'Tampa Bay Rays', tbd),
      g('2', 'ALCS - Game 5 If Necessary', '2026-10-18T00:00Z', null, 'Tampa Bay Rays'),
      g('3', 'ALCS - Game 6 If Necessary', '2026-10-20T00:00:00.000Z', 'Tampa Bay Rays', null, tbd),
      // ALDS 'A' (Rays over Yankees) is over: its Game 5 won't be played.
      g('4', 'ALDS - Game 5 If Necessary', '2026-10-10T00:00Z', 'Tampa Bay Rays', 'New York Yankees'),
      // ALDS 'B' is 2-2: its Game 5 is sure.
      g('5', 'ALDS - Game 5 If Necessary', '2026-10-11T00:00Z', 'Cleveland Guardians', 'Chicago White Sox'),
      // The World Series isn't timed: still 待定, on MLB's day at 08:00 here.
      g('6', 'World Series - Game 1', '2026-10-24T00:00:00.000Z', null, null, tbd),
      // Over or another league: as it was.
      { ...g('7', 'ALDS - Game 4', '2026-10-09T00:00Z', 'Chicago White Sox', 'Cleveland Guardians'), status: { state: 'post' } },
      { id: '8', league: 'nba', note: 'Game 1', status: { state: 'pre' } }
    ],
    { from: '2026-10-09', list }
  );
  const by = Object.fromEntries(out.map(e => [e.id, e]));
  assert.equal(by['4'], undefined);
  assert.deepEqual(['1', '2', '3'].map(i => [by[i].start, Boolean(by[i].timeTbd), by[i].note]), [
    ['2026-10-16T22:00:00Z', false, 'ALCS - Game 4'],
    // If Necessary: 待定 until the game before is over (MLB's hour for it is a placeholder), on MLB's day.
    ['2026-10-18T00:00:00.000Z', true, 'ALCS - Game 5 If Necessary'],
    ['2026-10-20T00:00:00.000Z', true, 'ALCS - Game 6 If Necessary']
  ]);
  assert.equal(by['5'].note, 'ALDS - Game 5');
  assert.equal(by['5'].stage.round.zh, '美聯分區系列賽 G5');
  assert.deepEqual([by['6'].start, by['6'].timeTbd], ['2026-10-24T00:00:00.000Z', true]);
  assert.equal(by['7'].note, 'ALDS - Game 4');
  assert.ok(by['8']);
});

test("settleSeries: a series won puts its winner in the next round's placeholder (ESPN's CLE/CHW for hours)", async () => {
  const { settleSeries } = await import('../public/lib/espn.mjs');
  const cle = { id: '5', abbr: 'CLE', name: 'Cleveland Guardians', logo: 'cle.png', score: '4', winner: true, homeAway: 'home' };
  const chw = { id: '4', abbr: 'CHW', name: 'Chicago White Sox', score: '1', homeAway: 'away' };
  const done = { id: '9', league: 'mlb', kind: 'match', start: '2026-10-11T00:00Z', note: 'ALDS - Game 5', status: { state: 'post' }, home: cle, away: chw, round: { key: 'QTR' }, series: { completed: true, games: 5, wins: { 5: 3, 4: 2 } } };
  const next = { id: '10', league: 'mlb', kind: 'match', start: '2026-10-12T00:00Z', note: 'ALCS - Game 1', status: { state: 'pre' }, home: { id: '30', abbr: 'TB', name: 'Tampa Bay Rays', homeAway: 'home' }, away: { id: '-2', abbr: 'CLE/CHW', name: 'CLE/CHW', homeAway: 'away' }, round: { key: 'SEMI' } };
  const out = settleSeries([done, next]);
  const g1 = out.find(e => e.id === '10');
  assert.equal(g1.away.id, '5');
  assert.equal(g1.away.name, 'Cleveland Guardians');
  assert.equal(g1.away.homeAway, 'away');
  assert.equal(g1.away.score, '');
  assert.equal(g1.away.winner, false);
  assert.equal(g1.home.abbr, 'TB');
  // Another day read later in the session (the ALCS's Game 2): the same.
  assert.equal(settleSeries([{ ...next, id: '11' }])[0].away.id, '5');
});

test("a player's game log: this season's own (its preseason too, marked), newest first; ESPN's season by its year", async () => {
  const { parseSeasonLog, logSeason } = await import('../public/lib/espn.mjs');
  const ev = (id, date, opp) => ({ id, gameDate: date, atVs: '@', opponent: { id: '9', displayName: opp, abbreviation: opp }, team: { id: '13', abbreviation: 'LAL' }, homeTeamId: '9', awayTeamId: '13', homeTeamScore: '114', awayTeamScore: '108', gameResult: 'L', links: [] });
  const log = parseSeasonLog({
    labels: ['MIN', 'PTS'],
    events: { 1: ev('1', '2026-10-08T23:30:00Z', 'BKN'), 2: ev('2', '2026-10-10T02:00:00Z', 'GS') },
    seasonTypes: [{ displayName: '2026-27 Preseason', categories: [{ displayName: 'Preseason', events: [{ eventId: '1', stats: ['18', '10'] }, { eventId: '2', stats: ['22', '14'] }] }] }]
  });
  assert.deepEqual(log.games.map(g => [g.opp.abbr, g.pre, g.score]), [['GS', true, '108-114'], ['BKN', true, '108-114']]);
  assert.equal(logSeason('nba', Date.parse('2026-10-11T00:00Z')), 2027);
  assert.equal(logSeason('nba', Date.parse('2027-03-01T00:00Z')), 2027);
  assert.equal(logSeason('mlb', Date.parse('2026-10-11T00:00Z')), 2026);
  assert.equal(logSeason('epl'), null);
});

test("on air: under way, or its start come with ESPN still saying it's to come (an NBA tip-off minutes after the hour)", async () => {
  const { onAir } = await import('../public/lib/espn.mjs');
  const now = Date.parse('2026-10-11T10:03:00Z');
  const g = (state, start) => ({ status: { state }, start });
  assert.equal(onAir(g('pre', '2026-10-11T10:00:00Z'), now), true);
  assert.equal(onAir(g('pre', '2026-10-11T10:30:00Z'), now), false);
  assert.equal(onAir(g('in', '2026-10-11T08:00:00Z'), now), true);
  assert.equal(onAir(g('pre', '2026-10-11T06:00:00Z'), now), false);
  assert.equal(onAir({ ...g('pre', '2026-10-11T10:00:00Z'), status: { state: 'pre', void: true } }, now), false);
});

import { statName, statsTitle } from '../public/lib/statnames.mjs';
test("a stat's name by its sport, else by ESPN's long name (TACKL is Tackles, 搶斷); an unknown one as ESPN wrote it", () => {
  assert.equal(statName('TACKL', 'zh', { sport: 'soccer', long: 'Tackles' }), '搶斷');
  assert.equal(statName('SV', 'zh', { sport: 'soccer', long: 'Saves' }), '撲救');
  assert.equal(statName('SV', 'zh', { sport: 'baseball', long: 'Saves' }), '救援成功');
  assert.equal(statName('FG', 'zh', { sport: 'basketball' }), '投籃');
  assert.equal(statName('PTS', 'zh', { sport: 'basketball' }), '得分');
  assert.equal(statName('PTS', 'zh'), '積分');
  assert.equal(statName('XYZ', 'zh', { long: 'Something new' }), 'XYZ');
  assert.equal(statName('TACKL', 'en', { long: 'Tackles' }), 'TACKL');
});

test("A basketball side's averages before tip-off: per game, the season ESPN names, by points", () => {
  const a = parseSeasonAverages(JSON.parse(readFileSync(new URL('./fixtures/espn-nba-athlete-stats.json', import.meta.url))));
  assert.deepEqual(a.labels, ['MIN', 'PTS', 'REB', 'AST']);
  assert.deepEqual(a.season, { name: '2025-26', type: 2 });
  assert.equal(a.rows.length, 3);
  assert.ok(a.rows.every(r => r.id && r.name && r.stats.every(v => /^\d+\.\d$/.test(v))));
  assert.ok(Number(a.rows[0].stats[1]) >= Number(a.rows[1].stats[1]));
  assert.equal(parseSeasonAverages({}), null);
});

test("statName: a pitcher's H, R and HR are the ones he gave up; ESPN's \"2026 Pitching\" in words", () => {
  assert.equal(statName('H', 'zh', { sport: 'baseball', pitching: true }), '被安打');
  assert.equal(statName('R', 'zh', { sport: 'baseball', pitching: true }), '失分');
  assert.equal(statName('HR', 'zh', { sport: 'baseball', pitching: true }), '被全壘打');
  assert.equal(statName('H', 'zh', { sport: 'baseball' }), '安打');
  assert.equal(statName('H', 'en', { sport: 'baseball', pitching: true }), 'H');
  assert.equal(statsTitle('2026 Pitching'), '2026 投球數據');
  assert.equal(statsTitle('2026 Batting'), '2026 打擊數據');
  assert.equal(statsTitle('2026 Pitching', 'en'), '2026 Pitching');
  // (A competition's numbers in Taiwan's words, never a machine's: Jay 11-17.)
  assert.equal(statsTitle('2026 UEFA Conference League Qualifying Stats'), '2026 歐協聯資格賽數據');
  assert.equal(statsTitle('2026-27 English Premier League Stats'), '2026-27 英超數據');
});

test('近況 is the five in the competition it is opened from: a cup game left out (Hull, Fulham 2026-10-17)', async () => {
  const { leagueForm, resultFor } = await import('../public/lib/espn.mjs');
  const g = (league, day, hs, as, home = '1', away = '2') => ({ league, start: `2026-09-${String(day).padStart(2, '0')}T14:00Z`, status: { state: 'post' }, home: { id: home, score: String(hs) }, away: { id: away, score: String(as) } });
  const games = [g('eng.1', 1, 1, 0), g('eng.1', 5, 0, 0), g('eng.league_cup', 8, 0, 1), g('eng.1', 12, 2, 2), g('eng.1', 19, 1, 2), g('eng.1', 25, 2, 2), g('eng.1', 30, 0, 0, '3', '4')];
  const form = leagueForm(games, '1', 'eng.1');
  assert.deepEqual(form.map(x => resultFor(x, '1')), ['W', 'D', 'D', 'L', 'D']);
  assert.equal(leagueForm(games, '1', 'eng.1', Date.parse('2026-09-20T00:00Z')).length, 4, 'only what came before the game');
  assert.equal(leagueForm(games, '1', 'eng.league_cup'), null, 'under three there: the caller’s every-competition form');
});

test("a game brought to 'over' takes the newest record too, so the table counts it", async () => {
  const { freshGame, noteLatest } = await import('../public/lib/espn.mjs');
  const { liveTable } = await import('../public/lib/title.mjs');
  // Liverpool at Brentford, 2026-10-17: held from while it was on (both 6 games in, records before it).
  const side = (id, score, record, winner = false) => ({ id, name: id, score, record, winner });
  const held = { id: '401879262', league: 'eng.1', kind: 'match', start: '2026-10-17T14:00Z', status: { state: 'in' }, away: side('364', '2', '2-3-1'), home: side('337', '1', '3-1-2') };
  noteLatest([{ ...held, status: { state: 'post', completed: true }, away: side('364', '2', '3-3-1', true), home: side('337', '1', '3-1-3') }]);
  const f = freshGame(held);
  assert.equal(f.status.state, 'post');
  assert.equal(f.away.record, '3-3-1');
  const row = (id, GP, P) => ({ id, stats: { GP: String(GP), W: '0', D: '0', L: '0', P: String(P), GD: '0', F: '0', A: '0' } });
  const table = liveTable([{ name: '', rows: [row('337', 6, 10), row('364', 6, 9)] }], [f], 'soccer');
  assert.equal(table.fresh, 1);
  assert.deepEqual(table[0].rows.map(r => [r.id, r.stats.GP, r.stats.P]), [['364', '7', '12'], ['337', '7', '10']]);
});

test("a new NBA season's numbers so far from the player's own log (preseason and games not played left out)", () => {
  const labels = ['MIN', 'FG', 'FG%', '3PT', '3P%', 'FT', 'FT%', 'REB', 'AST', 'BLK', 'STL', 'PF', 'TO', 'PTS'];
  const log = {
    labels,
    games: [
      { stats: ['31', '12-21', '57.1', '7-12', '58.3', '7-8', '87.5', '5', '3', '0', '5', '5', '3', '38'] },
      { stats: ['29', '6-15', '40.0', '2-6', '33.3', '4-4', '100', '7', '5', '1', '1', '2', '2', '18'] },
      { stats: ['DNP'] },
      { pre: true, stats: ['24', '2-10', '20.0', '1-7', '14.3', '0-0', '0', '6', '4', '0', '2', '1', '1', '5'] }
    ]
  };
  const now = logSeasonLine(log, 2027);
  assert.equal(now.name, '2026-27');
  assert.deepEqual(now.stats.list.map(x => [x.label, x.value]), [['PPG', '28.0'], ['RPG', '6.0'], ['APG', '4.0'], ['FG%', '50.0']]);
  assert.equal(now.row.cells.find(c => c.label === 'GP').value, '2');
  assert.equal(now.row.cells.find(c => c.label === '3P%').value, '50.0');
  assert.equal(logSeasonLine({ labels, games: [{ pre: true, stats: ['1', '0-1', '0', '0-0', '0', '0-0', '0', '0', '0', '0', '0', '0', '0', '0'] }] }, 2027), null);
});

// A season's first days: a 0-1 side under every 0-0 one, whatever ESPN's seeds say (Jay, 2026-10-21).
test('early standings sort by winning share, a team yet to play at .500', () => {
  const en = (id, seed, W, L) => ({ team: { id, displayName: id }, stats: [{ name: 'playoffSeed', value: seed }, { abbreviation: 'W', displayValue: String(W) }, { abbreviation: 'L', displayValue: String(L) }] });
  const g = parseStandings({ children: [{ name: 'East', standings: { entries: [en('A', 1, 1, 0), en('B', 2, 0, 1), en('C', 3, 0, 0), en('D', 4, 0, 0)] } }] }, 'nba');
  assert.deepEqual(g[0].rows.map(r => r.id), ['A', 'C', 'D', 'B']);
});

// A side's schedule as ESPN lists its regular season (made up): two wins, a loss, the NBA Cup's
// final (lost: on the list, not in the league's table) and a game still to come.
const cupSide = {
  requestedSeason: { type: 2 },
  events: [
    ['2026-11-07T01:00Z', 'standard', true, true],
    ['2026-12-05T01:00Z', 'standard', true, true],
    ['2026-12-12T01:00Z', 'commissioners-cup', true, false],
    ['2026-12-19T01:00Z', 'standard', true, false],
    ['2026-12-30T01:00Z', 'standard', false, false]
  ].map(([date, slug, completed, won], i) => ({ id: String(i), date, competitions: [{ type: { slug }, status: { type: { completed } }, competitors: [{ team: { id: '24' }, winner: won }, { team: { id: '9' }, winner: completed && !won }] }] }))
};
test("a side's tally counts what the league's table counts: never the NBA Cup's final", async () => {
  const { tallyOf, caughtUp } = await import('../public/lib/espn.mjs');
  assert.deepEqual(tallyOf(cupSide, '24'), { w: 2, l: 1, n: 3 });
  // (The table's own 2-1 stands; the final counted, it read 2-2.)
  assert.equal(caughtUp('2-1', tallyOf(cupSide, '24')), '2-1');
});
test("a side's kept schedule answers for a game it has over, never for one it hasn't", async () => {
  const { overIn } = await import('../public/lib/espn.mjs');
  assert.equal(overIn(cupSide, '3'), true);
  assert.equal(overIn(cupSide, 3), true);
  assert.equal(overIn(cupSide, '4'), false);
  assert.equal(overIn(cupSide, '99'), false);
  assert.equal(overIn(null, '3'), false);
});
test("a final is counted again from the schedules only while ESPN's table can still trail it", async () => {
  const { justOver, CATCH_UP_MS } = await import('../public/lib/espn.mjs');
  const start = Date.parse('2026-12-22T01:00Z');
  const game = { start: '2026-12-22T01:00Z', status: { state: 'post' } };
  assert.equal(justOver(game, start + 3 * 3_600_000), true);
  assert.equal(justOver(game, start + CATCH_UP_MS + 1), false);
  assert.equal(justOver({ ...game, status: { state: 'in' } }, start + 3_600_000), false);
});

test('caughtUp counts a record again when it trails the finished games', async () => {
  const { caughtUp } = await import('../public/lib/espn.mjs');
  assert.equal(caughtUp('0-0', { w: 1, l: 0, n: 1 }), '1-0');
  assert.equal(caughtUp('1-0', { w: 1, l: 0, n: 1 }), '1-0');
  assert.equal(caughtUp('1-0', null), '1-0');
  assert.equal(caughtUp('2-1-0', { w: 3, l: 1, n: 4 }), '2-1-0');
});
test('NBA early standings sort by record even with its PTS column', () => {
  const en = (id, seed, W, L) => ({ team: { id, displayName: id }, stats: [{ name: 'playoffSeed', value: seed }, { abbreviation: 'W', displayValue: String(W) }, { abbreviation: 'L', displayValue: String(L) }, { abbreviation: 'PTS', displayValue: '0' }] });
  const g = parseStandings({ children: [{ name: 'East', standings: { entries: [en('1', 1, 1, 0), en('2', 2, 0, 1), en('3', 3, 0, 0)] } }] }, 'nba');
  assert.deepEqual(g[0].rows.map(r => r.id), ['1', '3', '2']);
});

// MLB by division (2026's final AL: 光芒 98-64 first in the East, 洋基 4.5
// back; the West's 太空人 81-81 first there, never above 洋基 league-wide).
test('standings: MLB by division, each league seeded across its divisions', async () => {
  const { bySeed } = await import('../public/lib/playoffs.mjs');
  const { groupZh } = await import('../public/lib/statnames.mjs');
  const g = parseStandings(fx('mlb-standings-divisions'));
  assert.equal(g.length, 6);
  assert.deepEqual(g.map(x => x.parent), ['American League', 'American League', 'American League', 'National League', 'National League', 'National League']);
  const east = g.find(x => x.en === 'American League East');
  assert.deepEqual(east.rows.map(r => r.stats.W), ['98', '93', '87', '79', '79']);
  assert.deepEqual(east.rows.map(r => r.stats.GB), ['-', '4.5', '11', '18.5', '19']);
  assert.equal(g.find(x => x.en === 'American League West').rows[0].stats.W, '81');
  const al = bySeed(g)[0];
  assert.equal(al.rows.length, 15);
  assert.deepEqual(al.rows.slice(0, 6).map(r => r.seed), [1, 2, 3, 4, 5, 6]);
  assert.equal(al.rows[3].stats.W, '93');
  assert.equal(groupZh('American League East'), '美聯東區');
  assert.equal(groupZh('National League Central'), '國聯中區');
  // A league-wide table (no divisions): as it was.
  assert.equal(bySeed(parseStandings(fx('mlb-standings'))).length, 2);
});

test('standings: MLB playoff picture, seeds across the divisions', async () => {
  const { seedPicture } = await import('../public/lib/playoffs.mjs');
  const { picture, divisions } = seedPicture(parseStandings(fx('mlb-standings-divisions')), 'mlb', 'zh');
  assert.deepEqual(picture.map(g => g.name), ['美聯季後賽席次', '國聯季後賽席次']);
  const al = picture[0].rows;
  assert.equal(al.length, 9);
  // 光芒, 守護者, 太空人 lead their divisions; 洋基, 紅襪, 白襪 the wild cards.
  assert.deepEqual(al.slice(0, 6).map(r => r.note), ['分區第一', '分區第一', '分區第一', '外卡', '外卡', '外卡']);
  assert.deepEqual(al.slice(0, 6).map(r => r.stats.W), ['98', '85', '81', '93', '87', '84']);
  assert.deepEqual(al.slice(3).map(r => r.stats.GB), ['+9.5', '+3', '-', '4', '4.5', '5']);
  assert.equal(al[6].note, '');
  const east = divisions.find(g => g.en === 'American League East');
  assert.deepEqual(east.rows.map(r => r.note), ['分區第一', '外卡', '外卡', '', '']);
  assert.equal(seedPicture(parseStandings(fx('epl-standings')), 'epl').picture.length, 0);
});

test('a return date the report itself says there is none of: its own word instead', async () => {
  const { returnWord } = await import('../public/lib/espn.mjs');
  // ESPN's NBA report, 2026-10-27 (each with a return date filled in).
  assert.equal(returnWord('Knueppel (hamstring) is without a timetable for a return, Rod Boone of The Charlotte Observer reports.'), 'tbd');
  assert.equal(returnWord("Head coach Charles Lee said Monday that White (calf) remains without a timeline for a return."), 'tbd');
  assert.equal(returnWord("At this point in time, the team isn't ready to commit to a return date."), 'tbd');
  assert.equal(returnWord('Furphy was diagnosed with a torn right ACL on Monday and will miss the remainder of the season.'), 'season');
  assert.equal(returnWord('Veesaar was diagnosed with a torn right ACL and is expected to miss the 2026-27 season.'), 'season');
  assert.equal(returnWord('Hukporti has sustained a season-ending ruptured right Achilles tendon.'), 'season');
  // A date that stands.
  assert.equal(returnWord('Strawther (knee) was diagnosed with a left knee sprain Friday and will be re-evaluated in six weeks.'), '');
  assert.equal(returnWord("Boswell (knee) is out for Wednesday's season opener against the Nets."), '');
  assert.equal(returnWord("Beal (knee) will not be ready for the start of the regular season."), '');
  assert.equal(returnWord(), '');
});

test("an injury's report word kept through the game page's merge (its 回歸待定 is read from it)", async () => {
  const { mergeInjuries, returnWord } = await import('../public/lib/espn.mjs');
  const game = [{ team: '30', list: [{ id: '5', name: 'Kon Knueppel', status: 'Out', what: 'Hamstring', back: '2026-10-31' }] }];
  const report = { 30: [{ id: '5', name: 'Kon Knueppel', back: '2026-10-31', comment: 'Knueppel (hamstring) is without a timetable for a return.' }] };
  const x = mergeInjuries(game, report)[0].list[0];
  assert.equal(returnWord(x.comment), 'tbd');
});

// 近期交手 on a finished game's page: the meetings before it, never its own result (Jay 2026-11-01).
test('football head-to-head counts only the meetings before this game', () => {
  const side = (homeAway, id, score, winner) => ({ homeAway, winner, score, team: { id, abbreviation: id, displayName: id } });
  const ev = (id, date, h, a) => ({ id, date, status: 'post', statusType: { completed: true }, competitors: [side('home', 'COMO', String(h), h > a), side('away', 'VEN', String(a), a > h)] });
  const sm = parseSummary({ header: { id: '9', competitions: [{ id: '9', date: '2026-11-01T11:30Z', competitors: [] }] }, seasonseries: [{ type: 'head-to-head', events: [ev('9', '2026-11-01T11:30Z', 1, 0), ev('7', '2025-03-08T14:00Z', 1, 1), ev('6', '2024-03-03T15:15Z', 2, 1)] }] }, 'seriea');
  const s = sm.series[0];
  assert.deepEqual(s.h2h, { n: 2, wins: { COMO: 1 }, draws: 1 });
  assert.deepEqual(s.games.map(g => g.id), ['7', '6']);
});

// Carles Gil, 2026-11-03: ESPN's card names the MLS All-Stars as his team (a New England player).
test("a player listed with an all-star side: his club is the side of his newest games", async () => {
  const { parseAthlete, clubOfOverview, seasonNotAhead } = await import('../public/lib/espn.mjs');
  const a = parseAthlete({ athlete: { id: '152168', displayName: 'Carles Gil', team: { id: '9817', displayName: 'MLS All-Stars', isAllStar: true }, statsSummary: { displayName: '2027 MLS Stats', statistics: [] } } });
  assert.equal(a.allStar, true);
  assert.equal(parseAthlete({ athlete: { team: { id: '189', displayName: 'New England Revolution' } } }).allStar, false);
  const ov = { gameLog: { events: {
    a: { gameDate: '2026-07-24T00:00Z', team: { id: '9817', isAllStar: true } },
    b: { gameDate: '2026-10-29T00:00Z', team: { id: '189', isAllStar: false } },
    c: { gameDate: '2026-10-25T00:00Z', team: { id: '189', isAllStar: false } }
  } } };
  assert.equal(clubOfOverview(ov), '189');
  assert.equal(clubOfOverview({ gameLog: { events: { a: { gameDate: '2026-07-24T00:00Z', team: { id: '9817', isAllStar: true } } } } }), '');
  // A one-year season ahead of this one ("2027 MLS Stats" in November 2026): this year's.
  const nov = Date.parse('2026-11-03T02:00:00Z');
  assert.equal(seasonNotAhead('2027 MLS Stats', nov), '2026 MLS Stats');
  assert.equal(seasonNotAhead('2026 MLS Stats', nov), '2026 MLS Stats');
  assert.equal(seasonNotAhead('2026-27 Regular Season Stats', nov), '2026-27 Regular Season Stats');
  assert.equal(seasonNotAhead('2027-28 Regular Season Stats', nov), '2027-28 Regular Season Stats');
});

// Jay 2026-11-03: 曼聯 v 科芬特里城 read 1勝 0和局 1勝, the 2024 FA Cup semi's 3-3 (United through on penalties) counted a win.
test('football head-to-head counts a meeting by its score: level is a draw, even one a shootout settled', async () => {
  const { meetingResult } = await import('../public/lib/espn.mjs');
  const side = (homeAway, id, score, winner) => ({ homeAway, winner, score, team: { id, abbreviation: id, displayName: id } });
  const pens = { id: '700836', date: '2024-04-21T14:30:00Z', status: 'post', statusType: { completed: true, name: 'STATUS_FINAL_PEN' }, competitors: [side('home', '388', '3', false), side('away', '360', '3', true)] };
  const won = { id: '229171', date: '2007-09-26T19:00:00Z', status: 'post', statusType: { completed: true, name: 'STATUS_FULL_TIME' }, competitors: [side('home', '360', '0', false), side('away', '388', '2', true)] };
  assert.deepEqual(meetingResult(pens), { winner: null, pens: true, shootout: '360' });
  assert.deepEqual(meetingResult(won), { winner: '388', pens: false });
  const sm = parseSummary({ header: { id: '401879210', competitions: [{ id: '401879210', date: '2026-12-05T15:00Z', competitors: [] }] }, seasonseries: [{ type: 'head-to-head', events: [pens, won] }] }, 'eng.1');
  const s = sm.series[0];
  assert.deepEqual(s.h2h, { n: 2, wins: { 388: 1 }, draws: 1 });
  assert.deepEqual(s.games.map(g => [g.id, Boolean(g.pens)]), [['700836', true], ['229171', false]]);
});

test('football head-to-head is the last five meetings at most, the newest first', () => {
  const side = (homeAway, id, score) => ({ homeAway, score: String(score), team: { id, abbreviation: id, displayName: id } });
  const ev = (i, h, a) => ({ id: String(i), date: `20${10 + i}-03-01T15:00Z`, status: 'post', statusType: { completed: true }, competitors: [side('home', 'A', h), side('away', 'B', a)] });
  const events = [ev(1, 1, 0), ev(2, 1, 0), ev(3, 0, 0), ev(4, 0, 2), ev(5, 1, 1), ev(6, 3, 1), ev(7, 0, 1)];
  const sm = parseSummary({ header: { id: '99', competitions: [{ id: '99', date: '2026-12-05T15:00Z', competitors: [] }] }, seasonseries: [{ type: 'head-to-head', events }] }, 'eng.1');
  const s = sm.series[0];
  assert.deepEqual(s.games.map(g => g.id), ['7', '6', '5', '4', '3']);
  assert.deepEqual(s.h2h, { n: 5, wins: { B: 2, A: 1 }, draws: 2 });
});

test("the meetings card's bar: a piece a meeting, each side's from its end, the draws between", async () => {
  const { h2hPieces } = await import('../public/lib/meetings.mjs');
  assert.deepEqual(h2hPieces([['home', 0], ['away', 1]], 1, 2), [['draw', 1], ['away', 1]]);
  assert.deepEqual(h2hPieces([['home', 2], ['away', 2]], 1, 5), [['home', 1], ['home', 1], ['draw', 1], ['away', 1], ['away', 1]]);
  // No draws in the sport: the two sides' pieces meet in the middle.
  assert.deepEqual(h2hPieces([['away', 1], ['home', 3]], 0, 4).map(([c]) => c), ['away', 'home', 'home', 'home']);
  // A season's thirteen: one piece a kind, grown by its count.
  assert.deepEqual(h2hPieces([['away', 6], ['home', 7]], 0, 13), [['away', 6], ['home', 7]]);
});

test('a basketball game on now: each side\'s timeouts left from the summary (Jay 2026-11-05)', () => {
  const side = (id, homeAway, left) => ({ id, homeAway, team: { id, displayName: id }, score: '100', timeoutsRemaining: left });
  const s = parseSummary({ header: { competitions: [{ status: { type: { state: 'in' } }, competitors: [side('10', 'home', 1), side('16', 'away', 2)] }] } }, 'nba');
  assert.equal(s.home.timeouts, 1);
  assert.equal(s.away.timeouts, 2);
  // A feed without them: none, never a made-up number.
  const none = parseSummary({ header: { competitions: [{ competitors: [{ id: '1', homeAway: 'home', team: { id: '1' } }] }] } }, 'nba');
  assert.equal(none.home.timeouts, null);
});

test("a basketball game's scorebug: timeouts used and the fouls this period, 加罰 from ESPN's bonusState (Jay 2026-11-06)", () => {
  const side = (id, homeAway, fouls) => ({ id, homeAway, team: { id, displayName: id }, score: '90', timeoutsRemaining: 3, timeoutsUsed: 1, fouls });
  const s = parseSummary({ header: { competitions: [{ status: { type: { state: 'in' } }, competitors: [side('9', 'home', { teamFoulsCurrent: 5, bonusState: 'BONUS' }), side('14', 'away', { teamFoulsCurrent: 1, bonusState: 'NONE' })] }] } }, 'nba');
  assert.equal(s.home.timeoutsUsed, 1);
  assert.deepEqual(s.home.fouls, { now: 5, bonus: true });
  assert.deepEqual(s.away.fouls, { now: 1, bonus: false });
  const none = parseSummary({ header: { competitions: [{ competitors: [{ id: '1', homeAway: 'home', team: { id: '1' } }] }] } }, 'nba');
  assert.equal(none.home.fouls, null);
});

test("數據's team numbers in whole groups (an iPad's columns cut 籃板與傳導 in two, 2026-11-06)", async () => {
  const src = (await import('node:fs')).readFileSync(new URL('../public/sheets.js', import.meta.url), 'utf8');
  const fn = src.match(/export function statSets\(rows\) \{[\s\S]*?\n\}/)[0].replace('export ', '');
  const statSets = new Function(`${fn}; return statSets;`)();
  assert.deepEqual(statSets([{ group: 'A', k: 1 }, { group: 'A', k: 2 }, { group: 'B', k: 3 }, { k: 4 }]).map(s => [s.group, s.rows.length]), [['A', 2], ['B', 1], ['', 1]]);
  assert.match(src, /class: `sb-set\$\{group \? '' : ' loose'\}`/);
});

test('a season added up from a log of rates alone reads a dash, never 0.0 (ESPN\'s overview log has FG% but no 14-27)', () => {
  const labels = ['MIN', 'FG%', '3P%', 'FT%', 'REB', 'AST', 'BLK', 'STL', 'PF', 'TO', 'PTS'];
  const now = logSeasonLine({ labels, games: [{ stats: ['30', '50.0', '40.0', '80.0', '3', '4', '0', '1', '2', '2', '12'] }] }, 2027);
  const cell = k => now.row.cells.find(c => c.label === k).value;
  assert.equal(cell('FG%'), '–');
  assert.equal(cell('PTS'), '12.0');
  assert.equal(cell('BLK'), '0.0');
});
