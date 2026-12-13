import { test } from 'node:test';
import assert from 'node:assert/strict';
import { boxSeasonPage, parseLeagueLeaders, parseAthleteLeaders, parseTeamAthletes, teamFromLeague, statText, athletesUrls, ATHLETE_STATS, LEAGUE_TOP } from '../public/lib/leaders.mjs';

const a = (id, name) => ({ id, displayName: name, shortName: name.replace(/^(\w)\w+ /, '$1. '), headshot: { href: `${id}.png` } });

// ESPN's every-player list (statistics/byathlete), as the proxy trims it.
const page = (season, cats, rows) => ({
  requestedSeason: { year: 2026, displayName: season },
  categories: Object.entries(cats).map(([name, names]) => ({ name, names })),
  athletes: rows.map(([id, name, team, by]) => ({ athlete: { id, displayName: name, teamId: team }, categories: Object.entries(cats).map(([c, names]) => ({ name: c, values: names.map(k => by[c]?.[k] ?? null) })) }))
});
const NBA = { general: ['gamesPlayed', 'avgMinutes', 'doubleDouble', 'tripleDouble', 'rebounds', 'avgRebounds'], offensive: ['avgPoints', 'fieldGoalPct', 'fieldGoalsMade', 'threePointFieldGoalPct', 'threePointFieldGoalsMade', 'avgThreePointFieldGoalsMade', 'freeThrowPct', 'freeThrowsMade', 'avgFreeThrowsMade', 'avgAssists', 'points', 'assists'], defensive: ['avgSteals', 'avgBlocks'] };

test("basketball's leaders: far more than five stats, each ranked from every player's season, a rate only among those who qualify", () => {
  const d = parseAthleteLeaders(
    [
      page('2025-26', NBA, [
        ['1', 'Luka Doncic', '13', { general: { gamesPlayed: 64, avgMinutes: 35.8, doubleDouble: 34, avgRebounds: 7.7 }, offensive: { avgPoints: 33.48, fieldGoalPct: 47.56, fieldGoalsMade: 693, avgAssists: 8.3, freeThrowPct: 78, freeThrowsMade: 503 } }],
        ['2', 'Rudy Gobert', '16', { general: { gamesPlayed: 80, avgRebounds: 11.5 }, offensive: { avgPoints: 11, fieldGoalPct: 68.1, fieldGoalsMade: 400 } }],
        ['3', 'Ten Day', '1', { general: { gamesPlayed: 4, avgRebounds: 2 }, offensive: { avgPoints: 40, fieldGoalPct: 90, fieldGoalsMade: 9 } }]
      ])
    ],
    'basketball',
    'nba'
  );
  assert.ok(ATHLETE_STATS.basketball.length >= 12 && LEAGUE_TOP === 100);
  assert.deepEqual(d.season, { name: '2025-26' });
  const by = Object.fromEntries(d.stats.map(s => [s.zh, s.list.map(x => `${x.name} ${x.value}`)]));
  assert.deepEqual(by['得分'], ['L. Doncic 33.5', 'R. Gobert 11.0'], 'four games is too few');
  assert.deepEqual(by['投籃命中率'], ['R. Gobert 68.1%', 'L. Doncic 47.6%']);
  assert.deepEqual(by['雙十'], ['L. Doncic 34']);
  assert.equal(d.stats.find(s => s.zh === '得分').perGame, true);
  assert.match(d.stats[0].list[0].headshot, /headshots\/nba\/players\/full\/1\.png/);
  assert.equal(parseTeamAthletes([page('2025-26', NBA, [['1', 'Luka Doncic', '13', { general: { gamesPlayed: 64 }, offensive: { avgPoints: 33.48 } }], ['2', 'Rudy Gobert', '16', { general: { gamesPlayed: 80 }, offensive: { avgPoints: 11 } }]])], 'basketball', 'nba', '16').stats[0].list[0].name, 'R. Gobert');
  assert.match(athletesUrls('basketball', 'basketball/nba')[0], /common\/v3\/sports\/basketball\/nba\/statistics\/byathlete\?limit=1000&isqualified=false&seasontype=2$/);
});

