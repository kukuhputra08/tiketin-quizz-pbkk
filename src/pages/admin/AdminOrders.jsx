import { Fragment, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import * as api from '../../api/mockApi';
import { useAuth } from '../../context/AuthContext';
import { Alert, Loading, StatusBadge } from '../../components/ui';
import { METHOD_LABEL, rupiah, tanggal } from '../../utils';

const FILTERS = [['', 'Semua'], ['WAITING', 'Menunggu Verifikasi'], ['PENDING', 'Pending'], ['PAID', 'Lunas'], ['EXPIRED', 'Kedaluwarsa'], ['REJECTED', 'Ditolak']];

export default function AdminOrders() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const status = params.get('status') || '';
  const [q, setQ] = useState('');
  const [orders, setOrders] = useState(null);
  const [open, setOpen] = useState(null);
  const [msg, setMsg] = useState({});

  const load = () => api.adminGetOrders(user, { status, q }).then(setOrders);
  useEffect(() => { load(); }, [status, q]); // eslint-disable-line react-hooks/exhaustive-deps

  const verify = async (code, approve) => {
    if (!approve && !confirm(`Tolak pembayaran ${code}?`)) return;
    try {
      await api.adminVerifyPayment(user, code, approve);
      setMsg({ kind: 'success', text: `Pesanan ${code} ${approve ? 'dikonfirmasi, e-ticket diterbitkan' : 'ditolak'}.` });
      load();
    } catch (e) { setMsg({ kind: 'error', text: e.message }); }
  };

  return (
    <>
      <h2>Transaksi & Pembayaran</h2>
      <div className="toolbar">
        <div className="tabs">
          {FILTERS.map(([v, l]) => (
            <button key={v} className={status === v ? 'active' : ''} onClick={() => setParams(v ? { status: v } : {})}>{l}</button>
          ))}
        </div>
        <input placeholder="Cari kode / nama / email" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <Alert kind={msg.kind}>{msg.text}</Alert>
      {!orders ? <Loading /> : (
        <table className="table">
          <thead><tr><th>Kode</th><th>Pemesan</th><th>Acara</th><th>Metode</th><th className="r">Total</th><th>Status</th><th></th></tr></thead>
          <tbody>
            {orders.length === 0 && <tr><td colSpan="7" className="empty">Tidak ada transaksi.</td></tr>}
            {orders.map((o) => (
              <Fragment key={o.id}>
                <tr>
                  <td><button className="link" onClick={() => setOpen(open === o.id ? null : o.id)}><code>{o.code}</code></button></td>
                  <td>{o.buyer_name}<div className="muted small">{o.buyer_email}</div></td>
                  <td>{o.event?.title}</td>
                  <td>{o.payment ? METHOD_LABEL[o.payment.method] : '—'}</td>
                  <td className="r">{rupiah(o.total)}</td>
                  <td><StatusBadge order={o} /></td>
                  <td className="actions">
                    {o.status === 'PENDING' && o.payment?.status === 'waiting' && (
                      <>
                        <button className="btn sm" onClick={() => verify(o.code, true)}>Konfirmasi</button>
                        <button className="btn sm danger" onClick={() => verify(o.code, false)}>Tolak</button>
                      </>
                    )}
                  </td>
                </tr>
                {open === o.id && (
                  <tr className="detail-row">
                    <td colSpan="7">
                      <div className="detail-grid">
                        <div><span>Dibuat</span>{tanggal(o.created_at)}</div>
                        <div><span>Batas bayar</span>{tanggal(o.expires_at)}</div>
                        <div><span>Dibayar</span>{o.paid_at ? tanggal(o.paid_at) : '—'}</div>
                        <div><span>No. HP</span>{o.buyer_phone}</div>
                        <div><span>Item</span>{o.items.map((i) => `${i.name} × ${i.qty} @ ${rupiah(i.price)}`).join(', ')}</div>
                      </div>
                    </td>
                  </tr>
                )}
              </Fragment>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}
