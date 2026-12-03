import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import * as api from '../api/mockApi';
import { useAuth } from '../context/AuthContext';
import { Alert, Loading } from '../components/ui';
import { jam, tanggal } from '../utils';

export default function Tickets() {
  const { code } = useParams();
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [err, setErr] = useState('');

  useEffect(() => { api.getOrderTickets(user, code).then(setData).catch((e) => setErr(e.message)); }, [code, user]);

  if (err) return (
    <main className="container page narrow">
      <Alert>{err}</Alert>
      <Link to={`/orders/${code}/pay`}>Lihat status pembayaran →</Link>
    </main>
  );
  if (!data) return <Loading />;
  const { order, tickets } = data;
  const ev = order.event;

  return (
    <main className="container page narrow">
      <div className="row-between no-print">
        <div>
          <h2>E-Ticket</h2>
          <p className="muted">Pesanan {order.code} · {tickets.length} tiket</p>
        </div>
        <button className="btn" onClick={() => window.print()}>Cetak / Simpan PDF</button>
      </div>

      {tickets.map((t) => (
        <article key={t.id} className="eticket" style={{ '--c': ev.banner_color }}>
          <div className="eticket-main">
            <div className="eticket-brand">TIKETIN · E-TICKET</div>
            <h3>{ev.title}</h3>
            <dl>
              <dt>Peserta</dt><dd>{t.holder_name}</dd>
              <dt>Kategori</dt><dd>{t.category_name}</dd>
              <dt>Tanggal</dt><dd>{tanggal(ev.start_at, false)}, {jam(ev.start_at)}–{jam(ev.end_at)} WIB</dd>
              <dt>Lokasi</dt><dd>{ev.venue}{ev.mode === 'offline' ? `, ${ev.city}` : ''}</dd>
            </dl>
          </div>
          <div className="eticket-qr">
            <QRCodeSVG value={t.code} size={120} />
            <code>{t.code}</code>
            <span className={`badge ${t.status === 'USED' ? 'muted' : 'ok'}`}>
              {t.status === 'USED' ? `Check-in ${jam(t.checked_in_at)}` : 'Aktif'}
            </span>
          </div>
        </article>
      ))}
      <p className="muted no-print">Tunjukkan QR/kode tiket kepada panitia saat registrasi ulang. Satu kode hanya berlaku untuk satu kali check-in.</p>
      <Link to="/my-orders" className="back no-print">← Pesanan saya</Link>
    </main>
  );
}
