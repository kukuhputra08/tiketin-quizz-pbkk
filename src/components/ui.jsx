import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { statusOf } from '../utils';

export function RequireAuth({ children, admin = false }) {
  const { user } = useAuth();
  const loc = useLocation();
  if (!user) return <Navigate to="/login" replace state={{ from: loc.pathname }} />;
  if (admin && user.role !== 'admin') return <Navigate to="/" replace />;
  return children;
}

export function StatusBadge({ order }) {
  const s = statusOf(order);
  return <span className={`badge ${s.cls}`}>{s.text}</span>;
}

export function Alert({ kind = 'error', children }) {
  if (!children) return null;
  return <div className={`alert ${kind}`}>{children}</div>;
}

export function Loading() {
  return <div className="loading">Memuat…</div>;
}

export function EventBanner({ event, small }) {
  return (
    <div className={`banner ${small ? 'small' : ''}`} style={{ '--c': event.banner_color }}>
      <span className="banner-type">{event.type === 'seminar' ? 'Seminar' : 'Workshop'}</span>
      <span className="banner-mode">{event.mode === 'online' ? 'Online' : event.city}</span>
    </div>
  );
}
