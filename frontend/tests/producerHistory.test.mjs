import assert from 'node:assert/strict';
import test from 'node:test';
import { buildProducerHistoryModel } from '../src/pages/producer/producerHistory.js';
import { producerHistory } from '../src/services/Producer/producer.mock.js';

const snapshot = (recordedAt, fans, extra = {}) => ({ recordedAt, fans, name: 'COPY', face: null, sign: null,
  level: 6, officialRole: -1, officialTitle: null, ...extra });

test('sparse snapshots compare adjacent observations without inventing daily samples', () => {
  const input = [snapshot('2026-02-15T07:52:16.116676Z', 252156),
    snapshot('2026-04-17T12:36:01.779867Z', 260624), snapshot('2026-07-11T23:11:10.636586Z', 265636)];
  const model = buildProducerHistoryModel(input);
  assert.equal(model.rows.length, 3);
  assert.deepEqual(model.rows.map((row) => row.fansDelta), [5012, 8468, null]);
  assert.equal(model.netChange, 13480);
  assert.equal(model.first.recordedAt, input[0].recordedAt);
  assert.equal(model.last.recordedAt, input[2].recordedAt);
  assert.equal(input[0].fansDelta, undefined);
});

test('profile differences retain removals, empty strings and zero-valued verification codes', () => {
  const model = buildProducerHistoryModel([
    snapshot('2026-02-15T00:00:00.000001Z', 0, { sign: 'old bio', face: 'https://old', officialRole: 0 }),
    snapshot('2026-02-15T00:00:00.000002Z', 0, { name: 'New name', sign: '', face: null, officialRole: -1 }),
  ]);
  const row = model.rows[0];
  assert.equal(row.fansDelta, 0);
  assert.deepEqual(row.changes.map(({ field }) => field), ['name', 'face', 'sign', 'officialRole']);
  assert.deepEqual(row.changes.find(({ field }) => field === 'face'), { field: 'face', before: 'https://old', after: null, comparable: true });
  assert.equal(row.changes.find(({ field }) => field === 'sign').after, '');
  assert.equal(row.changes.find(({ field }) => field === 'officialRole').before, 0);
  assert.equal(model.rows[1].initial, true);
  assert.equal(model.rows[1].changes.length, 6);
});

test('missing fans do not become zero and negative changes remain negative', () => {
  const model = buildProducerHistoryModel([snapshot('2026-01-01T00:00:00Z', 50),
    snapshot('2026-02-01T00:00:00Z', null), snapshot('2026-03-01T00:00:00Z', 10),
    snapshot('2026-04-01T00:00:00Z', 0)]);
  assert.deepEqual(model.rows.map((row) => row.fansDelta), [-10, null, null, null]);
  assert.equal(model.netChange, -50);
  assert.equal(buildProducerHistoryModel([snapshot('2026-01-01T00:00:00Z', 0)]).netChange, null);
  assert.equal(buildProducerHistoryModel([snapshot('2026-01-01T00:00:00Z', null), snapshot('2026-02-01T00:00:00Z', 10)]).netChange, null);
});

test('pagination can slice precomputed rows without losing the preceding observation', () => {
  const input = Array.from({ length: 45 }, (_, index) => snapshot(new Date(Date.UTC(2026, 0, index + 1)).toISOString(), index));
  const model = buildProducerHistoryModel(input);
  assert.equal(model.rows.slice(20, 40)[0].fansDelta, 1);
  assert.equal(model.rows.slice(40).at(-1).fansDelta, null);
});

test('coincident timestamps show full snapshots and avoid ambiguous comparisons', () => {
  const model = buildProducerHistoryModel([snapshot('2026-01-01T00:00:00Z', 1),
    snapshot('2026-02-01T00:00:00Z', 2), snapshot('2026-02-01T00:00:00Z', 3),
    snapshot('2026-03-01T00:00:00Z', 4)]);
  for (const row of model.rows.slice(0, 3)) {
    assert.equal(row.fansDelta, null);
    assert.equal(row.changes.length, 6);
    assert.equal(row.ambiguous, true);
  }
});

test('empty history is distinct from malformed history', () => {
  assert.deepEqual(buildProducerHistoryModel([]), { rows: [], first: undefined, last: undefined, netChange: null });
  for (const input of [null, {}, [snapshot('invalid', 0)], [snapshot('2026-01-01T00:00:00Z', '0')]]) {
    assert.throws(() => buildProducerHistoryModel(input), TypeError);
  }
});

test('verified COPY samples include fan and profile changes in the same history', () => {
  const model = buildProducerHistoryModel(producerHistory);
  assert.equal(model.rows.length, 8);
  assert.equal(model.netChange, 13480);
  assert.equal(model.rows[0].fansDelta, 5012);
  assert.deepEqual(model.rows[6].changes.map(({ field }) => field), ['level', 'officialRole', 'officialTitle']);
});
