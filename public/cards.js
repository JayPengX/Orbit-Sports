// The tabs' own pieces, drawn with the kit's classes (orbit.css "Premium
// layer": .q-page-head, .q-hero-card, .q-tag, .q-rail): the page head, the
// hero game, a finished game's score card, a sport's tile. Markup only: what
// a game is (onAir, sessionStatus, picks, standings) is decided elsewhere.
import * as kitUI from '#kit/ui.mjs';
import { el, ctx, sidesOf, homeName, logo, personPic, statusText, breakTick, timeText, seriesText, scoreText, raceFlag, sessionTag, watchLink, leagueMark, winners, tvLine, f1Brief, shortLeague } from './ui.js';
import { channelsOf, watchOf, watchLinkOf } from './lib/tv.mjs';
import { ALT_VIEW } from './lib/broadcast.mjs';
import { leagueLogo, leagueLogoDark } from './lib/leagues.mjs';
import { onAir } from './lib/espn.mjs';
import { stageTag, stageOf } from './lib/stage.mjs';

// An icon from the kit.
export const icon = name => kitUI.icons[name] || '';
const en = () => ctx.locale === 'en';

// The page's head: a title, an action at the right.
export function pageHead(title, action = null) {
  return el('header', { class: 'q-page-head sp-head' }, [el('div', { class: 'sp-head-text' }, [kitUI.navTitle(title)]), action]);
}
// A sport's colour: tiles and the hero's ground.

// A game's TV channels on the hero (the first two real broadcasts: no 球員視角 or 數據視角; a guess past ELTA's list says so).
function channelNames(e, n = 2) {
  if (!e || e.status?.void || e.status?.state === 'post') return [];
  return channelsOf(e)
    .filter(b => !ALT_VIEW.has(b.audio))
    .slice(0, n)
    .map(b => `${b.short?.[en() ? 'en' : 'zh'] || b.zh || ''}${b.guess ? (en() ? ' (est.)' : '（預估）') : ''}`)
    .filter(Boolean);
}

// The hero's foot, three kinds of thing apart: the competition (its name
// strong, the stage after it), where it's on (a TV mark), and the reader's own
// mark (追蹤中 / 推薦) as a pill at the right edge.
function heroFoot(e, { mine, picked }) {
  const stage = e.kind === 'match' ? stageTag(e, ctx.locale) : '';
  const league = shortLeague(e.league);
  // A cup's tag starts with the cup's own name ("NBA 盃 · 小組賽"): that is the competition.
  const cup = stageOf(e).key === 'cup' && stage ? stage.split(' · ') : null;
  const [name, sub] = cup ? [cup[0], cup.slice(1).join(' · ')] : [league, stage];
  const tv = channelNames(e);
  const mark = mine ? ['star', en() ? 'Following' : '追蹤中'] : picked ? [kitUI.icons?.ai ? 'ai' : 'spark', en() ? 'Pick' : '推薦'] : null;
  return el('div', { class: 'hc-foot' }, [
    el('span', { class: 'hc-comp' }, [el('b', { text: name }), sub ? el('span', { text: sub }) : null]),
    tv.length ? el('span', { class: 'hc-tv' }, [el('span', { class: 'hc-tv-ico', 'aria-hidden': 'true', html: icon('tv') }), el('span', { text: tv.join(en() ? ', ' : '、') })]) : null,
    mark ? el('span', { class: `hc-mark${mine ? ' mine' : ''}` }, [el('span', { 'aria-hidden': 'true', html: icon(mark[0]) }), el('span', { text: mark[1] })]) : null
  ]);
}

const sidePic = side => (side?.athlete ? personPic(side, side.league, 'hc-pic round') : logo(side?.logo, side?.name, 'hc-pic'));

