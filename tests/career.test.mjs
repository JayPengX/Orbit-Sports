import test from 'node:test';
import assert from 'node:assert/strict';

test("a player's draft and years in the league, as ESPN says them", async () => {
  const { draftOf, seasonsIn } = await import('../public/lib/career.mjs');
  assert.deepEqual(draftOf('2017: Rd 1, Pk 13 (DEN)'), { year: 2017, round: 1, pick: 13, abbr: 'DEN' });
  assert.equal(draftOf(''), null);
  assert.equal(draftOf('Undrafted'), null);
  assert.equal(seasonsIn('10th Season'), 10);
  assert.equal(seasonsIn('Rookie'), null);
});

test("ESPN's seasons: a row a team (a traded season's total left out), the teams as runs, the NBA's years as its seasons began and ended", async () => {
  const { parseEspnCareer } = await import('../public/lib/career.mjs');
  const row = (year, name, teamId, teamSlug, gp) => ({ season: { year, displayName: `${year - 1}-${String(year).slice(2)}` }, teamId, teamSlug, stats: [String(gp), '25.0'] });
  const c = parseEspnCareer(
    {
      teams: { 'dallas-mavericks': { id: '6', abbreviation: 'DAL', displayName: 'Dallas Mavericks', logo: 'dal.png' }, 'los-angeles-lakers': { id: '13', abbreviation: 'LAL', displayName: 'Los Angeles Lakers', logo: 'lal.png' } },
      categories: [{ labels: ['GP', 'PTS'], displayNames: ['Games Played', 'Points'], statistics: [row(2019, '', '6', 'dallas-mavericks', 72), row(2020, '', '6', 'dallas-mavericks', 61), row(2025, '', '6', 'dallas-mavericks', 22), row(2025, '', '13', 'los-angeles-lakers', 28), row(2025, '', undefined, '2024-25 Totals', 50), row(2026, '', '13', 'los-angeles-lakers', 64)] }]
    },
    'basketball'
  );
  assert.deepEqual(c.seasons.map(r => [r.season, r.team.abbr, r.games]), [['2025-26', 'LAL', 64], ['2024-25', 'LAL', 28], ['2024-25', 'DAL', 22], ['2019-20', 'DAL', 61], ['2018-19', 'DAL', 72]]);
  // Dallas's two runs (2018–2020, then 2024–25 after a gap), then the Lakers.
  assert.deepEqual(c.teams.map(t => [t.team.abbr, t.from, t.to, t.seasons, t.games]), [['LAL', 2024, 2026, 2, 92], ['DAL', 2024, 2025, 1, 22], ['DAL', 2018, 2020, 2, 133]]);
});

test("MLB's seasons are their own years; a pitcher's are said to be", async () => {
  const { parseEspnCareer } = await import('../public/lib/career.mjs');
  const c = parseEspnCareer({ teams: { 'new-york-yankees': { id: '10', abbreviation: 'NYY', displayName: 'New York Yankees' } }, categories: [{ labels: ['GP', 'W', 'ERA'], statistics: [2016, 2017].map(year => ({ season: { year, displayName: String(year) }, teamId: '10', teamSlug: 'new-york-yankees', stats: ['30', '10', '3.10'] })) }] }, 'baseball');
  assert.deepEqual(c.teams.map(t => [t.from, t.to, t.seasons]), [[2016, 2017, 2]]);
  assert.equal(c.pitching, true);
  assert.equal(parseEspnCareer({ categories: [] }, 'baseball'), null);
});

// Jay 2026-12-09 (Haaland's 生涯球隊 grey and never filled: FotMob refuses, 401): ESPN's season log.
test("a footballer's career from ESPN's season log: each club a run, split seasons ending the next year, the newest open, his senior side; friendlies and youth sides left out", async () => {
  const { parseEspnSoccerCareer } = await import('../public/lib/career.mjs');
  const e = (yr, slug, ...ids) => ({ season: { $ref: `http://x/leagues/${slug}/seasons/${yr}?lang=en` }, statistics: [{ type: 'total' }, ...ids.map(id => ({ type: 'team', team: { $ref: `http://x/leagues/${slug}/seasons/${yr}/teams/${id}` } }))] });
  const log = { entries: [e(2017, 'nor.1', 2715), e(2018, 'aut.1', 2790), e(2018, 'nor.1', 2715), e(2018, 'uefa.euro.u19', 19232), e(2019, 'aut.1', 2790), e(2019, 'ger.1', 124), e(2019, 'club.friendly', 2790), e(2020, 'ger.1', 124), e(2021, 'ger.1', 124), e(2021, 'fifa.worldq.uefa', 464), e(2022, 'eng.1', 382), e(2023, 'jpn.world_challenge', 382), e(2026, 'eng.1', 382), e(2026, 'uefa.nations', 464)] };
  const t = (name, national = false) => ({ name, logo: `https://a.espncdn.com/${name}.png`, national });
  const teams = { 2715: t('Molde'), 2790: t('Red Bull Salzburg'), 124: t('Borussia Dortmund'), 382: t('Manchester City'), 464: t('Norway', true), 19232: t('Norway U19', true) };
  const c = parseEspnSoccerCareer(log, teams, new Date(2026, 11, 9));
  assert.deepEqual(c.teams.map(x => [x.team.name, x.from, x.to, x.seasons]), [['Manchester City', 2022, null, 5], ['Borussia Dortmund', 2019, 2022, 3], ['Red Bull Salzburg', 2018, 2020, 2], ['Molde', 2017, 2018, 2]]);
  assert.equal(c.teams[0].team.logo, 'https://a.espncdn.com/Manchester City.png');
  assert.deepEqual(c.national.map(x => [x.team.name, x.from, x.to]), [['Norway', 2021, null]]);
  assert.equal(parseEspnSoccerCareer({ entries: [] }, {}), null, 'nothing found: no card');
});

