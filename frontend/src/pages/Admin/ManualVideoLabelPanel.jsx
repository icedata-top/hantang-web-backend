import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, Button, Input, Spin, Tag } from 'antd';
import { ExportOutlined, ReloadOutlined, SaveOutlined, SearchOutlined } from '@ant-design/icons';
import VideoInfo from '../../components/custom/VideoInfo/VideoInfo.jsx';
import RelativeTime from '../../components/custom/RelativeTime/RelativeTime.jsx';
import { fetchManualVideoLabel, saveManualVideoLabel } from '../../services/Admin/videoLabeling.api.js';
import VideoLabelFields from './VideoLabelFields.jsx';
import { emptyManualLabels, manualLabelError, normalizeManualAid, validManualLabels } from './manualVideoLabelModel.js';

export default function ManualVideoLabelPanel({ onSaved }) {
  const { t } = useTranslation();
  const [input, setInput] = useState('');
  const [video, setVideo] = useState(null);
  const [draft, setDraft] = useState(emptyManualLabels);
  const [status, setStatus] = useState('idle');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const request = useRef({ sequence: 0, controller: null });
  useEffect(() => () => { request.current.sequence++; request.current.controller?.abort(); }, []);
  const aid = normalizeManualAid(input);

  function changeInput(value) {
    request.current.sequence++; request.current.controller?.abort();
    setInput(value); setVideo(null); setStatus('idle'); setError(''); setSaved(false);
  }
  async function lookup() {
    if (!aid || saving) return;
    request.current.controller?.abort();
    const sequence = ++request.current.sequence;
    const controller = new AbortController(); request.current.controller = controller;
    setStatus('loading'); setError(''); setSaved(false); setVideo(null);
    try {
      const data = await fetchManualVideoLabel(aid, { signal: controller.signal });
      if (sequence !== request.current.sequence) return;
      setVideo(data); setDraft(data.label?.output ?? emptyManualLabels()); setStatus('ready');
    } catch (failure) {
      if (sequence === request.current.sequence && !controller.signal.aborted) { setStatus('error'); setError(manualLabelError(failure)); }
    }
  }
  async function save() {
    if (!video || saving || !validManualLabels(draft)) return;
    const sequence = request.current.sequence;
    setSaving(true); setError(''); setSaved(false);
    try {
      const data = await saveManualVideoLabel(video.aid, draft, video.label?.version ?? null);
      if (sequence !== request.current.sequence) return;
      setVideo(data); setDraft(data.label.output); setSaved(true); onSaved?.();
    } catch (failure) {
      if (sequence === request.current.sequence) setError(manualLabelError(failure, true));
    } finally { if (sequence === request.current.sequence) setSaving(false); }
  }
  function edit(next) { setDraft(next); setSaved(false); }

  return <section className="ds-surface review-execution manual-label-panel" aria-labelledby="manual-label-title">
    <div className="review-execution-heading"><h2 id="manual-label-title">{t('manual.title')}</h2></div>
    <p className="review-help">{t('manual.lead')}</p>
    <form className="manual-label-search" onSubmit={(event) => { event.preventDefault(); lookup(); }}>
      <label htmlFor="manual-video-aid">aid</label>
      <Input id="manual-video-aid" className="ds-filter-control" variant="borderless" inputMode="numeric" autoComplete="off"
        value={input} onChange={(event) => changeInput(event.target.value)} disabled={saving} placeholder={t('manual.aidPlaceholder')}
        aria-invalid={Boolean(input.trim() && !aid)} aria-describedby={input.trim() && !aid ? 'manual-aid-error' : undefined} />
      <Button className="ds-button" data-variant="primary" htmlType="submit" icon={<SearchOutlined />} loading={status === 'loading'}
        disabled={!aid || saving || status === 'loading'}>{t('manual.lookup')}</Button>
    </form>
    {input.trim() && !aid && <p id="manual-aid-error" className="review-help" role="alert">{t('manual.invalidAid')}</p>}
    {error && <Alert className="ds-alert review-notice" data-variant="error" type="error" showIcon title={t(error)}
      action={<Button className="ds-button" data-variant="secondary" icon={<ReloadOutlined />} onClick={lookup} disabled={saving || !aid}>{t('manual.reload')}</Button>} />}
    {status === 'loading' && <div className="manual-label-loading" role="status"><Spin /><span>{t('manual.loading')}</span></div>}
    {video && <div className="manual-label-editor" aria-busy={saving}>
      <div className="manual-label-video">
        <VideoInfo aid={video.aid} initialTitle={video.title || `av${video.aid}`} linkToDetail className="review-video-title" />
        <div className="review-row-meta"><span>av{video.aid}</span>{video.bvid && <span>{video.bvid}</span>}
          <Tag className="ds-chip">{t(video.label ? `manual.source.${video.label.source}` : 'manual.unlabeled')}</Tag>
          {video.label?.version && <RelativeTime value={video.label.version} mode="absolute" />}
          <a className="ds-link" href={`https://www.bilibili.com/video/av${video.aid}`} target="_blank" rel="noopener noreferrer">{t('review.watch')} <ExportOutlined /></a>
        </div>
        {video.tag_new?.length > 0 && <div className="review-tags manual-label-tags">{video.tag_new.map((tag, index) => <Tag className="ds-chip" key={`${index}-${tag}`}>{tag}</Tag>)}</div>}
        {video.description && <details className="review-description"><summary>{t('review.description')}</summary><p>{video.description}</p></details>}
      </div>
      <VideoLabelFields value={draft} onChange={edit} disabled={saving} />
      {!validManualLabels(draft) && <p className="review-help">{t('manual.completeFields')}</p>}
      <div className="review-editor-actions manual-label-actions">
        <Button className="ds-button" data-variant="secondary" disabled={saving} onClick={() => { setDraft(video.label?.output ?? emptyManualLabels()); setSaved(false); setError(''); }}>{t('重置')}</Button>
        <Button className="ds-button" data-variant="primary" icon={<SaveOutlined />} loading={saving} disabled={saving || !validManualLabels(draft)} onClick={save}>{t('manual.save')}</Button>
      </div>
      <p className="review-help">{t('manual.saveHint')}</p>
      {saved && <p className="manual-label-saved" role="status">{t('manual.saved')}</p>}
    </div>}
  </section>;
}
