// Kho dữ liệu: chế độ "local" (chỉ trên máy) hoặc "cloud" (Firestore, có offline)
import { DEFAULT_GROUPS, LEGACY, LUC2E } from './defaults.js';
import { ls, uid as newId, dkey } from './util.js';
import { fb, initFirebase } from './firebase.js';

const LS_DATA = 'mml.data.v1';
const subs = new Set();

export const store = {
  groups: [],
  tx: [],
  mode: 'local', // 'local' | 'cloud'
  user: null, // { uid, email }
  syncState: 'local', // 'local' | 'synced' | 'pending' | 'error'
  fbReady: false,
};

const emit = () => subs.forEach((f) => f());
export const subscribe = (f) => { subs.add(f); return () => subs.delete(f); };

// ---------- truy vấn ----------
export const gById = (id) => store.groups.find((g) => g.id === id);
export const kids = (id) => store.groups.filter((g) => g.parent === id).sort(byOrder);
export const tops = (type) => store.groups.filter((g) => !g.parent && g.type === type).sort(byOrder);
function byOrder(a, b) { return (a.order ?? 0) - (b.order ?? 0) || a.name.localeCompare(b.name, 'vi'); }
// cây nhóm tối đa 3 cấp: nhóm cha (0) › nhóm con (1) › nhóm con cấp 2 (2)
export const MAX_DEPTH = 2;
export const groupIds = (id) => [id, ...kids(id).flatMap((k) => groupIds(k.id))];
export function depthOf(id) { let d = 0, g = gById(id); while (g?.parent && d < 5) { g = gById(g.parent); d++; } return d; }
export const heightOf = (id) => { const ks = kids(id); return ks.length ? 1 + Math.max(...ks.map((k) => heightOf(k.id))) : 0; };
export function rootOf(g) { let r = g, n = 0; while (r?.parent && gById(r.parent) && n < 5) { r = gById(r.parent); n++; } return r; }
// danh sách phẳng theo thứ tự cây (dùng cho hộp chọn nhóm): [{ g, depth }]
export const flatTree = (type) => { const out = []; const walk = (g, d) => { out.push({ g, depth: d }); kids(g.id).forEach((k) => walk(k, d + 1)); }; tops(type).forEach((t) => walk(t, 0)); return out; };
// nhóm có thể làm nhóm cha của id (id = null khi tạo nhóm mới)
export const parentChoices = (type, id) => flatTree(type).filter(({ g, depth }) => depth < MAX_DEPTH && (!id || (!groupIds(id).includes(g.id) && depth + 1 + heightOf(id) <= MAX_DEPTH)));
export const txCount = (id) => store.tx.reduce((n, t) => n + (t.groupId === id ? 1 : 0), 0);

// ---------- local ----------
function loadLocal() {
  const d = ls.get(LS_DATA);
  if (d && Array.isArray(d.groups)) { store.groups = d.groups; store.tx = d.tx || []; }
  else { store.groups = DEFAULT_GROUPS.map((g) => ({ ...g })); store.tx = []; saveLocal(); ls.set(MIGR_KEY('local'), 1); ls.set(MIGR3_KEY('local'), 1); }
}

