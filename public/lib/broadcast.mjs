// Orbit Sports' where to watch in Taiwan: the kit's (Orbit-Core/kit/sports-broadcast.mjs), shared
// with the proxy's builders.
export * from '#kit/sports-broadcast.mjs';

// Apple Sports: a game's live score on the iPhone's Lock Screen (a Live
// Activity, which only an App Store app can show; Jay 11-30). Its own game
// links carry Apple's ids, which aren't public, and a home-screen app opens
// an https link in a quick view, never the app: the App Store's page, which
// says 打開 once it's installed. A game to come or on, in a league Apple
// Sports carries (none of Taiwan's), on an iPhone (Apple Sports is iPhone only).
export const APPLE_SPORTS_LEAGUES = new Set(['mlb', 'nba', 'nfl', 'epl', 'laliga', 'bundesliga', 'seriea', 'ligue1', 'mls', 'ucl', 'uel', 'facup', 'scotland', 'f1']);
export function appleSportsOf(e, ua = '') {
  if (!e || e.status?.void || e.status?.state === 'post' || !APPLE_SPORTS_LEAGUES.has(e.league) || !/iPhone/.test(ua)) return null;
  return { svc: 'applesports', app: 'itms-apps://apps.apple.com/app/id6446788829', url: 'https://apps.apple.com/tw/app/apple-sports/id6446788829' };
}
