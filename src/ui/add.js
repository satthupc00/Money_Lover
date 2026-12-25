// Form thêm / sửa giao dịch, gọn kiểu Money Lover: các dòng Số tiền / Nhóm / Ghi chú / Ngày.
// Nhóm chỉ hiện khi bấm "Chọn nhóm"; bấm vào ngày là mở lịch. Điện thoại có bàn phím tính toán.
// Gợi ý dạng menu thả xuống: theo số tiền (khi đã nhập >= 3 lần) và theo ghi chú.
import { store, gById, tops, kids, flatTree, addTx, updateTx, deleteTx, debts } from '../store.js';
import { I } from '../icons.js';
import { esc, fmt, ymd, dkey, dmy, parseYmd, WD } from '../util.js';
import { haptic } from '../haptic.js';
import { cnyRate, lastCur, setLastCur, fmtCny, isCny } from '../currency.js';
import { tile, dialog, sheet, toast, confirmBox, placeTabs, forgetTab } from './common.js';

const WDL = ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'];
const dateLabel = (s) => {
  const d = parseYmd(s), t = ymd(), y = new Date(); y.setDate(y.getDate() - 1);
  const rel = s === t ? 'Hôm nay' : s === ymd(y) ? 'Hôm qua' : WDL[d.getDay()];
  return `${rel}, ${dmy(s)}`;
};

function collect(ts, keyf) {
  const m = new Map();
  for (const t of ts) {
    const k = keyf(t);
    const e = m.get(k) || { t, c: 0 };
    e.c++;
    if (t.date > e.t.date || (t.date === e.t.date && (t.createdAt || 0) > (e.t.createdAt || 0))) e.t = t;
    m.set(k, e);
  }
  return [...m.values()].filter((e) => gById(e.t.groupId)).sort((a, b) => b.c - a.c || b.t.date.localeCompare(a.t.date));
}
function amtHits(v, type, cur = 'VND') {
  if (!v) return null;
  const ts = store.tx.filter((t) => t.type === type && (cur === 'CNY' ? isCny(t) && +t.orig === v : !isCny(t) && t.amount === v));
  if (ts.length < 3) return null;
  const items = collect(ts, (t) => t.groupId + '|' + t.note).slice(0, 5);
  return items.length ? { total: ts.length, items } : null;
}
function noteHits(q, type) {
  const raw = q.trim().toLowerCase();
  q = dkey(raw);
  if (!q) return null;
  // ưu tiên: đầu từ đúng dấu > khớp đúng dấu > đầu từ không dấu > khớp bất kỳ, rồi mới tới số lần dùng
  const score = (n) => {
    const l = ' ' + n.toLowerCase(), d = ' ' + dkey(n);
    return l.includes(' ' + raw) ? 0 : l.includes(raw) ? 1 : d.includes(' ' + q) ? 2 : 3;
  };
  const full = collect(store.tx.filter((t) => t.type === type && t.note && dkey(t.note).includes(q)), (t) => t.groupId + '|' + t.note + '|' + t.amount)
    .map((e) => ({ ...e, s: score(e.t.note) })).sort((a, b) => a.s - b.s).slice(0, 5);
  // mỗi ghi chú có thêm 1 dòng "chỉ ghi chú" (không đổi nhóm, số tiền) đứng trước dòng đầy đủ, giống Money Lover
  const items = [], seen = new Set();
  for (const e of full) {
    const k = dkey(e.t.note);
    if (!seen.has(k)) { seen.add(k); items.push({ ...e, only: true }); }
    items.push(e);
  }
  return items.length ? { items } : null;
}
// tiêu đề gợi ý có nút X để tắt nhanh (dính trên cùng khi cuộn danh sách)
const ddHtml = (head, items) => `<div class="dd" role="listbox"><div class="dd-h"><span>${esc(head)}</span><button type="button" class="ddx" data-ddx title="Tắt gợi ý" aria-label="Tắt gợi ý">${I('x')}</button></div>${items.map(({ t, c, only }, i) => {
  if (only) return `<button type="button" role="option" class="only" data-pick="${i}"><span class="ddnote">${I('notebook-pen')}</span><span class="t"><b>${esc(t.note)}</b><small>Chỉ dùng ghi chú</small></span></button>`;
  const g = gById(t.groupId);
  return `<button type="button" role="option" data-pick="${i}">${tile(g, 36)}<span class="t"><b>${esc(t.note || g.name)}</b><small>${esc(g.name)}${c > 1 ? ' · đã dùng ' + c + ' lần' : ''}</small></span><span class="meta"><b class="${t.type === 'inc' ? 'inc' : ''}">${fmt(t.amount)} ₫</b>${dmy(t.date)}</span></button>`;
}).join('')}</div>`;

