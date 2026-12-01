// What's happening in a game on now, by sport, from the feed's live fields:
//
//   status     period, clock, its name: halftime, extra time, shootout…
//   situation  baseball: count, outs, runners, batter and pitcher; the last play
//   details    soccer: goals and red cards, with the minute
//
// liveOf() reads ESPN's into one shape; liveLabel() is the short status a row
// shows ("5局上", "第3節 5:32", "67'"); liveNote() the line under a game
// ("1壞2好 2出局", "67' Saka").

import { closeGame } from './close.mjs';
import { liveOf } from '#kit/sports-espn.mjs';
export { liveOf };

const ord = n => (n === 1 ? '1st' : n === 2 ? '2nd' : n === 3 ? '3rd' : `${n}th`);
const QUARTERS = 4;
// A basketball overtime by its period: OT, 2OT…; 延長賽, 延長2…
const otName = (n, en) => {
  const ot = n - QUARTERS;
  return en ? (ot > 1 ? `${ot}OT` : 'OT') : ot > 1 ? `延長${ot}` : '延長賽';
};

// The short status of a game on now (or at a break): the period and clock,
// in the viewer's language. e: a Orbit Sports match event.
export function liveLabel(e, sport, lang = 'zh') {
  const s = e.status || {};
  const en = lang === 'en';
  const n = s.period || 0;
  const clock = s.clock && s.clock !== '0:00' && s.clock !== '0.0' ? s.clock : '';
  const code = s.name || '';
  const lv = e.live || {};
  if (/HALFTIME/.test(code)) return en ? 'Half-time' : '中場休息';
  if (/SHOOTOUT/.test(code)) return en ? 'Penalties' : 'PK 大戰';
  if (/END_PERIOD|END_OF_PERIOD/.test(code) || /^end of/i.test(s.short || '')) {
    if (sport === 'baseball') return en ? `End ${ord(n)}` : `${n}局結束`;
    // An overtime over, still level: 延長賽結束, never 第5節結束 (the same words as while it's played).
    if (sport === 'basketball' && n > QUARTERS) return en ? `End of ${otName(n, en)}` : `${otName(n, en)}結束`;
    return en ? `End of ${ord(n)}` : `第${n}節結束`;
  }
  // A stop with its own countdown (the kit's breakOf): its word in the clock's place.
  const last = lv.lastType || '';
  if (/two.minute warning/i.test(last)) return en ? 'Two-minute warning' : '兩分鐘警告';
  if (sport !== 'soccer' && sport !== 'baseball' && n && /timeout/i.test(last) && !/end (of )?timeout/i.test(last)) {
    const p = sport === 'basketball' && n > QUARTERS ? otName(n, en) : en ? (sport === 'basketball' ? `Q${n}` : `P${n}`) : `第${n}節`;
    // The game clock kept beside it (stopped on it for the whole timeout: 2:10 left of the 4th
    // matters, Jay 2026-11-05); the timeout's own countdown comes after (ui.js statusText).
    // (English's TO beside a clock: Q4 2:03 · Timeout 1:43 ran into the sides' names at 320.)
    if (clock) return en ? `${p} ${clock} · TO` : `${p} ${clock} · 暫停`;
    return en ? `${p} Timeout` : `${p} 暫停`;
  }
  if (sport === 'baseball' && n && /pitching change/i.test(last)) {
    const where = en ? `${lv.half === 'bot' ? 'Bot' : 'Top'} ${ord(n)}` : `${n}局${lv.half === 'bot' ? '下' : '上'}`;
    return en ? `${where} · Pitching change` : `${where} 換投`;
  }
  if (sport === 'baseball') {
    // On by the clock, no score in any feed: say so, never a bare 進行中 over "–" and "–".
    if (s.noScore) return en ? 'Live · score unavailable' : '比賽中・比分讀不到';
    if (!n) return s.short || (en ? 'Live' : '進行中');
    const half = lv.half;
    // The inning alone when the feed doesn't say which half (CPBL's).
    if (!half && lv.inning) return en ? `${ord(n)} inning` : `${n}局`;
    if (en) return `${half === 'bot' ? 'Bot' : half === 'mid' ? 'Mid' : half === 'end' ? 'End' : 'Top'} ${ord(n)}`;
    return `${n}局${half === 'bot' ? '下' : half === 'mid' ? '中場' : half === 'end' ? '結束' : '上'}`;
  }
  if (sport === 'soccer') {
    const m = s.clock || s.short || '';
    if (/EXTRA/.test(code)) return en ? `ET ${m}` : `延長 ${m}`;
    return m || (en ? 'Live' : '進行中');
  }
  if (sport === 'basketball' && n) {
    if (n > QUARTERS) return `${otName(n, en)} ${clock}`.trim();
    return en ? `Q${n} ${clock}`.trim() : `第${n}節 ${clock}`.trim();
  }
  // Football's quarters as basketball's (Jay 12-01: ESPN's "0:11 - 2nd" shown as it came).
  if (sport === 'football' && n) {
    if (n > QUARTERS) return (en ? `OT ${clock}` : `延長賽 ${clock}`).trim();
    return en ? `Q${n} ${clock}`.trim() : `第${n}節 ${clock}`.trim();
  }
  return s.short || s.detail || (en ? 'Live' : '進行中');
}

