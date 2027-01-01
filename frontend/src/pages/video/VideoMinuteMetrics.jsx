import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Segmented, Select, Spin } from 'antd';
import { ReloadOutlined, WarningOutlined } from '@ant-design/icons';
import { fetchVideoMinuteMetrics } from '../../services/Video/video.api.js';
import { VIDEO_METRICS } from '../../constants/video/metrics.js';
import { formatNumber } from '../../utils/formatNumber.js';
import VideoMetricsChart from './VideoMetricsChart.jsx';
import { buildVideoMinuteChartSpec, getMinuteSeries } from './videoMinuteChart.js';
import './VideoMetricsHistory.css';

const RANGES = [[24, '24 小时'], [72, '3 天'], [168, '7 天'], [720, '30 天']];

export function VideoMinuteMetricsView({ hours, onHoursChange, state, onRetry }) {
  const { t } = useTranslation();
  const [metric, setMetric] = useState('view');
  const index = VIDEO_METRICS.findIndex(({ key }) => key === metric);
  const label = t(VIDEO_METRICS[index].label);
  const series = useMemo(() => getMinuteSeries(state.data?.rows, metric), [state.data, metric]);
  const buildSpec = useCallback(
    (colors) => buildVideoMinuteChartSpec(series, colors[index], label),
    [series, index, label],
  );
  const growth = series.length > 1 ? series.at(-1).value - series[0].value : null;
  const loading = state.status === 'loading';

  return <section className="ds-surface video-history-panel" aria-labelledby="video-minutes-title" aria-busy={loading}>
    <div className="video-history-heading">
      <h2 id="video-minutes-title">{t('分钟走势')}</h2>
      <Segmented className="ds-segmented" value={hours} onChange={onHoursChange} aria-label={t('时间范围')}
        options={RANGES.map(([value, text]) => ({ value, label: t(text) }))} />
    </div>
    <div className="video-history-range">
      <label id="video-minutes-metric-label">{t('指标')}</label>
      <Select className="ds-filter-control" variant="borderless" value={metric} onChange={setMetric}
        popupMatchSelectWidth={false} aria-labelledby="video-minutes-metric-label"
        options={VIDEO_METRICS.map(({ key, label: text }) => ({ value: key, label: t(text) }))} />
    </div>
    <p className="video-history-caption">{t('按分钟采集的累计值，时间为北京时间；跨度越长，点之间的间隔越大。')}</p>
    {loading && <div className="video-history-state" role="status"><Spin /><span>{t('正在加载分钟数据…')}</span></div>}
    {state.status === 'error' && <div className="ds-alert video-history-notice" data-variant="error" role="alert">
      <WarningOutlined /><span>{t('分钟数据加载失败，请重试。')}</span>
      <Button icon={<ReloadOutlined />} onClick={onRetry}>{t('重试')}</Button>
    </div>}
    {state.status === 'ready' && (series.length === 0
      ? <div className="video-history-state" role="status">{t('这段时间没有分钟记录。')}</div>
      : <>
        {growth != null && <p className="video-history-summary" role="status">
          {t('记录内增长')} <strong>{formatNumber(growth, 'comma')}</strong>
        </p>}
        <VideoMetricsChart buildSpec={buildSpec} ariaLabel={t('{{value0}}分钟走势折线图', { value0: label })} />
      </>)}
  </section>;
}

export default function VideoMinuteMetrics({ aid }) {
  const [hours, setHours] = useState(24);
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState({ key: null, status: 'loading', data: null });
  const requestKey = JSON.stringify([aid, hours, attempt]);

  useEffect(() => {
    const controller = new AbortController();
    setState({ key: requestKey, status: 'loading', data: null });
    fetchVideoMinuteMetrics(aid, hours, { signal: controller.signal }).then(
      (data) => { if (!controller.signal.aborted) setState({ key: requestKey, status: 'ready', data }); },
      () => { if (!controller.signal.aborted) setState({ key: requestKey, status: 'error', data: null }); },
    );
    return () => controller.abort();
  }, [aid, hours, attempt, requestKey]);

  return <VideoMinuteMetricsView hours={hours} onHoursChange={setHours}
    state={state.key === requestKey ? state : { status: 'loading', data: null }}
    onRetry={() => setAttempt((value) => value + 1)} />;
}
