import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseFootball, SOCCER_STATS, noteBadges, badgeOf } from '../public/lib/leaders.mjs';
import { parseFootballTeams, teamRanks } from '../public/lib/teamstats.mjs';
import { pack } from './fixtures/football-pack.mjs';

// FotMob locked its API (401 since 2026-12-09); football's 數據 now comes from
// Core's file of every player's and club's season (builders/football.js, ESPN's
// core API, twice a day): sports/<league>/stats.json.
test("football's 數據 from Core's file: twenty-odd stats in our order, each ranked, every player ESPN's, a club named from the file", () => {
  const d = parseFootball(pack);
  assert.equal(d.season.name, '2026-27');
  assert.ok(SOCCER_STATS.length >= 20, 'far more than goals and assists');
  assert.deepEqual(d.stats.slice(0, 2).map(s => s.zh), ['進球', '助攻']);
  const of = key => d.stats.find(s => s.key === key);
  assert.deepEqual(of('totalGoals').list.map(x => [x.full, x.value]), [['Erling Haaland', '12'], ['Danny Welbeck', '4'], ['Bukayo Saka', '4'], ['Declan Rice', '2']]);
  const h = of('totalGoals').list[0];
  assert.deepEqual([h.id, h.name, h.team, h.teamName, h.games], ['253989', 'E. Haaland', '382', 'Man City', 14]);
  assert.match(h.teamLogo, /382\.png$/);
  // A keeper's own: an outfield player's clean sheet isn't his.
  assert.deepEqual(of('cleanSheet').list.map(x => x.full), ['David Raya', 'Gianluigi Donnarumma']);
  // Save % among keepers with games enough: 30 of 40, 40 of 50.
  assert.deepEqual(of('_savePct').list.map(x => [x.full, x.value]), [['Gianluigi Donnarumma', '80.0%'], ['David Raya', '75.0%']]);
  assert.equal(of('redCards'), undefined, 'a list nobody is on: not shown');
  assert.equal(parseFootball({ ...pack, league: 'mls' }).season.name, '2026', "MLS's season a year");
  assert.equal(parseFootball(null), null);
  assert.equal(parseFootball({ ...pack, players: [] }), null);
});

test("a club's 數據領先 and 隊內排行 from the same file: its own players, each stat's whole list, its main stats", () => {
  const d = parseFootball(pack, { team: '359' });
  assert.ok(d.stats.every(s => s.list.every(x => x.team === '359')));
  assert.deepEqual(d.stats.find(s => s.key === 'totalGoals').list.map(x => x.full), ['Bukayo Saka', 'Declan Rice']);
  assert.equal(d.stats.some(s => s.key === '_savePct' || s.key === 'redCards'), false, "a team's grid: its main ones");
  assert.equal(parseFootball(pack, { team: '999' }), null);
});

test("football's clubs by their own numbers: per game, xG over the season, its difference signed, touches in the box their players', every club ranked", () => {
  const d = parseFootballTeams(pack);
  assert.equal(d.season.name, '2026-27');
  const of = key => d.stats.find(s => s.key === key);
  assert.deepEqual(of('goals').list.map(x => [x.short, x.value, x.rank]), [['Arsenal', '1.9', 1], ['Man City', '1.9', 1], ['Brighton', '1.4', 3]]);
  assert.equal(of('conceded').low, true);
  assert.deepEqual(of('conceded').list.map(x => x.id), ['331', '359', '382']);
  assert.deepEqual(of('xg').list.map(x => x.value), ['29.4', '26.6', '23.8']);
  assert.deepEqual(of('xgd').list.map(x => x.value), ['+14.0', '+13.7', '+7.0']);
  assert.deepEqual(of('touchesBox').list.map(x => [x.id, x.value]), [['359', '100'], ['382', '80'], ['331', '0']]);
  assert.equal(of('possession').list[0].value, '61.0%');
  assert.match(of('goals').list[0].logo, /359\.png$/);
  // A club's place in each, found by ESPN's id.
  assert.deepEqual(teamRanks(d, x => x.id === '331').find(r => r.stat.key === 'cleanSheets').rank, 1);
  assert.equal(parseFootballTeams({ ...pack, teams: pack.teams.slice(0, 1) }), null);
});

test("a cup's non-league clubs ESPN has no badge for: the file's (TheSportsDB's), found by ESPN's names", () => {
  const cup = { ...pack, league: 'facup', clubs: { 9001: ['AFC Hornchurch', 'Hornchurch'], 9002: ['Worcester City', 'Worcester City'], 9003: ['Oxford City', 'Oxford City'] }, badges: { 9001: 'https://r2.thesportsdb.com/a.png', 9002: 'https://r2.thesportsdb.com/b.png', 9003: 'https://r2.thesportsdb.com/c.png' } };
  assert.equal(noteBadges(cup), true);
  assert.deepEqual(['AFC Hornchurch', 'Hornchurch', 'Worcester City', 'Oxford City'].map(badgeOf), ['https://r2.thesportsdb.com/a.png', 'https://r2.thesportsdb.com/a.png', 'https://r2.thesportsdb.com/b.png', 'https://r2.thesportsdb.com/c.png']);
  assert.equal(badgeOf('Oxford'), null);
  assert.equal(noteBadges({ clubs: {}, badges: {} }), false);
});
