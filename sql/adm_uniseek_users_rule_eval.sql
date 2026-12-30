-- 只读评估默认中文创作者候选规则。不改表、不改生成列、不写库。
-- 样本名单见 doc/design/uniseek/creator-rule-samples.md。
-- 收集站不作为硬验收。页面继续只读窄表计数，不在请求路径扫描 processed_videos。
--
-- 对照后建议候选：目标歌曲 >= 3 且占已收录投稿 >= 35%，或目标歌曲 >= 20。
-- 30% 会把安徽共青团 15/49 ≈ 30.6% 放进默认列表；35% 仍能收入北山薇 17/45 ≈ 37.8%。
-- 整数写法：song_count_x * 20 >= collected_count * 7。
-- 两个标记必须一起改，否则可能出现中文创作者为真、虚拟歌手创作者为假。

-- 1. 当前 v2、30% 对照和 35% 候选的覆盖人数。
SELECT
    count(*) AS user_rows,
    count(*) FILTER (WHERE is_chinese_virtual_singer_creator) AS v2_chinese,
    count(*) FILTER (WHERE is_virtual_singer_creator) AS v2_virtual,
    count(*) FILTER (
        WHERE collected_count > 0
          AND (
              (chinese_virtual_song_count >= 3 AND chinese_virtual_song_count * 10 >= collected_count * 3)
              OR chinese_virtual_song_count >= 20
          )
    ) AS ratio30_chinese,
    count(*) FILTER (
        WHERE collected_count > 0
          AND (
              (chinese_virtual_song_count >= 3 AND chinese_virtual_song_count * 20 >= collected_count * 7)
              OR chinese_virtual_song_count >= 20
          )
    ) AS v3_chinese,
    count(*) FILTER (
        WHERE collected_count > 0
          AND (
              (virtual_song_count >= 3 AND virtual_song_count * 20 >= collected_count * 7)
              OR virtual_song_count >= 20
          )
    ) AS v3_virtual,
    count(*) FILTER (
        WHERE collected_count > 0
          AND chinese_virtual_song_count >= 3
          AND chinese_virtual_song_count * 20 >= collected_count * 7
          AND chinese_virtual_song_count < 20
          AND NOT is_chinese_virtual_singer_creator
    ) AS v3_new_by_ratio35,
    count(*) FILTER (
        WHERE is_chinese_virtual_singer_creator
          AND NOT (
              collected_count > 0
              AND (
                  (chinese_virtual_song_count >= 3 AND chinese_virtual_song_count * 20 >= collected_count * 7)
                  OR chinese_virtual_song_count >= 20
              )
          )
    ) AS v3_drop_chinese
FROM hantang_dynamic.adm_uniseek_users;

