# UniSeek 账号统计窄表与创作者标记

更新：2026-12-30。状态：代码已升为 v3，占比阈值 35%，并保留目标歌曲不少于 20 首的或条件。业务库若仍是 v2，须由维护账号按下面步骤迁移、重装刷新过程、刷新并补约束。页面继续读生成列。定时刷新尚未注册。后续参与作者和定时任务见[创作者与收录展示后续](../doc/todo/uniseek-creator-scope.md)。

首次安装：[adm_uniseek_users_install.sql](adm_uniseek_users_install.sql)。已有 v2 表执行 [adm_uniseek_users_migrate_v3.sql](adm_uniseek_users_migrate_v3.sql)，刷新成功后再执行 [adm_uniseek_users_migrate_v3_constraints.sql](adm_uniseek_users_migrate_v3_constraints.sql)。文档版 DDL 见 [adm_uniseek_users.sql](adm_uniseek_users.sql)。只读查询见 [adm_uniseek_users_queries.sql](adm_uniseek_users_queries.sql)。刷新过程见 [adm_uniseek_users_refresh_install.sql](adm_uniseek_users_refresh_install.sql)。首页站点汇总见 [adm_uniseek_site_stats.md](adm_uniseek_site_stats.md)。规则样本见 [creator-rule-samples.md](../doc/design/uniseek/creator-rule-samples.md)。

应用账号 `app_icedata_web` 对 schema `hantang_dynamic` 有 USAGE，没有 CREATE，也不能 ALTER 此表。建表、迁移和安装刷新过程须由对象所有者或有相应权限的管理员执行。建表后执行 [授权脚本](adm_uniseek_users_permissions.sql)，只授予此表 SELECT。应用账号不执行刷新。

## 已冻结结论

2026-12-30 确认 v3：

- 窄表 `hantang_dynamic.adm_uniseek_users`，每个当前 ADM 上传 `user_id` 一行。列表再 JOIN `discovered_users` 取名称、头像、粉丝。
- 不把标记写进 `discovered_users`，不改投稿标签表，不复制账号资料做成宽表。
- 统计对象是上传账号，不按 `staff` 展开。
- 分母是已收录投稿：该账号在 `processed_videos` 中作为上传者、且未删除的投稿。未进入当前 ADM、尚未打标的投稿都进入分母。这不是 B 站全站历史投稿占比。
- 分子是这些已收录投稿中，已判定为虚拟歌手歌曲或汉语虚拟歌手歌曲的数量。未打标不进入分子。
- 两个标记为包含关系，由生成列计算：
  - `is_virtual_singer_creator`：虚拟歌手歌曲 ≥ 3 且占已收录投稿 ≥ 35%，或虚拟歌手歌曲 ≥ 20。
  - `is_chinese_virtual_singer_creator`：汉语虚拟歌手歌曲 ≥ 3 且占已收录投稿 ≥ 35%，或汉语虚拟歌手歌曲 ≥ 20。
- 已收录投稿数为 0 时两个标记均为假。中文创作者必为虚拟歌手创作者。接受歌曲数达到 20 但占比低于 35% 的账号。
- `candidate_count` / `labeled_count` / `decided_count` 仍记录当前 ADM 候选集，不再作为创作者比例分母。
- 创作者列表和 UniSeek 创作者搜索默认只展示虚拟歌手中文创作者，可切换到虚拟歌手创作者、全部可展示账号。展示仍要求 `user_id > 0` 且头像含非空白字符。
- 合格歌曲不因上传账号未入选而被歌曲搜索排除。
- 不做账号级人工白名单。投稿标签纠正后，账号标记随重算更新。

规则版本 `rule_version = 3`。整数写法：`song_count_x * 20 >= collected_count * 7`。页面继续读两个生成列，不必为这个或条件改查询形态。30% 会把安徽共青团 `268810504` 的 15/49 ≈ 30.6% 放进默认列表，因此采用 35%。

## 表定位与窄表选择

完整表名为 `hantang_dynamic.adm_uniseek_users`。账号范围仍是当前 ADM 上传者，所以继续使用 `adm_` 前缀。持久内容判断仍只保存在 `video_content_labels`。

每个当前 ADM 上传账号一行，包括两个标记均为假的账号。没有进入当前 ADM 的账号不写入本表。

不建立指向 `adm_uniseek_videos`、`processed_videos` 或 `discovered_users` 的外键。ADM 每日换批；已收录投稿和账号资料独立更新。

名称、头像、签名、粉丝、等级和认证继续读 `discovered_users`。

## 字段与缺失语义