// số tiền hay dùng gần đây (chip nhanh trên bàn phím)
function quickAmounts(type, cur = 'VND') {
  const c = new Map(), cn = cur === 'CNY';
  const recent = store.tx.filter((t) => t.type === type && isCny(t) === cn).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 300);
  for (const t of recent) { const v = cn ? +t.orig : t.amount; c.set(v, (c.get(v) || 0) + 1); }
  return [...c].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([v]) => v);
}

// ---- bàn phím tính toán: + − × ÷
const OPS = { '+': (a, b) => a + b, '−': (a, b) => a - b, '×': (a, b) => a * b, '÷': (a, b) => (b ? a / b : a) };
// dec: nhập ¥ được có số lẻ (tối đa 2 chữ số sau dấu phẩy); VND làm tròn đồng
function evalExpr(e, dec) {
  const tok = e.match(/\d+(?:\.\d*)?|\.\d+|[+−×÷]/g) || [];
  const nums = [], ops = [];
  for (const t of tok) (/\d/.test(t) ? nums : ops).push(/\d/.test(t) ? +t : t);
  if (!nums.length) return 0;
  // nhân chia trước
  const n2 = [nums[0]], o2 = [];
  ops.slice(0, nums.length - 1).forEach((o, i) => { if (o === '×' || o === '÷') n2.push(OPS[o](n2.pop(), nums[i + 1])); else { o2.push(o); n2.push(nums[i + 1]); } });
  const r = o2.reduce((acc, o, i) => OPS[o](acc, n2[i + 1]), n2[0]);
  return dec ? Math.round(r * 100) / 100 : Math.round(r);
}
// số lẻ hiện dấu phẩy kiểu Việt Nam: 12.5 -> "12,5"
const prettyExpr = (e) => e.replace(/(\d+)(\.\d*)?/g, (m, a, b) => (+a).toLocaleString('vi-VN') + (b ? ',' + b.slice(1) : '')).replace(/([+−×÷])/g, ' $1 ');

