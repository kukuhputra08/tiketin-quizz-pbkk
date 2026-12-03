import { Link, NavLink, Route, Routes, useNavigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import { RequireAuth } from './components/ui';
import Home from './pages/Home';
import EventDetail from './pages/EventDetail';
import Checkout from './pages/Checkout';
import Payment from './pages/Payment';
import Tickets from './pages/Tickets';
import MyOrders from './pages/MyOrders';
import { Login, Register } from './pages/Auth';
import AdminLayout from './pages/admin/AdminLayout';
import Dashboard from './pages/admin/Dashboard';
import AdminEvents from './pages/admin/AdminEvents';
import AdminOrders from './pages/admin/AdminOrders';
import AdminUsers from './pages/admin/AdminUsers';
import CheckIn from './pages/admin/CheckIn';
import Reports from './pages/admin/Reports';

function Navbar() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  return (
    <header className="navbar no-print">
      <div className="container nav-inner">
        <Link to="/" className="logo">TIKETIN<span>seminar & workshop</span></Link>
        <nav>
          <NavLink to="/" end>Acara</NavLink>
          {user && <NavLink to="/my-orders">Pesanan Saya</NavLink>}
          {user?.role === 'admin' && <NavLink to="/admin">Dashboard Admin</NavLink>}
          {user ? (
            <>
              <span className="nav-user">Hai, {user.name.split(' ')[0]}</span>
              <button className="btn ghost sm" onClick={() => { logout(); nav('/'); }}>Keluar</button>
            </>
          ) : (
            <>
              <NavLink to="/login">Masuk</NavLink>
              <Link to="/register" className="btn sm">Daftar</Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}

export default function App() {
  return (
    <>
      <Navbar />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/events/:id" element={<EventDetail />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/checkout/:id" element={<RequireAuth><Checkout /></RequireAuth>} />
        <Route path="/orders/:code/pay" element={<RequireAuth><Payment /></RequireAuth>} />
        <Route path="/orders/:code/tickets" element={<RequireAuth><Tickets /></RequireAuth>} />
        <Route path="/my-orders" element={<RequireAuth><MyOrders /></RequireAuth>} />
        <Route path="/admin" element={<RequireAuth admin><AdminLayout /></RequireAuth>}>
          <Route index element={<Dashboard />} />
          <Route path="events" element={<AdminEvents />} />
          <Route path="orders" element={<AdminOrders />} />
          <Route path="users" element={<AdminUsers />} />
          <Route path="checkin" element={<CheckIn />} />
          <Route path="reports" element={<Reports />} />
        </Route>
        <Route path="*" element={<main className="container page"><h2>Halaman tidak ditemukan</h2><Link to="/">Kembali ke beranda</Link></main>} />
      </Routes>
    </>
  );
}