-- 2. 硬验收样本。expect=true 应收纳，expect=false 应排除。
--    候选规则下 mismatch 应为 0。不在窄表的账号单独列出，不算规则失败。
WITH samples AS (
    SELECT * FROM (VALUES
        (36081646::bigint, true,  '洛天依'),
        (123372, true,  '純白'),
        (9416977, true,  '坐标P'),
        (12836485, true,  '被遗忘者的哀伤'),
        (33014488, true,  '北山薇'),
        (545629, true,  '无名社'),
        (406948651, true,  '乐正绫'),
        (406948276, true,  '言和'),
        (15817819, true,  '星尘Official'),
        (406948857, true,  '乐正龙牙'),
        (406950978, true,  '墨清弦'),
        (406949083, true,  '徵羽摩柯'),
        (188839285, true,  '心华Official'),
        (277698869, true,  '海伊Official'),
        (326258472, true,  '忘川风华录'),
        (18075990, true,  '时之歌Project'),
        (3379951, true,  'ilem'),
        (341368, true,  'JUSF周存'),
        (12355462, true,  '鬼面P'),
        (893950, true,  '纳兰寻风'),
        (73783743, true,  '没有花香的HANA'),
        (890489, true,  '没有龟壳的乌龟'),
        (605473, true,  '雨狸'),
        (396194, true,  'COPY'),
        (157056, true,  '赛亚♂sya'),
        (12481783, true,  '动次打次的动点p'),
        (2679304, true,  '卦者那啥子靈風'),
        (15312, true,  '临时的Wing翼'),
        (473837611, false, '新华社'),
        (456664753, false, '央视新闻'),
        (229733301, false, '音乐私藏馆'),
        (161775300, false, '明日方舟'),
        (20165629, false, '共青团中央'),
        (1131457022, false, '人民日报'),
        (433587902, false, '央视频'),
        (222103174, false, '央视网'),
        (488055582, false, '新华网'),
        (330383888, false, '广东共青团'),
        (268810504, false, '安徽共青团'),
        (24832070, false, '江苏卫视'),
        (489412051, false, '哔哩哔哩晚会'),
        (9617619, false, '哔哩哔哩直播'),
        (8047632, false, '哔哩哔哩弹幕网'),
        (403748305, false, 'BML制作指挥部'),
        (1340190821, false, '崩坏星穹铁道'),
        (1636034895, false, '绝区零'),
        (57863910, false, '王者荣耀'),
        (32741563, false, '非人哉工作室'),
        (514978269, false, '时光代理人'),
        (1467772, false, '封茗囧菌'),
        (282994, false, '泠鸢yousa'),
        (168598, false, '逍遥散人'),
        (451931146, false, '玛珂娜'),
        (698029620, false, '兰音Reine')
    ) AS t(user_id, expect_include, label)
),
scored AS (
    SELECT
        s.user_id,
        s.label,
        s.expect_include,
        u.collected_count,
        u.chinese_virtual_song_count,
        u.virtual_song_count,
        u.is_chinese_virtual_singer_creator AS v2_chinese,
        (
            u.collected_count > 0
            AND (
                (u.chinese_virtual_song_count >= 3 AND u.chinese_virtual_song_count * 20 >= u.collected_count * 7)
                OR u.chinese_virtual_song_count >= 20
            )
        ) AS v3_chinese,
        (
            u.collected_count > 0
            AND (
                (u.virtual_song_count >= 3 AND u.virtual_song_count * 20 >= u.collected_count * 7)
                OR u.virtual_song_count >= 20
            )
        ) AS v3_virtual
    FROM samples s
    LEFT JOIN hantang_dynamic.adm_uniseek_users u ON u.user_id = s.user_id
)
SELECT
    user_id,
    label,
    expect_include,
    collected_count,
    chinese_virtual_song_count,
    CASE
        WHEN collected_count > 0
        THEN round(chinese_virtual_song_count::numeric / collected_count, 4)
    END AS chinese_ratio,
    v2_chinese,
    v3_chinese,
    v3_virtual,
    CASE
        WHEN collected_count IS NULL THEN 'missing_from_adm_users'
        WHEN v3_chinese IS DISTINCT FROM expect_include THEN 'v3_mismatch'
        WHEN v3_chinese AND NOT v3_virtual THEN 'chinese_without_virtual'
        ELSE 'ok'
    END AS check_result
FROM scored
ORDER BY expect_include DESC, check_result, user_id;

-- 3. 硬验收汇总。missing 只允许出现在本来就不在窄表的排除样本。
WITH samples AS (
    SELECT * FROM (VALUES
        (36081646::bigint, true), (123372, true), (9416977, true), (12836485, true),
        (33014488, true), (545629, true), (406948651, true), (406948276, true),
        (15817819, true), (406948857, true), (406950978, true), (406949083, true),
        (188839285, true), (277698869, true), (326258472, true), (18075990, true),
        (3379951, true), (341368, true), (12355462, true), (893950, true),
        (73783743, true), (890489, true), (605473, true), (396194, true),
        (157056, true), (12481783, true), (2679304, true), (15312, true),
        (473837611, false), (456664753, false), (229733301, false), (161775300, false),
        (20165629, false), (1131457022, false), (433587902, false), (222103174, false),
        (488055582, false), (330383888, false), (268810504, false), (24832070, false),
        (489412051, false), (9617619, false), (8047632, false), (403748305, false),
        (1340190821, false), (1636034895, false), (57863910, false), (32741563, false),
        (514978269, false), (1467772, false), (282994, false), (168598, false),
        (451931146, false), (698029620, false)
    ) AS t(user_id, expect_include)
),
scored AS (
    SELECT
        s.expect_include,
        u.user_id IS NULL AS missing,
        (
            u.collected_count > 0
            AND (
                (u.chinese_virtual_song_count >= 3 AND u.chinese_virtual_song_count * 20 >= u.collected_count * 7)
                OR u.chinese_virtual_song_count >= 20
            )
        ) AS v3_chinese
    FROM samples s
    LEFT JOIN hantang_dynamic.adm_uniseek_users u ON u.user_id = s.user_id
)
SELECT
    count(*) FILTER (WHERE expect_include) AS include_samples,
    count(*) FILTER (WHERE expect_include AND NOT missing AND v3_chinese) AS include_hit,
    count(*) FILTER (WHERE expect_include AND (missing OR NOT v3_chinese)) AS include_miss,
    count(*) FILTER (WHERE NOT expect_include) AS exclude_samples,
    count(*) FILTER (WHERE NOT expect_include AND (missing OR NOT v3_chinese)) AS exclude_hit,
    count(*) FILTER (WHERE NOT expect_include AND NOT missing AND v3_chinese) AS exclude_leak
