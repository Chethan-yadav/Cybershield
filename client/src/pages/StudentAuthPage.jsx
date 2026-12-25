import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiRequest } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import CaptchaWidget from '../components/CaptchaWidget';

export default function StudentAuthPage() {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    usn: '',
    password: '',
    confirmPassword: '',
  });
  const [captcha, setCaptcha] = useState({ token: '', answer: '' });
  const [sig, setSig] = useState(0);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const { setUser } = useAuth();
  const nav = useNavigate();

  const submit = async (e) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    setBusy(true);
    try {
      if (mode === 'login') {
        const d = await apiRequest('/auth/login', {
          method: 'POST',
          body: { email: form.email, password: form.password },
        });
        setUser(d.user);
        nav('/dashboard');
      } else if (mode === 'register') {
        const d = await apiRequest('/auth/register', {
          method: 'POST',
          body: { ...form, captchaToken: captcha.token, captchaAnswer: captcha.answer },
        });
        setMsg(d.message);
        setMode('login');
        setSig((s) => s + 1);
      } else {
        const d = await apiRequest('/auth/forgot-password', {
          method: 'POST',
          body: { email: form.email },
        });
        setMsg(d.message);
      }
    } catch (ex) {
      setErr(ex.message);
      setSig((s) => s + 1);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <div className="glass-card p-7">
        <h1 className="font-display text-2xl font-bold text-white">Student Portal</h1>
        <div className="mt-4 grid grid-cols-3 gap-1 rounded-xl bg-slate-950 p-1 text-xs">
          {['login', 'register', 'forgot'].map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => {
                setMode(m);
                setErr('');
                setMsg('');
              }}
              className={`rounded-lg py-2 capitalize ${
                mode === m ? 'bg-cyan-500/20 text-cyan-300' : 'text-slate-400'
              }`}
            >
              {m === 'forgot' ? 'Reset' : m}
            </button>
          ))}
        </div>

        <form onSubmit={submit} className="mt-5 space-y-3.5">
          {mode === 'register' && (
            <>
              <input
                required
                placeholder="Full Name"
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                className="cyber-input"
              />
              <input
                required
                placeholder="USN (e.g., 1DS25CY001)"
                value={form.usn}
                onChange={(e) => setForm({ ...form, usn: e.target.value.toUpperCase() })}
                className="cyber-input font-mono"
              />
            </>
          )}
          <input
            required
            type="email"
            placeholder="College Email (name@dsce.edu.in)"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="cyber-input"
          />
          {mode !== 'forgot' && (
            <input
              required
              type="password"
              placeholder="Password (10+ chars, upper/lower/digit/symbol)"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="cyber-input"
            />
          )}
          {mode === 'register' && (
            <input
              required
              type="password"
              placeholder="Confirm Password"
              value={form.confirmPassword}
              onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
              className="cyber-input"
            />
          )}
          {mode === 'register' && <CaptchaWidget onChange={setCaptcha} refreshSignal={sig} />}
          {err && <p className="text-xs text-rose-300">{err}</p>}
          {msg && <p className="text-xs text-emerald-300">{msg}</p>}
          <button disabled={busy} className="btn-primary w-full">
            {busy ? 'Please wait...' : mode === 'login' ? 'Sign In' : mode === 'register' ? 'Create Account' : 'Send Reset Link'}
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-slate-500">
          Authorized staff? <Link to="/admin-login" className="text-violet-300">Admin Login</Link>
        </p>
      </div>
    </div>
  );
}