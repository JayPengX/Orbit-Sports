// Jay 11-30: LaLiga's table had Villarreal, 10th, barred blue (ESPN's "Europa League": a cup's place,
// not the table's): a European place apart from the top places is no zone of the table.
import test from 'node:test';
import assert from 'node:assert/strict';
import { parseStandings } from '../public/lib/espn.mjs';

test("a European place ESPN marks below rows with none is left unbarred; the bottom's relegation kept", () => {
  const e = (id, rank, note) => ({ team: { id, displayName: id }, note: note ? { description: note, color: '#81D6AC' } : undefined, stats: [{ name: 'rank', value: rank }] });
  const data = { children: [{ name: 'LaLiga', standings: { entries: [e('BAR', 1, 'Champions League'), e('RSO', 2, 'Europa League'), e('ATH', 3), e('VIL', 4, 'Europa League'), e('OSA', 5), e('MAL', 6, 'Relegation')] } }] };
  const rows = parseStandings(data, 'laliga')[0].rows;
  assert.deepEqual(rows.map(r => Boolean(r.color)), [true, true, false, false, false, true]);
});

// Jay 11-30: the Champions League's table key ran off the screen (晉級16強, 淘汰附加賽（種子）, …, cut off).
test("a table's key wraps, never runs past the screen", async () => {
  const { readFileSync } = await import('node:fs');
  const css = readFileSync(new URL('../public/styles.css', import.meta.url), 'utf8');
  assert.match(css, /^\.zone-row \{ display: flex; flex-wrap: wrap;/m);
});
