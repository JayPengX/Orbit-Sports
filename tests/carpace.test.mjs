// Where a car is drawn between the feed's reads: it keeps going at its pace,
// never backwards, never piled on the car ahead.
import test from 'node:test';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { lapRate, unwrap, readCar, stepCar, spread, behindLeader, placeTags } from '../public/lib/carpace.mjs';

test('pace: the last lap while it is a racing lap, else the best; slower behind the safety car and in the pits', () => {
  assert.equal(lapRate({ lastMs: 100_000, bestMs: 99_000 }), 1 / 100_000);
  // A pit or safety-car lap (12% over the best) isn't the pace.
  assert.equal(lapRate({ lastMs: 111_000, bestMs: 99_000 }), 1 / (99_000 * 1.02));
  assert.equal(lapRate({}, 90_000), 1 / (90_000 * 1.02));
  assert.ok(lapRate({ lastMs: 100_000, bestMs: 99_000 }, 0, '4') < lapRate({ lastMs: 100_000, bestMs: 99_000 }, 0, '6'));
  assert.ok(lapRate({ lastMs: 100_000, bestMs: 99_000, inPit: true }) < lapRate({ lastMs: 100_000, bestMs: 99_000 }) / 2);
});

test('a reading across the line is the next lap, not back to the start', () => {
  assert.equal(unwrap(0.02, 4.97), 5.02);
  assert.equal(unwrap(0.95, 5.01), 4.95);
  assert.equal(unwrap(0.5, 2.48), 2.5);
});

// (A stretch: the mini-sector the feed says the car is in, 25 a lap here.)
const W = 1 / 25;
const read = (s, f, v, now, at) => readCar(s, f, f + W, v, now, at);

test('a car keeps moving between reads and is never drawn going backwards', () => {
  const v = 1 / 100_000;
  let s = read(null, 0.3, v, 0);
  let last = s.d;
  // Fifteen seconds of frames, a new reading every 3.5 s.
  for (let t = 16; t <= 15_000; t += 16) {
    if (t % 3_504 < 16) s = read(s, Math.floor((0.3 + t / 100_000) / W) * W, v, t);
    s.d = stepCar(s, t, 16);
    assert.ok(s.d > last, `moving at ${t} ms`);
    last = s.d;
  }
  // About where its pace puts it: 15 s of a 100 s lap.
  assert.ok(Math.abs(last - 0.47) < 0.03, String(last));
});

// Jay 2026-11-21 (Las Vegas FP3): "driver going forward then back … sometimes
// super fast and sometimes super slow". A reading was taken as the car just
// crossing into its mini-sector, so a late one slowed it to a fifth of its
// pace, the next sent it at 1.8 times, and one five seconds off snapped it back.
test('a real lap (speed swinging round it, read late every 5 s): never back, never a lurch, at a real car\'s speeds', () => {
  const LAP = 95_000;
  const v = 1 / LAP;
  const truth = [];
  for (let t = 0, f = 0; t <= 200_000; t += 4) truth.push(f), (f += v * 4 * (1 + 0.35 * Math.sin(6 * Math.PI * (f % 1))));
  const at = t => truth[Math.max(0, Math.round(t / 4))];
  let s = null;
  let was = null;
  let sp = null;
  for (let t = 0; t <= 190_000; t += 16) {
    if (t % 5_000 < 16) s = read(s, Math.floor((at(t - 1_500) % 1) / W) * W, v, t);
    const d = stepCar(s, t, 16);
    if (was != null) {
      const now = (d - was) / (v * 16);
      assert.ok(now >= 0, `backwards at ${t} ms`);
      if (t > 10_000) assert.ok(now >= 0.2 && now <= 2.05, `${now.toFixed(2)} times its pace at ${t} ms`);
      if (sp != null && t > 10_000) assert.ok(Math.abs(now - sp) < 0.1, `a lurch at ${t} ms: ${sp.toFixed(2)} → ${now.toFixed(2)}`);
      sp = now;
    }
    s.d = was = d;
  }
  // Still where the car is: within three seconds.
  assert.ok(Math.abs(s.d - at(190_000)) * LAP < 3_000);
});

test('the same mini-sector read again does not pull the car back', () => {
  const v = 1 / 100_000;
  let s = read(null, 0.3, v, 0);
  for (let t = 16; t <= 4_000; t += 16) s.d = stepCar(s, t, 16);
  const before = s.d;
  s = read(s, 0.3, v, 4_000);
  s.d = stepCar(s, 4_016, 16);
  assert.ok(s.d > before);
});

