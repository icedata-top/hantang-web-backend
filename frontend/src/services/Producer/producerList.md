# 创作者列表 API

网页 `/producers` 使用 `GET /producers`，PROD 沿用同源 `/api` 前缀。不提供关键词、名称或 UID 搜索，查找具体创作者引导到 `/uniseek`。

## 收录与字段

读取 `hantang_dynamic.adm_uniseek_users`，再 JOIN `discovered_users` 取名称、头像、粉丝和认证。要求 `user_id > 0` 且头像含非空白字符。不再使用 `videos_filtered > 0`。不联查视频或 Daily，不受 UniSeek 的 20 位关键词结果上限限制。

`creatorScope` 为 `all`、`virtual_creator`、`chinese_virtual_creator`，缺省为中文创作者。显式非法值返回 400。前端未知 URL 值回到默认范围。

- `all`：当前账号统计中有行、且头像可用的账号。
- `virtual_creator`：再要求 `is_virtual_singer_creator`。
- `chinese_virtual_creator`：默认，再要求 `is_chinese_virtual_singer_creator`。

`videoCount` 为该账号已收录且未删除的 `collected_count`，不是账号全站总投稿数，也不是当前 ADM 候选数或旧的 `videos_filtered`。同时返回 `songCount`、`virtualSongCount`、`chineseVirtualSongCount`，分别对应已判定歌曲、虚拟歌手歌曲和虚拟歌手中文曲。不展示 `filtered_view`。粉丝数、头像和认证信息来自各自当前账号资料，不能当作同一天的历史快照。

响应沿用 `ResponseDTO`，`result` 包含 `page`、`pageSize`、`total`、`rows`。每行包含：

- `userId`：十进制字符串，保留 64 位 UID 精度。
- `name`、`face`、`sign`：名称、头像、简介。
- `fans`、`videoCount`：粉丝及收录投稿数，真实零保留，NULL 不补零。
- `songCount`、`virtualSongCount`、`chineseVirtualSongCount`：漏斗后三层计数，真实零保留。
- `level`、`officialRole`、`officialTitle`：账号等级与认证资料。
- `lastUpdated`：该账号资料更新时间，UTC ISO 字符串，可为 NULL。

不返回关注、来源账号、过滤通过率等采集字段。名称和头像复用 `ProducerInfo`，通过 `initialProducer` 提供本行完整公开资料，不为每一行额外请求账号信息；点击名称进入详情，悬停或聚焦查看资料浮层。

## 查询参数

- `creatorScope`：可选，`all`、`virtual_creator`、`chinese_virtual_creator`，默认最后一项。
- `minFans`：可选，非负 64 位整数，最低粉丝数，含边界。
- `minVideos`：可选，0 至 2147483647，最低已收录投稿数，含边界。
- `minSongCount`、`minVirtualSongCount`、`minChineseVirtualSongCount`：可选，0 至 2147483647，分别对应最低歌曲数、最低虚拟歌手歌曲数、最低虚拟歌手中文曲数，含边界。
- `sortBy`：`fans`（默认）、`videoCount`、`songCount`、`virtualSongCount`、`chineseVirtualSongCount`、`userId`。
- `order`：`desc`（默认）或 `asc`。粉丝数 NULL 在两种方向均排末尾，同值按 UID 降序稳定排列。
- `page`：从 1 开始的正整数，默认 1。
- `pageSize`：1–100，默认 20；页面提供 20 / 50 / 100。

数字使用绑定参数，排序字段与方向使用白名单。总数与分页数据在同一 SQL 快照中查询；越界页返回空行及真实总数，前端回到末页。零条结果仍为 HTTP 200。参数错误返回 400；查询失败或收录集合中同一 UID 重复返回 500，不暴露内部异常。

## 页面与验收

默认表格，支持卡片，两种展示保留 URL 中的筛选、排序、页码和每页条数，切换展示不重新查询。修改筛选、排序或条数回到第一页。界面支持中、英、日与窄屏；表格仅在自身区域横向滚动。加载、空结果和请求失败分别展示，错误可重试。没有搜索输入框。

PC 左侧筛选卡默认展开并吸顶，可收成窄栏，交互与歌曲列表相同：标题旁用 `MenuFoldOutlined` 收起，窄栏用 `MenuUnfoldOutlined` 展开；收起后保留未提交草稿与已应用条件。收起与展开使用 280ms 过渡，系统减少动态效果时关闭过渡。移动端（不超过 767px）默认折叠，从顶部入口打开左侧 Drawer。创作者范围采用竖向单选，默认「虚拟歌手中文创作者」，可切换「虚拟歌手创作者」或「全部可展示账号」。最低粉丝数、最低收录投稿数、最低歌曲数、最低虚拟歌手歌曲数、最低虚拟歌手中文曲数采用无边框 Select 档位，并保留「不限」。档位按当前可展示账号分布选取：粉丝 1,000 / 10,000 / 100,000 / 1,000,000；收录投稿 10 / 20 / 50 / 100 / 200；三类歌曲数 3 / 10 / 20 / 50 / 100。URL 仍接受任意合法整数，便于分享旧链接。排序采用无边框 Select。范围与数值筛选随「查询」提交。表格和卡片展示粉丝、收录投稿及漏斗后三层计数。表格或首排创作者卡片与左侧筛选卡顶边对齐，卡片列数按结果区可用宽度调整。

顶部简介合并当前结果总数，搜索、排序、方向、视图切换集中在同一栏目，不再重复「全部创作者 / 筛选结果」小标题。搜索按钮只显示放大镜图标，点击后弹出搜索框；回车或点击搜索后进入搜索结果页。收录条件、收录投稿数口径、缺失值及资料更新说明放进问号 Tooltip，支持悬停、聚焦与点击；各账号资料分别更新，不展示统一的统计日期。

「重置」仅撤销未提交修改，恢复最近一次已应用条件，不立即发起查询。「查询」在最后一次点击后 300ms 执行，相同条件也可刷新，从第 1 页开始；按钮带图标并居右，查询期间显示加载并禁用查询。修改条件、重置或卸载时取消待执行查询。移动端查询后收起抽屉；关闭抽屉、切换屏幕宽度或改变排序、页码及视图时，保留尚未提交的筛选草稿。

MOCK 仅使用仓库已有 COPY 账号的公开样本；`videoCount=5` 来自[记录实例](../../../../sql/examples/video_creator_sample.md)，不生成额外账号或计数。

验证：前端 `npm test`、`npm run build`；Java `ProducerListControllerTest` 及既有 `ProducerControllerTest` / `ProducerServiceTest`；SQL `sql/tests/producer_list.test.mjs` 使用独立 PGlite，覆盖收录条件、边界筛选、歌曲计数筛选、同值排序、NULL/0、大整数、分页及重复检测，不连接业务库。
