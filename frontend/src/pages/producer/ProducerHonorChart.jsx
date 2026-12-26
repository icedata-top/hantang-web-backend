import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from 'antd';
import VChart from '@visactor/vchart';
import { useDocThemeDark } from '../../hooks/useDocThemeDark.js';
import VideoHonor from '../../components/custom/VideoHonor/VideoHonor.jsx';
import { formatNumber } from '../../utils/formatNumber.js';
import { buildProducerHonorChartSpec, hasHonorChart, honorLegendRows } from './producerHonor.js';

function readHonorColors(rows) {
  if (typeof document === 'undefined') return [];
  const styles = getComputedStyle(document.documentElement);
  return rows.map((row) => styles.getPropertyValue(row.color).trim()).filter(Boolean);
}

export default function ProducerHonorChart({ scope }) {
  const { i18n, t } = useTranslation();
  const language = i18n.resolvedLanguage || i18n.language;
  const isDark = useDocThemeDark();
  const hostRef = useRef(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const rows = useMemo(() => honorLegendRows(scope).map((row) => ({
    ...row,
    name: t(row.label),
    rateLabel: row.rate == null ? '—' : `${(row.rate * 100).toFixed(1)}%`,
  })), [scope, t, language]);
  const spec = useMemo(
    () => buildProducerHonorChartSpec(rows, readHonorColors(rows)),
    [rows, isDark],
  );

  useEffect(() => {
    const host = hostRef.current;
    if (!host || !spec) return undefined;
    let active = true;
    setFailed(false);
    const chart = new VChart(spec, { dom: host, theme: isDark ? 'dark' : 'light' });
    chart.renderAsync().catch(() => { if (active) setFailed(true); });
    let frame;
    const resize = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const { width, height } = host.getBoundingClientRect();
        if (active && width > 0 && height > 0) chart.resize(width, height);
      });
    };
    const observer = new ResizeObserver(resize);
    observer.observe(host);
    resize();
    return () => {
      active = false;
      observer.disconnect();
      cancelAnimationFrame(frame);
      chart.release();
    };
  }, [spec, isDark, language, attempt]);

  if (!hasHonorChart(scope)) return null;

  return (
    <div className="producer-honor">
      <div className="producer-honor-chart-stage">
        <div ref={hostRef} className="producer-honor-chart" role="img" aria-label={t("producer.honor.chart")} />
        {failed ? (
          <div className="producer-honor-chart-failure" role="alert">
            <span>{t("图表绘制失败，请重试。")}</span>
            <Button onClick={() => setAttempt((value) => value + 1)}>{t("重试")}</Button>
          </div>
        ) : null}
      </div>
      <ul className="producer-honor-legend">
        {rows.map((row) => (
          <li key={row.key}>
            {row.key === 'below' ? (
              <span className="ds-chip" data-variant="neutral">{row.name}</span>
            ) : (
              <VideoHonor honorId={row.key} interactive={false} />
            )}
            <strong>{formatNumber(row.value, 'comma')}</strong>
            <span>{row.rateLabel}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
