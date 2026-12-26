/**
 * @typedef {Object} HomeVideoFunnel
 * @property {number} collectedCount
 * @property {number} songCount
 * @property {number} virtualSongCount
 * @property {number} chineseVirtualSongCount
 */

/**
 * @typedef {Object} HomeCreatorFunnel
 * @property {number} admUserCount
 * @property {number} displayableUserCount
 * @property {number} virtualCreatorCount
 * @property {number} chineseCreatorCount
 */

/**
 * @typedef {Object} HomeOverviewData
 * @property {number} videoCount
 * @property {number} singerCount
 * @property {number} userCount
 * @property {number} spanDays
 * @property {HomeVideoFunnel} [videoFunnel]
 * @property {HomeCreatorFunnel} [creatorFunnel]
 */

function videoFunnelLayers(funnel) {
  if (!funnel) return undefined;
  return [
    { key: 'collectedCount', label: '投稿数', value: funnel.collectedCount },
    { key: 'songCount', label: '歌曲数', value: funnel.songCount },
    { key: 'virtualSongCount', label: '虚拟歌手歌曲数', value: funnel.virtualSongCount },
    { key: 'chineseVirtualSongCount', label: '虚拟歌手中文曲数', value: funnel.chineseVirtualSongCount },
  ];
}

function creatorFunnelLayers(funnel) {
  if (!funnel) return undefined;
  return [
    { key: 'admUserCount', label: '当前搜索集上传账号', value: funnel.admUserCount },
    { key: 'displayableUserCount', label: '可展示账号', value: funnel.displayableUserCount },
    { key: 'virtualCreatorCount', label: '虚拟歌手创作者', value: funnel.virtualCreatorCount },
    { key: 'chineseCreatorCount', label: '虚拟歌手中文创作者', value: funnel.chineseCreatorCount },
  ];
}

/**
 * 将首页数据转为首页 Statistic 列表配置
 * @param {HomeOverviewData} data
 */
export function mapHomeDataToStats(data) {
  return [
    { key: 'songs', title: '收录歌曲', value: data.videoCount, suffix: '首', funnel: videoFunnelLayers(data.videoFunnel) },
    { key: 'artists', title: '收录歌手', value: data.singerCount, suffix: '位' },
    { key: 'creators', title: '收录创作者', value: data.userCount, suffix: '位', funnel: creatorFunnelLayers(data.creatorFunnel) },
    { key: 'spanDays', title: '记录跨度', value: data.spanDays, suffix: '日' },
  ];
}
