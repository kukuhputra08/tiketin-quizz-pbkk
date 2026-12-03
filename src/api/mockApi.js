// Mock API — meniru kontrak REST API CodeIgniter 4 (lihat PRD bagian 10).
// Data disimpan di localStorage. Untuk produksi, ganti isi fungsi di file ini
// dengan fetch() ke endpoint CI4 tanpa mengubah komponen React.
import { seed } from './seed';

const KEY = 'tiketin_db_v1';
const HOLD_MINUTES = 30;
const MAX_PER_CATEGORY = 5;

const delay = (ms = 150) => new Promise((r) => setTimeout(r, ms));
const clone = (x) => JSON.parse(JSON.stringify(x));

function load() {
  const raw = localStorage.getItem(KEY);
  if (!raw) {
    const db = seed();
    localStorage.setItem(KEY, JSON.stringify(db));
    return db;
  }
  return JSON.parse(raw);
}
function save(db) {
  localStorage.setItem(KEY, JSON.stringify(db));
}
function nextId(list) {
  return list.reduce((m, x) => Math.max(m, x.id), 0) + 1;
}
function randCode(len = 6) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let s = '';
  for (let i = 0; i < len; i++) s += chars[Math.floor(Math.random() * chars.length)];
  return s;
}
function fail(message) {
  const e = new Error(message);
  throw e;
}

// F-03: pesanan PENDING yang lewat batas waktu otomatis EXPIRED (kuota kembali)
function expireOrders(db) {
  const now = Date.now();
  let changed = false;
  db.orders.forEach((o) => {
    if (o.status === 'PENDING' && new Date(o.expires_at).getTime() < now) {
      o.status = 'EXPIRED';
      changed = true;
    }
  });
  if (changed) save(db);
  return db;
}
function db() {
  return expireOrders(load());
}

// F-02: kuota tersisa = kuota - terjual - pending
function usedQty(d, categoryId) {
  return d.orders
    .filter((o) => o.status === 'PAID' || o.status === 'PENDING')
    .flatMap((o) => o.items)
    .filter((i) => i.ticket_category_id === categoryId)
    .reduce((s, i) => s + i.qty, 0);
}
function soldQty(d, categoryId) {
  return d.orders
    .filter((o) => o.status === 'PAID')
    .flatMap((o) => o.items)
    .filter((i) => i.ticket_category_id === categoryId)
    .reduce((s, i) => s + i.qty, 0);
}
function withCategories(d, ev) {
  const cats = d.categories
    .filter((c) => c.event_id === ev.id)
    .map((c) => ({ ...c, sold: soldQty(d, c.id), remaining: Math.max(0, c.quota - usedQty(d, c.id)) }));
  const minPrice = cats.length ? Math.min(...cats.map((c) => c.price)) : 0;
  return { ...ev, categories: cats, min_price: minPrice, remaining: cats.reduce((s, c) => s + c.remaining, 0) };
}
function publicUser(u) {
  const { password, ...rest } = u;
  return rest;
}
function requireAdmin(user) {
  if (!user || user.role !== 'admin') fail('Akses ditolak: khusus admin.');
}

// ---------------- AUTH ----------------
export async function register({ name, email, phone, password }) {
  await delay();
  const d = db();
  if (!name || !email || !password) fail('Nama, email, dan password wajib diisi.');
  if (password.length < 6) fail('Password minimal 6 karakter.');
  if (d.users.some((u) => u.email.toLowerCase() === email.toLowerCase())) fail('Email sudah terdaftar.');
  const user = {
    id: nextId(d.users), name, email, phone: phone || '', password,
    role: 'user', is_active: true, created_at: new Date().toISOString(),
  };
  d.users.push(user);
  save(d);
  return publicUser(user);
}

export async function login({ email, password }) {
  await delay();
  const d = db();
  const u = d.users.find((x) => x.email.toLowerCase() === (email || '').toLowerCase());
  if (!u || u.password !== password) fail('Email atau password salah.');
  if (!u.is_active) fail('Akun dinonaktifkan. Hubungi admin.');
  return publicUser(u);
}

// ---------------- EVENTS (publik) ----------------
export async function getEvents({ q = '', type = '', mode = '', city = '' } = {}) {
  await delay();
  const d = db();
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const term = q.trim().toLowerCase();
  return d.events
    .filter((e) => e.status === 'published' && new Date(e.start_at) >= today) // F-01
    .filter((e) => !type || e.type === type)
    .filter((e) => !mode || e.mode === mode)
    .filter((e) => !city || e.city === city)
    .filter((e) => !term || [e.title, e.speaker, e.organizer, e.city].join(' ').toLowerCase().includes(term))
    .sort((a, b) => new Date(a.start_at) - new Date(b.start_at))
    .map((e) => withCategories(d, e));
}

