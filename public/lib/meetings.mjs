import { LEAGUES } from './leagues.mjs';
import { within } from './bounds.mjs';
// The meetings card's bar (近期交手, 本季對戰, a playoff series): one bar across the
// card, under the counts it splits. Its pieces left to right, [class,
// flex-grow]: the left side's wins from its end, the draws grey between,
// the right side's wins from its end (Jay 2026-11-03: a pip a meeting under
// each side left the middle empty). A dozen meetings or fewer, a piece each;
// meetings the counts don't cover (none should be) are grey; more than a
// dozen, one piece a kind.
export const PIECE_EACH = 12;
export function h2hPieces([[left, l], [right, r]], draws, n) {
  const rest = Math.max(0, n - l - r - draws);
  const kinds = [[left, l], ['draw', draws + rest], [right, r]].filter(([, k]) => k > 0);
  return n <= PIECE_EACH ? kinds.flatMap(([c, k]) => Array.from({ length: k }, () => [c, 1])) : kinds;
}

// Whether a past meeting opens to its match sheet (Jay 12-14: "only up to what we currently
// support", "also the season"): its league one the app has, its day inside the days the app keeps
// of that league (`bounds(league)`, sports/bounds.json: this season's, the date strip's reach;
// none known: any).
export function meetingOpens(g, bounds) {
  if (!g?.league || !LEAGUES[g.league]) return false;
  const b = bounds?.(g.league);
  const day = new Date(Date.parse(g.date) + 8 * 3_600_000).toISOString().slice(0, 10);
  return within(day, b);
}