- `user_id bigint`：主键，正整数，上传账号。
- `candidate_count integer`：该账号在当前 ADM 中的投稿数，必须大于 0。
- `collected_count integer`：已收录且未删除的上传投稿数，创作者比例分母。允许为 0。
- `labeled_count integer`：ADM 候选中已有标签行的数量。
- `decided_count integer`：ADM 候选中可确定是否虚拟歌手歌曲的数量。
- `song_count integer`：已收录未删除投稿中 `is_song = 是` 的数量。未打标和不确定不计入。
- `virtual_song_count integer`：已收录未删除投稿中 `is_virtual_singer_song` 为真的数量，含混合演唱。
- `chinese_virtual_song_count integer`：已收录未删除投稿中 `is_chinese_virtual_singer_song` 为真的数量，多语含汉语也计入。
- `is_virtual_singer_creator boolean`：存储生成列，等价于 `collected_count > 0 AND ((virtual_song_count >= 3 AND virtual_song_count * 20 >= collected_count * 7) OR virtual_song_count >= 20)`。
- `is_chinese_virtual_singer_creator boolean`：存储生成列，将分子换成汉语虚拟歌手歌曲数。
- `record_date date`、`batch_id uuid`：本批统计所依据的 ADM 来源日与发布批次。
- `rule_version smallint`：当前仅 3。
- `label_max_labeled_at timestamptz`：已收录投稿计入标签的最大 `labeled_at`。
- `computed_at timestamptz`：本批写入时间。

计数均为真实零或正数。两个生成列由数据库在写入计数时计算，刷新不得 INSERT/UPDATE 它们。改写生成列后，已有行的标记会立刻按新规则重算；`rule_version` 和首页站点汇总要等刷新后才变成 3 和新人数。

## 刷新

过程仍为 `hantang_dynamic.adm_refresh_uniseek_users()`。当前没有 CRON。

口径：

1. 用当前已发布 `adm_uniseek_videos` 确定账号范围，并统计 `candidate_count` / `labeled_count` / `decided_count`。
2. 按这些 `user_id` 汇总 `processed_videos` 中未删除投稿，得到 `collected_count`、`song_count` 和两个歌曲分子。
3. 在一个事务中替换本表全部行，并重写首页站点汇总一行；失败保留上一批。
4. ADM 必须非空，且只有一个 `record_date` / `batch_id`。
5. ADM 换批、已收录投稿变化或标签更新后需要重算。
6. 站点汇总安装完成前，不要重装会写入该表的刷新过程。
7. 刷新过程写入 `rule_version = 3`。升到 v3 后必须重装过程，旧过程仍会写 2。

### 已有 v2 表升到 v3

在业务库 `hantang`，使用建表时的管理账号，不要用 `app_icedata_web`。四步按顺序做完，中间不要停在“已改表、未刷新”。已有 v2 表不要执行首次安装脚本。

1. 完整选中并执行 [adm_uniseek_users_migrate_v3.sql](adm_uniseek_users_migrate_v3.sql)。此时两个生成列已按 35% 重算，但 `rule_version` 仍为 2，首页汇总仍是旧人数。
2. 完整选中并执行 [adm_uniseek_users_refresh_install.sql](adm_uniseek_users_refresh_install.sql)。必须重装过程；只 CALL 旧过程不会把 `rule_version` 写成 3。
3. 再执行：

```sql
CALL hantang_dynamic.adm_refresh_uniseek_users();
```

这次刷新要汇总 `processed_videos`。失败则整笔回滚，需要排除错误后重跑 CALL。

4. 刷新成功后执行 [adm_uniseek_users_migrate_v3_constraints.sql](adm_uniseek_users_migrate_v3_constraints.sql)，再核对：

```sql
SELECT record_date, batch_id, rule_version, count(*) AS user_rows,
       count(*) FILTER (WHERE is_virtual_singer_creator) AS virtual_creators,
       count(*) FILTER (WHERE is_chinese_virtual_singer_creator) AS chinese_creators,
       min(computed_at) AS computed_at
FROM hantang_dynamic.adm_uniseek_users
GROUP BY record_date, batch_id, rule_version;

SELECT user_id, collected_count, song_count, virtual_song_count, chinese_virtual_song_count,
       is_virtual_singer_creator, is_chinese_virtual_singer_creator
FROM hantang_dynamic.adm_uniseek_users
WHERE user_id IN (20165629, 33014488, 36081646, 268810504)
ORDER BY user_id;
```

2026-12-30 只读评估：v2 中文创作者 1,085，虚拟歌手创作者 1,762；按 35% 候选，中文创作者 1,443，虚拟歌手创作者 2,271，中文创作者净增 358、掉出 0。样本回归：应收 28/28，应排 26/26。边界账号：共青团中央 `20165629` 应为假，北山薇 `33014488` 17/45 ≈ 37.8% 应为真，洛天依 `36081646` 靠不少于 20 首应为真，安徽共青团 `268810504` 15/49 ≈ 30.6% 应为假。这些数字只描述该次只读结果；刷新后以库内实数为准。

若客户端提示 `current transaction is aborted`，先单独执行 `ROLLBACK;`，再定位最初错误。

列表「收录投稿」、最低收录投稿数和 UniSeek 创作者 `videoCount` 继续读 `collected_count`。详情接口同时返回四层计数。

## 应用账号授权

建表或迁移后，在 Java 连接的同一个数据库执行 [adm_uniseek_users_permissions.sql](adm_uniseek_users_permissions.sql)。末尾只读检查的两列应均为 true。
