// Cài đặt: tài khoản đồng bộ, nhắc nhở, khoá ứng dụng, cập nhật, dữ liệu
import { store, signIn, signUp, signOutUser, resetPassword } from '../store.js';
import { parseConfig, saveConfig, clearConfig, hasBuiltinConfig } from '../firebase.js';
import { getReminder, applyReminder } from '../reminder.js';
import { THEMES, getTheme, setTheme } from '../theme.js';
import { lockCfg, saveLockCfg, setCode, bioAvailable } from '../lock.js';
import { upd } from '../updater.js';
import { updateAction } from './update.js';
import { isNative, isElectron, APP_VERSION } from '../platform.js';
import { haptic, hapticLevel, setHapticLevel } from '../haptic.js';
import { cnyRate, setCnyRate } from '../currency.js';
import { I } from '../icons.js';
import { esc, ymd } from '../util.js';
import { dialog, toast, confirmBox } from './common.js';
import WN from '../whatsnew.json';
import { gById } from '../store.js';
import { planImport, runImport, targetName } from '../importer.js';
import { setView } from '../state.js';
import { dmy, fmt } from '../util.js';

let bioOk = null;
let prefs = null;

const row = (icon, title, sub, right) => `<div class="set-row">${I(icon, 'ic')}<div class="t"><b>${title}</b>${sub ? `<small>${sub}</small>` : ''}</div>${right ? `<div class="set-r">${right}</div>` : ''}</div>`;
const syncText = () => ({ synced: 'Đã đồng bộ', pending: 'Đang đồng bộ…', error: 'Lỗi đồng bộ, sẽ thử lại', local: 'Chỉ lưu trên máy này' }[store.syncState] || '');

export function updLabel() {
  return { idle: 'Bấm để kiểm tra', checking: 'Đang kiểm tra…', latest: 'Bạn đang dùng bản mới nhất', available: `Có bản mới ${upd.version}`, downloading: `Đang tải ${Math.round(upd.progress || 0)}%`, ready: 'Đã tải xong, bấm để cài', error: upd.error || 'Không kiểm tra được' }[upd.status];
}