// Nâng cấp dữ liệu bản cũ: dùng cấu trúc nhóm Money Lover + bộ icon mới (chạy 1 lần cho mỗi kho dữ liệu)
const MIGR_KEY = (who) => 'mml.migr2.' + who;
function migrate(who) {
  if (ls.get(MIGR_KEY(who))) return;
  const ops = [];
  const have = new Set(store.groups.map((g) => g.id));
  for (const d of DEFAULT_GROUPS) {
    if (!have.has(d.id)) ops.push({ type: 'set', col: 'groups', id: d.id, data: strip(d) });
    else ops.push({ type: 'update', col: 'groups', id: d.id, data: { icon: d.icon, color: d.color, order: d.order } });
  }
  for (const t of store.tx) if (LEGACY[t.groupId]) ops.push({ type: 'update', col: 'tx', id: t.id, data: { groupId: LEGACY[t.groupId] } });
  for (const g of store.groups) {
    if (LEGACY[g.id]) ops.push({ type: 'delete', col: 'groups', id: g.id });
    else if (g.parent && LEGACY[g.parent]) {
      const np = DEFAULT_GROUPS.find((d) => d.id === LEGACY[g.parent]);
      ops.push({ type: 'update', col: 'groups', id: g.id, data: { parent: np ? (np.parent || np.id) : null } });
    }
  }
  ls.set(MIGR_KEY(who), 1);
  apply(ops);
}
// Bản 1.0.10: đổi icon nét sang icon 3D (nhóm mặc định lấy icon mới, nhóm tự tạo đổi theo icon tương ứng)
const MIGR3_KEY = (who) => 'mml.migr3.' + who;
function migrate3(who) {
  if (ls.get(MIGR3_KEY(who))) return;
  const ops = [];
  for (const g of store.groups) {
    if (String(g.icon || '').startsWith('e:')) continue;
    const d = DEFAULT_GROUPS.find((x) => x.id === g.id);
    const icon = d ? d.icon : LUC2E[g.icon] ? 'e:' + LUC2E[g.icon] : null;
    if (icon) ops.push({ type: 'update', col: 'groups', id: g.id, data: { icon } });
  }
  ls.set(MIGR3_KEY(who), 1);
  if (ops.length) apply(ops);
}
function saveLocal() { ls.set(LS_DATA, { groups: store.groups, tx: store.tx }); }

// ---------- khởi động ----------
let unwatch = null;
export function initStore() {
  loadLocal();
  migrate('local'); migrate3('local');
  store.fbReady = initFirebase();
  if (store.fbReady) {
    fb.onUser(async (u) => {
      if (unwatch) { unwatch(); unwatch = null; }
      if (!u) { store.user = null; store.mode = 'local'; store.syncState = 'local'; loadLocal(); emit(); return; }
      store.user = { uid: u.uid, email: u.email };
      store.mode = 'cloud';
      store.syncState = 'pending';
      emit();
      try {
        if (await fb.isEmpty(u.uid)) await seedCloud(u.uid);
      } catch (e) { console.warn('seed', e); }
      let gotG = false, gotT = false;
      const ready = () => { if (gotG && gotT) { migrate(u.uid); migrate3(u.uid); } };
      unwatch = fb.watch(u.uid,
        (gs) => { store.groups = gs; store.syncState = 'synced'; gotG = true; ready(); emit(); },
        (ts) => { store.tx = ts; store.syncState = 'synced'; gotT = true; ready(); emit(); },
        (e) => { console.error(e); store.syncState = 'error'; emit(); });
    });
  }
  emit();
}

// tài khoản mới: đưa dữ liệu đang có trên máy lên (hoặc nhóm mặc định)
async function seedCloud(u) {
  const local = ls.get(LS_DATA);
  const groups = local?.groups?.length ? local.groups : DEFAULT_GROUPS.map((g) => ({ ...g }));
  const tx = local?.tx || [];
  const ops = [
    ...groups.map((g) => ({ type: 'set', col: 'groups', id: g.id, data: strip(g) })),
    ...tx.map((t) => ({ type: 'set', col: 'tx', id: t.id, data: strip(t) })),
  ];
  await fb.batch(u, ops);
}
const strip = (o) => { const { id, ...rest } = o; return rest; };

// ---------- ghi ----------
// Ghi Firestore không chờ (offline vẫn ghi vào bộ nhớ đệm, có mạng sẽ tự đẩy lên)
function cloud(p) { store.syncState = 'pending'; emit(); p.catch((e) => { console.error(e); store.syncState = 'error'; emit(); }); }

function apply(ops) {
  // ops: [{type, col:'groups'|'tx', id, data}]
  if (store.mode === 'cloud' && store.user) { cloud(fb.batch(store.user.uid, ops)); return; }
  for (const o of ops) {
    const arr = o.col === 'groups' ? store.groups : store.tx;
    const i = arr.findIndex((x) => x.id === o.id);
    if (o.type === 'set') { if (i >= 0) arr[i] = { ...o.data, id: o.id }; else arr.push({ ...o.data, id: o.id }); }
    else if (o.type === 'update') { if (i >= 0) arr[i] = { ...arr[i], ...o.data }; }
    else if (i >= 0) arr.splice(i, 1);
  }
  saveLocal();
  emit();
}

