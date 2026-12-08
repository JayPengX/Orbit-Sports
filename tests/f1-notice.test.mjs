import test from 'node:test';
import assert from 'node:assert/strict';
import { noticeAt, oneStart } from '../public/lib/notice.mjs';

// Jay 2026-11-21: qualifying's start notice came at :56 (its titles' estimate, 4 minutes before);
// "at 55". Every F1 start notice, 5 minutes before the official start; any other game at its start.
test("an F1 session's start notice goes 5 minutes before its official start", () => {
  const qual = { league: 'f1', start: '2026-11-21T03:56:00Z', official: '2026-11-21T04:00:00Z' };
  assert.equal(noticeAt(qual), Date.parse('2026-11-21T03:55:00Z'));
  assert.equal(noticeAt({ league: 'f1', start: '2026-11-21T03:56:00Z' }), Date.parse('2026-11-21T03:56:00Z'), 'no official time yet: the start');
  assert.equal(noticeAt({ league: 'nba', start: '2026-11-21T00:30:00Z', official: '2026-11-21T00:30:00Z' }), Date.parse('2026-11-21T00:30:00Z'));
});

// Jay 2026-11-22: the 拉斯維加斯站 race's start came twice (the race weekend's
// and 今日推薦's): one start notice a game, whichever loop put it on first.
test('a pick that a followed start already says is never a second notice', () => {
  const items = [
    { tag: 'pick:f1:600060990~Race', kind: 'pick', at: 1 },
    { tag: 'start:f1:600060990~Race', kind: 'start', at: 1 },
    { tag: 'pick:nba:401', kind: 'pick', at: 2 },
    { tag: 'end:f1:600060990~Race', kind: 'end', at: 3 }
  ];
  assert.deepEqual(oneStart(items).map(x => x.tag), ['start:f1:600060990~Race', 'pick:nba:401', 'end:f1:600060990~Race']);
});
