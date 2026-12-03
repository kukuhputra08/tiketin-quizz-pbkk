import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import * as api from '../../api/mockApi';
import { useAuth } from '../../context/AuthContext';
import { Alert, Loading } from '../../components/ui';
import { rupiah, tanggal } from '../../utils';

const EMPTY_EVENT = {
  title: '', type: 'seminar', description: '', speaker: '', organizer: '', mode: 'offline',
  venue: '', city: '', start_at: '', end_at: '', banner_color: '#4f46e5', status: 'draft',
};
const EMPTY_CAT = { name: '', price: 0, quota: 50, sale_start: '', sale_end: '' };

function Modal({ title, onClose, children }) {
  return (
    <div className="modal-bg" onClick={onClose}>
      <div className="modal card pad" onClick={(e) => e.stopPropagation()}>
        <div className="row-between"><h3>{title}</h3><button className="link" onClick={onClose}>✕</button></div>
        {children}
      </div>
    </div>
  );
}

function EventForm({ initial, onSave, onClose }) {
  const [f, setF] = useState(initial);
  const [err, setErr] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault();
    try { await onSave(f); } catch (e2) { setErr(e2.message); }
  };
  return (
    <Modal title={f.id ? 'Ubah Acara' : 'Tambah Acara'} onClose={onClose}>
      <form onSubmit={submit} className="form-grid">
        <Alert>{err}</Alert>
        <label className="full">Judul<input value={f.title} onChange={set('title')} required /></label>
        <label>Jenis<select value={f.type} onChange={set('type')}><option value="seminar">Seminar</option><option value="workshop">Workshop</option></select></label>
        <label>Mode<select value={f.mode} onChange={set('mode')}><option value="offline">Offline</option><option value="online">Online</option></select></label>
        <label className="full">Deskripsi<textarea rows="3" value={f.description} onChange={set('description')} required /></label>
        <label>Pembicara<input value={f.speaker} onChange={set('speaker')} required /></label>
        <label>Penyelenggara<input value={f.organizer} onChange={set('organizer')} required /></label>
        <label>{f.mode === 'online' ? 'Platform / link' : 'Tempat'}<input value={f.venue} onChange={set('venue')} required /></label>
        {f.mode === 'offline' && <label>Kota<input value={f.city === 'Online' ? '' : f.city} onChange={set('city')} required /></label>}
        <label>Mulai<input type="datetime-local" value={f.start_at} onChange={set('start_at')} required /></label>
        <label>Selesai<input type="datetime-local" value={f.end_at} onChange={set('end_at')} required /></label>
        <label>Warna banner<input type="color" value={f.banner_color} onChange={set('banner_color')} /></label>
        <label>Status<select value={f.status} onChange={set('status')}><option value="draft">Draft</option><option value="published">Published</option></select></label>
        <div className="full row-end"><button type="button" className="btn ghost" onClick={onClose}>Batal</button><button className="btn">Simpan</button></div>
      </form>
    </Modal>
  );
}

function CategoryForm({ initial, onSave, onClose }) {
  const [f, setF] = useState(initial);
  const [err, setErr] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault();
    try { await onSave(f); } catch (e2) { setErr(e2.message); }
  };
  return (
    <Modal title={f.id ? 'Ubah Kategori Tiket' : 'Tambah Kategori Tiket'} onClose={onClose}>
      <form onSubmit={submit} className="form-grid">
        <Alert>{err}</Alert>
        <label className="full">Nama kategori<input value={f.name} onChange={set('name')} placeholder="Early Bird / Reguler / VIP" required /></label>
        <label>Harga (Rp, 0 = gratis)<input type="number" min="0" step="1000" value={f.price} onChange={set('price')} required /></label>
        <label>Kuota<input type="number" min="1" value={f.quota} onChange={set('quota')} required /></label>
        <label>Penjualan dibuka<input type="datetime-local" value={f.sale_start} onChange={set('sale_start')} required /></label>
        <label>Penjualan ditutup<input type="datetime-local" value={f.sale_end} onChange={set('sale_end')} required /></label>
        <div className="full row-end"><button type="button" className="btn ghost" onClick={onClose}>Batal</button><button className="btn">Simpan</button></div>
      </form>
    </Modal>
  );
}