test('a team run: the same team in seasons next to each other, the newest first', async () => {
  const { stintsOf } = await import('../public/lib/career.mjs');
  const r = (year, id) => ({ year, team: { id } });
  assert.deepEqual(stintsOf([r(2007, 'mclaren'), r(2008, 'mclaren'), r(2013, 'mercedes'), r(2014, 'mercedes'), r(2025, 'ferrari')]).map(s => [s.team.id, s.from, s.to, s.seasons]), [['ferrari', 2025, 2025, 1], ['mercedes', 2013, 2014, 2], ['mclaren', 2007, 2008, 2]]);
});

// Jay 2026-11-04 (Durant's 生涯球隊: "SuperSonics", a tiny OKC mark, 2007–2016 as one).
test('a franchise that moved is two teams, each by its own name, its own badge or a trimmed logo; one renamed but the same in Chinese stays one', async () => {
  const { parseEspnCareer } = await import('../public/lib/career.mjs');
  const pad = g => `https://a.espncdn.com/guid/${g}/logos/default.png`;
  const row = (year, teamId, teamSlug) => ({ season: { year, displayName: `${year - 1}-${String(year).slice(2)}` }, teamId, teamSlug, stats: ['80', '25.0'] });
  const kd = parseEspnCareer(
    {
      teams: {
        'oklahoma-city-thunder': { id: '25', abbreviation: 'OKC', displayName: 'Oklahoma City Thunder', shortDisplayName: 'Thunder', logo: 'https://a.espncdn.com/i/teamlogos/nba/500/okc.png' },
        'seattle-supersonics': { id: '25', abbreviation: 'SEA', displayName: 'Seattle SuperSonics', shortDisplayName: 'SuperSonics', logo: pad('bd458c44') },
        'golden-state-warriors': { id: '9', abbreviation: 'GS', displayName: 'Golden State Warriors', logo: 'https://a.espncdn.com/i/teamlogos/nba/500/gs.png' }
      },
      categories: [{ labels: ['GP', 'PTS'], statistics: [row(2008, '25', 'seattle-supersonics'), ...[2009, 2010, 2011, 2012, 2013, 2014, 2015, 2016].map(y => row(y, '25', 'oklahoma-city-thunder')), row(2017, '9', 'golden-state-warriors')] }]
    },
    'basketball',
    'nba'
  );
  assert.deepEqual(kd.teams.map(t => [t.team.name, t.from, t.to]), [['Golden State Warriors', 2016, 2017], ['Oklahoma City Thunder', 2008, 2016], ['Seattle SuperSonics', 2007, 2008]]);
  const sonics = kd.teams.at(-1).team.logo;
  assert.ok(!/guid/.test(sonics) && /thesportsdb/.test(sonics), sonics);
  const { teamNameZh } = await import('#kit/names.mjs');
  assert.equal(teamNameZh('nba', 'Seattle SuperSonics', 'basketball')?.short, '超音速');
  assert.equal(teamNameZh('mlb', 'Cleveland Indians', 'baseball')?.short, '印地安人');
  // New Jersey, then Brooklyn: 籃網 once, by its newest name and logo; ESPN's line breaks in a name gone.
  const lopez = parseEspnCareer(
    {
      teams: { 'new-jersey-nets': { id: '17', displayName: 'New Jersey\r\n Nets', logo: pad('x1') }, 'brooklyn-nets': { id: '17', displayName: 'Brooklyn Nets', logo: 'https://a.espncdn.com/i/teamlogos/nba/500/bkn.png' } },
      categories: [{ labels: ['GP'], statistics: [row(2011, '17', 'new-jersey-nets'), row(2012, '17', 'new-jersey-nets'), row(2013, '17', 'brooklyn-nets')] }]
    },
    'basketball',
    'nba'
  );
  assert.deepEqual(lopez.teams.map(t => [t.team.name, t.from, t.to, t.seasons]), [['Brooklyn Nets', 2010, 2013, 3]]);
  assert.equal(lopez.seasons.at(-1).team.name, 'New Jersey Nets');
  assert.equal(lopez.seasons.at(-1).team.logo, 'https://a.espncdn.com/i/teamlogos/nba/500/bkn.png');
});


