-- song_count刷新成功后执行：补上含歌曲数的计数检查。完整选中执行。
BEGIN;
ALTER TABLE hantang_dynamic.adm_uniseek_users ADD CONSTRAINT adm_uniseek_users_count_ck CHECK (
    labeled_count <= candidate_count
    AND decided_count <= labeled_count
    AND song_count <= collected_count
    AND virtual_song_count <= song_count
    AND chinese_virtual_song_count <= virtual_song_count
);
COMMIT;