test("baseball's: batters and pitchers from their two lists (.316, 1.80), a rate by plate appearances or innings, nobody's 0 no leader", () => {
  const MLB = { batting: ['gamesPlayed', 'atBats', 'walks', 'avg', 'homeRuns'], pitching: ['gamesPlayed', 'innings', 'ERA', 'saves'] };
  const bat = page('2026', MLB, [
    ['1', 'Yordan Alvarez', '18', { batting: { gamesPlayed: 162, atBats: 567, walks: 60, avg: 0.3157, homeRuns: 30 } }],
    ['2', 'Hot Callup', '18', { batting: { gamesPlayed: 20, atBats: 50, walks: 2, avg: 0.4, homeRuns: 5 } }]
  ]);
  const pit = page('2026', MLB, [
    ['3', 'Jacob Misiorowski', '8', { pitching: { gamesPlayed: 30, innings: 174.2, ERA: 1.8034, saves: 0 } }],
    ['4', 'Closer Guy', '8', { pitching: { gamesPlayed: 60, innings: 60.1, ERA: 1.2, saves: 35 } }]
  ]);
  const d = parseAthleteLeaders([bat, pit], 'baseball', 'mlb');
  const by = Object.fromEntries(d.stats.map(s => [s.zh, s.list.map(x => `${x.name} ${x.value}`)]));
  assert.deepEqual(by['打擊率'], ['Y. Alvarez .316']);
  assert.deepEqual(by['全壘打'], ['Y. Alvarez 30', 'H. Callup 5']);
  assert.deepEqual(by['防禦率'], ['J. Misiorowski 1.80'], 'a reliever has too few innings');
  assert.deepEqual(by['救援'], ['C. Guy 35']);
  assert.equal(athletesUrls('baseball', 'baseball/mlb').length, 2);
  assert.equal(statText('avg', 0.3), '.300');
});

test("football's scorers: the club from the player, the season by its years, the games played", () => {
  const raw = { season: { year: 2026, displayName: '2026-27 English Premier League' }, stats: [{ name: 'goalsLeaders', leaders: [{ value: 6, displayValue: 'Matches: 6, Goals: 6', athlete: { ...a('9', 'Erling Haaland'), team: { id: '382' } } }, { value: 4, displayValue: 'Matches: 6, Goals: 4', athlete: { ...a('8', 'Rayan Cherki'), team: { id: '382' } } }, { value: 4, displayValue: 'Matches: 5, Goals: 4', athlete: { ...a('7', 'Igor Thiago'), team: { id: '337' } } }] }] };
  const d = parseLeagueLeaders(raw, 'soccer');
  assert.deepEqual(d.season, { name: '2026-27' });
  assert.deepEqual(d.stats[0].list.map(x => [x.name, x.team, x.value, x.games]), [['E. Haaland', '382', '6', 6], ['R. Cherki', '382', '4', 6], ['I. Thiago', '337', '4', 5]]);
  assert.deepEqual(teamFromLeague(d, '382').stats[0].list.map(x => x.name), ['E. Haaland', 'R. Cherki']);
  assert.equal(teamFromLeague(d, '1'), null);
});

