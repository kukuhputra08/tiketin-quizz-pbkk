import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import * as api from '../api/mockApi';
import { useAuth } from '../context/AuthContext';
import { Alert, Loading } from '../components/ui';
import { rupiah, tanggal } from '../utils';

export default function Checkout() {
  const { id } = useParams();
  const { user } = useAuth();
  const nav = useNavigate();
  const [ev, setEv] = useState(null);
  const [qty] = useState(() => JSON.parse(sessionStorage.getItem(`tiketin_cart_${id}`) || '{}'));
  const [form, setForm] = useState({ buyer_name: user.name, buyer_email: user.email, buyer_phone: user.phone || '' });
  const [holders, setHolders] = useState([]);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => { api.getEvent(id).then(setEv).catch((e) => setErr(e.message)); }, [id]);

  if (!Object.values(qty).some((n) => n > 0)) return <Navigate to={`/events/${id}`} replace />;
  if (!ev) return err ? <main className="container page"><Alert>{err}</Alert></main> : <Loading />;

  const lines = ev.categories.filter((c) => qty[c.id] > 0).map((c) => ({ ...c, qty: qty[c.id] }));
  const seats = lines.flatMap((l) => Array.from({ length: l.qty }, () => l.name));
  const total = lines.reduce((s, l) => s + l.qty * l.price, 0);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setErr('');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.buyer_email)) return setErr('Format email tidak valid.');
    if (!/^0\d{8,13}$/.test(form.buyer_phone)) return setErr('Nomor HP harus diawali 0 dan berisi 9–14 digit.');
    setBusy(true);
    try {
      const order = await api.createOrder(user, {
        event_id: ev.id,
        items: lines.map((l) => ({ ticket_category_id: l.id, qty: l.qty })),
        holders: seats.map((_, i) => holders[i]?.trim() || form.buyer_name),
        ...form,
      });
      sessionStorage.removeItem(`tiketin_cart_${id}`);
      nav(order.status === 'PAID' ? `/orders/${order.code}/tickets` : `/orders/${order.code}/pay`);
    } catch (e2) {
      setErr(e2.message);
      setBusy(false);
    }
  };

  return (
    <main className="container page two-col">
      <form className="card pad" onSubmit={submit}>
        <h2>Data Pemesan</h2>
        <Alert>{err}</Alert>
        <label>Nama lengkap<input value={form.buyer_name} onChange={set('buyer_name')} required /></label>
        <label>Email<input type="email" value={form.buyer_email} onChange={set('buyer_email')} required /></label>
        <label>No. HP / WhatsApp<input value={form.buyer_phone} onChange={set('buyer_phone')} placeholder="08xxxxxxxxxx" required /></label>

        <h3>Nama Peserta per Tiket</h3>
        <p className="muted">Nama ini dicetak di e-ticket (dan sertifikat). Kosongkan untuk memakai nama pemesan.</p>
        {seats.map((cat, i) => (
          <label key={i}>Tiket {i + 1} — {cat}
            <input
              placeholder={form.buyer_name}
              value={holders[i] || ''}
              onChange={(e) => setHolders((h) => { const n = [...h]; n[i] = e.target.value; return n; })}
            />
          </label>
        ))}
        <button className="btn block" disabled={busy}>{busy ? 'Memproses…' : total === 0 ? 'Ambil Tiket Gratis' : 'Buat Pesanan & Lanjut Bayar'}</button>
        <Link to={`/events/${ev.id}`} className="back">← Ubah pilihan tiket</Link>
      </form>

      <aside className="card pad">
        <h3>Ringkasan Pesanan</h3>
        <p><strong>{ev.title}</strong></p>
        <p className="muted">{tanggal(ev.start_at)} · {ev.mode === 'online' ? 'Online' : ev.city}</p>
        <table className="table compact">
          <tbody>
            {lines.map((l) => (
              <tr key={l.id}><td>{l.name} × {l.qty}</td><td className="r">{rupiah(l.price * l.qty)}</td></tr>
            ))}
            <tr className="total"><td>Total</td><td className="r">{rupiah(total)}</td></tr>
          </tbody>
        </table>
        {total > 0 && <Alert kind="info">Kuota ditahan selama 30 menit setelah pesanan dibuat.</Alert>}
      </aside>
    </main>
  );
}
