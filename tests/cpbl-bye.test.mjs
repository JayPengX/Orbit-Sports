import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { withBye } from '../public/lib/bracket.mjs';

// Jay 12-06: "中華職棒 play off page should look like playoff bracket not whatever this is": its two
// rounds were drawn one under the other. The season's best, straight into 台灣大賽, a card of its own
// beside the challenge series, so both feed the final as a bracket's lines do.
test("中華職棒's play-offs as a bracket: the best's way to the final beside the challenge series", () => {
  const s = (id, name) => ({ id, name });
  const [d, b, l] = [s('1', '味全龍'), s('2', '中信兄弟'), s('3', '統一獅')];
  const model = {
    mode: 'season',
    rounds: [
      { key: 'challenge', title: { zh: '季後挑戰賽', en: 'Challenge' }, ties: [{ kind: 'series', sides: [b, l], winner: '2', games: [] }] },
      { key: 'final', title: { zh: '台灣大賽', en: 'Taiwan Series' }, ties: [{ kind: 'series', sides: [d, b], winner: '1', games: [] }] }
    ]
  };
  const m = withBye(model);
  assert.equal(m.rounds[0].ties.length, 2);
  assert.deepEqual([m.rounds[0].ties[0].bye, m.rounds[0].ties[0].sides[0].id, m.rounds[0].ties[0].winner], [true, '1', '1']);
  assert.equal(m.rounds[0].ties[1], model.rounds[0].ties[0]);
  assert.equal(model.rounds[0].ties.length, 1, 'the model itself untouched');
  // Predicted (before the play-offs): the best as predicted, no winner yet.
  const pre = { mode: 'projected', rounds: [{ ...model.rounds[0], ties: [{ projected: true, sides: [b, l], seeds: [2, 3] }] }, { ...model.rounds[1], ties: [{ projected: true, sides: [d, null], seeds: [1, null], labels: [null, '挑戰賽勝者'] }] }] };
  assert.deepEqual([withBye(pre).rounds[0].ties[0].winner, withBye(pre).rounds[0].ties[0].projected, withBye(pre).rounds[0].ties[0].seeds], ['', true, [1]]);
  // A bracket of more rounds, or a round of many ties: as it was.
  const mlb = { rounds: [model.rounds[0], model.rounds[0], model.rounds[1]] };
  assert.equal(withBye(mlb), mlb);
  // Drawn as a bracket (lines, columns), not stacked.
  const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.ok(app.includes('model = withBye(model);'));
  assert.ok(app.includes("const stacked = model.rounds.length <= 2 && !model.rounds[0].ties.some(t => t?.bye);"));
});
