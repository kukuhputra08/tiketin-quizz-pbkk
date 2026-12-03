import { useEffect, useState } from 'react';
import * as api from '../../api/mockApi';
import { useAuth } from '../../context/AuthContext';
import { Loading } from '../../components/ui';
import { rupiah, tanggal } from '../../utils';

const idr = (n) => (n === 0 ? 'Rp 0' : rupiah(n));

function exportCsv(rows) {
  const head = ['Acara', 'Tanggal', 'Kategori', 'Harga', 'Kuota', 'Terjual', 'Hadir', 'Pendapatan'];
  const lines = rows.flatMap((ev) => ev.categories.map((c) =>
    [ev.title, ev.start_at.slice(0, 10), c.name, c.price, c.quota, c.sold, c.attended, c.revenue]));
  const csv = [head, ...lines].map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv' }));
  a.download = `laporan-penjualan-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
}

export default function Reports() {
  const { user } = useAuth();
  const [rows, setRows] = useState(null);
  useEffect(() => { api.adminSalesReport(user).then(setRows); }, [user]);
  if (!rows) return <Loading />;

  const total = rows.reduce((a, r) => ({ sold: a.sold + r.sold, revenue: a.revenue + r.revenue, attended: a.attended + r.attended }), { sold: 0, revenue: 0, attended: 0 });

  return (
    <>
      <div className="row-between">
        <h2>Laporan Penjualan</h2>
        <button className="btn" onClick={() => exportCsv(rows)}>Ekspor CSV</button>
      </div>
      <div className="stats">
        <div className="stat"><span>Total pendapatan</span><strong>{idr(total.revenue)}</strong></div>
        <div className="stat"><span>Total tiket terjual</span><strong>{total.sold}</strong></div>
        <div className="stat"><span>Tingkat kehadiran</span><strong>{total.sold ? Math.round((total.attended / total.sold) * 100) : 0}%</strong></div>
      </div>
      {rows.map((ev) => (
        <div key={ev.id} className="card pad report">
          <div className="row-between">
            <div><strong>{ev.title}</strong><div className="muted">{tanggal(ev.start_at, false)}</div></div>
            <strong>{idr(ev.revenue)}</strong>
          </div>
          <div className="bar"><div style={{ width: `${ev.quota ? (ev.sold / ev.quota) * 100 : 0}%` }} /></div>
          <small className="muted">{ev.sold} / {ev.quota} kursi terjual · {ev.attended} hadir</small>
          <table className="table compact">
            <thead><tr><th>Kategori</th><th className="r">Harga</th><th className="r">Terjual</th><th className="r">Hadir</th><th className="r">Pendapatan</th></tr></thead>
            <tbody>
              {ev.categories.map((c) => (
                <tr key={c.id}><td>{c.name}</td><td className="r">{idr(c.price)}</td><td className="r">{c.sold}/{c.quota}</td><td className="r">{c.attended}</td><td className="r">{idr(c.revenue)}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
    </>
  );
}
