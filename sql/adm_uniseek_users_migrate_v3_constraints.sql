-- v3刷新成功后执行：确认全部为rule_version=3。完整选中执行。
BEGIN;
ALTER TABLE hantang_dynamic.adm_uniseek_users ADD CONSTRAINT adm_uniseek_users_rule_version_check CHECK (rule_version = 3);
COMMIT;
