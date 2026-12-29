// Orbit Sports' shared pieces: small DOM helpers, days and times, event
// rows, sheets. `ctx` is filled by app.js (the text, the state and the
// actions rows and sheets call).
import { LEAGUES, SPORTS, leagueName, leagueLogo, leagueLogoDark } from './lib/leagues.mjs';
import { sidesInOrder } from '#kit/catalog.mjs';
import { logoPicture, countryFlag, flagUrl, flagEmoji, f1Driver } from '#kit/logos.mjs';
import { keptTiming, cutoutFace, flagNow } from './lib/f1.mjs';
import { espnHeadshot, espnCollegeHeadshot, smallPhoto, isFlag, isCutout, personPhoto } from '#kit/photos.mjs';
import { liveLabel, liveNote, closeLabel, goalHead, withTimeout, liveParts } from './lib/live.mjs';
import { stageTag } from './lib/stage.mjs';
import { pickKind } from './lib/follows.mjs';
import { badgeOf } from './lib/leaders.mjs';
import { otherName } from './lib/compname.mjs';
import { AUDIO_NAMES, hasAudio, ALT_VIEW } from './lib/broadcast.mjs';
import { freshHeadshot, SESSION_NAMES, espnSummary, onAir, roundTag } from './lib/espn.mjs';
import * as kitQ from '#kit/orbit.mjs';
import * as kitUI from '#kit/ui.mjs';
import { addDays } from '#kit/format.mjs';
import { channelsOf, watchOf, watchLinkOf, replayHint } from './lib/tv.mjs';
import { seriesLineZh } from './lib/statnames.mjs';
import { fold } from './lib/text.mjs';
import { keepPictures } from './lib/pictures.mjs';

export const ctx = { t: k => k, locale: 'zh', state: null, openEvent: () => {}, openTeam: () => {}, openPlayer: () => {} };