test('a car read behind where it is drawn slows (never stops) until it is back with it', () => {
  const v = 1 / 100_000;
  const s = { ...read(null, 0.5, v, 0), d: 0.56 };
  let d = s.d;
  for (let t = 16; t <= 1_000; t += 16) d = s.d = stepCar(s, t, 16);
  assert.ok(d > 0.56 && (d - 0.56) / (v * 1_000) < 0.75);
});

test('a car the feed has stopped hearing from stops three mini-sectors past its reading', () => {
  const v = 1 / 100_000;
  const s = read(null, 0.2, v, 0);
  for (let t = 16; t <= 90_000; t += 16) s.d = stepCar(s, t, 16);
  assert.ok(Math.abs(s.d - (0.2 + 4 * W)) < 0.002, String(s.d));
});

test('a far jump (a car back from the garage) is put there at once', () => {
  const s = read(read(null, 0.1, 1e-5, 0), 0.7, 1e-5, 4_000);
  assert.ok(s.d >= 0.7 && s.d < 0.7 + W);
});

test('cars on one another drawn as a train, the one ahead where it is', () => {
  const out = spread([0.5, 0.499, 0.2, 0.4985], () => 0.01);
  assert.equal(out[0], 0.5);
  assert.equal(out[1], 0.49);
  assert.equal(out[2], 0.2);
  assert.ok(Math.abs(out[3] - 0.48) < 1e-9);
  // A whole pack: a train back along the line, each a width behind the next, none on another (a cap of six heaped it, then pushed it off the track).
  const pack = spread(Array.from({ length: 10 }, () => 0.5), () => 0.01).sort((a, b) => b - a);
  pack.forEach((f, i) => assert.ok(Math.abs(f - (0.5 - i * 0.01)) < 1e-9));
});

test('a race: each car placed from the leader by its gap, so the order is the race’s', () => {
  const v = 1 / 100_000;
  assert.ok(Math.abs(behindLeader(0.5, 1.8, v) - 0.482) < 1e-9);
  // Across the line: the leader just over it, the second just before.
  assert.ok(Math.abs(behindLeader(0.01, 2, v) - 0.99) < 1e-9);
  // Placed from the leader's stretch read 2 s ago: the car is drawn in it as it is now.
  const s = readCar(null, 0.482, 0.522, v, 2_000, 0);
  assert.ok(Math.abs(s.d - 0.522) < 1e-9);
  // The leader read again at the same place and time: the follower keeps going.
  assert.equal(readCar(s, 0.482, 0.522, v, 6_000, 0).d, s.d);
});

test('a tag goes where it covers nothing: right, else left, above or below; kept where it was unless clearly better', () => {
  const view = [0, 0, 300, 300];
  // Free all round: right.
  assert.equal(placeTags([{ at: [100, 100], w: 50, off: 15 }], [[100, 100]], view)[0][0], 'r');
  // A dot to the right: left.
  assert.equal(placeTags([{ at: [100, 100], w: 50, off: 15 }], [[100, 100], [130, 100]], view)[0][0], 'l');
  // By the right edge of the map: not off it.
  assert.notEqual(placeTags([{ at: [280, 100], w: 50, off: 15 }], [[280, 100]], view)[0][0], 'r');
  // Two cars side by side: their tags apart, not on one another.
  const two = placeTags([{ at: [100, 100], w: 50, off: 15 }, { at: [100, 112], w: 50, off: 15 }], [[100, 100], [100, 112]], view).map(x => x[0]);
  assert.notDeepEqual(two[0], two[1]);
  // Left last time, right free too: stays left (no flicking).
  assert.equal(placeTags([{ at: [100, 100], w: 50, off: 15, was: 'l' }], [[100, 100]], view)[0][0], 'l');
});