// The line under a game on now: the count and outs, the latest goal. Empty
// when there's nothing to add.
export function liveNote(e, sport, lang = 'zh') {
  return [closeLabel(e, sport, lang), plainNote(e, sport, lang === 'en')].filter(Boolean).join(' · ');
}
// 勝負未定 while a game on now is in its last stretch and the score is near (lib/close.mjs); else ''.
// (Never 拉鋸: the owner couldn't tell what it meant, 2026-10-22.)
export const closeLabel = (e, sport, lang = 'zh') => (closeGame(e, sport) ? (lang === 'en' ? 'Close finish' : '勝負未定') : '');
// A soccer game's goal line head: the close tag first when it applies (so a goal never hides it), then the label.
export const goalHead = (e, lang = 'zh') => [closeLabel(e, 'soccer', lang), lang === 'en' ? 'Latest goal' : '最新進球'].filter(Boolean);
function plainNote(e, sport, en) {
  const lv = e.live;
  if (!lv) return '';
  if (sport === 'baseball' && lv.outs != null) {
    const count = en ? `${lv.balls}-${lv.strikes}, ${lv.outs} out` : `${lv.balls}壞${lv.strikes}好 ${lv.outs}出局`;
    return [count, lv.batter && lv.pitcher ? `${lv.batter} vs ${lv.pitcher}` : lv.batter].filter(Boolean).join(' · ');
  }
  if (lv.events?.length) {
    const last = lv.events.filter(x => x.kind !== 'red').at(-1);
    if (last) return `${last.minute} ${last.who}${last.kind === 'pen' ? (en ? ' (pen)' : '（點球）') : last.kind === 'own' ? (en ? ' (OG)' : '（烏龍）') : ''}`.trim();
  }
  return '';
}

// A play's period, short enough for the plays list's time column ("第1節",
// "3局下", "OT"), never ESPN's "1st Quarter" running into the play. p: a
// parsed play ({ period, periodNum, periodType }).
export function playPeriod(p, sport, lang = 'zh') {
  const en = lang === 'en';
  const n = p?.periodNum || 0;
  const dv = p?.period || '';
  if (!n) return /^\d+$/.test(dv) ? '' : dv;
  if (sport === 'soccer') return '';
  if (sport === 'baseball') {
    const t = String(p.periodType || '').toLowerCase();
    const half = t.startsWith('top') ? 'top' : t.startsWith('bot') ? 'bot' : '';
    return en ? `${half === 'top' ? 'Top ' : half === 'bot' ? 'Bot ' : ''}${ord(n)}` : `${n}局${half === 'top' ? '上' : half === 'bot' ? '下' : ''}`;
  }
  const halves = /half/i.test(dv);
  const regular = halves ? 2 : QUARTERS;
  if (n > regular) {
    const ot = n - regular;
    return en ? (ot > 1 ? `${ot}OT` : 'OT') : ot > 1 ? `延長${ot}` : '延長';
  }
  if (halves) return en ? `H${n}` : n === 1 ? '上半場' : '下半場';
  return en ? `Q${n}` : `第${n}節`;
}

