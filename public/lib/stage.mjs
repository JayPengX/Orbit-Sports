// What part of the season a match is: preseason, regular season, a cup
// inside the season (the NBA Cup), the All-Star game, play-in, playoffs and
// their rounds, from ESPN's season type, competition type and notes.
//
//   stageOf(event) -> { key, zh, en, round: { zh, en } | null, special }
//
// key: 'pre' | 'regular' | 'cup' | 'allstar' | 'playin' | 'post' | 'final' | 'off' | ''
// special: true when it isn't an ordinary regular-season game (worth a tag).

import { roundName, stageFrom } from '#kit/sports-espn.mjs';
export { roundName, stageFrom };
export const stageOf = e => e?.stage || { key: '', zh: '', en: '', round: null, special: false };
// The short tag for a row: the round when there is one, else the stage.
// A cup's group (set from its table: e.group, "Group C2", "Group A"), said
// in the reader's words: C 級第 2 組 (the Nations League's tiers), A 組.
export function groupName(name, lang = 'zh') {
  const n = String(name || '').trim();
  const tier = /^Group ([A-D])(\d)$/i.exec(n);
  if (tier) return lang === 'en' ? `League ${tier[1].toUpperCase()} · Group ${tier[2]}` : `${tier[1].toUpperCase()} 級第 ${tier[2]} 組`;
  const one = /^Group ([A-Z])$/i.exec(n);
  if (one) return lang === 'en' ? `Group ${one[1].toUpperCase()}` : `${one[1].toUpperCase()} 組`;
  // Already in the reader's words (the table's names are said as they're read).
  return n;
}
// A conference or league's name for a narrow line ("Western Conference" ran
// past the team page's first tile and 我的球隊's line in English: West).
export const shortGroup = n => String(n || '').replace(/^(East|West)ern Conference$/, '$1').replace(/^American Football Conference$/, 'AFC').replace(/^National Football Conference$/, 'NFC').replace(/^American League$/, 'AL').replace(/^National League$/, 'NL').replace(/ (Conference|Division)$/, '');
export function stageTag(e, lang = 'zh') {
  const s = stageOf(e);
  // An ordinary game of a cup with groups: its group.
  if (!s.special) return e?.group ? groupName(e.group, lang) : '';
  const round = s.round?.[lang === 'en' ? 'en' : 'zh'];
  const stage = s[lang === 'en' ? 'en' : 'zh'];
  if (round && s.key === 'cup') {
    // The round past the cup's own name ("Emirates NBA Cup - East Group B"): a note that's only the cup ("NBA Cup") says it once, never "NBA 盃 · NBA 盃".
    const cup = lang === 'en' ? 'NBA Cup' : 'NBA 盃';
    const rest = round.replace(/(emirates )?nba cup|in-season tournament|NBA 盃/gi, '').replace(/^[\s\-–·:]+|[\s\-–·:]+$/g, '');
    return rest ? `${cup} · ${rest}` : cup;
  }
  return round || stage;
}
