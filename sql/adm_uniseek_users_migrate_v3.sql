-- 已有v2表升级到v3：占比阈值从50%降到35%，保留目标歌曲不少于20首的或条件。完整选中执行。
-- 不要对空库或已是v3的表执行。执行后必须立刻重装刷新过程并CALL，否则rule_version仍为2，首页汇总仍是旧人数。
-- 刷新成功后再执行 adm_uniseek_users_migrate_v3_constraints.sql，补上rule_version=3。
-- 须由对象所有者或有ALTER权限的管理员执行，不要用app_icedata_web。
BEGIN;
ALTER TABLE hantang_dynamic.adm_uniseek_users DROP CONSTRAINT adm_uniseek_users_chinese_implies_virtual_ck;
ALTER TABLE hantang_dynamic.adm_uniseek_users DROP CONSTRAINT adm_uniseek_users_rule_version_check;
DROP INDEX hantang_dynamic.adm_uniseek_users_virtual_creator_idx;
DROP INDEX hantang_dynamic.adm_uniseek_users_chinese_creator_idx;
ALTER TABLE hantang_dynamic.adm_uniseek_users DROP COLUMN is_chinese_virtual_singer_creator;
ALTER TABLE hantang_dynamic.adm_uniseek_users DROP COLUMN is_virtual_singer_creator;
ALTER TABLE hantang_dynamic.adm_uniseek_users ALTER COLUMN rule_version SET DEFAULT 3;
ALTER TABLE hantang_dynamic.adm_uniseek_users ADD COLUMN is_virtual_singer_creator boolean GENERATED ALWAYS AS (
    collected_count > 0 AND ((virtual_song_count >= 3 AND virtual_song_count * 20 >= collected_count * 7) OR virtual_song_count >= 20)
) STORED NOT NULL;
ALTER TABLE hantang_dynamic.adm_uniseek_users ADD COLUMN is_chinese_virtual_singer_creator boolean GENERATED ALWAYS AS (
    collected_count > 0 AND ((chinese_virtual_song_count >= 3 AND chinese_virtual_song_count * 20 >= collected_count * 7) OR chinese_virtual_song_count >= 20)
) STORED NOT NULL;
ALTER TABLE hantang_dynamic.adm_uniseek_users ADD CONSTRAINT adm_uniseek_users_chinese_implies_virtual_ck CHECK (
    NOT is_chinese_virtual_singer_creator OR is_virtual_singer_creator
);
CREATE INDEX adm_uniseek_users_virtual_creator_idx ON hantang_dynamic.adm_uniseek_users (user_id) WHERE is_virtual_singer_creator;
CREATE INDEX adm_uniseek_users_chinese_creator_idx ON hantang_dynamic.adm_uniseek_users (user_id) WHERE is_chinese_virtual_singer_creator;
COMMENT ON COLUMN hantang_dynamic.adm_uniseek_users.is_virtual_singer_creator IS '生成列：虚拟歌手歌曲>=3且占已收录投稿至少35%，或虚拟歌手歌曲>=20';
COMMENT ON COLUMN hantang_dynamic.adm_uniseek_users.is_chinese_virtual_singer_creator IS '生成列：汉语虚拟歌手歌曲>=3且占已收录投稿至少35%，或汉语虚拟歌手歌曲>=20；为真时虚拟歌手创作者也必为真';
COMMENT ON COLUMN hantang_dynamic.adm_uniseek_users.rule_version IS '账号入选规则版本；当前仅v3：目标歌曲>=3且占已收录投稿>=35%，或目标歌曲>=20';
COMMIT;
