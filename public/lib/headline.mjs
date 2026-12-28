// 賽事's 焦點賽事: the day's biggest game, the same for everyone (never what a person opens: that's
// 首頁's), its reason said on the card; a day whose best is an ordinary game has none.
//
// How big a game is: how much its league is watched here (PRESTIGE) times what makes it special:
//   rarity   how seldom that league has two sides this good meeting (howOften). The NBA has a good
//            game every night, so a good one there is no news; a first against second comes once in
//            months. Counted against its own league, leagues of any size and pace compare.
//   occasion a final, a play-off, a season's last games with a place still to win, a rivalry
//   draw     famous clubs and players, a slot a US network chose to show the whole country, how even
//            the odds are, the hour here, on TV here
// So TPBL's first against second (rare, but a league few here follow) comes behind a good NBA game,
// and the NBA's nightly one behind El Clásico (Jay 12-28: "dominated by NBA", "a day full of NBA
// will still be out placed by a TPBL game of first and second"). A game's score as it's played never
// moves it: the day keeps its game until that one is over.
import { LEAGUES } from './leagues.mjs';
import { bigGame, finalGame, bigClub, starOf, PRESTIGE } from './picks.mjs';
import { COUNTS } from './title.mjs';
import { undecided } from './bracket.mjs';
import { shortGroup, groupName, stageTag } from './stage.mjs';

export const HEADLINE_LEAGUES = new Set(Object.keys(PRESTIGE).filter(k => PRESTIGE[k] >= 0.2));
// A game this big or more leads the day (set on every day of 2026-10 to 2027-01: about three in five have one).
export const HEADLINE_MIN = 0.6;

// Games a side plays a week, by league or sport: how fast a league goes through its pairs.
const A_WEEK = { basketball: 3.5, baseball: 6, soccer: 1, football: 1, tpbl: 1.5, cpbl: 4 };
// The rivalries people here know by name, both ways round.
const RIVALS = [
  ['laliga', /real madrid/i, /barcelona/i, '西班牙國家德比', 'El Clásico'],
  ['laliga', /real madrid/i, /atl[eé]tico/i, '馬德里德比', 'Madrid derby'],
  ['epl', /manchester united|man united/i, /liverpool/i, '雙紅會', 'North West derby'],
  ['epl', /manchester united|man united/i, /manchester city|man city/i, '曼徹斯特德比', 'Manchester derby'],
  ['epl', /arsenal/i, /tottenham/i, '北倫敦德比', 'North London derby'],
  ['epl', /liverpool/i, /everton/i, '默西塞德德比', 'Merseyside derby'],
  ['seriea', /^inter|internazionale/i, /^(ac )?milan/i, '米蘭德比', 'Milan derby'],
  ['seriea', /^inter|internazionale/i, /juventus/i, '義大利國家德比', "Derby d'Italia"],
  ['bundesliga', /bayern/i, /dortmund/i, '德國國家德比', 'Der Klassiker'],
  ['ligue1', /paris saint|psg/i, /marseille/i, '法國國家德比', 'Le Classique'],
  ['nba', /lakers/i, /celtics/i, '世紀宿敵', 'A rivalry for the ages'],
  ['mlb', /yankees/i, /red sox/i, '百年宿敵', 'A rivalry for the ages'],
  ['mlb', /dodgers/i, /giants/i, '百年宿敵', 'Old rivals'],
  ['cpbl', /brothers|兄弟/i, /lions|統一/i, '象獅大戰', 'Old rivals']
];
const nameOf = s => String(s?.en || s?.name || '');
export const rivalryOf = e => {
  const [a, b] = [nameOf(e.away), nameOf(e.home)];
  const r = RIVALS.find(([l, x, y]) => l === e.league && ((x.test(a) && y.test(b)) || (x.test(b) && y.test(a))));
  return r ? { zh: r[3], en: r[4] } : null;
};
// The slot a US network gave it, where most of the league's games are only on their teams' own channels.
const slotOf = e => (!['nba', 'mlb'].includes(e.league) ? 0 : /\b(ABC|Fox|FOX)\b/.test(e.tv || '') ? 1 : /\b(ESPN|NBC|Prime Video|TNT|TBS)\b/.test(e.tv || '') ? 0.6 : /NBA TV/.test(e.tv || '') ? 0.2 : 0);

// A side's place among its whole league's by results: 0 the last, 1 the first.
const standing = all => r => all.filter(x => x.rate < r.rate).length / (all.length - 1);
const rated = table => Object.values(table || {}).filter(r => Number.isFinite(r.rate));

