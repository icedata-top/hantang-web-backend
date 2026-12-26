# 创作者详情 API

日期：2026-10-29。网页路径 `/producers/:userId`。DEV 请求本机后端，PROD 默认增加 `/api` 前缀；以下为不含前缀的后端路径。

## 账号基本信息

`GET /producers/{userId}/info`

例如 `/producers/396194/info`。`userId` 必须为无前导零的正 64 位整数。

读取 `hantang_dynamic.discovered_users` 的公开账号字段，并 LEFT JOIN `adm_uniseek_users` 取漏斗计数。响应 `result` 包含：

- `userId`：十进制字符串，避免浏览器大整数精度损失。
- `name`、`face`、`sign`：用户名、头像、个人简介。
- `fans`、`level`、`officialRole`、`officialTitle`：本条账号资料的粉丝数、等级及认证信息。NULL 保留，真实 0 保留。
- `lastUpdated`：本条账号资料更新时间，UTC ISO 时间字符串；与视频投稿时间、播放快照日期分别显示。
- `collectedCount`、`songCount`、`virtualSongCount`、`chineseVirtualSongCount`：该账号作为上传者的已收录投稿、歌曲、虚拟歌手歌曲、虚拟歌手中文曲。账号不在当前 ADM 统计中时这四项为 NULL，不现场重算。

不返回采集关注状态、过滤通过率、来源用户等运维字段。资料不存在返回 404；不调用哔哩哔哩 API 判断账号是否存在。发现多条同 ID 资料时返回 500，不任取一行。详情页在账号统计四项都有值时展示漏斗；任一项为 NULL 时不展示漏斗，也不现场重算。

## 播放荣誉分布

`GET /producers/{userId}/honors`，ID 校验与基本信息接口一致。账号资料缺失时仍可查询。

只统计该账号作为第一作者、已收录且未删除的投稿，不按 `staff` 展开。播放量取该视频最新日期快照的 `view`，与投稿列表相同；不取历史最大播放量。一次返回三个范围：

- `all`：全部已收录未删除的第一作者投稿。
- `virtualSong`：其中 `is_virtual_singer_song` 为真的投稿。
- `chineseVirtualSong`：其中 `is_chinese_virtual_singer_song` 为真的投稿。

每个范围包含 `known`、`missing`、`below`、`hall`、`legend`、`myth`。`known` 是环形图分母，等于有有效非负播放量的投稿数。缺少播放量或播放量为负的计入 `missing`，不进入分母。每个视频只计入达到的最高一级：未达殿堂、殿堂、传说、神话，阈值含等号，分别为不足 10 万、10 万、100 万、1000 万。查询按 `user_id` 过滤，超时 8 秒。

## 账号历史变化

`GET /producers/{userId}/history`，ID 校验与基本信息接口一致。

只读 `hantang_dynamic.user_profile_history`，按原始 `recorded_at` 升序一次读取该账号的全部已有快照；响应为 `{ userId, rows }`，`userId` 是十进制字符串。每条记录包括 `recordedAt`（UTC ISO 字符串，保留数据库微秒）、`name`、`face`、`sign`、`fans`、`level`、`officialRole`、`officialTitle`。NULL、空字符串与真实 0 分别保留。无记录返回 200 和空数组，不依赖当前账号资料是否存在；查询失败返回 500。查询使用绑定 UID、5 秒超时及只读事务，不调用上游 API，不从当前资料合成历史。线上已核实有 `(user_id, recorded_at DESC)` 索引；未修改业务库结构。

详情页粉丝数旁的「历史变化」按钮打开右侧 Drawer，按需请求，关闭或切换账号时取消旧请求。首层直接显示首末快照粉丝数、两端差值及最近在前的变更记录；记录按每页 20 条在同一个 Drawer 内翻页，比较在分页前完成，跨页不丢失相邻快照。昵称、签名、头像、等级、认证类型和头衔的前后值完整内联展示，头像不提供二次预览弹窗；最早快照显示完整资料并标为首次收录。

资料新增或变化会触发快照，记录不是每日采样。时间显示为北京时间的快照入库时间；粉丝增减只比较相邻记录，不算每日增长，不补日历空缺或将缺失值当零。同一时刻的多条快照先后未知，连同紧接它们的一条记录均展示完整资料而不推断增减。加载、错误重试、成功但无记录单独呈现。MOCK 仅提供 2026-11-30 只读核实的 COPY 的 8 条历史样本，明确显示样本说明，不把当前资料拼成历史。

## 分页投稿列表

`GET /producers/{userId}/videos?sortBy=pubdate&order=desc&role=uploader&page=1&pageSize=20`

