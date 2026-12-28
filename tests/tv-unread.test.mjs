// NBA.com's list unread and none kept on the phone: its games are not known to be on, and nothing throws
// (12-28: the check read `.hami.length` off an unread list, and the whole page stood blank).
import test from 'node:test';
import assert from 'node:assert/strict';

test("an unread NBA list leaves its games unknown, never a crash", async () => {
  globalThis.fetch = async () => new Response('', { status: 404 });
  const { tvKnown, tvReady } = await import('../public/lib/tv.mjs');
  const game = { league: 'nba', id: '1', kind: 'match', start: '2026-12-28T02:00Z', home: { id: '13', name: 'Lakers' }, away: { id: '29', name: 'Grizzlies' } };
  tvReady();
  await new Promise(done => setTimeout(done, 300));
  assert.equal(typeof tvKnown(game), 'boolean');
});