test("a footballer's honours from his Wikipedia article: his sides' trophies biggest first, his own awards by weight, never a runner-up, a youth side, a month's award or a club's own", async () => {
  const { parseWikiHonours } = await import('../public/lib/career.mjs');
  const wiki = [
    '==Honours==',
    "'''Example Salzburg'''",
    '* [[Austrian Football Bundesliga|Austrian Bundesliga]]: [[2018–19 Austrian Football Bundesliga|2018–19]], [[2019–20 Austrian Football Bundesliga|2019–20]]<ref name="x" />',
    '* [[Austrian Cup]]: [[2018–19 Austrian Cup|2018–19]]',
    "'''Example City'''",
    '* [[Premier League]]: [[2022–23 Premier League|2022–23]]<ref>{{cite web |url=https://example.com |title=a: b}}</ref>',
    // (A self-closing ref before the second season: it once swallowed it.)
    '* [[FA Cup]]: [[2022–23 FA Cup|2022–23]],<ref name="final" /> [[2025–26 FA Cup|2025–26]];<ref>{{cite news |url=https://example.com}}</ref> runner-up: [[2023–24 FA Cup|2023–24]]',
    '* [[FA Community Shield]]: [[2024 FA Community Shield|2024]]',
    '* [[UEFA Champions League]]: [[2022–23 UEFA Champions League|2022–23]]',
    '* [[EFL Cup]] runner-up: 2024–25',
    "'''Example Town'''",
    '* [[Premier League]]: 2015–16',
    "'''Exampleland U21'''",
    '* [[UEFA European Under-21 Championship]]: 2019',
    "'''Individual'''",
    "* [[Ballon d'Or]] runner-up: 2023",
    '* [[FIFA U-20 World Cup#Golden Boot|FIFA U-20 World Cup Golden Boot]]: 2019',
    '* [[Premier League Golden Boot]]: [[2022–23 Premier League|2022–23]] [[2023–24 Premier League|2023–24]]',
    '* [[European Golden Shoe]]: 2022–23',
    '* Bundesliga Player of the Month: January 2020',
    '* Bundesliga Team of the Season: 2020–21',
    '* [[Example City F.C.#Player of the Year|Example City Player of the Season]]: 2022–23',
    '* [[Exampleland Footballer of the Year]]: 2019',
    '* [[FIFA Club World Cup awards|FIFA Club World Cup Silver Ball]]: 2022'
  ].join('\n');
  const h = parseWikiHonours(wiki);
  assert.deepEqual(
    h.team.map(w => [w.name, w.count, w.seasons, w.teams]),
    [
      ['Champions League', '', ['2022/2023'], ['Example City']],
      ['Premier League', '2x', ['2022/2023', '2015/2016'], ['Example City', 'Example Town']],
      ['FA Cup', '2x', ['2025/2026', '2022/2023'], ['Example City']],
      ['Austrian Bundesliga', '2x', ['2019/2020', '2018/2019'], ['Example Salzburg']],
      ['Austrian Cup', '', ['2018/2019'], ['Example Salzburg']],
      ['Community Shield', '', ['2024'], ['Example City']]
    ]
  );
  assert.deepEqual(
    h.individual.map(w => [w.name, w.zh, w.count]),
    [
      ['European Golden Shoe', '歐洲金靴', ''],
      ['Premier League Golden Boot', '英超金靴', '2x'],
      ['Exampleland Footballer of the Year', '', '']
    ]
  );
  // (A league named without its country: the article's name, Uruguay's, never Spain's in Chinese.)
  assert.equal(parseWikiHonours("'''Example FC'''\n*[[Uruguayan Primera División|Primera División]]: 2015–16").team[0].name, 'Uruguayan Primera División');
  // (Nothing of his to show: none.)
  assert.deepEqual(parseWikiHonours("==Honours==\n'''Individual'''\n* Player of the Month: May 2024"), { team: [], individual: [] });
});

test("an NBA career's teams in NBA.com's primary marks, never ESPN's old ones (the Celtics' shamrock); a name since left keeps its own", async () => {
  const { parseEspnCareer } = await import('../public/lib/career.mjs');
  const row = (year, teamId, teamSlug) => ({ season: { year, displayName: `${year - 1}-${String(year).slice(2)}` }, teamId, teamSlug, stats: ['70'] });
  const c = parseEspnCareer(
    {
      teams: { 'boston-celtics': { id: '2', abbreviation: 'BOS', displayName: 'Boston Celtics', logo: 'https://a.espncdn.com/i/teamlogos/nba/500/bos.png' }, 'seattle-supersonics': { id: '25', abbreviation: 'SEA', displayName: 'Seattle SuperSonics', logo: 'https://a.espncdn.com/guid/abc/logos/default.png' } },
      categories: [{ labels: ['GP'], statistics: [row(2008, '25', 'seattle-supersonics'), row(2017, '2', 'boston-celtics')] }]
    },
    'basketball',
    'nba'
  );
  assert.match(c.teams[0].team.logo, /^https:\/\/cdn\.nba\.com\/logos\/nba\/1610612738\/primary\//);
  assert.doesNotMatch(c.teams[1].team.logo, /cdn\.nba\.com/);
});
