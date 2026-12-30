import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Segmented, Spin, Tooltip } from 'antd';
import { QuestionCircleOutlined, ReloadOutlined } from '@ant-design/icons';
import HomeFunnelChart from '../Home/HomeFunnelChart.jsx';
import ProducerHonorChart from './ProducerHonorChart.jsx';
import { fetchProducerHonors } from '../../services/Producer/producer.api.js';
import { hasAccountFunnel, hasHonorChart, HONOR_SCOPE_OPTIONS, honorScope } from './producerHonor.js';

export default function ProducerStructure({ userId, info, infoStatus }) {
  const { t } = useTranslation();
  const [scope, setScope] = useState('all');
  const [attempt, setAttempt] = useState(0);
  const [honors, setHonors] = useState({ status: 'loading', data: null });
  const showFunnel = infoStatus === 'ready' && hasAccountFunnel(info);

  useEffect(() => {
    const controller = new AbortController();
    setHonors({ status: 'loading', data: null });
    fetchProducerHonors(userId, { signal: controller.signal }).then(
      (data) => { if (!controller.signal.aborted) setHonors({ status: 'ready', data }); },
      () => { if (!controller.signal.aborted) setHonors({ status: 'error', data: null }); },
    );
    return () => controller.abort();
  }, [userId, attempt]);

  const funnelLayers = showFunnel ? [
    { name: t("投稿数"), value: info.collectedCount },
    { name: t("歌曲数"), value: info.songCount },
    { name: t("虚拟歌手歌曲数"), value: info.virtualSongCount },
    { name: t("虚拟歌手中文曲数"), value: info.chineseVirtualSongCount },
  ] : null;
  const selected = honorScope(honors.data, scope);
  const showHonorChart = honors.status === 'ready' && hasHonorChart(selected);
  const showHonorPanel = honors.status !== 'ready'
    || showHonorChart
    || HONOR_SCOPE_OPTIONS.some((option) => hasHonorChart(honorScope(honors.data, option.value)));
  const helpLines = [
    showFunnel ? t("producer.funnel.note") : null,
    t("producer.honor.note"),
    Number(selected?.missing) > 0 ? t("producer.honor.missing", { value0: selected.missing }) : null,
  ].filter(Boolean);

  if (infoStatus !== 'loading' && !showFunnel && honors.status === 'ready' && !showHonorPanel) return null;

  return (
    <section className="ds-surface producer-detail-structure" aria-labelledby="producer-detail-structure-title">
      <div className="producer-structure-heading">
        <h2 id="producer-detail-structure-title">{t("整体")}</h2>
        <Tooltip
          trigger={['hover', 'focus', 'click']}
          title={<div className="producer-structure-help">{helpLines.map((line) => <p key={line}>{line}</p>)}</div>}
        >
          <Button className="ds-text-button producer-structure-info-trigger" type="text" icon={<QuestionCircleOutlined aria-hidden="true" />} aria-label={t("收录与统计说明")} />
        </Tooltip>
        {showHonorPanel ? (
          <Segmented
            className="ds-segmented producer-structure-scope"
            aria-label={t("producer.honor.scope")}
            value={scope}
            onChange={setScope}
            options={HONOR_SCOPE_OPTIONS.map((option) => ({ value: option.value, label: t(option.label) }))}
          />
        ) : null}
      </div>
      <div className={`producer-structure-grid${showFunnel && showHonorPanel ? '' : ' producer-structure-grid--single'}`}>
        {showFunnel ? (
          <div className="producer-structure-funnel">
            <HomeFunnelChart
              layers={funnelLayers}
              ariaLabel={t("该账号第一作者投稿漏斗")}
              scale="linear"
              showScaleNote={false}
              showLayers={false}
            />
          </div>
        ) : null}
        {showHonorPanel ? (
          <div className="producer-structure-honor">
            {honors.status === 'loading' ? (
              <div className="producer-videos-state" role="status"><Spin /><span>{t("producer.honor.loading")}</span></div>
            ) : honors.status === 'error' ? (
              <div className="ds-alert producer-detail-error" data-variant="error" role="alert">
                <span>{t("producer.honor.error")}</span>
                <Button className="ds-button" data-variant="secondary" icon={<ReloadOutlined />} onClick={() => setAttempt((value) => value + 1)}>{t("重试")}</Button>
              </div>
            ) : showHonorChart ? (
              <ProducerHonorChart scope={selected} />
            ) : null}
          </div>
        ) : null}
      </div>
    </section>
  );
}
