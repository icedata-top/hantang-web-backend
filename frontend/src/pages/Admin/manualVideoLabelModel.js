import { normalizeVideoAid } from '../../components/custom/VideoInfo/videoInfo.js';
import { validOutput } from './videoReviewModel.js';

export const normalizeManualAid = normalizeVideoAid;
export const emptyManualLabels = () => ({ is_song: null, is_virtual_singer: null, languages: ['未知语言'] });
export const validManualLabels = validOutput;
export function manualLabelError(error, saving = false) {
  const code = Number(error?.code);
  if (code === 403) return 'manual.error.local';
  if (code === 404) return 'manual.error.notFound';
  if (code === 409) return 'manual.error.changed';
  if (code === 400) return 'manual.error.invalidLabels';
  return saving ? 'manual.error.save' : 'manual.error.load';
}
