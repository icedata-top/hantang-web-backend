import { formatNumber } from '../../utils/formatNumber.js';

const BEIJING_OFFSET = 8 * 60 * 60 * 1000;

/** One metric's known values; missing ones are skipped rather than drawn as zero. */
export function getMinuteSeries(rows, key) {
  return (rows ?? []).flatMap((row) => (row.indicators?.[key] == null
    ? [] : [{ time: Date.parse(row.time), value: row.indicators[key] }]));
}

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const TICK_STEPS = [MINUTE, 5 * MINUTE, 15 * MINUTE, 30 * MINUTE, HOUR, 2 * HOUR, 4 * HOUR, 6 * HOUR, 12 * HOUR, DAY, 2 * DAY, 5 * DAY];

const pad = (value) => String(value).padStart(2, '0');
/** Takes Beijing wall-clock milliseconds, so the UTC getters read Beijing time in any browser. */
const dateText = (time) => `${pad(new Date(time).getUTCMonth() + 1)}-${pad(new Date(time).getUTCDate())}`;
const clockText = (time) => `${pad(new Date(time).getUTCHours())}:${pad(new Date(time).getUTCMinutes())}`;

export function buildVideoMinuteChartSpec(series, color, label) {
  const values = series.map(({ time, value }) => ({ time: time + BEIJING_OFFSET, value }));
  const first = values[0]?.time ?? 0;
  const last = values.at(-1)?.time ?? 0;
  // At most six intervals, starting on a round Beijing time.
  const step = TICK_STEPS.find((candidate) => (last - first) / candidate <= 6) ?? TICK_STEPS.at(-1);
  const tickText = (time) => {
    if (step >= DAY) return dateText(time);
    return last - first > DAY ? `${dateText(time)} ${clockText(time)}` : clockText(time);
  };
  return {
    type: 'line',
    background: 'transparent',
    data: [{ id: 'video-minutes', values }],
    xField: 'time',
    yField: 'value',
    color: [color],
    // A single record has no line to draw, so it needs its point.
    point: { visible: values.length === 1 },
    line: { style: { lineWidth: 1.5 } },
    tooltip: {
      visible: true,
      activeType: 'dimension',
      confine: true,
      dimension: {
        title: { value: (datum) => `${dateText(datum.time)} ${clockText(datum.time)}` },
        content: [{ key: label, value: (datum) => formatNumber(datum.value, 'comma') }],
      },
    },
    crosshair: { xField: { visible: true } },
    axes: [
      {
        orient: 'bottom', type: 'linear', zero: false, nice: false,
        min: Math.floor(first / step) * step, max: Math.ceil(last / step) * step,
        tick: { tickStep: step },
        label: { formatMethod: (value) => tickText(Number(value)) },
      },
      // The window's growth is small next to the total, so the axis must not start at zero.
      { orient: 'left', type: 'linear', zero: false, nice: true },
    ],
  };
}