export default function AdminEvents() {
  const { user } = useAuth();
  const [events, setEvents] = useState(null);
  const [open, setOpen] = useState(null);
  const [editEvent, setEditEvent] = useState(null);
  const [editCat, setEditCat] = useState(null);
  const [msg, setMsg] = useState({});

  const load = () => api.adminGetEvents(user).then(setEvents);
  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const run = async (fn, ok) => {
    try { await fn(); setMsg({ kind: 'success', text: ok }); load(); } catch (e) { setMsg({ kind: 'error', text: e.message }); }
  };

  if (!events) return <Loading />;
  return (
    <>
      <div className="row-between">
        <h2>Acara & Kategori Tiket</h2>
        <button className="btn" onClick={() => setEditEvent(EMPTY_EVENT)}>+ Tambah Acara</button>
      </div>
      <Alert kind={msg.kind}>{msg.text}</Alert>

      {events.map((ev) => (
        <div key={ev.id} className="card admin-event">
          <div className="admin-event-head">
            <span className="dot" style={{ background: ev.banner_color }} />
            <div className="grow">
              <strong>{ev.title}</strong>
              <div className="muted small">
                {ev.type === 'seminar' ? 'Seminar' : 'Workshop'} · {tanggal(ev.start_at)} · {ev.mode === 'online' ? 'Online' : ev.city} · {ev.categories.length} kategori · terjual {ev.categories.reduce((s, c) => s + c.sold, 0)}
              </div>
            </div>
            <span className={`badge ${ev.status === 'published' ? 'ok' : 'muted'}`}>{ev.status === 'published' ? 'Published' : 'Draft'}</span>
            <button className="btn sm ghost" onClick={() => setOpen(open === ev.id ? null : ev.id)}>{open === ev.id ? 'Tutup' : 'Kategori'}</button>
            <button className="btn sm ghost" onClick={() => setEditEvent(ev)}>Ubah</button>
            <button className="btn sm ghost" onClick={() => run(() => api.adminSaveEvent(user, { ...ev, status: ev.status === 'published' ? 'draft' : 'published' }), 'Status acara diperbarui.')}>
              {ev.status === 'published' ? 'Unpublish' : 'Publish'}
            </button>
            <button className="btn sm danger" disabled={ev.has_orders} title={ev.has_orders ? 'Sudah ada transaksi' : ''}
              onClick={() => confirm(`Hapus acara "${ev.title}"?`) && run(() => api.adminDeleteEvent(user, ev.id), 'Acara dihapus.')}>Hapus</button>
          </div>

          {open === ev.id && (
            <div className="admin-cats">
              <table className="table compact">
                <thead><tr><th>Kategori</th><th className="r">Harga</th><th className="r">Kuota</th><th className="r">Terjual</th><th className="r">Sisa</th><th>Periode penjualan</th><th></th></tr></thead>
                <tbody>
                  {ev.categories.length === 0 && <tr><td colSpan="7" className="empty">Belum ada kategori tiket.</td></tr>}
                  {ev.categories.map((c) => (
                    <tr key={c.id}>
                      <td>{c.name}</td><td className="r">{rupiah(c.price)}</td><td className="r">{c.quota}</td><td className="r">{c.sold}</td><td className="r">{c.remaining}</td>
                      <td className="small">{tanggal(c.sale_start)} – {tanggal(c.sale_end)}</td>
                      <td className="actions">
                        <button className="btn sm ghost" onClick={() => setEditCat(c)}>Ubah</button>
                        <button className="btn sm danger" onClick={() => confirm(`Hapus kategori "${c.name}"?`) && run(() => api.adminDeleteCategory(user, c.id), 'Kategori dihapus.')}>Hapus</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="row-between">
                <button className="btn sm" onClick={() => setEditCat({ ...EMPTY_CAT, event_id: ev.id })}>+ Tambah Kategori</button>
                <Link to={`/events/${ev.id}`} className="small">Lihat halaman publik →</Link>
              </div>
            </div>
          )}
        </div>
      ))}

      {editEvent && (
        <EventForm initial={editEvent} onClose={() => setEditEvent(null)}
          onSave={async (f) => { await api.adminSaveEvent(user, f); setEditEvent(null); setMsg({ kind: 'success', text: 'Acara disimpan.' }); load(); }} />
      )}
      {editCat && (
        <CategoryForm initial={editCat} onClose={() => setEditCat(null)}
          onSave={async (f) => { await api.adminSaveCategory(user, f); setEditCat(null); setMsg({ kind: 'success', text: 'Kategori tiket disimpan.' }); load(); }} />
      )}
    </>
  );
}
