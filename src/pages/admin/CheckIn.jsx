import { useRef, useState } from 'react';
import * as api from '../../api/mockApi';
import { useAuth } from '../../context/AuthContext';
import { jam, tanggal } from '../../utils';

const RESULT = {
  VALID: ['ok', 'VALID — silakan masuk'],
  USED: ['warn', 'SUDAH DIGUNAKAN'],
  UNPAID: ['bad', 'BELUM LUNAS'],
  NOT_FOUND: ['bad', 'TIKET TIDAK DITEMUKAN'],
};

export default function CheckIn() {
  const { user } = useAuth();
  const [code, setCode] = useState('');
  const [res, setRes] = useState(null);
  const [log, setLog] = useState([]);
  const input = useRef();

  const submit = async (e) => {
    e.preventDefault();
    if (!code.trim()) return;
    const r = await api.adminCheckIn(user, code);
    setRes(r);
    setLog((l) => [{ at: new Date().toISOString(), ...r }, ...l].slice(0, 10));
    setCode('');
    input.current.focus();
  };

  return (
    <>
      <h2>Check-in Tiket</h2>
      <p className="muted">Ketik kode tiket atau gunakan scanner QR (scanner USB/Bluetooth bekerja seperti keyboard). Coba: <code>TKT-DEMO01</code></p>
      <form className="checkin-form" onSubmit={submit}>
        <input ref={input} autoFocus placeholder="TKT-XXXXXX" value={code} onChange={(e) => setCode(e.target.value)} />
        <button className="btn">Validasi</button>
      </form>

      {res && (
        <div className={`checkin-result ${RESULT[res.result][0]}`}>
          <div className="big">{RESULT[res.result][1]}</div>
          {res.ticket ? (
            <div>
              <strong>{res.ticket.holder_name}</strong> · {res.ticket.category_name} · <code>{res.ticket.code}</code>
              <div>{res.event.title} — {tanggal(res.event.start_at)}</div>
              {res.result === 'USED' && <div>Sudah check-in pukul {jam(res.ticket.checked_in_at)} ({tanggal(res.ticket.checked_in_at, false)})</div>}
            </div>
          ) : <div>Kode <code>{res.code}</code> tidak terdaftar.</div>}
        </div>
      )}

      {log.length > 0 && (
        <>
          <h3>Riwayat sesi ini</h3>
          <table className="table compact">
            <tbody>
              {log.map((l, i) => (
                <tr key={i}>
                  <td>{jam(l.at)}</td><td><code>{l.ticket?.code || l.code}</code></td><td>{l.ticket?.holder_name || '—'}</td>
                  <td><span className={`badge ${RESULT[l.result][0]}`}>{RESULT[l.result][1]}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </>
  );
}
