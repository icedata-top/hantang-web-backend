import { useEffect, useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { Button, Input, Popover, Spin, Statistic, Tooltip, message } from 'antd';
import { QuestionCircleOutlined } from '@ant-design/icons';
import { useMeshParallax } from '../../hooks/useMeshParallax.js';
import { ApiError } from '../../services/http/client.js';
import vocalCatalog from '../../constants/vocal/vocal-frontend-info.json';
import { fetchHomeOverview, mapHomeDataToStats } from '../../services/Home/home.api.js';
import HomeFunnelChart from './HomeFunnelChart.jsx';
import './index.css';

/** 收录歌手以本地角色目录为准。接口与 MOCK 的 singerCount 是固定占位，不用于展示。 */
const indexedVocalCount = vocalCatalog.vocal_list.length;

const { Search } = Input;

/** 可跳转的统计项 → 路由与按钮文案（记录跨度除外） */
const STAT_LINKS = {
  songs: { path: '/videos', labelZh: '查看歌曲', labelEn: 'View songs' },
  artists: { path: '/vocals', labelZh: '查看歌手', labelEn: 'View vocals' },
  creators: { path: '/producers', labelZh: '查看创作者', labelEn: 'View producers' },
};

function StatHint({ title, hint, t }) {
  return (
    <Tooltip
      classNames={{ root: 'home-collection-tooltip' }}
      trigger={['hover', 'focus', 'click']}
      title={hint}
    >
      <Button
        className="ds-text-button home-collection-info-trigger"
        type="text"
        icon={<QuestionCircleOutlined aria-hidden="true" />}
        aria-label={t("{{value0}}说明", { value0: title })}
      />
    </Tooltip>
  );
}

function StatItem({ item, localized, link, hint, t }) {
  const [funnelOpen, setFunnelOpen] = useState(false);
  const funnelLayers = item.funnel?.map((layer) => ({
    name: t(layer.label),
    value: layer.value,
  }));
  const hasFunnel = Boolean(funnelLayers?.length);
  const valueNode = (
    <div
      className={hasFunnel ? 'home-stat-value home-stat-value--funnel' : 'home-stat-value'}
      tabIndex={hasFunnel ? 0 : undefined}
      aria-label={hasFunnel ? t("查看{{value0}}收录漏斗", { value0: localized.title }) : undefined}
    >
      <Statistic
        value={item.value}
        suffix={localized.suffix}
        valueStyle={{ color: 'var(--text)' }}
      />
    </div>
  );

  return (
    <div className={`home-stat-item${link ? ' home-stat-item--interactive' : ''}`}>
      <div className="home-stat-heading">
        <span className="home-stat-title">{localized.title}</span>
        {hint ? <StatHint title={localized.title} hint={hint} t={t} /> : null}
      </div>
      {hasFunnel ? (
        <Popover
          trigger={['hover', 'focus', 'click']}
          open={funnelOpen}
          onOpenChange={setFunnelOpen}
          destroyOnHidden
          placement="bottom"
          content={(
            <HomeFunnelChart
              layers={funnelLayers}
              ariaLabel={t("{{value0}}收录漏斗", { value0: localized.title })}
            />
          )}
        >
          {valueNode}
        </Popover>
      ) : valueNode}
      {link ? (
        <Link to={link.path} className="home-stat-action">
          {t(link.labelZh)}
        </Link>
      ) : null}
    </div>
  );
}

export default function Home() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [stats, setStats] = useState([]);
  const [loading, setLoading] = useState(true);

  useMeshParallax(true);

  useEffect(() => {
    let cancelled = false;

    setLoading(true);
    fetchHomeOverview()
      .then((data) => {
        if (cancelled) return;
        setStats(data ? mapHomeDataToStats({ ...data, singerCount: indexedVocalCount }) : []);
      })
      .catch((err) => {
        if (cancelled) return;
        setStats([]);
        if (err instanceof ApiError) {
          message.error(`[${err.code}] ${err.message}`);
          return;
        }
        message.error(err?.message || '请求失败');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const handleSearch = (rawValue) => {
    const keyword = (rawValue ?? '').trim();
    if (!keyword) return;
    navigate(`/uniseek?keyword=${encodeURIComponent(keyword)}`);
  };

  return (
    <div className="home-page">
      <section className="home-hero">
        <img
          className="home-logo"
          src="/png/icedata_logo_512x.png"
          alt={t("冰数据")}
        />

        <div className="home-search">
          <Search
            placeholder={t("搜索一首歌，一位虚拟歌手，或一位创作者")}
            enterButton={t("搜索")}
            size="large"
            className="home-search-input"
            onSearch={handleSearch}
          />
        </div>
      </section>

      <section className="home-stats-scroll" aria-label={t("数据概览")}>
        <Spin spinning={loading}>
          <div className="home-stats-row">
            {stats.map((item) => {
              const localized = {
                songs: { title: t("收录歌曲"), suffix: t("首") },
                artists: { title: t("收录歌手"), suffix: t("位") },
                creators: { title: t("收录创作者"), suffix: t("位") },
                spanDays: { title: t("记录跨度"), suffix: t("日") },
              }[item.key] ?? { title: item.title, suffix: item.suffix };
              const link = STAT_LINKS[item.key];
              const hint = {
                songs: <Trans i18nKey="home.songsNote" components={{ song: <Link className="ds-link" to="/about/songs" /> }} />,
                creators: <Trans i18nKey="home.creatorsNote" components={{ creator: <Link className="ds-link" to="/about/creators" /> }} />,
              }[item.key];

              return (
                <StatItem
                  key={item.key}
                  item={item}
                  localized={localized}
                  link={link}
                  hint={hint}
                  t={t}
                />
              );
            })}
          </div>
        </Spin>
      </section>

      <footer className="home-footer">
        <a
          href="https://beian.miit.gov.cn/"
          target="_blank"
          rel="noreferrer"
          className="home-footer-link"
        >
          苏ICP备2022012035
        </a>
        <span className="home-footer-sep">｜</span>
        <span className="home-footer-text">{t("Copyright 2026")}</span>
        <span className="home-footer-sep">｜</span>
        <Link to="/about" className="home-footer-link">
          {t("关于冰数据")}
        </Link>
      </footer>
    </div>
  );
}
