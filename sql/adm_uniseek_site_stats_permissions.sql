-- 在应用连接的同一个数据库中，由表所有者或有授权权限的管理员执行。
-- 仅授予此表SELECT；刷新写入由维护账号执行。其他环境请替换实际应用角色名。
BEGIN;
GRANT SELECT ON TABLE hantang_dynamic.adm_uniseek_site_stats TO app_icedata_web;
COMMIT;
SELECT has_schema_privilege('app_icedata_web', 'hantang_dynamic', 'USAGE') AS schema_usage,
       has_table_privilege('app_icedata_web', 'hantang_dynamic.adm_uniseek_site_stats', 'SELECT') AS table_select;
