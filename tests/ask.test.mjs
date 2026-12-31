// What an AI app is told (ask.mjs): the same games, channels and table the screens show, in words.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const fx = name => JSON.parse(readFileSync(new URL(`./fixtures/${name}.json`, import.meta.url)));
const answers = [
  [/soccer\/eng\.1\/scoreboard/, () => fx('epl-scoreboard')],
  [/soccer\/eng\.1\/standings/, () => fx('epl-standings')]
];
const inner = url => {
  const u = new URL(String(url), 'https://orbit.jaypengx.com/sports/');
  return u.searchParams.get('url') || u.searchParams.getAll('u').join(' ') || u.href;
};
globalThis.fetch = async (input, init) => {
  const url = inner(input?.url || input);
  const hit = answers.find(([re]) => re.test(url));
  return hit ? new Response(JSON.stringify(hit[1]()), { headers: { 'Content-Type': 'application/json' } }) : new Response('{}', { status: 404 });
};
// (Orbit's own Chinese, as a Worker's: no person's language to go by.)
Object.defineProperty(globalThis, 'navigator', { value: { language: 'zh-TW', languages: ['zh-TW'] }, configurable: true });
const { default: ask, gameRow } = await import('../ask.mjs');

const side = (name, en, id, score = '') => ({ name, en, id, score, winner: false });
const made = over => ({ league: 'epl', id: '900001', start: '2026-10-03T14:00:00Z', status: { state: 'pre' }, away: side('曼聯', 'Manchester United', '360'), home: side('布萊頓', 'Brighton & Hove Albion', '331'), ...over });

test('a game as a line: both sides named, Taiwan’s time and day, a link to its page', () => {
  const g = gameRow(made({ start: '2026-10-03T18:30:00Z' }), { channels: false });
  assert.equal(g.date, '2026-10-04');
  assert.equal(g.time, '02:30');
  assert.equal(g.start, '2026-10-04T02:30+08:00');
  assert.deepEqual([g.away.name, g.away.en, g.home.id], ['曼聯', 'Manchester United', '331']);
  assert.equal(g.status, '未開始');
  assert.equal(g.score, undefined);
  assert.equal(g.link, 'https://orbit.jaypengx.com/sports/#game=epl/900001/2026-10-04');
});

test('over: the score and who won; put off: said, with no channel looked for', () => {
  const over = gameRow(made({ status: { state: 'post' }, away: side('曼聯', '', '360', '2'), home: { ...side('布萊頓', '', '331', '3'), winner: true } }));
  assert.equal(over.score, '曼聯 2 – 3 布萊頓');
  assert.equal(over.winner, '布萊頓');
  const level = gameRow(made({ status: { state: 'post' }, away: side('曼聯', '', '360', '1'), home: side('布萊頓', '', '331', '1') }));
  assert.equal(level.winner, '平手');
  const off = gameRow(made({ status: { void: true, state: 'post' } }));
  assert.equal(off.status, '延期或取消');
  assert.equal(off.channelsNote, undefined);
});

test('a game to come always says where it’s on, or that it isn’t known: never silent', () => {
  const g = gameRow(made({ start: new Date(Date.now() + 86_400_000).toISOString() }));
  assert.ok(g.channels?.length || g.channelsNote, JSON.stringify(g));
});

test('a league’s day read as the app reads it; one that couldn’t be read is named, not shown empty', async () => {
  const out = await ask.games({ leagues: ['epl', 'nba', 'nope'], from: '2026-09-20', days: 1, channels: false });
  assert.deepEqual(out.leagues.map(l => l.key), ['epl']);
  assert.equal(out.leagues[0].games.length, 4);
  assert.ok(out.leagues[0].games.every(g => /[㐀-鿿]/.test(g.home.name) && g.date === '2026-09-20'));
  assert.deepEqual(out.couldNotRead.map(l => l.key), ['nba']);
});

test('a table: ranks, the sport’s own numbers, what a place leads to in Chinese', async () => {
  const out = await ask.table({ league: '英超' });
  const [g] = out.groups;
  assert.equal(out.league, 'epl');
  assert.equal(g.table.length, 20);
  assert.equal(g.table[0].rank, 1);
  assert.ok(g.table[0]['積分'] !== undefined);
  assert.equal(g.table[0].zone, '歐冠');
  assert.ok(g.table.every(r => !/[a-z]/i.test(r.zone || '')), JSON.stringify(g.table.map(r => r.zone)));
});

test('what can’t be answered is a sentence for the person', async () => {
  await assert.rejects(ask.team({}), e => e.say && /球隊/.test(e.message));
  await assert.rejects(ask.guide({ service: 'nothing' }), e => e.say && /愛爾達/.test(e.message));
  await assert.rejects(ask.bracket({ league: 'f1' }), e => e.say === true);
});

test('a follow is kept as the app keeps it, a game slimmed to what 追蹤 needs', async () => {
  const { followedSide, followedGame } = await import('../public/lib/follows.mjs');
  assert.deepEqual(followedSide('epl', { id: '1', name: '示範隊', en: 'Example FC', logo: 'x.png', score: 3 }), { league: 'epl', id: '1', name: 'Example FC', logo: 'x.png' });
  assert.equal(followedSide('nba', { id: '2', name: 'A Player', athlete: true, team: { id: '9', name: 'B' } }).athlete, true);
  const g = followedGame({ league: 'epl', id: '7', kind: 'match', name: 'A at B', start: '2027-01-02T12:30Z', status: { state: 'in' }, away: { id: 3, name: 'A', score: 1 }, home: { id: 4, name: 'B', score: 0 } });
  assert.deepEqual([g.status.state, g.away.id, 'score' in g.away], ['pre', '3', false]);
  const f1 = followedGame({ kind: 'field', league: 'f1', id: '5', weekend: 'w5', name: 'GP', sessions: [{ start: '2027-03-07T05:00Z' }, { start: '2027-03-05T05:00Z' }] });
  assert.deepEqual([f1.id, f1.start], ['w5', '2027-03-07T05:00Z']);
});
