// Rung phản hồi khi bấm phím (điện thoại). Native: plugin Android "Haptic" (xung ngắn, độ mạnh chỉnh được như bàn phím MonKey).
import { registerPlugin } from '@capacitor/core';
import { isNative } from './platform.js';
import { ls } from './util.js';

const Haptic = isNative ? registerPlugin('Haptic') : null;
const KEY = 'mml.hapticLv';
// độ mạnh 0..100 (0 = tắt). Bản 1.0.30 chỉ có bật / tắt: đã tắt thì giữ là tắt
export const hapticLevel = () => { const v = ls.get(KEY, null); if (v != null) return Math.max(0, Math.min(100, +v || 0)); return ls.get('mml.haptic', true) === false ? 0 : 70; };
export const setHapticLevel = (v) => ls.set(KEY, Math.max(0, Math.min(100, Math.round(+v || 0))));
// kind: 'tick' phím số · 'click' phím phép tính / xoá · 'heavy' lưu
export function haptic(kind = 'tick', level = hapticLevel()) {
  if (!level) return;
  if (Haptic) { Haptic.tap({ kind, strength: level }).catch(() => {}); return; }
  try { navigator.vibrate?.(Math.max(4, Math.round((kind === 'heavy' ? 32 : kind === 'click' ? 18 : 14) * level / 100))); } catch { /* trình duyệt không hỗ trợ */ }
}
