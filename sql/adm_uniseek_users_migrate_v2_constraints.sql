-- v2刷新成功后执行：确认全部为rule_version=2，再补计数检查。完整选中执行。
BEGIN;
ALTER TABLE hantang_dynamic.adm_uniseek_users ADD CONSTRAINT adm_uniseek_users_rule_version_check CHECK (rule_version = 2);
ALTER TABLE hantang_dynamic.adm_uniseek_users ADD CONSTRAINT adm_uniseek_users_count_ck CHECK (
    labeled_count <= candidate_count
    AND decided_count <= labeled_count
    AND virtual_song_count <= collected_count
    AND chinese_virtual_song_count <= virtual_song_count
);
COMMIT;
