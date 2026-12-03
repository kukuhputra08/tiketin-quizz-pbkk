import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import * as api from '../api/mockApi';
import { Alert, EventBanner, Loading } from '../components/ui';
import { jam, rupiah, tanggal } from '../utils';

const MAX = 5;

export function saleState(cat) {
  const now = new Date();
  if (now < new Date(cat.sale_start)) return 'Belum dibuka';
  if (now > new Date(cat.sale_end)) return 'Penjualan ditutup';
  if (cat.remaining === 0) return 'Habis';
  return null;
}

export default function EventDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const [ev, setEv] = useState(null);
  const [err, setErr] = useState('');
  const [qty, setQty] = useState({});

  useEffect(() => { api.getEvent(id).then(setEv).catch((e) => setErr(e.message)); }, [id]);

  if (err) return <main className="container page"><Alert>{err}</Alert></main>;
  if (!ev) return <Loading />;

  const total = ev.categories.reduce((s, c) => s + (qty[c.id] || 0) * c.price, 0);
  const count = Object.values(qty).reduce((s, n) => s + n, 0);
  const change = (cat, d) => setQty((q) => {
    const next = Math.max(0, Math.min((q[cat.id] || 0) + d, Math.min(MAX, cat.remaining)));
    return { ...q, [cat.id]: next };
  });

  return (
    <main className="container page detail">
      <div>
        <EventBanner event={ev} />
        <h1>{ev.title}</h1>
        <div className="meta">
          <div><span>Tanggal</span>{tanggal(ev.start_at, false)}</div>
          <div><span>Waktu</span>{jam(ev.start_at)} – {jam(ev.end_at)} WIB</div>
          <div><span>Lokasi</span>{ev.venue}{ev.mode === 'offline' ? `, ${ev.city}` : ''}</div>
          <div><span>Pembicara</span>{ev.speaker}</div>
          <div><span>Penyelenggara</span>{ev.organizer}</div>
        </div>
        <h3>Deskripsi</h3>
        <p className="desc">{ev.description}</p>
      </div>

      <aside className="card ticket-box">
        <h3>Pilih Tiket</h3>
        {ev.status !== 'published' && <Alert kind="info">Acara ini belum dipublikasikan.</Alert>}
        {ev.categories.map((c) => {
          const blocked = saleState(c) || (ev.status !== 'published' && 'Tidak tersedia');
          return (
            <div key={c.id} className={`cat ${blocked ? 'disabled' : ''}`}>
              <div>
                <strong>{c.name}</strong>
                <div className="price">{rupiah(c.price)}</div>
                <small className="muted">
                  {blocked || `Sisa ${c.remaining} dari ${c.quota}`} · s.d. {tanggal(c.sale_end)}
                </small>
              </div>
              {!blocked && (
                <div className="stepper">
                  <button onClick={() => change(c, -1)} disabled={!qty[c.id]}>−</button>
                  <span>{qty[c.id] || 0}</span>
                  <button onClick={() => change(c, 1)} disabled={(qty[c.id] || 0) >= Math.min(MAX, c.remaining)}>+</button>
                </div>
              )}
            </div>
          );
        })}
        <small className="muted">Maksimal {MAX} tiket per kategori.</small>
        <div className="total-row"><span>{count} tiket</span><strong>{rupiah(total)}</strong></div>
        <button
          className="btn block"
          disabled={!count}
          onClick={() => {
            // Disimpan di sessionStorage agar pilihan tidak hilang bila harus login dulu
            sessionStorage.setItem(`tiketin_cart_${ev.id}`, JSON.stringify(qty));
            nav(`/checkout/${ev.id}`);
          }}
        >
          Pesan Sekarang
        </button>
        <Link to="/" className="back">← Kembali ke daftar acara</Link>
      </aside>
    </main>
  );
}
