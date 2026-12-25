import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { Radio, Select } from 'antd';
import { changeReviewLanguages, COMMON_LANGUAGES, SONG_VALUES, VOICE_VALUES } from './videoReviewModel.js';

/** Shared v1 judgments and language normalization for single-video review. */
export default function VideoLabelFields({ value, onChange, disabled = false }) {
  const { t } = useTranslation();
  const id = useId();
  const update = (key, next) => onChange({ ...value, [key]: next });
  const options = (values) => values.map((item) => ({ value: item, label: t(`review.value.${item}`) }));
  const languages = [...new Set([...COMMON_LANGUAGES, ...value.languages])];
  return <div className="manual-label-fields">
    <fieldset className="review-field"><legend id={`${id}-song`}>{t('review.song')}</legend>
      <Radio.Group value={value.is_song} options={options(SONG_VALUES)} disabled={disabled}
        aria-labelledby={`${id}-song`} onChange={(next) => update('is_song', next)} />
      <p className="review-help">{t('review.songHint')}</p>
    </fieldset>
    <fieldset className="review-field"><legend id={`${id}-voice`}>{t('review.voice')}</legend>
      <Radio.Group value={value.is_virtual_singer} options={options(VOICE_VALUES)} disabled={disabled}
        aria-labelledby={`${id}-voice`} onChange={(next) => update('is_virtual_singer', next)} />
      <p className="review-help">{t('review.voiceHint')}</p>
    </fieldset>
    <div className="review-field"><label htmlFor={`${id}-languages`}>{t('review.languages')}</label>
      <Select id={`${id}-languages`} className="ds-filter-control review-languages" variant="borderless" mode="tags"
        value={value.languages} disabled={disabled} optionFilterProp="label"
        options={languages.map((item) => ({ value: item, label: t(`review.language.${item}`, { defaultValue: item }) }))}
        onChange={(next) => update('languages', changeReviewLanguages(value.languages, next))} />
      <p className="review-help">{t('review.languageHint')}</p>
    </div>
  </div>;
}
