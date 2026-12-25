import React, { useEffect, useMemo, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { analyzePassword } from '../lib/securityAnalyzers';

const COLORS = {
  Empty: 'bg-slate-700',
  'Very Weak': 'bg-rose-500',
  Weak: 'bg-orange-500',
  Medium: 'bg-amber-400',
  Strong: 'bg-emerald-400',
  'Very Strong': 'bg-cyan-400',
};

export default function PasswordCheckerPage() {
  const [pw, setPw] = useState('');
  const [show, setShow] = useState(false);

  useEffect(() => {
    const clear = () => {
      setPw('');
      setShow(false);
    };
    const onVis = () => {
      if (document.hidden) clear();
    };
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('beforeunload', clear);
    return () => {
      clear();
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('beforeunload', clear);
    };
  }, []);

  const r = useMemo(() => analyzePassword(pw), [pw]);

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <h1 className="font-display text-3xl font-bold text-white">Password Strength Checker</h1>
      <div className="mt-4 rounded-2xl border border-emerald-400/30 bg-emerald-500/10 p-4 text-xs text-emerald-100">
        Privacy Guarantee: Runs 100% inside browser memory. Never transmitted, saved, or logged. Clears
        automatically on exit.
      </div>
      <div className="glass-card mt-6 p-6">
        <div className="relative">
          <input
            type={show ? 'text' : 'password'}
            value={pw}
            autoComplete="off"
            onChange={(e) => setPw(e.target.value)}
            placeholder="Enter test passphrase..."
            className="cyber-input pr-12 font-mono"
          />
          <button
            type="button"
            onClick={() => setShow((v) => !v)}
            className="absolute right-3 top-3 text-slate-400 hover:text-cyan-300"
          >
            {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>

        <div className="mt-5 flex justify-between text-xs">
          <span className="text-slate-400">
            Strength: <strong className="text-white">{r.category}</strong>
          </span>
          <span className="font-mono text-cyan-300">
            {r.entropyBits} bits | {r.score}/100
          </span>
        </div>
        <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-slate-800">
          <div
            className={`h-full transition-all duration-300 ${COLORS[r.category] || COLORS.Empty}`}
            style={{ width: `${r.score}%` }}
          />
        </div>
        <p className="mt-3 text-xs text-slate-400">
          Estimated crack time: <strong className="text-white">{r.crackEstimate}</strong>
        </p>

        <div className="mt-5 grid gap-2 sm:grid-cols-2">
          {r.checks.map((c) => (
            <div
              key={c.label}
              className={`rounded-lg border px-3 py-2 text-xs ${
                c.passed
                  ? 'border-emerald-400/30 bg-emerald-500/10 text-emerald-200'
                  : 'border-slate-800 bg-slate-950/60 text-slate-400'
              }`}
            >
              {c.passed ? 'PASS' : 'TODO'} - {c.label}
            </div>
          ))}
        </div>

        {r.warnings.length > 0 && (
          <div className="mt-4 rounded-xl border border-amber-400/30 bg-amber-500/10 p-3 text-xs text-amber-200">
            {r.warnings.map((w) => (
              <p key={w}>- {w}</p>
            ))}
          </div>
        )}

        <div className="mt-4 rounded-xl border border-cyan-400/20 bg-slate-950/60 p-3 text-xs text-cyan-100">
          {r.suggestions.map((s) => (
            <p key={s}>- {s}</p>
          ))}
        </div>
      </div>
    </div>
  );
}