// Independent in-memory PostgreSQL; never reads or modifies the business database.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const { PGlite } = await import(process.env.PGLITE_MODULE_PATH ?? '@electric-sql/pglite');
const db = new PGlite();
const source = await readFile(new URL('../../src/main/java/com/hantang/web/dao/ProducerDao.java', import.meta.url), 'utf8');
const scopeSource = await readFile(new URL('../../src/main/java/com/hantang/web/dos/producer/CreatorScope.java', import.meta.url), 'utf8');
const method = source.slice(source.indexOf('public ProducerPage findList'));
const template = method.match(/String sql = """([\s\S]*?)"""\.formatted/)[1];
const baseFilter = method.match(/filters.add\("([^"]+)"\);/)[1];
assert.match(scopeSource, /alias \+ "\.is_virtual_singer_creator"/);
assert.match(scopeSource, /alias \+ "\.is_chinese_virtual_singer_creator"/);
assert.match(source, /s\.collected_count >= \?/);
assert.match(source, /s\.song_count >= \?/);
assert.match(source, /s\.virtual_song_count >= \?/);
assert.match(source, /s\.chinese_virtual_song_count >= \?/);
assert.match(source, /s\.collected_count AS videos_filtered/);
const scopeSql = {
  all: 'true',
  virtual_creator: 's.is_virtual_singer_creator',
  chinese_virtual_creator: 's.is_chinese_virtual_singer_creator',
};
async function producers({ minFans = null, minVideos = null, minSongCount = null, minVirtualSongCount = null,
    minChineseVirtualSongCount = null, creatorScope = 'chinese_virtual_creator', sortBy = 'fans', order = 'desc', page = 1, pageSize = 20 } = {}) {
  const filters = [baseFilter, scopeSql[creatorScope]];
  const params = [];
  if (minFans != null) { filters.push('u.fans >= ?'); params.push(minFans); }
  if (minVideos != null) { filters.push('s.collected_count >= ?'); params.push(minVideos); }
  if (minSongCount != null) { filters.push('s.song_count >= ?'); params.push(minSongCount); }
  if (minVirtualSongCount != null) { filters.push('s.virtual_song_count >= ?'); params.push(minVirtualSongCount); }
  if (minChineseVirtualSongCount != null) { filters.push('s.chinese_virtual_song_count >= ?'); params.push(minChineseVirtualSongCount); }
  const column = { fans: 'fans', videoCount: 'videos_filtered', songCount: 'song_count',
    virtualSongCount: 'virtual_song_count', chineseVirtualSongCount: 'chinese_virtual_song_count', userId: 'user_id' }[sortBy];
  const parts = [filters.join(' AND '), column, order, column, order];
  let index = 0;
  const sql = template.replaceAll('%s', () => parts.shift()).replaceAll('?', () => `$${++index}`);
  const { rows } = await db.query(sql, [...params, pageSize, (page - 1) * pageSize]);
  return { total: Number(rows[0].total), uniqueTotal: Number(rows[0].unique_total), rows: rows.filter(row => row.user_id != null) };
}
const ids = page => page.rows.map(row => String(row.user_id));
try {
  await db.exec(`CREATE SCHEMA hantang_dynamic;
    CREATE TABLE hantang_dynamic.discovered_users(user_id bigint, user_name text, face text, sign text,
      fans integer, videos_filtered integer, level integer, official_role integer, official_title text, last_updated timestamptz);
    CREATE TABLE hantang_dynamic.adm_uniseek_users(user_id bigint, candidate_count integer, collected_count integer,
      song_count integer, virtual_song_count integer, chinese_virtual_song_count integer,
      is_virtual_singer_creator boolean, is_chinese_virtual_singer_creator boolean);
    INSERT INTO hantang_dynamic.discovered_users VALUES
      (1,'one','https://one',NULL,100,5,6,0,'official','2026-11-01T08:00:00+08:00'),
      (2,'two','https://two','bio',100,10,5,0,NULL,NULL),
      (3,'three','https://three',NULL,NULL,2,NULL,NULL,NULL,NULL),
      (4,'zero','https://four',NULL,0,1,0,0,NULL,NULL),
      (5,'outside stats','https://five',NULL,999,8,NULL,NULL,NULL,NULL),
      (7,'blank avatar','   ',NULL,999,5,NULL,NULL,NULL,NULL),
      (8,'null avatar',NULL,NULL,999,5,NULL,NULL,NULL,NULL),
      (9,'empty avatar','',NULL,999,5,NULL,NULL,NULL,NULL),
      (9007199254740993,'large','https://large',NULL,50,3,6,0,NULL,NULL);
    INSERT INTO hantang_dynamic.adm_uniseek_users VALUES
      (1,5,8,4,3,2,true,true),(2,10,12,6,5,4,true,true),(3,2,2,1,1,0,true,false),(4,1,1,0,0,0,false,false),
      (7,5,8,4,3,2,true,true),(8,5,8,4,3,2,true,true),(9,5,8,4,3,2,true,true),(9007199254740993,3,4,2,1,1,true,true);`);
  assert.deepEqual(ids(await producers()), ['2', '1', '9007199254740993']);
  assert.deepEqual(ids(await producers({ creatorScope: 'virtual_creator' })), ['2', '1', '9007199254740993', '3']);
  assert.deepEqual(ids(await producers({ creatorScope: 'all' })), ['2', '1', '9007199254740993', '4', '3']);
  assert.deepEqual(ids(await producers({ order: 'asc' })), ['9007199254740993', '2', '1']);
  assert.deepEqual(ids(await producers({ sortBy: 'videoCount' })), ['2', '1', '9007199254740993']);
  assert.equal((await producers()).rows.find(row => String(row.user_id) === '2').videos_filtered, 12);
  assert.deepEqual(ids(await producers({ sortBy: 'userId', order: 'asc' })), ['1', '2', '9007199254740993']);
  assert.deepEqual(ids(await producers({ minFans: 100, minVideos: 6 })), ['2', '1']);
  assert.deepEqual(ids(await producers({ minFans: 100, minVideos: 9 })), ['2']);
  assert.deepEqual(ids(await producers({ minFans: 0 })), ['2', '1', '9007199254740993']);
  assert.equal((await producers({ minFans: 1000 })).total, 0);
  assert.deepEqual(ids(await producers({ minSongCount: 5 })), ['2']);
  assert.deepEqual(ids(await producers({ minVirtualSongCount: 3 })), ['2', '1']);
  assert.deepEqual(ids(await producers({ minChineseVirtualSongCount: 3 })), ['2']);
  assert.deepEqual(ids(await producers({ sortBy: 'songCount' })), ['2', '1', '9007199254740993']);
  assert.deepEqual(ids(await producers({ sortBy: 'chineseVirtualSongCount', order: 'asc' })), ['9007199254740993', '1', '2']);
  const first = await producers({ pageSize: 2 });
  assert.equal(first.total, 3);
  assert.deepEqual(ids(first), ['2', '1']);
  assert.deepEqual(ids(await producers({ page: 2, pageSize: 2 })), ['9007199254740993']);
  const empty = await producers({ page: 99 });
  assert.equal(empty.total, 3);
  assert.deepEqual(ids(empty), []);
  assert.equal(first.rows.find(row => String(row.user_id) === '1').last_updated, '2026-11-01T00:00:00Z');
  assert.equal((await producers({ creatorScope: 'all' })).rows.find(row => String(row.user_id) === '4').fans, 0);
  assert.equal((await producers({ creatorScope: 'all' })).rows.find(row => String(row.user_id) === '3').fans, null);
  assert.equal((await producers()).rows.find(row => String(row.user_id) === '1').song_count, 4);
  await db.exec(`INSERT INTO hantang_dynamic.discovered_users SELECT * FROM hantang_dynamic.discovered_users WHERE user_id=1`);
  const duplicate = await producers();
  assert.notEqual(duplicate.total, duplicate.uniqueTotal);
  console.log('PASS producer list SQL: account stats, creator scopes, filters, stable sorting, NULL/zero, large IDs, paging, duplicates');
} finally { await db.close(); }
