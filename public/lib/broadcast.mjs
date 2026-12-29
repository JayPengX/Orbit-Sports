// Orbit Sports' where to watch in Taiwan: the kit's (Orbit-Core/kit/sports-broadcast.mjs), shared
// with the proxy's builders.
export * from '#kit/sports-broadcast.mjs';

import { twDay } from '#kit/format.mjs';
import { nbaEltaGame, nbaEltaGames, BROADCAST } from '#kit/sports-broadcast.mjs';

// Region 32 can name several platforms in one entry ("Videoland / Hami Video").
// Use the same team IDs and UTC start as the ELTA and Videoland schedules.
export function nbaHamiGames(data) {
  const games = (data?.leagueSchedule?.gameDates || []).flatMap(d => d.games || [])
    .filter(g => Object.values(g.broadcasters || {}).flat().some(b => /\bhami\b/i.test(b?.broadcasterDisplay || b?.broadcasterAbbreviation || '')))
    .map(g => ({ id: g.gameId, start: g.gameDateTimeUTC, home: g.homeTeam?.teamId, away: g.awayTeam?.teamId }));
  return nbaEltaGames({ games });
}

const HAMI = { svc: 'hami', zh: 'Hami Video 電視運動館', en: 'Hami Video TV Sports', short: { zh: 'Hami', en: 'Hami' }, exact: true };
// Hami's ELTA Sports 1–4 and MAX 1–4. Other MAX and MOD feeds aren't assumed.
const HAMI_CHANNELS = new Map([[101, 1744], [105, 1743], [110, 1745], [115, 2055], [540, 1853], [541, 1854], [542, 1855], [543, 1856]]);
// Leagues Hami has no rights to on those channels (ELTA's 2026-27 rights table: 英超 and 歐冠
// 「Hami Video 無授權播出」, the game blacked out there while ELTA.tv and MOD show it).
const HAMI_OFF = new Set(['epl', 'ucl']);
const HAMI_TV = 'https://hamivideo.hinet.net/main/電視運動館/267.do';
// An ELTA channel's program on Hami Video (its own page there), or null: a channel or a league it hasn't.
export const hamiChannel = (ch, league) => (HAMI_CHANNELS.has(ch) && !HAMI_OFF.has(league) ? { ...HAMI, url: `https://hamivideo.hinet.net/channel/OTT_LIVE_000000${HAMI_CHANNELS.get(ch)}.do` } : null);
// Each service's own front page: where 節目表's 打開 goes (`free`: no plan to buy).
export const SERVICE_HOME = {
  elta: BROADCAST.mlb[0],
  hami: { ...HAMI, url: HAMI_TV },
  appletv: BROADCAST.mls[0],
  netflix: BROADCAST.nfl[0],
  gamepass: BROADCAST.nfl[1],
  dazn: { ...BROADCAST.laliga[0], url: 'https://www.dazn.com/zh-TW/home' },
  videoland: BROADCAST.nba[1],
  youtube: { ...BROADCAST.tpbl[0], free: true }
};
const LEAGUE_PASS = { svc: 'leaguepass', zh: 'NBA League Pass', en: 'NBA League Pass', short: { zh: 'League Pass', en: 'League Pass' }, exact: true, url: 'https://www.nba.com/games' };
const CPBL_TV = { svc: 'cpbltv', zh: 'Hami Video CPBLTV', en: 'Hami Video CPBLTV', short: { zh: 'CPBLTV', en: 'CPBLTV' }, exact: true, url: 'https://hamivideo.hinet.net/' };

// League Pass in Taiwan has no local NBA blackouts. CPBLTV here means
// Hami's full-season package, separate from its regular sports channels.
export function streamingFor(e, list, nba) {
  if (e.league === 'nba') {
    const game = nbaEltaGame(nba?.hami, e, nba?.ids);
    // (League Pass at the game's own page on NBA.com, once its id is known: live, then its replay.)
    const own = nbaEltaGame(nba?.all, e, nba?.ids);
    return [...(game ? [{ ...HAMI, url: HAMI_TV, nba: true }] : []), own ? { ...LEAGUE_PASS, url: `https://www.nba.com/game/${own.id}`, game: true } : LEAGUE_PASS];
  }
  const streams = [];
  const channel = list.find(b => b.svc === 'elta' && b.exact && !b.guess && hamiChannel(b.ch, e.league));
  if (channel) streams.push({ ...hamiChannel(channel.ch, e.league), via: channel.short, audio: channel.audio, adFree: channel.adFree, at: channel.at });
  if (e.league === 'cpbl') {
    // CHT's 2026 TV Sports home clubs, separate from CPBLTV's all-games plan.
    // https://www.cht.com.tw/home/cht/messages/2026/0717-1200 (note 1)
    const day = twDay(e.start);
    const home = e.home?.en || e.home?.name || '';
    const regular = day >= '2026-03-28' && day <= '2026-10-31' && !e.playoff && !e.series && !e.round?.key;
    if (!channel && regular && /^(統一|富邦|味全|台鋼|Uni[- ]|Fubon |Wei Chuan |TSG )/i.test(home)) {
      streams.push({ ...HAMI, url: 'https://hamivideo.hinet.net/main/99.do' });
    }
    streams.push(CPBL_TV);
  }
  return streams;
}
Object.assign(SERVICE_HOME, { leaguepass: LEAGUE_PASS, cpbltv: CPBL_TV });
