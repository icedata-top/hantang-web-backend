import { DEFAULT_CREATOR_SCOPE, normalizeCreatorScope } from '../../services/UniSeek/uniseekScope.js';

export { DEFAULT_CREATOR_SCOPE };
export const PRODUCER_LIST_DEFAULTS = Object.freeze({
  minFans: null, minVideos: null, minSongCount: null, minVirtualSongCount: null, minChineseVirtualSongCount: null,
  creatorScope: DEFAULT_CREATOR_SCOPE, sortBy: 'fans', order: 'desc', page: 1, pageSize: 20,
});

/** Bucket floors chosen from current displayable-account distributions; URL still accepts any valid integer. */
export const PRODUCER_LIST_FILTER_BUCKETS = Object.freeze({
  minFans: Object.freeze([1000, 10000, 100000, 1000000]),
  minVideos: Object.freeze([10, 20, 50, 100, 200]),
  minSongCount: Object.freeze([3, 10, 20, 50, 100]),
  minVirtualSongCount: Object.freeze([3, 10, 20, 50, 100]),
  minChineseVirtualSongCount: Object.freeze([3, 10, 20, 50, 100]),
});

export const PRODUCER_LIST_SORTS = Object.freeze([
  'fans', 'videoCount', 'songCount', 'virtualSongCount', 'chineseVirtualSongCount', 'userId',
]);

const integer = (raw, min, max, fallback) => /^(0|[1-9]\d*)$/.test(raw ?? '') && Number(raw) >= min && Number(raw) <= max ? Number(raw) : fallback;

export function parseProducerListQuery(params) {
  return {
    minFans: integer(params.get('minFans'), 0, Number.MAX_SAFE_INTEGER, null),
    minVideos: integer(params.get('minVideos'), 0, 2147483647, null),
    minSongCount: integer(params.get('minSongCount'), 0, 2147483647, null),
    minVirtualSongCount: integer(params.get('minVirtualSongCount'), 0, 2147483647, null),
    minChineseVirtualSongCount: integer(params.get('minChineseVirtualSongCount'), 0, 2147483647, null),
    creatorScope: normalizeCreatorScope(params.get('creatorScope')),
    sortBy: PRODUCER_LIST_SORTS.includes(params.get('sortBy')) ? params.get('sortBy') : 'fans',
    order: params.get('order') === 'asc' ? 'asc' : 'desc',
    page: integer(params.get('page'), 1, 2147483647, 1),
    pageSize: integer(params.get('pageSize'), 1, 100, 20),
  };
}

export function producerListParams(query) {
  return new URLSearchParams(Object.entries(query).filter(([key, value]) => Object.hasOwn(PRODUCER_LIST_DEFAULTS, key) && value != null && value !== ''));
}

export function producerFilterSelectValue(value) {
  return value == null ? '' : value;
}

export function producerFilterSelectOptions(buckets, current, t, format) {
  const values = current != null && !buckets.includes(current) ? [...buckets, current].sort((a, b) => a - b) : buckets;
  return [{ value: '', label: t('不限') }, ...values.map(value => ({ value, label: t('至少 {{value0}}', { value0: format(value) }) }))];
}