- `userId`：路径参数，被查询的创作者用户 ID，与上面的 ID 规则一致。
- `sortBy`：`pubdate`（投稿时间，默认）或 `view`（播放量）。
- `order`：`asc`（升序）或 `desc`（降序，默认）。
- `role`：`uploader`（第一作者，默认）严格匹配 `processed_videos.user_id`；`staff`（参与作者）严格匹配 `processed_videos.staff` 数组成员。两种角色分别查询，不做 OR 合并，不排除同时满足两种身份的视频。
- `page`：正整数，从 1 开始，默认 1。
- `pageSize`：1–100，默认 20。前端提供 10 / 20 / 50 / 100。

静态信息只来自 `processed_videos`，不回退到 `video_static`。列表 LEFT JOIN `video_content_labels` 取 `is_song`，不按歌曲过滤。按此次业务约定展示 `user_id` / `staff` 对应的身份，不推断词曲、调教等具体角色，也不推断未收录作品或 NULL staff 的完整名单。不擅自追加尚未确认的上游过滤标记规则。

播放量读取**每个视频各自最新日期**的 `video_daily.view`，响应同时返回 `recordDate`。不取历史最大播放量，不以较早的非 NULL 值补最新快照的 NULL；没有快照时播放量和日期均为 NULL。升序和降序都把 NULL 排在末尾，同值按 `aid ASC` 稳定排序。

响应 `result` 包含：`userId`、`sortBy`、`order`、`role`、`page`、`pageSize`、`total`、`rows`。每行字段：

- `aid`、`userId`：十进制字符串；`userId` 是该视频上传者，可跳转其创作者详情。
- `bvid`、`title`、`pic`：BV 号、标题、封面。
- `pubdate`：秒级 Unix 投稿时间戳；前端以北京时间显示。
- `view`、`recordDate`：最新已收录累计播放量及对应日期，均可为 NULL。
- `isSong`：`video_content_labels.is_song`，取值为 `是` / `否` / `不确定`；没有标签行时为 NULL。卡片仅在 `是` 时标【歌曲】，`否` 时标【视频】，其余不标类型。

总数和分页数据在同一 SQL 语句、同一数据库快照中查询。页码超出范围返回空 `rows` 并保留真实 `total`；总数为 0 也是 200。账号资料缺失不阻止查询关联的视频。发现重复视频资料或当前页视频的最新日快照重复时返回 500，避免静默合并歧义数据。

部署前应核实查询索引：`processed_videos(user_id)`、`staff` 的 GIN 索引和 `video_daily(aid, record_date DESC)`。本次未连接业务数据库核验执行计划，也未创建或修改线上索引。

## 错误与界面

沿用 `ResponseDTO`：`code`、`timestamp`、`msg`、`result`；成功 HTTP 200，错误 HTTP 400 / 404 / 500。

- 参数格式、枚举或分页范围不合法：400，在访问数据库前拒绝；SQL 排序片段只由白名单生成，ID、分页均绑定参数。
- 账号资料未收录：基本信息接口 404；页面保留资料缺失提示和投稿列表。
- 服务或网络失败：页面允许分别重试资料和列表，不显示成无投稿。

投稿区提供列表与卡片两种展示，用带图标和提示的 Ant Design Segmented 切换，默认卡片。卡片从 UniSeek 原歌曲 Item 提取为共享 [VideoCard](../../components/custom/VideoCard/README.md)，桌面端按容器宽度展示多列，窄屏自动减列；列表保留表格及表头排序。卡片直接使用本接口行数据，播放量缺失显示 `—`，不请求额外的视频数据；参与作者模式显示实际投稿人的 ProducerInfo。

两种展示共用作者身份、排序字段、升降序及分页；切换展示不改变查询、页码或每页条数，也不重新请求接口。改变身份、排序或每页条数仍回到第一页；切换条件和创作者时取消旧请求，避免迟到的响应覆盖新结果。封面与标题链接使用 `/videos/{aid}`。支持中英文，窄屏表格在自身区域横向滚动。加载、成功但无记录和请求错误在两种展示中分别处理。

MOCK 仅使用仓库已有 COPY / 世末歌者的公开样本，播放量保持缺失；staff 无已提供样本，因此显示没有匹配的已收录参与投稿，不编造视频或计数。

## 验证

不连接业务数据库的后端测试：`mvn test-compile org.apache.maven.plugins:maven-surefire-plugin:3.2.5:test -Dtest=ProducerServiceTest,ProducerControllerTest`。

SQL 语义验证：`PGLITE_MODULE_PATH=/path/to/@electric-sql/pglite/dist/index.js node sql/tests/producer_videos.test.mjs`。测试使用独立内存 PostgreSQL，覆盖角色分离、四种排序、同值顺序、分页、最新快照、NULL、真实 0 和重复记录。
