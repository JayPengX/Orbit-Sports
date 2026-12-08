// Season-long markets (Polymarket's): who wins the league, and its awards
// (MVP, Rookie of the Year, the top scorer), for 排名's 奪冠機率 and 數據's
// 獎項機率 (Jay 2026-12-07: "introduce odds to normal leaderboard so we know
// for example the odd of EPL … you don't have to show all teams cause
// probably only a few got the chance … maybe also include MVP or whatever
// boot odds in 數據 tab").
//
// Each is found by Polymarket's search (the proxy's trim: polymarket-futures)
// and its title, the season's year in it left open: "EPL: 2027 Champion",
// "NBA: 2026-27 MVP", "English Premier League: Top Goalscorer 2026-27".
//   FUTURES[league] -> { title: [q, re], awards: [[key, zh, en, q, re]] }
//   futuresUrl(q) -> the search's address
//   pickFuture(data, re) -> [{ name, pct }] the few with a chance, likeliest first, or null

export const GAMMA_SEARCH = 'https://gamma-api.polymarket.com/public-search';
export const FUTURES_TRIM = 'polymarket-futures';
const boot = (q, re) => ['boot', '金靴', 'Top scorer', q, re];
// `final`: its title is won in the play-offs (總冠軍), not by the table's top (奪冠: a league's first
// place is another thing there, MLS's Supporters' Shield; Jay 12-07).
export const FUTURES = {
  epl: { title: ['EPL Champion', /^EPL: \d{4} Champion$/], awards: [boot('Premier League Top Goalscorer', /^English Premier League: Top Goalscorer \d{4}-\d{2}$/)] },
  laliga: { title: ['LaLiga Champion', /^LALIGA: \d{4} Champion$/i], awards: [boot('LaLiga Top Goalscorer', /^LaLiga: Top Goalscorer \d{4}-\d{2}$/i)] },
  seriea: { title: ['Serie A Champion', /^Serie A: \d{4} Champion$/], awards: [boot('Serie A Top Goalscorer', /^Serie A: Top Goalscorer \d{4}-\d{2}$/)] },
  bundesliga: { title: ['Bundesliga Champion', /^Bundesliga: \d{4} Champion$/], awards: [boot('Bundesliga Top Goalscorer', /^Bundesliga: Top Goalscorer \d{4}-\d{2}$/)] },
  ligue1: { title: ['Ligue 1 Champion', /^Ligue 1: \d{4} Champion$/], awards: [boot('Ligue 1 Top Goalscorer', /^Ligue 1: Top Goalscorer \d{4}-\d{2}$/)] },
  ucl: { title: ['Champions League Champion', /^UEFA Champions League: \d{4} Champion$/], awards: [boot('Champions League Top Scorer', /^UEFA Champions League: Top Scorer \d{4}-\d{2}$/)] },
  uel: { title: ['Europa League Champion', /^UEFA Europa League: \d{4} Champion$/], awards: [] },
  uecl: { title: ['Conference League Champion', /^UEFA Conference League: \d{4} Champion$/], awards: [] },
  mls: { title: ['MLS Cup Winner', /^MLS Cup Winner \d{4}$/], final: true, awards: [] },
  nba: {
    title: ['NBA Champion', /^NBA: \d{4} Champion$/],
    final: true,
    awards: [
      ['mvp', 'MVP', 'MVP', 'NBA MVP', /^NBA: \d{4}-\d{2} MVP$/],
      ['roy', '新人王', 'Rookie of the Year', 'NBA Rookie of the Year', /^NBA: \d{4}-\d{2} Rookie of the Year$/]
    ]
  },
  mlb: { title: ['World Series Champion', /^MLB World Series Champion \d{4}$/], final: true, awards: [] },
  nfl: { title: ['Pro Football Champion', /^Pro Football: \d{4} Champion$/], final: true, awards: [['mvp', 'MVP', 'MVP', 'Pro Football MVP', /^Pro Football: \d{4} MVP Winner$/]] }
};
export const futuresUrl = q => `${GAMMA_SEARCH}?q=${encodeURIComponent(q)}&events_status=active&limit_per_type=6`;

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
export function pickFuture(data, re, { most = 6, least = 2 } = {}) {
  const ev = (data?.events || []).filter(e => re.test(String(e.title || '').trim()) && !e.closed).sort((a, b) => String(b.endDate || '').localeCompare(String(a.endDate || '')))[0];
  if (!ev) return null;
  const all = (ev.markets || [])
    .filter(m => m.groupItemTitle && !PLACEHOLDER.test(m.groupItemTitle.trim()) && !m.closed && m.active !== false && Number(m.volumeNum ?? m.volume ?? 1) > 0)
    .map(m => ({ name: m.groupItemTitle.trim(), pct: Math.round(priceOf(m) * 100) }))
    .filter(x => Number.isFinite(x.pct))
    .sort((a, b) => b.pct - a.pct);
  if (!all.length || all[0].pct >= 98) return null;
  let n = Math.min(most, all.filter(x => x.pct >= least).length);
  // (Two to a row, so an even count, Jay 12-08: five left a hole. The next one in when it has a
  // chance at all, else one fewer.)
  if (n > 1 && n % 2) n = n < most && all[n]?.pct >= 1 ? n + 1 : n - 1;
  return n ? all.slice(0, n) : null;
}
