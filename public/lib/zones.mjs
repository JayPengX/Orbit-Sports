// What a place in the table leads to (排名's coloured zones): the note ESPN puts on it, named.
// ESPN's zone notes in Chinese, each its own name (every note the leagues
// use, checked 2026-10: two zones never read the same in a legend).
const ZONE_ZH = [
  [/qualif\w* for (the )?(qfs?|quarter-?finals?)/i, '晉級八強'],
  [/qualif\w* for (the )?round of 16/i, '晉級16強'],
  [/knockout phase play-?offs?.*\bunseeded/i, '淘汰附加賽（非種子）'],
  [/knockout phase play-?offs?.*\bseeded/i, '淘汰附加賽（種子）'],
  [/knockout phase play-?offs?/i, '淘汰附加賽'],
  [/wild ?card/i, '季後賽外卡'],
  [/play-?offs?.*round one|round one/i, '季後賽首輪'],
  [/relegation or play-?offs?/i, '降級或附加賽'],
  [/champions league qualif/i, '歐冠資格賽'],
  [/europa league qualif/i, '歐霸資格賽'],
  [/conference league qualif/i, '歐協聯資格賽'],
  [/champions league/i, '歐冠'],
  [/europa league/i, '歐霸'],
  [/conference league/i, '歐協聯'],
  [/relegation play/i, '降級附加賽'],
  [/relegat/i, '降級'],
  [/promotion play/i, '升級附加賽'],
  [/promotion/i, '升級'],
  [/eliminated/i, '淘汰'],
  [/play-?offs?/i, '季後賽'],
  [/play-?in/i, '附加賽']
];
// And in English, as short (ESPN's "Qualifies for MLS Cup Playoffs - Wild Card Matches" is a wild card).
const ZONE_EN = { 晉級八強: 'quarter-finals', 晉級16強: 'last 16', '淘汰附加賽（非種子）': 'play-offs (unseeded)', '淘汰附加賽（種子）': 'play-offs (seeded)', 淘汰附加賽: 'play-offs', 季後賽外卡: 'wild card', 季後賽首輪: 'playoffs', 降級或附加賽: 'relegation or play-off', 歐冠資格賽: 'UCL qualifying', 歐霸資格賽: 'UEL qualifying', 歐協聯資格賽: 'UECL qualifying', 歐冠: 'Champions League', 歐霸: 'Europa League', 歐協聯: 'Conference League', 降級附加賽: 'relegation play-off', 降級: 'relegation', 升級附加賽: 'promotion play-off', 升級: 'promotion', 淘汰: 'elimination', 季後賽: 'playoffs', 附加賽: 'play-in' };
export const zoneName = (n, lang = 'zh') => {
  const zh = ZONE_ZH.find(([re]) => re.test(n))?.[1];
  return lang === 'en' ? ZONE_EN[zh] || n : zh || n;
};
