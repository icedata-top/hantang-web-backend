export const DEFAULT_CONTENT_SCOPE = 'chinese_virtual_song';
export const CONTENT_SCOPES = ['all', 'virtual_song', DEFAULT_CONTENT_SCOPE];
export const normalizeContentScope = value => CONTENT_SCOPES.includes(value) ? value : DEFAULT_CONTENT_SCOPE;

export const DEFAULT_CREATOR_SCOPE = 'chinese_virtual_creator';
export const CREATOR_SCOPES = ['all', 'virtual_creator', DEFAULT_CREATOR_SCOPE];
export const normalizeCreatorScope = value => CREATOR_SCOPES.includes(value) ? value : DEFAULT_CREATOR_SCOPE;

export function creatorScopeForContent(contentScope) {
  const scope = normalizeContentScope(contentScope);
  if (scope === 'all') return 'all';
  if (scope === 'virtual_song') return 'virtual_creator';
  return DEFAULT_CREATOR_SCOPE;
}

export function uniSeekSearchParams(keyword, contentScope) {
  const params = new URLSearchParams({ contentScope: normalizeContentScope(contentScope) });
  const query = String(keyword ?? '').trim();
  if (query) params.set('keyword', query);
  return params;
}