// ---- chọn nhóm
export function pickGroup(type, current, compact) {
  return new Promise((resolve) => {
    // "Tất cả nhóm": nhóm cha / con xếp theo lần nhập gần nhất (tính cả nhóm con), nhóm chưa dùng giữ thứ tự cũ ở cuối
    const recent = (g) => Math.max(use.get(g.id) || 0, ...kids(g.id).map(recent));
    const byRecent = (arr) => arr.map((g, i) => [g, recent(g), i]).sort((a, b) => b[1] - a[1] || a[2] - b[2]).map(([g]) => g);
    const list = () => { const out = []; const walk = (g, d) => { out.push({ g, depth: d }); byRecent(kids(g.id)).forEach((k) => walk(k, d + 1)); }; byRecent(tops(type)).forEach((t) => walk(t, 0)); return out; };
    // nhóm gần đây: lần cuối nhập vào nhóm (giờ bấm Lưu), nhập gần nhất lên đầu.
    // giao dịch nhập từ file Money Lover cũ có giờ tạo = lúc nhập file nên dùng ngày giao dịch thay thế
    const use = new Map();
    for (const t of store.tx) {
      if (t.type !== type || !t.groupId || !t.date) continue;
      const at = (!t.src && t.createdAt) || parseYmd(t.date).getTime();
      if (at > (use.get(t.groupId) || 0)) use.set(t.groupId, at);
    }
    const fav = [...use].filter(([id]) => gById(id)).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([id]) => gById(id));
    const html = `<h3 class="pg-h">${I('folder-tree')}Chọn nhóm ${type === 'inc' ? 'thu' : 'chi'}</h3>
      <div class="pg-tools"><input class="inp" id="gq" placeholder="Tìm nhóm" autocomplete="off"><button type="button" class="btn primary" data-newg>${I('plus')}Tạo nhóm mới</button></div><div class="pick gpicklist"></div>
      ${compact ? '' : '<div class="actions"><button class="btn" type="button" data-x>Huỷ</button></div>'}`;
    let done = false;
    const box = compact ? sheet(html, { cls: 'tall', onClose: () => !done && resolve(null) }) : dialog(html, { onClose: () => !done && resolve(null) });
    const out = box.el.querySelector('.gpicklist'), q = box.el.querySelector('#gq');
    const draw = () => {
      const s = dkey(q.value.trim());
      let rows = list().filter(({ g }) => !s || dkey(g.name).includes(s) || (g.parent && dkey(gById(g.parent)?.name).includes(s)));
      if (s) rows = rows.map((r, i) => [r, i]).sort((a, b) => (use.get(b[0].g.id) || 0) - (use.get(a[0].g.id) || 0) || a[1] - b[1]).map(([r]) => r);
      const favHtml = !s && fav.length ? `<div class="pg-sec">${I('history')}Gần đây</div><div class="favgrid">${fav.map((g) => `<button type="button" class="fav ${g.id === current ? 'on' : ''}" data-t="${g.id}" title="${esc(g.name)}">${tile(g, 40)}<span>${esc(g.name)}</span></button>`).join('')}</div><div class="pg-sec">${I('folder-tree')}Tất cả nhóm</div>` : '';
      out.innerHTML = favHtml + rows.map(({ g, depth }) => `<button type="button" class="${depth && !s ? 'child d' + depth : ''} ${g.id === current ? 'on' : ''}" data-t="${g.id}">${tile(g, depth ? 34 : 40)}<span>${esc(g.name)}${s && g.parent ? `<small> · ${esc(gById(g.parent).name)}</small>` : ''}</span>${g.id === current ? I('check') : ''}</button>`).join('') || '<p>Không có nhóm nào khớp.</p>';
      out.querySelectorAll('[data-t]').forEach((b) => (b.onclick = () => { done = true; resolve(b.dataset.t); box.close(); }));
    };
    q.oninput = draw; draw();
    box.el.querySelector('[data-newg]').onclick = async () => {
      const { openEditorSheet } = await import('./groups.js');
      done = true; box.close();
      openEditorSheet(null, { type, compact, onDone: (id) => resolve(id || null) });
    };
    out.querySelector('.on')?.scrollIntoView({ block: 'center' });
    if (!compact) setTimeout(() => q.focus(), 50);
  });
}