export function settingsHtml() {
  const r = getReminder(), lk = lockCfg();
  if (bioOk === null && isNative) bioAvailable().then((v) => { bioOk = v; document.dispatchEvent(new Event('mml:rerender')); });
  if (prefs === null && isElectron) window.mondiro.getPrefs().then((p) => { prefs = p; document.dispatchEvent(new Event('mml:rerender')); });
  let acc;
  if (!store.fbReady) acc = row('cloud', 'Chưa kết nối đồng bộ', 'Dữ liệu đang lưu trên máy này. Kết nối để đồng bộ PC và điện thoại.', '<button class="btn primary" type="button" data-fbsetup>Kết nối</button>');
  else if (!store.user) acc = `<div class="set-row" style="display:grid;gap:8px">
      <div style="display:flex;gap:12px;align-items:center">${I('cloud', 'ic')}<div class="t"><b>Đăng nhập để đồng bộ</b><small>Dùng cùng một tài khoản trên PC và điện thoại</small></div></div>
      <form class="two" data-login autocomplete="on"><input class="inp" type="email" name="email" placeholder="Email" autocomplete="username" required><input class="inp" type="password" name="pass" placeholder="Mật khẩu (từ 6 ký tự)" autocomplete="current-password" required minlength="6">
      <div class="actions" style="grid-column:1/-1;justify-content:flex-start"><button class="btn primary" type="submit" data-mode="in">Đăng nhập</button><button class="btn" type="submit" data-mode="up">Tạo tài khoản</button><button class="linkbtn" type="button" data-forgotpw>Quên mật khẩu?</button></div></form></div>`;
  else acc = row('cloud', esc(store.user.email), syncText(), '<button class="btn" type="button" data-logout>Đăng xuất</button>');
  const updBtn = upd.status === 'available' || upd.status === 'ready'
    ? `<button class="btn upd-av" type="button" data-install>${I('refresh-cw')}${upd.status === 'ready' ? 'Cài đặt' : upd.status === 'downloading' ? 'Đang tải ' + Math.round(upd.progress || 0) + '%' : 'Xem bản mới'}</button>`
    : `<button class="btn ${upd.status === 'checking' ? 'spin' : ''}" type="button" data-check>${I('refresh-cw')}Kiểm tra bản cập nhật</button>`;
  return `<div class="set-h">Tài khoản và đồng bộ</div><div class="set-group">${acc}
      ${store.fbReady && !hasBuiltinConfig() && !store.user ? '<button class="linkbtn" type="button" data-fbclear style="justify-self:start">Đổi máy chủ đồng bộ</button>' : ''}</div>
    <div class="set-h">Giao diện</div><div class="set-group">
      ${row('palette', 'Tông màu', 'Ấm áp hoặc trắng xám giống Money Lover, dịu mắt hơn khi nhìn lâu', `<div class="themepick" role="radiogroup" aria-label="Tông màu">${THEMES.map(([k, n]) => `<button type="button" role="radio" aria-checked="${getTheme() === k}" class="${getTheme() === k ? 'on' : ''}" data-theme-set="${k}"><i class="sw sw-${k}"></i>${n}</button>`).join('')}</div>`)}</div>
    <div class="set-h">Tiền tệ</div><div class="set-group">
      ${row('arrow-left-right', 'Tỷ giá Nhân dân tệ (¥)', 'Khoản nhập bằng ¥ được đổi ra VND để tính tổng. Đổi tỷ giá chỉ áp dụng cho khoản nhập sau đó', `<label class="fxin"><span>1 ¥ =</span><input class="inp" inputmode="numeric" data-fxrate value="${cnyRate().toLocaleString('vi-VN')}" aria-label="Tỷ giá Nhân dân tệ"><span>₫</span></label>`)}</div>
    ${isNative ? `<div class="set-h">Nhập liệu</div><div class="set-group">
      ${row('vibrate', 'Độ mạnh rung khi bấm phím số', 'Kéo về 0 để tắt rung. 100% mạnh như bàn phím MonKey', `<div class="hlv"><input type="range" min="0" max="100" step="5" value="${hapticLevel()}" data-hlv aria-label="Độ mạnh rung"><b data-hlvv>${hapticLevel() ? hapticLevel() + '%' : 'Tắt'}</b></div>`)}</div>` : ''}
    <div class="set-h">Nhắc nhở</div><div class="set-group">
      ${row('bell', 'Nhắc nhập chi tiêu mỗi ngày', isNative || isElectron ? 'Hiện thông báo vào giờ đã chọn' : 'Chỉ hoạt động trên app PC và điện thoại', `<input class="inp time" type="time" value="${r.time}" data-rtime aria-label="Giờ nhắc"><input type="checkbox" class="switch" data-rtoggle ${r.enabled ? 'checked' : ''} aria-label="Bật nhắc nhở">`)}</div>
    <div class="set-h">Khoá ứng dụng</div><div class="set-group">
      ${row('lock-keyhole', 'Khoá khi mở app', isNative ? 'Hỏi mã PIN hoặc vân tay mỗi lần mở lại app' : 'Hỏi mã khoá mỗi lần mở lại app', `<input type="checkbox" class="switch" data-lktoggle ${lk.enabled !== false ? 'checked' : ''} aria-label="Bật khoá">`)}
      ${lk.enabled !== false && lk.hash ? row('key-round', isNative ? 'Đổi mã PIN' : 'Đổi mã khoá', 'Mã chỉ lưu trên máy này', '<button class="btn" type="button" data-chcode>Đổi mã</button>') : ''}
      ${isNative && bioOk && lk.enabled !== false ? row('fingerprint', 'Mở khoá bằng vân tay', '', `<input type="checkbox" class="switch" data-bio ${lk.bio ? 'checked' : ''} aria-label="Vân tay">`) : ''}</div>
    ${isElectron && prefs ? `<div class="set-h">Máy tính</div><div class="set-group">
      ${row('bell', 'Thu xuống khay khi bấm đóng', 'App chạy nền để vẫn nhắc được lúc 20:00', `<input type="checkbox" class="switch" data-pref="tray" ${prefs.tray ? 'checked' : ''} aria-label="Thu xuống khay">`)}
      ${row('laptop', 'Mở cùng Windows', '', `<input type="checkbox" class="switch" data-pref="autostart" ${prefs.autostart ? 'checked' : ''} aria-label="Mở cùng Windows">`)}</div>` : ''}
    <div class="set-h">Cập nhật</div><div class="set-group">
      ${row('refresh-cw', `Phiên bản ${APP_VERSION}`, updLabel(), updBtn)}
      ${row('sparkles', "What's new", `Có gì mới ở bản ${WN.version}`, `<button class="btn" type="button" data-whatsnew>${I('sparkles')}What's new</button>`)}</div>
    <div class="set-h">Dữ liệu</div><div class="set-group">
      ${row('folder-input', 'Nhập từ app Money Lover', 'Chọn file CSV xuất từ Money Lover. Dữ liệu cũ sẽ được thay bằng nội dung file, không bị trùng.', '<button class="btn" type="button" data-import>Chọn file</button><input type="file" accept=".csv,text/csv,text/comma-separated-values,text/plain" data-importfile hidden>')}
      ${!isNative ? row('receipt', 'Xuất file Excel (CSV)', `${store.tx.length.toLocaleString('vi-VN')} giao dịch`, '<button class="btn" type="button" data-csv>Xuất CSV</button>') : ''}</div>
    <div class="credit" style="text-align:center;padding:18px 0 6px">Created by Mondiro</div>`;
}

export function wireSettings(root) {
  const $ = (s) => root.querySelector(s);
  root.querySelectorAll('[data-theme-set]').forEach((b) => (b.onclick = () => { if (b.dataset.themeSet !== getTheme()) { setTheme(b.dataset.themeSet); setView({}); } }));
  $('[data-fbsetup]') && ($('[data-fbsetup]').onclick = fbSetup);
  $('[data-fbclear]') && ($('[data-fbclear]').onclick = async () => { if (await confirmBox('Đổi máy chủ đồng bộ?', 'App sẽ mở lại để nhập cấu hình mới.', 'Đổi')) { clearConfig(); location.reload(); } });
  const lf = $('[data-login]');
  if (lf) {
    let mode = 'in';
    lf.querySelectorAll('[data-mode]').forEach((b) => (b.onclick = () => { mode = b.dataset.mode; }));
    lf.onsubmit = async (e) => {
      e.preventDefault();
      const email = lf.email.value.trim(), pass = lf.pass.value;
      try {
        if (mode === 'up') await signUp(email, pass); else await signIn(email, pass);
        toast(mode === 'up' ? 'Đã tạo tài khoản và bật đồng bộ' : 'Đã đăng nhập, đang đồng bộ');
      } catch (err) { toast(authErr(err)); }
    };
    $('[data-forgotpw]').onclick = async () => {
      const email = lf.email.value.trim();
      if (!email) { toast('Nhập email trước đã'); lf.email.focus(); return; }
      try { await resetPassword(email); toast('Đã gửi email đặt lại mật khẩu'); } catch (err) { toast(authErr(err)); }
    };
  }
  $('[data-logout]') && ($('[data-logout]').onclick = async () => { if (await confirmBox('Đăng xuất?', 'Dữ liệu vẫn nằm trên tài khoản. Máy này sẽ trở về dữ liệu chỉ lưu trên máy.', 'Đăng xuất')) { await signOutUser(); toast('Đã đăng xuất'); } });
  // kéo thanh: đổi số ngay, thả tay thì lưu và rung thử đúng mức vừa chọn
  const hl = $('[data-hlv]');
  if (hl) {
    const val = $('[data-hlvv]'), show = () => { const v = +hl.value; val.textContent = v ? v + '%' : 'Tắt'; hl.style.setProperty('--p', v + '%'); };
    show();
    hl.oninput = show;
    hl.onchange = () => { setHapticLevel(hl.value); haptic('click'); };
  }
  const fr = $('[data-fxrate]');
  if (fr) {
    fr.oninput = () => { const n = fr.value.replace(/\D/g, '').slice(0, 7); fr.value = n ? (+n).toLocaleString('vi-VN') : ''; };
    fr.onchange = () => {
      const n = +fr.value.replace(/\D/g, '');
      if (!n) { fr.value = cnyRate().toLocaleString('vi-VN'); toast('Tỷ giá phải lớn hơn 0'); return; }
      fr.value = setCnyRate(n).toLocaleString('vi-VN'); toast(`Đã lưu tỷ giá: 1 ¥ = ${fr.value} ₫`);
    };
  }
  const rt = $('[data-rtime]'), rg = $('[data-rtoggle]');
  const saveR = async (ask) => { const ok = await applyReminder({ enabled: rg.checked, time: rt.value || '20:00' }, ask); if (rg.checked && !ok && isNative) toast('Hãy cho phép app gửi thông báo trong Cài đặt Android'); };
  rt.onchange = () => saveR(false);
  rg.onchange = () => saveR(true);
  $('[data-lktoggle]').onchange = async (e) => {
    if (!e.target.checked) {
      if (await confirmBox('Tắt khoá?', 'Ai cầm máy cũng mở được app.', 'Tắt khoá', true)) { saveLockCfg({ ...lockCfg(), enabled: false }); toast('Đã tắt khoá'); }
      else e.target.checked = true;
    } else {
      const c = lockCfg();
      if (c.hash) { saveLockCfg({ ...c, enabled: true }); toast('Đã bật khoá'); }
      else changeCode(true);
    }
    document.dispatchEvent(new Event('mml:rerender'));
  };
  $('[data-chcode]') && ($('[data-chcode]').onclick = () => changeCode(false));
  $('[data-bio]') && ($('[data-bio]').onchange = (e) => { saveLockCfg({ ...lockCfg(), bio: e.target.checked }); toast(e.target.checked ? 'Đã bật vân tay' : 'Đã tắt vân tay'); });
  root.querySelectorAll('[data-pref]').forEach((b) => (b.onchange = async () => { prefs = await window.mondiro.setPrefs({ [b.dataset.pref]: b.checked }); }));
  $('[data-check]') && ($('[data-check]').onclick = updateAction);
  $('[data-whatsnew]') && ($('[data-whatsnew]').onclick = whatsNew);
  $('[data-install]') && ($('[data-install]').onclick = updateAction);
  $('[data-csv]') && ($('[data-csv]').onclick = exportCsv);
  const fi = $('[data-importfile]');
  $('[data-import]').onclick = () => fi.click();
  fi.onchange = async () => { const f = fi.files[0]; fi.value = ''; if (f) importFlow(await f.text()); };
}

function authErr(e) {
  const c = e?.code || '';
  if (c.includes('invalid-credential') || c.includes('wrong-password') || c.includes('user-not-found')) return 'Sai email hoặc mật khẩu';
  if (c.includes('email-already-in-use')) return 'Email này đã có tài khoản, hãy bấm Đăng nhập';
  if (c.includes('weak-password')) return 'Mật khẩu cần ít nhất 6 ký tự';
  if (c.includes('invalid-email')) return 'Email chưa đúng';
  if (c.includes('network')) return 'Mất mạng, thử lại sau';
  if (c.includes('operation-not-allowed')) return 'Máy chủ đồng bộ chưa bật đăng nhập bằng email';
  return 'Lỗi: ' + (e?.message || e);
}

function fbSetup() {
  const d = dialog(`<h3>${I('cloud')}Kết nối đồng bộ</h3>
    <p>Dán đoạn cấu hình đồng bộ (lấy theo file hướng dẫn) vào đây. Chỉ cần làm 1 lần trên mỗi máy.</p>
    <textarea class="inp" rows="8" id="fbcfg" placeholder="{ apiKey: '...', projectId: '...', appId: '...' }"></textarea>
    <div class="err"></div><div class="actions"><button class="btn" type="button" data-x>Huỷ</button><button class="btn primary" type="button" data-ok>Lưu và mở lại app</button></div>`, { wide: true });
  d.el.querySelector('[data-ok]').onclick = () => {
    const cfg = parseConfig(d.el.querySelector('#fbcfg').value);
    if (!cfg) { d.el.querySelector('.err').textContent = 'Chưa đọc được apiKey, projectId, appId. Hãy copy đủ cả đoạn.'; return; }
    saveConfig(cfg);
    location.reload();
  };
}

function changeCode(enabling) {
  const pin = isNative;
  const attrs = pin ? 'inputmode="numeric" maxlength="4" pattern="[0-9]*"' : '';
  const c = lockCfg();
  const d = dialog(`<h3>${I('key-round')}${enabling ? 'Đặt mã khoá' : pin ? 'Đổi mã PIN' : 'Đổi mã khoá'}</h3>
    ${!enabling && c.hash ? `<input class="inp" type="password" id="c0" placeholder="Mã hiện tại" ${attrs}>` : ''}
    <input class="inp" type="password" id="c1" placeholder="${pin ? 'Mã PIN mới (4 số)' : 'Mã khoá mới (ít nhất 4 ký tự)'}" ${attrs}>
    <input class="inp" type="password" id="c2" placeholder="Nhập lại mã mới" ${attrs}>
    <div class="err"></div><div class="actions"><button class="btn" type="button" data-x>Huỷ</button><button class="btn primary" type="button" data-ok>Lưu mã</button></div>`, { onClose: () => document.dispatchEvent(new Event('mml:rerender')) });
  const err = d.el.querySelector('.err');
  d.el.querySelector('[data-ok]').onclick = async () => {
    const v0 = d.el.querySelector('#c0')?.value, v1 = d.el.querySelector('#c1').value, v2 = d.el.querySelector('#c2').value;
    if (v0 !== undefined && !(await verify(v0))) { err.textContent = 'Mã hiện tại chưa đúng'; return; }
    if (pin ? !/^\d{4}$/.test(v1) : v1.length < 4) { err.textContent = pin ? 'Mã PIN gồm 4 số' : 'Mã cần ít nhất 4 ký tự'; return; }
    if (v1 !== v2) { err.textContent = 'Hai lần nhập không khớp'; return; }
    await setCode(v1);
    toast('Đã lưu mã khoá mới');
    d.close();
  };
}
async function verify(code) {
  const c = lockCfg();
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(code), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: new TextEncoder().encode(c.salt), iterations: 150000, hash: 'SHA-256' }, key, 256);
  return [...new Uint8Array(bits)].map((b) => b.toString(16).padStart(2, '0')).join('') === c.hash;
}

function exportCsv() {
  const q = (s) => `"${String(s ?? '').replace(/"/g, '""')}"`;
  const rows = [['Ngày', 'Loại', 'Số tiền', 'Nhóm cha', 'Nhóm', 'Ghi chú']];
  for (const t of [...store.tx].sort((a, b) => a.date.localeCompare(b.date))) {
    const g = gById(t.groupId), p = g?.parent ? gById(g.parent) : null;
    rows.push([t.date, t.type === 'inc' ? 'Thu' : 'Chi', t.amount, p?.name || '', g?.name || '', t.note]);
  }
  const csv = '﻿' + rows.map((r) => r.map(q).join(',')).join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  a.download = `MonMoneyLover-${ymd()}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

function importFlow(text) {
  let plan;
  try { plan = planImport(text); } catch (e) { toast(e.message || 'Không đọc được file'); return; }
  if (!plan.tx.length) { toast('File không có giao dịch nào'); return; }
  const d = dialog(`<h3>${I('folder-input')}Nhập từ Money Lover</h3>
    <p><b>${fmt(plan.tx.length)}</b> giao dịch từ ${dmy(plan.min)} đến ${dmy(plan.max)}${plan.bad ? ` · bỏ qua ${plan.bad} dòng lỗi` : ''}.</p>
    ${plan.have ? `<div class="warnbox">${I('triangle-alert')}<div><b>Dữ liệu cũ sẽ được thay thế bằng file này.</b> Hiện có ${fmt(plan.have)} giao dịch: giữ ${fmt(plan.kept)} giao dịch trùng với file, thêm ${fmt(plan.added)} giao dịch mới, xoá ${fmt(plan.del.length)} giao dịch không có trong file${plan.manual ? ` (trong đó ${fmt(plan.manual)} giao dịch nhập trong app)` : ''}.</div></div>` : ''}
    <p>
    Nhóm được dựng theo đúng cấu trúc của Money Lover (sửa, chuyển, gộp lại được trong Quản lý nhóm):</p>
    <div class="pick" style="max-height:46vh">${plan.stats.map((s) => `<div class="maprow"><span>${esc(s.cat)}</span>${I('arrow-right')}<b>${esc(targetName(plan, s.target))}</b><em>${fmt(s.n)}</em></div>`).join('')}</div>
    ${plan.remove.length ? `<label class="lchk" style="--c:var(--red);border:0;padding:4px 0"><input type="checkbox" data-clean checked>Xoá ${plan.remove.length} nhóm trống không có trong Money Lover (${esc(plan.remove.slice(0, 4).map((g) => g.name).join(', '))}${plan.remove.length > 4 ? '…' : ''})</label>` : ''}
    <div class="actions"><button class="btn" type="button" data-x>Huỷ</button><button class="btn primary" type="button" data-go>${I('check')}${plan.have ? 'Thay thế dữ liệu' : `Nhập ${fmt(plan.tx.length)} giao dịch`}</button></div>`, { wide: true });
  d.el.querySelector('[data-go]').onclick = () => {
    runImport(plan, d.el.querySelector('[data-clean]')?.checked ?? true);
    d.close();
    toast(`Đã nhập ${fmt(plan.tx.length)} giao dịch${plan.del.length ? `, xoá ${fmt(plan.del.length)} giao dịch cũ` : ''}`);
    setView({ tab: 'ledger' });
  };
}

// bảng "What's new": thay đổi của bản đang cài (đóng gói sẵn, xem được khi offline)
function whatsNew() {
  const [y, m, d] = WN.date.split('-');
  const sec = (k, n) => (WN[k]?.length ? `<div class="wn-sec"><b class="wn-${k}">${n}</b><ul>${WN[k].map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>` : '');
  const more = upd.status === 'available' || upd.status === 'ready' || upd.status === 'downloading';
  const box = dialog(`<h3 class="pg-h">${I('sparkles')}What's new</h3><div class="wn-ver">v${esc(WN.version)} · ${d}/${m}/${y}</div>
    ${sec('new', 'Mới')}${sec('improved', 'Cải thiện')}${sec('fixed', 'Sửa lỗi')}
    ${more ? `<div class="wn-more">Có bản mới${upd.version ? ' v' + esc(upd.version) : ''} <button class="btn primary" type="button" data-wnupd>${I('refresh-cw')}Cập nhật</button></div>` : ''}
    <div class="actions"><button class="btn" type="button" data-x>Đóng</button></div>`);
  const u = box.el.querySelector('[data-wnupd]');
  if (u) u.onclick = () => { box.close(); updateAction(); };
}
