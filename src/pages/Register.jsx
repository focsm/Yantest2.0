import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Field, Spinner } from '../components/ui.jsx';
import AuthLayout from '../layouts/AuthLayout.jsx';
import { useAuth } from '../hooks/useAuth.jsx';
import { api } from '../services/api.js';

export default function Register() {
  const { user, updateUser, logout } = useAuth();
  const navigate = useNavigate();
  const [domains, setDomains] = useState([]);
  const [form, setForm] = useState({ Full_Name: user?.Full_Name || '', Mobile: '', Course: '', Batch: '', Assigned_Domain: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => { api('publicDomains').then(setDomains).catch((e) => setError(e.message)); }, []);
  useEffect(() => { if (user && user.Account_Status !== 'Pending') navigate('/', { replace: true }); }, [user, navigate]);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const data = await api('register', form, { retries: 0 });
      updateUser(data.user);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout>
      <h1 className="text-3xl font-extrabold tracking-tight text-navy-900">Complete your registration</h1>
      <p className="mt-2 text-sm text-slate-500">Signed in as <span className="font-semibold text-navy-900">{user?.Email}</span></p>
      <form onSubmit={submit} className="card mt-6 space-y-4 p-6">
        <Field label="Full name"><input className="input" required value={form.Full_Name} onChange={set('Full_Name')} maxLength={120} /></Field>
        <Field label="Mobile number"><input className="input" required inputMode="tel" placeholder="+91 98765 43210" value={form.Mobile} onChange={set('Mobile')} maxLength={20} /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Course / qualification"><input className="input" placeholder="B.Tech CSE" value={form.Course} onChange={set('Course')} maxLength={120} /></Field>
          <Field label="Batch code" hint="Optional, from your coordinator"><input className="input" placeholder="YT-2026-A" value={form.Batch} onChange={set('Batch')} maxLength={60} /></Field>
        </div>
        <Field label="Technical domain" hint="Section B of your assessment will be from this domain.">
          <select className="input" required value={form.Assigned_Domain} onChange={set('Assigned_Domain')}>
            <option value="">Select a domain…</option>
            {domains.map((d) => <option key={d.Domain_ID} value={d.Domain_ID}>{d.Domain_Name}</option>)}
          </select>
        </Field>
        {error && <div className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}
        <button className="btn-primary w-full py-3" disabled={busy}>{busy && <Spinner className="h-4 w-4" />}Complete registration</button>
        <button type="button" className="btn-ghost w-full" onClick={logout}>Use a different account</button>
      </form>
    </AuthLayout>
  );
}
