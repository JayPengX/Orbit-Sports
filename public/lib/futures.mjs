// Season-long markets (Polymarket's): who wins the league, and its awards
// (MVP, Rookie of the Year, the top scorer), for 排名's 奪冠機率 and 數據's
// 獎項機率 (Jay 2026-12-07: "introduce odds to normal leaderboard so we know
// for example the odd of EPL … you don't have to show all teams cause
// probably only a few got the chance … maybe also include MVP or whatever
// boot odds in 數據 tab").
//
// Each is found by Polymarket's search (the proxy's trim: polymarket-futures)
// and its title, read year after year (Jay 12-09: "make sure those market look up keep working
// year after year"): any season's year, wherever it is written and however ("EPL: 2027
// Champion", "NBA: 2026-27 MVP", "MLB World Series Champion 2027", a "2027/28" or "2027 –
// 28"), the words around it as Polymarket has written them over the seasons (`like`). Of the
// seasons open at once (next season's opens before this one ends), the one ending first.
//   FUTURES[league] -> { title: [q, m], awards: [[key, zh, en, q, m]] }  (m: like(…), m.test(title))
//   futuresUrl(q) -> the search's address
//   pickFuture(data, re) -> [{ name, pct }] the few with a chance, likeliest first, or null

export const GAMMA_SEARCH = 'https://gamma-api.polymarket.com/public-search';
export const FUTURES_TRIM = 'polymarket-futures';
// A title's words with its season taken out: lower case, no year or punctuation.
const YEAR = /\b(?:19|20)\d{2}(?:\s*[-–/]\s*(?:19|20)?\d{2})?\b/g;
const HAS_YEAR = /\b(?:19|20)\d{2}\b/;
export const bare = t => String(t || '').toLowerCase().replace(YEAR, ' ').replace(/[^a-z0-9]+/g, ' ').trim();
// Matches a market for a season: a year in it, and its other words one of these.
export const like = (...names) => {
  const ok = new Set(names.map(bare));
  return { test: t => HAS_YEAR.test(String(t || '')) && ok.has(bare(t)) };
};
const boot = (q, ...names) => ['boot', '金靴', 'Top scorer', q, like(...names)];
// `final`: its title is won in the play-offs (總冠軍), not by the table's top (奪冠: a league's first
// place is another thing there, MLS's Supporters' Shield; Jay 12-07).
export const FUTURES = {
  epl: { title: ['EPL Champion', like('EPL Champion', 'Premier League Champion', 'English Premier League Champion', 'EPL Winner', 'Premier League Winner')], awards: [boot('Premier League Top Goalscorer', 'English Premier League Top Goalscorer', 'Premier League Top Goalscorer', 'EPL Top Goalscorer', 'Premier League Golden Boot')] },
  laliga: { title: ['LaLiga Champion', like('LaLiga Champion', 'La Liga Champion', 'LaLiga Winner', 'La Liga Winner')], awards: [boot('LaLiga Top Goalscorer', 'LaLiga Top Goalscorer', 'La Liga Top Goalscorer', 'LaLiga Pichichi')] },
  seriea: { title: ['Serie A Champion', like('Serie A Champion', 'Serie A Winner')], awards: [boot('Serie A Top Goalscorer', 'Serie A Top Goalscorer', 'Serie A Capocannoniere')] },
  bundesliga: { title: ['Bundesliga Champion', like('Bundesliga Champion', 'Bundesliga Winner')], awards: [boot('Bundesliga Top Goalscorer', 'Bundesliga Top Goalscorer')] },
  ligue1: { title: ['Ligue 1 Champion', like('Ligue 1 Champion', 'Ligue 1 Winner')], awards: [boot('Ligue 1 Top Goalscorer', 'Ligue 1 Top Goalscorer')] },
  ucl: { title: ['Champions League Champion', like('UEFA Champions League Champion', 'Champions League Champion', 'UEFA Champions League Winner', 'Champions League Winner')], awards: [boot('Champions League Top Scorer', 'UEFA Champions League Top Scorer', 'UEFA Champions League Top Goalscorer', 'Champions League Top Scorer')] },
  uel: { title: ['Europa League Champion', like('UEFA Europa League Champion', 'Europa League Champion', 'UEFA Europa League Winner', 'Europa League Winner')], awards: [] },
  uecl: { title: ['Conference League Champion', like('UEFA Conference League Champion', 'Conference League Champion', 'UEFA Europa Conference League Champion', 'UEFA Conference League Winner', 'Conference League Winner')], awards: [] },
  mls: { title: ['MLS Cup Winner', like('MLS Cup Winner', 'MLS Cup Champion', 'MLS Champion')], final: true, awards: [] },
  nba: {
    title: ['NBA Champion', like('NBA Champion', 'NBA Finals Champion', 'NBA Finals Winner', 'NBA Winner')],
    final: true,
    awards: [
      ['mvp', 'MVP', 'MVP', 'NBA MVP', like('NBA MVP', 'NBA MVP Winner', 'NBA Most Valuable Player')],
      ['roy', '新人王', 'Rookie of the Year', 'NBA Rookie of the Year', like('NBA Rookie of the Year', 'NBA Rookie of the Year Winner', 'NBA ROY')]
    ]
  },
  mlb: { title: ['World Series Champion', like('MLB World Series Champion', 'World Series Champion', 'MLB World Series Winner', 'World Series Winner', 'MLB Champion')], final: true, awards: [] },
  nfl: { title: ['Pro Football Champion', like('Pro Football Champion', 'Super Bowl Champion', 'NFL Champion', 'Super Bowl Winner')], final: true, awards: [['mvp', 'MVP', 'MVP', 'Pro Football MVP', like('Pro Football MVP Winner', 'Pro Football MVP', 'NFL MVP', 'NFL MVP Winner')]] }
};
export const futuresUrl = q => `${GAMMA_SEARCH}?q=${encodeURIComponent(q)}&events_status=active&limit_per_type=20`;
// A league's own list of markets, by Polymarket's tag for it: its relegation market isn't in the
// search's answers (Jay 12-20 found "Premier League: Teams relegated (2026-27)" by hand).
export const tagUrl = tag => `https://gamma-api.polymarket.com/events?tag_slug=${encodeURIComponent(tag)}&closed=false&limit=200`;
// Who goes down (排名's 降級機率, the odds card's second page, Jay 12-20): [its tag, its title,
// how many go straight down (lit on the card; a play-off place isn't sure to)].
const down = (tag, places, ...names) => [tag, like(...names.flatMap(n => [`${n}: Teams relegated`, `${n} Teams relegated`, `${n}: Relegated Teams`])), places];
export const RELEGATED = {
  epl: down('premier-league', 3, 'Premier League', 'EPL', 'English Premier League'),
  laliga: down('la-liga', 3, 'LaLiga', 'La Liga'),
  seriea: down('serie-a', 3, 'Serie A'),
  bundesliga: down('bundesliga', 2, 'Bundesliga'),
  ligue1: down('ligue-1', 2, 'Ligue 1'),
  scotland: down('scottish-premiership', 1, 'Scottish Premiership', 'SPFL Premiership')
};

