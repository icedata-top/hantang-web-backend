// Independent in-memory PostgreSQL; never reads or modifies the business database.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const { PGlite } = await import(process.env.PGLITE_MODULE_PATH ?? '@electric-sql/pglite');
const db = new PGlite();
const source = await readFile(new URL('../../src/main/java/com/hantang/web/dao/ProducerDao.java', import.meta.url), 'utf8');
const method = source.slice(source.indexOf('public Map<String, Object> findHonors'));
const sql = method.match(/"""([\s\S]*?)"""/)[1].replaceAll('?', '$1');
try {
  await db.exec(`CREATE SCHEMA hantang_dynamic;
    CREATE TABLE hantang_dynamic.processed_videos(aid bigint PRIMARY KEY, user_id bigint, is_deleted boolean);
    CREATE TABLE hantang_dynamic.video_content_labels(aid bigint PRIMARY KEY, is_virtual_singer_song boolean, is_chinese_virtual_singer_song boolean);
    CREATE TABLE hantang_dynamic.video_daily(aid bigint, record_date date, view bigint);
    INSERT INTO hantang_dynamic.processed_videos VALUES
      (1,1,false),(2,1,false),(3,1,false),(4,1,false),(5,1,false),(6,1,false),(7,1,true),(8,2,false),(9,1,false);
    INSERT INTO hantang_dynamic.video_content_labels VALUES
      (2,true,true),(3,true,false),(4,true,true),(5,true,false);
    INSERT INTO hantang_dynamic.video_daily VALUES
      (1,'2026-11-01',99999),(2,'2026-10-01',2000000),(2,'2026-11-01',100000),
      (3,'2026-11-01',1000000),(4,'2026-11-01',10000000),(5,'2026-11-01',NULL),
      (6,'2026-11-01',-1),(7,'2026-11-01',10000000),(8,'2026-11-01',10000000),(9,'2026-11-01',0);`);
  const row = (await db.query(sql, [1])).rows[0];
  assert.deepEqual(
    ['all', 'virtual', 'chinese'].map((prefix) => ['known', 'missing', 'below', 'hall', 'legend', 'myth'].map((key) => Number(row[`${prefix}_${key}`]))),
    [[5, 2, 2, 1, 1, 1], [3, 1, 0, 1, 1, 1], [2, 0, 0, 1, 0, 1]],
  );
  console.log('PASS producer honors SQL: latest view, deleted exclusion, highest tier, missing views, content scopes');
} finally {
  await db.close();
}
