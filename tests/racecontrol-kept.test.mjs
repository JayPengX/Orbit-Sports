// Jay 12-06: 賽會訊息 read as noise and half in English (Abu Dhabi 2026's race).
import test from 'node:test';
import assert from 'node:assert/strict';
import { raceControlParts, raceControlKept } from '../public/lib/racecontrol.mjs';

const zh = m => raceControlParts(m, true).map(x => (typeof x === 'string' ? x : `[${x.no}]`)).join('');

test('every Abu Dhabi message in Chinese', () => {
  assert.equal(zh('SESSION STARTED'), '本節開始');
  assert.equal(zh('SESSION FINISHED'), '本節結束');
  assert.equal(zh('MARSHALS ON TRACK AT PIT LANE'), '工作人員在維修區');
  assert.equal(zh('FIA STEWARDS: TURN 6 INCIDENT INVOLVING CARS 41 (LIN) AND 10 (GAS) - CAUSING A COLLISION - UNDER INVESTIGATION (17:04:14)'), '[41]、[10] 第 6 彎事件調查中（造成碰撞）');
});

test("an incident's latest step only; no trivia; a race's deleted lap times out", () => {
  const m = text => ({ text });
  const newestFirst = [
    m('FIA STEWARDS: PENALTY SERVED - 5 SECOND TIME PENALTY FOR CAR 10 (GAS) (17:04:14)'),
    m('CAR 18 (STR) TIME 1:33.429 DELETED - TRACK LIMITS AT TURN 1 LAP 18 17:30:12'),
    m('FIA STEWARDS: 5 SECOND TIME PENALTY FOR CAR 30 (LAW) - TRACK LIMITS'),
    m('FIA STEWARDS: INCIDENT INVOLVING CAR 30 (LAW) UNDER INVESTIGATION - TRACK LIMITS'),
    m('INCIDENT INVOLVING CAR 30 (LAW) NOTED - TRACK LIMITS'),
    m('BLACK AND WHITE FLAG FOR CAR 30 (LAW) - TRACK LIMITS'),
    m('OVERTAKE ENABLED'),
    m('ALL PASS HOLDERS MAY ACCESS THE PIT LANE'),
    m('FIA STEWARDS: 5 SECOND TIME PENALTY FOR CAR 10 (GAS) - CAUSING A COLLISION (17:04:14)'),
    m('TURN 6 INCIDENT INVOLVING CARS 41 (LIN) AND 10 (GAS) NOTED (17:04:14)'),
    m('VSC DEPLOYED')
  ];
  assert.deepEqual(raceControlKept(newestFirst, true).map(x => x.text), [
    'FIA STEWARDS: PENALTY SERVED - 5 SECOND TIME PENALTY FOR CAR 10 (GAS) (17:04:14)',
    'FIA STEWARDS: 5 SECOND TIME PENALTY FOR CAR 30 (LAW) - TRACK LIMITS',
    'BLACK AND WHITE FLAG FOR CAR 30 (LAW) - TRACK LIMITS',
    'VSC DEPLOYED'
  ]);
  // A qualifying's deleted lap stays.
  assert.equal(raceControlKept([newestFirst[1]], false).length, 1);
});
