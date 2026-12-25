import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Avatar, Button, Drawer, Empty, Spin } from 'antd';
import { ArrowRightOutlined, ReloadOutlined, UserOutlined } from '@ant-design/icons';
import { fetchProducerHistory } from '../../services/Producer/producer.api.js';
import { isMockEnv } from '../../config/runtimeEnv.js';
import { getLanguageSettings } from '../../locales/languages.js';
import { formatNumber } from '../../utils/formatNumber.js';
import { DsPagination } from '../../components/design-system/DataDisplay.jsx';
import { buildProducerHistoryModel } from './producerHistory.js';
import './ProducerHistoryDrawer.css';

const PAGE_SIZE = 20;
const FIELD_LABELS = { name: 'producer.history.name', face: 'producer.history.face', sign: 'producer.history.sign',
  level: 'producer.history.level', officialRole: 'producer.history.officialRole', officialTitle: '认证头衔' };

function HistoryAvatar({ value, label }) {
  const [failedSrc, setFailedSrc] = useState(null);
  const normalized = String(value).replace(/^\/\//, 'https://').replace(/^http:\/\//i, 'https://');
  const src = /^https:\/\//i.test(normalized) ? normalized : null;
  return <Avatar size={40} icon={<UserOutlined />} src={src && failedSrc !== src
    ? <img src={src} alt={label} referrerPolicy="no-referrer" loading="lazy" onError={() => setFailedSrc(src)} /> : undefined} />;
}

function HistoryValue({ field, value, t }) {
  if (value == null) return <span className="producer-history-missing">{t('producer.history.unknown')}</span>;
  if (value === '') return <span className="producer-history-missing">{t('producer.history.emptyValue')}</span>;
  if (field === 'face') {
    return <HistoryAvatar value={value} label={t(FIELD_LABELS.face)} />;
  }
  if (field === 'level') return `Lv.${value}`;
  if (field === 'officialRole' && value === -1) return t('producer.history.unverified');
  return String(value);
}

function SignedNumber({ value }) {
  return <span className="producer-history-delta" data-direction={value == null ? 'missing' : value > 0 ? 'up' : value < 0 ? 'down' : 'flat'}>
    {value == null ? '—' : `${value > 0 ? '+' : ''}${formatNumber(value, 'comma')}`}
  </span>;
}

function HistoryContent({ userId }) {
  const { i18n, t } = useTranslation();
  const [attempt, setAttempt] = useState(0);
  const [page, setPage] = useState(1);
  const [state, setState] = useState({ status: 'loading', model: null });
  const language = i18n.resolvedLanguage || i18n.language;
  const dateFormatter = useMemo(() => new Intl.DateTimeFormat(getLanguageSettings(language).lang, {
    timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
  }), [language]);
  const dateText = (value) => dateFormatter.format(new Date(value));

  useEffect(() => {
    const controller = new AbortController();
    setState({ status: 'loading', model: null });
    setPage(1);
    fetchProducerHistory(userId, { signal: controller.signal }).then((data) => {
      if (!controller.signal.aborted) setState({ status: 'ready', model: buildProducerHistoryModel(data.rows) });
    }).catch(() => {
      if (!controller.signal.aborted) setState({ status: 'error', model: null });
    });
    return () => controller.abort();
  }, [userId, attempt]);

  const { model } = state;
  const rows = model?.rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE) ?? [];
  function changePage(next) {
    setPage(next);
    document.getElementById('producer-history-records')?.scrollIntoView({ block: 'start' });
  }

  return <div className="producer-history-content" aria-busy={state.status === 'loading'}>
    <p className="producer-history-note">{t('producer.history.note')}</p>
    {isMockEnv() && <p className="producer-history-note">{t('producer.history.mock')}</p>}
    {state.status === 'loading' && <div className="producer-history-state" role="status"><Spin /><span>{t('producer.history.loading')}</span></div>}
    {state.status === 'error' && <div className="ds-alert producer-history-error" data-variant="error" role="alert">
      <span>{t('producer.history.error')}</span>
      <Button className="ds-button" data-variant="secondary" icon={<ReloadOutlined />} onClick={() => setAttempt((value) => value + 1)}>{t('重试')}</Button>
    </div>}
    {model && model.rows.length === 0 && <div className="producer-history-state"><Empty description={t('producer.history.noRecords')} /></div>}
    {model && model.rows.length > 0 && <>
      <div className="producer-history-summary">
        <div><span>{t('producer.history.firstFans')}</span><strong>{model.first.ambiguous || model.first.fans == null ? '—' : formatNumber(model.first.fans, 'comma')}</strong>
          <time dateTime={model.first.recordedAt}>{dateText(model.first.recordedAt)}</time></div>
        <div><span>{t('producer.history.lastFans')}</span><strong>{model.last.ambiguous || model.last.fans == null ? '—' : formatNumber(model.last.fans, 'comma')}</strong>
          <time dateTime={model.last.recordedAt}>{dateText(model.last.recordedAt)}</time></div>
        <div><span>{t('producer.history.netChange')}</span><strong><SignedNumber value={model.netChange} /></strong>
          <span>{t('producer.history.count', { count: model.rows.length })}</span></div>
      </div>
      <h3 id="producer-history-records" className="producer-history-heading">{t('producer.history.records')}</h3>
      <ol className="producer-history-records" aria-labelledby="producer-history-records">
        {rows.map((row) => <li key={row.id} className="producer-history-record">
          <div className="producer-history-record-heading">
            <time dateTime={row.recordedAt}>{dateText(row.recordedAt)}</time>
            {row.initial && <span className="ds-chip" data-variant="neutral">{t('producer.history.initial')}</span>}
          </div>
          <div className="producer-history-fans"><span>{t('粉丝')}</span>
            <strong>{row.fans == null ? '—' : formatNumber(row.fans, 'comma')}</strong>
            {!row.initial && !row.ambiguous && <span className="producer-history-comparison">{t('producer.history.vsPrevious')} <SignedNumber value={row.fansDelta} /></span>}
          </div>
          {row.ambiguous && <p className="producer-history-note">{t('producer.history.ambiguous')}</p>}
          {row.changes.length > 0 && <dl className="producer-history-changes">{row.changes.map(({ field, before, after, comparable }) => <div key={field} className="producer-history-change">
            <dt>{t(FIELD_LABELS[field])}</dt>
            <dd className={comparable ? 'producer-history-values' : 'producer-history-values producer-history-values--initial'}>
              {comparable && <><div className="producer-history-value producer-history-value--before"><span className="ds-sr-only">{t('producer.history.before')}</span><HistoryValue field={field} value={before} t={t} /></div>
                <ArrowRightOutlined className="producer-history-arrow" aria-label={t('producer.history.to')} /></>}
              <div className="producer-history-value"><span className="ds-sr-only">{t('producer.history.after')}</span><HistoryValue field={field} value={after} t={t} /></div>
            </dd>
          </div>)}</dl>}
        </li>)}
      </ol>
      <DsPagination current={page} pageSize={PAGE_SIZE} total={model.rows.length} onChange={changePage} label={t('producer.history.pagination')} />
    </>}
  </div>;
}

export default function ProducerHistoryDrawer({ userId, name, open, onClose }) {
  const { t } = useTranslation();
  return <Drawer id="producer-history-drawer" title={<div className="producer-history-title">
    <span>{t('producer.history.title', { name })}</span><span className="producer-history-uid">UID {userId}</span>
  </div>} open={open} onClose={onClose} size={800} rootClassName="producer-history-drawer">
    {open && <HistoryContent key={userId} userId={userId} />}
  </Drawer>;
}