const now = () => Date.now();

export function addTx({ amount, type, groupId, note, date, debt, person, cur, orig, fx }) {
  const id = newId();
  const d = { amount: Math.round(amount), type, groupId, note: note || '', date, createdAt: now(), updatedAt: now() };
  if (debt) { d.debt = debt; d.person = person; }
  if (cur === 'CNY') { d.cur = cur; d.orig = orig; d.fx = fx; }
  apply([{ type: 'set', col: 'tx', id, data: d }]);
  return id;
}

// ---------- ghi nợ / trả nợ ----------
// chi "ghi nợ" (debt: 'lend') và thu "trả nợ" (debt: 'repay') chỉ là tiền tạm ứng: không tính vào tổng chi / thu
export const counted = (t) => !t.exclude && !t.debt;
const pkey = (n) => dkey(n).replace(/\s+/g, ' ').trim();
// nợ theo từng người: [{ key, name, lent, repaid, left, last, tx }] — người còn nợ nhiều nhất lên đầu
export function debts() {
  const m = new Map();
  for (const t of store.tx) {
    if (!t.debt || !t.person) continue;
    const k = pkey(t.person);
    if (!k) continue;
    const p = m.get(k) || { key: k, name: t.person.trim(), lent: 0, repaid: 0, last: '', tx: [] };
    if (t.debt === 'lend') p.lent += t.amount; else p.repaid += t.amount;
    if (t.date >= p.last) { p.last = t.date; p.name = t.person.trim(); }
    p.tx.push(t);
    m.set(k, p);
  }
  return [...m.values()].map((p) => ({ ...p, left: p.lent - p.repaid })).sort((a, b) => (b.left > 0) - (a.left > 0) || b.left - a.left || b.last.localeCompare(a.last));
}
export const debtLeft = () => debts().reduce((a, p) => a + Math.max(0, p.left), 0);
export function updateTx(id, patch) { apply([{ type: 'update', col: 'tx', id, data: { ...patch, updatedAt: now() } }]); }
export function deleteTx(id) { apply([{ type: 'delete', col: 'tx', id }]); }
// đổi thứ tự giao dịch trong 1 ngày: ids theo thứ tự mới (trên xuống)
export function reorderTx(ids) { apply(ids.map((id, i) => ({ type: 'update', col: 'tx', id, data: { pos: i } }))); }

export function addGroup({ name, icon, color, type, parent }) {
  const id = 'g' + newId().slice(0, 12);
  const order = Math.max(0, ...store.groups.map((g) => g.order ?? 0)) + 1;
  apply([{ type: 'set', col: 'groups', id, data: { name, icon, color, type, parent: parent || null, order } }]);
  return id;
}
export function updateGroup(id, patch) { apply([{ type: 'update', col: 'groups', id, data: patch }]); }

// trả về '' nếu được, hoặc lý do không được
export function canMove(id, parent) {
  const g = gById(id);
  if (!g) return 'Không tìm thấy nhóm';
  if (!parent) return g.parent ? '' : 'Nhóm này đã là nhóm cha';
  const p = gById(parent);
  if (id === parent) return 'Không thể thả vào chính nó';
  if (!p) return 'Không tìm thấy nhóm cha';
  if (groupIds(id).includes(parent)) return 'Không thể chuyển nhóm vào nhóm con của chính nó';
  if (depthOf(parent) >= MAX_DEPTH) return 'Chỉ có 3 cấp: không thể thả vào nhóm con cấp 2';
  if (depthOf(parent) + 1 + heightOf(id) > MAX_DEPTH) return `"${g.name}" đang có nhóm con cấp 2, chuyển vào đây sẽ vượt quá 3 cấp`;
  if (p.type !== g.type) return 'Không thể trộn nhóm chi với nhóm thu';
  if (g.parent === parent) return `"${g.name}" đã nằm trong "${p.name}"`;
  return '';
}
export function moveGroup(id, parent) { apply([{ type: 'update', col: 'groups', id, data: { parent: parent || null } }]); }