test("F1's leaders from the season's results: wins, podiums, poles, top tens, fastest laps, an average finish over enough races, each driver ESPN's", async () => {
  const { parseF1Leaders, F1_STATS, hasLeaders } = await import('../public/lib/leaders.mjs');
  const res = (round, rows) => ({ season: '2026', round, Results: rows.map(([driverId, givenName, familyName, positionText, grid, points, fl]) => ({ positionText, grid, points, laps: '50', FastestLap: { rank: fl ? '1' : '5' }, Driver: { driverId, givenName, familyName }, Constructor: { name: 'Mercedes' } })) });
  const pages = [{ MRData: { total: '6', RaceTable: { season: '2026', Races: [res('1', [['russell', 'George', 'Russell', '1', '3', '25', true], ['antonelli', 'Kimi', 'Antonelli', '2', '1', '18'], ['max', 'Max', 'Verstappen', 'R', '2', '0']]), res('2', [['antonelli', 'Kimi', 'Antonelli', '1', '1', '25', true], ['russell', 'George', 'Russell', '3', '2', '15'], ['max', 'Max', 'Verstappen', '2', '9', '18']])] } } }];
  const poles = { MRData: { RaceTable: { Races: [{ QualifyingResults: [{ Driver: { driverId: 'antonelli', givenName: 'Kimi', familyName: 'Antonelli' } }] }, { QualifyingResults: [{ Driver: { driverId: 'antonelli' } }] }] } } };
  const d = parseF1Leaders(pages, poles, [{ id: '5503', en: 'George Russell', athlete: true }]);
  const by = Object.fromEntries(d.stats.map(s => [s.key, s.list.map(x => `${x.name} ${x.value}`)]));
  assert.equal(by.pts, undefined, '排名 has the points');
  assert.deepEqual(by.grid, ['K. Antonelli 1.0', 'G. Russell 2.5', 'M. Verstappen 5.5']);
  assert.deepEqual(by.pod, ['G. Russell 2', 'K. Antonelli 2', 'M. Verstappen 1']);
  assert.deepEqual(by.pole, ['K. Antonelli 2']);
  assert.deepEqual(by.avg, ['K. Antonelli 1.5', 'G. Russell 2.0', 'M. Verstappen 2.0']);
  assert.deepEqual(by.gain, ['M. Verstappen 7', 'G. Russell 1']);
  assert.deepEqual(by.dnf, ['M. Verstappen 1']);
  assert.equal(d.stats.find(s => s.key === 'pod').list.find(x => x.full === 'George Russell').id, '5503');
  assert.equal(d.season.name, '2026');
  assert.ok(F1_STATS.length >= 8 && hasLeaders('racing', 'racing/f1') && !hasLeaders('racing', 'racing/irl'));
});

test("F1's teams by the same numbers (數據's 球隊, Jay 2026-11-06): every car of a team counted, every team in each list, level on the number", async () => {
  const { parseF1Leaders } = await import('../public/lib/leaders.mjs');
  const r = (driverId, team, positionText, grid, fl) => ({ positionText, grid, FastestLap: { rank: fl ? '1' : '5' }, Driver: { driverId, givenName: driverId, familyName: driverId }, Constructor: { constructorId: team.toLowerCase(), name: team } });
  const pages = [{ MRData: { RaceTable: { season: '2026', Races: [
    { round: '1', Results: [r('russell', 'Mercedes', '1', '3', true), r('antonelli', 'Mercedes', '2', '1'), r('norris', 'McLaren', '3', '2'), r('piastri', 'McLaren', 'R', '4')] },
    { round: '2', Results: [r('norris', 'McLaren', '1', '2', true), r('antonelli', 'Mercedes', '2', '1'), r('russell', 'Mercedes', '3', '3'), r('piastri', 'McLaren', '4', '4')] }
  ] } } }];
  const poles = { MRData: { RaceTable: { Races: [{ QualifyingResults: [{ Driver: { driverId: 'antonelli' }, Constructor: { constructorId: 'mercedes', name: 'Mercedes' } }] }, { QualifyingResults: [{ Driver: { driverId: 'antonelli' } }] }] } } };
  const d = parseF1Leaders(pages, poles, []);
  const by = Object.fromEntries(d.crews.stats.map(s => [s.key, s.list.map(x => `${x.rank} ${x.en} ${x.value}`)]));
  assert.deepEqual(by.wins, ['1 Mercedes 1', '1 McLaren 1']);
  assert.deepEqual(by.pod, ['1 Mercedes 4', '2 McLaren 2']);
  assert.deepEqual(by.pole, ['1 Mercedes 2', '2 McLaren 0'], "a pole without its team: the driver's");
  assert.deepEqual(by.dnf, ['1 McLaren 1', '2 Mercedes 0']);
  assert.equal(d.crews.stats.find(s => s.key === 'avg').low, true);
  assert.equal(d.stats.find(s => s.key === 'avg').low, true, "drivers' averages lower is better too (their bars)");
  assert.ok(d.crews.racing && d.crews.season.name === '2026');
});

