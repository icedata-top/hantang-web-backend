import assert from 'node:assert/strict';
import test from 'node:test';
import { mapHomeDataToStats } from '../src/services/Home/homeStats.js';
import { buildHomeFunnelChartSpec, toHomeFunnelPlotValue } from '../src/pages/Home/homeFunnelChart.js';

test('homepage stats keep default chinese scopes and attach both funnels', () => {
  const stats = mapHomeDataToStats({
    videoCount: 46921,
    singerCount: 12,
    userCount: 804,
    spanDays: 810,
    videoFunnel: {
      collectedCount: 8330913,
      songCount: 114063,
      virtualSongCount: 88554,
      chineseVirtualSongCount: 46921,
    },
    creatorFunnel: {
      admUserCount: 56061,
      displayableUserCount: 28223,
      virtualCreatorCount: 1333,
      chineseCreatorCount: 804,
    },
  });

  assert.equal(stats[0].value, 46921);
  assert.deepEqual(stats[0].funnel.map((layer) => layer.value), [8330913, 114063, 88554, 46921]);
  assert.equal(stats[2].value, 804);
  assert.deepEqual(stats[2].funnel.map((layer) => layer.value), [56061, 28223, 1333, 804]);
  assert.equal(stats[1].funnel, undefined);
});

test('funnel chart spec uses rectangular style, square-root widths, and theme gradient', () => {
  const spec = buildHomeFunnelChartSpec(
    [
      { name: '投稿数', value: 8330913 },
      { name: '歌曲数', value: 114063 },
      { name: '虚拟歌手歌曲数', value: 88554 },
      { name: '虚拟歌手中文曲数', value: 46921 },
    ],
    {
      colors: ['layer-1', 'layer-2', 'layer-3', 'layer-4'],
      stroke: 'stroke',
      hoverStroke: 'hover',
      text: 'text',
      darkText: 'dark',
      lightText: 'light',
    },
    (count) => String(count),
  );

  assert.equal(spec.type, 'funnel');
  assert.equal(spec.shape, 'rect');
  assert.equal(spec.isTransform, true);
  assert.equal(spec.maxSize, '75%');
  assert.equal(spec.minSize, '10%');
  assert.deepEqual(spec.data[0].values.map((layer) => layer.name), [
    '投稿数', '歌曲数', '虚拟歌手歌曲数', '虚拟歌手中文曲数',
  ]);
  assert.deepEqual(spec.color.range, ['layer-1', 'layer-2', 'layer-3', 'layer-4']);
  assert.equal(spec.data[0].values[0].count, 8330913);
  assert.equal(spec.data[0].values[0].value, toHomeFunnelPlotValue(8330913));
  assert.ok(spec.data[0].values[0].value < 8330913);
  assert.ok(spec.data[0].values[1].value > spec.data[0].values[3].value);
  assert.equal(spec.data[0].values[1].value, Math.sqrt(114063));
  assert.equal(spec.legends.visible, false);
  assert.equal(spec.outerLabel.visible, false);
  assert.equal(spec.transformLabel.visible, false);
  assert.equal(spec.transform.interactive, false);
});

test('detail funnel can use linear widths without changing homepage defaults', () => {
  const spec = buildHomeFunnelChartSpec(
    [
      { name: '投稿数', value: 45 },
      { name: '歌曲数', value: 17 },
      { name: '虚拟歌手歌曲数', value: 17 },
      { name: '虚拟歌手中文曲数', value: 17 },
    ],
    { colors: ['a', 'b', 'c', 'd'] },
    String,
    { scale: 'linear', minSize: '4%' },
  );
  assert.equal(spec.minSize, '4%');
  assert.deepEqual(spec.data[0].values.map((layer) => layer.value), [45, 17, 17, 17]);
});