export async function getEvent(id) {
  await delay();
  const d = db();
  const ev = d.events.find((e) => e.id === Number(id));
  if (!ev) fail('Acara tidak ditemukan.');
  return withCategories(d, ev);
}

export async function getCities() {
  const d = db();
  return [...new Set(d.events.filter((e) => e.mode === 'offline').map((e) => e.city))].sort();
}

// ---------------- ORDERS (peserta) ----------------
export async function createOrder(user, { event_id, items, buyer_name, buyer_email, buyer_phone, holders }) {
  await delay();
  if (!user) fail('Silakan login terlebih dahulu.');
  const d = db();
  const ev = d.events.find((e) => e.id === Number(event_id));
  if (!ev || ev.status !== 'published') fail('Acara tidak tersedia.');
  const chosen = items.filter((i) => i.qty > 0);
  if (!chosen.length) fail('Pilih minimal 1 tiket.');
  if (!buyer_name || !buyer_email || !buyer_phone) fail('Data pemesan wajib dilengkapi.');

  const now = new Date();
  let total = 0;
  const orderItems = chosen.map((i) => {
    const cat = d.categories.find((c) => c.id === i.ticket_category_id && c.event_id === ev.id);
    if (!cat) fail('Kategori tiket tidak valid.');
    if (i.qty > MAX_PER_CATEGORY) fail(`Maksimal ${MAX_PER_CATEGORY} tiket per kategori.`);
    if (now < new Date(cat.sale_start) || now > new Date(cat.sale_end)) fail(`Penjualan ${cat.name} tidak sedang dibuka.`);
    const remaining = cat.quota - usedQty(d, cat.id);
    if (i.qty > remaining) fail(`Sisa kuota ${cat.name} hanya ${remaining}.`);
    total += cat.price * i.qty;
    return { ticket_category_id: cat.id, name: cat.name, qty: i.qty, price: cat.price };
  });

  const ymd = now.toISOString().slice(0, 10).replace(/-/g, '');
  const order = {
    id: nextId(d.orders),
    code: `INV-${ymd}-${randCode(4)}`,
    user_id: user.id,
    event_id: ev.id,
    buyer_name, buyer_email, buyer_phone,
    holders: holders || [],
    items: orderItems,
    total,
    status: total === 0 ? 'PAID' : 'PENDING',
    payment: total === 0 ? { method: 'free', status: 'success', paid_at: now.toISOString() } : null,
    created_at: now.toISOString(),
    expires_at: new Date(now.getTime() + HOLD_MINUTES * 60000).toISOString(),
    paid_at: total === 0 ? now.toISOString() : null,
  };
  d.orders.push(order);
  if (order.status === 'PAID') issueTickets(d, order);
  save(d);
  return clone(order);
}

function issueTickets(d, order) {
  let idx = 0;
  order.items.forEach((item) => {
    for (let n = 0; n < item.qty; n++) {
      let code;
      do code = `TKT-${randCode(6)}`;
      while (d.tickets.some((t) => t.code === code));
      d.tickets.push({
        id: nextId(d.tickets),
        code,
        order_id: order.id,
        ticket_category_id: item.ticket_category_id,
        category_name: item.name,
        holder_name: order.holders[idx] || order.buyer_name,
        status: 'ACTIVE',
        checked_in_at: null,
      });
      idx++;
    }
  });
}

function orderView(d, o) {
  const ev = d.events.find((e) => e.id === o.event_id);
  return { ...clone(o), event: ev ? clone(ev) : null };
}

export async function getOrder(user, code) {
  await delay();
  const d = db();
  const o = d.orders.find((x) => x.code === code);
  if (!o) fail('Pesanan tidak ditemukan.');
  if (!user || (user.role !== 'admin' && user.id !== o.user_id)) fail('Anda tidak berhak melihat pesanan ini.'); // F-05
  return orderView(d, o);
}

export async function getMyOrders(user) {
  await delay();
  const d = db();
  return d.orders
    .filter((o) => o.user_id === user.id)
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    .map((o) => orderView(d, o));
}

export async function payOrder(user, code, method) {
  await delay(500);
  const d = db();
  const o = d.orders.find((x) => x.code === code);
  if (!o || o.user_id !== user.id) fail('Pesanan tidak ditemukan.');
  if (o.status !== 'PENDING') fail(`Pesanan berstatus ${o.status}, tidak dapat dibayar.`);
  if (o.payment && o.payment.method === 'bank_transfer') fail('Pembayaran sedang menunggu verifikasi admin.');
  const now = new Date().toISOString();
  if (method === 'bank_transfer') {
    // Menunggu verifikasi manual admin (A-05)
    o.payment = { method, amount: o.total, status: 'waiting', paid_at: now };
    // Bukti transfer sudah dikirim: kuota ditahan 1x24 jam selama menunggu verifikasi
    o.expires_at = new Date(Date.now() + 24 * 3600 * 1000).toISOString();
  } else {
    // VA / e-wallet: simulasi callback gateway sukses
    o.payment = { method, amount: o.total, status: 'success', paid_at: now };
    o.status = 'PAID';
    o.paid_at = now;
    issueTickets(d, o);
  }
  save(d);
  return orderView(d, o);
}