// How many days pass, on average, between two of a league's games with sides at least this good
// (each side's place by its results, picks.mjs tableIndex `rate`; the lesser side counts for more);
// null with no table, or too early in it to say.
export function howOften(e, tables = {}) {
  const table = tables[e.league] || {};
  const [a, h] = [table[e.away?.id], table[e.home?.id]];
  const all = rated(table);
  if (!Number.isFinite(a?.rate) || !Number.isFinite(h?.rate) || all.length < 5) return null;
  const at = standing(all);
  const good = (x, y) => 0.6 * Math.min(x, y) + 0.4 * Math.max(x, y);
  const places = all.map(at);
  const mine = good(at(a), at(h));
  let better = 0;
  for (let i = 0; i < places.length; i++) for (let j = i + 1; j < places.length; j++) if (good(places[i], places[j]) >= mine - 1e-9) better++;
  const share = Math.max(1, better) / ((places.length * (places.length - 1)) / 2);
  const aDay = (all.length * (A_WEEK[e.league] || A_WEEK[LEAGUES[e.league]?.sport] || 1)) / 14;
  return 1 / (share * aDay);
}
// 0 for a game its league has every day, 1 for one it has every two months.
const rarity = days => Math.max(-0.2, Math.min(1, Math.log(days) / Math.log(60)));

// How big a game is, and why: { score, why: ['final' | 'big' | 'race' | 'rivals' | 'stakes' | 'top' | 'clubs' | 'slot'] }.
export function bigness(e, { tables = {}, onTv = null } = {}) {
  const league = (PRESTIGE[e.league] ?? 0.1) / 0.5;
  if (e.kind !== 'match') return e.sessionKey === 'Race' ? { score: league * 1.2, why: ['race'] } : { score: 0, why: [] };
  // (A preseason or all-star game, or a side not known yet: nothing to say of it.)
  if (undecided(e.home) || undecided(e.away) || (!bigGame(e) && !COUNTS(e))) return { score: 0, why: [] };
  const why = [];
  let s = 0.4;
  if (finalGame(e)) (s += 1.3), why.push('final');
  else if (bigGame(e)) (s += 0.6), why.push('big');
  if (rivalryOf(e)) (s += 0.45), why.push('rivals');
  const rows = [e.away, e.home].map(x => tables[e.league]?.[x?.id]);
  if (!why.includes('final') && !why.includes('big')) {
    // (A cup's group phase is short: nearly every game of it is one of the last ones.)
    if (!LEAGUES[e.league]?.cup && rows.every(r => r?.stake === 1)) (s += 0.35), why.push('stakes');
    // (Its first weeks' table is mostly luck: counted for its share of ten games.)
    const days = howOften(e, tables);
    if (days != null) {
      const known = Math.min(1, Math.min(...rows.map(r => r.gp ?? 10)) / 10);
      const r = rarity(days);
      s += 0.75 * r * known;
      const at = standing(rated(tables[e.league]));
      if (r * known >= 0.3 && rows.every(x => at(x) >= 0.65)) why.push('top');
    }
  }
  const famous = [e.home, e.away].filter(x => bigClub(e.league, x)).length;
  s += 0.1 * famous + 0.4 * Math.max(starOf(e.league, e.home), starOf(e.league, e.away));
  if (famous === 2) why.push('clubs');
  const slot = slotOf(e);
  s += 0.25 * slot;
  if (slot >= 0.6) why.push('slot');
  if (Number.isFinite(e.fav) && e.fav > 0) {
    const [even, sure] = LEAGUES[e.league]?.sport === 'soccer' ? [0.4, 0.8] : [0.5, 0.85];
    s += 0.12 * Math.min(1, Math.max(0, (sure - e.fav) / (sure - even)));
  }
  const hour = new Date(Date.parse(e.start) + 8 * 3_600_000).getUTCHours();
  s += hour >= 18 && hour <= 23 ? 0.08 : hour < 6 ? -0.05 : 0;
  if (onTv?.(e)) s += 0.12;
  return { score: Math.round(league * s * 1000) / 1000, why };
}
// The day's headline: { event, why, score }, or null. A game over leads only once no other big one is left.
export function headline(events, { tables = {}, onTv = null, min = HEADLINE_MIN } = {}) {
  return (
    events
      .filter(e => !e.status?.void)
      .map(e => ({ event: e, ...bigness(e, { tables, onTv }) }))
      .filter(x => x.score >= min && x.why.length)
      .sort((x, y) => (x.event.status?.state === 'post') - (y.event.status?.state === 'post') || y.score - x.score || Date.parse(x.event.start) - Date.parse(y.event.start))[0] || null
  );
}

