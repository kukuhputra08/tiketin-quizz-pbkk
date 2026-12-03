import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Alert } from '../components/ui';

function useAfterAuth() {
  const nav = useNavigate();
  const loc = useLocation();
  return (user) => nav(loc.state?.from || (user?.role === 'admin' ? '/admin' : '/'), { replace: true });
}

export function Login() {
  const { login } = useAuth();
  const after = useAfterAuth();
  const loc = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [err, setErr] = useState('');
  const submit = async (e) => {
    e.preventDefault();
    setErr('');
    try {
      after(await login(form));
    } catch (e2) { setErr(e2.message); }
  };
  return (
    <main className="container page auth">
      <form className="card pad" onSubmit={submit}>
        <h2>Masuk</h2>
        <Alert>{err}</Alert>
        <label>Email<input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required /></label>
        <label>Password<input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required /></label>
        <button className="btn block">Masuk</button>
        <p className="muted">Belum punya akun? <Link to="/register" state={loc.state}>Daftar</Link></p>
        <div className="demo-box">
          <strong>Akun demo</strong>
          <div>Peserta: budi@mail.com / user123</div>
          <div>Admin: admin@tiketin.id / admin123</div>
        </div>
      </form>
    </main>
  );
}

export function Register() {
  const { register } = useAuth();
  const after = useAfterAuth();
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', confirm: '' });
  const [err, setErr] = useState('');
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault();
    setErr('');
    if (form.password !== form.confirm) return setErr('Konfirmasi password tidak sama.');
    try {
      await register(form);
      after(null);
    } catch (e2) { setErr(e2.message); }
  };
  return (
    <main className="container page auth">
      <form className="card pad" onSubmit={submit}>
        <h2>Daftar Akun</h2>
        <Alert>{err}</Alert>
        <label>Nama lengkap<input value={form.name} onChange={set('name')} required /></label>
        <label>Email<input type="email" value={form.email} onChange={set('email')} required /></label>
        <label>No. HP<input value={form.phone} onChange={set('phone')} placeholder="08xxxxxxxxxx" /></label>
        <label>Password<input type="password" value={form.password} onChange={set('password')} minLength={6} required /></label>
        <label>Konfirmasi password<input type="password" value={form.confirm} onChange={set('confirm')} required /></label>
        <button className="btn block">Daftar</button>
        <p className="muted">Sudah punya akun? <Link to="/login">Masuk</Link></p>
      </form>
    </main>
  );
}
