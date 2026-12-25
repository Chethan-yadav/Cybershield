import React, { useState } from 'react';
import { analyzeMessage, recordLocalScan } from '../lib/securityAnalyzers';
import RiskGauge from '../components/RiskGauge';

const SAMPLES = [
  {
    l: 'Fake OTP SMS',
    t: 'URGENT! Your examination cell hall ticket will be withheld within 2 hours. Verify KYC and share your OTP at http://dsce-verify-login.xyz immediately!',
  },
  {
    l: 'UPI Scam',
    t: 'Congratulations! Guaranteed internship. Pay refundable registration fee via UPI PhonePe or scan QR to receive offer.',
  },
  {
    l: 'Benign Notice',
    t: 'Reminder: Tomorrow Cyber Security workshop begins at 10:00 AM in Seminar Hall 2.',
  },
];

function SafeHighlight({ text, highlights }) {
  const nodes = [];
  let cur = 0;
  highlights.forEach((h, i) => {
    if (h.start > cur) nodes.push(<span key={`t${i}`}>{text.slice(cur, h.start)}</span>);
    nodes.push(
      <mark
        key={`m${i}`}
        title={h.reason}
        className="rounded border-b border-rose-400 bg-rose-500/25 px-1 text-rose-200"
      >
        {text.slice(h.start, h.end)}
      </mark>
    );
    cur = h.end;
  });
  if (cur < text.length) nodes.push(<span key="end">{text.slice(cur)}</span>);
  return <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-200">{nodes}</p>;
}

export default function MessageAnalyzerPage() {
  const [text, setText] = useState('');
  const [res, setRes] = useState(null);
  const [err, setErr] = useState('');

  const run = (v = text) => {
    setErr('');
    try {
      const r = analyzeMessage(v);
      setRes(r);
      recordLocalScan({ tool: 'Message Analyzer', riskLevel: r.riskLevel, score: r.score });
    } catch (e) {
      setRes(null);
      setErr(e.message);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <h1 className="font-display text-3xl font-bold text-white">Phishing Message Analyzer</h1>
      <div className="glass-card mt-6 p-6">
        <textarea
          rows={5}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste email, SMS, or WhatsApp text..."
          className="cyber-input"
        />
        <div className="mt-3 flex flex-wrap justify-between gap-2">
          <div className="flex flex-wrap gap-2">
            {SAMPLES.map((s) => (
              <button
                key={s.l}
                type="button"
                onClick={() => {
                  setText(s.t);
                  run(s.t);
                }}
                className="rounded-lg border border-slate-700 bg-slate-950/70 px-2.5 py-1.5 text-[11px] text-cyan-200"
              >
                {s.l}
              </button>
            ))}
          </div>
          <button type="button" onClick={() => run()} className="btn-primary">
            Analyze Message
          </button>
        </div>
        {err && <p className="mt-3 text-sm text-rose-300">{err}</p>}
      </div>

      {res && (
        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          <div className="glass-card flex items-center justify-center p-6 lg:col-span-4">
            <RiskGauge score={res.score} riskLevel={res.riskLevel} />
          </div>
          <div className="space-y-4 lg:col-span-8">
            <div className="glass-card p-5">
              <h2 className="mb-2 text-sm font-semibold text-white">Highlighted Phrases</h2>
              <SafeHighlight text={res.text} highlights={res.highlights} />
            </div>
            <div className="glass-card p-5">
              <h2 className="mb-2 text-sm font-semibold text-white">
                Indicators ({res.indicators.length})
              </h2>
              <div className="space-y-2">
                {res.indicators.map((i) => (
                  <div
                    key={i.label}
                    className="rounded-lg border border-slate-800 bg-slate-950/70 p-3 text-xs"
                  >
                    <strong className="text-white">{i.label}</strong>
                    <p className="text-slate-400">{i.why}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}