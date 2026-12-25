import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { KeyRound } from 'lucide-react';
import { apiRequest } from '../lib/api';

export default function ResetPasswordPage() {
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const nav = useNavigate();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setErr('');
    setMsg('');

    if (!token) {
      setErr('Missing reset token in URL.');
      return;
    }
    if (password !== confirmPassword) {
      setErr('Passwords do not match.');
      return;
    }

    setBusy(true);
    try {
      const d = await apiRequest('/auth/reset-password', {
        method: 'POST',
        body: { token, password, confirmPassword },
      });
      setMsg(d.message || 'Password updated. Please sign in.');
      setTimeout(() => nav('/auth'), 1400);
    } catch (ex) {
      setErr(ex.message || 'Unable to reset password.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <div className="glass-card p-7">
        <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/30 bg-cyan-500/10 px-3 py-1 text-xs text-cyan-200">
          <KeyRound className="h-3.5 w-3.5" /> Account Recovery
        </div>
        <h1 className="mt-4 font-display text-2xl font-bold text-white">Reset Password</h1>
        <p className="mt-1 text-xs text-slate-400">
          Use 10+ characters with uppercase, lowercase, a digit, and a symbol.
        </p>

        <form onSubmit={submit} className="mt-5 space-y-3.5">
          <input
            required
            type="password"
            autoComplete="new-password"
            placeholder="New Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="cyber-input"
          />
          <input
            required
            type="password"
            autoComplete="new-password"
            placeholder="Confirm New Password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="cyber-input"
          />
          {err && <p className="text-xs text-rose-300">{err}</p>}
          {msg && <p className="text-xs text-emerald-300">{msg}</p>}
          <button disabled={busy} className="btn-primary w-full">
            {busy ? 'Updating...' : 'Update Password'}
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-slate-500">
          <Link to="/auth" className="text-cyan-300">Back to Student Login</Link>
        </p>
      </div>
    </div>
  );
}