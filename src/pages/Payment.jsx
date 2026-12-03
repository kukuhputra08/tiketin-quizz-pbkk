import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import * as api from '../api/mockApi';
import { useAuth } from '../context/AuthContext';
import { Alert, Loading, StatusBadge } from '../components/ui';
import { METHOD_LABEL, rupiah, tanggal } from '../utils';

const METHODS = [
  { id: 'va', label: 'Virtual Account (BCA/BNI/BRI)', note: 'Terverifikasi otomatis' },
  { id: 'ewallet', label: 'E-Wallet (GoPay/OVO/DANA)', note: 'Terverifikasi otomatis' },
  { id: 'bank_transfer', label: 'Transfer Bank Manual', note: 'Diverifikasi admin maks. 1×24 jam' },
];

function useCountdown(target) {
  const [left, setLeft] = useState(() => new Date(target) - Date.now());
  useEffect(() => {
    const t = setInterval(() => setLeft(new Date(target) - Date.now()), 1000);
    return () => clearInterval(t);
  }, [target]);
  return Math.max(0, left);
}

function Countdown({ to, onEnd }) {
  const left = useCountdown(to);
  useEffect(() => { if (left === 0) onEnd(); }, [left, onEnd]);
  const h = Math.floor(left / 3600000);
  const m = Math.floor((left % 3600000) / 60000);
  const s = Math.floor((left % 60000) / 1000);
  const pad = (n) => String(n).padStart(2, '0');
  return <span className="countdown">{h > 0 ? `${h}:` : ''}{pad(m)}:{pad(s)}</span>;
}

export default function Payment() {
  const { code } = useParams();
  const { user } = useAuth();
  const nav = useNavigate();
  const [order, setOrder] = useState(null);
  const [method, setMethod] = useState('va');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const load = () => api.getOrder(user, code).then(setOrder).catch((e) => setErr(e.message));
  useEffect(() => { load(); }, [code]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!order) return err ? <main className="container page"><Alert>{err}</Alert></main> : <Loading />;

  const pay = async () => {
    setBusy(true);
    setErr('');
    try {
      const o = await api.payOrder(user, code, method);
      if (o.status === 'PAID') nav(`/orders/${code}/tickets`);
      else setOrder(o);
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  };

  const waiting = order.payment?.status === 'waiting';

  return (
    <main className="container page narrow">
      <div className="card pad">
        <div className="row-between">
          <h2>Pembayaran</h2>
          <StatusBadge order={order} />
        </div>
        <p className="muted">No. Pesanan <strong>{order.code}</strong> · {order.event.title}</p>
        <div className="amount">{rupiah(order.total)}</div>
        <Alert>{err}</Alert>

        {order.status === 'PAID' && (
          <Alert kind="success">Pembayaran lunas. <Link to={`/orders/${code}/tickets`}>Lihat e-ticket →</Link></Alert>
        )}
        {order.status === 'EXPIRED' && <Alert>Batas waktu pembayaran habis. Kuota sudah dikembalikan; silakan pesan ulang.</Alert>}
        {order.status === 'REJECTED' && <Alert>Pembayaran ditolak admin. Silakan hubungi penyelenggara atau pesan ulang.</Alert>}

        {order.status === 'PENDING' && waiting && (
          <Alert kind="info">
            Bukti transfer via {METHOD_LABEL[order.payment.method]} telah dikirim pada {tanggal(order.payment.paid_at)}.
            Menunggu verifikasi admin. Batas verifikasi: <Countdown to={order.expires_at} onEnd={load} />
          </Alert>
        )}

        {order.status === 'PENDING' && !waiting && (
          <>
            <p>Selesaikan pembayaran dalam <Countdown to={order.expires_at} onEnd={load} /></p>
            <div className="methods">
              {METHODS.map((m) => (
                <label key={m.id} className={`method ${method === m.id ? 'active' : ''}`}>
                  <input type="radio" name="m" checked={method === m.id} onChange={() => setMethod(m.id)} />
                  <div><strong>{m.label}</strong><small className="muted">{m.note}</small></div>
                </label>
              ))}
            </div>
            {method === 'va' && <div className="pay-info">Nomor VA: <code>8808 {order.code.slice(-4)} {String(order.id).padStart(6, '0')}</code></div>}
            {method === 'bank_transfer' && (
              <div className="pay-info">Transfer ke <strong>BCA 123-456-7890 a.n. PT Tiketin Indonesia</strong>, lalu klik tombol di bawah untuk mengirim konfirmasi.</div>
            )}
            <button className="btn block" onClick={pay} disabled={busy}>
              {busy ? 'Memproses…' : method === 'bank_transfer' ? 'Saya Sudah Transfer' : 'Bayar Sekarang (Simulasi)'}
            </button>
          </>
        )}
        <Link to="/my-orders" className="back">← Pesanan saya</Link>
      </div>
    </main>
  );
}
