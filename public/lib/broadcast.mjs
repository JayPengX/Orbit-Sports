// Orbit Sports' where to watch in Taiwan: the kit's (Orbit-Core/kit/sports-broadcast.mjs), shared
// with the proxy's builders.
export * from '#kit/sports-broadcast.mjs';

import { twDay } from '#kit/format.mjs';
import { nbaEltaGame, nbaEltaGames } from '#kit/sports-broadcast.mjs';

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
const LEAGUE_PASS = { svc: 'leaguepass', zh: 'NBA League Pass', en: 'NBA League Pass', short: { zh: 'League Pass', en: 'League Pass' }, exact: true, url: 'https://www.nba.com/games' };
const CPBL_TV = { svc: 'cpbltv', zh: 'Hami Video CPBLTV', en: 'Hami Video CPBLTV', short: { zh: 'CPBLTV', en: 'CPBLTV' }, exact: true, url: 'https://hamivideo.hinet.net/' };

// League Pass in Taiwan has no local NBA blackouts. CPBLTV here means
// Hami's full-season package, separate from its regular sports channels.
export function streamingFor(e, list, nba) {
  if (e.league === 'nba') {
    const game = nbaEltaGame(nba?.hami, e, nba?.ids);
    const hami = { ...HAMI, url: 'https://hamivideo.hinet.net/main/電視運動館/267.do', nba: true };
    return [...(game ? [hami] : []), LEAGUE_PASS];
  }
  const streams = [];
  const channel = !HAMI_OFF.has(e.league) && list.find(b => b.svc === 'elta' && b.exact && !b.guess && HAMI_CHANNELS.has(b.ch));
  if (channel) streams.push({ ...HAMI, url: `https://hamivideo.hinet.net/channel/OTT_LIVE_000000${HAMI_CHANNELS.get(channel.ch)}.do`, via: channel.short, audio: channel.audio });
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
