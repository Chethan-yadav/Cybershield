import React, { useState } from 'react';
import { analyzeUrl, recordLocalScan } from '../lib/securityAnalyzers';
import RiskGauge from '../components/RiskGauge';

const SAMPLES = [
  { l: 'Benign DSCE', u: 'https://www.dsce.edu.in' },
  { l: 'HTTP Keyword', u: 'http://dsce-exam-verify-login.xyz/reset?otp=true' },
  { l: 'Raw IP', u: 'http://198.51.100.42:8080/secure-login' },
  { l: 'Shortener', u: 'https://bit.ly/example-demo-check' },
];

export default function UrlAnalyzerPage() {
  const [input, setInput] = useState('');
  const [res, setRes] = useState(null);
  const [err, setErr] = useState('');

  const run = (t = input) => {
    setErr('');
    try {
      const r = analyzeUrl(t);
      setRes(r);
      recordLocalScan({ tool: 'URL Analyzer', riskLevel: r.riskLevel, score: r.score });
    } catch (e) {
      setRes(null);
      setErr(e.message);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <h1 className="font-display text-3xl font-bold text-white">URL Security Analyzer</h1>
      <p className="mt-2 text-sm text-slate-400">
        Local heuristic analysis only. Submitted URLs are never visited or opened.
      </p>

      <div className="glass-card mt-6 p-6">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            run();
          }}
          className="flex flex-col gap-3 sm:flex-row"
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="http://example-suspicious.xyz/login"
            className="cyber-input font-mono"
          />
          <button type="submit" className="btn-primary sm:w-40">
            Analyze URL
          </button>
        </form>

        <div className="mt-3 flex flex-wrap gap-2">
          {SAMPLES.map((s) => (
            <button
              key={s.l}
              type="button"
              onClick={() => {
                setInput(s.u);
                run(s.u);
              }}
              className="rounded-lg border border-slate-700 bg-slate-950/70 px-2.5 py-1 text-[11px] text-cyan-200"
            >
              {s.l}
            </button>
          ))}
        </div>

        {err && <p className="mt-3 text-sm text-rose-300">{err}</p>}
      </div>

      {res && (
        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          <div className="glass-card flex flex-col items-center justify-center p-6 lg:col-span-4">
            <RiskGauge score={res.score} riskLevel={res.riskLevel} />
            <p className="mt-3 break-all text-xs text-slate-400">
              Host: <span className="font-mono text-white">{res.hostname}</span>
            </p>
          </div>

          <div className="glass-card p-6 lg:col-span-8">
            <h2 className="font-display text-lg font-semibold text-white">
              Indicators ({res.indicators.length})
            </h2>
            <div className="mt-3 space-y-2.5">
              {res.indicators.length ? (
                res.indicators.map((i) => (
                  <div key={i.label} className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5">
                    <div className="flex justify-between text-sm font-semibold text-white">
                      <span>{i.label}</span>
                      <span className="font-mono text-xs text-amber-300">+{i.points}</span>
                    </div>
                    <p className="mt-1 text-xs text-slate-400">{i.why}</p>
                  </div>
                ))
              ) : (
                <p className="text-sm text-emerald-300">No obvious structural flags detected.</p>
              )}
            </div>

            <h3 className="mt-5 text-xs font-semibold text-cyan-300">Recommendations</h3>
            <ul className="mt-1.5 space-y-1 text-xs text-slate-300">
              {res.recommendations.map((r) => (
                <li key={r}>- {r}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      <p className="mt-6 rounded-xl border border-amber-400/25 bg-amber-500/5 p-3 text-xs text-amber-200">
        Disclaimer: Heuristic prototype only, not a certified malware scanner. Low Risk does not guarantee safety.
      </p>
    </div>
  );
}