// 首頁's cards of who led each side: a finished game's box score comes from the phone's copy at
// once, as finalBox says. It read the copy as the summary itself (peekJson gives { at, data }), so
// no copy was ever of a game over, and every finished game's card waited for a read (12-22).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const summary = readFileSync(new URL('./fixtures/mlb-summary.json', import.meta.url), 'utf8');
const id = JSON.parse(summary).header.id;
// The phone: its copy of that game's summary, kept an hour ago, the game over.
globalThis.caches = {
  async open() {
    return {
      match: async key => (decodeURIComponent(String(key)).includes(`/summary?event=${id}`) ? new Response(summary, { headers: { 'x-at': String(Date.now() - 3_600_000) } }) : undefined),
      put: async () => {},
      keys: async () => [],
      delete: async () => false
    };
  }
};
const asked = [];
globalThis.fetch = async url => (asked.push(String(url)), new Response('{}', { status: 503 }));
const { finalBox } = await import('../public/lib/espn.mjs');

test("a finished game's box score is the phone's copy, never read again", async () => {
  const box = await finalBox('mlb', id);
  assert.ok(box?.boxscore || box?.players || Object.keys(box || {}).length, 'a box score');
  assert.deepEqual(asked.filter(u => u.includes('summary')), [], 'no read of its summary');
});
