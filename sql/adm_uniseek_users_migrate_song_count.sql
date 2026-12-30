-- 已有v2表增加song_count。完整选中执行。不要对空库或尚未升到v2的表执行。
-- 先去掉旧计数检查，因为新增列暂为0，而已有virtual_song_count可能大于0。
-- 执行后必须立刻重装刷新过程并CALL；刷新成功后再执行adm_uniseek_users_migrate_song_count_constraints.sql。
-- 须由对象所有者或有ALTER权限的管理员执行，不要用app_icedata_web。
BEGIN;
ALTER TABLE hantang_dynamic.adm_uniseek_users DROP CONSTRAINT adm_uniseek_users_count_ck;
ALTER TABLE hantang_dynamic.adm_uniseek_users ADD COLUMN song_count integer NOT NULL DEFAULT 0 CHECK (song_count >= 0);
ALTER TABLE hantang_dynamic.adm_uniseek_users ALTER COLUMN song_count DROP DEFAULT;
COMMENT ON COLUMN hantang_dynamic.adm_uniseek_users.song_count IS '已收录未删除投稿中is_song为是的数量；未打标和不确定不计入';
COMMENT ON TABLE hantang_dynamic.adm_uniseek_users IS 'UniSeek当前账号统计与创作者标记；每user_id一行，账号范围来自当前ADM上传者；分母为已收录未删除投稿；不保存账号资料';
COMMIT;
