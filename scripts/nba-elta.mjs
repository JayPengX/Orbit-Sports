// Writes public/nba-elta.json: the NBA games ELTA, Videoland and Hami carry in Taiwan, the
// whole season, from NBA.com's schedule for Taiwan (region 32, what
// nba.com/schedule?region=32 shows). ELTA's own list runs two weeks; this
// one runs as far as NBA.com has named the broadcasters. NBA.com's CDN
// refuses Cloudflare's Workers and won't be read from another site, so the
// deploy workflow fetches it (on every push and every few hours) and the app
// reads the small result from its own site. Run by the workflow only.
import { writeFile } from 'node:fs/promises';
import { NBA_TW_SCHEDULE, nbaEltaGames, nbaVideolandGames, nbaHamiGames } from '../public/lib/broadcast.mjs';

const res = await fetch(NBA_TW_SCHEDULE, { headers: { 'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0 Safari/537.36', Referer: 'https://www.nba.com/', Accept: 'application/json' } });
if (!res.ok) {
  // The app then names only what ELTA's own list has.
  console.warn(`NBA.com answered ${res.status}: no nba-elta.json this deploy`);
  process.exit(0);
}
const data = await res.json();
const pack = games => games.map(g => ({ ...g, start: new Date(g.start).toISOString() }));
const games = pack(nbaEltaGames(data));
const videoland = pack(nbaVideolandGames(data));
const hami = pack(nbaHamiGames(data));
const names = [...new Set((data?.leagueSchedule?.gameDates || []).flatMap(d => d.games || []).flatMap(g => Object.values(g.broadcasters || {}).flat()).map(b => b?.broadcasterDisplay).filter(Boolean))];
console.log(`${games.length} ELTA games, ${videoland.length} Videoland games, ${hami.length} Hami games; Taiwan broadcasters: ${names.join(', ')}`);
// Every game's own page on NBA.com, for League Pass (lib/tv.mjs nbaPages): [id, start in minutes, home, away], small.
const all = (data?.leagueSchedule?.gameDates || []).flatMap(d => d.games || []).map(g => [Number(g.gameId), Date.parse(g.gameDateTimeUTC) / 60_000, g.homeTeam?.teamId - 1610612700, g.awayTeam?.teamId - 1610612700]).filter(g => g.every(n => Number.isFinite(n) && n > 0));
if (all.length) await writeFile(new URL('../public/nba-games.json', import.meta.url), JSON.stringify({ games: all }) + '\n');
await writeFile(new URL('../public/nba-elta.json', import.meta.url), JSON.stringify({ games, videoland, hami }) + '\n');
