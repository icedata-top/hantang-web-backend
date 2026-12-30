// Isolated PostgreSQL via PGlite; never connects to the business database.
// PGLITE_MODULE_PATH=/tmp/uniseek-label-ddl-test/node_modules/@electric-sql/pglite/dist/index.js node sql/tests/adm_uniseek_site_stats.test.mjs
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const { PGlite } = await import(process.env.PGLITE_MODULE_PATH ?? '@electric-sql/pglite');
const db = new PGlite();
const read = (name) => readFile(new URL(`../${name}`, import.meta.url), 'utf8');
const q = async (sql, parameters = []) => (await db.query(sql, parameters)).rows;
const one = async (sql, parameters = []) => (await q(sql, parameters))[0];
const refresh = () => q('CALL hantang_dynamic.adm_refresh_uniseek_users()');
const sha = 'a'.repeat(64);
const batch = '256d6271-2979-4295-ab53-6dd2bff233e3';

try {
  await db.exec('CREATE SCHEMA hantang_dynamic');
  await db.exec(`
    CREATE TABLE hantang_dynamic.processed_videos (
      aid bigint PRIMARY KEY, bvid varchar NOT NULL, user_id bigint,
      is_filtered boolean NOT NULL, is_deleted boolean DEFAULT false
    );
    CREATE TABLE hantang_dynamic.discovered_users (user_id bigint PRIMARY KEY, face text);
    CREATE TABLE hantang_dynamic.adm_uniseek_videos (
      aid bigint PRIMARY KEY, user_id bigint, record_date date NOT NULL, batch_id uuid NOT NULL
    );
  `);
  await db.exec(await read('video_content_labels.sql'));
  await db.exec(await read('adm_uniseek_users_install.sql'));
  const install = await read('adm_uniseek_site_stats_install.sql');
  assert.ok(install.trimEnd().split('\n').every((line) => line.trim()), 'direct-execution SQL must have no blank lines');
  await db.exec(install);
  await db.exec(await read('adm_uniseek_users_refresh_install.sql'));

  await db.exec(`
    INSERT INTO hantang_dynamic.adm_uniseek_videos (aid, user_id, record_date, batch_id) VALUES
      (1, 10, '2026-11-02', '${batch}'), (2, 10, '2026-11-02', '${batch}'), (3, 10, '2026-11-02', '${batch}'),
      (4, 20, '2026-11-02', '${batch}'), (5, 20, '2026-11-02', '${batch}'), (6, 20, '2026-11-02', '${batch}'),
      (7, 30, '2026-11-02', '${batch}'),
      (8, 40, '2026-11-02', '${batch}'), (9, 40, '2026-11-02', '${batch}'), (10, 40, '2026-11-02', '${batch}');
    INSERT INTO hantang_dynamic.processed_videos (aid, bvid, user_id, is_filtered, is_deleted) VALUES
      (1, 'BV1', 10, false, false), (2, 'BV2', 10, false, false), (3, 'BV3', 10, false, false),
      (4, 'BV4', 20, false, false), (5, 'BV5', 20, false, false), (6, 'BV6', 20, false, false),
      (7, 'BV7', 30, false, false),
      (8, 'BV8', 40, false, false), (9, 'BV9', 40, false, false), (10, 'BV10', 40, false, false),
      (11, 'BV11', 99, false, false),
      (12, 'BV12', 10, false, true);
    INSERT INTO hantang_dynamic.discovered_users (user_id, face) VALUES
      (10, 'https://face/10'), (20, 'https://face/20'), (30, 'https://face/30'), (40, '   '), (99, 'https://face/99');
    INSERT INTO hantang_dynamic.video_content_labels
      (aid, is_song, is_virtual_singer, languages, label_source, input_sha256) VALUES
      (1, '是', '是', ARRAY['汉语'], 'manual', '${sha}'),
      (2, '是', '是', ARRAY['汉语'], 'manual', '${sha}'),
      (3, '是', '是', ARRAY['汉语'], 'manual', '${sha}'),
      (4, '是', '是', ARRAY['日语'], 'manual', '${sha}'),
      (5, '是', '是', ARRAY['日语'], 'manual', '${sha}'),
      (6, '是', '是', ARRAY['日语'], 'manual', '${sha}'),
      (8, '是', '是', ARRAY['汉语'], 'manual', '${sha}'),
      (9, '是', '是', ARRAY['汉语'], 'manual', '${sha}'),
      (10, '是', '是', ARRAY['汉语'], 'manual', '${sha}'),
      (11, '是', '是', ARRAY['汉语'], 'manual', '${sha}'),
      (12, '是', '是', ARRAY['汉语'], 'manual', '${sha}');
  `);

  await refresh();
  const stats = await one('SELECT * FROM hantang_dynamic.adm_uniseek_site_stats');
  assert.equal(Number(stats.collected_count), 11);
  assert.equal(Number(stats.song_count), 10);
  assert.equal(Number(stats.virtual_song_count), 10);
  assert.equal(Number(stats.chinese_virtual_song_count), 7);
  assert.equal(Number(stats.adm_user_count), 4);
  assert.equal(Number(stats.displayable_user_count), 3);
  assert.equal(Number(stats.virtual_creator_count), 2);
  assert.equal(Number(stats.chinese_creator_count), 1);
  assert.equal((await q('SELECT user_id FROM hantang_dynamic.adm_uniseek_users ORDER BY user_id')).length, 4);

  const before = await one('SELECT chinese_virtual_song_count, computed_at::text AS computed_at FROM hantang_dynamic.adm_uniseek_site_stats');
  await db.exec('DELETE FROM hantang_dynamic.adm_uniseek_videos');
  await assert.rejects(refresh, /adm_uniseek_videos is empty/);
  const after = await one('SELECT chinese_virtual_song_count, computed_at::text AS computed_at FROM hantang_dynamic.adm_uniseek_site_stats');
  assert.deepEqual(after, before);
  console.log('PASS site stats refresh: collected funnel, displayable creator funnel, deleted exclusion, failure retains previous row');
} finally {
  await db.close();
}
