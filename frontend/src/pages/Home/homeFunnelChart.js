const FUNNEL_COLOR_VARS = [
  '--home-funnel-layer-1',
  '--home-funnel-layer-2',
  '--home-funnel-layer-3',
  '--home-funnel-layer-4',
];

export function readHomeFunnelTheme() {
  if (typeof document === 'undefined') {
    return { colors: [], stroke: '', hoverStroke: '', text: '', darkText: '', lightText: '' };
  }
  const styles = getComputedStyle(document.documentElement);
  const read = (name) => styles.getPropertyValue(name).trim();
  return {
    colors: FUNNEL_COLOR_VARS.map(read).filter(Boolean),
    stroke: read('--color-white'),
    hoverStroke: read('--theme-accent'),
    text: read('--text'),
    darkText: read('--color-black'),
    lightText: read('--color-white'),
  };
}

export function toHomeFunnelPlotValue(count) {
  const value = Number(count);
  if (!Number.isFinite(value) || value <= 0) return 0;
  return Math.sqrt(value);
}

/**
 * @param {{ name: string, value: number }[]} layers
 * @param {{ colors?: string[], stroke?: string, hoverStroke?: string, text?: string, darkText?: string, lightText?: string }} theme
 * @param {(count: number) => string} [formatCount]
 */
export function buildHomeFunnelChartSpec(layers, theme = {}, formatCount = String) {
  if (!layers?.length) return null;

  const values = layers.map((layer, index) => {
    const count = Number(layer.value);
    return {
      name: layer.name,
      count,
      value: toHomeFunnelPlotValue(count),
      countLabel: formatCount(count),
      labelFill: index < 2 ? theme.darkText : theme.lightText,
    };
  });

  const palette = theme.colors?.length
    ? Array.from({ length: values.length }, (_, index) => theme.colors[index % theme.colors.length])
    : undefined;
  const stroke = theme.stroke || undefined;
  const hoverStroke = theme.hoverStroke || undefined;

  return {
    background: 'transparent',
    type: 'funnel',
    maxSize: '75%',
    minSize: '10%',
    isTransform: true,
    shape: 'rect',
    data: [{ id: 'home-funnel', values }],
    categoryField: 'name',
    valueField: 'value',
    ...(palette ? { color: { type: 'ordinal', range: palette } } : {}),
    legends: { visible: false },
    tooltip: {
      visible: true,
      mark: {
        content: [
          {
            key: (datum) => datum.name,
            value: (datum) => datum.countLabel,
          },
        ],
      },
    },
    funnel: {
      style: {
        cornerRadius: 4,
        ...(stroke ? { stroke, lineWidth: 2 } : {}),
      },
      state: {
        hover: {
          ...(hoverStroke ? { stroke: hoverStroke } : {}),
          lineWidth: 1,
        },
      },
    },
    transform: {
      interactive: false,
      style: {
        ...(stroke ? { stroke, lineWidth: 2 } : {}),
      },
      state: {
        hover: {
          ...(hoverStroke ? { stroke: hoverStroke } : {}),
          lineWidth: 1,
        },
      },
    },
    label: {
      visible: true,
      style: {
        lineHeight: 16,
        limit: Infinity,
        fontSize: 11,
        fill: (datum) => datum.labelFill || theme.text,
        text: (datum) => [`${datum.name}`, `${datum.countLabel}`],
      },
    },
    outerLabel: { visible: false },
    transformLabel: { visible: false },
  };
}