export async function getOrderTickets(user, code) {
  await delay();
  const d = db();
  const o = d.orders.find((x) => x.code === code);
  if (!o) fail('Pesanan tidak ditemukan.');
  if (!user || (user.role !== 'admin' && user.id !== o.user_id)) fail('Anda tidak berhak melihat e-ticket ini.');
  if (o.status !== 'PAID') fail('E-ticket terbit setelah pembayaran lunas.');
  return { order: orderView(d, o), tickets: clone(d.tickets.filter((t) => t.order_id === o.id)) };
}

// ---------------- ADMIN ----------------
export async function adminSummary(user) {
  requireAdmin(user);
  await delay();
  const d = db();
  const paid = d.orders.filter((o) => o.status === 'PAID');
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return {
    revenue: paid.reduce((s, o) => s + o.total, 0),
    tickets_sold: d.tickets.length,
    checked_in: d.tickets.filter((t) => t.status === 'USED').length,
    pending: d.orders.filter((o) => o.status === 'PENDING').length,
    waiting_verification: d.orders.filter((o) => o.status === 'PENDING' && o.payment?.status === 'waiting').length,
    active_events: d.events.filter((e) => e.status === 'published' && new Date(e.start_at) >= today).length,
    users: d.users.filter((u) => u.role === 'user').length,
    recent_orders: d.orders
      .slice()
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
      .slice(0, 6)
      .map((o) => orderView(d, o)),
  };
}

export async function adminGetEvents(user) {
  requireAdmin(user);
  await delay();
  const d = db();
  return d.events
    .slice()
    .sort((a, b) => new Date(b.start_at) - new Date(a.start_at))
    .map((e) => ({ ...withCategories(d, e), has_orders: d.orders.some((o) => o.event_id === e.id) }));
}

const EVENT_REQUIRED = ['title', 'type', 'description', 'speaker', 'organizer', 'mode', 'venue', 'start_at', 'end_at'];

export async function adminSaveEvent(user, data) {
  requireAdmin(user);
  await delay();
  const d = db();
  for (const f of EVENT_REQUIRED) if (!String(data[f] ?? '').trim()) fail(`Field "${f}" wajib diisi.`);
  if (data.mode === 'offline' && !String(data.city ?? '').trim()) fail('Kota wajib diisi untuk acara offline.');
  if (new Date(data.end_at) < new Date(data.start_at)) fail('Waktu selesai harus setelah waktu mulai.');
  const fields = {
    title: data.title, type: data.type, description: data.description, speaker: data.speaker,
    organizer: data.organizer, mode: data.mode, venue: data.venue, city: data.mode === 'online' ? 'Online' : data.city,
    start_at: data.start_at, end_at: data.end_at, banner_color: data.banner_color || '#4f46e5',
    status: data.status || 'draft',
  };
  if (data.id) {
    const ev = d.events.find((e) => e.id === data.id);
    if (!ev) fail('Acara tidak ditemukan.');
    Object.assign(ev, fields);
  } else {
    d.events.push({ id: nextId(d.events), ...fields, created_at: new Date().toISOString() });
  }
  save(d);
}

export async function adminDeleteEvent(user, id) {
  requireAdmin(user);
  await delay();
  const d = db();
  if (d.orders.some((o) => o.event_id === id)) fail('Acara sudah memiliki transaksi. Ubah status menjadi draft (unpublish).');
  d.events = d.events.filter((e) => e.id !== id);
  d.categories = d.categories.filter((c) => c.event_id !== id);
  save(d);
}

export async function adminSaveCategory(user, data) {
  requireAdmin(user);
  await delay();
  const d = db();
  if (!data.name?.trim()) fail('Nama kategori wajib diisi.');
  const price = Number(data.price);
  const quota = Number(data.quota);
  if (!(price >= 0)) fail('Harga tidak valid.');
  if (!(quota > 0)) fail('Kuota harus lebih dari 0.');
  if (!data.sale_start || !data.sale_end) fail('Periode penjualan wajib diisi.');
  if (new Date(data.sale_end) < new Date(data.sale_start)) fail('Akhir penjualan harus setelah awal penjualan.');
  const fields = { name: data.name, price, quota, sale_start: data.sale_start, sale_end: data.sale_end };
  if (data.id) {
    const cat = d.categories.find((c) => c.id === data.id);
    if (!cat) fail('Kategori tidak ditemukan.');
    const used = usedQty(d, cat.id);
    if (quota < used) fail(`Kuota tidak boleh kurang dari tiket terjual/dipesan (${used}).`);
    Object.assign(cat, fields);
  } else {
    d.categories.push({ id: nextId(d.categories), event_id: data.event_id, ...fields });
  }
  save(d);
}

