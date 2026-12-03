import { useEffect, useState } from 'react';
import * as api from '../../api/mockApi';
import { useAuth } from '../../context/AuthContext';
import { Alert, Loading } from '../../components/ui';
import { tanggal } from '../../utils';

export default function AdminUsers() {
  const { user } = useAuth();
  const [users, setUsers] = useState(null);
  const [err, setErr] = useState('');
  const load = () => api.adminGetUsers(user).then(setUsers);
  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const update = async (id, patch) => {
    setErr('');
    try { await api.adminUpdateUser(user, id, patch); load(); } catch (e) { setErr(e.message); }
  };

  if (!users) return <Loading />;
  return (
    <>
      <h2>Pengguna</h2>
      <Alert>{err}</Alert>
      <table className="table">
        <thead><tr><th>Nama</th><th>Email</th><th>No. HP</th><th>Terdaftar</th><th className="r">Pesanan</th><th>Peran</th><th>Status</th></tr></thead>
        <tbody>
          {users.map((u) => (
            <tr key={u.id}>
              <td>{u.name}</td><td>{u.email}</td><td>{u.phone || '—'}</td><td>{tanggal(u.created_at, false)}</td>
              <td className="r">{u.orders}</td>
              <td>
                <select value={u.role} disabled={u.id === user.id} onChange={(e) => update(u.id, { role: e.target.value })}>
                  <option value="user">Peserta</option><option value="admin">Admin</option>
                </select>
              </td>
              <td>
                <button className={`btn sm ${u.is_active ? 'ghost' : ''}`} disabled={u.id === user.id}
                  onClick={() => update(u.id, { is_active: !u.is_active })}>
                  {u.is_active ? 'Nonaktifkan' : 'Aktifkan'}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
