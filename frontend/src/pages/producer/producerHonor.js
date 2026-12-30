export const HONOR_SCOPE_OPTIONS = [
  { value: 'all', label: '全部投稿' },
  { value: 'virtualSong', label: 'search.scope.virtual_song' },
  { value: 'chineseVirtualSong', label: 'search.scope.chinese_virtual_song' },
];

export const HONOR_SLICES = [
  { key: 'below', label: '未达殿堂', color: '--text-disabled' },
  { key: 'hall', label: '殿堂', color: '--highlight-blue' },
  { key: 'legend', label: '传说', color: '--highlight-orange' },
  { key: 'myth', label: '神话', color: '--highlight-violet' },
];

export function hasAccountFunnel(info) {
  return [info?.collectedCount, info?.songCount, info?.virtualSongCount, info?.chineseVirtualSongCount]
    .every((value) => Number.isFinite(value));
}

export function honorScope(data, scope) {
  return data?.[scope] ?? null;
}

export function honorRows(scope) {
  if (!scope) return [];
  const known = Number(scope.known);
  return HONOR_SLICES.map((slice) => {
    const value = Number(scope[slice.key]) || 0;
    return {
      ...slice,
      value,
      rate: known > 0 ? value / known : null,
    };
  });
}

export function hasHonorChart(scope) {
  return ['hall', 'legend', 'myth'].some((key) => Number(scope?.[key]) > 0);
}

export function honorLegendRows(scope) {
  return honorRows(scope).filter((row) => row.value > 0);
}

export function buildProducerHonorChartSpec(rows, colors) {
  const values = rows.filter((row) => row.value > 0).map((row) => ({
    name: row.name,
    value: row.value,
    rateLabel: row.rateLabel,
  }));
  if (!values.length) return null;
  return {
    background: 'transparent',
    type: 'pie',
    data: [{ id: 'producer-honors', values }],
    categoryField: 'name',
    valueField: 'value',
    outerRadius: 0.82,
    innerRadius: 0.58,
    padAngle: 0.6,
    color: colors,
    pie: { style: { cornerRadius: 6 } },
    legends: { visible: false },
    tooltip: {
      visible: true,
      mark: {
        content: [{
          key: (datum) => datum.name,
          value: (datum) => `${datum.value} · ${datum.rateLabel}`,
        }],
      },
    },
    label: { visible: false },
  };
}
