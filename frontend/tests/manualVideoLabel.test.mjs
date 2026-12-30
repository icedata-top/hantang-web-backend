import assert from 'node:assert/strict';
import test from 'node:test';
import { emptyManualLabels, manualLabelError, normalizeManualAid, validManualLabels } from '../src/pages/Admin/manualVideoLabelModel.js';
import { changeReviewLanguages } from '../src/pages/Admin/videoReviewModel.js';

test('manual lookup preserves 64-bit aid strings and rejects invalid identifiers', () => {
  assert.equal(normalizeManualAid(' 6009789 '), '6009789');
  assert.equal(normalizeManualAid('av6009789'), '6009789');
  assert.equal(normalizeManualAid('9007199254740993'), '9007199254740993');
  for (const aid of ['0', '01', '-1', '9223372036854775808', '1.5', '1 OR 1=1']) assert.equal(normalizeManualAid(aid), null);
});

test('unlabeled videos require explicit judgments and preserve uncertainty and mixed voices', () => {
  assert.equal(validManualLabels(emptyManualLabels()), false);
  assert.equal(validManualLabels({ is_song: '是', is_virtual_singer: '混合', languages: ['汉语', '日语'] }), true);
  assert.equal(validManualLabels({ is_song: '不确定', is_virtual_singer: '不确定', languages: ['未知语言'] }), true);
  for (const languages of [[], ['中文'], ['汉语', '汉语'], ['无语言', '汉语'], ['English']]) {
    assert.equal(validManualLabels({ is_song: '是', is_virtual_singer: '是', languages }), false);
  }
});

test('manual language controls reuse exclusive no-language and unknown-language behavior', () => {
  assert.deepEqual(changeReviewLanguages(['汉语'], ['汉语', '无语言']), ['无语言']);
  assert.deepEqual(changeReviewLanguages(['无语言'], ['无语言', '英语']), ['英语']);
  assert.deepEqual(changeReviewLanguages(['汉语'], []), ['未知语言']);
});

test('manual failures distinguish changed labels, unknown aid, local access and save errors', () => {
  assert.equal(manualLabelError({ code: 409 }, true), 'manual.error.changed');
  assert.equal(manualLabelError({ code: 404 }), 'manual.error.notFound');
  assert.equal(manualLabelError({ code: 403 }), 'manual.error.local');
  assert.equal(manualLabelError({ code: 400 }, true), 'manual.error.invalidLabels');
  assert.equal(manualLabelError(new Error('network')), 'manual.error.load');
  assert.equal(manualLabelError(new Error('network'), true), 'manual.error.save');
});
