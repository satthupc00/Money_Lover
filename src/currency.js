// Nhập bằng Nhân dân tệ (¥): giao dịch vẫn lưu số tiền đã đổi ra VND (amount) để mọi tổng / báo cáo không đổi,
// kèm cur: 'CNY', orig (số ¥ đã nhập) và fx (tỷ giá lúc nhập) để hiện lại và sửa đúng.
import { ls } from './util.js';

const K_RATE = 'mml.cnyRate', K_CUR = 'mml.cur';
export const DEFAULT_CNY = 4000;
export const cnyRate = () => { const v = Math.round(+ls.get(K_RATE, DEFAULT_CNY)); return v > 0 ? v : DEFAULT_CNY; };
export const setCnyRate = (v) => { const n = Math.round(+v); ls.set(K_RATE, n > 0 ? n : DEFAULT_CNY); return cnyRate(); };
// loại tiền lần trước dùng để nhập (giao dịch mới mở sẵn loại này)
export const lastCur = () => (ls.get(K_CUR, 'VND') === 'CNY' ? 'CNY' : 'VND');
export const setLastCur = (c) => ls.set(K_CUR, c === 'CNY' ? 'CNY' : 'VND');
export const fmtCny = (n) => '¥' + (+n || 0).toLocaleString('vi-VN', { maximumFractionDigits: 2 });
export const isCny = (t) => t?.cur === 'CNY' && +t.orig > 0;
