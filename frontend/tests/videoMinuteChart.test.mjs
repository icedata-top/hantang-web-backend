import assert from 'node:assert/strict';
import test from 'node:test';
import { buildVideoMinuteChartSpec, getMinuteSeries } from '../src/pages/video/videoMinuteChart.js';

const row = (time, view) => ({ time, indicators: { view } });

test('missing minute values are skipped rather than drawn as zero', () => {
  assert.deepEqual(getMinuteSeries([row('2027-01-01T00:00:00Z', null), row('2027-01-01T00:01:00Z', 5)], 'view'),
    [{ time: Date.parse('2027-01-01T00:01:00Z'), value: 5 }]);
});

test('the time axis is in Beijing time with round ticks, whatever the browser timezone', () => {
  const series = getMinuteSeries([row('2026-12-31T18:07:00Z', 1), row('2027-01-01T18:05:00Z', 2)], 'view');
  const [xAxis] = buildVideoMinuteChartSpec(series, '#000', 'Views').axes;
  assert.equal(xAxis.tick.tickStep, 4 * 60 * 60 * 1000);
  assert.equal(xAxis.label.formatMethod(xAxis.min), '00:00');
  assert.equal(xAxis.label.formatMethod(xAxis.min + xAxis.tick.tickStep), '04:00');
});
