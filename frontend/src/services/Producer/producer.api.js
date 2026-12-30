import { isMockEnv } from '../../config/runtimeEnv.js';
import { ApiError, getJson } from '../http/client.js';

export async function fetchProducerInfo(userId, options) {
  if (isMockEnv()) {
    const { producerInfo } = await import('./producer.mock.js');
    if (String(userId) !== producerInfo.userId) throw new ApiError(404, 'Producer not indexed');
    return producerInfo;
  }
  return getJson(`/producers/${encodeURIComponent(userId)}/info`, options);
}

export async function fetchProducerHonors(userId, options) {
  if (isMockEnv()) {
    const empty = { known: 0, missing: 0, below: 0, hall: 0, legend: 0, myth: 0 };
    const { producerInfo, producerVideos } = await import('./producer.mock.js');
    const missing = String(userId) === producerInfo.userId ? producerVideos.filter((row) => row.view == null || row.view < 0).length : 0;
    return { userId: String(userId), all: { ...empty, missing }, virtualSong: empty, chineseVirtualSong: empty };
  }
  return getJson(`/producers/${encodeURIComponent(userId)}/honors`, options);
}

export async function fetchProducerHistory(userId, options) {
  if (isMockEnv()) {
    const { producerInfo, producerHistory } = await import('./producer.mock.js');
    return { userId: String(userId), rows: String(userId) === producerInfo.userId ? producerHistory : [] };
  }
  return getJson(`/producers/${encodeURIComponent(userId)}/history`, options);
}

export async function fetchProducerVideos(userId, query, options) {
  if (isMockEnv()) {
    const { producerInfo, producerVideos } = await import('./producer.mock.js');
    const allRows = String(userId) === producerInfo.userId && query.role === 'uploader' ? producerVideos : [];
    const rows = [...allRows].sort((a, b) => {
      const left = a[query.sortBy];
      const right = b[query.sortBy];
      if (left == null || right == null) return left == null ? (right == null ? 0 : 1) : -1;
      return query.order === 'asc' ? left - right : right - left;
    });
    return { userId, ...query, total: rows.length, rows: rows.slice((query.page - 1) * query.pageSize, query.page * query.pageSize) };
  }
  const params = new URLSearchParams(Object.entries(query).map(([key, value]) => [key, String(value)]));
  return getJson(`/producers/${encodeURIComponent(userId)}/videos?${params}`, options);
}
