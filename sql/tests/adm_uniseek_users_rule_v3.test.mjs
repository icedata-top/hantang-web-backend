// Isolated PostgreSQL via PGlite; never connects to the business database.
// PGLITE_MODULE_PATH=/tmp/uniseek-label-ddl-test/node_modules/@electric-sql/pglite/dist/index.js node sql/tests/adm_uniseek_users_rule_v3.test.mjs
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const { PGlite } = await import(process.env.PGLITE_MODULE_PATH ?? '@electric-sql/pglite');
const read = (name) => readFile(new URL(`../${name}`, import.meta.url), 'utf8');
const q = async (db, sql, parameters = []) => (await db.query(sql, parameters)).rows;
const one = async (db, sql, parameters = []) => (await q(db, sql, parameters))[0];
const batch = '256d6271-2979-4295-ab53-6dd2bff233e3';

const insertUser = (db, userId, collected, songs) => q(db, `
  INSERT INTO hantang_dynamic.adm_uniseek_users (
    user_id, candidate_count, collected_count, labeled_count, decided_count,
    song_count, virtual_song_count, chinese_virtual_song_count,
    record_date, batch_id, rule_version, computed_at
  ) VALUES ($1, $2, $3, $3, $3, $4, $4, $4, '2026-11-02', $5, 3, now())
`, [userId, Math.max(collected, 1), collected, songs, batch]);

const flags = async (db, userId) => one(db, `
  SELECT is_virtual_singer_creator, is_chinese_virtual_singer_creator, rule_version
  FROM hantang_dynamic.adm_uniseek_users WHERE user_id = $1
`, [userId]);

