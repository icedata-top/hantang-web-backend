# 歌曲列表

页面 `/videos`，导航「歌曲」进入。默认表格、播放量降序；表格在歌曲标题左侧展示封面，缺图时显示占位；卡片复用 VideoCard。标题与封面点击直接进入 `/videos/:aid`，悬停或键盘聚焦复用 VideoInfo，投稿人复用 ProducerInfo。筛选、排序、页码和布局保存在 URL；切换布局不重新请求列表。PC 左侧筛选卡默认展开并吸顶，可用图标收起为窄栏后再展开，栏宽与内容使用非直线过渡；移动端默认折叠，点击入口打开左侧 Drawer。两端及收起状态都保留同一组草稿与已应用条件。

顶部介绍合并当前结果总数，搜索、排序、视图切换集中在同一栏目，移动端筛选入口也位于顶部。搜索按钮只显示放大镜图标，点击后弹出搜索框；回车或点击搜索后进入搜索结果页。收录口径、统计日期及快照说明收进问号提示，支持悬停、聚焦和点击；右侧正文直接从表格或歌曲卡片开始，与左侧筛选卡顶边对齐。

筛选提供「视频范围」「投稿日期」「荣誉」「分区限定」。内容范围与 UniSeek 相同，使用竖向单选：「全部视频」「虚拟歌手歌曲」「虚拟歌手中文曲」，默认第三项。日期范围和分区 Select 使用无边框控件，荣誉使用竖向单选；殿堂、传说、神话选项直接展示对应 Chip。页面不提供最低播放量筛选，旧 URL 的 `minView` 被忽略，避免产生不可见条件；后端接口仍保留该参数。日期标签不附加时区备注，查询口径仍按北京时间。

「重置」只撤销未提交修改，恢复最近一次已应用条件，不立即查询。「查询」在最后一次点击 300ms 后生效，连续点击合并；修改条件、重置或卸载会取消待执行查询。按钮分别使用 Secondary / Primary，带图标并居右；查询期间显示加载并禁用查询。相同条件也可重新查询，从第 1 页开始；移动端查询后关闭抽屉。

列表页的表格与卡片仅展示播放、收藏指标，隐藏点赞数及点赞排序；旧 URL 的 `sortBy=like` 回退到播放量。接口仍保留点赞字段与排序能力。

## GET /videos

使用现有 ResponseDTO，`result` 为 `{ page, pageSize, total, recordDate, rows }`。

- `startDate` / `endDate`：可选 `YYYY-MM-DD`，支持单边范围，2009–2100。按北京时间包含起止日，SQL 使用 `[开始日00:00, 结束日次日00:00)` 的 Unix 秒区间。
- `honor`：默认 `all`；`none` 为 `[0,100000)`，`hall` 为 `[100000,1000000)`，`legend` 为 `[1000000,10000000)`，`myth` 为 `≥10000000`。互斥最高荣誉，不将播放缺失归入未达殿堂。
- `typeId`：可选正整数，沿用站内 `processed_videos.type_id` 的历史二级分区 ID（如 30：VOCALOID·UTAU），不是 tid_v2。
- `contentScope`：`all` / `virtual_song` / `chinese_virtual_song`，缺省为 `chinese_virtual_song`。非法值返回 400。
- `minView`：可选非负整数，含下限，与荣誉条件取交集。
- `sortBy`：`view`（默认）、`pubdate`、`favorite`、`like`。
- `order`：`desc`（默认）或 `asc`。缺失值始终排末尾，同值按 aid 降序。
- `page`：正整数，默认 1；`pageSize`：1–100，默认 20，页面提供 20 / 50 / 100。

每行包含 `aid, bvid, title, pic, pubdate, userId, view, favorite, like, coin, recordDate, isSong`。aid / userId 用十进制字符串，避免前端丢失 64 位精度；pubdate 为 Unix 秒；累计指标保留 NULL / 真实零。`recordDate` 为匹配结果的统一快照日期，空匹配时为 null。`isSong` 来自 `video_content_labels.is_song`，没有标签行时为 null。

列表以 `hantang_dynamic.adm_uniseek_videos` 为候选集，沿用其发布资格（未删除、来源日累计收藏严格大于 100），没有 UniSeek 关键词搜索的 1,000 条上限。默认及两个虚拟歌手范围再按 `video_content_labels` 的生成列筛选，口径与 UniSeek 相同：混合演唱计入虚拟歌手歌曲，多语含汉语即可进入中文范围；未打标、未知或明确不符合条件的投稿不进入这两个范围，结果为空时不回退到全部视频。三种范围都 LEFT JOIN 标签表以返回 `isSong`；「全部视频」的入选条件仍不依赖标签，未打标投稿继续出现。旧点赞版的[数据库迁移与重刷步骤](../../../../sql/adm_uniseek_videos_favorite_migration.md)需要由维护者执行。仅在选择分区时通过 aid 的 EXISTS 查询基础资料，不关联 video_daily。总数与分页在同一 SQL 快照中查询；越界页仍返回正确 total，前端自动退到末页。跨请求若发生重新发布或标签更新，结果及总数可能变化。

页面标题和列表表头跟随已应用的内容范围：默认及两个虚拟歌手范围为「歌曲」，「全部视频」为「视频」。卡片类型 Chip 仍按每条投稿的 `isSong` 显示。

非法参数返回 400；数据库失败/超时返回 500，页面保留独立错误和重试入口，不伪装为空结果。查询设 5 秒超时。MOCK 仅使用现有已记录的世末歌者资料，不生成虚构累计指标。

必要验证：前端 `npm test` / `npm run build`；后端 JUnit `VideoListControllerTest`；`sql/tests/video_list.test.mjs` 用 PGlite 执行真实查询模板验证日期、荣誉边界、分区、三种内容范围、NULL、分页及空页总数。