// Elements: the kit's (ui.mjs h).
export const el = kitUI.h;
// replaceChildren, skipping the null and false left by conditional pieces.
// A child drawn again as the same node (the date strip) stays where it is,
// never taken out and put back: that lost its scroll and closed an open picker.
// A picture drawn again the same (a logo, a headshot) is the one already on
// screen, moved over (lib/pictures.mjs keepPictures, swapped: a part kept
// to be put back keeps one): a new <img>, even of a file the phone
// holds, is blank a frame or more while it decodes, and every live refresh
// (the game sheet's every few seconds, the lists' scores) flashed every logo.
// A table drawn again the same (its card and its columns), as a live game's
// box score every few seconds: the card on screen kept, its cells changed in
// place, so a table swiped sideways stays where it was and a finger on it
// isn't cut off (Jay 2026-11-14: "scrolling this always redraw and reset my
// scroll"; a table taken out and put back loses its scroll, so it never
// moves). Matched by its card's class and title.
const SCROLLERS = '.table-wrap';
const cardSig = n => (n.nodeType === 1 ? `${n.className}|${n.querySelector('.card-h, .mini-h, .box-head, h3, h4')?.textContent || ''}` : '');
// A part drawn again exactly as it was drawn before (the same HTML out of
// el()): the one on screen kept, untouched, the new one never put in. Every
// live beat (a game's sheet every 5 s) drew every card anew: in 30 s of a
// live NBA game 291 parts came out and went back in, each one's names fitted
// again, its pictures and charts drawn again, the page a moment shorter and
// back: on an iPhone the sheet jumped every few seconds (Jay 12-18: "fix it
// for good"). Compared with what the part was when drawn (`built`), not with
// what it is now (a name fitted, a chart drawn after it went in). Only the
// parts that changed are swapped.
const built = new WeakMap();
function keepSame(node, list) {
  const olds = [...node.children].flatMap(c => (c.classList.contains('q-flow-col') ? [...c.children] : [c])).filter(o => built.has(o));
  const used = new Set(list);
  list.forEach((k, i) => {
    if (k.nodeType !== 1 || k.parentNode === node || k.parentNode?.parentNode === node || built.has(k)) return;
    const html = k.outerHTML;
    const o = olds.find(x => !used.has(x) && built.get(x) === html);
    if (!o) {
      built.set(k, html);
      // (Its own parts too, as drawn: a game's sheet is first put in whole, a stack of cards, and
      // its first live beat puts the cards into that stack: none of them known, every one was
      // swapped, and the sheet jumped once on opening, Jay 12-28: "still jump once".)
      for (const c of k.children || []) if (c.nodeType === 1 && !built.has(c)) built.set(c, c.outerHTML);
      return;
    }
    used.add(o);
    list[i] = o;
  });
}
function keepScrollers(node, list) {
  const olds = [...node.children].flatMap(c => (c.classList.contains('q-flow-col') ? [...c.children] : [c]));
  if (!olds.some(o => o.querySelector(SCROLLERS))) return;
  const used = new Set(list);
  list.forEach((k, i) => {
    if (k.nodeType !== 1 || k.parentNode === node || !k.querySelector(SCROLLERS)) return;
    const sig = cardSig(k);
    const o = olds.find(x => !used.has(x) && cardSig(x) === sig);
    if (!o || attrs(o) !== attrs(k) || o.childNodes.length !== k.childNodes.length) return;
    used.add(o);
    if (built.has(k)) built.set(o, built.get(k));
    const [a, b] = [[...o.childNodes], [...k.childNodes]];
    a.forEach((n, j) => morph(n, b[j]));
    list[i] = o;
  });
}
// (A class a scroll puts on a table, scrolls or more-right, isn't a difference.)
const attrs = n => [...n.attributes].map(a => `${a.name}=${a.name === 'class' ? a.value.split(/\s+/).filter(c => !/^(scrolls|more-)/.test(c)).join(' ') : a.value}`).join('\u0001');
// The page as drawn, made like the new drawing with the least change: a
// node the same kept (its scroll, its handlers), text changed in place, an
// element whose tag, attributes or children's count differ replaced whole.
export function morph(old, neu) {
  if (old === neu) return;
  // A node kept across draws (the league rail): put in whole, never patched
  // from (its chips moved into the old one, the kept rail lost them: a rail
  // reordered with as many chips showed five of fifteen).
  if (neu.__kept) return old.replaceWith(neu);
  if (old.nodeType !== neu.nodeType || old.nodeName !== neu.nodeName) return old.replaceWith(neu);
  // (The bracket: its own, keeping its swipe and lines.)
  if (old.__patch && neu.__patch) return void old.__patch(neu);
  if (old.nodeType === 3) {
    if (old.nodeValue !== neu.nodeValue) old.nodeValue = neu.nodeValue;
    return;
  }
  if (old.nodeType !== 1 || old.isEqualNode(neu)) return;
  // (A table's scrolling box kept whatever comes in it: its rows anew when a player came on.)
  if (old.matches(SCROLLERS) && attrs(old) === attrs(neu) && old.childNodes.length !== neu.childNodes.length) return void old.replaceChildren(...neu.childNodes);
  if (attrs(old) !== attrs(neu) || old.childNodes.length !== neu.childNodes.length) return old.replaceWith(neu);
  const [a, b] = [[...old.childNodes], [...neu.childNodes]];
  a.forEach((n, i) => morph(n, b[i]));
}
export function put(node, ...kids) {
  const list = kids.flat().filter(k => k != null && k !== false).map(k => (typeof k === 'string' ? document.createTextNode(k) : k));
  keepSame(node, list);
  keepScrollers(node, list);
  // (Kept too: one already here inside a column of a laid-out .q-flow, as a live game's 概況 on a wide screen.)
  const keep = new Set(list.filter(k => k.parentNode === node || (k.parentNode?.parentNode === node && k.parentNode.classList?.contains('q-flow-col'))));
  keepPictures(node, list, keep);
  // (A flow's parts: the kit's, the ones kept never taken out of their columns and put back.)
  if (kitUI.flowPut && node.classList?.contains('q-flow') && list.every(k => k.nodeType === 1)) return kitUI.flowPut(node, list);
  if (!keep.size) node.replaceChildren(...list);
  else {
    for (const c of [...node.childNodes]) if (!keep.has(c)) c.remove();
    let at = node.firstChild;
    for (const k of list) k === at ? (at = at.nextSibling) : node.insertBefore(k, at);
  }
  // (A tab's sections in columns: dealt once they're on the page, cols.)
  // (Or the columns themselves given new sections: a live game's 概況 refreshed in place.)
  if (node.classList?.contains('q-flow')) kitUI.flowColumns(node);
  else if (list.some(k => k.classList?.contains('q-flow'))) kitUI.flowColumns(node);
}
// Every screen (Orbit-Core DESIGN.md §10): on a wide screen a page's
// sections stand in two columns, each a phone's width: what the tab answers
// on the left, what goes with it on the right; on a phone, one column in the
// same order. One side empty: the other alone, a phone's column, centred.
export function cols(left, right) {
  // (Jay 2026-11-01, an iPad: the answer's column long and the other's one
  // shelf, half the screen empty.) The sections in the phone's order, dealt
  // into columns once on the page (put → the kit's flowColumns): each to
  // the shortest column so far; upright, one column as before.
  const l = left.flat().filter(Boolean);
  const r = right.flat().filter(Boolean);
  if (!l.length && !r.length) return null;
  // (Both sides: upright, spaced as the old two-column grid was, its first
  // section's margin kept inside; one side: a plain block as before.)
  const flow = el('div', { class: `q-flow tab-flow${l.length && r.length ? ' tab-flow-both' : ''}` }, [...l, ...r]);
  // (A lead game atop a column: its card level with the card under the section title beside it,
  // as on the board, never with the title; Jay 12-03, an iPad upright "unbalanced, ugly".)
  if (l.length && r.length && typeof ResizeObserver === 'function') {
    const ro = new ResizeObserver(() => (flow.isConnected ? headRoom(flow) : ro.disconnect()));
    ro.observe(flow);
  }
  return flow;
}
// 首頁 on a tablet on its side or a computer (q-w3; Jay 2026-11-06, an iPad,
// twice: "not aligned still ugly"). A board of three even tracks, one gap
// everywhere, so every edge lines up: the day's lead pieces (the lead game,
// 正在進行, 我的比賽) a track each in pairs, as tall as each other, their card
// tops level with the side's; my leagues and teams in the third track; the
// rest (更多賽事, 已結束: `low`) under the lead pieces, their cards on the same
// tracks, or across all three when that leaves less empty (settleBoard).
// Narrower screens: cols, as before (the phone untouched: this builds only on q-w3).
export function homeBoard(main, side, pairs = new Set(), low = []) {
  const m = main.flat().filter(Boolean);
  const s = side.flat().filter(Boolean);
  const w = low.flat().filter(Boolean);
  if (!m.length && !s.length && !w.length) return null;
  // (Each run of lead pieces in twos; an odd one out the column's width.)
  let run = [];
  const close = () => {
    run.forEach((x, i) => x.classList.toggle('hb-full', run.length % 2 === 1 && i === run.length - 1));
    run = [];
  };
  for (const x of m) {
    if (pairs.has(x)) run.push(x);
    else (close(), x.classList.add('hb-full'));
  }
  close();
  const body = m.length ? el('div', { class: 'hb-main' }, m) : null;
  // (Always there, empty or not: a side piece may drop into it, settleBoard.)
  const under = el('div', { class: 'hb-low' }, w);
  const left = el('div', { class: 'hb-left' }, [body, under]);
  // (What follows the side's first piece, 我的球隊, may go under the lead pieces when the side runs long.)
  s.slice(1).forEach(x => x.classList.add('hb-drop'));
  const aside = s.length ? el('div', { class: 'hb-side' }, s) : null;
  const board = el('div', { class: `home-board${(body || w.length) && aside ? '' : ' solo'}` }, [left, aside]);
  // (Settled as it is drawn, shown, or changes size: a tab opened later, a picture in.)
  if (typeof ResizeObserver === 'function') {
    let was = '';
    const size = () => {
      const r = board.getBoundingClientRect();
      return `${Math.round(r.width)}x${Math.round(r.height)}`;
    };
    const ro = new ResizeObserver(() => {
      if (!board.isConnected) return ro.disconnect();
      if (size() !== was) settleBoard(board), (was = size());
    });
    ro.observe(board);
  }
  return board;
}
// The board's choices, measured: the lead game's card dropped level with the
// cards under section titles beside it (--hb-head); 我的球隊 in the side or
// under the lead pieces; 更多賽事/已結束 under the lead pieces (two tracks) or
// across all three under everything (`wide`): whichever leaves least of the
// screen empty.
// (Room under a paired list's rows, in px, past which it keeps its own height.)
export const SHORT_ROOM = 96;
// How far a section's card sits under its top (its title's room), as --hb-head on root.
function headRoom(root) {
  const sec = root.querySelector('.q-section > .q-section-head');
  const head = sec ? sec.nextElementSibling?.getBoundingClientRect().top - sec.parentElement.getBoundingClientRect().top : 0;
  root.style.setProperty('--hb-head', `${Math.max(0, Math.round(head || 0))}px`);
}
export function settleBoard(board) {
  if (!board?.isConnected) return;
  headRoom(board);
  const main = board.querySelector('.hb-main');
  const low = board.querySelector('.hb-low');
  const side = board.querySelector('.hb-side');
  // (Measured afresh: what sat under the lead game back in the side first.)
  main?.classList.remove('under');
  for (const x of main ? main.querySelectorAll(':scope > .hb-drop') : []) side?.append(x);
  // A list paired with a taller lead piece: stretched level with it only
  // while that's no more than a little room under its rows, never a tall
  // empty box under one row (Jay 2026-11-11, 我的比賽 beside 下一場).
  for (const sec of main ? main.querySelectorAll(':scope > .q-section:not(.hb-full)') : []) {
    const card = sec.lastElementChild;
    if (!card) continue;
    sec.classList.remove('hb-short');
    const level = card.getBoundingClientRect().height;
    sec.classList.add('hb-short');
    const own = card.getBoundingClientRect().height;
    sec.classList.toggle('hb-short', level - own > Math.max(SHORT_ROOM, level * 0.4));
  }
  if (!low || !side || board.classList.contains('solo')) return;
  const drops = [...board.querySelectorAll('.hb-drop')];
  const gap = parseFloat(getComputedStyle(board).rowGap) || 0;
  const hOf = n => (n && n.childElementCount ? n.getBoundingClientRect().height : 0);
  // (Empty area in track-heights: two tracks under the lead pieces, one under the side.)
  const empty = wide => {
    const top = hOf(main);
    const sh = hOf(side);
    const lh = hOf(low);
    if (wide) return sh > top ? (sh - top) * 2 : top - sh;
    const left = top + (top && lh ? gap : 0) + lh;
    return left > sh ? left - sh : (sh - left) * 2;
  };
  const tries = [];
  for (const drop of drops.length ? [false, true] : [false]) {
    for (const wide of [false, true]) {
      if (drop) drops.forEach(x => low.append(x));
      else drops.forEach(x => side.append(x));
      if (wide && !low.childElementCount) continue;
      board.classList.toggle('wide', wide);
      tries.push({ drop, wide, empty: empty(wide) });
    }
  }
  // (Ties: the side as it was, under the lead pieces.)
  const best = tries.reduce((a, b) => (b.empty < a.empty - 1 ? b : a));
  drops.forEach(x => (best.drop ? low : side).append(x));
  board.classList.toggle('wide', best.wide);
  // The lead game beside a far longer list (推薦, 我的比賽) stood over a hole
  // as tall as itself: 我的球隊 goes in its track, under it, when that leaves
  // the board less empty (Jay 12-18, an iPad: "the UI's weakness").
  const hero = main?.querySelector(':scope > .q-hero-card:not(.hb-full)');
  const mate = hero?.nextElementSibling;
  if (drops.length !== 1 || !mate?.classList.contains('q-section') || mate.classList.contains('hb-full')) return;
  if (mate.getBoundingClientRect().bottom - hero.getBoundingClientRect().bottom < 2 * SHORT_ROOM) return;
  const before = slack(board);
  const [drop] = drops;
  const home = drop.parentElement;
  mate.after(drop);
  main.classList.add('under');
  if (slack(board) < before - 1) return;
  main.classList.remove('under');
  home.append(drop);
}
// The board's empty area: each of its three tracks down to the board's foot,
// less what its pieces cover (a hole between pieces counts as one under them).
function slack(board) {
  const b = board.getBoundingClientRect();
  const track = b.width / 3;
  let covered = 0;
  for (const n of board.querySelectorAll(':scope :is(.hb-main, .hb-side, .hb-low) > *')) {
    const r = n.getBoundingClientRect();
    const a = Math.max(0, Math.floor((r.left - b.left + 2) / track));
    const z = Math.min(2, Math.floor((r.right - b.left - 2) / track));
    if (r.height && z >= a) covered += r.height * (z - a + 1);
  }
  return 3 * b.height - covered;
}
// Like cards of a list (a day's leagues, the teams followed) in as many
// columns as the screen has room for, each card to the shortest so far, so
// they read left to right, top to bottom as on a phone. weight: a card's
// rough height.
export function balanced(items, weight = () => 1, { most = 3, cls = '' } = {}) {
  const list = items.filter(Boolean);
  const fit = kitQ.screenFit();
  const n = Math.min(most, list.length, fit.w3 ? 3 : fit.wide ? 2 : 1);
  if (n < 2) return el('div', { class: `one-col ${cls}`.trim() }, list);
  const columns = Array.from({ length: n }, () => ({ h: 0, kids: [] }));
  for (const it of list) {
    const c = columns.reduce((a, b) => (b.h < a.h - 0.5 ? b : a));
    c.kids.push(it);
    c.h += weight(it);
  }
  return el('div', { class: `q-cols balanced ${cls}`.trim(), style: `--n:${n}` }, columns.map(c => el('div', { class: 'col' }, c.kids)));
}
// Something still being read: the family's grey shimmer in lines where it will be,
// never a spinning wheel (Jay 11-14: one loading look across Orbit).
export const spinner = () => el('div', { class: 'center-skel', role: 'status', 'aria-label': /^en/.test(document.documentElement.lang) ? 'Loading' : '載入中' }, [skeleton([92, 68, 84, 56])]);
export const empty = text => kitUI.empty({ title: text });
export const $ = id => document.getElementById(id);

