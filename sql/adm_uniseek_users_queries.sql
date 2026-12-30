-- 只读查询示例。账号范围仍是当前ADM上传者；创作者分母是已收录未删除投稿。
-- 未打标进入collected_count，不进入歌曲数和两个歌曲分子。

-- 建表后、刷新前应为空表。刷新后按批次核对行数和两个标记人数。
SELECT count(*) AS user_rows FROM hantang_dynamic.adm_uniseek_users;
SELECT record_date, batch_id, rule_version, count(*) AS user_rows,
       count(*) FILTER (WHERE is_virtual_singer_creator) AS virtual_creators,
       count(*) FILTER (WHERE is_chinese_virtual_singer_creator) AS chinese_creators,
       min(computed_at) AS computed_at
FROM hantang_dynamic.adm_uniseek_users
GROUP BY record_date, batch_id, rule_version;

-- 核对漏斗计数。刷新成功后，后一层不应超过前一层。
SELECT count(*) FILTER (WHERE song_count > collected_count
                         OR virtual_song_count > song_count
                         OR chinese_virtual_song_count > virtual_song_count) AS funnel_mismatch
FROM hantang_dynamic.adm_uniseek_users;

-- 核对边界账号。v3 刷新成功后，共青团中央应为假，北山薇和洛天依应为真。
SELECT u.user_id, p.user_name, u.collected_count, u.song_count,
       u.virtual_song_count, u.chinese_virtual_song_count,
       u.is_virtual_singer_creator, u.is_chinese_virtual_singer_creator, u.rule_version
FROM hantang_dynamic.adm_uniseek_users AS u
LEFT JOIN hantang_dynamic.discovered_users AS p ON p.user_id = u.user_id
WHERE u.user_id IN (20165629, 33014488, 36081646)
ORDER BY u.user_id;

-- 默认创作者范围：虚拟歌手中文创作者。展示资料JOIN discovered_users，并要求可用头像。
SELECT u.user_id, p.user_name, p.face, p.fans,
       u.collected_count, u.song_count, u.chinese_virtual_song_count
FROM hantang_dynamic.adm_uniseek_users AS u
INNER JOIN hantang_dynamic.discovered_users AS p ON p.user_id = u.user_id
WHERE u.is_chinese_virtual_singer_creator
  AND p.face IS NOT NULL
  AND p.face ~ '[^[:space:]]'
ORDER BY p.fans DESC NULLS LAST, u.user_id DESC
LIMIT 50;

-- 虚拟歌手创作者范围。
SELECT u.user_id, p.user_name, p.fans, u.collected_count, u.song_count, u.virtual_song_count
FROM hantang_dynamic.adm_uniseek_users AS u
INNER JOIN hantang_dynamic.discovered_users AS p ON p.user_id = u.user_id
WHERE u.is_virtual_singer_creator
  AND p.face IS NOT NULL
  AND p.face ~ '[^[:space:]]'
ORDER BY p.fans DESC NULLS LAST, u.user_id DESC
LIMIT 50;

-- 首页站点汇总：请求路径只读这一行。
SELECT collected_count, song_count, virtual_song_count, chinese_virtual_song_count,
       adm_user_count, displayable_user_count, virtual_creator_count, chinese_creator_count,
       record_date, batch_id, computed_at
FROM hantang_dynamic.adm_uniseek_site_stats;

-- 全部可展示账号：当前ADM中出现、且有账号资料与可用头像。
SELECT u.user_id, p.user_name, p.fans, u.candidate_count, u.collected_count, u.song_count
FROM hantang_dynamic.adm_uniseek_users AS u
INNER JOIN hantang_dynamic.discovered_users AS p ON p.user_id = u.user_id
WHERE p.face IS NOT NULL
  AND p.face ~ '[^[:space:]]'
ORDER BY p.fans DESC NULLS LAST, u.user_id DESC
LIMIT 50;
