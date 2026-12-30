import assert from 'node:assert/strict';
import test from 'node:test';
import { parseProducerListQuery, producerFilterSelectOptions, producerListParams, PRODUCER_LIST_DEFAULTS } from '../src/pages/producer/producerListQuery.js';

test('creator browsing round-trips filters, sort and pagination independently of its display mode', () => {
  const query = { minFans: 10000, minVideos: 5, minSongCount: 10, minVirtualSongCount: 3, minChineseVirtualSongCount: 20,
    creatorScope: 'virtual_creator', sortBy: 'videoCount', order: 'asc', page: 3, pageSize: 50 };
  const params = producerListParams({ ...query, layout: 'cards', keyword: 'COPY' });
  assert.equal(params.has('layout'), false);
  assert.equal(params.has('keyword'), false);
  params.set('layout', 'cards');
  assert.deepEqual(parseProducerListQuery(params), query);
  params.set('layout', 'table');
  assert.deepEqual(parseProducerListQuery(params), query);
});

test('invalid or unsafe URL values cannot become list filters or SQL sort identifiers', () => {
  const params = new URLSearchParams('minFans=-1&minVideos=2147483648&minSongCount=-1&minVirtualSongCount=2147483648&minChineseVirtualSongCount=01&sortBy=DROP&order=DROP&page=0&pageSize=101');
  assert.deepEqual(parseProducerListQuery(params), PRODUCER_LIST_DEFAULTS);
  assert.equal(parseProducerListQuery(new URLSearchParams('creatorScope=nope')).creatorScope, 'chinese_virtual_creator');
  assert.equal(PRODUCER_LIST_DEFAULTS.creatorScope, 'chinese_virtual_creator');
  for (const raw of ['9007199254740992', '1.5', '01', 'Infinity']) {
    assert.equal(parseProducerListQuery(new URLSearchParams({ minFans: raw })).minFans, null);
  }
  const zero = parseProducerListQuery(new URLSearchParams('minFans=0&minVideos=0&minSongCount=0&sortBy=userId'));
  assert.equal(zero.minFans, 0);
  assert.equal(zero.minVideos, 0);
  assert.equal(zero.minSongCount, 0);
  assert.equal(zero.sortBy, 'userId');
  assert.equal(parseProducerListQuery(new URLSearchParams('sortBy=chineseVirtualSongCount')).sortBy, 'chineseVirtualSongCount');
  const options = producerFilterSelectOptions([10, 20], 15, (key, vars) => vars ? `${key}:${vars.value0}` : key, String);
  assert.deepEqual(options.map(option => option.value), ['', 10, 15, 20]);
});
