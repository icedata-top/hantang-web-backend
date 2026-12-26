import { isMockEnv } from '../../config/runtimeEnv.js';
import { getJson } from '../http/client.js';
import { producerListParams } from '../../pages/producer/producerListQuery.js';

export async function fetchProducerList(query, options) {
  if (!isMockEnv()) return getJson(`/producers?${producerListParams(query)}`, options);
  const { producerInfo } = await import('./producer.mock.js');
  // videos_filtered=5 is from the documented COPY account sample, not its total uploads.
  const producer = { ...producerInfo, videoCount: 5 };
  const atLeast = (value, min) => min == null || (value != null && value >= min);
  const matches = atLeast(producer.fans, query.minFans)
    && atLeast(producer.videoCount, query.minVideos)
    && atLeast(producer.songCount, query.minSongCount)
    && atLeast(producer.virtualSongCount, query.minVirtualSongCount)
    && atLeast(producer.chineseVirtualSongCount, query.minChineseVirtualSongCount);
  return { page: query.page, pageSize: query.pageSize, total: matches ? 1 : 0,
    rows: matches && query.page === 1 ? [producer] : [] };
}