// gộp các nhóm ids vào target: giao dịch và nhóm con chuyển sang target
export function mergeGroups(ids, target) {
  const t = gById(target);
  if (!t) return 0;
  const ops = [];
  let moved = 0;
  for (const id of ids) {
    if (id === target) continue;
    for (const x of store.tx) if (x.groupId === id) { ops.push({ type: 'update', col: 'tx', id: x.id, data: { groupId: target } }); moved++; }
    // nhóm con của nhóm bị gộp: chuyển sang dưới nhóm đích nếu còn trong giới hạn 3 cấp, không thì lên 1 cấp
    for (const k of kids(id)) {
      if (k.id === target || ids.includes(k.id)) continue;
      const place = [t.id, t.parent, null].find((p) => !p || (!groupIds(k.id).includes(p) && depthOf(p) + 1 + heightOf(k.id) <= MAX_DEPTH));
      ops.push({ type: 'update', col: 'groups', id: k.id, data: { parent: place || null } });
    }
    ops.push({ type: 'delete', col: 'groups', id });
  }
  // nhóm đích nằm trong nhóm bị gộp: kéo lên nhóm tổ tiên gần nhất còn giữ lại
  if (t.parent && ids.includes(t.parent)) {
    let p = gById(t.parent);
    while (p && ids.includes(p.id)) p = p.parent ? gById(p.parent) : null;
    ops.push({ type: 'update', col: 'groups', id: t.id, data: { parent: p ? p.id : null } });
  }
  apply(ops);
  return moved;
}
export function deleteGroup(id) {
  if (txCount(id)) return 'Nhóm còn giao dịch. Hãy dùng "Gộp" để chuyển giao dịch sang nhóm khác.';
  if (kids(id).length) return 'Nhóm còn nhóm con. Hãy chuyển hoặc xoá các nhóm con trước.';
  apply([{ type: 'delete', col: 'groups', id }]);
  return '';
}

// nhập hàng loạt (từ file CSV): ghi đè theo id nên nhập lại không bị trùng
export function importData(groups, tx, removeIds = [], reparent = [], delTx = []) {
  const ops = [
    ...delTx.map((id) => ({ type: 'delete', col: 'tx', id })),
    ...groups.map((g) => ({ type: 'set', col: 'groups', id: g.id, data: { name: g.name, icon: g.icon, color: g.color, type: g.type, parent: g.parent || null, order: g.order ?? 0 } })),
    ...tx.map((t) => ({ type: 'set', col: 'tx', id: t.id, data: strip(t) })),
    ...reparent.map(([id, parent]) => ({ type: 'update', col: 'groups', id, data: { parent } })),
    ...removeIds.map((id) => ({ type: 'delete', col: 'groups', id })),
  ];
  if (store.mode === 'cloud' && store.user) { cloud(fb.batch(store.user.uid, ops)); return; }
  if (delTx.length) { const dt = new Set(delTx); store.tx = store.tx.filter((t) => !dt.has(t.id)); }
  const gi = new Map(store.groups.map((g, i) => [g.id, i]));
  const ti = new Map(store.tx.map((t, i) => [t.id, i]));
  for (const o of ops) {
    if (o.type === 'delete') continue;
    const arr = o.col === 'groups' ? store.groups : store.tx, idx = o.col === 'groups' ? gi : ti;
    const i = idx.get(o.id);
    if (o.type === 'update') { if (i != null) arr[i] = { ...arr[i], ...o.data }; continue; }
    const row = { ...o.data, id: o.id };
    if (i != null) arr[i] = row; else { idx.set(o.id, arr.length); arr.push(row); }
  }
  const del = new Set(removeIds);
  if (del.size) store.groups = store.groups.filter((g) => !del.has(g.id));
  saveLocal();
  emit();
}

// ---------- tài khoản ----------
export async function signIn(email, pass) { await fb.signIn(email, pass); }
export async function signUp(email, pass) { await fb.signUp(email, pass); }
export async function signOutUser() { await fb.signOut(); }
export const resetPassword = (email) => fb.resetPass(email);