export function openTxForm(tx, { compact = false, date, preset } = {}) {
  const st = tx
    ? { type: tx.type, expr: String(isCny(tx) ? tx.orig : tx.amount), note: tx.note || '', groupId: tx.groupId, date: tx.date, debt: !!tx.debt, person: tx.person || '', cur: isCny(tx) ? 'CNY' : 'VND' }
    : { type: 'exp', expr: '', note: '', groupId: '', date: date || ymd(), debt: false, person: '', cur: preset ? 'VND' : lastCur() };
  // sửa khoản ¥ cũ: giữ tỷ giá lúc nhập; khoản mới dùng tỷ giá trong Cài đặt
  const fx = isCny(tx) && +tx.fx > 0 ? +tx.fx : cnyRate();
  const cny = () => st.cur === 'CNY';
  // mở sẵn từ bảng nợ (vd "Thu nợ K"): khoản thu trả nợ, điền sẵn tên + số còn nợ
  if (!tx && preset) { st.type = preset.type || st.type; st.debt = !!preset.debt; st.person = preset.person || ''; if (preset.amount > 0) st.expr = String(preset.amount); }
  const amount = () => evalExpr(st.expr, cny());
  const toVnd = (v) => (cny() ? Math.round(v * fx) : v);
  const title = tx ? 'Sửa giao dịch' : 'Thêm giao dịch';
  const body = `
    <div class="tf-head">${compact ? '<button type="button" class="icb" data-x title="Đóng" aria-label="Đóng">' + I('x') + '</button>' : ''}<h3>${title}</h3><div class="spacer"></div>${tx ? `<button type="button" class="icb" data-del title="Xoá giao dịch" aria-label="Xoá giao dịch">${I('trash-2')}</button>` : ''}</div>
    <div class="seg2" role="tablist" data-tabkey="txtype"><span class="ind"></span><button type="button" data-type="exp">Khoản chi</button><button type="button" data-type="inc">Khoản thu</button></div>
    <div class="tf">
      <div class="tf-row ddwrap tf-amtrow"><button type="button" class="tf-ic cur" data-cur title="Đổi loại tiền: VND / Nhân dân tệ (¥)" aria-label="Đổi loại tiền"><b data-curlbl>VND</b>${I('arrow-left-right')}</button>
        ${compact ? '<div class="tf-amt" data-amtview aria-live="polite"></div>' : '<input id="txAmt" class="tf-amt" inputmode="decimal" placeholder="0" autocomplete="off">'}
        <span class="fxline" data-fxline></span>
        <div data-dd-amt></div></div>
      <div class="tf-row ddwrap tf-debt" data-debtrow><span class="tf-ic">${I('hand-coins')}</span>
        <span class="dbt-off" data-debtoff><b data-dlbl></b><small data-dhint></small></span>
        <input id="txPerson" class="tf-input" autocomplete="off" maxlength="40" aria-label="Tên người">
        <input type="checkbox" class="switch" data-debt aria-label="Ghi nợ"><div data-dd-person></div></div>
      <button type="button" class="tf-row tf-btn" data-pickgroup><span class="tf-gic" data-gicon></span><span class="tf-lbl" data-glabel></span>${I('chevron-right', 'tf-chev')}</button>
      <div class="tf-row ddwrap"><span class="tf-ic">${I('notebook-pen')}</span><input id="txNote" class="tf-input" placeholder="Thêm ghi chú" autocomplete="off" maxlength="120"><div data-dd-note></div></div>
      <div class="tf-row"><span class="tf-ic">${I('calendar-clock')}</span>
        <button type="button" class="icb" data-dshift="-1" title="Ngày trước" aria-label="Ngày trước">${I('chevron-left')}</button>
        <span class="tf-date"><span data-dlabel></span><input type="date" id="txDate" aria-label="Chọn ngày"></span>
        <button type="button" class="icb" data-dshift="1" title="Ngày sau" aria-label="Ngày sau">${I('chevron-right')}</button></div>
    </div>
    ${compact
      ? `<div class="quick noscroll" data-quick></div>
        <div class="keypad calc">${['C', '÷', '×', 'del', '7', '8', '9', '−', '4', '5', '6', '+', '1', '2', '3', 'ok', '0', '000', '='].map((k) => k === 'ok' ? '<button type="button" class="ok" data-save>Lưu</button>' : k === 'del' ? `<button type="button" class="op" data-k="del" title="Xoá số" aria-label="Xoá số">${I('delete')}</button>` : `<button type="button" data-k="${k}" class="${/[C÷×−+=]/.test(k) ? 'op' : ''}">${k}</button>`).join('')}</div>`
      : `<div class="actions"><button class="btn" type="button" data-x>Huỷ</button><button class="btn primary" type="button" data-save>Lưu (Enter)</button></div>`}`;

  const box = compact ? sheet(body, { cls: 'txsheet' }) : dialog(body, { wide: true });
  const el = box.el;
  const amtIn = el.querySelector('#txAmt'), amtView = el.querySelector('[data-amtview]');
  const note = el.querySelector('#txNote'), dateIn = el.querySelector('#txDate');
  const dA = el.querySelector('[data-dd-amt]'), dN = el.querySelector('[data-dd-note]'), dP = el.querySelector('[data-dd-person]');
  const person = el.querySelector('#txPerson'), debtSw = el.querySelector('[data-debt]');
  person.value = st.person;
  let hits = null, hi = -1;
  note.value = st.note;

  const drawType = () => {
    el.querySelectorAll('[data-type]').forEach((b) => { b.classList.toggle('on', b.dataset.type === st.type); b.classList.toggle('inc', b.dataset.type === 'inc'); });
    el.classList.toggle('is-inc', st.type === 'inc');
    el.dataset.tone = st.type;
    placeTabs(el);
    const q = el.querySelector('[data-quick]');
    if (q) q.innerHTML = quickAmounts(st.type, st.cur).map((v) => `<button type="button" class="chip txt" data-qa="${v}">${cny() ? fmtCny(v) : fmt(v)}</button>`).join('');
  };
  // ghi nợ (khoản chi) / trả nợ (khoản thu): không tính vào tổng chi / thu, chỉ cộng trừ vào nợ còn lại của người đó
  const drawDebt = () => {
    const inc = st.type === 'inc';
    debtSw.checked = st.debt;
    debtSw.setAttribute('aria-label', inc ? 'Trả nợ' : 'Ghi nợ');
    el.querySelector('[data-debtrow]').classList.toggle('on', st.debt);
    el.querySelector('[data-dlbl]').textContent = inc ? 'Trả nợ' : 'Ghi nợ';
    el.querySelector('[data-dhint]').textContent = inc ? 'Người ta trả lại tiền đã mượn' : 'Tạm chi, người ta sẽ trả lại';
    person.placeholder = inc ? 'Ai trả nợ?' : 'Ai nợ? (tên người)';
  };
  const showP = () => {
    close();
    if (!st.debt) return;
    const s = dkey(person.value.trim()), inc = st.type === 'inc';
    const ps = debts().filter((p) => (!s || dkey(p.name).includes(s)) && (!inc || p.left > 0)).slice(0, 6);
    if (!ps.length) return;
    dP.innerHTML = `<div class="dd" role="listbox"><div class="dd-h">${I('user-round')}${inc ? 'Người đang nợ bạn' : 'Người đã từng ghi nợ'}</div>${ps.map((p, i) => `<button type="button" role="option" data-pperson="${i}"><span class="av">${esc(p.name.slice(0, 1).toUpperCase())}</span><span class="t"><b>${esc(p.name)}</b><small>${p.left > 0 ? 'Còn nợ ' + fmt(p.left) + ' ₫' : 'Đã trả hết'}</small></span></button>`).join('')}</div>`;
    dP.querySelectorAll('[data-pperson]').forEach((b) => (b.onclick = () => {
      const p = ps[+b.dataset.pperson];
      st.person = p.name; person.value = p.name;
      if (inc && !amount()) { st.expr = String(p.left); drawAmt(); }
      guessGroup(); close();
    }));
  };
  // chưa chọn nhóm: lấy nhóm lần trước đã dùng cho đúng loại nợ (ưu tiên đúng người)
  const guessGroup = () => {
    if (st.groupId || !st.debt) return;
    const kind = st.type === 'inc' ? 'repay' : 'lend', k = dkey(st.person.trim());
    const prev = store.tx.filter((t) => t.debt === kind && t.type === st.type && gById(t.groupId)).sort((a, b) => (dkey(b.person || '') === k) - (dkey(a.person || '') === k) || b.date.localeCompare(a.date))[0];
    if (prev) { st.groupId = prev.groupId; drawGroup(); }
  };
  debtSw.onchange = () => { st.debt = debtSw.checked; drawDebt(); if (st.debt) { if (!compact || !person.value) person.focus(); showP(); guessGroup(); } else close(); };
  person.addEventListener('input', () => { st.person = person.value; showP(); });
  person.addEventListener('focus', showP);
  const drawGroup = () => {
    const g = gById(st.groupId);
    el.querySelector('[data-gicon]').innerHTML = g ? tile(g, 40) : '<span class="tf-empty"></span>';
    const p = g?.parent ? gById(g.parent) : null;
    el.querySelector('[data-glabel]').innerHTML = g ? `<b>${esc(g.name)}</b>${p ? `<small>${esc(p.name)}</small>` : ''}` : '<span class="ph">Chọn nhóm</span>';
  };
  const drawAmt = () => {
    const v = amount();
    el.querySelector('[data-fxline]').innerHTML = cny() ? `<b>≈ ${fmt(toVnd(v))} ₫</b><small>1 ¥ = ${fmt(fx)} ₫</small>` : '';
    if (amtIn) { if (document.activeElement !== amtIn || !v) amtIn.value = v ? v.toLocaleString('vi-VN', cny() ? { maximumFractionDigits: 2, useGrouping: false } : {}) : ''; return; }
    amtView.innerHTML = st.expr ? prettyExpr(st.expr) : '0';
  };
  // VND <-> ¥: giữ nguyên con số đang gõ, chỉ đổi loại tiền (bỏ số lẻ khi về VND)
  const drawCur = () => {
    el.querySelector('[data-curlbl]').textContent = cny() ? '¥ CNY' : 'VND';
    el.classList.toggle('is-cny', cny());
    const k = el.querySelector('.keypad [data-k="000"], .keypad [data-k="."]');
    if (k) { k.dataset.k = cny() ? '.' : '000'; k.textContent = cny() ? ',' : '000'; k.title = cny() ? 'Dấu phẩy (số lẻ)' : ''; }
    if (amtIn) amtIn.placeholder = cny() ? '0 ¥' : '0';
  };
  const setCur = (c) => {
    if (st.cur === c) return;
    st.cur = c; setLastCur(c);
    if (c === 'VND' && /\./.test(st.expr)) st.expr = String(amount() || '');
    close(); drawCur(); drawType(); drawAmt();
    toast(c === 'CNY' ? `Nhập bằng Nhân dân tệ · 1 ¥ = ${fmt(fx)} ₫` : 'Nhập bằng VND');
  };
  const drawDate = () => { el.querySelector('[data-dlabel]').textContent = dateLabel(st.date); dateIn.value = st.date; };
  let typingT = 0;
  const close = () => { clearTimeout(typingT); dA.innerHTML = ''; dN.innerHTML = ''; dP.innerHTML = ''; hits = null; hi = -1; };
  // đang gõ thì ẩn gợi ý; ngừng gõ 1 giây mới hiện
  const afterTyping = (show) => { close(); typingT = setTimeout(show, 1000); };
  const showA = () => { dN.innerHTML = ''; const v = /[+−×÷]/.test(st.expr) ? 0 : amount(); const r = amtHits(v, st.type, st.cur); hits = r?.items || null; hi = -1; dA.innerHTML = r ? ddHtml(`Số tiền này bạn đã nhập ${r.total} lần`, r.items) : ''; };
  const showN = () => { dA.innerHTML = ''; const r = noteHits(note.value, st.type); hits = r?.items || null; hi = -1; dN.innerHTML = r ? ddHtml('Ghi chú bạn đã dùng', r.items) : ''; };
  const pick = (i, fromNote) => {
    const t = hits?.[i]?.t;
    if (!t) return;
    st.note = t.note; note.value = t.note;
    if (hits[i].only) { close(); return; }
    st.type = t.type; st.groupId = t.groupId;
    if (fromNote || !amount()) { st.cur = isCny(t) ? 'CNY' : 'VND'; st.expr = String(isCny(t) ? t.orig : t.amount); drawCur(); }
    close(); drawType(); drawGroup(); drawAmt();
  };
  const chooseGroup = async () => {
    close();
    const id = await pickGroup(st.type, st.groupId, compact);
    if (id) { st.groupId = id; drawGroup(); }
  };

  el.addEventListener('click', (e) => {
    const p = e.target.closest('[data-pick]');
    if (p) { pick(+p.dataset.pick, !!p.closest('[data-dd-note]')); return; }
    const ty = e.target.closest('[data-type]');
    if (ty) { if (st.type !== ty.dataset.type) { close(); st.type = ty.dataset.type; const g = gById(st.groupId); if (g && g.type !== st.type) st.groupId = ''; drawType(); drawGroup(); drawDebt(); guessGroup(); } return; }
    if (e.target.closest('[data-ddx]')) { close(); return; }
    // chạm vào số tiền: đang mở gợi ý thì tắt, đang tắt thì mở lại
    if (e.target.closest('[data-amtview]')) { if (dA.innerHTML) close(); else showA(); return; }
    if (e.target.closest('[data-pickgroup]')) { chooseGroup(); return; }
    if (e.target.closest('[data-cur]')) { setCur(cny() ? 'VND' : 'CNY'); return; }
    const ds = e.target.closest('[data-dshift]');
    if (ds) { const d = parseYmd(st.date); d.setDate(d.getDate() + +ds.dataset.dshift); st.date = ymd(d); drawDate(); return; }
    const qa = e.target.closest('[data-qa]');
    if (qa) { st.expr = qa.dataset.qa; drawAmt(); showA(); return; }
    const k = e.target.closest('[data-k]');
    if (k) { key(k.dataset.k); return; }
    if (!e.target.closest('.dd, #txAmt, #txNote, #txPerson, [data-debt], [data-amtview]')) close();
  });
  // rung ngay lúc chạm phím (không đợi nhấc tay) để cảm giác như bàn phím thật
  el.addEventListener('pointerdown', (e) => {
    const b = e.target.closest('.keypad [data-k], .keypad [data-save], [data-qa]');
    if (!b) return;
    const k = b.dataset.k;
    haptic(b.matches('[data-save]') ? 'heavy' : k && !/^\d+$/.test(k) ? 'click' : 'tick');
  });
  const key = (k) => {
    let x = st.expr;
    if (k === 'del') x = x.slice(0, -1);
    else if (k === 'C') x = '';
    else if (k === '=') x = String(amount() || '');
    else if (/[+−×÷]/.test(k)) { if (!x || x.endsWith('.')) return; x = /[+−×÷]$/.test(x) ? x.slice(0, -1) + k : x + k; }
    else if (k === '.') { if (!cny()) return; const last = x.match(/[\d.]*$/)[0]; if (last.includes('.')) return; x += last ? '.' : '0.'; }
    else {
      const last = x.match(/[\d.]*$/)[0];
      if (last.includes('.') ? last.split('.')[1].length >= 2 : last.length >= 12) return;
      x = (last === '0' ? x.slice(0, -1) : x) + k;
      if (/(^|[+−×÷])0+\d/.test(x)) x = x.replace(/(^|[+−×÷])0+(\d)/g, '$1$2');
    }
    st.expr = x; drawAmt(); afterTyping(showA);
  };
  if (amtIn) {
    amtIn.addEventListener('input', () => {
      if (cny()) {
        // ¥: cho gõ số lẻ bằng dấu phẩy hoặc chấm, tối đa 2 chữ số sau dấu
        const m = amtIn.value.replace(/[^\d.,]/g, '').replace(',', '.').match(/^(\d{0,9})(\.\d{0,2})?/);
        const a = m ? m[1].replace(/^0+(?=\d)/, '') : '', b = m?.[2] || '';
        st.expr = a || b ? (a || '0') + b : '';
        amtIn.value = st.expr.replace('.', ',');
      } else { st.expr = String(parseInt(amtIn.value.replace(/\D/g, ''), 10) || ''); amtIn.value = st.expr ? (+st.expr).toLocaleString('vi-VN') : ''; }
      drawAmt(); afterTyping(showA);
    });
  }
  note.addEventListener('input', () => { st.note = note.value; afterTyping(showN); });
  // chỉ hiện gợi ý khi đang gõ, không tự bật lúc mở bảng / chuyển ô
  note.addEventListener('focus', close);
  // bấm vào chữ ngày là mở lịch
  const openCal = () => { try { dateIn.showPicker(); } catch { dateIn.focus(); dateIn.click(); } };
  el.querySelector('.tf-date').addEventListener('click', (e) => { if (e.target !== dateIn) openCal(); });
  dateIn.addEventListener('click', (e) => { e.preventDefault(); openCal(); });
  dateIn.addEventListener('change', () => { if (dateIn.value) { st.date = dateIn.value; drawDate(); } });
  el.addEventListener('keydown', (e) => {
    const dd = el.querySelector('.dd');
    if (dd && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      e.preventDefault();
      const n = dd.querySelectorAll('[data-pick]').length;
      hi = (hi + (e.key === 'ArrowDown' ? 1 : -1) + n) % n;
      dd.querySelectorAll('[data-pick]').forEach((b, i) => b.classList.toggle('hi', i === hi));
      return;
    }
    if (e.key === 'Escape' && dd) { e.preventDefault(); e.stopPropagation(); close(); return; }
    if (e.key === 'Enter') {
      e.preventDefault();
      if (dd && hi >= 0) { pick(hi, !!dd.closest('[data-dd-note]')); return; }
      save();
      return;
    }
    if (!amtIn && document.activeElement !== note) {
      const map = { '/': '÷', '*': '×', '-': '−', '+': '+', Backspace: 'del', '=': '=' };
      if (/^\d$/.test(e.key)) key(e.key); else if (e.key === ',' || e.key === '.') key('.'); else if (map[e.key]) { e.preventDefault(); key(map[e.key]); }
    }
  });

  const save = () => {
    const v = amount();
    st.note = note.value.trim();
    if (v <= 0) {
      toast('Hãy nhập số tiền');
      const t = amtIn || amtView; t.classList.remove('shake'); void t.offsetWidth; t.classList.add('shake'); amtIn?.focus();
      return;
    }
    st.person = person.value.trim().replace(/\s+/g, ' ');
    if (st.debt && !st.person) { toast(st.type === 'inc' ? 'Hãy ghi tên người trả nợ' : 'Hãy ghi tên người nợ'); person.focus(); return; }
    if (!st.groupId || !gById(st.groupId)) { toast('Hãy chọn nhóm'); chooseGroup(); return; }
    const data = { amount: toVnd(v), type: st.type, groupId: st.groupId, note: st.note, date: st.date };
    if (cny()) Object.assign(data, { cur: 'CNY', orig: v, fx });
    else if (isCny(tx)) Object.assign(data, { cur: null, orig: null, fx: null });
    if (st.debt) Object.assign(data, { debt: st.type === 'inc' ? 'repay' : 'lend', person: st.person });
    else if (tx?.debt) Object.assign(data, { debt: null, person: null });
    if (tx) { updateTx(tx.id, data); toast('Đã lưu thay đổi'); }
    else {
      addTx(data);
      if (st.debt) { const p = debts().find((x) => dkey(x.name) === dkey(st.person)); if (p) toast(p.left > 0 ? `${p.name} còn nợ ${fmt(p.left)} ₫` : `${p.name} đã trả hết nợ`); }
    }
    box.close();
  };
  el.querySelectorAll('[data-save]').forEach((b) => (b.onclick = save));
  const del = el.querySelector('[data-del]');
  if (del) del.onclick = async () => {
    if (await confirmBox('Xoá giao dịch?', `${esc(tx.note || gById(tx.groupId)?.name || '')} · ${fmt(tx.amount)} ₫`, 'Xoá', true)) {
      const copy = { ...tx };
      deleteTx(tx.id); box.close();
      toast('Đã xoá giao dịch', { label: 'Hoàn tác', run: () => addTx(copy) });
    }
  };

  forgetTab('txtype'); drawCur(); drawType(); drawGroup(); drawAmt(); drawDate(); drawDebt();
  if (st.debt && !st.groupId) guessGroup();
  if (amtIn) setTimeout(() => amtIn.focus(), 60);
  return box;
}
export { WD };
