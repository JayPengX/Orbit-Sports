// Jay 12-08: Scotland's table headed "First Phase" in English; every table group ESPN names is said in Chinese.
import test from 'node:test';
import assert from 'node:assert/strict';
import { groupZh } from '../public/lib/statnames.mjs';

test("Scotland's phases in Chinese, before its split and after", () => {
  assert.equal(groupZh('First Phase'), '第一階段');
  assert.equal(groupZh('Championship Group'), '爭冠組');
  assert.equal(groupZh('Relegation Group'), '保級組');
  assert.equal(groupZh('First Phase', 'en'), 'First Phase');
});
