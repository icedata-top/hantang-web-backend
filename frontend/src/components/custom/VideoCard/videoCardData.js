/** Adapt the search contract; explicit payload nulls take priority over legacy flat fields. */
export function videoCardFromSearchItem(item) {
  const payload = item.payload ?? {};
  const field = (name) => Object.hasOwn(payload, name) ? payload[name] : item[name];
  const video = {
    aid: item.id, title: item.title, pic: item.coverUrl,
    view: field('play'), recordDate: field('recordDate'), pubdate: field('publishDate'), userId: field('producerId'),
    isSong: field('isSong'),
  };
  for (const key of ['favorite', 'like']) {
    if (Object.hasOwn(payload, key) || Object.hasOwn(item, key)) video[key] = field(key);
  }
  return video;
}

/** Confirmed songs stay 【歌曲】; confirmed non-songs become 【视频】; unlabeled or uncertain stay unlabeled. */
export function videoTypeLabel(isSong) {
  if (isSong === '是') return '歌曲';
  if (isSong === '否') return '视频';
  return null;
}
