import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import GoogleSignInButton from '../components/GoogleSignInButton.jsx';
import { Spinner } from '../components/ui.jsx';
import AuthLayout from '../layouts/AuthLayout.jsx';
import { useAuth } from '../hooks/useAuth.jsx';

const DEMO = import.meta.env.VITE_DEMO_LOGIN === 'true';
const BROWSER_DEMO = import.meta.env.VITE_DEMO_BACKEND === 'browser';

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const loc = useLocation();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [demoEmail, setDemoEmail] = useState(() => `student${Math.floor(100 + Math.random() * 900)}@example.com`);

  if (user) return <Navigate to="/" replace />;

  const handleCredential = async (credential) => {
    setBusy(true);
    setError('');
    try {
      const data = await login(credential);
      if (data.needsRegistration) navigate('/register', { replace: true });
      else navigate(data.user.Role === 'Admin' ? '/admin' : '/dashboard', { replace: true });
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout>
      <div className="mb-8">
        <span className="badge bg-navy-50 text-navy-800">Participant &amp; Admin sign-in</span>
        <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-navy-900">Welcome</h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-500">
          Sign in with your Google account. New participants are guided through a short registration after their first sign-in.
        </p>
      </div>
      {loc.state?.expired && <div className="mb-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">Your session expired. Please sign in again.</div>}
      <div className="card p-6">
        {BROWSER_DEMO
          ? <div className="rounded-xl bg-slate-50 px-4 py-3 text-center text-sm text-slate-600">The live site shows the official <strong>Sign in with Google</strong> button here. In this demo, use the sign-in box below.</div>
          : <GoogleSignInButton onCredential={handleCredential} disabled={busy} />}
        {busy && <div className="mt-4 flex items-center justify-center gap-2 text-sm text-slate-500"><Spinner className="h-4 w-4" />Verifying your identity…</div>}
        {error && <div className="mt-4 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}
        <div className="mt-6 border-t border-slate-100 pt-4 text-xs leading-relaxed text-slate-500">
          We verify your Google identity on our server. Yantrix never sees or stores your Google password.
        </div>
      </div>

      {DEMO && (
        <div className="mt-6 rounded-2xl border border-dashed border-amber-300 bg-amber-50/70 p-4">
          <div className="text-xs font-bold uppercase tracking-wide text-amber-700">Demo sign-in (simulated Google account)</div>
          <div className="mt-3 flex gap-2">
            <input className="input" value={demoEmail} onChange={(e) => setDemoEmail(e.target.value)} aria-label="Demo email" />
            <button className="btn-blue" disabled={busy} onClick={() => handleCredential('demo:' + demoEmail)}>Sign in</button>
          </div>
          <p className="mt-2 text-xs text-amber-800">Any email works and becomes a new participant. Use a new email to take the test again.</p>
          <button className="btn-outline mt-3 w-full" disabled={busy} onClick={() => handleCredential('demo:admin@yantrix.demo')}>Sign in as demo admin</button>
        </div>
      )}
    </AuthLayout>
  );
}
