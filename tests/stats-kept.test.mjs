import test from 'node:test';
import assert from 'node:assert/strict';

test("a footballer's minutes in a game: from the start or coming on, to going off, a red, or the whistle", async () => {
  const { minutesPlayed } = await import('../public/lib/onfield.mjs');
  const over = { state: 'post', period: 2 };
  assert.equal(minutesPlayed({ played: true, starter: true }, over), 90);
  assert.equal(minutesPlayed({ played: true, starter: true, sentOff: true, sentAt: "58'" }, over), 58);
  assert.equal(minutesPlayed({ played: true, subbedIn: true, subAt: "71'" }, over), 19);
  assert.equal(minutesPlayed({ played: true, starter: true, subbedOut: true, subAt: "45'+2'" }, over), 47);
  assert.equal(minutesPlayed({ played: true, starter: true }, { state: 'in', clock: "67'" }), 67);
  assert.equal(minutesPlayed({ played: true, subbedIn: true, subbedOut: true, subAt: "60'" }, over), null);
});
