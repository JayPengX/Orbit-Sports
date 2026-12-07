import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { keptResults, F1_RESULTS } from '../public/lib/espn.mjs';

// Jay 12-06: "F1 數據 tab still the slowest to load": six Jolpica pages, each turned away from the
// shared proxy (429) and waited on. Core's copy (builders/f1kept.js) first, one file; Jolpica only without it.
test("F1's 數據 reads Core's one file of the season's results before Jolpica's pages", () => {
  const now = Date.parse('2026-12-07T10:00Z');
  const d = { at: now - 30 * 60_000, pages: [{ MRData: { total: '479', RaceTable: { Races: [] } } }], poles: { MRData: {} } };
  assert.equal(F1_RESULTS, 'sports/f1/results.json');
  assert.equal(keptResults(d, now), true);
  // Too old (the builder stopped): Jolpica's own.
  assert.equal(keptResults({ ...d, at: now - 3 * 3_600_000 }, now), false);
  assert.equal(keptResults(null, now), false);
  assert.equal(keptResults({ at: now, pages: [] }, now), false);
  const src = readFileSync(new URL('../public/lib/espn.mjs', import.meta.url), 'utf8');
  const f1 = src.slice(src.indexOf('async function f1Leaders'));
  assert.ok(f1.indexOf('packJson(F1_RESULTS') > 0 && f1.indexOf('packJson(F1_RESULTS') < f1.indexOf('page(f1ResultsUrl())'));
});
