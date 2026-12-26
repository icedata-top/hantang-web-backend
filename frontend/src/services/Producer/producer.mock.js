import { videoInfo } from '../Video/video.mock.js';

// 仅使用已提供的 COPY / 世末歌者公开样本，不编造播放量、协作者或作品。
export const producerInfo = {
  userId: '396194', name: videoInfo.uploader.name, face: videoInfo.uploader.face,
  sign: videoInfo.uploader.sign, fans: 265636, level: 6, officialRole: 0,
  officialTitle: videoInfo.uploader.officialTitle, lastUpdated: '2026-09-25T22:00:00Z',
};

export const producerVideos = [{
  aid: String(videoInfo.aid), bvid: videoInfo.bvid, title: videoInfo.title,
  pubdate: videoInfo.pubdate, pic: videoInfo.pic, userId: '396194', view: null, recordDate: null, isSong: '是',
}];

// COPY's actual history, verified read-only on 2026-11-30; not inferred from the current profile.
export const producerHistory = [
  ['2026-02-15T07:52:16.116676Z', 252156, 0, -1, null],
  ['2026-02-16T00:24:30.824783Z', 255345, 6, 0, 'bilibili 知名音乐UP主'],
  ['2026-02-16T02:46:40.189539Z', 255353, 6, 0, 'bilibili 知名音乐UP主'],
  ['2026-02-16T12:10:22.285758Z', 255386, 6, 0, 'bilibili 知名音乐UP主'],
  ['2026-03-08T00:09:54.857295Z', 256434, 6, 0, 'bilibili 知名音乐UP主'],
  ['2026-04-05T13:00:31.525236Z', 257999, 6, 0, 'bilibili 知名音乐UP主'],
  ['2026-04-17T12:36:01.779867Z', 260624, 6, 0, 'bilibili 知名音乐UP主'],
  ['2026-07-11T23:11:10.636586Z', 265636, 6, 0, 'bilibili 知名音乐UP主'],
].map(([recordedAt, fans, level, officialRole, officialTitle]) => ({ recordedAt, fans, level, officialRole, officialTitle,
  name: 'COPY', face: 'https://i2.hdslb.com/bfs/face/544541afa73735172abbe9e6a4bd44100899d48d.jpg', sign: null }));