// Only those with a chance worth saying (2% and up), at most `most`, an even count; never
// Polymarket's empty places ("Team A", "Player B", "Other"), a market closed,
// or one no one has traded. A race already over (its first at 98% and up)
// says nothing: the table says it.
const PLACEHOLDER = /^(team|player|club|driver) [a-z]$|^other$|^field$/i;
const priceOf = m => {
  const p = Array.isArray(m.outcomePrices) ? m.outcomePrices : (() => {
    try {
      return JSON.parse(m.outcomePrices || '[]');
    } catch {
      return [];
    }
  })();
  return Number(p[0]);
};
// (Two seasons open at once, this one's and next's, as MLB's 2027 opened before the 2026 World Series
// was played: the one ending first, this season's; next season's once this one's is settled. One whose
// end has passed a week ago and still not closed is waiting to be settled, never shown.)
const WEEK = 7 * 86_400_000;
// (`decided`: a race whose first is all but sure says nothing, the table says it; not who goes down,
// where the first sure still leaves the others' places open. `data`: the search's, or a tag's list.)
export function pickFuture(data, re, { most = 6, least = 2, now = Date.now(), decided = true } = {}) {
  const ends = e => Date.parse(e.endDate || '') || Infinity;
  const ev = (Array.isArray(data) ? data : data?.events || []).filter(e => re.test(String(e.title || '').trim()) && !e.closed && ends(e) > now - WEEK).sort((a, b) => ends(a) - ends(b))[0];
  if (!ev) return null;
  const all = (ev.markets || [])
    .filter(m => m.groupItemTitle && !PLACEHOLDER.test(m.groupItemTitle.trim()) && !m.closed && m.active !== false && Number(m.volumeNum ?? m.volume ?? 1) > 0)
    .map(m => ({ name: m.groupItemTitle.trim(), pct: Math.round(priceOf(m) * 100) }))
    .filter(x => Number.isFinite(x.pct))
    .sort((a, b) => b.pct - a.pct);
  if (!all.length || (decided && all[0].pct >= 98)) return null;
  let n = Math.min(most, all.filter(x => x.pct >= least).length);
  // (Two to a row, so an even count, Jay 12-08: five left a hole. The next one in when it has a
  // chance at all, else one fewer.)
  if (n > 1 && n % 2) n = n < most && all[n]?.pct >= 1 ? n + 1 : n - 1;
  return n ? all.slice(0, n) : null;
}
