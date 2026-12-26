import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from 'antd';
import VChart from '@visactor/vchart';
import { useDocThemeDark } from '../../hooks/useDocThemeDark.js';
import { formatNumber } from '../../utils/formatNumber.js';
import { buildHomeFunnelChartSpec, readHomeFunnelTheme } from './homeFunnelChart.js';

export default function HomeFunnelChart({ layers, ariaLabel, scale = 'sqrt', showScaleNote = true, showLayers = true }) {
  const { i18n, t } = useTranslation();
  const language = i18n.resolvedLanguage || i18n.language;
  const isDark = useDocThemeDark();
  const hostRef = useRef(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const spec = useMemo(
    () => buildHomeFunnelChartSpec(
      layers,
      readHomeFunnelTheme(),
      (count) => formatNumber(count, 'comma'),
      { scale, minSize: scale === 'linear' ? '4%' : '10%' },
    ),
    [layers, isDark, scale],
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

  if (!layers?.length) {
    return <p className="home-funnel-empty">{t("暂无漏斗数据")}</p>;
  }

  return (
    <div className="home-funnel">
      <div className="home-funnel-chart-stage">
        <div
          ref={hostRef}
          className="home-funnel-chart"
          role="img"
          aria-label={ariaLabel}
        />
        {failed ? (
          <div className="home-funnel-chart-failure" role="alert">
            <span>{t("图表绘制失败，请重试。")}</span>
            <Button onClick={() => setAttempt((value) => value + 1)}>{t("重试")}</Button>
          </div>
        ) : null}
      </div>
      {showScaleNote ? <p className="home-funnel-scale-note">{t("home.funnelSqrtScale")}</p> : null}
      {showLayers ? (
        <ol className="home-funnel-layers">
          {layers.map((layer) => (
            <li key={layer.name}>
              <span>{layer.name}</span>
              <strong>{formatNumber(layer.value, 'comma')}</strong>
            </li>
          ))}
        </ol>
      ) : null}
    </div>
  );
}
