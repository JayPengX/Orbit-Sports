import { foulEn, foulZh, subsEn, subsZh, tripEn, tripZh, foldPlays, decidingPlays, whyText } from './plays.mjs';
// A win probability line's key moments: where the game turned, and why.
// Baseball: the plays and innings that moved the home side's chance most;
// basketball: its scoring runs that moved it (runMoments: an NBA game turns
// on runs, not one shot) and the plays that decided its end (closing);
// American football: the scores that took the lead and the plays that turned
// it (footballMoments).
// A line from Polymarket's market has no
// plays of its own: the game's scores, red cards and missed penalties, each
// with how far the price moved around it. Plain data in, plain data out.
//
//   playMoments(points, sport, side)            ESPN's line (each point's play)
//   eventMoments(points, events, xs, side)      Polymarket's (events by the clock)
//     side: { home: { id, name }, away: { id, name }, en }
//     → [{ i, delta, side: 'home' | 'away', icon, text }] by time, the five biggest at most

const KEEP = 5;
const value = p => p.home + (p.draw ?? 0) / 2;

// ---- What a play was, in a few words ----
const MLB_ZH = [
  [/grand slam/i, '滿貫全壘打'],
  [/home run|homered/i, '全壘打'],
  [/triple/i, '三壘安打'],
  [/double play/i, '雙殺'],
  [/double/i, '二壘安打'],
  [/single/i, '一壘安打'],
  [/sac(rifice)? fly/i, '高飛犧牲打'],
  [/sac(rifice)? bunt/i, '犧牲觸擊'],
  [/intentional walk/i, '故意四壞'],
  [/walk|base on balls/i, '保送'],
  [/hit by pitch/i, '觸身球'],
  [/wild pitch/i, '暴投'],
  [/passed ball/i, '捕逸'],
  // (Reached on the fielders' error: said so, never "Alvarez 失誤" as if the batter made it.)
  [/error/i, '對手失誤上壘'],
  [/fielder'?s choice/i, '野手選擇'],
  [/caught stealing/i, '盜壘失敗'],
  [/picked off|pickoff/i, '牽制出局'],
  [/defensive indifference/i, '無防守盜壘'],
  [/stolen base|stole/i, '盜壘'],
  [/balk/i, '投手犯規'],
  [/catcher'?s interference/i, '捕手妨礙'],
  [/strike|struck out/i, '被三振'],
  [/ground/i, '滾地出局'],
  // (Only a line drive: "Lineup Change" read as one.)
  [/\blined\b|line ?out|line drive/i, '平飛出局'],
  [/pop|foul out/i, '內野飛球出局'],
  [/fly|flied/i, '高飛出局'],
  // A runner moving up on no batted ball ("to second on a throw").
  [/ to (second|third|home)\b| advanced/i, '推進']
];
const MLB_EN = [
  [/grand slam/i, 'grand slam'], [/home run|homered/i, 'homers'], [/triple/i, 'triples'], [/double play/i, 'double play'], [/double/i, 'doubles'],
  [/single/i, 'singles'], [/sac(rifice)? fly/i, 'sac fly'], [/sac(rifice)? bunt/i, 'sac bunt'], [/intentional walk/i, 'walked on purpose'],
  [/walk|base on balls/i, 'walks'], [/hit by pitch/i, 'hit by pitch'], [/wild pitch/i, 'wild pitch'], [/passed ball/i, 'passed ball'],
  [/error/i, 'reaches on error'], [/fielder'?s choice/i, "fielder's choice"], [/caught stealing/i, 'caught stealing'], [/stolen base|stole/i, 'steals'],
  [/strike|struck out/i, 'strikes out'], [/ground/i, 'grounds out'], [/\blined\b|line ?out|line drive/i, 'lines out'], [/pop|foul out/i, 'pops out'], [/fly|flied/i, 'flies out']
];
// A thief by family name ("Ronald Holland II" → "Holland II"): the row stays one line.
const initial = name => (name ? name.replace(/^\S+\s+(?=\S)/, '') : name);
// A basketball play in a few words: made or missed and what, a free throw,
// a turnover (and who stole it), a foul, a rebound, a block.
function basketballZh(play) {
  const t = `${play.type} ${play.text}`;
  const made = play.scoring || /\bmakes\b/i.test(play.text);
  if (/turnover|bad pass|traveling|lost ball|offensive foul/i.test(t)) {
    const thief = initial(/\(([^)]+?) steals?\)/i.exec(play.text)?.[1]);
    return `失誤${thief ? `（${thief} 抄截）` : ''}`;
  }
  if (/free throw/i.test(t)) return made ? '罰球命中' : '罰球不進';
  if (/shooting foul/i.test(t)) return '投籃犯規';
  if (/foul/i.test(t)) return '犯規';
  if (/offensive rebound/i.test(t)) return '進攻籃板';
  if (/rebound/i.test(t)) return '防守籃板';
  // A shot blocked: ESPN files it under the shooter ("Z. Williams blocks D. Jenkins's three"): his shot, who blocked it.
  const blocker = /^(.+?) blocks /i.exec(String(play.text || ''))?.[1];
  if (blocker) return `${/three point|3-pt/i.test(t) ? '三分' : /dunk/i.test(t) ? '灌籃' : /layup|finger roll/i.test(t) ? '上籃' : '出手'}被火鍋（${initial(blocker)}）`;
  if (/block/i.test(t)) return '火鍋';
  // (A league's own steal or assist said alone, on no turnover or basket: TPBL's, now and then.)
  if (/ steal$/i.test(String(play.text || ''))) return '抄截';
  if (/ assist$/i.test(String(play.text || ''))) return '助攻';
  const shot = /three point|3-pt/i.test(t) ? '三分' : /dunk/i.test(t) ? '灌籃' : /layup|finger roll/i.test(t) ? '上籃' : /heave/i.test(t) ? '遠投' : /hook/i.test(t) ? '勾射' : /tip/i.test(t) ? '補籃' : '跳投';
  return `${shot}${made ? '命中' : '不進'}`;
}

const ICON = { baseball: '⚾', basketball: '🏀', soccer: '⚽' };
const firstOf = (list, ...texts) => list.find(([re]) => texts.some(t => re.test(t || '')))?.[1];
// The doer from the play's words where ESPN names nobody ("Rice homered to right").
const named = text => /^(?:\([^)]*\)\s*)?([A-Z][\w.'’-]*(?:\s+[A-Z][\w.'’-]*){0,2})/.exec(text || '')?.[1] || '';
// The first sentence, never cut at an initial ("E. Hernández homered").
export const sentence = text => String(text || '').replace(/^\([^)]*\)\s*/, '').split(/(?<=(?<!\b[A-Z])\.)\s/)[0].slice(0, 90);

