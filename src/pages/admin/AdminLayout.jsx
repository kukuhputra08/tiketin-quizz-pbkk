import { NavLink, Outlet } from 'react-router-dom';
import { resetDemoData } from '../../api/mockApi';

const MENU = [
  ['/admin', 'Ringkasan', true],
  ['/admin/events', 'Acara & Kategori Tiket'],
  ['/admin/orders', 'Transaksi & Pembayaran'],
  ['/admin/checkin', 'Check-in Tiket'],
  ['/admin/users', 'Pengguna'],
  ['/admin/reports', 'Laporan Penjualan'],
];

export default function AdminLayout() {
  return (
    <div className="admin">
      <aside className="sidebar">
        <div className="sidebar-title">Dashboard Admin</div>
        {MENU.map(([to, label, end]) => <NavLink key={to} to={to} end={end}>{label}</NavLink>)}
        <button
          className="btn ghost sm reset"
          onClick={() => { if (confirm('Kembalikan semua data ke data demo awal?')) { resetDemoData(); location.reload(); } }}
        >Reset data demo</button>
      </aside>
      <section className="admin-content"><Outlet /></section>
    </div>
  );
}
