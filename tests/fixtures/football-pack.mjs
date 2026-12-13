// Core's football file (builders/football.js) as it comes, a few of the EPL's players and clubs.
const cols = ['appearances', 'minutes', 'totalGoals', 'goalAssists', 'totalShots', 'shotsOnTarget', 'shotAssists', 'bigChanceCreated', 'accuratePasses', 'accurateLongBalls', 'totalTackles', 'interceptions', 'effectiveClearance', 'recoveries', 'cleanSheet', 'saves', 'goalsConceded', 'foulsSuffered', 'foulsCommitted', 'offsides', 'yellowCards', 'redCards', 'touchesInOppBox'];
const row = (id, team, name, pos, n) => [id, team, name, pos, ...cols.map(k => n[k] ?? 0)];
export const pack = {
  at: 1797146386977,
  league: 'epl',
  season: 2026,
  cols,
  players: [
    row('253989', '382', 'Erling Haaland', 'F', { appearances: 14, minutes: 1200, totalGoals: 12, totalShots: 48, touchesInOppBox: 80, cleanSheet: 6 }),
    row('2', '359', 'Declan Rice', 'M', { appearances: 13, totalGoals: 2, goalAssists: 6, accuratePasses: 700, touchesInOppBox: 30, cleanSheet: 7 }),
    row('3', '359', 'Bukayo Saka', 'F', { appearances: 12, totalGoals: 4, goalAssists: 3, touchesInOppBox: 70 }),
    row('4', '359', 'David Raya', 'G', { appearances: 14, cleanSheet: 7, saves: 30, goalsConceded: 10 }),
    row('5', '382', 'Gianluigi Donnarumma', 'G', { appearances: 14, cleanSheet: 5, saves: 40, goalsConceded: 10 }),
    // A keeper of two games: not one for save %.
    row('6', '382', 'James Trafford', 'G', { appearances: 2, saves: 9, goalsConceded: 0 }),
    // Level with Saka on goals, in fewer games: first.
    row('7', '331', 'Danny Welbeck', 'F', { appearances: 10, totalGoals: 4 })
  ],
  tcols: ['appearances', 'totalGoals', 'goalsConceded', 'possessionPct', 'avgExpectedGoals', 'avgExpectedGoalsConceded', 'shotsOnTarget', 'bigChanceCreated', 'accuratePasses', 'cleanSheet', 'totalTackles', 'interceptions', 'saves', 'wonCorners'],
  teams: [
    ['359', 14, 27, 11, 55.2, 1.9, 0.92, 80, 40, 6800, 7, 200, 120, 30, 88],
    ['382', 14, 27, 15, 61, 2.1, 1.1, 82, 40, 7150, 5, 180, 100, 49, 80],
    ['331', 14, 20, 10, 50, 1.7, 1.2, 60, 35, 6000, 9, 190, 110, 50, 70]
  ],
  clubs: { 359: ['Arsenal', 'Arsenal', 'ARS', 'https://a.espncdn.com/i/teamlogos/soccer/500/359.png'], 382: ['Manchester City', 'Man City', 'MNC', 'https://a.espncdn.com/i/teamlogos/soccer/500/382.png'], 331: ['Brighton & Hove Albion', 'Brighton', 'BHA', 'https://a.espncdn.com/i/teamlogos/soccer/500/331.png'] },
  badges: {}
};