// A timeout seen on a game, kept through the substitutions made in it: ESPN
// logs them after the timeout at the same stopped clock, and the last play
// read "Substitution" for the rest of the break, its countdown and 暫停 gone
// (3 of the 7 in Pistons–Heat, 2026-10-23). The game as if its timeout were
// still the last play while its clock hasn't moved.
const timeoutsSeen = new Map();
export function withTimeout(e) {
  if (e.kind !== 'match' || e.status?.state !== 'in') return e;
  const key = `${e.league}:${e.id}`;
  const lv = e.live || {};
  const at = `${e.status.period || 0}|${e.status.clock || ''}`;
  if (/timeout/i.test(lv.lastType || '') && !/end (of )?timeout/i.test(lv.lastType)) {
    timeoutsSeen.set(key, { at, lastType: lv.lastType, lastId: lv.lastId });
    return e;
  }
  const held = timeoutsSeen.get(key);
  if (!held) return e;
  if (held.at === at && /substitution/i.test(lv.lastType || '')) return { ...e, live: { ...lv, lastType: held.lastType, lastId: held.lastId } };
  timeoutsSeen.delete(key);
  return e;
}

// A live status in its two parts: the period, and what's after it (a word:
// 暫停, 結束, 休息, Timeout; a clock). 第3節 暫停 0:33 → 第3節 / 暫停 0:33,
// 第1節結束 → 第1節 / 結束, 第4節 8:01 → 第4節 / 8:01, 第1節 49.7 → 第1節 / 49.7, 5局上 alone.
export function liveParts(text) {
  let head = String(text).trim();
  // (Under a minute, ESPN's clock is seconds and tenths: 49.7.)
  const clockAt = /\s+(\d{1,2}:\d{2}(?:\.\d)?|\d{1,2}\.\d)$/.exec(head);
  const clock = clockAt ? clockAt[1] : '';
  if (clockAt) head = head.slice(0, clockAt.index);
  head = head.replace(/\s*·\s*/g, ' ').trim();
  // (Only after a period's number: 中場休息 stays whole.)
  const wordAt = /^(.*\d.*?)\s*(暫停|結束|休息|Timeout|TO|End|Delayed|Paused)$/i.exec(head);
  const word = wordAt ? wordAt[2] : '';
  if (wordAt) head = wordAt[1].trim();
  return [head, word, clock];
}

// The game page's own copy (ESPN's summary) against the game alone (its
// scoreboard, the one 首頁 shows), whichever is further on: the summary ran
// a minute and more behind (Jay 2026-11-06, an iPad: the page 83-98 at
// 8:34 while 首頁 had 85-103 at 7:37). The page keeps its own (plays, box
// score, fouls), with the game's score, line score and status when the game's
// is ahead.
const STATE = { pre: 0, in: 1, post: 2 };
const clockLeft = c => {
  const m = String(c ?? '').match(/^(?:(\d+):)?(\d+(?:\.\d+)?)$/);
  return m ? Number(m[1] || 0) * 60 + Number(m[2]) : NaN;
};
const total = x => (Number(x?.home?.score) || 0) + (Number(x?.away?.score) || 0);
// > 0: a is further on than b.
export function aheadOf(a, b) {
  const s = (STATE[a?.status?.state] ?? 0) - (STATE[b?.status?.state] ?? 0);
  if (s) return s;
  const p = (Number(a?.status?.period) || 0) - (Number(b?.status?.period) || 0);
  if (p) return p;
  const ca = clockLeft(a?.status?.clock);
  const cb = clockLeft(b?.status?.clock);
  if (Number.isFinite(ca) && Number.isFinite(cb) && ca !== cb) return cb - ca;
  return total(a) - total(b);
}
export function withNewest(sm, game) {
  if (!sm || !game?.status || !sm.home || !sm.away || aheadOf(game, sm) <= 0) return sm;
  const side = (s, g) => (g && String(g.id) === String(s.id) ? { ...s, score: g.score ?? s.score, lines: g.lines?.length ? g.lines : s.lines } : s);
  return { ...sm, status: { ...sm.status, ...game.status }, home: side(sm.home, game.home), away: side(sm.away, game.away) };
}
