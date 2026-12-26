# VideoCard

歌曲列表 `/videos` 同样复用此卡片。可选 `titlePreview` 启用标题的 VideoInfo 懒加载预览及直接详情链接，`showHonor` 展示当前播放量的最高荣誉；均默认关闭，歌曲列表和 UniSeek 歌曲结果显式开启 `showHonor`，创作者投稿沿用原行为。

类型 Chip 按 `isSong` 显示：已判定为歌曲用绿色「歌曲」，已判定为非歌曲用中性「视频」，未打标或「不确定」不显示类型 Chip。荣誉与类型 Chip 并排成组，av 号单独展示。荣誉统一复用 `VideoHonor`：殿堂蓝、传说橙、神话紫，均为带奖杯图标的无边框 Tag / Chip；只显示最高一级，未达门槛或播放量缺失不展示。搜索以结果携带的 `payload.play` 判定，显式 NULL 不回退到旧兼容字段，也不额外请求快照。

从 UniSeek 原有的歌曲结果 Item 提取的共享歌曲卡片。联合搜索与创作者详情使用同一个组件，不复制第二套卡片展示；搜索的类型选择、关键词、排序和请求仍由搜索页管理。

```jsx
import VideoCard from './components/custom/VideoCard/VideoCard.jsx';

<VideoCard video={video} />
<VideoCard video={video} keyword="世末" showProducer showHonor />
```

- `video`：直接接受创作者分页投稿接口的行数据，含 `aid`、`title`、`pic`、`view`、`recordDate`、`pubdate`、`userId`、`isSong`。`isSong` 为 `是` / `否` / `不确定` / `null`。大整数 ID 使用十进制字符串。
- `keyword`：可选的搜索关键词，沿用已有纯文本切分高亮，正则特殊字符按字面处理，不注入 HTML。
- `showProducer`：默认关闭；参与作者模式下开启，显示实际上传者的 ProducerInfo。
- `showLike`：默认 `true`；歌曲列表传入 `false`，隐藏点赞指标及其提示，搜索和创作者投稿沿用默认展示。
- `favorite` / `like`：可选的额外累计指标。未提供字段时不显示该项，明确为 NULL 时显示 `—`；真实零显示 `0`。

保留原歌曲 Item 的 16:9 封面、类型 Chip、ID、标题和指标结构。封面和标题使用 `/videos/{aid}` 站内链接；标题两行省略，开口标点只在首行悬挂。封面为空或加载失败时使用图标占位。时间复用 RelativeTime，播放量提示注明接口提供的统计日期。配色、字重、圆角和阴影引用项目主题变量，标签无边框。

UniSeek 用 `videoCardFromSearchItem` 将 `id` / `coverUrl` 和 `payload.play`、`payload.isSong` 等字段适配为上述结构，优先使用 payload 中的值；显式 NULL 不回退到兼容字段中的旧值。创作者列表和歌曲列表直接传入原始行，不经过搜索接口或搜索 MOCK。卡片不请求视频基本信息或日指标；开启 ProducerInfo 时仅沿用该组件的账号资料请求。

创作者详情默认卡片模式，通过图标 Segmented 切换列表 / 卡片。网格按容器宽度排列多列，最小卡片宽度基准为 240px，窄屏可缩为一列；少量结果保留相同的列宽，不将单张卡片拉满桌面宽度。两种模式共用身份、排序、页码、每页条数和同一份响应；仅切换展示不重置查询或重新发请求。空数据、加载及错误状态在两种模式中分别显示。

预览入口：`/admin/design/components` 的 VideoCard，使用已有《世末歌者》公开样本，不编造播放量。页面入口：`/producers/396194`、`/uniseek?keyword=世末`；后者的查询数据仍取决于现有搜索接口 / MOCK 配置。