test('a game to come: this season\'s roster with the numbers ESPN has (the team\'s, a newcomer\'s from the league, a rookie\'s dashes)', async () => {
  const { rosterAverages } = await import('../public/lib/espn.mjs');
  const avg = { season: { name: '2025-26', type: 2 }, labels: ['MIN', 'PTS', 'REB', 'AST'], rows: [
    { id: '1', name: 'L. James', full: 'LeBron James', stats: ['34.9', '24.4', '7.8', '8.2'] },
    { id: '9', name: 'D. Gone', full: 'Gone Player', stats: ['30.0', '20.0', '5.0', '5.0'] }
  ] };
  const people = [{ id: '1', name: 'LeBron James' }, { id: '2', name: 'New Comer', pos: 'G' }, { id: '3', name: 'Rook Ie' }];
  const out = rosterAverages(avg, people, new Map([['2', ['28.0', '15.5', '3.1', '4.0']]]));
  assert.deepEqual(out.rows.map(r => [r.name, r.stats[1]]), [['L. James', '24.4'], ['N. Comer', '15.5'], ['R. Ie', '–']]);
  assert.equal(out.season.name, '2025-26');
  // No roster read: the team's list as it was.
  assert.equal(rosterAverages(avg, [], new Map()), avg);
});

test("a new NBA season's first days: its leaders added up from its games' box scores (ESPN's list still last season's)", () => {
  const keys = ['minutes', 'points', 'fieldGoalsMade-fieldGoalsAttempted', 'threePointFieldGoalsMade-threePointFieldGoalsAttempted', 'freeThrowsMade-freeThrowsAttempted', 'rebounds', 'assists', 'turnovers', 'steals', 'blocks'];
  const game = (state, rows) => ({
    header: { competitions: [{ status: { type: { state } } }] },
    boxscore: { players: [{ team: { id: '2' }, statistics: [{ keys, athletes: rows.map(([id, name, stats, dnp]) => ({ athlete: { id, displayName: name, shortName: name }, stats, didNotPlay: Boolean(dnp) })) }] }] }
  });
  const pg = boxSeasonPage(
    [
      game('post', [['1', 'P. George', ['31', '38', '12-21', '7-12', '7-8', '5', '3', '3', '5', '0']], ['2', 'J. Tatum', ['38', '18', '6-15', '2-6', '4-4', '10', '11', '2', '1', '0']], ['3', 'Bench', [], true]]),
      game('post', [['1', 'P. George', ['33', '20', '8-20', '2-8', '2-2', '7', '2', '1', '1', '1']]]),
      // A game still on: not counted.
      game('in', [['2', 'J. Tatum', ['20', '40', '15-20', '5-5', '5-5', '9', '9', '0', '0', '0']]])
    ],
    { year: 2027, displayName: '2026-27' }
  );
  const d = parseAthleteLeaders([pg], 'basketball', 'nba');
  assert.equal(d.season.name, '2026-27');
  const st = k => d.stats.find(s => s.key === k).list;
  assert.deepEqual(st('pts').map(x => [x.name, x.value]), [['P. George', '29.0']]);
  assert.equal(st('dd')[0].name, 'J. Tatum');
  assert.equal(st('fg')[0].value, '48.8%');
  assert.equal(pg.athletes.length, 2);
  assert.equal(boxSeasonPage([game('in', [])], { year: 2027 }), null);
});
