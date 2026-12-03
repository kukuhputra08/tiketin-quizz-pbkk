import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import * as api from '../../api/mockApi';
import { useAuth } from '../../context/AuthContext';
import { Loading, StatusBadge } from '../../components/ui';
import { rupiah, tanggal } from '../../utils';

export default function Dashboard() {
  const { user } = useAuth();
  const [s, setS] = useState(null);
  useEffect(() => { api.adminSummary(user).then(setS); }, [user]);
  if (!s) return <Loading />;

  const stats = [
    ['Pendapatan', rupiah(s.revenue) === 'Gratis' ? 'Rp 0' : rupiah(s.revenue)],
    ['Tiket terjual', s.tickets_sold],
    ['Sudah check-in', s.checked_in],
    ['Acara aktif', s.active_events],
    ['Pesanan pending', s.pending],
    ['Peserta terdaftar', s.users],
  ];
  return (
    <>
      <h2>Ringkasan</h2>
      <div className="stats">
        {stats.map(([k, v]) => <div key={k} className="stat"><span>{k}</span><strong>{v}</strong></div>)}
      </div>
      {s.waiting_verification > 0 && (
        <div className="alert info">
          {s.waiting_verification} pembayaran transfer menunggu verifikasi. <Link to="/admin/orders?status=WAITING">Verifikasi sekarang →</Link>
        </div>
      )}
      <h3>Transaksi Terbaru</h3>
      <table className="table">
        <thead><tr><th>Kode</th><th>Pemesan</th><th>Acara</th><th>Waktu</th><th className="r">Total</th><th>Status</th></tr></thead>
        <tbody>
          {s.recent_orders.map((o) => (
            <tr key={o.id}>
              <td><code>{o.code}</code></td><td>{o.buyer_name}</td><td>{o.event?.title}</td>
              <td>{tanggal(o.created_at)}</td><td className="r">{rupiah(o.total)}</td><td><StatusBadge order={o} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
