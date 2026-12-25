import React, { useCallback, useEffect, useState } from 'react';
import { RefreshCw, ShieldCheck } from 'lucide-react';
import { apiRequest } from '../lib/api';

export default function CaptchaWidget({ onChange, refreshSignal = 0 }) {
  const [q, setQ] = useState('Loading...');
  const [token, setToken] = useState('');
  const [ans, setAns] = useState('');

  const load = useCallback(async () => {
    try {
      setAns('');
      const d = await apiRequest('/auth/captcha');
      setQ(d.question);
      setToken(d.token);
      onChange({ token: d.token, answer: '' });
    } catch {
      setQ('Challenge unavailable');
    }
  }, [onChange]);

  useEffect(() => {
    load();
  }, [load, refreshSignal]);

  return (
    <div className="rounded-xl border border-cyan-400/20 bg-slate-950/60 p-3.5">
      <div className="flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-cyan-300">
          <ShieldCheck className="h-3.5 w-3.5" /> Anti-Bot Check
        </span>
        <button
          type="button"
          onClick={load}
          className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-cyan-300"
        >
          <RefreshCw className="h-3 w-3" /> New
        </button>
      </div>
      <div className="mt-2.5 flex items-center gap-3">
        <div className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 font-mono text-sm font-semibold text-white">
          {q}
        </div>
        <input
          type="text"
          inputMode="numeric"
          required
          value={ans}
          onChange={(e) => {
            setAns(e.target.value);
            onChange({ token, answer: e.target.value });
          }}
          placeholder="Answer"
          className="cyber-input !w-28 !py-2 font-mono"
        />
      </div>
    </div>
  );
}