export async function adminDeleteCategory(user, id) {
  requireAdmin(user);
  await delay();
  const d = db();
  if (d.orders.some((o) => o.items.some((i) => i.ticket_category_id === id))) fail('Kategori sudah dipakai dalam transaksi.');
  d.categories = d.categories.filter((c) => c.id !== id);
  save(d);
}

export async function adminGetOrders(user, { status = '', q = '' } = {}) {
  requireAdmin(user);
  await delay();
  const d = db();
  const term = q.trim().toLowerCase();
  return d.orders
    .filter((o) => !status || (status === 'WAITING' ? o.status === 'PENDING' && o.payment?.status === 'waiting' : o.status === status))
    .filter((o) => !term || [o.code, o.buyer_name, o.buyer_email].join(' ').toLowerCase().includes(term))
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    .map((o) => orderView(d, o));
}

export async function adminVerifyPayment(user, code, approve) {
  requireAdmin(user);
  await delay();
  const d = db();
  const o = d.orders.find((x) => x.code === code);
  if (!o) fail('Pesanan tidak ditemukan.');
  if (o.status !== 'PENDING' || o.payment?.status !== 'waiting') fail('Pesanan tidak sedang menunggu verifikasi.');
  if (approve) {
    o.status = 'PAID';
    o.paid_at = new Date().toISOString();
    o.payment.status = 'success';
    o.payment.verified_by = user.id;
    issueTickets(d, o);
  } else {
    o.status = 'REJECTED';
    o.payment.status = 'failed';
    o.payment.verified_by = user.id;
  }
  save(d);
}

export async function adminGetUsers(user) {
  requireAdmin(user);
  await delay();
  const d = db();
  return d.users.map((u) => ({
    ...publicUser(u),
    orders: d.orders.filter((o) => o.user_id === u.id).length,
  }));
}

export async function adminUpdateUser(user, id, patch) {
  requireAdmin(user);
  await delay();
  const d = db();
  const u = d.users.find((x) => x.id === id);
  if (!u) fail('Pengguna tidak ditemukan.');
  if (u.id === user.id) fail('Tidak dapat mengubah akun Anda sendiri.');
  if (patch.role) u.role = patch.role;
  if (typeof patch.is_active === 'boolean') u.is_active = patch.is_active;
  save(d);
}

// A-07 / F-06: check-in sekali pakai
export async function adminCheckIn(user, rawCode) {
  requireAdmin(user);
  await delay();
  const d = db();
  const code = rawCode.trim().toUpperCase();
  const t = d.tickets.find((x) => x.code === code);
  if (!t) return { result: 'NOT_FOUND', code };
  const order = d.orders.find((o) => o.id === t.order_id);
  const ev = d.events.find((e) => e.id === order.event_id);
  const info = { ticket: clone(t), event: clone(ev), order_code: order.code };
  if (order.status !== 'PAID') return { result: 'UNPAID', ...info };
  if (t.status === 'USED') return { result: 'USED', ...info };
  t.status = 'USED';
  t.checked_in_at = new Date().toISOString();
  save(d);
  return { result: 'VALID', ...info, ticket: clone(t) };
}

export async function adminSalesReport(user) {
  requireAdmin(user);
  await delay();
  const d = db();
  return d.events
    .slice()
    .sort((a, b) => new Date(a.start_at) - new Date(b.start_at))
    .map((ev) => {
      const cats = d.categories.filter((c) => c.event_id === ev.id).map((c) => {
        const tickets = d.tickets.filter((t) => t.ticket_category_id === c.id);
        const sold = soldQty(d, c.id);
        return {
          id: c.id, name: c.name, price: c.price, quota: c.quota, sold,
          revenue: sold * c.price,
          attended: tickets.filter((t) => t.status === 'USED').length,
        };
      });
      return {
        id: ev.id, title: ev.title, start_at: ev.start_at, type: ev.type, categories: cats,
        sold: cats.reduce((s, c) => s + c.sold, 0),
        quota: cats.reduce((s, c) => s + c.quota, 0),
        revenue: cats.reduce((s, c) => s + c.revenue, 0),
        attended: cats.reduce((s, c) => s + c.attended, 0),
      };
    });
}

export function resetDemoData() {
  localStorage.removeItem(KEY);
  load();
}
