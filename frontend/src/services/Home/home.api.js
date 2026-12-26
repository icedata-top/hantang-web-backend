/**
 * 首页概览 MOCK（无后端时模拟 API 返回结构）
 * 字段与后端约定：前端展示「歌曲」对应 video，「创作者」前端约定为 producer；
 * 后端契约暂仍可能返回 user* 字段（如 userCount），由本层映射为创作者展示（见 README 术语）
 */
import { isMockEnv } from '../../config/runtimeEnv.js';
import { postJson } from '../http/client.js';
import { mapHomeDataToStats } from './homeStats.js';

export { mapHomeDataToStats };

const MOCK_HOME_DATA = {
  videoCount: 46921,
  // 首页不展示此占位值，收录歌手改用 vocal-frontend-info.json 的 vocal_list.length。
  singerCount: 30,
  userCount: 804,
  spanDays: 810,
  videoFunnel: {
    collectedCount: 8330913,
    songCount: 114063,
    virtualSongCount: 88554,
    chineseVirtualSongCount: 46921,
  },
  creatorFunnel: {
    admUserCount: 56061,
    displayableUserCount: 28223,
    virtualCreatorCount: 1333,
    chineseCreatorCount: 804,
  },
};

/** 业务成功码，与后端对齐时可改为枚举 */
export const HOME_API_CODE = {
  OK: 0,
};

/**
 * 获取首页概览数据
 * - MOCK 环境：返回本地模拟数据
 * - DEV/PROD：POST /home/indicator
 * @returns {Promise<import('./homeStats.js').HomeOverviewData>}
 */
export function fetchHomeOverview() {
  if (!isMockEnv()) {
    return postJson('/home/indicator', {});
  }

  return Promise.resolve({ ...MOCK_HOME_DATA });
}