try {
  const db = new PGlite();
  await db.exec('CREATE SCHEMA hantang_dynamic');
  const install = await read('adm_uniseek_users_install.sql');
  assert.ok(install.trimEnd().split('\n').every((line) => line.trim()), 'direct-execution SQL must have no blank lines');
  await db.exec(install);

  await insertUser(db, 1, 45, 17); // 北山薇 17/45 ≈ 37.8%
  await insertUser(db, 2, 49, 15); // 安徽共青团 15/49 ≈ 30.6%
  await insertUser(db, 3, 110, 26); // 被遗忘者 26/110 ≈ 23.6%，靠 ≥20
  await insertUser(db, 4, 10, 3); // 3/10 = 30% < 35%
  await insertUser(db, 5, 20, 7); // 7/20 = 35%
  await insertUser(db, 6, 8, 2); // 不足 3 首
  await insertUser(db, 7, 0, 0); // collected_count=0 时标记为假；candidate_count 仍须大于 0

  assert.deepEqual(await flags(db, 1), { is_virtual_singer_creator: true, is_chinese_virtual_singer_creator: true, rule_version: 3 });
  assert.deepEqual(await flags(db, 2), { is_virtual_singer_creator: false, is_chinese_virtual_singer_creator: false, rule_version: 3 });
  assert.deepEqual(await flags(db, 3), { is_virtual_singer_creator: true, is_chinese_virtual_singer_creator: true, rule_version: 3 });
  assert.deepEqual(await flags(db, 4), { is_virtual_singer_creator: false, is_chinese_virtual_singer_creator: false, rule_version: 3 });
  assert.deepEqual(await flags(db, 5), { is_virtual_singer_creator: true, is_chinese_virtual_singer_creator: true, rule_version: 3 });
  assert.deepEqual(await flags(db, 6), { is_virtual_singer_creator: false, is_chinese_virtual_singer_creator: false, rule_version: 3 });
  assert.deepEqual(await flags(db, 7), { is_virtual_singer_creator: false, is_chinese_virtual_singer_creator: false, rule_version: 3 });
  await db.close();
  console.log('PASS v3 generated columns: 35% threshold, ≥20 OR, chinese implies virtual');

  const migrated = new PGlite();
  await migrated.exec('CREATE SCHEMA hantang_dynamic');
  await migrated.exec(`
    CREATE TABLE hantang_dynamic.adm_uniseek_users (
      user_id bigint PRIMARY KEY CHECK (user_id > 0),
      candidate_count integer NOT NULL CHECK (candidate_count > 0),
      collected_count integer NOT NULL CHECK (collected_count >= 0),
      labeled_count integer NOT NULL CHECK (labeled_count >= 0),
      decided_count integer NOT NULL CHECK (decided_count >= 0),
      song_count integer NOT NULL CHECK (song_count >= 0),
      virtual_song_count integer NOT NULL CHECK (virtual_song_count >= 0),
      chinese_virtual_song_count integer NOT NULL CHECK (chinese_virtual_song_count >= 0),
      is_virtual_singer_creator boolean GENERATED ALWAYS AS (
        collected_count > 0 AND ((virtual_song_count >= 3 AND virtual_song_count * 2 >= collected_count) OR virtual_song_count >= 20)
      ) STORED NOT NULL,
      is_chinese_virtual_singer_creator boolean GENERATED ALWAYS AS (
        collected_count > 0 AND ((chinese_virtual_song_count >= 3 AND chinese_virtual_song_count * 2 >= collected_count) OR chinese_virtual_song_count >= 20)
      ) STORED NOT NULL,
      record_date date NOT NULL,
      batch_id uuid NOT NULL,
      rule_version smallint NOT NULL DEFAULT 2 CHECK (rule_version = 2),
      label_max_labeled_at timestamptz,
      computed_at timestamptz NOT NULL,
      CONSTRAINT adm_uniseek_users_count_ck CHECK (
        labeled_count <= candidate_count
        AND decided_count <= labeled_count
        AND song_count <= collected_count
        AND virtual_song_count <= song_count
        AND chinese_virtual_song_count <= virtual_song_count
      ),
      CONSTRAINT adm_uniseek_users_chinese_implies_virtual_ck CHECK (
        NOT is_chinese_virtual_singer_creator OR is_virtual_singer_creator
      )
    );
    CREATE INDEX adm_uniseek_users_virtual_creator_idx ON hantang_dynamic.adm_uniseek_users (user_id) WHERE is_virtual_singer_creator;
    CREATE INDEX adm_uniseek_users_chinese_creator_idx ON hantang_dynamic.adm_uniseek_users (user_id) WHERE is_chinese_virtual_singer_creator;
  `);
  await q(migrated, `
    INSERT INTO hantang_dynamic.adm_uniseek_users (
      user_id, candidate_count, collected_count, labeled_count, decided_count,
      song_count, virtual_song_count, chinese_virtual_song_count,
      record_date, batch_id, rule_version, computed_at
    ) VALUES
      (1, 45, 45, 45, 45, 17, 17, 17, '2026-11-02', $1, 2, now()),
      (2, 49, 49, 49, 49, 15, 15, 15, '2026-11-02', $1, 2, now()),
      (3, 110, 110, 110, 110, 26, 26, 26, '2026-11-02', $1, 2, now())
  `, [batch]);
  assert.equal((await flags(migrated, 1)).is_chinese_virtual_singer_creator, false);
  assert.equal((await flags(migrated, 3)).is_chinese_virtual_singer_creator, true);

  const migrate = await read('adm_uniseek_users_migrate_v3.sql');
  assert.ok(migrate.trimEnd().split('\n').every((line) => line.trim()), 'migrate SQL must have no blank lines');
  await migrated.exec(migrate);
  assert.equal((await flags(migrated, 1)).is_chinese_virtual_singer_creator, true);
  assert.equal((await flags(migrated, 2)).is_chinese_virtual_singer_creator, false);
  assert.equal((await flags(migrated, 3)).is_chinese_virtual_singer_creator, true);
  assert.equal((await flags(migrated, 1)).rule_version, 2);

  await q(migrated, 'UPDATE hantang_dynamic.adm_uniseek_users SET rule_version = 3');
  const constraints = await read('adm_uniseek_users_migrate_v3_constraints.sql');
  assert.ok(constraints.trimEnd().split('\n').every((line) => line.trim()), 'constraint SQL must have no blank lines');
  await migrated.exec(constraints);
  assert.equal((await flags(migrated, 1)).rule_version, 3);
  await migrated.close();
  console.log('PASS v2 to v3 migrate: 北山薇 becomes true, 安徽共青团 stays false, rule_version check waits for refresh');
} catch (error) {
  console.error(error);
  process.exitCode = 1;
}
