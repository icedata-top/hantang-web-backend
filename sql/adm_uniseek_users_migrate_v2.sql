-- 已有v1表升级到v2：增加已收录投稿分母，并改写两个生成标记。完整选中执行。
-- 不要对空库或已是v2的表执行。执行后必须立刻重装刷新过程并CALL，否则标记会暂时全部为假。
-- 刷新成功后再执行 adm_uniseek_users_migrate_v2_constraints.sql，补上计数检查和rule_version=2。
-- 须由对象所有者或有ALTER权限的管理员执行，不要用app_icedata_web。
BEGIN;
ALTER TABLE hantang_dynamic.adm_uniseek_users DROP CONSTRAINT adm_uniseek_users_chinese_implies_virtual_ck;
ALTER TABLE hantang_dynamic.adm_uniseek_users DROP CONSTRAINT adm_uniseek_users_count_ck;
ALTER TABLE hantang_dynamic.adm_uniseek_users DROP CONSTRAINT adm_uniseek_users_rule_version_check;
DROP INDEX hantang_dynamic.adm_uniseek_users_virtual_creator_idx;
DROP INDEX hantang_dynamic.adm_uniseek_users_chinese_creator_idx;
ALTER TABLE hantang_dynamic.adm_uniseek_users DROP COLUMN is_chinese_virtual_singer_creator;
ALTER TABLE hantang_dynamic.adm_uniseek_users DROP COLUMN is_virtual_singer_creator;
ALTER TABLE hantang_dynamic.adm_uniseek_users ADD COLUMN collected_count integer NOT NULL DEFAULT 0 CHECK (collected_count >= 0);
ALTER TABLE hantang_dynamic.adm_uniseek_users ALTER COLUMN collected_count DROP DEFAULT;
ALTER TABLE hantang_dynamic.adm_uniseek_users ALTER COLUMN rule_version SET DEFAULT 2;
ALTER TABLE hantang_dynamic.adm_uniseek_users ADD COLUMN is_virtual_singer_creator boolean GENERATED ALWAYS AS (
    collected_count > 0 AND ((virtual_song_count >= 3 AND virtual_song_count * 2 >= collected_count) OR virtual_song_count >= 20)
) STORED NOT NULL;
ALTER TABLE hantang_dynamic.adm_uniseek_users ADD COLUMN is_chinese_virtual_singer_creator boolean GENERATED ALWAYS AS (
    collected_count > 0 AND ((chinese_virtual_song_count >= 3 AND chinese_virtual_song_count * 2 >= collected_count) OR chinese_virtual_song_count >= 20)
) STORED NOT NULL;
ALTER TABLE hantang_dynamic.adm_uniseek_users ADD CONSTRAINT adm_uniseek_users_chinese_implies_virtual_ck CHECK (
    NOT is_chinese_virtual_singer_creator OR is_virtual_singer_creator
);
CREATE INDEX adm_uniseek_users_virtual_creator_idx ON hantang_dynamic.adm_uniseek_users (user_id) WHERE is_virtual_singer_creator;
CREATE INDEX adm_uniseek_users_chinese_creator_idx ON hantang_dynamic.adm_uniseek_users (user_id) WHERE is_chinese_virtual_singer_creator;
COMMENT ON TABLE hantang_dynamic.adm_uniseek_users IS 'UniSeek当前账号统计与创作者标记；每user_id一行，账号宇宙来自当前ADM上传者；分母为已收录未删除投稿；不保存账号资料';
COMMENT ON COLUMN hantang_dynamic.adm_uniseek_users.user_id IS '上传账号UID；只统计上传者，不按staff展开';
COMMENT ON COLUMN hantang_dynamic.adm_uniseek_users.candidate_count IS '该账号在当前ADM候选集中的投稿数；未删除且来源日收藏>100';
COMMENT ON COLUMN hantang_dynamic.adm_uniseek_users.collected_count IS '该账号作为上传者、本站已收录且未删除的投稿数；创作者比例分母';
COMMENT ON COLUMN hantang_dynamic.adm_uniseek_users.labeled_count IS '候选投稿中已有video_content_labels行的数量';
COMMENT ON COLUMN hantang_dynamic.adm_uniseek_users.decided_count IS '候选投稿中可确定是否虚拟歌手歌曲的数量；不再作为创作者比例分母';
COMMENT ON COLUMN hantang_dynamic.adm_uniseek_users.virtual_song_count IS '已收录未删除投稿中is_virtual_singer_song为真的数量；含混合演唱';
COMMENT ON COLUMN hantang_dynamic.adm_uniseek_users.chinese_virtual_song_count IS '已收录未删除投稿中is_chinese_virtual_singer_song为真的数量；多语含汉语也计入';
COMMENT ON COLUMN hantang_dynamic.adm_uniseek_users.is_virtual_singer_creator IS '生成列：虚拟歌手歌曲>=3且占已收录投稿至少一半，或虚拟歌手歌曲>=20';
COMMENT ON COLUMN hantang_dynamic.adm_uniseek_users.is_chinese_virtual_singer_creator IS '生成列：汉语虚拟歌手歌曲>=3且占已收录投稿至少一半，或汉语虚拟歌手歌曲>=20；为真时虚拟歌手创作者也必为真';
COMMENT ON COLUMN hantang_dynamic.adm_uniseek_users.rule_version IS '账号入选规则版本；当前仅v2：目标歌曲>=3且占已收录投稿>=50%，或目标歌曲>=20';
COMMENT ON COLUMN hantang_dynamic.adm_uniseek_users.label_max_labeled_at IS '本批已收录投稿计入标签中的最大labeled_at；均无标签时为NULL';
COMMIT;
