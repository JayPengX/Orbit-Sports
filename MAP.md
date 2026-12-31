# Orbit Sports: the map

What a viewer in Taiwan would watch: every league on ELTA.tv (愛爾達) or Apple
TV, with scores, schedules, match details, standings, teams and players; a day
planned around what you follow; one tap to watch. F1 has its own live board
from F1's timing. Signs in with the Orbit Pass. Live: https://orbit.jaypengx.com/sports/
`FEATURES.md` lists every feature with its code.

## Leagues

Where to watch: `lib/broadcast.mjs`; leagues from `kit/catalog.mjs` via
`lib/leagues.mjs`:

- **Baseball:** MLB; CPBL (ELTA's selected games).
- **Basketball:** NBA (ELTA's selected games); TPBL (every game live on its YouTube; its own site through the proxy, `asia-baseball.js tpbl`).
- **Soccer:** Premier League, LaLiga, Serie A, Bundesliga, Ligue 1,
  Scotland, FA Cup, the three UEFA cups, Nations League (ELTA; LaLiga on
  DAZN, every game, 2026-27); MLS (Apple TV, every game).
- **Football:** the NFL.
- **Racing:** F1 (every session).

Every league is the same: its logo, its place by how followed it is here (tiers, Jay 11-30: TPBL after the big five football leagues, even in its play-offs (12-01), the NFL later), then stakes and `TAIWAN_WATCH`;
a league with no TV here only says no channel. A league out of season
(checked by its game days, the nightly `sports/<league>/days.json`, ESPN's
pages only for a league without one; kept 12 h) goes to the rail's end,
never off it (11-26).

## Rules

Jay's, dated (Taiwan day), newest wins; the family's are in Orbit-Core `docs/RULEBOOK.md`.

**What's shown.**
- 12-22 Every tab opens on its hero (Orbit-Core DESIGN §11): 首頁 the lead game; 賽事's 全部 the day's biggest game (12-28 below); 轉播 what's on now or next; 追蹤 the next of theirs, on TV here or not, its place held while their teams' games are read (`nextHero`). A title says its facts (全部賽事: the day, how many, how many on; 追蹤: what's followed, counted).
- 12-31 A team's or a league's logo is big wherever it shows (Jay: "make them all bigger"): in a list 38 px on its tile (32 at 320), a table 24, a tile's logo fills it (62 of 72), a game's page up to 92. A logo sits in a `<picture>`: size it with a descendant rule (`.tile .logo`), never `.tile > .logo`, which reaches none (`tests/logo-size.test.mjs`).
- 12-29 Every service the person has gets what ELTA has: its own 節目表 on 轉播 (`guideLink`, `openGuide`, `lib/tv-guide.mjs`: ELTA's and Hami's from ELTA's list, the rest their leagues' games they're known to show, never a guess), its way in at the guide's foot (`SERVICE_HOME`), a game at its own page where there is one (League Pass on NBA.com, `nba-games.json`), its replay (`wholeOf`). A phone's own app opens only by an address that service publishes (ELTA, Apple TV, Netflix, YouTube).
- 12-29 A showing in a 節目表 that is a game opens its sheet (Jay: "make it clickable, it will open what match sheet if it is directly connected"): only one tied to a game by ELTA's own listing, its channel and hour (`guideGame`, lib/tv.mjs `tvOf`), the day's games of its leagues read for it (`readShowDay`), a › at its end; a replay, a magazine or a game not found is no button, never guessed by its words.
- 12-29 The NFL's games say their week (第 18 週: `week`, ESPN's own, kit `nflWeek`) wherever a football league's say their round. A day the league hasn't set yet says which days it can be (`flexDays`: ESPN lists the whole last week on one). A service's day that couldn't be read says so with 再試一次, never 這天沒有節目.
- 12-29 A service's mark is one flat picture kept in the repo (`public/img/broadcasters/`: ELTA's and YouTube's drawn as SVG, the rest from their app's artwork without its baked rim), the corners and the hairline ours; nothing fetched at deploy.
- 12-29 A card or row on a club's colour takes it from `look.js onClub`: deepened clean for white words, a yellow or sky blue kept with dark ones, never mixed with black (gold went brown).
- 12-29 追蹤 is for the teams: 球隊 a tile each on its club's colour (`teamTile`: a 64 px logo, the name, place and last result, the next game at its foot), 我的聯賽 a strip of logos under the hero with today's count. The hero is the soonest of theirs, whichever sport (`lib/follows.mjs theirNext`), today and tomorrow kept while they're read again after a follow; every team followed is read, 12 at a time. 熱門球隊 stays while it's picked from. No AI ask (問比賽 only repeated the page).
- 11-26 More leagues, the big ones never buried: Taiwan's own on their YouTube, selected NFL games on Netflix in Taiwan, others with no TV here shown without a service, placed and shown as any other league, never a lesser kind (Jay 11-26). Code and data only for the leagues Sports shows (kit `BROADCAST`); nothing kept, built or read for another league (replaces 11-04's ELTA and Apple TV only). What players' pages need stays (clubs' Chinese and old names, an NBA player's college, LaLiga's photos).
- 10-20 Every break gets a countdown, timeouts too. 10-21 Two sports' games clash only within 30 minutes of each other.
- 10-22 賽事 opens on 全部, never on the first followed league.
- 11-03 A home club is a small house after its name; in a game list a ★ 推薦 pill marks the day's picks; 11-26 the row is grey only where it's one of a few among all the games (賽事's day of NBA games, the one ELTA shows), never in a list already chosen for them or all picks (首頁's lists, 轉播, a series' games).
- 12-28 A hero's own mark is ★ 追蹤中 only for a team, player or game the person follows; a game chosen for them (a league they watch, on a channel they have) is ✦ 推薦 (`ownMark`, on 首頁, 焦點賽事 and 轉播; Jay: 灰狼 vs 金塊 said 追蹤中 though he follows neither, "追蹤中 isn't precise"). 焦點賽事's reason says nothing only an American would care for: a game in a showcase slot on American TV is 精選對戰 and where the two stand (`headlineWords`, 'slot'; it said 黃金強檔 · 全美轉播).
- 12-08 賽事's rail: the leagues followed together in front, then a thin line and the rest; each group in season first, then on a break, then over (`railOrder`). Those followed among themselves by what's at stake (play-offs first), never the order they were followed in (`byStakesMine`; 首頁's sport chips and 追蹤's leagues too). A league with no game left on its list but short of its season's last day is never over: in season if it played in the last two weeks (a play-off round not listed yet), else on a break (`seasonWithin`: MLS in its play-offs read over).
- 12-19 A season is over the day its final is played (ESPN's board at its last stage, "MLS Cup" or a "Final", every game over: espn.mjs `seasonDone`), whatever its bounds say: MLS led 賽事's rail the day after its MLS Cup final (Jay: "MLS already completely ended why still placed on the first"). MLS's last stage, named only "MLS Cup", is its postseason (`seasonPhase`): never last season's bracket in its place.
- 12-20 排名's odds card has a second page, 降級機率, swiped or tapped in its head (football leagues with Polymarket's "Teams relegated" market, found by its tag: `RELEGATED`, `tagUrl`; the search never finds it), the market's six likeliest, a sure one kept, as many lit as go straight down (3; Bundesliga and Ligue 1 2, Scotland 1: `RELEGATED[…][2]`; a play-off place isn't sure) (Jay: "swipe to the relegation rate", "top three highlighted").
- 12-28 焦點賽事 (賽事's 全部, `lib/headline.mjs` `bigness`) is the same game for everyone, never what a person opens: how much its league is watched here (`PRESTIGE`) times how special the game is, counted against its own league (`howOften`: the NBA has a good game nightly, a first against second comes once in months), plus the occasion (a final, a play-off, a season's last places, a rivalry by name) and the draw (famous clubs, a US national slot, even odds, the hour, on TV here). So TPBL's first against second never beats a good NBA game, nor the NBA's nightly one El Clásico. Its score as it's played never moves it: a game over gives way only to another big one still to come. Below `HEADLINE_MIN` no card (about two days in five). The day's leagues' tables are read for it, followed or not. Its weights are set by a run over real days, never by one day. Its reason is billed as a broadcaster would (`headlineWords`: the occasion, then the places as a contest, 西區四強卡位戰 · 第 4 名挑戰第 2 名), and says only what the table and the fixture hold.
- 12-29 A player's head is the same panel for every club; a club with no hue in either colour (Newcastle's black and white) gets the plain panel, never none (Jay: Newcastle's card was broken). A 節目表's other service opens at its own first day from today, never the day the last one was scrolled to.
- 12-20 A team's, player's or driver's head is its club's colour as a gradient fading into the card, as before the flat look (styles.css `.team-hero.tinted`, `.player-hero.tinted`; colour from wpline `heroColor`), never a solid fill (Jay: "ugly as fuck, bring back the original 漸層").
- 12-19 A club's 下一場 and 賽程 never list a friendly (a player's club as the club's own page; his country's friendlies stay). A friendly's guest from outside our leagues (Brøndby from New England's preseason game) opens on its own league (`homeLeague`, `clubAbroad`: 丹超第 5 名, its games), its league named in Taiwan's words or set apart (`compname.mjs`, `standingZh`); a team's full-saturation neon is eased (`heroColor`: a lemon to its gold).
- 12-07 A season's turn: CPBL's months read with no game in them are no game near (on a break inside its bounds, over past them), and its bounds stay last season's until a game of the new year is listed (Core `asiaBounds`: from New Year it read as in season to April). F1's next year is read from its last race, not ESPN's year end (Core `runSports`), and its page keeps last season's weekends until a race of the new one is run (`seasonEvents`).
- 12-07 Odds cards: 排名's two teams to a row, a card's room above the table, no source named; 總冠軍機率 where the play-offs decide the title (MLS, NBA, MLB, NFL: `FUTURES[…].final`; MLS's first place is another prize), else 奪冠機率. One award (football's 金靴) is named in the head (金靴機率), a row each with the chance beside the name.
- 12-13 Football's 數據 (players and clubs) from Core's `sports/<league>/stats.json` (`builders/football.js`, ESPN's core API, twice a day); a cup club's own league from ESPN (`clubAbroad`). FotMob locked its API 12-09: never around its lock.
- 12-28 A footballer's 榮譽: what his clubs and senior side won, from his English Wikipedia article's Honours section (Wikidata's ESPNFC id, P3681, to the article; read by the phone), never a runner-up or a youth side (`footballHonours`; Jay: 足球員榮譽都不見, gone with FotMob 12-09). 12-29 The NBA player's card exactly, from a fixed list (Jay: "some have none some have too many", names in English or machine Chinese seconds later): only the honours in `HONOURS` (career.mjs: the big international and club trophies, the top leagues and their cups and super cups, a few other leagues; the Ballon d'Or, The Best, Yashin, Golden Shoe, UEFA's, a league's player of the season, golden boot and best goalkeeper, the World Cup's and EURO's own, FIFPRO's XI), each with its Chinese name and weight there, never translated on the phone; one list by weight (雅辛獎 over an FA Cup), each row the NBA's (its name, its count, 1× too, every season under it), a season award's seasons 2025/26 and a year's 2025, eight shown and 再看 the rest. Found by his ESPN id on Wikidata, else his name among footballers with his birthday (`wikidataItem`).
- 12-09 A footballer's 生涯球隊: ESPN's season log (clubs, years, national side), read by the phone; a refusal other than 429 shows the card's empty state at once.
- 12-09 Season-long odds (`lib/futures.mjs`): every market found by its words and any season's year, never one year's spelling; of two seasons open, the one ending first. Between seasons (`offSeason`: a gap over two months) the card says 下季.
- 12-07 MLS clubs in Chinese by Apple TV Taiwan's short names, word for word (tv.apple.com/tw/mls: 新英格蘭, 溫哥華, 聖路易斯, LA, LAFC, 紐約 for the Red Bulls; kit `names.mjs`).
- A game's tab or view switch draws immediately. Background refreshes wait for scroll to settle; where the reader is stays the kit's keeper's alone (12-31: an offset put back here, over the keeper, sent the reader a screen away when a late card came in above; `tests/game-page.test.mjs` keeps it out). 12-18 A refresh changes only what changed (Jay: the sheet "keep jumping every few seconds"): a part drawn the same as before is the one on screen, kept (`ui.js` `keepSame`), the parts of the first drawing known too, so the first beat swaps none that didn't change (12-28: it still jumped once); a flow's parts through the kit's `flowPut`, never taken out of their columns and put back; 概況's header stays in its stack.
- 12-30 Key plays are told from the result back, each with why it's there (`plays.mjs decidingPlays`; under the score, 關鍵時刻 and 過程's 關鍵 alike): the go-ahead that stood wherever in the last period it came, the ties and leads traded in the last two minutes, how near the other side came, what ended it or the last chance missed; five at most. Never a play for its size alone, a miss that kept the score, or points after it was over (Jay, three games: "not the lead, not special, don't know why"). The NFL's are its lead changes, balls lost and last chance (`moments.mjs footballMoments`), never basketball's runs.
- 12-28 Highlights: the league's own channel first, and an official cut half again as long (up to 20 minutes) before a short one; a side's cut where the league has a channel is a stand-in, looked for again until the league's is up (kit `pickHighlights`, `standIn`; Jay: the Ravens' 5:01 where the NFL's was longer). 12-31 Two clubs' cuts of one game: the one watched clearly faster (views by the hour), too close the winner's (`betterCut`; Jay: Man United's of their game with Sunderland "so much better"); one club's extended cut alone is a stand-in until the other's is up.
- 10-22 NBA 先發 from RotoWire (not ESPN core); injury words from a fixed list, never machine-translated.
- 11-17 A competition is named in Taiwan's words wherever ESPN gives its English name (歐協聯資格賽, never a machine's 歐洲足總會議聯賽預選賽; `lib/compname.mjs`); a player's club and its league each on one line, the short name where the whole one doesn't fit, never a pill of three lines.
- 11-12 An injury report's note is never machine-translated either: code reads its facts (`lib/injurynote.mjs`); a sentence it can't read is left out. ESPN's return dates are America's days: here the next day.
- 10-23 One game page standard for every sport (lineups, 陣容, 傷兵). Cards show one channel row; the game page lists every channel and names whom a player cam follows.
- 10-23 Following a league counts like following a team (its best game on TV each hour); games 00:00–05:00 TW are never "my game". A match followed alone is that game, never its league, and leaves 追蹤 once over and told.
- 10-30 One word, one meaning, one order on every page: 概況 the glance, 賽程 every game, 數據 the numbers, 陣容 the people, 排名 the table, 資料 the facts; every tab row full width.
- 11-03 Past ELTA's published list, TV is predicted: every game of a league ELTA has whole (英超, 義甲, 德甲, 歐冠) is on, the NBA's by NBA.com's list; the channel named only where plain, else 愛爾達; every guess says 預估 and gives way to ELTA's listing; a league ELTA has in part stays 轉播待公布 (kit `eltaGuess`, measured by `scripts/tv-guess.mjs`). An empty ELTA timetable means no sport, not a failure.
- 11-06 A game's card is one game: only a player's face or name opens the player, any other spot the game, a press lights the whole card (`tests/home-recap-card.test.mjs`).
- 11-10 我的聯賽 lives on 追蹤, under its hero, not on 首頁. 已結束 shows 推薦給你 then 其他比賽. A followed league's pick for an hour is kept as it stood before its games began (`keptChoices`), so 首頁 and 賽事 agree.
- 12-29 A day's 推薦 (`fx.pickdays.v3`, the Pass's `picks`) holds only games on a service of the person's: each league's day is written whole while it's today (`lib/pickrecord.mjs`, stamped `@ms`, the newer list standing over the older), a choice made while TV isn't known is never put down, a game begun stays as it was unless the services changed; a day gone by shows the record as it is, never worked out again. 12/28's three 緯來 games (chosen for twenty minutes while the broadcaster settings defaulted to every service) are taken out when the day is drawn (`wasOff`, days to 12-29, till February) (Jay: only aired games are recommended).
- 11-11 A game past its hour that ESPN hasn't started says 即將開賽 (`tests/match-starting.test.mjs`); a basketball game on shows each side's timeouts left (`tests/live-head-timeouts.test.mjs`).
- 11-17 A game to come on ELTA opens ELTA.tv's timetable (節目表), never its channel, which plays another program till then (Jay: "upcoming game's ELTA link should go to timetable instead of the channel"); the channel once the game or its program there is on (`watchLinkOf`).
- 11-17 轉播's today is a day like any other (Jay: "the list is full of 轉播 games from the coming days, that's not good arrangement"): that day's games on TV, those over shown as over, one on now first with 觀看; never the coming days' games.