// Jay 2026-11-21 (Las Vegas qualifying, again): "still really laggy and weird
// and not smooth, even if the data is slow". Its pace came from its best lap
// while it ran an out-lap at two thirds of it, so it ran ahead of its
// readings and was thrown back; a car stopped in its garage, read in the same
// mini-sector each time, crept a stretch on at every read; and a reading a
// fifth of a lap behind was taken for the next lap. A qualifying run here:
// an out-lap, a flying lap, an in-lap, forty seconds stood in the garage,
// out again; read every 10 s, each reading 2 to 6 s old.
test('a qualifying run read late (out-lap, flying lap, in-lap, the garage): never a jump, never back, never far off', () => {
  const LAP = 95_000;
  const v = 1 / LAP;
  const WQ = 1 / 24;
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const truth = [];
  for (let t = 0, f = 0.1; t <= 400_000; t += 4) {
    truth.push(f);
    const k = t > 300_000 && t < 340_000 ? 0 : [0.65, 1, 0.6][Math.floor(f) % 3];
    f += k * v * 4 * (1 + 0.35 * Math.sin(6 * Math.PI * (f % 1)));
  }
  const at = t => truth[Math.max(0, Math.min(truth.length - 1, Math.round(t / 4)))];
  let s = null;
  let was = null;
  let next = 0;
  let worst = 0;
  for (let t = 0; t <= 380_000; t += 16) {
    if (t >= next) {
      const f = Math.floor((at(t - 2_000 - rnd() * 4_000) % 1) / WQ) * WQ;
      s = readCar(s, f, f + WQ, v, t);
      next = t + 10_000;
    }
    const d = stepCar(s, t, 16);
    if (was != null) {
      assert.ok(d >= was, `backwards at ${t} ms`);
      assert.ok((d - was) / (v * 16) <= 2.05, `a jump at ${t} ms: ${((d - was) / (v * 16)).toFixed(1)} times its pace`);
    }
    s.d = was = d;
    if (t > 20_000) worst = Math.max(worst, Math.abs(d - at(t)) * LAP);
  }
  // (Never more than a quarter of a minute from where the car is: the old way was 104 s off, a lap behind.)
  assert.ok(worst < 15_000, `${(worst / 1000).toFixed(1)} s off`);
});

test("the same mini-sector read again and again (a car in its garage) never creeps it on", () => {
  const v = 1 / 100_000;
  let s = read(null, 0.2, v, 0);
  for (let t = 16; t <= 120_000; t += 16) {
    if (t % 10_000 < 16) s = read(s, 0.2, v, t);
    s.d = stepCar(s, t, 16);
  }
  assert.ok(s.d < 0.2 + 4 * W + 0.002, String(s.d));
});

test('the map: a pack drawn as a train is eased at a read, not snapped; a car knocked out is off it', () => {
  const sheets = readFileSync(new URL('../public/sheets.js', import.meta.url), 'utf8');
  assert.match(sheets, /s\.back = s\.back == null \|\| \(!dt && !m\.loop\) \? back :/);
  assert.match(sheets, /const placed = x => !x\.retired && !x\.stopped && !x\.out && /);
});

// Jay 12-06: on the map cars swapped places with no pass made; two tags sat on each other; and
// every car jumped on at the first read after the sheet opened.
test("a race's order kept on the map: a car never drawn past the one ahead of it in the race", () => {
  // P2 (index 1) eased ahead of P1 (index 0); P3 a lap down far away, left alone.
  const out = spread([0.5, 0.503, 0.1], () => 0.01, [1, 2, 3]);
  assert.equal(out[0], 0.5);
  assert.ok(Math.abs(out[1] - 0.49) < 1e-9, String(out[1]));
  assert.equal(out[2], 0.1);
  // Across the line: P1 just over it, P2 drawn just past it, set back over the line, never wrapped.
  const cross = spread([0.002, 0.004], () => 0.01, [1, 2]);
  assert.ok(Math.abs(cross[1] - -0.008) < 1e-9, String(cross[1]));
});

test('two tags of cars side by side never on each other', () => {
  // (Three cars in a bunch by the map's edge, other dots round them: the four sides alone put two tags on each other.)
  const view = [0, 0, 340, 200];
  const cars = [[265.1, 162.2], [275, 106.6], [273.4, 138.4]];
  const dots = [...cars, [228.3, 191.1], [323.1, 120.4], [249.5, 55.5], [35.1, 7.2], [46.5, 8.5], [256.8, 97.4], [336.5, 178.4], [254.4, 94.7]];
  const spots = placeTags(cars.map(at => ({ at, w: 58, off: 15 })), dots, view);
  const box = ([, x, y, anchor], at, w) => {
    const left = anchor === 'start' ? at[0] + x : anchor === 'end' ? at[0] + x - w : at[0] - w / 2;
    return [left, at[1] + y - 11, left + w, at[1] + y + 3];
  };
  const boxes = spots.map((s, i) => box(s, cars[i], 58));
  for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) {
    const [a, b] = [boxes[i], boxes[j]];
    assert.ok(!(a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1]), JSON.stringify(spots));
  }
});

test('the map reads a board as of when the feed was', async () => {
  const { readFileSync } = await import('node:fs');
  const src = readFileSync(new URL('../public/sheets.js', import.meta.url), 'utf8');
  assert.ok(src.includes('const readAt = now - Math.max(0, Math.min(60_000, Date.now() - (Number(b.at) || Date.now())));'));
  assert.ok(src.includes('fracOf(car.seg[0] + 1, car.seg[1]), v, now, readAt)'));
});
