import { normalizeLanguage } from '../../../locales/languages.js';
import { useTranslation } from 'react-i18next';
import { Tag, Tooltip } from 'antd';
import { TrophyOutlined } from '@ant-design/icons';
import { VIDEO_VIEW_HONORS, getVideoViewHonor } from '../../../constants/video/viewHonors.js';
import { formatNumber } from '../../../utils/formatNumber.js';
import './VideoHonor.css';

/** Informational Tag: one highest honor, or nothing for missing/sub-threshold views. */
export default function VideoHonor({ views, honorId, interactive = true }) {
  const { i18n, t } = useTranslation();
  const honor = honorId ? VIDEO_VIEW_HONORS.find(item => item.id === honorId) : getVideoViewHonor(views);
  if (!honor) return null;
  const language = i18n.resolvedLanguage || i18n.language;
  const name = t(honor.zh);
  const threshold = formatNumber(honor.threshold, normalizeLanguage(language));
  const description = t("{{value0}}：累计播放量 ≥ {{value1}}，仅显示最高荣誉。", { value0: name, value1: threshold });
  const tag = <Tag className="ds-chip video-honor-tag" data-honor={honor.id} variant="filled" icon={<TrophyOutlined aria-hidden="true" />}
    tabIndex={interactive ? 0 : undefined} aria-label={interactive ? description : undefined}>{name}</Tag>;

  return <Tooltip title={description} trigger={interactive ? ['hover', 'focus', 'click'] : ['hover']}>{tag}</Tooltip>;
}

export function honorFilterOptions(t) {
  return [
    { value: 'all', label: t('不限') },
    { value: 'none', label: t('未达殿堂') },
    { value: 'hall', label: <VideoHonor honorId="hall" interactive={false} /> },
    { value: 'legend', label: <VideoHonor honorId="legend" interactive={false} /> },
    { value: 'myth', label: <VideoHonor honorId="myth" interactive={false} /> },
  ];
}
