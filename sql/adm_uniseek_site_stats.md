# UniSeek 首页站点级漏斗汇总

更新：2026-12-30。状态：代码已增加本表，并让账号刷新过程同时重写这一行。账号规则升到 v3 后，须重装刷新过程并再刷新一次，首页创作者人数才会按 35% 更新。首页请求只读本表，不扫描 `processed_videos`。

首次安装：[adm_uniseek_site_stats_install.sql](adm_uniseek_site_stats_install.sql)。文档版 DDL 见 [adm_uniseek_site_stats.sql](adm_uniseek_site_stats.sql)。授权见 [adm_uniseek_site_stats_permissions.sql](adm_uniseek_site_stats_permissions.sql)。刷新过程仍是 [adm_uniseek_users_refresh_install.sql](adm_uniseek_users_refresh_install.sql)。只读查询附在 [adm_uniseek_users_queries.sql](adm_uniseek_users_queries.sql)。

应用账号 `app_icedata_web` 对 schema `hantang_dynamic` 有 USAGE，没有 CREATE。建表、安装刷新过程和刷新须由对象所有者或有相应权限的管理员执行。建表后只授予此表 SELECT。

## 口径

首页主数字使用当前默认范围：

- 「收录歌曲」：已收录且未删除投稿中，`is_chinese_virtual_singer_song` 为真的数量。
- 「收录创作者」：当前 ADM 上传账号中，头像可用且 `is_chinese_virtual_singer_creator` 为真的数量。

悬停或聚焦漏斗：

- 投稿侧：投稿数、歌曲数、虚拟歌手歌曲数、虚拟歌手中文曲数。投稿数是本站已收录且未删除的 `processed_videos`，含非 ADM 上传账号，不含已删除投稿。
- 创作者侧：当前搜索集上传账号、可展示账号、可展示的虚拟歌手创作者、可展示的虚拟歌手中文创作者。

未打标和不确定不进入歌曲后三层。这些数字不是哔哩哔哩全站总量。`SUM(adm_uniseek_users.collected_count)` 只覆盖当前 ADM 上传账号，不能代替全站投稿数。

## 业务库操作

在业务库 `hantang` 使用建表时的管理账号，不要用 `app_icedata_web`。账号表若尚未完成 `song_count` 迁移，先按[账号表说明](adm_uniseek_users.md)做完。下面四步按顺序执行。

1. 完整选中并执行 [adm_uniseek_site_stats_install.sql](adm_uniseek_site_stats_install.sql)。
2. 完整选中并执行 [adm_uniseek_site_stats_permissions.sql](adm_uniseek_site_stats_permissions.sql)。末尾两列应均为 true。
3. 完整选中并执行 [adm_uniseek_users_refresh_install.sql](adm_uniseek_users_refresh_install.sql)。必须重装过程；只 CALL 旧过程不会写入站点汇总。
4. 再执行：

```sql
CALL hantang_dynamic.adm_refresh_uniseek_users();
```

这次刷新会汇总全部已收录未删除投稿，可能比只重算账号表更久。失败则整笔回滚。成功后核对：

```sql
SELECT collected_count, song_count, virtual_song_count, chinese_virtual_song_count,
       adm_user_count, displayable_user_count, virtual_creator_count, chinese_creator_count,
       record_date, batch_id, computed_at
FROM hantang_dynamic.adm_uniseek_site_stats;
```

应恰好一行。后一层不应超过前一层。`chinese_virtual_song_count` 和 `chinese_creator_count` 分别是首页两个主数字。

若客户端提示 `current transaction is aborted`，先单独执行 `ROLLBACK;`，再定位最初错误。

刷新完成后再重启后端，使 `/home/indicator` 读到新表。接口结果缓存 1 小时；重启会清空该缓存。