// Baseball's lineup changes (ESPN's "Lineup Change"): a pitcher replaced, a
// pinch-hitter or -runner, a fielder moved; '' for any other play.
const FIELD_ZH = { 'left field': '左外野', 'center field': '中外野', 'right field': '右外野', 'first base': '一壘', 'second base': '二壘', 'third base': '三壘', shortstop: '游擊', catching: '捕手', pitching: '投手', 'designated hitter': '指定打擊' };
export function lineupZh(play) {
  const t = String(play.text || '').trim().replace(/\.$/, '');
  if (!/lineup change/i.test(play.alt || '') && !/ (relieved|hit for|ran for) /.test(t)) return '';
  let m;
  if ((m = /^(.+?) relieved (.+)$/.exec(t))) return `換投：${m[1]} 接替 ${m[2]}`;
  if ((m = /^(.+?) hit for (.+)$/.exec(t))) return `代打：${m[1]} 替 ${m[2]}`;
  if ((m = /^(.+?) ran for (.+)$/.exec(t))) return `代跑：${m[1]} 替 ${m[2]}`;
  if ((m = /^(.+?) (?:in |to |at |playing )?(left field|center field|right field|first base|second base|third base|shortstop|catching|pitching|designated hitter)$/.exec(t))) return `守備調整：${m[1]} ${m[2] === 'catching' || m[2] === 'pitching' ? '擔任' : '改守'}${FIELD_ZH[m[2]]}`;
  return '陣容調整';
}
// A basket in English as short as the Chinese: who, then what (ESPN's
// "Dillon Jones makes running layup (Labaron Philon Jr. assists)" ran past its row).
export function basketEn(p) {
  // (A folded free-throw trip, an and-one: plays.mjs.)
  if (p.ft) return `${p.who} ${tripEn(p.ft)}`;
  if (p.andOne) return `${basketEn({ ...p, andOne: null })}, and-one${p.andOne.made ? '' : ' missed'}`;
  const t = `${p.type || ''} ${p.text || ''}`;
  const ft = /free throw[^0-9]*(\d) of (\d)/i.exec(String(p.text || ''));
  const what = ft ? `free throw ${ft[1]}/${ft[2]}` : /three point/i.test(t) ? 'three' : /dunk/i.test(t) ? 'dunk' : /alley oop/i.test(t) ? 'alley-oop' : /layup/i.test(t) ? 'layup' : /hook/i.test(t) ? 'hook shot' : /tip/i.test(t) ? 'tip-in' : 'jumper';
  if (/turnover|bad pass|traveling|lost ball/i.test(t)) return `${p.who} turnover`;
  return `${p.who} ${/\bmisses\b|\bblocks\b/i.test(p.text || '') ? 'missed ' : ''}${what}`;
}
// An own goal (ESPN's own-goal in every soccer league: filed under the side
// it counts for, the defender who put it in named on it, as the rules credit it).
export const ownGoal = play => /own-goal/.test(String(play?.kind || ''));
export function playText(sport, play, en, team) {
  const who = play.who || named(play.text);
  // Baseball in English, as short as the Chinese: who, what, the RBIs (ESPN's
  // sentence ran on: "DeLauter singled to right, Kwan scored, DeLauter out…").
  if (en && sport === 'baseball' && !lineupZh(play)) {
    const what = firstOf(MLB_EN, play.alt, play.text);
    // (Runs in on an error aren't the batter's to drive in: runs, not RBIs.)
    if (what) return [who, what].filter(Boolean).join(' ') + (play.scoring && play.value ? (what === 'reaches on error' ? ` · ${play.value} run${play.value > 1 ? 's' : ''}` : ` · ${play.value} RBI`) : '');
  }
  if (en && sport === 'basketball' && who && /\bmakes\b|\bmade\b|\bmisses\b|turnover/i.test(`${play.type} ${play.text}`)) return basketEn({ ...play, who });
  if (en && sport === 'soccer' && ownGoal(play) && who) return `${who} own goal`;
  if (en) return sentence(play.text) || play.type;
  if (sport === 'baseball') {
    // A lineup change before any at-bat's words ("Kelly relieved Sulser" read
    // as a lineout: "Lineup" has "line" in it).
    const change = lineupZh(play);
    if (change) return change;
    const what = firstOf(MLB_ZH, play.alt, play.text) || '關鍵打擊';
    return [who, what].filter(Boolean).join(' ') + (play.scoring && play.value ? (what === '對手失誤上壘' ? ` · 得 ${play.value} 分` : ` · ${play.value} 分打點`) : '');
  }
  // A team's own (a team rebound, a shot clock violation): the side's name, never ESPN's English.
  if (sport === 'basketball') return [play.who || team || who, basketballZh(play)].filter(Boolean).join(' ');
  // (An own goal said as one, by the defender who put it in: "T. Parker 進球" beside the other side's gain read as wrong, Jay 2026-11-06.)
  if (sport === 'soccer') return [who, play.kind === 'red' ? '紅牌' : ownGoal(play) ? '烏龍球' : '進球'].filter(Boolean).join(' ');
  if (sport === 'football') return footballZh(play, who);
  return [who, play.type].filter(Boolean).join(' ');
}
// An NFL score in Chinese, from ESPN's words (its play type can be wrong: a
// pass touchdown filed "Fumble Recovery (Own)", a fumble return "Kickoff"):
// "Croskey-Merritt 5 碼跑陣達陣", "Stevens 52 碼射門得分", the try after it.
export function footballZh(play, who = '') {
  const t = String(play.text || '');
  const yd = /(\d+) Yd/i.exec(t)?.[1];
  const m = (re, zh) => (re.test(t) ? zh : '');
  const what =
    m(/Yd pass from/i, '接球達陣') || m(/Yd (Rush|Run)\b/i, '跑陣達陣') || m(/Field Goal/i, '射門得分') || m(/Interception Return/i, '抄截回攻達陣') ||
    m(/Fumble (Return|Recovery)/i, '掉球回攻達陣') || m(/Kickoff Return/i, '開球回攻達陣') || m(/Punt Return/i, '棄踢回攻達陣') || m(/Blocked/i, '阻擋回攻達陣') ||
    m(/Safety/i, '安防得分') || (/touchdown/i.test(play.type || '') ? '達陣' : '得分');
  const from = /pass from (.+?)\s*(?:\(|$)/i.exec(t)?.[1];
  const tryZh = /two-point/i.test(t) ? (/fail/i.test(t) ? '兩分轉換失敗' : '兩分轉換成功') : /\(.*Kick\)/i.test(t) ? '' : /PAT failed|Kick (failed|blocked)/i.test(t) ? '加分踢失敗' : '';
  const surname = x => String(x || '').trim().split(/\s+/).at(-1);
  const name = who || named(t);
  // (The how in brackets: the row's line under the name, as a goal's.)
  const how = [yd && what !== '安防得分' ? `${yd} 碼` : '', from && !play.helpers?.length ? `${surname(from)} 傳球` : '', tryZh].filter(Boolean).join('・');
  return `${[name, what].filter(Boolean).join(' ')}${how ? `（${how}）` : ''}`;
}

// The swing's side: the home side's chance up, theirs; down, the away side's.
const sideOf = (delta, side) => (delta >= 0 ? side.home : side.away);
// A score only ever helps the side that scored: its swing in that side's
// favour, 0 when the line didn't show one, never a gain for the other side
// (Simpson's RBI double, Rays down 4-0 with two out in the 9th, read
// 釀酒人 +2%: the half's last out had been counted as the double's, Jay 2026-11-06).
const toward = (s, d) => (s === 'home' ? Math.max(0, d) : Math.min(0, d));
const homeAway = (id, side) => (id == null || id === '' ? null : String(id) === String(side.home.id) ? 'home' : String(id) === String(side.away.id) ? 'away' : null);
const teamName = (id, side) => (String(id) === String(side.home.id) ? side.home.name : String(id) === String(side.away.id) ? side.away.name : '');

// Basketball, a high-scoring game where one three is just a possession (and
// ESPN's line jumps on one, then jumps back): before the last two minutes
// only the runs; a possession is a moment only at the end (closing),
// where one can decide it.
//
// A run is what a broadcast calls one: a stretch where one side scored three
// in four of the points or more (25-7, 19-1, 11-0), RUN_NET or more ahead of
// the other, from its own basket to its own basket. It's key when the chance
// moved RUN_SWING or more over it (from just before its first basket to its
// last). Never a stretch the line drifted over: told by its points, a
// two-quarter slide read "76人 76-52 超前" over an 85–92 score, a 3-2
// "攻勢" moved it 39% (Jay 2026-11-14). The biggest few (RUNS), none sharing
// a basket; each told where it ended, its points inside the score there.
const RUN_NET = 8;
const RUN_SWING = 0.15;
const RUNS = 4;
const TIGHT = 0.9;
// The score at point `k` as { home, away }: scoreAt's (its play's, else the
// last before it with one: a timeout's play has none, read 0-0 it made a run "-5--12").
const lastScore = (points, k) => {
  const [away, home] = scoreAt(points, k) || [0, 0];
  return { home, away };
};
// Every change of the score: the point it's on, the score before and after it.
function scoreChanges(points) {
  const out = [];
  let was = { home: 0, away: 0 };
  points.forEach((p, k) => {
    if (p.play?.home == null || p.play?.away == null) return;
    const now = { home: Number(p.play.home) || 0, away: Number(p.play.away) || 0 };
    if (now.home !== was.home || now.away !== was.away) out.push({ k, before: was, after: now });
    was = now;
  });
  return out;
}
function runMoments(points, side) {
  const vals = points.map(value);
  const scores = scoreChanges(points);
  const found = [];
  for (let a = 0; a < scores.length; a++)
    for (let b = a; b < scores.length; b++) {
      const [s0, s1] = [scores[a].before, scores[b].after];
      const who = s1.home - s0.home > s1.away - s0.away ? 'home' : 'away';
      const other = who === 'home' ? 'away' : 'home';
      const [us, them] = [s1[who] - s0[who], s1[other] - s0[other]];
      if (us - them < RUN_NET || them * 3 > us) continue;
      if (!(scores[a].after[who] > s0[who]) || !(s1[who] > scores[b].before[who])) continue;
      const delta = vals[scores[b].k] - vals[Math.max(0, scores[a].k - 1)];
      if ((who === 'home' ? delta : -delta) < RUN_SWING) continue;
      found.push({ a, b, who, us, them, delta });
    }
  // The biggest first; each the tightest run inside it that did nearly as
  // much (TIGHT): never stretched over the baskets traded after it while a
  // decided game's 2% drifted to 0% (Lakers at Kings, 2026-10-05).
  const size = r => r.us + r.them;
  const kept = [];
  for (const r of found.sort((x, y) => Math.abs(y.delta) - Math.abs(x.delta))) {
    if (kept.length >= RUNS) break;
    const best = found.filter(x => x.who === r.who && x.a >= r.a && x.b <= r.b && Math.abs(x.delta) >= TIGHT * Math.abs(r.delta)).sort((x, y) => size(x) - size(y) || Math.abs(y.delta) - Math.abs(x.delta))[0];
    if (kept.every(o => best.b < o.a || best.a > o.b)) kept.push(best);
  }
  return kept.map(({ a, b, who, us, them, delta }) => {
    const other = who === 'home' ? 'away' : 'home';
    const lead = s => s[who] - s[other];
    // What it did to the score: from behind (or level, after the start) to ahead, 超前; from behind to level, 追平.
    const [s0, s1] = [scores[a].before, scores[b].after];
    const fresh = s0.home + s0.away === 0;
    const turned = lead(s1) > 0 && (lead(s0) < 0 || (lead(s0) === 0 && !fresh)) ? 'lead' : lead(s1) === 0 && lead(s0) < 0 ? 'tie' : '';
    // The basket that put them ahead (for 此後未再落後).
    let took = null;
    for (let j = a; j <= b; j++) if (lead(scores[j].after) > 0 && lead(scores[j].before) <= 0) took = scores[j].k;
    const said = turned === 'lead' ? (side.en ? ' · takes the lead' : lead(s0) < 0 ? ' · 反超' : ' · 超前') : turned === 'tie' ? (side.en ? ' · ties it' : ' · 追平') : '';
    const text = side.en ? `${side[who].name} ${us}-${them} run${said}` : `${side[who].name} ${us}-${them} 攻勢${said}`;
    const [i, from] = [scores[b].k, Math.max(0, scores[a].k - 1)];
    return { i, from, delta, side: who, icon: ICON.basketball, text, team: side[who].id, periods: [points[from].n, points[i].n], turned, ...(took != null ? { took } : {}) };
  }).sort((x, y) => x.i - y.i);
}

// Who did an inning's scoring: its one big hit (3 of 4 runs: that hit, its
// RBIs); else back-to-back homers named together (1 run each: no one of them
// is the story); a string of small ones (no one hit much: the owner,
// 2026-10-18) as that, its batters named; else its two hits, each said.
const HOMER = /home run|homered|grand slam/i;
const whoOf = p => p.who || named(p.text);
// (`said` gets the hitters the words name, for their faces.)
function rallyHits(points, hits, key, runs, en, team, said = []) {
  const top = points[key].play;
  if (hits.length === 1 || (Number(top.value) || 0) * 2 > runs) return said.push(key), playText('baseball', top, en, team);
  const homers = hits.filter(k => HOMER.test(`${points[k].play.alt} ${points[k].play.text}`));
  // Back to back: two (or more) homers with no scoring play between them.
  const run = [];
  for (const k of homers) if (!run.length || hits.indexOf(k) === hits.indexOf(run.at(-1)) + 1) run.push(k);
  else if (run.length < 2) run.splice(0, run.length, k);
  if (run.length >= 2) {
    said.push(...run.slice(0, 3));
    const names = run.slice(0, 3).map(k => whoOf(points[k].play));
    return en ? `${names.join(', ')} back-to-back homers` : `${names.join('、')} 背靠背全壘打`;
  }
  if (hits.length >= 3) {
    // Two named on the line (it fits a phone), how many drove runs in under it.
    said.push(...hits.slice(0, 2));
    const names = hits.slice(0, 2).map(k => whoOf(points[k].play));
    return en ? `${names.join(', ')} and more · ${hits.length} RBI plays` : `${names.join('、')} 等串聯 · ${hits.length} 次打點`;
  }
  const two = [...hits].sort((x, y) => (Number(points[y].play.value) || 0) - (Number(points[x].play.value) || 0)).slice(0, 2).sort((x, y) => x - y);
  // The names on the line, what each did under it (both on one line overran its chip).
  said.push(...two);
  const did = k => firstOf(en ? MLB_EN : MLB_ZH, points[k].play.alt, points[k].play.text) || (en ? 'scores' : '安打');
  return `${two.map(k => whoOf(points[k].play)).join(en ? ', ' : '、')} · ${two.map(did).join(en ? ', ' : '、')}`;
}

// Baseball, a low-scoring game (the owner, 2026-10-18): its scoring, every
// half-inning with runs one moment (its hitters named, the dot on the last
// run), and the pitching that held it: the few outs that moved it most,
// the pitcher's (a strikeout with the bases loaded). PITCHES at most, each
// a swing of PITCH or more, so the list stays short.
const lead = p => (p && p.home != null && p.away != null ? Math.sign(Number(p.home) - Number(p.away)) : null);
const PITCH = 0.1;
const PITCHES = 3;
function baseballMoments(points, side) {
  const vals = points.map(value);
  const out = [];
  const score = k => lastScore(points, k);
  let a = 1;
  for (let i = 1; i <= points.length; i++) {
    if (i < points.length && points[i].n === points[a].n && points[i].half === points[a].half) continue;
    const b = i - 1;
    const [s0, s1] = [score(a - 1), score(b)];
    const got = k => (Number(s1?.[k]) || 0) - (Number(s0?.[k]) || 0);
    // The side at bat (top: the away side), else whichever scored (a line with no halves).
    const bats = points[a].half ? (points[a].half === 'top' ? 'away' : 'home') : got('home') > 0 ? 'home' : 'away';
    const runs = got(bats);
    const scored = [...Array(b - a + 1).keys()].map(k => a + k).filter(k => points[k].play?.scoring);
    if (runs > 0 && scored.length) {
      const last = scored.at(-1);
      const team = side[bats];
      const when = side.en ? `${points[a].half === 'top' ? 'Top' : 'Bottom'} ${points[a].n}` : `${points[a].n}局${points[a].half === 'top' ? '上' : '下'}`;
      const hits = scored.filter(k => whoOf(points[k].play));
      const key = [...hits].sort((x, y) => (Number(points[y].play.value) || 0) - (Number(points[x].play.value) || 0) || Math.abs(vals[y] - vals[y - 1]) - Math.abs(vals[x] - vals[x - 1]))[0];
      const named = [];
      const told = key != null ? rallyHits(points, hits, key, runs, side.en, team.name, named) : '';
      // Two (or three) players named: each one's face (the owner, 2026-10-18).
      const faces = [...new Map(named.map(k => points[k].play.pic).filter(Boolean).map(p => [p.id || p.name || p, p])).values()];
      // The inning's runs when the words don't already say them all.
      const total = key != null && hits.length === 1 && (Number(points[key].play.value) || 0) >= runs ? '' : side.en ? ` · ${runs}-run inning` : ` · 這局共 ${runs} 分`;
      const [l0, l1] = [lead(s0), lead(s1)];
      const turned = l0 != null && l1 != null && l1 !== l0 ? (l1 === 0 ? 'tie' : 'lead') : '';
      const said = turned ? (side.en ? (turned === 'tie' ? ' · ties it' : ' · takes the lead') : turned === 'tie' ? ' · 追平' : ' · 超前') : '';
      // The rally's own swing: from the batting side's low in the half before its
      // first run to its last run (the outs after it, or a strikeout before the
      // first hit, aren't the rally's).
      const lift = k => (bats === 'home' ? vals[k] : -vals[k]);
      let low = a - 1;
      for (let k = a; k < scored[0]; k++) if (lift(k) < lift(low)) low = k;
      const delta = toward(bats, vals[last] - vals[low]);
      const text = told ? told + total + said : (side.en ? `${team.name} score ${runs} · ${when}` : `${team.name} ${when}攻下 ${runs} 分`) + said;
      out.push({ i: last, from: a, delta, side: bats, icon: ICON.baseball, text, pic: key != null ? points[key].play.pic : null, pics: faces.length > 1 ? faces.slice(0, 2) : null, team: team.id, src: points[key ?? last].play, rally: true, always: true, turned });
    }
    a = i;
  }
  // The pitching: outs (no run on them) that moved it most towards the side in the field.
  const outs = [];
  for (let k = 1; k < points.length; k++) {
    const play = points[k].play;
    if (!play || play.scoring || !play.pitcher?.who) continue;
    const field = points[k].half === 'bottom' ? 'away' : 'home';
    const delta = vals[k] - vals[k - 1];
    if ((field === 'home' ? delta : -delta) < PITCH) continue;
    if (!/strike|struck out|out|double play|ground|fly|flied|pop|line/i.test(`${play.alt} ${play.text} ${play.type}`)) continue;
    const batter = whoOf(play);
    const text = side.en
      ? /strike|struck out/i.test(`${play.alt} ${play.text}`)
        ? `${play.pitcher.who} strikes out ${batter}`.trim()
        : `${play.pitcher.who} retires ${batter} · ${firstOf(MLB_EN, play.alt, play.text) || 'out'}`
      : /strike|struck out/i.test(`${play.alt} ${play.text}`)
        ? `${play.pitcher.who} 三振 ${batter}`.trim()
        : `${play.pitcher.who} 讓 ${batter} ${firstOf(MLB_ZH, play.alt, play.text) || '出局'}`;
    outs.push({ i: k, delta, side: delta >= 0 ? 'home' : 'away', icon: ICON.baseball, text, pic: play.pitcher.pic, team: side[field].id, src: play, pitch: true, always: true });
  }
  const pitches = outs.sort((x, y) => Math.abs(y.delta) - Math.abs(x.delta)).slice(0, PITCHES);
  return [...out, ...pitches].sort((x, y) => x.i - y.i);
}

export function playMoments(points, sport, side) {
  if (!points.length || !points.every(p => p.n)) return [];
  if (sport === 'baseball') return baseballMoments(points, side);
  const over = points.slice(-3).some(p => /end (of )?game/i.test(`${p.play?.type} ${p.play?.text}`));
  if (sport === 'football') return footballMoments(points, side, over);
  const runs = runMoments(points, side);
  // The plays that decided a close one (plays.mjs decidingPlays), each with why; the go-ahead
  // before the last two minutes said by its run where one holds it.
  const plays = closing(points, side, over).filter(m => m.late || !runs.some(f => m.i >= f.from && m.i <= f.i));
  return decided(points, [...runs, ...plays], side).sort((x, y) => x.i - y.i);
}
// Basketball's deciding plays on the chart: each at its own point, its swing the stoppage's (the
// foul and its free throws are one), on the side it helped.
function closing(points, side, over) {
  const vals = points.map(value);
  const feed = foldPlays(points.flatMap((p, i) => (p.play ? [{ ...p.play, periodNum: p.n, at: i }] : [])));
  return decidingPlays(feed, over).map(p => {
    let from = p.at;
    while (from > 1 && p.clock && points[from - 1].n === p.periodNum && points[from - 1].play?.clock === p.clock) from--;
    let to = p.at;
    while (p.clock && points[to + 1]?.n === p.periodNum && points[to + 1].play?.clock === p.clock) to++;
    const by = homeAway(p.team, side);
    const helped = p.empty ? (by === 'home' ? 'away' : 'home') : by;
    const delta = [vals[to] - vals[from - 1], vals[p.at] - vals[Math.max(0, p.at - 1)]].map(d => toward(helped, d)).find(Boolean) || 0;
    const text = p.ft && side.en ? basketEn(p) : p.ft ? `${p.who || teamName(p.team, side)} ${tripZh(p.ft)}` : playText('basketball', p, side.en, teamName(p.team, side));
    // (An and-one or two free throws: the point whose score is the row's.)
    let i = p.at;
    while (i < to && (points[i].play?.home !== p.home || points[i].play?.away !== p.away)) i++;
    return { i, delta, side: helped, icon: ICON.basketball, text: `${text} · ${whyText(p.why, side.en)}`, pic: p.pic, team: p.team, src: p, why: whyText(p.why, side.en), decides: true, late: Boolean(lateClock('basketball', points[p.at])) };
  });
}

// American football's: the scores that changed the game and the plays that turned it (Jay 12-29,
// key plays "make no sense": the NFL's were basketball's runs, 海豚 10-0 攻勢 for a game the other
// side won on a kick 95 seconds from the end). Every score that took or tied the lead, the one
// ahead for good said so; the biggest other scores, how near or how far they made it; a ball
// lost, a kick missed or one long gain that swung it; and a one-score game's last chance gone.
const TURN = 0.12;
const ONE_SCORE = 8;
const FOOT_MAX = 8;
const LOST_BALL = /INTERCEPTED by|field goal is (No Good|BLOCKED)/i;
const ballLost = p => LOST_BALL.test(footballFinal(p.text)) || /\(Opponent\)/i.test(p.type || '');
function footballMoments(points, side, over) {
  const vals = points.map(value);
  const scores = scoreChanges(points);
  const m1 = s => s.home - s.away;
  const out = [];
  const rest = [];
  const add = (i, w, who, delta, why) => out.push({ i, w, delta, side: who, icon: '🏈', text: [footballKey(points[i].play, side.en), whyText(why, side.en)].filter(Boolean).join(' · '), pic: points[i].play.pic, team: side[who].id, src: points[i].play, why: whyText(why, side.en), decides: true });
  const won = Math.sign(scores.length ? m1(scores.at(-1).after) : 0);
  const good = won ? scores.findLastIndex(s => Math.sign(m1(s.after)) === won && Math.sign(m1(s.before)) !== won) : -1;
  const secs = i => String(points[i].play?.clock || '').split(':').reduce((sum, x) => sum * 60 + (Number(x) || 0), 0);
  scores.forEach((s, n) => {
    const [was, now] = [m1(s.before), m1(s.after)];
    const who = now > was ? 'home' : 'away';
    // (ESPN puts a score's swing on it or on the kickoff after it.)
    const delta = [0, 1].map(j => toward(who, (vals[s.k + j] ?? vals[s.k]) - vals[Math.max(0, s.k - 1)])).sort((x, y) => Math.abs(y) - Math.abs(x))[0];
    const late = points[s.k].n >= 4;
    const gap = Math.abs(now);
    const mine = Math.sign(now) === (who === 'home' ? 1 : -1);
    const later = scores.slice(n + 1);
    const swap = Math.sign(now) !== Math.sign(was);
    if (n === good) return add(s.k, 10, who, delta, { key: !over ? (was ? 'back' : 'lead') : !later.length && (points[s.k].n > 4 || secs(s.k) <= 120) ? 'winner' : was ? 'goodBack' : 'good' });
    if (swap && (was || n)) return add(s.k, late ? 8 : 5, who, delta, { key: !now ? 'tie' : was ? 'back' : 'lead' });
    // (Out of one score's reach late on, and never back in it.)
    if (late && over && mine && n > good && Math.abs(was) <= ONE_SCORE && gap > ONE_SCORE && later.every(x => Math.abs(m1(x.after)) > ONE_SCORE)) return add(s.k, 7, who, delta, { key: 'seal' });
    if (late && !mine && gap <= ONE_SCORE && n > good) return add(s.k, 6, who, delta, { key: 'near', n: gap });
    const say = () => add(s.k, Math.abs(delta) * 10, who, delta, now ? { key: mine ? 'away' : 'near', n: gap } : null);
    if (Math.abs(delta) >= TURN) say();
    else rest.push({ delta, say });
  });
  const scored = new Set(scores.map(s => s.k));
  points.forEach((p, i) => {
    if (!i || !p.play || scored.has(i) || p.play.scoring || !/pass|end|tackle|guard|middle|field goal|sacked|FUMBLES/i.test(p.play.text)) return;
    const delta = vals[i] - vals[i - 1];
    const yards = Number(/for (\d+) yards?/i.exec(footballFinal(p.play.text))?.[1]) || 0;
    const lost = ballLost(p.play);
    const by = homeAway(p.play.team, side);
    const who = delta >= 0 ? 'home' : 'away';
    if (Math.abs(delta) < TURN || (lost ? who === by : who !== by || yards < 20)) return;
    add(i, Math.abs(delta) * 10 + (lost ? 2 : 0), who, delta);
  });
  // The last chance: the side behind by one score, its last play with the ball after the last score.
  if (over && won && Math.abs(m1(scores.at(-1).after)) <= ONE_SCORE) {
    const behind = Math.abs(m1(scores.at(-1).after));
    const loser = won > 0 ? 'away' : 'home';
    const i = points.findLastIndex((p, k) => k > scores.at(-1).k && p.n >= 4 && p.play && homeAway(p.play.team, side) === loser && /pass|sacked|field goal|FUMBLES|INTERCEPTED/i.test(p.play.text) && !/PENALTY on.*No Play/i.test(p.play.text));
    const p = points[i]?.play;
    if (p && secs(i) <= 150 && (ballLost(p) || /incomplete|sacked/i.test(p.text))) {
      const worth = /field goal/i.test(p.text) ? 3 : 7;
      const at = out.findIndex(m => m.i === i);
      if (at >= 0) out.splice(at, 1);
      const who = won > 0 ? 'home' : 'away';
      add(i, 9, who, toward(who, vals[i] - vals[i - 1]), { key: worth > behind ? 'missedLead' : worth === behind || (worth === 7 && behind === 8) ? 'missedTie' : 'missed' });
    }
  }
  // (A game one side saw out: its few biggest scores, never one row alone.)
  for (const x of rest.sort((x, y) => Math.abs(y.delta) - Math.abs(x.delta))) if (out.length < 3) x.say();
  return out.sort((x, y) => y.w - x.w).slice(0, FOOT_MAX).sort((x, y) => x.i - y.i);
}

// A game over (its line at the end, 3% from either edge): what the winner
// did, and the play that won it. The loser's late flicker isn't key unless
// it really moved the game (a quarter of it): Brunson's three to go ahead
// with 1:32 left, +16%, in a game the 76ers took back (Jay 2026-10-31,
// "don't know why it's a crucial moment"). The winner's last go-ahead
// score is the one that won it, said so: 此後未再落後.
const LOSER_KEEP = 0.25;
function decided(points, found, side) {
  const end = value(points.at(-1) || { home: 0.5 });
  const won = end >= 0.97 ? 'home' : end <= 0.03 ? 'away' : '';
  if (!won) return found;
  // (In the last two minutes, only the winner's: what the loser did there
  // didn't hold. A late run ending on a shot listed on its own is that
  // shot: "L. James 跳投命中" says who, "76人 9-1 攻勢" doesn't.)
  const shots = new Set(found.filter(m => m.decides).map(m => m.i));
  const kept = found.filter(m => m.decides || (!(shots.has(m.i) || shots.has(m.took)) && (m.side === won || (Math.abs(m.delta) >= LOSER_KEEP && !lateClock('basketball', points[m.i])))));
  // The go-ahead: the winner's last moment that took the lead (a run's basket that did, or the shot).
  const last = [...kept].reverse().find(m => m.side === won && m.turned === 'lead');
  const k = last ? (last.took ?? last.i) : null;
  // (Only if no one went ahead again after it: the score's sign stays the winner's.)
  const sign = won === 'home' ? 1 : -1;
  const held = k != null && points.slice(k).every(p => p.play?.home == null || sign * (Number(p.play.home) - Number(p.play.away)) > 0);
  if (last && held) last.text = side.en ? last.text.replace(/ · takes the lead$/, ' · ahead for good') : `${last.text}，此後未再落後`;
  return kept;
}

// A Polymarket line: each event the market moved on (its price a minute
// before against five after); the scores and red cards always, as they're
// the story of a soccer game.
export function eventMoments(points, events, sport, side, times) {
  if (!points.length || !events?.length) return [];
  const at = t => {
    let k = 0;
    while (k + 1 < points.length && times[k + 1] <= t) k++;
    return k;
  };
  // A VAR check that ends in a card, a goal or a penalty is that one moment:
  // the result told (紅牌), not the process (VAR 推翻裁判判決), its swing from
  // the check on (Yarmoliuk's red at 45+10' and the VAR before it were two
  // rows, one with no dot of its own). A goal ruled out is its own result.
  const result = v => events.find(o => o !== v && ['red', 'score', 'miss'].includes(o.kind) && o.t >= v.t && o.t - v.t <= 360 && (!v.play.who || !o.play?.who || o.play.who === v.play.who || String(o.play.team) === String(v.play.team)));
  const merged = [];
  const from = new Map();
  for (const ev of events) {
    const r = ev.kind === 'var' && ev.play.kind !== 'deleted-after-review' ? result(ev) : null;
    if (r) from.set(r, Math.min(from.get(r) ?? Infinity, ev.t));
    else merged.push(ev);
  }
  events = merged;
  // A goal's, a card's own swing: from a minute before it to five after, but
  // not into another's (Foden's 1–0 at 19' and Maeda's 1–1 at 21': each took
  // the other's in, Ipswich +1% on both, and neither was dotted). Another
  // just before: from this one's own moment (its prices move a minute or
  // two after); another just after: up to that one's moment.
  const told = o => ['score', 'red', 'miss'].includes(o.kind) || (o.kind === 'var' && o.play.kind === 'deleted-after-review');
  const span = ev => {
    const t0 = Math.min(ev.t, from.get(ev) ?? Infinity);
    const prev = events.filter(o => o !== ev && told(o) && o.t < t0 && t0 - o.t < 300).at(-1);
    const next = events.find(o => o !== ev && told(o) && o.t > ev.t && o.t - ev.t < 300);
    return [at(prev ? t0 : t0 - 60), at(next ? next.t : ev.t + 300)];
  };
  const found = events
    .filter(ev => ev.t >= times[0] && ev.t <= times.at(-1) + 300)
    .map(ev => {
      const [i0, i1] = ev.kind === 'stop' || ev.kind === 'var' ? [at(Math.min(ev.t, from.get(ev) ?? Infinity) - 60), at(ev.t + 300)] : span(ev);
      // Play stopped: what the prices did meanwhile, their furthest from
      // before (a check waved off comes back: a spike, not a step), there.
      // A VAR decision too: the goal's swing, then back when it's ruled out.
      if (ev.kind === 'stop' || ev.kind === 'var') {
        // A stop's own move only: not a goal's, a card's or another
        // decision's next to it (Liverpool's 1–1 at 64' and an injury stop
        // the same minute: the stop took the goal's +27% as its own, +28%).
        // Measured after the swing of any before it, up to any after it.
        // (A VAR check the same: "No Penalty Liverpool" at 41' took
        // Lewis-Potter's goal at 44' as its own, Brentford +16%.)
        let [a, z] = [i0, i1];
        for (const o of events) {
            if (o === ev || o.kind === 'stop' || o.kind === 'var') continue;
            if (o.t <= ev.t && o.t + 300 > ev.t - 60) a = Math.max(a, at(o.t + 300));
            if (o.t > ev.t && o.t - 60 < ev.t + 300) z = Math.min(z, at(o.t - 60));
        }
        if (a >= z) return { i: i0, delta: 0, side: 'home', icon: ev.kind === 'var' ? '📺' : '⏸', text: '', always: false };
        let k = a;
        for (let j = a; j <= z; j++) if (Math.abs(value(points[j]) - value(points[a])) > Math.abs(value(points[k]) - value(points[a]))) k = j;
        const delta = value(points[k]) - value(points[a]);
        // A check: who it helped, by where the prices settled (a penalty
        // taken from Liverpool helps Brentford, whoever ESPN names on it);
        // a goal ruled out, its spike (the goal's swing, then back).
        // A check that undid what the referee gave (a penalty to Liverpool,
        // its spike, then "No Penalty"): the decision's own move, from the
        // spike's top back down (the net was nothing, and the spike went
        // unexplained, the owner 2026-10-18). One that gave: up to the top.
        if (ev.kind === 'var') {
          const ruledOut = ev.play.kind === 'deleted-after-review';
          const [rise, back] = [value(points[k]) - value(points[a]), value(points[z]) - value(points[k])];
          const net = ruledOut ? delta : Math.abs(back) >= Math.abs(rise) / 2 ? back : rise;
          return { i: k, t: ev.t, delta: net, side: net >= 0 ? 'home' : 'away', icon: '📺', text: varText(ev.play, side.en), always: ruledOut, pic: ev.play.pic, team: ev.play.team };
        }
        const text = /injury/i.test(ev.play.text || '') ? (side.en ? 'Play stopped for an injury' : '球員受傷，比賽暫停') : side.en ? 'Play stopped' : '比賽暫停';
        return { i: k, delta, side: delta >= 0 ? 'home' : 'away', icon: '⏸', text, always: false };
      }
      // A goal: the scoring side's swing (a late one for the side behind, the
      // final whistle inside its five minutes: its own lift, not the settling).
      const scorer = ev.kind === 'score' ? homeAway(ev.play.team, side) : null;
      let delta = value(points[i1]) - value(points[i0]);
      if (scorer && !toward(scorer, delta)) {
        let k = i0;
        for (let j = i0; j <= i1; j++) if (Math.abs(toward(scorer, value(points[j]) - value(points[i0]))) > Math.abs(toward(scorer, value(points[k]) - value(points[i0])))) k = j;
        delta = toward(scorer, value(points[k]) - value(points[i0]));
      }
      // On the line's step: the first point after it with half the swing
      // made (the prices move a minute or two after the goal), so the dot
      // sits where the line jumps, not before it (the owner, 2026-10-16).
      let i = Math.max(i0, Math.min(points.length - 1, at(ev.t) + 1, i1));
      for (let k = i; k <= i1; k++) {
        if (Math.abs(value(points[k]) - value(points[i0])) >= Math.abs(delta) / 2) {
          i = k;
          break;
        }
      }
      // Whose: a goal the scorer's; a card or a missed penalty, whoever it helped.
      const mover = scorer || (delta >= 0 ? 'home' : 'away');
      const icon = ev.kind === 'red' ? '🟥' : ev.kind === 'miss' ? '❌' : ICON[sport] || '•';
      // An own goal: told as one, its face the badge of the side it counted for (as the goal list has it), the defender
      // who put it in a small head under it (`by`, a tap to his page), never his face alone beside the other side's
      // gain; on the chart the same dot as any goal (Jay 2026-11-06: it counted all the same).
      const own = sport === 'soccer' && ev.kind === 'score' && ownGoal(ev.play);
      const text = ev.kind === 'miss' ? (side.en ? `${ev.play.who || ''} misses a penalty`.trim() : `${ev.play.who || ''} 12 碼罰球未進`.trim()) : playText(sport, { ...ev.play, kind: own ? ev.play.kind : ev.kind }, side.en, teamName(ev.play.team, side));
      return { i, t: ev.t, delta, side: mover, icon, text, always: sport === 'soccer' && ev.kind !== 'miss', pic: own ? null : ev.play.pic, team: ev.play.team, ...(own ? { own: true, by: ev.play.pic || null } : {}) };
    })
    .filter(m => m.always || Math.abs(m.delta) >= 0.08);
  return biggest(found);
}

// A VAR decision in words: a goal ruled out by its scorer; else what was
// decided (ESPN's type: "VAR - Referee decision cancelled", "VAR - Penalty…").
function varText(play, en) {
  const who = play.who || '';
  if (play.kind === 'deleted-after-review') return en ? `${who}'s goal ruled out by VAR`.trim() : `${who} 進球不算（VAR）`.trim();
  if (en) return `VAR: ${String(play.text || play.type || 'check').replace(/^.*VAR Decision:\s*/i, '').replace(/\.$/, '')}`;
  return varDecision(`${play.text || ''} ${play.type || ''}`, '');
}
// What a VAR check decided, said plainly (ESPN files most under "Referee
// decision cancelled"; its words say which: "VAR Decision: No Penalty
// Liverpool", "Penalty Augsburg", "No Goal …", "Goal … (Ante Budimir)",
// "Card upgraded Yehor Yarmoliuk (Brentford)", "Card Changed"). 12 碼罰球 in
// full (12 碼 alone said nothing, the owner 2026-10-18). `long`: 過程's row,
// with the team.
export function varDecision(text, team = '', { long = false } = {}) {
  const d = String(text || '').replace(/^.*VAR Decision:\s*/i, '').trim();
  const side = long && team ? team : '';
  if (/^No Penalty/i.test(d)) return side ? `VAR：取消${side}的 12 碼罰球` : 'VAR：取消 12 碼罰球';
  if (/^Penalty/i.test(d)) return side ? `VAR：改判${side}得到 12 碼罰球` : 'VAR：改判 12 碼罰球';
  if (/^No Goal/i.test(d) || /goal overturned|ruled out|no-goal/i.test(d)) return 'VAR：進球不算';
  if (/^Goal/i.test(d)) {
    const by = /\(([^)]+)\)\s*\.?$/.exec(d)?.[1];
    return `VAR：進球有效${long && by ? `（${shortName(by)}）` : ''}`;
  }
  if (/card upgraded/i.test(d)) {
    const by = /upgraded ([^(]+?)\s*\(/i.exec(d)?.[1];
    return `VAR：${long && by ? `${shortName(by)} ` : ''}改判紅牌`;
  }
  if (/card/i.test(d)) return 'VAR：改判出牌';
  if (/penalty/i.test(d)) return /cancel|no penalty/i.test(d) ? 'VAR：取消 12 碼罰球' : 'VAR：改判 12 碼罰球';
  if (/red/i.test(d)) return 'VAR：改判紅牌';
  return /cancel/i.test(d) ? 'VAR：推翻原判' : 'VAR 檢視';
}

// The biggest few (a soccer game's goals and red cards first), in the game's order.
function biggest(list) {
  return [...list]
    .sort((a, b) => Number(Boolean(b.always)) - Number(Boolean(a.always)) || Math.abs(b.delta) - Math.abs(a.delta))
    .slice(0, KEEP)
    .sort((a, b) => a.i - b.i);
}

// ---- An F1 race: what turned it ----
// bands: [{ i0, i1, kind: 'sc' | 'vsc' | 'red', from, to }] (points' indexes,
// and laps); events: [{ i, kind: 'pit' | 'lead' | 'out' | 'climb', k }] (k:
// the driver's place in names, each its short name; a climb's i0, from, to:
// where it began, its places). Each band told with its cause (b.why, b.who:
// names, nameOf turns into the shown name) and who gained most from just
// before it to two laps after it ended (the restart's swing: only while it
// was out, a red flag read "Hamilton +1%", Jay 2026-11-03: as if it didn't
// matter); a safety car turned red flag one moment. Every band, the start
// (with who led away from it), each drawn driver's climb through the field
// (Mexico 2026: Verstappen P5 to P1, never said before), a lead taken, a
// retirement, a stop that moved a chance 8 points: eight at most, by lap.
const BAND = { sc: ['安全車', 'Safety car'], vsc: ['虛擬安全車', 'Virtual safety car'], red: ['紅旗', 'Red flag'] };
export const bandName = (kind, en) => BAND[kind]?.[en ? 1 : 0] || kind;
const RACE_KEEP = 8;
// A climb's how ([passed on the road, the cars ahead stopping, out]) in a few words: 「：超車 3、2 人進站」;
// only stops: 「：前面 4 人進站」; none known: nothing.
export function climbWhy(how, en) {
  const [pass = 0, stop = 0, out = 0] = Array.isArray(how) ? how : [];
  if (!pass && !stop && !out) return '';
  if (!pass && !out) return en ? `: ${stop} ahead pitted` : `：前面 ${stop} 人進站`;
  const parts = en
    ? [pass ? `passed ${pass}` : '', stop ? `${stop} pitted` : '', out ? `${out} out` : '']
    : [pass ? `超車 ${pass}` : '', stop ? `${stop} 人進站` : '', out ? `${out} 人退賽` : ''];
  return `${en ? ': ' : '：'}${parts.filter(Boolean).join(en ? ', ' : '、')}`;
}
// `start`: the point the first lap ends at (the start's own swing, told as
// one: a short virtual safety car on lap 2 took the start's 23% before).
export function raceMoments(points, names, bands, events, en, nameOf = null, start = 0) {
  const last = points.length - 1;
  const c = (i, k) => points[Math.max(0, Math.min(last, i))].c[k];
  const found = [];
  // (Only a climb the market believed in, its chance up 3 points: places
  // taken back as the others stopped aren't one, Mexico 2026's Leclerc "P6 to P2, −19%".)
  const climbs = events.filter(ev => ev.kind === 'climb' && typeof ev.k === 'number' && ev.i && c(ev.i, ev.k) - c((ev.i0 ?? ev.i) - 1, ev.k) >= 0.03);
  // (A lead taken on the first lap is the start's; one reached at a climb's end, the climb's.)
  const leads = events.filter(ev => ev.kind === 'lead' && typeof ev.k === 'number' && ev.i && !climbs.some(x => x.k === ev.k && Math.abs(x.i - ev.i) <= 1));
  const startLead = start > 0 ? leads.find(ev => ev.i <= start) : null;
  if (start > 0) {
    const gains = names.map((_, k) => c(start, k) - c(0, k));
    // (Told by who gained most: Antonelli +19% from pole, not Verstappen −18%.)
    const k = gains.reduce((m, g, j) => (g > gains[m] ? j : m), 0);
    const lead = startLead ? names[startLead.k] : '';
    if (Math.abs(gains[k]) >= 0.05 || lead) found.push({ i: start, k: startLead?.k ?? k, delta: gains[k], gain: startLead && startLead.k !== k ? { k, delta: gains[k] } : null, icon: '🚦', text: lead ? (en ? `The start · ${lead} leads` : `起跑 · ${lead} 領先`) : en ? 'The start' : '起跑', always: true });
  }
  // A safety car the red flag came out under: one band, told as both.
  const merged = [];
  for (const b of bands) {
    const prev = merged.at(-1);
    if (prev && b.kind === 'red' && prev.kind !== 'red' && !prev.then && b.i0 <= prev.i1 + 1) merged[merged.length - 1] = { ...b, i0: prev.i0, from: prev.from, then: prev.kind, why: b.why || prev.why, who: b.who?.length ? b.who : prev.who };
    else merged.push(b);
  }
  for (const b of merged) {
    const gains = names.map((_, k) => c(b.i1 + 2, k) - c(b.i0, k));
    // (Told by who gained, as the start is: "Leclerc −9%" on a VSC read as a fault.)
    const k = gains.reduce((m, g, j) => (g > gains[m] ? j : m), 0);
    const who = (b.who || []).map(n => (nameOf ? nameOf(n) : n)).join(en ? ' and ' : '、');
    // What sent it out, in a few words (the drivers who stopped under it show on the chart).
    const cause = !who ? '' : en ? ` · ${who} ${b.why === 'crash' ? 'collided' : b.why === 'stopped' ? 'stopped' : 'out'}` : ` · ${who} ${b.why === 'crash' ? '碰撞' : b.why === 'stopped' ? '停車' : '退賽'}`;
    const name = b.then ? (en ? `${bandName(b.then, en)}, then red flag` : `${bandName(b.then, en)}轉紅旗`) : bandName(b.kind, en);
    // At its first lap (the shading starts at the lap before's end).
    found.push({ i: Math.min(b.i1, b.i0 + 1), k, delta: gains[k], icon: b.kind === 'red' ? '🟥' : '🚨', text: `${name}${cause}`, band: true, always: true, driver: b.who?.[0] || null, laps: b.from != null ? [b.from, b.to] : null });
  }
  for (const ev of climbs) {
    const delta = c(ev.i, ev.k) - c((ev.i0 ?? ev.i) - 1, ev.k);
    const name = names[ev.k];
    // (Where it came from under it: "Hamilton 從第 6 升到第 3" ran past a phone's line at 320.)
    // (And how, Jay 12-06: 「從第 9」 alone said where, never why: passed on the road, the cars ahead
    // stopping, or out of the race.)
    const why = climbWhy(ev.how, en);
    const text = ev.to === 1 ? (en ? `${name} to the lead · from P${ev.from}${why}` : `${name} 升到領先 · 從第 ${ev.from}${why}`) : en ? `${name} to P${ev.to} · from P${ev.from}${why}` : `${name} 升到第 ${ev.to} · 從第 ${ev.from}${why}`;
    found.push({ i: ev.i, k: ev.k, delta, icon: '📈', text, laps: ev.lap0 != null && ev.lap1 > ev.lap0 ? [ev.lap0, ev.lap1] : null, climb: true });
  }
  for (const ev of [...leads.filter(x => x !== startLead), ...events.filter(x => x.kind === 'pit' || x.kind === 'out')]) {
    // Leading away isn't a moment (the chart says who leads), nor a lead by one not drawn (no line of theirs).
    if (!ev.i || typeof ev.k !== 'number') continue;
    if (ev.kind === 'pit' && bands.some(b => ev.i >= b.i0 && ev.i <= b.i1)) continue;
    const delta = ev.kind === 'out' ? c(ev.i + 1, ev.k) - c(ev.i - 2, ev.k) : c(ev.i + (ev.kind === 'pit' ? 3 : 1), ev.k) - c(ev.i - 1, ev.k);
    if (ev.kind === 'pit' && Math.abs(delta) < 0.08) continue;
    const name = names[ev.k];
    const text = ev.kind === 'lead' ? (en ? `${name} takes the lead` : `${name} 取得領先`) : ev.kind === 'out' ? (en ? `${name} retires` : `${name} 退賽`) : en ? `${name} pits` : `${name} 進站`;
    // A lead the market doesn't believe in (taken on another's stop, its
    // chance down): told by who gained over it, not "Verstappen −5%" on his own lead.
    let gain = null;
    if (ev.kind === 'lead' && delta < 0) {
      const gains = names.map((_, k) => c(ev.i + 1, k) - c(ev.i - 1, k));
      const g = gains.reduce((m, x, j) => (x > gains[m] ? j : m), 0);
      if (gains[g] > 0) gain = { k: g, delta: gains[g] };
    }
    found.push({ i: ev.i, k: ev.k, delta, gain, icon: ev.kind === 'lead' ? '🏁' : ev.kind === 'out' ? '❌' : '🔧', text });
  }
  return [...found]
    .sort((a, b) => Number(Boolean(b.always)) - Number(Boolean(a.always)) || Number(Boolean(b.climb)) - Number(Boolean(a.climb)) || Math.abs(b.delta) - Math.abs(a.delta))
    .slice(0, RACE_KEEP)
    .sort((a, b) => a.i - b.i);
}

// The score at a point: ESPN's line, its play's (after it); Polymarket's, the
// last scoring play's by then (baseball's carry it), else the goals so far by
// each side (soccer's don't). [away, home] or null where there's nothing to go by.
export function scoreAt(points, i, events = [], homeId = '') {
  // (A model's line, soccer's: the score each point was worked out on.)
  const sc = points[i]?.sc;
  if (sc) return [sc[1], sc[0]];
  if (points[0]?.n) {
    for (let k = i; k >= 0; k--) {
      const p = points[k].play;
      if (Number.isFinite(Number(p?.home)) && Number.isFinite(Number(p?.away)) && p.home !== null && p.away !== null) return [Number(p.away), Number(p.home)];
    }
    return [0, 0];
  }
  const t = points[i]?.t;
  if (!Number.isFinite(t) || !events.length) return null;
  const by = events.filter(ev => ev.kind === 'score' && ev.t <= t);
  const told = [...by].reverse().find(ev => ev.play?.home != null && ev.play?.away != null);
  if (told) return [Number(told.play.away), Number(told.play.home)];
  const home = by.filter(ev => String(ev.play?.team) === String(homeId)).length;
  return [by.length - home, home];
}

// The game clock where it tells: the last two minutes of the last period (or overtime) of a game with a clock.
const LAST = { basketball: 4 };
export function lateClock(sport, point) {
  const clock = point?.play?.clock;
  if (!LAST[sport] || !clock || !(point.n >= LAST[sport])) return '';
  const [m, sec] = clock.includes(':') ? clock.split(':').map(Number) : [0, Number(clock)];
  return m * 60 + sec <= 120 ? clock : '';
}

// ---- 過程: every play, said in Chinese (English: ESPN's own words) ----
// The key moments' words where they fit (a shot made or missed, a hit, a
// touchdown), and what a whole game's list holds beyond them: a timeout, a
// period's end, a substitution, a card. Never ESPN's English in Chinese:
// a play with nothing known said by its team's name and the kind of play.
const SOCCER_KIND = [
  // An own goal is the team's that it counts for (ESPN files it there): its goal, the defender aside (often given to an attacker minutes later).
  [/own-goal/, (w, team) => `${team || w} 進球（${w && w !== team ? `${w} ` : ''}烏龍球）`],
  [/penalty---scored|goal---penalty/, w => `${w} 12 碼進球`],
  [/penalty---missed/, w => `${w} 12 碼罰球未進`],
  [/penalty---saved/, w => `${w} 12 碼罰球被撲出`],
  [/^goal/, w => `${w} 進球`],
  [/yellow-red|second-yellow/, w => `${w} 兩黃變一紅`],
  [/yellow-card/, w => `${w} 黃牌`],
  [/red-card/, w => `${w} 紅牌`],
  [/^kickoff$/, () => '開賽'],
  [/^halftime$/, () => '上半場結束'],
  [/start-2nd-half/, () => '下半場開始'],
  [/start-extra-time|start-overtime/, () => '延長賽開始'],
  [/end-regular-time/, () => '常規時間結束'],
  [/start-delay/, () => '比賽暫停'],
  [/end-delay/, () => '比賽繼續'],
  [/var|video/, () => 'VAR 檢視'],
  [/offside/, w => `${w} 越位`],
  [/foul/, w => `${w} 犯規`],
  [/corner/, () => '角球'],
  [/shot|attempt/, w => `${w} 射門`]
];
function basketballFeed(play, team) {
  // Folded (plays.mjs): a side's changes in one row; a trip's result once, the foul that sent them under it; an and-one on its basket.
  if (play.subs) return `${team ? `${team} ` : ''}${subsZh(play.subs)}`;
  const foul = play.foul ? `（${foulZh(play.foul)}）` : '';
  if (play.ft) return `${play.who || team} ${tripZh(play.ft)}${foul}`;
  if (play.andOne) return `${play.who || team} ${basketballZh(play)}，加罰${play.andOne.made ? '命中' : '不中'}${foul}`;
  const t = `${play.type} ${play.text}`;
  if (/end (of )?game/i.test(t)) return '比賽結束';
  if (/end (of )?(period|quarter|\d)/i.test(t)) return '本節結束';
  // (A coach's challenge is charged a timeout: said as the challenge, and how it came out.)
  if (/challenge/i.test(t)) return `${team ? `${team} ` : ''}教練挑戰${/stands|upheld/i.test(t) ? '（維持原判）' : /overturn|successful/i.test(t) ? '（改判）' : ''}`;
  if (/timeout/i.test(t)) return `${team ? `${team} ` : ''}暫停`;
  if (/jump ?ball/i.test(t)) return '跳球';
  if (/enters the game|substitution/i.test(t)) return play.other ? `${play.who} 替換 ${play.other}` : `${play.who} 上場`;
  if (/ejected|ejection/i.test(t)) return `${play.who} 被驅逐出場`;
  if (/technical/i.test(t)) return `${play.who || team} 技術犯規`;
  if (/violation|delay|kicked ball|lane|goaltending/i.test(t)) return `${play.who || team} 違例`;
  if (/review|replay|challenge/i.test(t)) return `${team ? `${team} ` : ''}重播檢視`;
  if (/charge/i.test(t) && !/turnover/i.test(t)) return `${play.who || team} 進攻犯規`;
  // Anything else that isn't a shot, a free throw, a foul, a rebound, a block or a turnover: said as a play, never as a missed jumper.
  if (!/shot|jumper|layup|dunk|hook|tip|three|free throw|foul|rebound|block|turnover|bad pass|traveling|lost ball|steal|assist|\bmakes\b|\bmisses\b/i.test(t)) return [play.who || team, '比賽事件'].filter(Boolean).join(' ');
  const said = basketballZh(play);
  const free = /free throw/i.test(t) && /(\d) of (\d)/i.exec(play.text);
  // A free throw, short (the row stays one line): 罰進 2/2, 沒罰進 1/2.
  const what = free ? `${play.scoring || /\bmakes\b/i.test(play.text) ? '罰進' : '沒罰進'} ${free[1]}/${free[2]}` : said;
  // A made shot's assist: "(LeBron James assists)".
  const helper = /\(([^)]+?) assists?\)/i.exec(play.text)?.[1];
  return [play.who || team, what].filter(Boolean).join(' ') + (helper && !free ? `（${initial(helper)} 助攻）` : '');
}
// A football commentary line (Opta's set phrases, ESPN's 過程) in Chinese,
// its details kept: the foot or the head, where from, how it ended, who set
// it up. -> '' for a line these don't know (the kind's words say it then).
const FOOT = [[/right footed/, '右腳'], [/left footed/, '左腳'], [/header/, '頭球']];
const FROM = [
  [/from very close range/, '近距離'], [/from the six yard box|from the centre of the six yard box/, '小禁區內'], [/from the (left|right) side of the six yard box/, m => `小禁區${m[1] === 'left' ? '左' : '右'}側`],
  [/from the centre of the box/, '禁區中路'], [/from the (left|right) side of the box/, m => `禁區${m[1] === 'left' ? '左' : '右'}側`], [/from outside the box/, '禁區外'],
  [/from more than (\d+) yards/, '遠射'], [/from a difficult angle/, '小角度'], [/from a direct free kick/, '直接自由球'], [/from the penalty spot/, '12 碼']
];
const ENDS = [
  [/hits the (left|right) post/, '中柱'], [/hits the bar/, '中楣'], [/is too high/, '偏高'], [/is high and wide to the (left|right)/, '偏高偏出'], [/misses to the (left|right)/, '偏出'],
  [/is saved in the (?:bottom|top|centre|center)/, '被撲出'], [/is saved/, '被撲出'], [/is blocked/, '被封阻'], [/is close, but misses/, '稍稍偏出']
];
const SET_UP = [[/with a cross/, '傳中'], [/with a through ball/, '直塞'], [/with a headed pass/, '頭球擺渡'], [/following a corner/, '角球'], [/following a set piece situation/, '定位球'], [/following a fast break/, '快速反擊']];
const pick = (list, t) => {
  for (const [re, to] of list) {
    const m = re.exec(t);
    if (m) return typeof to === 'function' ? to(m) : to;
  }
  return '';
};
const shortName = n => {
  const parts = String(n || '').trim().split(/\s+/);
  return parts.length > 1 ? `${parts[0][0]}. ${parts.slice(1).join(' ')}` : n;
};
// The line is short (who, and what: 射門偏出, 破門, 犯規), its details in
// brackets (playParts puts them on the small line under it: where from,
// which foot, who set it up), so neither runs out of its row.
export function soccerLineZh(play, team = '') {
  const t = String(play.text || '');
  const kind = String(play.kind || '');
  const who = shortName(play.who || '');
  const lower = t.toLowerCase();
  const from = pick(FROM, lower);
  const foot = pick(FOOT, lower);
  const assist = /Assisted by ([^.]+?)(?: with| following|\.|$)/.exec(t)?.[1];
  const setUp = pick(SET_UP, lower);
  const helped = assist ? `${shortName(assist)} 助攻` : setUp ? `${setUp}後` : '';
  const line = (main, details) => {
    const d = details.filter(Boolean);
    return d.length ? `${main}（${d.join(' · ')}）` : main;
  };
  if (/^shot-(off-target|on-target|blocked)$|^shot/.test(kind)) {
    const end = pick(ENDS, lower) || { 'shot-off-target': '偏出', 'shot-on-target': '射正', 'shot-blocked': '被封阻' }[kind] || '';
    const what = { 中柱: '射中門柱', 中楣: '射中橫樑', 被撲出: '射正被撲出', 射正: '射正' }[end] || `${foot === '頭球' ? '頭球' : '射門'}${end}`;
    return line(`${who} ${what}`, [`${from}${foot === '頭球' && what.startsWith('頭球') ? '' : foot}`, helped]);
  }
  if (/^goal/.test(kind)) {
    const spot = /penalty/.test(kind) || /penalty/.test(lower);
    return line(`${who} ${spot ? '12 碼破門' : foot === '頭球' ? '頭球破門' : '破門'}`, [spot ? '' : `${from}${foot === '頭球' ? '' : foot}`, helped]);
  }
  // A foul and the free kick it gave, one line (the commentary's two): who fouled whom.
  if (kind === 'foul' || /wins a free kick/.test(t)) {
    const won = /^(.+?) \([^)]*\) wins a free kick/.exec(t)?.[1] || play.fouled;
    const by = /^Foul by (.+?) \(/.exec(t)?.[1] || play.foulBy;
    const where = /attacking half/.test(t) ? '前場' : /defensive half/.test(t) ? '後場' : /on the (left|right) wing/.test(t) ? '邊路' : '';
    if (by) return line(`${who || shortName(by)} 犯規`, [play.fouled || won ? `${play.fouled || shortName(won)} 被犯` : '']);
    if (won) return line(`${shortName(won)} 製造自由球`, [where]);
    return '';
  }
  if (kind === 'corner-awarded') {
    const by = /Conceded by ([^.]+)\./.exec(t)?.[1];
    return line(`${team ? `${team} ` : ''}角球`, [by ? `${shortName(by)} 送出` : '']);
  }
  if (kind === 'handball') return `${who} 手球`;
  if (kind === 'offside') {
    const caught = /but ([^.]+?) is caught offside/.exec(t)?.[1];
    return `${caught ? shortName(caught) : who} 越位`;
  }
  if (kind === 'start-delay') {
    const hurt = /injury ([^(]+?) \(/.exec(t)?.[1];
    return line('比賽暫停', [hurt ? `${shortName(hurt)} 受傷` : '']);
  }
  if (kind === 'end-delay') return '比賽繼續';
  if (/yellow-card|red-card/.test(kind)) {
    const why = /for a bad foul/.test(t) ? '危險犯規' : /for hand ball/.test(t) ? '手球' : /for dissent/.test(t) ? '抗議判決' : /time wasting/.test(t) ? '拖延時間' : '';
    return line(`${who} ${/second yellow|yellow-red/.test(kind + lower) ? '兩黃變一紅' : /red/.test(kind) ? '紅牌' : '黃牌'}`, [why]);
  }
  if (/VAR Decision/i.test(t)) return varDecision(t, team, { long: true });
  if (kind === 'halftime') return '上半場結束';
  if (/^(end|full)/.test(kind) || /^Match ends/.test(t)) return '全場結束';
  if (/^Second Half begins/.test(t)) return '下半場開始';
  if (/^First Half begins/.test(t)) return '上半場開始';
  return '';
}
// How a goal went in, from its commentary line, short (the owner,
// 2026-10-18: as baseball names each hit): the foot or the head, where from,
// the corner, who set it up. 'L. Messi' left footed, centre of the box,
// assisted: 禁區中路左腳 · 右下角 · L. Suárez 助攻 / left foot, centre of the box
// · bottom right · assist L. Suárez (left foot, centre of the box first in
// English). '' when the line says none of it.
const FOOT_EN = [[/right footed/, 'right foot'], [/left footed/, 'left foot'], [/header/, 'header']];
const FROM_EN = [
  [/from very close range/, 'close range'], [/from the six yard box|from the centre of the six yard box/, 'six-yard box'], [/from the (left|right) side of the six yard box/, m => `six-yard box ${m[1]}`],
  [/from the centre of the box/, 'box centre'], [/from the (left|right) side of the box/, m => `box ${m[1]}`], [/from outside the box/, 'outside the box'],
  [/from more than (\d+) yards/, m => `${m[1]}+ yards`], [/from a difficult angle/, 'tight angle'], [/from a direct free kick/, 'free kick']
];
const CORNER = [[/to the (top|bottom) (left|right) corner/, (m, en) => (en ? `${m[1]} ${m[2]}` : `${m[2] === 'left' ? '左' : '右'}${m[1] === 'top' ? '上' : '下'}角`)], [/to the (?:high )?centre of the goal/, (m, en) => (en ? 'middle' : '球門中路')]];
const SET_UP_EN = [[/with a cross/, 'cross'], [/with a through ball/, 'through ball'], [/with a headed pass/, 'headed pass'], [/following a corner/, 'from a corner'], [/following a set piece situation/, 'set piece'], [/following a fast break/, 'fast break']];
export function goalHowParts(text, kind = '', en = false) {
  const t = String(text || '');
  const lower = t.toLowerCase();
  const spot = /penalty/.test(kind) || /converts the penalty/.test(lower);
  if (/own-goal|own goal/.test(kind + lower)) return { shot: '', help: '' };
  const foot = pick(en ? FOOT_EN : FOOT, lower);
  const from = spot ? '' : pick(en ? FROM_EN : FROM, lower);
  let corner = '';
  for (const [re, to] of CORNER) {
    const m = re.exec(lower);
    if (m) {
      corner = to(m, en);
      break;
    }
  }
  const assist = /Assisted by ([^.]+?)(?: with| following|\.|$)/.exec(t)?.[1];
  const setUp = pick(en ? SET_UP_EN : SET_UP, lower);
  const where = en ? [foot, from].filter(Boolean).join(', ') : `${from}${foot === '頭球' && from ? '頭球' : foot}`;
  const help = assist ? (en ? `assist ${shortName(assist)}` : `${shortName(assist)} 助攻`) : setUp ? (en ? setUp : `${setUp}後`) : '';
  return { shot: [spot ? (en ? `penalty${foot ? `, ${foot}` : ''}` : `12 碼${foot}`) : where, corner].filter(Boolean).join(' · '), help };
}
export function feedText(sport, play, en, team = '') {
  // A league's own words (CPBL's, Chinese already).
  if (play.zh) return play.zh;
  // Basketball's folded rows (plays.mjs): a trip, an and-one, a side's changes, said by what they add up to.
  if (en && sport === 'basketball' && (play.ft || play.andOne || play.subs)) {
    const foul = foulEn(play.foul);
    return play.subs ? `${team ? `${team} ` : ''}${subsEn(play.subs)}` : `${basketEn(play)}${foul ? ` (${foul})` : ''}`;
  }
  if (en) return play.text || play.type || '';
  const who = play.who || named(play.text) || team;
  if (sport === 'soccer') {
    const kind = String(play.kind || play.type || '').toLowerCase();
    // A commentary line: its own details, where these know them (own goals and substitutions as below).
    if (play.commentary && !/own-goal|substitution/.test(kind)) {
      const said = soccerLineZh(play, team);
      if (said) return said;
    }
    if (/substitution/.test(kind)) return play.who ? (play.other ? `${play.who} 替換 ${play.other}` : `${play.who} 上場`) : `${team} 換人`;
    const hit = SOCCER_KIND.find(([re]) => re.test(kind));
    return hit ? hit[1](who, team).trim() : [team, '比賽事件'].filter(Boolean).join(' ');
  }
  if (sport === 'basketball') return basketballFeed(play, team);
  // An NFL play in its own words (footballPlayZh), never 「得分」 for a run of 4 yards; a scoring
  // summary's line (「Ryan Fitzgerald 21 Yd Field Goal」) as footballZh says it, below.
  if (sport === 'football') {
    const said = footballPlayZh(play.text);
    if (said) return said;
    if (!(play.scoring || play.value > 0) && !/\d+ Yd /i.test(play.text || '')) return play.text || play.type || '';
  }
  // A scoring play's runs (a list of the scoring plays doesn't mark them scoring).
  return playText(sport, { ...play, scoring: play.scoring || play.value > 0 }, false, team);
}

// A play's words split for its row: the play itself (one line) and, small
// beneath, the team (unless the play already starts with it) and who helped
// (an assist, a steal, said in brackets).
export function playParts(text, team) {
  const aside = /^(.*?)\s*[（(]([^（）()]+)[）)]$/.exec(text);
  const main = aside ? aside[1] : text;
  const own = Boolean(team) && main.startsWith(team);
  return { main, sub: [own ? '' : team, aside?.[2] || ''].filter(Boolean).join(' · ') };
}

// What the replay left of an NFL play: a play it changed is only what it was changed to.
function footballFinal(text) {
  const t = String(text || '');
  const changed = /and the play was REVERSED\.\s*(\S.*)$/is.exec(t)?.[1] || '';
  return /^(?:\d+-second|Penalty on|\*\*)/i.test(changed) ? t : changed || t;
}
// A key NFL play in a few words, the one who did it first: 「C.Dicker 30 碼射門得分」,
// 「K.Allen 8 碼跑陣達陣」, 「J.Eboigbe 抄截」, 「C.Douglas 71 碼接球」.
function footballKey(play, en) {
  const t = footballFinal(play.text).replace(/\([^()]*\)\s*/g, '').replace(/^\s*(?:\S+ reported in as eligible\.\s*)+/i, '').replace(/^\s*Direct snap to [^.]*\.[^.]*\.\s*/i, '');
  const say = (who, zh, eng) => `${who} ${en ? eng : zh}`;
  const td = /TOUCHDOWN/.test(t);
  let m;
  if ((m = /([\w.'-]+) (\d+) yard field goal is (GOOD|No Good|BLOCKED)/i.exec(t))) return /^good/i.test(m[3]) ? say(m[1], `${m[2]} 碼射門得分`, `${m[2]}-yard field goal`) : say(m[1], `${m[2]} 碼射門失敗`, `misses from ${m[2]}`);
  if ((m = /INTERCEPTED by ([\w.'-]+)/i.exec(t))) return td ? say(m[1], '抄截回攻達陣', 'pick-six') : say(m[1], '抄截', 'interception');
  if ((m = /RECOVERED by \w+-([\w.'-]+)/i.exec(t)) && (td || ballLost(play))) return td ? say(m[1], '搶到掉球回攻達陣', 'fumble return TD') : say(m[1], '搶到掉球', 'recovers the fumble');
  const n = /for (\d+) yards?/i.exec(t)?.[1] || '';
  if (/ (?:punts|kicks) \d+ yards/i.test(t) && td && (m = /([\w.'-]+) for (\d+) yards?, TOUCHDOWN/i.exec(t))) return say(m[1], `${m[2]} 碼回攻達陣`, `${m[2]}-yard return TD`);
  if ((m = /^\s*([\w.'-]+(?: (?:Jr|Sr|II|III))?) pass (incomplete )?(?:short|deep) \w+(?: to ([\w.'-]+))?/i.exec(t))) return m[2] ? say(m[1], '傳球沒接到', 'incomplete') : say(m[3] || m[1], `${n ? `${n} 碼` : ''}接球${td ? '達陣' : ''}`, `${n ? `${n}-yard ` : ''}${td ? 'TD catch' : 'catch'}`);
  if ((m = /^\s*([\w.'-]+) sacked/i.exec(t))) return say(m[1], '被擒殺', 'sacked');
  if ((m = /^\s*([\w.'-]+) (?:scrambles |left|right|up the)/i.exec(t))) return say(m[1], `${n ? `${n} 碼` : ''}跑陣${td ? '達陣' : ''}`, `${n ? `${n}-yard ` : ''}${td ? 'TD run' : 'run'}`);
  return playText('football', play, en, '');
}
// An NFL play as ESPN writes it, in Chinese the way a broadcast says it (Jay 12-01: the machine's
// 「（霰彈槍）B.Young 不完整的短右傳球給 C.Hubbard [R.Bain]」): the pass, the run, the sack, the kick,
// the flag, each by its own words; who tackled and who pressured in brackets. null when a part isn't
// one it knows (the translation then, as before).
const SIDE = { left: '左側', middle: '中路', right: '右側' };
const RUN = { 'left end': '左外側', 'right end': '右外側', 'left tackle': '左路', 'right tackle': '右路', 'left guard': '左中路', 'right guard': '右中路', 'up the middle': '中路' };
const MISS = { 'wide left': '偏左', 'wide right': '偏右', 'hit left upright': '擊中左柱', 'hit right upright': '擊中右柱', 'hit crossbar': '擊中橫桿', short: '距離不足', blocked: '被阻擋' };
const FLAG = {
  'false start': '搶先起跑', 'offensive holding': '進攻扶人', 'defensive holding': '防守扶人', holding: '扶人', 'defensive pass interference': '防守干擾接球', 'offensive pass interference': '進攻干擾接球',
  'unnecessary roughness': '不必要粗暴', 'roughing the passer': '粗暴對待傳球員', 'roughing the kicker': '粗暴對待踢球員', 'delay of game': '延誤比賽', encroachment: '越位侵入', 'neutral zone infraction': '中立區違規',
  'defensive offside': '防守越位', offside: '越位', 'illegal formation': '違規陣型', 'face mask': '抓面罩', 'face mask (15 yards)': '抓面罩', 'illegal block in the back': '背後阻擋', 'illegal blindside block': '盲側違規阻擋',
  'unsportsmanlike conduct': '違反運動精神', 'intentional grounding': '故意墜地', 'illegal use of hands': '違規用手', 'too many men on field': '場上人數過多', 'illegal shift': '違規移位', 'illegal motion': '違規移動',
  taunting: '挑釁', 'ineligible downfield pass': '無資格球員越過開球線', 'ineligible downfield kick': '無資格球員提前衝刺', 'horse collar tackle': '拉領擒抱', 'illegal contact': '非法接觸', 'tripping': '絆人', 'chop block': '砍腿阻擋',
  'low block': '低位阻擋', 'clipping': '背後低位阻擋', 'illegal forward pass': '違規前傳', 'player out of bounds on kick': '踢球時出界', 'running into the kicker': '衝撞踢球員', 'disqualification': '驅逐出場', 'illegal substitution': '違規換人', 'illegal block above the waist': '腰上違規阻擋', 'illegal touch pass': '違規觸傳', 'illegal touch kick': '違規觸踢', 'offensive offside': '進攻越位', 'defensive too many men on field': '場上人數過多', 'offensive too many men on field': '場上人數過多', 'defensive delay of game': '防守延誤比賽', 'leverage': '借力跳躍', 'illegal crackback': '違規回切阻擋', 'interference with opportunity to catch': '妨礙接球', 'invalid fair catch signal': '無效安全接球手勢', 'kickoff short of landing zone': '開球落點不足', 'kickoff out of bounds': '開球出界'
};
const gainZh = rest => {
  if (/for no gain/i.test(rest)) return '沒有推進';
  const n = Number(/for (-?\d+) yards?/i.exec(rest)?.[1]);
  return Number.isFinite(n) ? (n < 0 ? `損失 ${-n} 碼` : `推進 ${n} 碼`) : '';
};
const byZh = (rest, word) => {
  const tk = /\(([^()]+)\)\s*(?:\[|$|,)/.exec(rest)?.[1];
  const pr = /\[([^\]]+)\]/.exec(rest)?.[1];
  return [tk ? `${tk.split(/;\s*|,\s*/).join('、')} ${word}` : '', pr ? `${pr.split(/;\s*|,\s*/).join('、')} 施壓` : ''].filter(Boolean);
};
function playPart(s) {
  let m;
  if (/reported in as eligible|was injured during the play|Injury Update|was assisted by replay|\d+-second runoff|^Touchback$|^Direct snap|^The ruling on the field|^\(?Timeout #\d+\.?\)?$|^Lateral/i.test(s) || /^(No Huddle|Shotgun)/i.test(s)) return '';
  if ((m = /^The Replay Official reviewed .*(REVERSED|STANDS|Upheld|CONFIRMED)/i.exec(s))) return /reversed/i.test(m[1]) ? '重播改判' : '重播維持原判';
  if ((m = /^(.+?) pass (incomplete )?(short|deep) (left|middle|right)(?: (?:to|intended for) ([A-Z][\w.'-]+))?(.*)$/i.exec(s))) {
    const [, qb, inc, depth, side, to, rest] = m;
    const head = `${qb} ${SIDE[side.toLowerCase()]}${depth.toLowerCase() === 'deep' ? '長傳' : '短傳'}${to ? `給 ${to}` : ''}`;
    const int = /INTERCEPTED by ([\w.'-]+)/i.exec(rest)?.[1];
    if (int) return `${head}，被 ${int} 抄截`;
    const after = [inc ? '沒有接到' : gainZh(rest), /pushed ob|ran ob/i.test(rest) ? '出界' : '', /TOUCHDOWN/.test(rest) ? '達陣' : ''].filter(Boolean);
    const by = byZh(rest, inc ? '防守' : '擒抱');
    return `${head}，${after.join('，')}${by.length ? `（${by.join('，')}）` : ''}`;
  }
  if ((m = /^(.+?) (scrambles )?(left end|right end|left tackle|right tackle|left guard|right guard|up the middle)(.*)$/i.exec(s))) {
    const [, who, scr, dir, rest] = m;
    const after = [gainZh(rest), /pushed ob|ran ob/i.test(rest) ? '出界' : '', /TOUCHDOWN/.test(rest) ? '達陣' : ''].filter(Boolean);
    const by = byZh(rest, '擒抱');
    return `${who} ${scr ? '自己持球' : ''}從${RUN[dir.toLowerCase()]}跑陣，${after.join('，')}${by.length ? `（${by.join('，')}）` : ''}`;
  }
  if ((m = /^(.+?) sacked (?:ob )?at (?:\S+ )?\d+ for (-?\d+) yards?(?: \((?:sack split by )?([^)]+)\))?/i.exec(s))) return `${m[1]} ${m[3] ? `被 ${m[3].split(/;\s*|,\s*| and /).join('、')} ` : '被'}擒殺${Number(m[2]) ? `，損失 ${Math.abs(Number(m[2]))} 碼` : ''}`;
  if ((m = /^(.+?) punts (\d+) yards? to/i.exec(s))) return `${m[1]} 棄踢 ${m[2]} 碼${/touchback/i.test(s) ? '，持球觸地' : ''}${/fair catch by ([\w.'-]+)/i.test(s) ? `，${/fair catch by ([\w.'-]+)/i.exec(s)[1]} 安全接球` : ''}`;
  if ((m = /^(.+?) kicks (\d+) yards from/i.exec(s))) return `${m[1]} 開球 ${m[2]} 碼${/touchback/i.test(s) ? '，持球觸地' : ''}`;
  if ((m = /^(.+?) (\d+) yard field goal is (GOOD|No Good)(?:, (Wide Left|Wide Right|Hit Left Upright|Hit Right Upright|Hit Crossbar|Short|Blocked))?/i.exec(s))) return `${m[1]} ${m[2]} 碼射門${/good/i.test(m[3]) && !/no/i.test(m[3]) ? '成功' : '失敗'}${m[4] ? `（${MISS[m[4].toLowerCase()]}）` : ''}${/NULLIFIED/i.test(s) ? '（因犯規不算）' : ''}`;
  if ((m = /^(.+?) extra point is (GOOD|No Good)/i.exec(s))) return `${m[1]} 加踢${/no/i.test(m[2]) ? '失敗' : '成功'}`;
  if ((m = /^PENALTY on (\w+)(?:-([\w.'-]+))?, ([^,]+)(?:, (\d+) yards?)?(.*)$/i.exec(s))) {
    const flag = FLAG[m[3].trim().toLowerCase()];
    if (!flag) return null;
    const cost = /declined/i.test(m[5]) ? '拒絕罰則' : /offsetting/i.test(m[5]) ? '雙方抵銷' : m[4] ? `罰 ${m[4]} 碼` : '';
    return `${m[1]}${m[2] ? ` ${m[2]}` : ''} ${flag}犯規${cost ? `，${cost}` : ''}${/No Play/i.test(m[5]) ? '，該次進攻不算' : ''}`;
  }
  if ((m = /^Timeout #(\d) by (\w+)/i.exec(s))) return `${m[2]} 第 ${m[1]} 次暫停`;
  if (/^Official Timeout/i.test(s)) return '官方暫停';
  if ((m = /^END QUARTER (\d)/i.exec(s))) return `第 ${m[1]} 節結束`;
  if (/^END (GAME|OF GAME)/i.test(s)) return '比賽結束';
  if (/^Two-Minute Warning/i.test(s)) return '兩分鐘警告';
  if ((m = /^(.+?) kneels/i.exec(s))) return `${m[1]} 跪地`;
  if ((m = /^(.+?) spiked the ball/i.exec(s))) return `${m[1]} 擲地停錶`;
  if ((m = /^FUMBLES(?: \(([^)]+)\))?(.*)$/i.exec(s))) {
    const by = /recovered by (\w+)-([\w.'-]+)/i.exec(m[2]);
    return `掉球${m[1] ? `（${m[1]} 造成）` : ''}${by ? `，${by[1]} ${by[2]} 撿到` : /and recovers/i.test(m[2]) ? '，自己撿回' : /out of bounds/i.test(m[2]) ? '，出界' : ''}${/TOUCHDOWN/.test(m[2]) ? '，達陣' : ''}`;
  }
  if ((m = /^([\w.'-]+) FUMBLES.*?RECOVERED by (\w+)-([\w.'-]+)/i.exec(s))) return `${m[1]} 掉球，${m[2]} ${m[3]} 撿到`;
  if ((m = /^([\w.'-]+) MUFFS catch, and recovers/i.exec(s))) return `${m[1]} 接球失誤，自己撿回`;
  if ((m = /^([\w.'-]+) MUFFS catch, RECOVERED by (\w+)-([\w.'-]+)/i.exec(s))) return `${m[1]} 接球失誤，${m[2]} ${m[3]} 撿到`;
  if ((m = /^([\w.'-]+) (?:(?:pushed ob at|ran ob at|to) (?:\S+ )?\d+ )?for (no gain|-?\d+ yards?)(.*)$/i.exec(s))) return /no gain/i.test(m[2]) ? '' : `${m[1]} ${parseInt(m[2], 10) < 0 ? '損失' : '回攻'} ${Math.abs(parseInt(m[2], 10))} 碼${/TOUCHDOWN/.test(m[3]) ? '，達陣' : ''}`;
  if ((m = /^(.+?) challenged .* and the play was (REVERSED|Upheld)/i.exec(s))) return `${m[1]} 提出挑戰，${/reversed/i.test(m[2]) ? '判決推翻' : '維持原判'}`;
  if ((m = /^(.+?) challenged .*?(?:ruling|call)(?:, and the (?:play|ruling) (?:STANDS|was CONFIRMED|was Upheld))/i.exec(s))) return `${m[1]} 提出挑戰，維持原判`;
  if (/^TWO-POINT CONVERSION ATTEMPT/i.test(s)) return '兩分轉換';
  if ((m = /^(.+?) pass to ([\w.'-]+) is (complete|incomplete)/i.exec(s))) return `${m[1]} 傳給 ${m[2]}${/^in/i.test(m[3]) ? '，沒有接到' : ''}`;
  if ((m = /^(.+?) rush(?:es)? (?:to the \S+ )?is (good|no good)/i.exec(s))) return `${m[1]} 持球衝刺${/no/i.test(m[2]) ? '失敗' : ''}`;
  if (/^ATTEMPT SUCCEEDS/i.test(s)) return '成功';
  if (/^ATTEMPT FAILS/i.test(s)) return '失敗';
  return null;
}
export function footballPlayZh(text) {
  const t = String(text || '')
    .replace(/^\(\d+:\d+\)\s*/, '')
    .replace(/\((?:(?:No Huddle, )?(?:Shotgun|No Huddle)|\w+ formation)\)\s*/gi, '')
    .trim();
  if (!t) return null;
  // (A play the replay changed: only what it was changed to. a short first name, 「Br.Robinson」, ends no sentence.)
  const last = footballFinal(t) === t ? '' : footballFinal(t);
  const parts = (last || t).replace(/\*\*/g, '').replace(/ (Jr|Sr|II|III|IV)\./g, ' $1').split(/(?<=[A-Za-z]{2}|[)\]0-9])(?:(?<!\b[A-Z][a-z]{1,2})\.\s*|\.\s+)(?=[A-Z(]|\d+-second|$)|,?\n+\s*(?=[A-Z(])/).map(x => x.trim()).filter(Boolean);
  const out = [];
  for (const p of parts) {
    const zh = playPart(p.replace(/\.$/, ''));
    if (zh == null) return null;
    if (zh) out.push(zh);
  }
  if (last && out.length) out.push('重播改判');
  return out.length ? `${out.join('。')}。` : null;
}
