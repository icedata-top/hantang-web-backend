// Isolated PostgreSQL only; never reads or writes the business database.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const { PGlite } = await import(process.env.PGLITE_MODULE_PATH ?? '@electric-sql/pglite');
const db = new PGlite();
const source = await readFile(new URL('../../src/main/java/com/hantang/web/dao/VideoContentLabelDao.java', import.meta.url), 'utf8');
const block = (name) => source.match(new RegExp(`String ${name} = """([\\s\\S]*?)""";`))[1];
const bind = (sql) => { let index = 0; return sql.replaceAll('?', () => `$${++index}`); };
const query = async (sql, params = []) => (await db.query(sql, params)).rows;
const lookup = (aid) => query(bind(block('MANUAL_VIDEO_SQL')), [aid]);
const save = (aid, version = null, song = '是', voice = '混合', languages = ['汉语', '日语']) => query(bind(block('MANUAL_SAVE_SQL')),
  [aid, song, voice, languages, 'b'.repeat(64), 'manual-test', version]);

try {
  await db.exec('CREATE SCHEMA hantang_dynamic');
  await db.exec(await readFile(new URL('../video_content_labels.sql', import.meta.url), 'utf8'));
  await db.exec(`CREATE TABLE hantang_dynamic.processed_videos(aid bigint, bvid text, title text, tag_new text[], description text);
    INSERT INTO hantang_dynamic.processed_videos VALUES
    (1,'BV1','标题',ARRAY['标签'],'简介'), (2,'BV2','无标签视频',NULL,NULL),
    (9007199254740993,'BV3','大整数 aid',NULL,NULL);`);
  assert.equal((await lookup(1))[0].label_aid, null);
  assert.equal((await lookup(999)).length, 0);
  assert.equal(String((await lookup('9007199254740993'))[0].aid), '9007199254740993');
  // There is no ADM search table: a single-video correction works outside the current candidate set.
  const first = (await save(1))[0];
  assert.equal(first.label_source, 'manual');
  assert.match(first.label_version, /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{6}Z$/);
  assert.deepEqual(first.languages, ['汉语', '日语']);
  const stored = (await query('SELECT * FROM hantang_dynamic.video_content_labels WHERE aid=1'))[0];
  assert.equal(stored.is_virtual_singer_song, true);
  assert.equal(stored.is_chinese_virtual_singer_song, true);
  assert.equal(stored.model, null);
  assert.equal(stored.prompt_sha256, null);
  assert.equal(stored.input_sha256, 'b'.repeat(64));
  // A record inserted after an unlabeled lookup must not be overwritten with a null expected version.
  assert.equal((await save(1)).length, 0);
  assert.equal((await save(1, '2020-01-01T00:00:00.000000Z')).length, 0);
  const second = (await save(1, first.label_version, '否', '否', ['无语言']))[0];
  assert.equal(second.is_song, '否');
  assert.equal((await save(1, first.label_version, '是')).length, 0);
  assert.equal((await lookup(1))[0].is_song, '否');
  assert.equal((await query('SELECT is_virtual_singer_song FROM hantang_dynamic.video_content_labels WHERE aid=1'))[0].is_virtual_singer_song, false);
  // Existing model provenance is replaced with the new manual input digest and source.
  await query(`INSERT INTO hantang_dynamic.video_content_labels(aid,is_song,is_virtual_singer,languages,label_source,model,prompt_sha256,input_sha256,source_run_id)
    VALUES(2,'不确定','不确定',ARRAY['未知语言'],'llm','test-model',$1,$1,'model-run')`, ['a'.repeat(64)]);
  const modelVersion = (await lookup(2))[0].label_version;
  await save(2, modelVersion, '是', '是', ['日语']);
  const corrected = (await query('SELECT * FROM hantang_dynamic.video_content_labels WHERE aid=2'))[0];
  assert.equal(corrected.label_source, 'manual'); assert.equal(corrected.model, null);
  assert.equal(corrected.prompt_sha256, null); assert.equal(corrected.is_chinese_virtual_singer_song, false);
  // Use the actual automatic overwrite SQL: manually corrected rows remain protected.
  const autoRow = source.match(/String INSERT_ROW = "([^"]+)";/)[1];
  const autoSql = bind(block('INSERT_HEADER') + autoRow + '\n' + block('OVERWRITE_CONFLICT'));
  assert.equal((await query(autoSql, [2, '否', '否', ['英语'], 'model', 'a'.repeat(64), 'a'.repeat(64), 'automatic-run'])).length, 0);
  assert.equal((await lookup(2))[0].is_song, '是');
  // A constraint failure leaves the previous committed manual values untouched.
  const latest = (await lookup(1))[0];
  await assert.rejects(save(1, latest.label_version, '是', '是', ['无语言', '汉语']), /constraint/);
  assert.equal((await lookup(1))[0].is_song, '否');
  await db.exec('INSERT INTO hantang_dynamic.processed_videos SELECT * FROM hantang_dynamic.processed_videos WHERE aid=1');
  assert.equal((await lookup(1)).length, 2); // DAO explicitly rejects duplicate metadata instead of picking one.
  console.log('PASS manual label SQL: unrestricted aid lookup, 64-bit IDs, manual provenance, versions, generated labels, automatic protection and atomic failures');
} finally { await db.close(); }