// (Kept with the words before it: on a narrow phone a line never starts with the dot.)
const DOT = '\u00a0· ';
// Why, as a broadcaster would bill it: the occasion, then what's in it (西班牙國家德比 · 榜首大戰;
// 西區四強卡位戰 · 第 4 名挑戰第 2 名): Jay 12-28, "make the reason more fancier"; nothing only an
// American would care for (全美轉播), as the reader is in Taiwan. Only what the
// table and the fixture say, never a boast that may not hold.
export function headlineWords({ event: e, why }, sides, { tables = {}, lang = 'zh' } = {}) {
  const en = lang === 'en';
  const W = (zh, eng) => (en ? eng : zh);
  const has = k => why.includes(k);
  if (has('race')) return '';
  const [bill, places] = has('top') ? placesOf(e, sides, tables, en) : ['', ''];
  // (Its round is on the card's foot, a series' score after this line.)
  if (has('final')) return W('爭冠之戰', 'The title on the line');
  if (has('big')) return W('晉級之戰', 'A place in the next round at stake');
  if (has('rivals')) return [rivalryOf(e)[en ? 'en' : 'zh'], places].filter(Boolean).join(DOT);
  if (has('stakes')) return [W('季末卡位戰', 'The final push'), places || W('每一場都算數', 'every point counts')].join(DOT);
  if (places) return [bill, places].join(DOT);
  if (has('clubs')) return W(`豪門對決${DOT}重量級戲碼`, 'Heavyweights collide');
  // (A league's showcase slot on American TV says nothing to a reader in Taiwan (Jay 12-28): a
  // featured game, and where the two stand when the table says.)
  if (has('slot')) {
    const known = sides.every(s => tables[e.league]?.[s.id]);
    return [W('精選對戰', 'Featured game'), known ? placesOf(e, sides, tables, en)[1] : ''].filter(Boolean).join(DOT);
  }
  // One of the top four against a side below it has something to lose; two lower down, points to win.
  const rows = sides.map(s => tables[e.league]?.[s.id]);
  if (!rows.every(Boolean)) return '';
  const high = rows.some(r => r.pos <= 4);
  return [high ? W('爆冷警報', 'Upset watch') : W('積分爭奪戰', 'Points on the line'), placesOf(e, sides, tables, en)[1]].join(DOT);
}
// The two sides' places as a contest: [what it's billed as, the places]. The lower side takes on the higher.
function placesOf(e, sides, tables, en) {
  const table = tables[e.league];
  const [hi, lo] = sides.map(s => table[s.id]).sort((a, b) => a.pos - b.pos);
  const split = new Set(Object.values(table).map(r => r.group)).size > 1;
  const group = r => (!split || !r.group ? '' : shortGroup(groupName(r.group, en ? 'en' : 'zh')).replace(/^國家美式足球聯會$/, '國聯').replace(/^美式足球聯會$/, '美聯'));
  const nth = n => (en ? `${n}${['th', 'st', 'nd', 'rd'][n % 10 < 4 && Math.floor(n / 10) !== 1 ? n % 10 : 0]}` : `第 ${n} 名`);
  const four = lo.pos <= 4;
  if (hi.group !== lo.group && split) {
    const lead = hi.pos === 1 && lo.pos === 1;
    if (en) return [lead ? 'Leaders collide' : four ? 'Clash of the powers' : 'Big-time showdown', `${group(hi)} ${nth(hi.pos)} v ${group(lo)} ${nth(lo.pos)}`];
    return [lead ? '龍頭對決' : four ? '強權對決' : '強強對決', `${group(hi)}${nth(hi.pos)}對上${group(lo)}${nth(lo.pos)}`];
  }
  const g = group(hi);
  if (hi.pos === 1 && lo.pos === 2) return en ? ['Battle for the top', `1st v 2nd${g ? ` in the ${g}` : ''}`] : [`${g}榜首大戰`, '第 1 名對上第 2 名'];
  const bill = en ? (four ? `${g ? `${g} ` : ''}top-four clash` : `${g ? `${g} ` : ''}showdown`) : `${g}${four ? '四強卡位戰' : '強強對決'}`;
  const top = hi.pos === 1 ? (en ? 'the leaders' : '榜首') : nth(hi.pos);
  return [bill[0].toUpperCase() + bill.slice(1), en ? `${nth(lo.pos)} takes on ${top}` : `${nth(lo.pos)}挑戰${top}`];
}
