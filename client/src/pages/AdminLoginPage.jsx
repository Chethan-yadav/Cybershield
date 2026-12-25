import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { useAuth } from '../context/AuthContext';

export default function AdminLoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const { setUser } = useAuth();
  const nav = useNavigate();

  const submit = async (e) => {
    e.preventDefault();
    setErr('');
    setBusy(true);
    try {
      const d = await apiRequest('/auth/admin/login', {
        method: 'POST',
        body: { email, password },
      });
      setUser(d.user);
      nav('/admin');
    } catch (ex) {
      setErr(ex.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <div className="glass-card border-violet-400/25 p-7">
        <div className="inline-flex items-center gap-2 rounded-full border border-violet-400/30 bg-violet-500/10 px-3 py-1 text-xs text-violet-200">
          <ShieldCheck className="h-3.5 w-3.5" /> Restricted SOC Access
        </div>
        <h1 className="mt-4 font-display text-2xl font-bold text-white">Administrator Login</h1>
        <p className="mt-1 text-xs text-slate-400">
          Sign in with the private admin credentials configured via <code>seed.js</code>.
        </p>

        <form onSubmit={submit} className="mt-5 space-y-3.5">
          <input
            required
            type="email"
            autoComplete="username"
            placeholder="Admin Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="cyber-input"
          />
          <input
            required
            type="password"
            autoComplete="current-password"
            placeholder="Admin Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="cyber-input"
          />
          {err && <p className="text-xs text-rose-300">{err}</p>}
          <button disabled={busy} className="btn-primary w-full">
            {busy ? 'Authenticating...' : 'Sign In to Admin SOC'}
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-slate-500">
          Student? <Link to="/auth" className="text-cyan-300">Go to Student Portal</Link>
        </p>
      </div>
    </div>
  );
}