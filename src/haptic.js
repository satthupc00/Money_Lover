// Rung phản hồi khi bấm phím (điện thoại). Native: plugin Android "Haptic" (kiểu rung tick / click của máy).
import { registerPlugin } from '@capacitor/core';
import { isNative } from './platform.js';
import { ls } from './util.js';

const Haptic = isNative ? registerPlugin('Haptic') : null;
const KEY = 'mml.haptic';
export const hapticOn = () => ls.get(KEY, true) !== false;
export const setHaptic = (on) => ls.set(KEY, !!on);
// kind: 'tick' phím số · 'click' phím phép tính / xoá · 'heavy' lưu
export function haptic(kind = 'tick') {
  if (!hapticOn()) return;
  if (Haptic) { Haptic.tap({ kind }).catch(() => {}); return; }
  try { navigator.vibrate?.(kind === 'heavy' ? 25 : kind === 'click' ? 15 : 8); } catch { /* trình duyệt không hỗ trợ */ }
}
