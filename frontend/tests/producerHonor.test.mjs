import assert from 'node:assert/strict';
import test from 'node:test';
import { hasAccountFunnel, hasHonorChart, honorLegendRows, honorRows, buildProducerHonorChartSpec } from '../src/pages/producer/producerHonor.js';

test('funnel stays hidden until all four account counts are present', () => {
  assert.equal(hasAccountFunnel({ collectedCount: 8, songCount: 4, virtualSongCount: 3, chineseVirtualSongCount: 2 }), true);
  assert.equal(hasAccountFunnel({ collectedCount: 0, songCount: 0, virtualSongCount: 0, chineseVirtualSongCount: 0 }), true);
  assert.equal(hasAccountFunnel({ collectedCount: null, songCount: null, virtualSongCount: null, chineseVirtualSongCount: null }), false);
  assert.equal(hasAccountFunnel({}), false);
});

test('honor rates use known views as the denominator and keep missing views outside the chart', () => {
  const rows = honorRows({ known: 10, missing: 2, below: 6, hall: 3, legend: 1, myth: 0 });
  assert.deepEqual(rows.map((row) => row.value), [6, 3, 1, 0]);
  assert.equal(rows[1].rate, 0.3);
  assert.equal(honorRows({ known: 0, missing: 4, below: 0, hall: 0, legend: 0, myth: 0 })[0].rate, null);
  const spec = buildProducerHonorChartSpec(
    rows.filter((row) => row.value > 0).map((row) => ({ ...row, name: row.label, rateLabel: 'x' })),
    ['a', 'b', 'c'],
  );
  assert.equal(spec.type, 'pie');
  assert.deepEqual(spec.data[0].values.map((row) => row.name), ['未达殿堂', '殿堂', '传说']);
});

test('honor chart and legend omit empty tiers and hide when no hall songs exist', () => {
  assert.equal(hasHonorChart({ hall: 0, legend: 0, myth: 0, below: 8 }), false);
  assert.equal(hasHonorChart({ hall: 1, legend: 0, myth: 0 }), true);
  assert.deepEqual(honorLegendRows({ known: 10, below: 6, hall: 3, legend: 1, myth: 0 }).map((row) => row.key), ['below', 'hall', 'legend']);
});
