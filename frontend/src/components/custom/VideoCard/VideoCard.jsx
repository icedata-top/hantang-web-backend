import { normalizeLanguage } from '../../../locales/languages.js';
import { useState } from 'react';
import { Card, Tag, Tooltip } from 'antd';
import { LikeOutlined, PictureOutlined, PlayCircleOutlined, StarOutlined } from '@ant-design/icons';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import ProducerInfo from '../ProducerInfo/ProducerInfo.jsx';
import RelativeTime from '../RelativeTime/RelativeTime.jsx';
import VideoInfo from '../VideoInfo/VideoInfo.jsx';
import VideoHonor from '../VideoHonor/VideoHonor.jsx';
import { videoTypeLabel } from './videoCardData.js';
import { hasHangingOpeningPunctuation, normalizeVideoAid } from '../VideoInfo/videoInfo.js';
import { formatVideoText } from '../../../pages/video/videoDetailFormat.js';
import { formatNumber } from '../../../utils/formatNumber.js';
import { splitHighlightParts } from '../../../utils/highlightText.js';
import './VideoCard.css';

const METRICS = [
  ['view', '播放', 'Views', PlayCircleOutlined],
  ['favorite', '收藏', 'Favorites', StarOutlined],
  ['like', '点赞', 'Likes', LikeOutlined],
];

/** Shared song presentation from UniSeek. Uses supplied data; never fetches video metrics. */
export default function VideoCard({ video, keyword = '', showProducer = false, titlePreview = false, showHonor = false, showLike = true }) {
  const { i18n, t } = useTranslation();
  const language = i18n.resolvedLanguage || i18n.language;

  const [failedSrc, setFailedSrc] = useState(null);
  const aid = normalizeVideoAid(video.aid);
  const title = formatVideoText(video.title)?.trim() || (aid ? `av${aid}` : t("歌曲资料暂缺"));
  const href = aid ? `/videos/${aid}` : null;
  const src = /^https?:\/\//i.test(video.pic ?? '') ? video.pic.replace(/^http:\/\//i, 'https://') : null;
  const cover = src && failedSrc !== src
    ? <img src={src} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setFailedSrc(src)} />
    : <span className="video-card-cover-fallback" role="img" aria-label={t("封面暂缺")}><PictureOutlined aria-hidden="true" /></span>;
  const titleContent = splitHighlightParts(title, keyword).map((part, index) => part.hit
    ? <mark className="video-card-hit" key={index}>{part.text}</mark> : part.text);
  const titleClass = `video-card-title${hasHangingOpeningPunctuation(title) ? ' video-card-title--hanging' : ''}`;
  const typeLabel = videoTypeLabel(video.isSong);

  return <Card className="ds-surface video-card" variant="borderless">
    {href ? <Link className="video-card-cover video-card-link" to={href} aria-label={title}>{cover}</Link>
      : <div className="video-card-cover">{cover}</div>}
    <div className="video-card-top">
      <div className="video-card-tags">
        {typeLabel ? <Tag className={`video-card-type${typeLabel === '视频' ? ' video-card-type--video' : ''}`} variant="filled">{t(typeLabel)}</Tag> : null}
        {showHonor && <VideoHonor views={video.view} />}
      </div>
      {aid && <span className="video-card-id">av{aid}</span>}
    </div>
    <div className="video-card-title-wrap">
      {href && titlePreview ? <VideoInfo aid={aid} initialTitle={title} linkToDetail className="video-card-title-preview" />
        : href ? <Link className={`${titleClass} video-card-link`} to={href} title={title}>{titleContent}</Link>
        : <span className={titleClass}>{titleContent}</span>}
    </div>
    <div className="video-card-stats">
      {METRICS.filter(([key]) => (key !== 'like' || showLike) && (key === 'view' || Object.hasOwn(video, key))).map(([key, zh, en, Icon]) => {
        const value = Number.isFinite(video[key]) ? video[key] : null;
        const label = t(zh);
        const description = `${label}：${value == null ? t("暂缺") : formatNumber(value, 'comma')}${key === 'view' && video.recordDate ? t("；统计于 {{value0}}", { value0: video.recordDate }) : ''}`;
        return <Tooltip key={key} title={description} trigger={['hover', 'focus']}>
          <span className="video-card-stat" tabIndex={0} aria-label={description}><Icon aria-hidden="true" />
            <span>{value == null ? '—' : formatNumber(value, normalizeLanguage(language))}</span>
          </span>
        </Tooltip>;
      })}
    </div>
    {video.pubdate != null && <div className="video-card-published"><span>{t("投稿于")}</span><RelativeTime value={video.pubdate} /></div>}
    {showProducer && video.userId && <div className="video-card-producer"><ProducerInfo userId={video.userId} showAvatar /></div>}
  </Card>;
}