FROM scored;

-- 4. 不在窄表、默认列表本来就不会出现的排除对照。
SELECT p.user_id, p.user_name, (u.user_id IS NOT NULL) AS in_adm_users
FROM hantang_dynamic.discovered_users p
LEFT JOIN hantang_dynamic.adm_uniseek_users u ON u.user_id = p.user_id
WHERE p.user_id IN (7584632, 401742377, 1955897084, 256667467)
ORDER BY p.user_id;

-- 5. 35% 候选相对 v2 新进入的中文创作者。先看高粉丝。
SELECT
    u.user_id,
    p.user_name,
    p.fans,
    p.official_role,
    p.official_title,
    u.collected_count,
    u.chinese_virtual_song_count,
    round(u.chinese_virtual_song_count::numeric / u.collected_count, 4) AS chinese_ratio
FROM hantang_dynamic.adm_uniseek_users u
JOIN hantang_dynamic.discovered_users p ON p.user_id = u.user_id
WHERE NOT u.is_chinese_virtual_singer_creator
  AND u.collected_count > 0
  AND u.chinese_virtual_song_count >= 3
  AND u.chinese_virtual_song_count * 20 >= u.collected_count * 7
  AND u.chinese_virtual_song_count < 20
ORDER BY p.fans DESC NULLS LAST, u.user_id
LIMIT 50;

-- 6. 新进入账号里，名称或认证像官媒、游戏、搬运、收集站的，便于人工抽查。
SELECT
    u.user_id,
    p.user_name,
    p.fans,
    p.official_title,
    u.collected_count,
    u.chinese_virtual_song_count,
    round(u.chinese_virtual_song_count::numeric / u.collected_count, 4) AS chinese_ratio
FROM hantang_dynamic.adm_uniseek_users u
JOIN hantang_dynamic.discovered_users p ON p.user_id = u.user_id
WHERE NOT u.is_chinese_virtual_singer_creator
  AND u.collected_count > 0
  AND u.chinese_virtual_song_count >= 3
  AND u.chinese_virtual_song_count * 20 >= u.collected_count * 7
  AND u.chinese_virtual_song_count < 20
  AND (
      p.official_role = 1
      OR p.user_name ~ '央视|新闻|新华|人民|共青团|日报|卫视|官方|纪录|原神|崩坏|星穹|明日方舟|鸣潮|收集|搬运'
      OR COALESCE(p.official_title, '') ~ '官方|新闻|央视'
  )
ORDER BY p.fans DESC NULLS LAST, u.user_id;

-- 7. 收集站只观察，不作为通过或失败条件。
SELECT
    u.user_id,
    p.user_name,
    u.collected_count,
    u.chinese_virtual_song_count,
    u.is_chinese_virtual_singer_creator AS v2_chinese,
    (
        u.collected_count > 0
        AND (
            (u.chinese_virtual_song_count >= 3 AND u.chinese_virtual_song_count * 20 >= u.collected_count * 7)
            OR u.chinese_virtual_song_count >= 20
        )
    ) AS v3_chinese
FROM hantang_dynamic.adm_uniseek_users u
JOIN hantang_dynamic.discovered_users p ON p.user_id = u.user_id
WHERE u.user_id IN (34727551, 439121174, 374727603, 282481375)
ORDER BY u.user_id;

-- 8. 已确认的 v3 生成列写法。已有 v2 表请执行 adm_uniseek_users_migrate_v3.sql，不要在本文件改表。
-- is_virtual_singer_creator:
--   collected_count > 0 AND ((virtual_song_count >= 3 AND virtual_song_count * 20 >= collected_count * 7) OR virtual_song_count >= 20)
-- is_chinese_virtual_singer_creator:
--   collected_count > 0 AND ((chinese_virtual_song_count >= 3 AND chinese_virtual_song_count * 20 >= collected_count * 7) OR chinese_virtual_song_count >= 20)
-- 页面 WHERE 仍读这两个生成列。rule_version 为 3。