**Numbers and tables.**
- 10-21 Stats show the current season; last season only where this one is empty. A past page shows its own moment, not today's points on top. 12-28 But a game over of this season is as full as one on or to come (Jay: "try to make it just as content as live matches"): its 傷兵 from its own page's injury report, those reported out before it who didn't play (`pastInjuries`), its 排名 and 本季數據領先 as they stand (`thisSeason`); a game of an earlier season has neither.
- 10-22 Soccer win chance from our own model (score, minute, reds), never a frozen market; 勝負未定 not 拉鋸; no "按住圖表" hints. 10-26 For a game to come, the betting market goes ahead of ESPN's predictor.
- 10-23 Win-probability rows use team logos and shirt colours; the lead row lands on the right play.
- 10-27 Standings card: once first is settled, the race moves to 2nd, then 3rd, down the table until every place is settled.
- 11-01 Sides level on record or points are ordered by their league's official tiebreaks, never at random (`lib/tiebreak.mjs`); the NBA Cup's cards say why in one line. 11-06 No 同分 line under a league table.
- 11-03 近期交手 is counted by each meeting's score (level is a draw, even on penalties, marked PK); one bar across the card, a piece a meeting; never padded. 12-14 The last ten in every sport (Jay: soccer's "only provide match up history up to last 5"): soccer's ESPN's own five, then the clubs' older meetings in every competition (espn.mjs `soccerMeetings`); never a friendly. 12-18 Searched back eighteen seasons, six at a time (Jay: the MLS Cup's five back to 2017 read as "such an old data": two clubs that meet once a year had ten since 2012, nine seasons found none older).
- 12-14 Every other sport's regular-season game has 近期交手 too (Jay: NBA teams "only play a few against each other"): the last ten meetings across seasons (espn.mjs `recentMeetings`); a playoff game keeps its series. CPBL's and TPBL's too (Jay: "you can't ignore any sport"), from their own month lists back from the game (`asiaMeetings`); a called-off game never counts, a CPBL tie is a draw.
- 12-14 Every sport can be picked, one out of season too (Jay: "you can't ignore any sport"; 棒球 was missing in December): last in first run's 選擇你的運動 and 設定's 加入聯賽, said 休賽中 (`pickableSports`).
- 12-14 A meetings card's rows in straight columns (Jay: "not aligned and look like snake"): logo, score, dash, score, logo, each one width down the card (the longest score's), the scores against the dash.
- 12-14 A meeting opens to its sheet only where the app has it (Jay: "only up to what we currently support", "also the season"): its league one of the app's and its day inside the days the app keeps of it, the date strip's (`lib/meetings.mjs` `meetingOpens`); the rest are shown, not opened.
- 11-14 A face's team chip is small at its corner, on the card's colour, never a white disc over the face. A live update never draws a table anew (its scroll kept). The cup card says the group, the one 此戰 line and the table, nothing more.
- 11-14 The NBA Cup isn't the playoffs: it lives in the NBA's 排名 (聯盟 · NBA 盃), never under 季後賽. Its groups count the games on as they stand (▲▼); 晉級 / 淘汰 only when every way the games left can go agrees (a tie the margins would settle is never sure).
- 11-14 A 填滿空檔 game is the day's plan like his own: while one is to come or on, 首頁 stays on today. A player with no photo is a person drawn, never a flag. A competition in groups: its live groups first, a game's group on 概況 (`groupCard`). A player's 賽程 is his whole season, never 概況's five again. The reader's language changes the words, never which games: ELTA's Chinese listing is matched in Chinese from an English page too (`zhSides`, `tests/tv-sides-zh.test.mjs`).
- 11-06 No green in the playoff bracket (a clinched seed in the text's own colour); where there's room the bracket shows every round at once.
- Tables count finals at once (`liveTable`), never a game still on; table zones stay with their places as results reorder them. A game is over when the rules say so (`overByRule`), not when ESPN marks it.
- A streak (連勝敗) counts every game the form chips are from; F1's 本季走勢 runs on across a retirement (a cross on the floor).

**Notices and steadiness.**
- 10-22 Result notices checked every 2 minutes, the first check at the sport's shortest length. CPBL closed-app result notices stay broken until next season; revisit sources before spring.
- 12-24 The notice list goes to the Worker only once the TV lists (ELTA's, NBA.com's) and today's games are read: each list replaces the whole one, and one sent earlier dropped every game on TV here (`app.js syncPush`, `tvReady`).
- 11-03 A game's page draws once and holds every part read after it: each read past the game's own goes through `openMatch`'s `later(key, read)` and is drawn from the start in its shape (`tests/game-page.test.mjs`); it waits up to 8 s for the game's own page (12-31; 3 s drew half of it). 11-05 It holds still in Safari through live refreshes (`node ../Orbit-Core/tools/live-scroll.mjs sports --webkit`).
- 11-17 On the pages, swipes are for days only (首頁, 轉播, 賽事's 全部 and a league's 賽程 with its strip, the 愛爾達 guide): never from one of 賽事's tabs to the next (賽程/排名/季後賽/數據) nor on to the next league. A team's, player's or game's sheet: a swipe is the tab beside (a game's too since 11-17, Jay: "allow swipe between section in sheet"); a chart scrubbed sideways is marked `data-noswipe` and keeps the finger, from the tab swipe and from the sheet's swipe down (12-15: a scrub begun a little downward pulled the sheet and it sprang back on letting go).
- A followed league is never hidden by a failed read. A called-off game opens nothing (延期 in its place). The injury report is on team pages only. Players and drivers named in English in both languages; teams in Chinese.

## How it works

- **Tabs:** 首頁 (what to watch: the day strip, the lead game, 正在進行, 我的比賽 as the day's plan from `dayPlan`, with 填滿空檔 the free hours filled by `picks.mjs worth`; 更多賽事, 我的球隊, 已結束; on a tablet or a computer the kit's board, `homeLayout` says what stands where, `ui.js tabBoard` draws it) · 賽事 (全部: the day's biggest game when one stands out, then each league's; a league: 賽程, 排名, 季後賽, 數據; the NBA's 排名 also its cup, 聯盟 · NBA 盃; F1's weekends as cards) · 轉播 (what's on now or next, 愛爾達節目表's tile, the day's list) · 追蹤 (the next of theirs, 我的聯賽's strip, matches, teams, players, drivers, 設定). Look: `look.js`, the end of `styles.css` (the lead game's club colours, `sideColors`; a team's, player's or constructor's card is its club colour as it is, solid, white on it or black on a light one, never mixed with black: `heroColor`, Jay 12-19 "plain color it's ugly").
- **A day is drawn once:** its first drawing waits in its shape until every league of theirs is read (`dayWaits`, `holdDay`, `liveShape`), the days either side read ahead (`readAround`); finished games' top players (`gameRecap`) read with it.
- **Sheets** (`sheets.js`): a match (header, live panel, then 概況, 數據, 球員, 過程, 先發, 場上球員, 陣容, 傷兵, 本季數據領先, 排名, 比賽資訊 in the moment's order), a race weekend, a team, a player (career from ESPN (football: its season log, read by the phone), Jolpica: `lib/career.mjs`), an F1 driver (`lib/f1driver.mjs`), a constructor. On an iPad on its side or a computer they open beside the list (`ui.js sheet`, the kit's `beside`), the list still live. Wide sheets deal cards with the kit's `flowColumns` (never CSS columns: Safari put them all on the left).
- **Win chance:** ESPN's line, else Polymarket's; a game to come: the sportsbook's moneylines (margin removed), else Polymarket's, else ESPN's model. Soccer's own model (`lib/soccerwp.mjs`: Poisson over the time left from the pre-game odds, the score, the minute, reds). Key moments (`moments.mjs`).
- **F1 live board** (the proxy's `f1-live.orbit`): 排名 · 過程 (`lib/f1story.mjs raceStory`) · 賽道 (`lib/carpace.mjs`) · 輪胎 · 圈速 · 積分; race control in Chinese (`lib/racecontrol.mjs`); the flag now (`flagNow`, `flagBanner`).
- **Tables, playoffs, tiebreaks:** `lib/title.mjs` (`liveTable`, the title line's margins), `playoffs.mjs`, `bracket.mjs`, `nbacup.mjs`, `tiebreak.mjs`.
- **Where to watch** (`lib/tv.mjs`): ELTA's own schedule, NBA.com's Taiwan lists for ELTA, Hami Video and Videoland (`public/nba-elta.json`, every 6 h by the deploy), Apple TV per MLS game; the kit's `eltaGuess` past the list. Replays and highlights from R2's `watch.json`.
- First launch offers optional broadcaster selection with ELTA, Netflix and YouTube suggested. Settings → TV and audio filters Taiwan picks, TV rows and watch buttons. Game pages retain all services. Netflix covers selected NFL games. NBA League Pass, Hami CPBLTV and DAZN NFL Game Pass are separate selections. Hami TV Sports follows NBA.com for the NBA, CHT’s four home clubs for 2026 CPBL and confirmed ELTA Sports 1–4 and MAX 1–4 channels for other leagues, never the Premier League's or the Champions League's (no rights there, `HAMI_OFF`). LaLiga is DAZN's, every game. CPBL streaming follows the home club and season.
- **Picks** (`lib/picks.mjs`): followed leagues and teams, quality, closeness, stakes from the table in a season's last eighth (`raceOf`), fame, `STARS`, live now; learnt by the kit's `feedback.mjs` (`fb:match` on the Pass).
- **Data:** ESPN through the kit's `proxyJson` (`lib/espn.mjs`; the scoreboard parser is the kit's `sports-espn.mjs`); seasons and game days from R2 packs; finished games kept in R2 on first read; MLB, CPBL, F1, Jolpica, formula1.com, Polymarket through the proxy; football's seasons from Core's file (some read by the phone first, Orbit-Core `MAP.md` §5.1).
- **Refresh** at the owner's speeds (lists 5 s, an open game 3 s, F1 4–15 s, today whole every 2 minutes), patched in place (`put`, `morph`; drawn pictures kept, `lib/pictures.mjs`).
- **Notices** (the kit's `match` kinds): a followed team's start and final, each pick's, F1 sessions and podiums; a tap opens `#game=<league>/<id>/<day>`.
- **Saved:** the Pass payload `{ v: 4, leagues, follows, games, audio, picks, t }`; on the phone `fx.day.v4`, `fx.active.v2`, `fx.f1live.v2`, `fx.f1ended`, `fx.rounds` (each football season's 第 N 輪 as last counted: the day's round drawn at once, counted again behind), `fx.chosen.v1`, `fx.pickdays.v3` (every league's 推薦 of each day as it stood, games on their services only, till its season starts again, also the payload's `picks` on the Pass: a day gone by shows these alone), `fx.pickdays.svc` (the services it was last written with). **Offline:** covered (`onlineOnly`); never old scores as now.
- The kit's `sports-*.mjs` run in the proxy's builders too, so they import nothing but each other.

## Files (`public/`)

| File | What |
| --- | --- |
| `app.js` | The tabs, follows, days, picks, notices, live ticks |
| `../ask.mjs` | What an AI app is told (the door's `mcp/sports.js` asks it by name): the screens' own readers, said in words; public answers only, deployed as `orbit-ask-sports` (Core's `deploy/cf-ask.mjs`). A new screen or fact gets its answer here in the same push |
| `sheets.js` | Every sheet: match, race weekend, team, player, constructor, tables, series. Never imported by `app.js`'s code: read when first wanted (`app.js` `sheets()`, `S`) and once 首頁 is up, so a first opening doesn't wait for it (`tests/first-code.test.mjs`) |
| `recap.js` | 首頁's finished-game card (`gameRecap`) and the name-fitting both it and the sheets use |
| `ui.js`, `cards.js`, `styles.css` | DOM helpers, rows; the tabs' cards and tiles; the app's styles |
| `look.js`, the end of `styles.css` | Orbit's own look: the lead game's club colours, 我的球隊, and the look's overrides of the old card |
| `testing.mjs` | Sports' own switches in the kit's 測試工具 (flags change what's shown, never the Pass; the notice list isn't sent while one is on): `liveGame`, `startSoon` (in10/due), `gameOff` (void/delayed), `emptyDay` (app.js `readDay` → `testDay`), `f1Flag` (red/sc/vsc, `lib/f1.mjs flagNow`), `aiCap` (`ask.js`) |
| `lib/espn.mjs` | Every read and parser (the scoreboard parser is the kit's `sports-espn.mjs`); `sessionStatus` |
| `lib/f1.mjs`, `racecontrol.mjs` | F1 data and the board's maths; race control in Chinese |
| `lib/title.mjs`, `playoffs.mjs`, `playoff-data.mjs`, `bracket.mjs`, `zones.mjs`, `tiebreak.mjs` | Live tables and title race (`liveTable`'s `live`: the games on now as they stand, marked, on 排名 and a game's 排名 only; the races on finals); playoffs; tiebreaks |
| `lib/leaders.mjs` | 數據領先: stats, ranks, team and player |
| `lib/teamstats.mjs` | Teams' own numbers ranked in their league (數據 球隊) |
| `lib/picks.mjs`, `foryou.mjs` | Today's picks; affinity |
| `lib/pickrecord.mjs` | The record of each day's 推薦: one league's list stamped, the newer standing whole, the same time joined |
| `lib/broadcast.mjs`, `tv.mjs`, `highlights.mjs` | Where to watch (the kit's, shared with the proxy); channels; videos |
| `lib/futures.mjs` | Season-long markets (Polymarket's search, the proxy's `polymarket-futures` trim): 排名's 奪冠機率 and 降級機率 (by tag), 數據's 獎項機率 (MVP, 新人王, 金靴), the few with a chance |
| `lib/winprob.mjs`, `soccerwp.mjs`, `wpline.mjs`, `moments.mjs` | Win chance line and key moments (basketball's are its runs, three in four of the points and 8 or more ahead, each told at its last basket: `runMoments`; then the plays that decided its end: `closing`; the NFL's: `footballMoments`); the chart's top half is the side the cards put first; soccer's line moves with each side's shots as rough xG (`shotsOf`, `shownRates`); a game over said by its odds before (`gameArc`: 賽前勝率, 爆冷, 最低曾剩) |
| `lib/parks.mjs` | 球場天氣: CPBL parks by name (OpenStreetMap places; the dome roofed); a game within two days gets the park's weather for its hours (Open-Meteo from the phone; 可能因雨延賽 at 60% or 2 mm) |
| `lib/plays.mjs` | Basketball's plays by stoppage (`foldPlays`: a free-throw trip one row with its foul, an and-one on its basket, the changes one row) for 過程, 最新 and the plays that decided it (`decidingPlays`); a game on at a glance (`liveState`: the run on now, a drought, lead changes) for the live panel's chips |
| `lib/hoops.mjs` | A basketball player's season beyond ESPN's four, from his season's own log (`hoopsSeason`: true and effective shooting, two-point %, three and free-throw rates, per 36, assists per turnover, double-doubles and 20/30/40-point games, his highs with their games, last five against the season, points game by game; a game he sat out or one on now never counted); ESPN's `/splits` read (`parseSplits`: home and road, wins and losses, each month). Drawn by `sheets.js` `hoops*Card` on the player's 概況 and 數據 |
| `lib/live.mjs`, `lineups.mjs`, `onfield.mjs`, `mlb.mjs`, `cpblbox.mjs` | Live state; starters (MLB's own, the NBA's from RotoWire through the proxy: ESPN's core API refuses it); who's on (and at a break, who came on in it: `courtStop`); MLB and CPBL fill-ins |
| `lib/leagues.mjs`, `search.mjs`, `statnames.mjs`, `stage.mjs`, `compname.mjs`, `i18n.mjs`, `text.mjs` | Leagues; search; Chinese names for stats, stages and competitions; text |
| `lib/days.mjs`, `bounds.mjs`, `strip.mjs`, `retry.mjs` | Days on the viewer's clock; the days a league has; the date strip and 賽事's chosen day (kept across 全部 and the leagues); 首頁's way back from a sport chip (`sportBack`); failed reads tried again |
| `lib/close.mjs`, `notice.mjs` | 拉鋸; what a change of state is for a notice; `pickFinals`: which picks' finals (今日推薦賽果) go on the Worker's list (today's and tomorrow's ahead, never one already over put on late) |
| `lib/meetings.mjs` | The meetings card's bar (近期交手, 本季對戰, a playoff series): a piece a meeting; whether a meeting opens (`meetingOpens`) |
| `lib/follows.mjs` | A match followed on its own: only that game of its league (`matchOnly`), let go once over and told (`endedFollows`); 追蹤's hero, the soonest of theirs (`theirNext`) |

## Run and test

```bash
npm test
```

```bash
node ../Orbit-Core/tools/preview.mjs sports --live --width 375
```

`scripts/label-audit.mjs` lists any ESPN stat label without Chinese. A push
to `main` tests, writes `nba-elta.json`, stamps versions and deploys (also
every 6 hours).

## If you change…

| This | Also check |
| --- | --- |
| A league | `leagues.mjs`, picks, Orbit-Core's `builders/` |
| `liveTable` / `title.mjs` | Every table and the title line |
| A session's status | Home cards, 轉播, the weekend sheet, standings, notices |
| `trimF1Live` (Orbit-Core) | The F1 board, 數據 |
| A saved key's meaning | Bump its version, remove the old key |
