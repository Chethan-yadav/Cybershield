import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Link2, MessageSquareWarning, QrCode, KeyRound, ShieldAlert, GraduationCap, ArrowRight, Bell } from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, Tooltip } from 'recharts';
import { DAILY_TIPS } from '../lib/academyData';
import { getLocalScanHistory } from '../lib/securityAnalyzers';
import { RiskBadge } from '../components/RiskGauge';

const DEMO = [
  { m: 'Aug', a: 38 },
  { m: 'Sep', a: 52 },
  { m: 'Oct', a: 64 },
  { m: 'Nov', a: 74 },
  { m: 'Dec', a: 86 },
];

const FEATS = [
  { to: '/tools/url', icon: Link2, t: 'URL Security Analyzer', d: 'Inspect links locally without opening them.' },
  { to: '/tools/message', icon: MessageSquareWarning, t: 'Phishing Message Analyzer', d: 'Highlight urgency, OTP traps, and scam lures.' },
  { to: '/tools/qr', icon: QrCode, t: 'QR Code Scanner', d: 'Decode QR images offline and analyze URLs.' },
  { to: '/tools/password', icon: KeyRound, t: 'Password Strength Checker', d: 'Browser-only analysis that clears on leave.' },
  { to: '/academy', icon: GraduationCap, t: 'Awareness Academy', d: '9 modules covering UPI, phishing, and Wi-Fi safety.' },
  { to: '/dashboard', icon: ShieldAlert, t: 'Incident Reporting', d: 'Authenticated reporting with tracking IDs.' },
];

export default function HomePage() {
  const tip = DAILY_TIPS[new Date().getDate() % DAILY_TIPS.length];
  const scans = useMemo(() => getLocalScanHistory().slice(0, 4), []);

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6">
      <div className="mt-6 flex items-center gap-3 rounded-2xl border border-cyan-400/25 bg-cyan-500/10 px-4 py-2.5 text-xs text-cyan-100">
        <Bell className="h-4 w-4 shrink-0 text-cyan-300" />
        <p>
          <strong className="text-cyan-300">Safety Tip:</strong> {tip}
        </p>
      </div>

      <section className="grid items-center gap-10 py-14 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <span className="inline-flex rounded-full border border-cyan-400/30 bg-slate-900/80 px-3.5 py-1.5 font-mono text-[11px] uppercase tracking-wider text-cyan-300">
            DSCE Bengaluru | CSE (Cyber Security)
          </span>
          <h1 className="mt-5 font-display text-4xl font-bold leading-tight text-white sm:text-6xl">
            Your Digital Safety{' '}
            <span className="bg-gradient-to-r from-cyan-400 via-blue-400 to-violet-400 bg-clip-text text-transparent">
              Starts Here.
            </span>
          </h1>
          <p className="mt-4 text-lg text-slate-300">Detect threats. Stay informed. Protect your digital identity.</p>
          <div className="mt-8 grid gap-3 sm:grid-cols-2">
            <Link to="/tools/url" className="btn-primary !py-3.5 justify-between">
              <span>Scan Suspicious URL</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link to="/tools/message" className="btn-secondary !py-3.5 justify-between">
              <span>Analyze Message</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link to="/tools/password" className="btn-secondary !py-3.5 justify-between">
              <span>Check Password Strength</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/dashboard"
              className="inline-flex items-center justify-between rounded-xl border border-rose-400/40 bg-rose-500/10 px-5 py-3.5 text-sm font-semibold text-rose-200 hover:bg-rose-500/20"
            >
              <span>Report an Incident</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>

        <div className="glass-card p-5 lg:col-span-5">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg font-semibold text-white">Awareness Readiness Index</h3>
            <span className="rounded border border-amber-400/30 bg-amber-500/10 px-2 py-0.5 font-mono text-[10px] text-amber-200">
              DEMO DATA
            </span>
          </div>
          <div className="mt-4 h-48">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={DEMO}>
                <XAxis dataKey="m" stroke="#64748b" fontSize={11} />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #38bdf8' }} />
                <Area type="monotone" dataKey="a" stroke="#00e5ff" fill="rgba(0,229,255,0.2)" strokeWidth={2.2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <p className="text-[10px] text-slate-500">Illustrative demo metrics for IDT presentation only.</p>
        </div>
      </section>

      <section className="grid gap-5 py-8 sm:grid-cols-2 lg:grid-cols-3">
        {FEATS.map(({ to, icon: I, t, d }) => (
          <Link key={to} to={to} className="glass-card-hover p-6">
            <I className="h-6 w-6 text-cyan-400" />
            <h3 className="mt-4 font-display text-lg font-semibold text-white">{t}</h3>
            <p className="mt-2 text-sm text-slate-400">{d}</p>
          </Link>
        ))}
      </section>

      <section className="glass-card mt-4 p-6">
        <h3 className="font-display text-lg font-semibold text-white">Recent Anonymized Local Scans</h3>
        <div className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {scans.length ? (
            scans.map((s) => (
              <div
                key={s.id}
                className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/60 px-3 py-2.5"
              >
                <div>
                  <p className="text-xs font-semibold text-white">{s.tool}</p>
                  <p className="font-mono text-[10px] text-slate-500">Score {s.score}/100</p>
                </div>
                <RiskBadge level={s.riskLevel} />
              </div>
            ))
          ) : (
            <p className="text-xs text-slate-400">No local scans yet.</p>
          )}
        </div>
      </section>
    </div>
  );
}