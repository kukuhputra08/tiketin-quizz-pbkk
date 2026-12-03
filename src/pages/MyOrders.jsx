import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import * as api from '../api/mockApi';
import { useAuth } from '../context/AuthContext';
import { Loading, StatusBadge } from '../components/ui';
import { rupiah, tanggal } from '../utils';

export default function MyOrders() {
  const { user } = useAuth();
  const [orders, setOrders] = useState(null);
  useEffect(() => { api.getMyOrders(user).then(setOrders); }, [user]);

  if (!orders) return <Loading />;
  return (
    <main className="container page">
      <h2>Pesanan Saya</h2>
      {orders.length === 0 ? (
        <p className="empty">Belum ada pesanan. <Link to="/">Cari acara →</Link></p>
      ) : (
        <div className="order-list">
          {orders.map((o) => (
            <div key={o.id} className="card order-row">
              <div>
                <strong>{o.event?.title}</strong>
                <div className="muted">{o.code} · dipesan {tanggal(o.created_at)}</div>
                <div className="muted">{o.items.map((i) => `${i.name} × ${i.qty}`).join(', ')}</div>
              </div>
              <div className="order-side">
                <StatusBadge order={o} />
                <strong>{rupiah(o.total)}</strong>
                {o.status === 'PAID' && <Link className="btn sm" to={`/orders/${o.code}/tickets`}>Lihat E-Ticket</Link>}
                {o.status === 'PENDING' && <Link className="btn sm ghost" to={`/orders/${o.code}/pay`}>
                  {o.payment?.status === 'waiting' ? 'Lihat Status' : 'Bayar'}
                </Link>}
              </div>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
