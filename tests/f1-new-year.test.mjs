import { test } from 'node:test';
import assert from 'node:assert/strict';

// Jay 12-07: from New Year F1's page read only the new year's pack, empty until ESPN lists the
// next calendar, and lost the whole last season. Last year's too until a race of this one is run.
test("a race series' page keeps last season's weekends until a race of the new one is run", async () => {
  const race = (id, date, state) => ({ id, date, name: `GP ${id}`, competitions: [{ id, date, status: { type: { state, completed: state === 'post' } }, competitors: [] }], status: { type: { state, completed: state === 'post' } } });
  const packs = { 2026: [race('a', '2026-03-06T01:30Z', 'post'), race('b', '2026-12-04T09:30Z', 'post')], 2027: [race('c', '2027-03-05T01:30Z', 'post')], 2028: [] };
  globalThis.fetch = async url => {
    const u = String(url?.url || url);
    const year = /sports\/f1\/(\d{4})\.json/.exec(u)?.[1];
    const body = year ? { leagues: [], events: packs[year] || [] } : { events: [] };
    return new Response(JSON.stringify(body), { status: 200, headers: { 'content-type': 'application/json' } });
  };
  const { seasonEvents } = await import('../public/lib/espn.mjs');
  const ids = async now => (await seasonEvents('f1', Date.parse(now))).map(e => e.id);
  assert.deepEqual(await ids('2027-01-01T04:00:00Z'), ['a', 'b', 'c'], 'a future race cannot retire the previous season');
  assert.deepEqual(await ids('2027-03-20T04:00:00Z'), ['c'], "once a race of the new year is run, the year's own");
  assert.deepEqual(await ids('2028-01-15T04:00:00Z'), ['c'], 'the new year listing nothing yet: the last season whole');
});