// The hero: the one game to watch. A live game's scores carry the kit's live
// attribute so they tick as every row's do.
export function heroGame(e, { eyebrow = '', picked = false, mine = false, onOpen } = {}) {
  const live = e.status?.state === 'in';
  const post = e.status?.state === 'post';
  // Past its hour and not under way yet (the broadcast's intro): on air, about
  // to start, as its row says (onAir), never 下一場 at its start time.
  const starting = !live && e.status?.state === 'pre' && onAir(e);
  const card = el('div', { class: `q-hero-card q-press hero-game${live || starting ? ' is-live' : ''}`, role: 'button', tabindex: '0', onclick: () => onOpen(e) });
  card.addEventListener('keydown', ev => (ev.key === 'Enter' || ev.key === ' ') && (ev.preventDefault(), onOpen(e)));
  const status = starting ? (en() ? 'Starting' : '即將開賽') : live || post || e.status?.void ? statusText(e) : timeText(e);
  card.append(
    el('div', { class: 'hc-top' }, [
      el('span', { class: 'q-hc-eyebrow' }, [live || starting ? el('i', { class: 'hc-dot', 'aria-hidden': 'true' }) : el('span', { class: 'hc-ico', html: icon(post ? 'check' : 'clock') }), el('span', { text: eyebrow || (live ? (en() ? 'Live now' : '正在進行') : starting ? (en() ? 'On air' : '轉播中') : post ? (en() ? 'Final' : '已結束') : en() ? 'Up next' : '下一場') })]),
      live && e.league === 'f1' ? null : el('span', { class: 'hc-status num', text: status, ...(live ? breakTick(e, status) : {}) })
    ])
  );
  if (e.kind === 'match') {
    const w = winners(e);
    for (const side of sidesOf(e))
      card.append(
        el('div', { class: `hc-side${(side === e.home ? w.home : w.away) ? ' win' : ''}` }, [
          el('span', { class: 'hc-logo' }, [sidePic({ ...side, league: e.league })]),
          homeName(el('strong', { class: 'hc-name', text: side.short || side.name }), e, side),
          post && (side === e.home ? w.home : w.away) ? el('span', {class:'hc-result', text:en() ? 'Won' : '勝'}) : null,
          live || post ? el('b', { class: 'hc-score num', 'data-q-live': live ? `sc:${e.league}:${e.id}:${side.id}` : null, text: scoreText(side.score) }) : null
        ])
      );
    const line = seriesText(e);
    if (line) card.append(el('p', { class: 'q-hc-sub', text: line }));
  } else {
    card.append(el('div', { class: 'hc-event' }, [raceFlag(e, 'big'), el('strong', { class: 'q-hc-title', text: e.sessionKey || !e.session ? e.name : `${e.name} · ${e.session}` }), sessionTag(e)]));
    if (e.venue) card.append(el('p', { class: 'q-hc-sub', text: e.venue }));
    // An F1 session on now: its lap (or time left) and top three, as its row has them.
    const brief = live ? f1Brief(e) : null;
    if (brief) card.append(el('div', { class: 'hc-brief' }, [brief]));
  }
  card.append(heroFoot(e, { mine, picked }));
  // 觀看 while it's on (or within half an hour of its start), straight into ELTA.tv's or Apple TV's app.
  const b = !e.status?.void && (live || (e.status?.state === 'pre' && Date.parse(e.start) - Date.now() < 30 * 60_000)) ? watchLinkOf(e, watchOf(e)) : null;
  if (b)
    card.append(
      el('div', { class: 'q-hc-row' }, [
        watchLink(b, { class: 'q-hc-btn', onclick: ev => ev.stopPropagation(), 'aria-label': `${en() ? 'Watch on' : '觀看'} ${b[en() ? 'en' : 'zh']}` }, [el('span', { class: 'hc-play', 'aria-hidden': 'true', html: icon('play') }), el('span', { text: en() ? 'Watch' : '觀看' }), el('small', { text: b.short?.[en() ? 'en' : 'zh'] || '' })])
      ])
    );
  return card;
}

// A finished game as a small card for a rail: the league, both sides with
// their scores (the winner's strong), where it can be watched again.
export function scoreCard(e, onOpen) {
  // (A play-off side the league lists as TBD: as the bracket has it, as a list's row does; app.js withOptions.)
  e = ctx.withOptions?.(e) || e;
  const w = e.kind === 'match' ? winners(e) : null;
  const side = (s, win) => el('span', { class: `sc-side${win ? ' win' : ''}` }, [s.athlete ? personPic(s, e.league, 'sm round') : logo(s.logo, s.name, 'sm'), homeName(el('span', { class: 'sc-name q-fit', text: s.short || s.name }), e, s), el('b', { class: 'num', text: e.status.void || e.status.state === 'pre' ? '' : scoreText(s.score) })]);
  const champ = e.kind !== 'match' ? (e.sessionKey ? e.sessions?.find(x => x.abbr === e.sessionKey) : e.sessions?.at(-1))?.field?.[0] : null;
  return el('button', { class: `score-card q-press${e.status?.state === 'in' && !e.status.void ? ' live' : ''}`, type: 'button', disabled: e.status?.void ? true : null, onclick: () => onOpen(e) }, [
    el('span', { class: 'sc-top' }, [leagueMark(e.league, 'lg-mark xs'), el('span', { text: shortLeague(e.league) }), el('small', { text: statusText(e), ...breakTick(e) })]),
    ...(e.kind === 'match'
      ? sidesOf(e).map(s => side(s, s === e.home ? w.home : w.away))
      : [el('span', { class: 'sc-event' }, [raceFlag(e), el('strong', { text: e.name })]), champ ? el('span', { class: 'sc-champ' }, [personPic(champ, e.league, 'sm round'), el('span', { text: champ.short || champ.name })]) : sessionTag(e)]),
    tvLine(e)
  ]);
}

// First run: a sport as a colour tile, its leagues' marks inside, + or its
// place in the order once tapped.
// First run's sport, a row of one list (app.js sportPicker): its leagues' marks, its name over its
// leagues' names, and + (its place in the order once picked); picked, its leagues' chips under it.
export function sportRow({ key, name, line, marks, order, onclick, leagues }) {
  const head = el('button', { class: `sp-row q-press${order ? ' on' : ''}`, type: 'button', 'aria-pressed': String(Boolean(order)), onclick }, [
    el('span', { class: 'sc-marks' }, marks),
    el('span', { class: 'sp-text' }, [el('strong', { text: name }), el('small', { text: line })]),
    el('b', { class: 'sc-badge num', 'aria-hidden': 'true', text: order ? String(order) : '+' })
  ]);
  return el('div', { class: `sp-item${order ? ' on' : ''}`, 'data-sport': key }, [head, leagues ? el('div', { class: 'q-chips wrap sp-leagues', 'data-noswipe': '' }, leagues) : null]);
}

// 聯賽: a followed league as the kit's tile for a rail; a tap opens it in 賽事.
export function leagueTile(key, onOpen) {
  const name = shortLeague(key);
  const tile = kitUI.leagueTile({ logo: leagueLogo(key), name, onOpen: () => onOpen(key) });
  // The tile turns dark grey in dark mode: the league's dark-screen logo there.
  const img = tile.querySelector('.q-logo img');
  const dark = leagueLogoDark(key);
  if (img && dark) {
    const pic = el('picture', { class: 'q-logo-pic' });
    img.replaceWith(pic);
    pic.append(el('source', { srcset: dark, media: '(prefers-color-scheme: dark)' }), img);
  }
  return tile;
}