// ---- Wide tables -----------------------------------------------------------------------
// A box score wider than the phone (twelve columns of a player's game) fades at
// its right edge while there's more that way: FS was the last column in view
// and nothing said OFF, YC, RC… were past it. (The name column stays put, so
// the left edge never fades.)
function markTable(wrap) {
  // (One that scrolls sideways at all pins its names on a solid colour; one that fits lets its card show through, styles.css.)
  wrap.classList.toggle('scrolls', wrap.scrollWidth - wrap.clientWidth > 2);
  wrap.classList.toggle('more-right', wrap.scrollWidth - wrap.clientWidth > 2 && wrap.scrollLeft < wrap.scrollWidth - wrap.clientWidth - 2);
}
if (typeof document !== 'undefined') {
  document.addEventListener('scroll', e => e.target?.classList?.contains('table-wrap') && markTable(e.target), true);
  const marked = () => document.querySelectorAll('.table-wrap').forEach(markTable);
  let queued = false;
  new MutationObserver(() => queued || ((queued = true), requestAnimationFrame(() => ((queued = false), marked())))).observe(document.documentElement, { childList: true, subtree: true });
  addEventListener('resize', marked);
}

// ---- Days and times (the viewer's own clock) ----------------------------------------

export function localDate(ms) {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
export const today = () => localDate(Date.now());
export { addDays };
const locales = () => (ctx.locale === 'en' ? 'en-US' : 'zh-TW');
// (One formatter a language: making one costs more than a thousand uses, and a day's games ask hundreds of times.)
const clocks = new Map();
export const clock = iso => {
  const loc = locales();
  if (!clocks.has(loc)) clocks.set(loc, new Intl.DateTimeFormat(loc, { hour: '2-digit', minute: '2-digit', hour12: false }));
  return clocks.get(loc).format(new Date(iso));
};
export function dayLabel(date, { long = false } = {}) {
  const { t } = ctx;
  const d = new Date(`${date}T12:00:00`);
  // 週一, not 一 alone (beside a date it read as a dash: "10/5 —").
  const wd = d.toLocaleDateString(locales(), { weekday: 'short' });
  const plain = `${d.getMonth() + 1}/${d.getDate()}`;
  const near = date === today() ? t('today') : date === addDays(today(), 1) ? t('tomorrow') : date === addDays(today(), -1) ? t('yesterday') : '';
  const loc = ctx.locale === "en";
  const paren = loc ? ` (${wd})` : `（${wd}）`;
  if (long) return near ? `${near} · ${plain}${paren}` : `${plain}${paren}`;
  return near || `${plain} ${wd}`;
}

// ---- Watching: ELTA.tv, Apple TV ------------------------------------------------------
//
// On a phone a channel or game opens in its own app: ELTA.tv (eltatv://live/<ch>, eltatv://schedule/live: the
// links ELTA's own site uses) and Apple TV (its tv.apple.com page as com.apple.tv://, which the TV app answers;
// a home-screen app shows the https page in a quick view instead, never the app, Jay 11-15). Opened from Orbit's
// window, never the app's frame: iOS ignores an app's address from inside a frame (Jay 11-15: "ELTA app link is
// completely broken in our new Orbit"). If the app didn't open (not installed), a tap away from the web page,
// and taking it keeps the next taps on the web for a day only (a month, with no way back, left Jay stuck there).
// Elsewhere, the web page.
const APP_MISS = 'fx.watchAppMiss';
const phone = () => (/Android/i.test(navigator.userAgent) ? 'android' : /iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) ? 'ios' : '');
// Netflix's app answers its site's address as nflx://, YouTube's as youtube:// (kit youtubeApp). DAZN, Hami, Videoland
// and the NBA publish no address of their own that could be checked: their web page, never a guess.
const appOf = b => {
  const url = b.url || '';
  if (b.app) return b.app;
  if (/^https:\/\/tv\.apple\.com\//.test(url)) return url.replace(/^https:\/\//, 'com.apple.tv://');
  if (/^https:\/\/www\.netflix\.com\//.test(url)) return url.replace(/^https:\/\//, 'nflx://');
  return kitQ.youtubeApp(url) || null;
};
const appMissed = b => {
  try {
    return Date.now() - Number(JSON.parse(localStorage.getItem(APP_MISS) || '{}')[b.svc || 'app'] || 0) < 86_400_000;
  } catch {
    return false;
  }
};
const missApp = b => {
  try {
    localStorage.setItem(APP_MISS, JSON.stringify({ ...JSON.parse(localStorage.getItem(APP_MISS) || '{}'), [b.svc || 'app']: Date.now() }));
  } catch {}
};
// (Orbit's window when this app is held in it.)
const outer = () => {
  try {
    return window.top !== window && window.top.location.origin === location.origin ? window.top : window;
  } catch {
    return window;
  }
};
export function openWatch(ev, b) {
  const device = phone();
  const app = appOf(b);
  if (!app || !device || appMissed(b)) return; // the link's own web page
  ev.preventDefault();
  if (device === 'android') {
    if (!b.app) return void open(b.url, '_blank', 'noopener');
    // Android's own fallback: the web page when the app isn't there.
    outer().location.href = `intent://${b.app.replace(/^eltatv:\/\//, '')}#Intent;scheme=eltatv;package=tv.eltaott.app;${b.url ? `S.browser_fallback_url=${encodeURIComponent(b.url)};` : ''}end`;
    return;
  }
  let left = false;
  let offer = null;
  const docs = [...new Set([document, outer().document])];
  const away = () => {
    if (docs.every(d => d.visibilityState !== 'hidden')) return;
    left = true;
    offer?.remove();
  };
  for (const d of docs) d.addEventListener('visibilitychange', away);
  window.addEventListener('pagehide', away, { once: true });
  outer().location.href = app;
  const name = b.svc === 'elta' ? 'ELTA.tv' : b.short.en;
  setTimeout(() => {
    const done = () => docs.forEach(d => d.removeEventListener('visibilitychange', away));
    if (left || !b.url) return done();
    offer = kitUI.toast(ctx.t('watchAppMiss').replace('{app}', name), {
      ms: 8000,
      action: {
        label: `${ctx.t('eltaWeb')} ›`,
        onTap: () => {
          missApp(b);
          open(b.url, '_blank', 'noopener');
        }
      }
    });
    setTimeout(done, 8000);
  }, 1800);
}
// A link that plays a channel (`b` from tvOf: url, app), or a plain label when it can't be watched online.
// (The caller's own onclick kept, run first: the lead card's stops the tap there; dropped, 觀看 opened the game's page behind the app too, 11-12.)
export const watchLink = (b, attrs, children) => (b.url ? el('a', { ...attrs, href: b.url, target: '_blank', rel: 'noopener', onclick: ev => (attrs?.onclick?.(ev), openWatch(ev, b)) }, children) : el('div', attrs, children));
// One tap to watch a game on now (or starting within half an hour): ▶ 觀看 and where (MAX5台,
// 愛爾達, Apple TV), straight into the app. Null when it can't be watched.
export function watchButton(e, cls = '') {
  const on = !e.status?.void && (e.status?.state === 'in' || (e.status?.state === 'pre' && Date.parse(e.start) - Date.now() < 30 * 60_000));
  const b = on ? watchLinkOf(e, watchOf(e)) : null;
  if (!b) return null;
  return watchLink(b, { class: `watch-btn ${cls}`.trim(), 'aria-label': `${ctx.locale === 'en' ? 'Watch on' : '觀看'} ${b[ctx.locale === 'en' ? 'en' : 'zh']}` }, [
    el('span', { class: 'watch-play', 'aria-hidden': 'true' }),
    el('span', { class: 'watch-text' }, [el('strong', { text: ctx.locale === 'en' ? 'Watch' : '觀看' }), cls.includes('wide') ? el('small', { text: b.short[ctx.locale === 'en' ? 'en' : 'zh'] }) : null])
  ]);
}
// A row with its watch button (a live game's): at the foot of the row's
// left column, under the time and league (on a line of its own under the
// row it left the card half empty, the time floating in the middle); kept
// outside the row's own button (a link in a button isn't followed), the
// column holding room for it. Or the row alone.
export const withWatch = (row, e) => {
  const watch = watchButton(e);
  if (!watch) return row;
  const side = row.classList.contains('event-row') && row.querySelector(':scope > .event-meta');
  return el('div', { class: `watch-row${side ? ' in-meta' : ''}` }, [row, watch]);
};

// ---- Logos, leagues ----------------------------------------------------------------

// A team's (or a player's) picture: the logo (tried twice), else a
// national side's flag, else the name's first letter.
// onWhite: drawn on a white disc in every theme (a face's team badge):
// never the dark screen's version (the Rays' light mark vanished on it).
// A game's two sides in the kit's order (soccer home first, the rest away first).
export const sidesOf = e => sidesInOrder({ home: e.home, away: e.away, sport: e.league });
// `club`: its English name, a cup's badges found by it (the name shown may be Chinese: 牛津城).
export function logo(url, name, cls = '', { onWhite = false, club = name, guess = false } = {}) {
  const plain = () => {
    const flag = countryFlag(name);
    if (flag) return el('span', { class: `logo logo-flag ${cls}`, 'aria-hidden': 'true', text: flag });
    const n = markPic('shield', name, cls) || el('span', { class: `logo logo-fallback ${cls}`, 'aria-hidden': 'true', text: (name || '?').trim().slice(0, 1) });
    // (Swapped for the club's badge if one comes later: refreshBadges.)
    if (club) n.dataset.club = club;
    return n;
  };
  // A club ESPN has no badge for: TheSportsDB's, where a cup's football file gave it (leaders.mjs badgeOf).
  const fallback = () => {
    const badge = badgeOf(club);
    return badge && badge !== url ? logoPicture(badge, null, `logo ${cls}`, plain) : plain();
  };
  return logoPicture(smallPhoto(freshHeadshot(url)), onWhite ? null : darkLogo(url), `logo ${cls}${PLATED.test(url || '') ? ' plate' : ''}`, fallback, { guess });
}
// A cup's badges come in (espn.mjs cupBadges): every shield drawn for a
// club that has one now shows it, in place.
export function refreshBadges() {
  for (const n of document.querySelectorAll('[data-club]')) {
    const name = n.dataset.club;
    const badge = badgeOf(name);
    if (!badge) continue;
    const cls = [...n.classList].filter(c => !/^logo(-fallback|-mark)?$|^mark/.test(c)).join(' ');
    n.replaceWith(logo(badge, name, cls));
  }
}
// Logos drawn dark with no version for a dark screen (the London Lions' black
// lion): on a light round plate there, so they don't vanish into the card.
const PLATED = /London_Lions_logo/;
// A team logo's version for a dark screen (ESPN's 500-dark, NBA.com's D): the
// Padres' brown or the Yankees' navy mark doesn't vanish on a dark card.
export const darkLogo = url =>
  typeof url !== 'string' ? null
  : /^https:\/\/a\.espncdn\.com\/i\/teamlogos\/(?!countries\/)[a-z0-9-]+\/500\//.test(url) ? url.replace('/500/', '/500-dark/')
  : /^https:\/\/cdn\.nba\.com\/logos\/nba\/.+\/primary\/L\/logo\.svg$/.test(url) ? url.replace('/primary/L/', '/primary/D/')
  : null;
// A race weekend's country flag, the emoji if the picture fails.
export const raceFlag = (e, cls = '') => (e?.country ? logoPicture(flagUrl(e.country), null, `race-flag ${cls}`.trim(), () => el('span', { class: `race-flag emoji ${cls}`.trim(), 'aria-hidden': 'true', text: flagEmoji(e.country) })) : null);
// A person (a player, a driver): their studio headshot (the feed's, ESPN's by
// their id or name, TheSportsDB's cutout), never a flag while a face can be
// had; the flag (or, for a driver, their team's colour) only when there's none.
// `p`: { id, name, en?, logo?, headshot?, flag? }.
// A driver's TheSportsDB cutout (a stand-in's, a practice's young driver:
// mostly half-body, his head small in the circle): zoomed to his head and
// shoulders, as ESPN's headshots are, by where the F1 live host read his
// head to be (f1-people.js face): scaled about that point, clipped back to
// the circle. One already head-and-shoulders is left as it is.
const faces = new Map();
export function frameFace(img) {
  const url = img.currentSrc || img.src;
  if (!isCutout(url)) return;
  const put = f => {
    if (!f || !(f.s > 1.02) || (img.currentSrc || img.src) !== url) return;
    const o = k => `${(((0.5 - f.s * f[k]) / (1 - f.s)) * 100).toFixed(2)}%`;
    Object.assign(img.style, { objectFit: 'cover', objectPosition: '50% 50%', transformOrigin: `${o('x')} ${o('y')}`, transform: `scale(${f.s})`, clipPath: `circle(${(50 / f.s).toFixed(2)}% at ${(f.x * 100).toFixed(1)}% ${(f.y * 100).toFixed(1)}%)` });
  };
  const known = faces.get(url);
  if (known && !(known instanceof Promise)) return put(known);
  if (!known) faces.set(url, cutoutFace(url).then(f => (faces.set(url, f), f)).catch(() => (faces.delete(url), null)));
  faces.get(url).then(put);
}
if (typeof document !== 'undefined') document.addEventListener('load', ev => ev.target?.tagName === 'IMG' && ev.target.classList.contains('f1-face') && frameFace(ev.target), true);
export function personPic(p, league, cls = '') {
  // (A stand-in, a part still being read held in its shape: an empty face, nothing looked up.)
  if (p?.stand) return el('span', { class: `logo ${cls} empty-face`, 'aria-hidden': 'true' });
  const name = p?.en || p?.name || '';
  // The feed's own pictures, then the kit's way (photos.mjs personPhoto):
  // one found before, ESPN's by id (a guess), then a search by name; the
  // driver's badge or a person drawn meanwhile or when there's none, never
  // his flag (Jay 2026-11-14: a Kosovo player's face was Switzerland's flag).
  // (A national side named as one, a country's name: its flag.)
  const stand = () => (league === 'f1' ? driverBadge(name, cls) : countryFlag(name) ? el('span', { class: `logo logo-flag ${cls}`, 'aria-hidden': 'true', text: countryFlag(name) }) : initialsPic(name, cls));
  return personPhoto(name, league, { urls: [p?.headshot, isFlag(p?.logo) ? null : p?.logo].map(freshHeadshot), guess: freshHeadshot(espnHeadshot(league, p?.id)), later: [espnCollegeHeadshot(league, p?.id)], cls: `logo ${cls}${league === 'f1' ? ' f1-face' : ''}`, fallback: stand });
}
// No picture: a drawing of what it is (a shield, a person), never letters.
function markPic(icon, name, cls) {
  const svg = kitUI.icons[icon];
  if (!svg) return null;
  const span = el('span', { class: `logo logo-fallback mark ${cls}`, role: 'img', 'aria-label': String(name || '') });
  span.innerHTML = svg;
  return span;
}
const initialsPic = (name, cls) =>
  markPic('user', name, cls) ||
  el('span', {
    class: `logo logo-fallback ${cls}`,
    'aria-hidden': 'true',
    text: String(name || '?').split(/\s+/).filter(w => w && !/^(jr|sr)\.?$/i.test(w)).map(w => w[0]).slice(0, 2).join('').toUpperCase() || '?'
  });
function driverBadge(name, cls) {
  const d = f1Driver(name);
  // (A face nobody has, a stand-in's: a person drawn on the team's colour, never letters, Jay 2026-11-09.)
  const drawn = markPic('user', name, `driver-badge ${cls}`);
  if (drawn) return (drawn.style.setProperty('--team', d.color), drawn);
  const initials = String(name || '').split(/\s+/).filter(w => !/^jr\.?$/i.test(w)).map(w => w[0]).slice(0, 2).join('').toUpperCase();
  return el('span', { class: `logo driver-badge ${cls}`, style: `--team:${d.color}`, 'aria-hidden': 'true', text: initials });
}
export const sportIcon = league => SPORTS[LEAGUES[league]?.sport]?.icon || '';
// A league's mark: its logo, else its sport's icon.
// On a small white disc, so no logo vanishes
// into a dark background.
export function leagueMark(key, cls = 'lg-mark') {
  const icon = () => el('span', { class: 'league-icon', 'aria-hidden': 'true', text: sportIcon(key) });
  const badge = el('span', { class: `league-badge ${cls}` }, [logoPicture(leagueLogo(key), leagueLogoDark(key), 'league-img', icon)]);
  // A wide mark (F1's, 2.5 to 1) fills more of its disc: in the same box as
  // the round ones it read as half their size beside NBA's and 英超's.
  const wide = img => img.naturalWidth > img.naturalHeight * 1.6 && badge.classList.add('wide');
  for (const img of badge.querySelectorAll('img')) img.complete && img.naturalWidth ? wide(img) : img.addEventListener('load', () => wide(img), { once: true });
  return badge;
}
export const leagueChip = (key, short = false) => el('span', { class: 'league-tag' }, [leagueMark(key), el('span', { text: short ? shortLeague(key) : leagueName(key, ctx.locale) })]);
// A row's narrow column: a league known by its letters by them alone (MLB, not MLB 美國職棒);
// in English, by the letters fans use (Premier League and Bundesliga wrapped there).
const SHORT_EN = { epl: 'EPL', bundesliga: 'Bundes.', seriea: 'Serie A', ligue1: 'Ligue 1', ucl: 'UCL', uel: 'UEL', uecl: 'UECL', facup: 'FA Cup', scotland: 'SPFL', nationsleague: 'UNL', f1: 'F1', laliga: 'LaLiga', nfl: 'NFL', tpbl: 'TPBL' };
export const shortLeague = key => (ctx.locale === 'en' && SHORT_EN[key]) || /^([A-Za-z0-9]+) [^\x00-\x7f]/.exec(leagueName(key, ctx.locale))?.[1] || leagueName(key, ctx.locale);
// An event's competition: its league, or (a friendly, a cup Orbit Sports doesn't have) its own name.
// (A club's own league, not one of ours: its logo too.)
const compChip = e => (e.otherLogo ? el('span', { class: 'league-tag' }, [el('span', { class: 'league-badge lg-mark' }, [logoPicture(e.otherLogo, e.otherDark, 'league-img', () => null)]), el('span', { text: e.other })]) : e.other ? el('span', { class: 'league-tag other' }, [el('span', { text: otherName(e.other, ctx.locale === 'en') })]) : leagueChip(e.league, true));

// ---- Events --------------------------------------------------------------------------

// A game at a break (half-time, a period or quarter over, between innings,
// a timeout, a pitching change): its countdown's key, the break's end
// looked up once (ESPN's summary; the kit's breakOf and watchBreak); null
// for any other moment.
export function breakKey(e) {
  if (e.kind !== 'match' || e.status?.state !== 'in' || e.status.delayed || !LEAGUES[e.league]?.espn) return null;
  e = withTimeout(e);
  const sport = LEAGUES[e.league].sport;
  const read = () => espnSummary(e.league, e.id);
  const base = `sports:${e.league}:${e.id}`;
  const b = kitQ.breakOf({ sport, league: e.league, status: e.status, live: e.live || {}, post: Boolean(e.series) });
  if (!b) return null;
  const key = `${base}:${b.kind}:${e.status.period || 0}:${b.play || ''}`;
  kitQ.watchBreak(key, { seconds: b.seconds, read, test: b.test, play: b.play, mandatory: b.mandatory });
  return key;
}
// What a status's element carries to tick (中場休息 12:34, 第2節 暫停 0:58), drawn with statusText's words.
export const breakTick = (e, label = statusText(e)) => {
  const key = breakKey(e);
  return key ? kitQ.halftimeAttrs(key, label.replace(/\s+\d+:\d{2}$/, '')) : {};
};
export function statusText(e) {
  const { t } = ctx;
  e = withTimeout(e);
  const s = e.status;
  const ht = breakKey(e);
  if (ht) return [liveLabel(e, LEAGUES[e.league]?.sport, ctx.locale), kitQ.halftimeClock(kitQ.halftimeEnd(ht))].filter(Boolean).join(' ');
  if (s.void) return t('postponed');
  // Waiting (rain, a late start): still on, not called off.
  if (s.delayed && s.state === 'pre') return t('delayed');
  if (s.state === 'in') {
    const label = e.kind === 'match' ? liveLabel(e, LEAGUES[e.league]?.sport, ctx.locale) : fieldStatus(String(s.short || s.detail || t('live')));
    // ESPN's own word for it ("Delayed") gives way to ours.
    if (s.delayed) return /delay|suspend/i.test(label) ? t('paused') : `${label} · ${t('paused')}`;
    return label;
  }
  if (s.state === 'post') return s.short && !/^final$/i.test(s.short) ? finalText(s.short) : t('final');
  return whenOf(e);
}
// A finished game's ESPN status in Chinese: "Final/OT" 完賽（延長）, "Final/10"
// 完賽（10 局）, "FT", "AET", "FT-Pens"…; anything else as ESPN wrote it.
function finalText(text) {
  if (ctx.locale === 'en') return text;
  const t = String(text).trim();
  const F = ctx.t('final');
  const f = /^F(?:inal)?\/(.+)$/i.exec(t);
  if (f) {
    const x = f[1];
    if (/^OT$/i.test(x)) return `${F}（延長）`;
    const ot = /^(\d)OT$/i.exec(x);
    if (ot) return `${F}（${ot[1]} 度延長）`;
    if (/^SO$/i.test(x)) return `${F}（射門大賽）`;
    if (/^\d+$/.test(x)) return `${F}（${x} 局）`;
    return `${F}（${x}）`;
  }
  if (/^(FT|Full Time)$/i.test(t)) return ctx.t('final');
  if (/^AET$/i.test(t)) return `${F}（延長賽）`;
  if (/pens|penalties/i.test(t)) return `${F}（PK 大戰）`;
  if (/^(retired|ret\.?)$/i.test(t)) return '退賽';
  if (/^(walkover|w\/o)$/i.test(t)) return '不戰而勝';
  if (/^abandoned$/i.test(t)) return '比賽中止';
  return t;
}
// ESPN's words for a race on now, in Chinese: "In Progress", "Lap 12/57".
function fieldStatus(text) {
  if (ctx.locale === 'en') return text;
  return text
    .replace(/\s*-\s*In Progress\b/i, ' 進行中')
    .replace(/\bIn Progress\b/i, ctx.t('live'))
    .replace(/\bLap (\d+)\s*\/\s*(\d+)/i, '第$1/$2圈')
    .replace(/\bLap (\d+)/i, '第$1圈');
}
// The time a schedule shows: an F1 session's official start (its `start`
// is when the titles come, a few minutes before).
export const shownStart = e => e?.official || e?.start;
// A game's hour: 待定 while it isn't set (a play-off's next game: its day is known, its time not yet).
export const timeText = e => (e?.timeTbd ? (ctx.locale === 'en' ? 'TBD' : '待定') : clock(shownStart(e)));
// When a game or session is, as every list says it (today its time, another
// day's its day too): its official start (an F1 session's, not its titles' minutes
// before) and 待定 while its hour isn't set, never the stand-in's clock.
export const whenOf = e => {
  const date = localDate(Date.parse(shownStart(e)));
  // (A game whose day isn't set either, a round's days: those, 12/6–12/7 待定.)
  if (e?.daySpan) return `${e.daySpan} ${timeText(e)}`;
  return date === today() ? timeText(e) : `${dayLabel(date)} ${timeText(e)}`;
};
// A row's status: a game on another day shows its day above its time.
function statusEl(e, day = true) {
  if (e.status.state === 'pre' && !e.status.void && localDate(Date.parse(e.start)) !== today())
    return day ? el('span', { class: 'event-status pre two' }, [el('span', { text: e.daySpan || dayLabel(localDate(Date.parse(e.start))) }), el('b', { text: timeText(e) })]) : el('span', { class: 'event-status pre', text: timeText(e) });
  // Its start come, ESPN not yet saying it's under way: about to start, said in the live colour.
  // (The one rule for it, onAir: not a game whose hour is only a stand-in, nor one hours past it.)
  if (e.status.state === 'pre' && onAir(e)) return el('span', { class: 'event-status in starting', text: ctx.locale === 'en' ? 'Starting' : '即將開賽' });
  const text = statusText(e);
  const ht = breakKey(e);
  // A game on now, every row alike (the owner 2026-10-22, "ugly": some on
  // one line, some on two, 第4節 暫停 into the logos): the period on the
  // first line, what's after it (its clock, 暫停, 結束, a break's countdown,
  // ticking) on the second, both kept to the column, the dot by the first.
  if (e.status.state === 'in') {
    const [whole, word, clock] = liveParts(ht ? text.replace(/\s+\d+:\d{2}$/, '') : text);
    // A timeout with the game clock kept (第4節 2:10 · 暫停): the period, its clock under it as in
    // play, then 暫停 and its countdown on a third line (on one line it ran into the logos at 320).
    const held = word ? /^(.*?)\s+(\d{1,2}:\d{2}(?:\.\d)?|\d{1,2}\.\d)$/.exec(whole) : null;
    const head = held ? held[1] : whole;
    const tail = ht ? el('small', { class: 'num', ...kitQ.halftimeAttrs(ht, word), text: [word, kitQ.halftimeClock(kitQ.halftimeEnd(ht))].filter(Boolean).join(' ') }) : word || clock ? el('small', { class: 'num', text: [word, clock].filter(Boolean).join(' ') }) : null;
    return el('span', { class: 'event-status in clocked' }, [el('span', { text: head }), held ? el('small', { class: 'num', text: held[2] }) : null, tail]);
  }
  // A final with more to say (完賽（10 局）, 完賽（PK 大戰）): 完賽, and the rest under it (two lines drawn for it, never cut).
  const ended = e.status.state === 'post' ? /^(.+?)（(.+)）$/.exec(text) : null;
  if (ended) return el('span', { class: 'event-status post ended' }, [el('span', { text: ended[1] }), el('small', { text: ended[2] })]);
  return el('span', { class: `event-status ${e.status.state}`, text });
}
// A side's picture: a person's photo (a driver), a team's badge.
// (A logo the feed didn't give, guessed by the club's id, `logoGuess`: no tries again on a 404, its badge or shield at once.)
// A side's name as words a line may break between: a place still being played for, each of its two
// whole (聖荷西地震/ then 休士頓迪納摩, never 休士 / 頓迪納摩: Jay 12-03), else the name as one.
export const sideWords = side =>
  side?.tbd && side.options?.length === 2 ? side.options.flatMap((x, j) => [el('span', { class: 'nb', text: `${x.short || x.name}${j ? '' : '/'}` }), j ? null : document.createTextNode('\u200b')]).filter(Boolean) : [document.createTextNode(side?.short || side?.name || '')];
// A place still being played for (費城/邁阿密, playoffs.mjs's next game): both its clubs' logos in the
// one badge's place, one over the other's corner (Jay 12-01: a blank shield read as no one).
export const sideLogo = (side, league, cls = '') => (side?.tbd && side.options?.length === 2 ? el('span', { class: `logo logo-pair ${cls}`, 'aria-hidden': 'true' }, side.options.map(x => sideLogo(x, league, 'xs'))) : side && side.athlete ? personPic(side, league, `${cls} round`) : logo(side?.logo, side?.name, cls, { club: side?.en || side?.name, guess: Boolean(side?.logoGuess) }));
// A side's score as shown: a dash while there's none (a game just begun,
// a list that has only its state), never a made-up 0.
export const scoreText = v => (v == null || String(v).trim() === '' ? '–' : String(v));
// The home side told at a glance, wherever a game's two sides show: a small
// house on its badge's corner, the names left as they are (which side is on
// the left changes with the sport, the owner 2026-10-27: too confusing
// alone). None on neutral ground (a cup final, a World Cup's games).
const HOME_ICON = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M6 1.4.6 6.1h1.7v4.5h2.8V7.7h1.8v2.9h2.8V6.1h1.7z"/></svg>';
export const atHome = (e, side) => e?.kind === 'match' && !e.neutral && Boolean(side) && (side === e.home || side.homeAway === 'home' || (side.id != null && String(side.id) === String(e.home?.id)));
// A home club is told by a small house after its name, in the name's own colour
// (no disc stuck on the logo's corner, Jay 2026-11-03).
export const homeName = (node, e, side) => {
  if (atHome(e, side)) node.append(el('span', { class: 'home-mark', role: 'img', 'aria-label': ctx.locale === 'en' ? 'Home' : '主場', html: HOME_ICON }));
  return node;
};
export function sideLine(side, e, win) {
  return el('div', { class: `side${win ? ' win' : ''}` }, [
    sideLogo(side, e.league, 'sm'),
    homeName(el('span', { class: 'side-name', text: side.short || side.name }), e, side),
    e.status.state !== 'pre' && !e.status.void ? el('strong', { class: 'side-score num', 'data-q-live': e.status.state === 'in' ? `sc:${e.league}:${e.id}:${side.id}` : null, text: e.status.state === 'post' && (side.score === '' || side.score == null) ? '' : scoreText(side.score) }) : null
  ]);
}
export function winners(e) {
  const decided = e.status.state === 'post' && e.home.score !== e.away.score;
  return {
    home: decided && (e.home.winner || Number(e.home.score) > Number(e.away.score)),
    away: decided && (e.away.winner || Number(e.away.score) > Number(e.home.score))
  };
}
// A playoff series line under a match: "LAL lead series 2-1".
// In Chinese: "洋基 系列賽 2-1 領先" (the sides by their names).
// A series' length: 七戰四勝 / Best of 7 (ESPN's totalCompetitions), or ''.
const ZH_N = ['', '一', '兩', '三', '四', '五', '六', '七', '八', '九'];
export const bestOf = e => {
  const n = Number(e?.series?.games) || 0;
  if (n < 3 || n > 9 || n % 2 === 0) return '';
  return ctx.locale === 'en' ? `Best of ${n}` : `${ZH_N[n]}戰${ZH_N[(n + 1) / 2]}勝`;
};
// A series game's line: its length, then how it stands (白襪 2-1 領先).
export const seriesText = e => {
  const s = e.series?.summary;
  const len = bestOf(e);
  if (!s || /^series starts/i.test(s)) return len;
  // (A side by its abbreviation, or by its English name written out: a cup's "Notts County win 3-2 on penalties".)
  const same = (a, b) => a && String(a).toUpperCase() === String(b).toUpperCase();
  const name = said => { const x = [e.home, e.away].find(x => x && (same(x.abbr, said) || same(x.en, said) || same(x.full, said) || same(x.enShort, said))); return x?.short || x?.name || said; };
  const now = ctx.locale === 'en' ? s : seriesLineZh(s, name) || s;
  return [len, now].filter(Boolean).join(' · ');
};
// A game as a row: its time (or state) down the left, the two sides with
// their scores, then a line of tags: the league, the stage, ★ 推薦 for one of
// today's picks, the channels it's on (or where it can be watched again).
// A game picked for you (推薦): a graphite pill first on
// its tags line (Jay 2026-11-03: "not obvious" as a small star), the row grey where it's one of a few among all the games (styles.css, 11-26).
const STAR = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M6 .8l1.6 3.4 3.7.4-2.8 2.5.8 3.7L6 8.9l-3.3 1.9.8-3.7L.7 4.6l3.7-.4z"/></svg>';
// A game only 填滿空檔 put in: the same pill, outlined with a hollow star
// and the row unlit, so a followed league's pick still reads first (Jay 2026-11-05).
const STAR_OPEN = '<svg viewBox="0 0 12 12" aria-hidden="true"><path class="open" d="M6 .8l1.6 3.4 3.7.4-2.8 2.5.8 3.7L6 8.9l-3.3 1.9.8-3.7L.7 4.6l3.7-.4z"/></svg>';
// (Its mark the Orbit AI one, as on every smart thing (Jay 11-11); a star on an older kit.)
const rowMark = kind => (kind ? el('span', { class: `row-mark${kind === 'fill' ? ' fill' : ''}`, html: `${kitUI.icons?.ai || (kind === 'fill' ? STAR_OPEN : STAR)}<span>${ctx.locale === 'en' ? 'Pick' : '推薦'}</span>` }) : null);
// Their own game (轉播, `mine`): ★ 追蹤中, a solid pill, in the 推薦 pill's place.
const mineMark = () => el('span', { class: 'row-mark mine', html: `${STAR}<span>${ctx.locale === 'en' ? 'Following' : '追蹤中'}</span>` });
const rowTags = (e, { league, picked, tag, mine = false }) => {
  const kids = [mine ? mineMark() : rowMark(picked), league ? compChip(e) : null, tag ? el('span', { class: 'q-tag', text: tag }) : null, tvLine(e)].filter(Boolean);
  return kids.length ? el('div', { class: 'ev-tags' }, kids) : null;
};
// `round`: a team's or a player's list, its football rows saying their round (第 16 輪) where there's no
// stage; the day's list says it once in its head (Jay 12-13).
export function eventRow(e, opts = {}) {
  let { league = true, day = true, picked = false, mark = true, mine = false, round = false } = opts;
  const asked = e;
  // (A play-off side the league lists as TBD: the two who could take it, app.js withOptions.)
  e = ctx.withOptions?.(e) || e;
  // (The row's light and pill say 推薦 only: a followed league's games are all theirs, Jay 2026-11-03.
  // `mark: false`: a list that is all theirs, 首頁's 已結束, never lit or marked; Jay 2026-11-05.)
  const kind = pickKind(mark && (picked || Boolean(ctx.isPickEvent?.(e))), Boolean(ctx.isFollowedEvent?.(e) ?? true));
  picked = kind === 'pick';
  const markCls = mine ? ' mine' : kind ? ` picked${kind === 'fill' ? ' fill-pick' : ''}` : '';
  const live = e.status.state === 'in';
  if (e.kind === 'match') {
    const w = winners(e);
    const series = seriesText(e);
    // (A club's own league's game, a league Orbit Sports doesn't have: no game page to open.)
    const attrs = e.abroad ? { class: `event-row abroad${live ? ' live' : ''}` } : { class: `event-row${live ? ' live' : ''}${markCls}`, type: 'button', disabled: e.status?.void ? true : null, onclick: () => ctx.openEvent(e) };
    // (Its round drawn again once its season's read: the row put back in its place.)
    let row = null;
    const tag = stageTag(e, ctx.locale) || (round ? roundTag(e, ctx.locale, () => row?.isConnected && row.replaceWith(eventRow(asked, opts))) : '');
    row = el(e.abroad ? 'div' : 'button', attrs, [
      el('div', { class: 'event-meta' }, [statusEl(e, day)]),
      el('div', { class: 'event-sides' }, [...sidesOf(e).map(s => sideLine(s, e, s === e.home ? w.home : w.away)), series ? el('small', { class: 'series-line', text: series }) : null, liveLine(e), rowTags(e, { league, picked: kind, tag, mine })])
    ]);
    return row;
  }
  // A race weekend (or one of its sessions): one row.
  const ended = e.sessionKey ? e.sessions?.find(x => x.abbr === e.sessionKey) : e.sessions?.at(-1);
  // A race weekend's session: its badge says which, so the line under it doesn't repeat it.
  const sess = sessionTag(e);
  const said = sess ? '' : e.session;
  const sub = live && fieldNow(e) ? fieldNow(e).replace(sess && e.session ? `${e.session} · ` : '', '') : e.kind === 'field' ? (e.status.state === 'post' && ended?.field?.[0]?.name ? [said, (ctx.locale === 'en' ? `Won by ${ended.field[0].name}` : `冠軍 ${ended.field[0].name}`)].filter(Boolean).join(' · ') : [said, e.venue].filter(Boolean).join(' · ')) : e.venue;
  return el('button', { class: `event-row wide${live ? ' live' : ''}${markCls}${sess ? ` sess-${e.sessionKey === 'Race' ? 'race' : 'other'}` : ''}`, type: 'button', disabled: e.status?.void ? true : null, onclick: () => ctx.openEvent(e) }, [
    el('div', { class: 'event-meta' }, [statusEl(e, day)]),
    el('div', { class: 'event-title' }, [el('div', { class: 'sess-head' }, [raceFlag(e), sess, fitForms(el('strong'), [e.name])]), e.league === 'f1' && live ? f1Brief(e) : podium(e) || (sub ? el('small', { text: sub }) : null), rowTags(e, { league, picked: kind, mine })])
  ]);
}

// A goal's ball on the scorer's face: drawn, never the ⚽ emoji (RULEBOOK 10-19: no emoji icons).
const BALL = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="8.5"/><path d="M12 8.2l3.4 2.5-1.3 4h-4.2l-1.3-4z" fill="currentColor" stroke="none"/></svg>';
// A game on now: its line (count, outs and runners; the latest goal), for
// the row under the sides. Baseball: the bases and outs drawn, the count,
// then who bats against whom by last name, quietly.
export function liveLine(e) {
  if (e.status.state !== 'in' || !e.live) return null;
  const sport = LEAGUES[e.league]?.sport;
  if (sport === 'baseball' && e.live.bases) {
    const lv = e.live;
    const en = ctx.locale === 'en';
    const last = name => String(name || '').replace(/\s+(Jr\.?|Sr\.?|II|III|IV)$/i, '').split(' ').at(-1);
    const who = lv.batter && lv.pitcher ? `${last(lv.batter)} vs ${last(lv.pitcher)}` : last(lv.batter);
    // The batter's and pitcher's faces, overlapping.
    const faces = [lv.batterWho, lv.pitcherWho].filter(Boolean);
    return el('div', { class: 'live-line base' }, [
      diamond(lv.bases, lv.outs),
      el('span', { class: 'live-text' }, [
        el('span', { class: 'live-count num', text: [closeLabel(e, sport, ctx.locale), en ? `${lv.balls ?? 0}-${lv.strikes ?? 0} · ${lv.outs ?? 0} out` : `${lv.balls ?? 0}壞${lv.strikes ?? 0}好 · ${lv.outs ?? 0}出局`].filter(Boolean).join(' · ') }),
        who ? el('span', { class: 'live-who' }, [faces.length ? el('span', { class: 'live-faces', 'aria-hidden': 'true' }, faces.map(p => personPic({ ...p, en: p.name }, e.league, 'xs round'))) : null, el('span', { class: 'live-names', text: who })]) : null
      ])
    ]);
  }
  // Soccer: the latest goal, as two lines like baseball's (the minute, then who).
  const goal = sport === 'soccer' ? (e.live.events || []).filter(x => x.kind !== 'red').at(-1) : null;
  if (goal) {
    const en = ctx.locale === 'en';
    // The scorer's face with a ball at its bottom right (an own goal: that team's logo alone, the defender named),
    // then the minute over the club's badge and the scorer.
    const side = [e.home, e.away].find(s => String(s?.id) === goal.team);
    const own = goal.kind === 'own';
    const p = goal.person || { name: goal.who };
    const pic = own && side ? logo(side.logo, side.name, 'sm') : personPic({ ...p, en: p.name }, e.league, 'sm round');
    return el('div', { class: 'live-line base goal' }, [
      el('span', { class: 'live-scorer', 'aria-hidden': 'true' }, [pic, own ? null : el('span', { class: 'scorer-ball', html: BALL })]),
      el('span', { class: 'live-text' }, [
        el('span', { class: 'live-count' }, [...goalHead(e, ctx.locale).map(t => el('span', { text: t })), el('span', { class: 'num live-min', text: goal.minute })]),
        el('span', { class: 'live-who' }, [!own && side?.logo ? logo(side.logo, side.name, 'scorer-club') : null, el('span', { class: 'live-names', text: own ? `${goal.who} ${en ? 'own goal' : '烏龍球'}` : `${goal.who}${goal.kind === 'pen' ? (en ? ' (pen)' : '（點球）') : ''}` })])
      ])
    ]);
  }
  const note = liveNote(e, sport, ctx.locale);
  // Basketball: each side's points leader now, faces and points, the way baseball's shows batter and pitcher.
  const sc = e.live.scorers;
  if (sport === 'basketball' && (sc?.away || sc?.home)) {
    const en = ctx.locale === 'en';
    const last = p => String(p.short || p.name || '').split(' ').at(-1);
    const both = [sc.away, sc.home].filter(Boolean);
    return el('div', { class: 'live-line base hoop' }, [
      el('span', { class: 'live-faces', 'aria-hidden': 'true' }, both.map(p => personPic({ ...p, en: p.name }, e.league, 'xs round'))),
      el('span', { class: 'live-text' }, [
        el('span', { class: 'live-count', text: [note, en ? 'Top scorers' : '得分王'].filter(Boolean).join(' · ') }),
        el('span', { class: 'live-who' }, [el('span', { class: 'live-names num', text: both.map(p => `${last(p)} ${p.value}`).join(' · ') })])
      ])
    ]);
  }
  return note ? el('div', { class: 'live-line' }, [el('span', { text: note })]) : null;
}
// Baseball: the three bases (filled when a runner is on) and, unless
// `outs` is null, the outs as three dots under them.
export function diamond(bases = [], outs = 0, big = false) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  const withOuts = outs != null;
  svg.setAttribute('viewBox', withOuts ? '0 0 30 30' : '0 0 30 21');
  svg.setAttribute('class', `diamond${big ? ' big' : ''}${withOuts ? '' : ' bare'}`);
  svg.setAttribute('aria-label', `${bases.map((b, i) => (b ? i + 1 : '')).join('')} ${outs ?? ''}`.trim());
  const base = (x, y, on) => {
    const r = document.createElementNS(ns, 'rect');
    for (const [k, v] of Object.entries({ x: x - 3.4, y: y - 3.4, width: 6.8, height: 6.8, rx: 1, transform: `rotate(45 ${x} ${y})`, class: on ? 'on' : '' })) r.setAttribute(k, v);
    return r;
  };
  svg.append(base(23, 13, bases[0]), base(15, 5.5, bases[1]), base(7, 13, bases[2]));
  if (withOuts)
    for (let i = 0; i < 3; i++) {
      const c = document.createElementNS(ns, 'circle');
      for (const [k, v] of Object.entries({ cx: 9 + i * 6, cy: 26.5, r: 2.2, class: i < outs ? 'on' : '' })) c.setAttribute(k, v);
      svg.append(c);
    }
  return svg;
}
// A race on now: who leads it.
// F1's live timing for the session on now (app.js keeps it, from the
// proxy's copy of F1's own feed): `key` the session event's id.
export const f1Live = { feed: null, key: '', failed: false };
// A block's shape while its numbers are read: grey bars where they'll be,
// so nothing moves when they come (`lines`: [width%…], `cls` the block's).
export const skeleton = (lines, cls = '') => el('div', { class: `skel-block ${cls}`.trim(), 'aria-hidden': 'true' }, lines.map(w => el('i', { class: 'skel', style: `width:${w}%` })));
// Seconds as a clock's minutes and seconds ("12:05").
export const mmss = n => `${Math.floor(n / 60)}:${String(Math.floor(n % 60)).padStart(2, '0')}`;
// A card's brief of an F1 session on now, as baseball's shows the count:
// the part (or lap) and the time left, then the top three with their
// pictures and best lap (qualifying, practice) or gap (a race). A slot
// (`data-f1-brief`) app.js fills again as the feed moves; until the feed is
// in, the leader as ESPN has it.
// A driver as F1 names them (its page's: "Kimi Antonelli", not ESPN's "Andrea Kimi Antonelli").
export const f1Shown = full => {
  const page = f1Driver(full).page;
  return page ? page.split('-').map(w => w[0].toUpperCase() + w.slice(1)).join(' ').replace(/\bHulkenberg\b/, 'Hülkenberg').replace(/\bPerez\b/, 'Pérez') : full;
};
// Words that must stay on one line in a narrow place, said several ways,
// fullest first ("Charles Leclerc", "Leclerc"): the first that fits its box,
// else the last a half point smaller at a time (down to 11px), again
// whenever the box changes size (a phone turned, a column narrower).
const fitsBox = n => {
  if (n.scrollWidth > n.clientWidth + 0.5) return false;
  const r = document.createRange();
  r.selectNodeContents(n);
  return r.getBoundingClientRect().width <= n.getBoundingClientRect().width + 0.1;
};
const formsWatch = typeof ResizeObserver === 'function'
  ? new ResizeObserver(list => {
      for (const { target: n } of list) {
        if (!n.isConnected) {
          formsWatch.unobserve(n);
          continue;
        }
        // (A tab shown again, its box as wide as when fitted: as it is, not
        // fitted again in the frame the tab bar's pill starts to slide.)
        if (!n.clientWidth || n.__fitW === n.clientWidth) continue;
        n.style.fontSize = '';
        for (const f of n.__forms) if (((n.textContent = f), fitsBox(n))) break;
        for (let i = 0; i < 12 && !fitsBox(n); i++) {
          const size = parseFloat(getComputedStyle(n).fontSize) - 0.5;
          if (size < 11) break;
          n.style.fontSize = `${size}px`;
        }
        n.__fitW = n.clientWidth;
      }
    })
  : null;
export function fitForms(node, forms) {
  node.__forms = [...new Set(forms.filter(Boolean))];
  node.textContent = node.__forms[0] || '';
  formsWatch?.observe(node);
  return node;
}
export function f1Brief(e) {
  if (e?.league !== 'f1' || e.status?.state !== 'in') return null;
  const box = el('div', { class: 'f1-brief', 'data-f1-brief': e.id });
  fillF1Brief(box, e);
  return box;
}
export function fillF1Brief(box, e) {
  const en = ctx.locale === 'en';
  const f = (f1Live.key === e.id && f1Live.feed) || keptTiming(e.sessionKey, e.official || e.start);
  if (!f) {
    // The feed not in yet: its shape (the head and three rows); ESPN's leader only if it can't be read.
    if (!f1Live.failed) return put(box, skeleton([38, 82, 76, 70], 'f1-brief-skel'));
    const lead = fieldNow(e);
    return put(box, lead ? el('small', { class: 'live-line', text: lead }) : null);
  }
  // Faded in only when it takes the place of its shape (a repaint draws it straight).
  const first = Boolean(box.querySelector('.f1-brief-skel'));
  const race = e.sessionKey === 'Race' || e.sessionKey === 'SR';
  const quali = /^(Qual|SS|SQ)$/.test(e.sessionKey || '');
  // As the feed last said it, not counted on between reads.
  const left = Math.max(0, f.clock.left);
  // The flag beside it, when it isn't green (a red flag: no gaps, the cars stood in the pit lane).
  const flag = flagNow(f)?.kind;
  const flagWord = { red: en ? 'Red flag' : '紅旗', sc: en ? 'Safety car' : '安全車', 'sc-in': en ? 'Safety car' : '安全車', vsc: en ? 'VSC' : '虛擬安全車', 'vsc-end': en ? 'VSC' : '虛擬安全車' }[flag] || '';
  const head = [race && f.lap?.now ? (en ? `Lap ${f.lap.now}/${f.lap.of}` : `第 ${f.lap.now}/${f.lap.of} 圈`) : [quali && f.part ? `${e.sessionKey === 'Qual' ? 'Q' : 'SQ'}${f.part}` : '', `${en ? '' : '剩 '}${mmss(left)}${en ? ' left' : ''}`].filter(Boolean).join(' · '), flagWord].filter(Boolean).join(' · ');
  const field = (e.sessions || []).find(x => x.abbr === e.sessionKey)?.field || [];
  put(
    box,
    el('small', { class: 'f1-brief-head num', text: head }),
    el(
      'ol',
      { class: 'f1-brief-top' },
      f.cars.slice(0, 3).map((c, i) => {
        const espn = field.find(x => fold(x.name) === fold(c.name)) || { name: c.name };
        return el('li', {}, [
          el('span', { class: 'pos num', text: String(c.pos) }),
          personPic({ ...espn, en: c.name }, 'f1', 'xs round'),
          fitForms(el('span', { class: 'f1-brief-name' }), [f1Shown(c.name), f1Shown(c.name).split(' ').at(-1)]),
          el('span', { class: 'num f1-brief-v', text: race ? (i === 0 || flag === 'red' ? '' : c.gap) : c.best || (i === 0 ? '' : c.gap) || '' })
        ]);
      })
    )
  );
  if (first) box.classList.add('fade-in');
}
// A finished race or session: its top three, each with their photo, in a line.
export function podium(e) {
  if (e.kind === 'match' || e.status?.state !== 'post') return null;
  const ss = e.sessionKey ? e.sessions?.find(x => x.abbr === e.sessionKey) : e.sessions?.at(-1);
  const top = (ss?.field || e.field || []).slice(0, 3);
  if (top.length < 3) return null;
  // Each by their full name ("Max Verstappen"), as every card names a player.
  const nameOf = x => (e.league === 'f1' ? f1Shown(x.name) : x.name || x.short);
  return el('ol', { class: 'top-three' }, top.map((x, i) => el('li', { class: `p${i + 1}` }, [
    el('span', { class: 'pos num', text: String(i + 1) }),
    personPic({ ...x, en: x.name }, e.league, 'xs round'),
    el('span', { class: 'top-three-name', text: nameOf(x) })
  ])));
}
export function fieldNow(e) {
  const en = ctx.locale === 'en';
  const ss = e.sessionKey ? e.sessions?.find(x => x.abbr === e.sessionKey) : e.sessions?.find(x => x.status.state === 'in');
  const lead = ss?.field?.[0];
  return lead ? `${e.session ? `${e.session} · ` : ''}${en ? 'Leader' : '領先'} ${lead.short || lead.name}` : '';
}

// How much a broadcaster's artwork is enlarged inside its tile: the App Store
// icons of Videoland (緯來) and NBA League Pass draw their mark in a small part
// of the square, the others fill it (each measured on its 100 px artwork: the
// mark's longest side 76 of 100, the rest 85 or more).
export const MARK_ZOOM = { videoland: 1.25, leaguepass: 1.25 };
// A channel's name in the reader's language, with its note.
export function serviceIcon(svc) {
  const brand = svc === 'gamepass' ? 'dazn' : svc === 'cpbltv' ? 'hami' : svc;
  const cls = 'replay-icon service-mark';
  if (brand === 'elta') return el('span', { class: cls, 'aria-hidden': 'true' });
  const src = new URL(`./img/broadcasters/${brand}.jpg`, import.meta.url).href;
  // (A mark its App Store artwork draws small, 緯來's and the NBA's, drawn as large as the rest: Jay 12-28.)
  const zoom = MARK_ZOOM[brand];
  return el('img', { class: zoom ? `${cls} mark-zoom` : cls, src, alt: '', style: zoom ? `--z:${zoom}` : null, onerror: ev => ev.currentTarget.replaceWith(kitUI.tile(kitUI.icons.tv, 'var(--accent)')) });
}
export const tvName = b => `${ctx.locale === 'en' ? b.en : b.zh}${b.note ? `（${ctx.locale === 'en' ? b.note.en : b.note.zh}）` : ''}`;
// A row's 📺 line: the channels a game is on, when a schedule says (not a guess from the league).
// Each with its commentary (英文原音, 中文, 雙語), the person's kind marked:
// the best for them first (their commentary, then a MAX channel without ads).
export const audioName = b => (b.audio ? AUDIO_NAMES[b.audio]?.[ctx.locale === 'en' ? 'en' : 'zh'] || '' : '');
const audioTag = b => (b.audio ? el('span', { class: `au-tag${hasAudio(b, ctx.state?.prefs?.audio || 'en') ? ' mine' : ''}`, text: audioName(b) }) : null);
// A channel guessed past ELTA's list: said so, short (one row on every card).
export const guessTag = () => el('span', { class: 'au-tag', text: ctx.locale === 'en' ? 'Est.' : '預估' });
export function tvLine(e) {
  if (e.status?.void) return null;
  const name = b => b.short[ctx.locale === 'en' ? 'en' : 'zh'];
  // Over: still its ELTA label while it can be watched again (its channel's
  // 回看 for 48 hours, then its video once found).
  if (e.status?.state === 'post') {
    const r = replayHint(e);
    if (!r) return null;
    // The channel pill a game to come has, its word where the commentary goes:
    // [愛爾達 重播], [MAX1台 回看] (Jay, 2026-10-27: not a line of white text).
    const en = ctx.locale === 'en';
    const pill = (label, word) => el('small', { class: 'tv-line' }, [el('span', { class: 'tv-ch' }, [document.createTextNode(label), el('span', { class: 'au-tag mine', text: word })])]);
    if (r.whole) return pill(name(r.whole), en ? 'Replay' : '重播');
    const ch = r.replay && (r.channels.find(b => !ALT_VIEW.has(b.audio)) || r.channels[0]);
    return ch ? pill(name(ch), en ? 'Replay' : '回看') : pill(en ? 'ELTA' : '愛爾達', en ? 'Replay' : '重播');
  }
  // One row on every card, its main broadcast (the best for the person):
  // never a 球員視角 or 數據視角, which only the game's page lists (a second
  // row made that card taller than the rest, Jay 2026-10-23).
  // Past ELTA's list, its guess (kit eltaGuess): 預估 where the commentary goes.
  const b = channelsOf(e).find(x => !ALT_VIEW.has(x.audio));
  return b ? el('small', { class: 'tv-line' }, [el('span', { class: 'tv-ch' }, [document.createTextNode(name(b)), b.guess ? guessTag() : audioTag(b)])]) : null;
}
// A race weekend's session as a badge (排位賽, 衝刺賽, 正賽…), coloured by kind, so the row says it at a glance.
export function sessionTag(e) {
  if (!e?.sessionKey) return null;
  const n = SESSION_NAMES[e.sessionKey];
  const kind = { Race: 'race', Qual: 'qual', SR: 'sprint', SS: 'sq', SQ: 'sq' }[e.sessionKey] || 'other';
  return el('span', { class: `sess-tag ${kind}` }, [document.createTextNode(n ? n[ctx.locale === 'en' ? 'en' : 'zh'] : e.session || '')]);
}

// ---- Sheets and sections ----------------------------------------------------------------

// A live redraw waits while the page moves (a finger on it, its glide, the scroll bar held: the kit's
// scrollBusy). Where the page stays is the kit's keeper's alone (hold-place.mjs): a second keeper here
// took Safari's own move of a sheet for the reader's place and pulled it back up, 217 px at a time
// near a tab's end (Jay 12-08, a live game: "it still jumping my scroll").
export const stillThen = draw => {
  const wait = () => (kitUI.scrollBusy() ? setTimeout(wait, 300) : draw());
  wait();
};
export function sheet(title, { accent, league, full } = {}) {
  // The kit's sheet (a game's, a team's, a player's: large from the start, as iOS's, not rising to a spinner's and jumping up later).
  const body = el('div', { class: 'sheet-body' });
  // (The league's name a tap to its page in 賽事.)
  const head = league ? (() => { const f = document.createDocumentFragment(); f.append(el('button', { class: 'sheet-league', type: 'button', onclick: () => ctx.openLeague?.(league) }, [leagueMark(league), el('span', { text: title })])); return f; })() : title;
  const s = kitUI.sheet({ title: head, body: [body], cls: `fx-sheet${league ? ' q-full q-sheet-wide' : full ? ' q-full' : ''}`, detent: league || full ? 'large' : '', label: title, closeLabel: ctx.t('close') });
  if (league) s.head?.querySelector('h2')?.classList.add('sheet-lg');
  if (accent) s.el.style.setProperty('--q-accent', accent);
  return { dialog: s.el, body, close: s.close, head: s.head };
}
// A choice of a few: the kit's segmented control, its thumb sliding to the
// pick; of more (or `chips`), the kit's chips row that scrolls. (`seg`: one
// row of equal parts up to seven: a team's five tabs.)
export const segmented = (options, current, onPick, cls = '', o = {}) => kitUI.pickSeg(options, current, onPick, { cls: cls === 'scroll' ? '' : cls, ...o });
export const section = (title, content, { sub = '', action = null, cls = '' } = {}) => kitUI.section(title, content, { sub, action, cls, shd: true });
export const moreButton = (label, onclick) => el('button', { class: 'section-more', type: 'button', text: label, onclick });
// A way on to more at a card's foot (全部球隊數據, 看完整賽程): the kit's goBar
// (.q-more, a › for where it goes; never accent text, Jay 2026-11-03).
export const goBar = (label, onclick, cls = '') => kitUI.goBar(label, onclick, cls) ?? el('button', { class: `q-more q-more-go${cls ? ` ${cls}` : ''}`, type: 'button', onclick }, [el('span', { text: label }), el('span', { class: 'q-more-chev', 'aria-hidden': 'true', text: '›' })]);
// A list's 再看 / 收起: the kit's bar.
export const moreToggle = o => kitUI.moreToggle(o);
