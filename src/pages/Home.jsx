import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import * as api from '../api/mockApi';
import { EventBanner, Loading } from '../components/ui';
import { rupiah, tanggal } from '../utils';

export default function Home() {
  const [filters, setFilters] = useState({ q: '', type: '', mode: '', city: '' });
  const [events, setEvents] = useState(null);
  const [cities, setCities] = useState([]);

  useEffect(() => { api.getCities().then(setCities); }, []);
  useEffect(() => {
    let alive = true;
    api.getEvents(filters).then((r) => alive && setEvents(r));
    return () => { alive = false; };
  }, [filters]);

  const set = (k) => (e) => setFilters((f) => ({ ...f, [k]: e.target.value }));

  return (
    <main>
      <section className="hero">
        <div className="container">
          <h1>Temukan seminar & workshop untuk upgrade skill-mu</h1>
          <p>Pesan tiket dalam hitungan menit, bayar online, dan langsung dapat e-ticket ber-QR.</p>
          <div className="filters">
            <input placeholder="Cari judul, pembicara, penyelenggara…" value={filters.q} onChange={set('q')} />
            <select value={filters.type} onChange={set('type')}>
              <option value="">Semua jenis</option>
              <option value="seminar">Seminar</option>
              <option value="workshop">Workshop</option>
            </select>
            <select value={filters.mode} onChange={set('mode')}>
              <option value="">Online & offline</option>
              <option value="offline">Offline</option>
              <option value="online">Online</option>
            </select>
            <select value={filters.city} onChange={set('city')} disabled={filters.mode === 'online'}>
              <option value="">Semua kota</option>
              {cities.map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>
        </div>
      </section>

      <section className="container page">
        {!events ? <Loading /> : events.length === 0 ? (
          <p className="empty">Tidak ada acara yang cocok dengan pencarianmu.</p>
        ) : (
          <div className="grid">
            {events.map((ev) => (
              <Link to={`/events/${ev.id}`} key={ev.id} className="card event-card">
                <EventBanner event={ev} small />
                <div className="card-body">
                  <h3>{ev.title}</h3>
                  <p className="muted">{tanggal(ev.start_at)}</p>
                  <p className="muted">{ev.organizer}</p>
                  <div className="card-foot">
                    <strong>{ev.min_price === 0 ? 'Gratis' : `Mulai ${rupiah(ev.min_price)}`}</strong>
                    <span className={ev.remaining === 0 ? 'badge bad' : ev.remaining < 20 ? 'badge warn' : 'badge ok'}>
                      {ev.remaining === 0 ? 'Habis' : `Sisa ${ev.remaining}`}
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
