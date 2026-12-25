import React from 'react';

export function RiskBadge({ level }) {
  const s = {
    Low: 'border-emerald-400/35 bg-emerald-500/15 text-emerald-300',
    Medium: 'border-amber-400/35 bg-amber-500/15 text-amber-300',
    High: 'border-rose-400/35 bg-rose-500/15 text-rose-300',
  };
  return (
    <span className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${s[level] || s.Low}`}>
      {level} Risk
    </span>
  );
}

export default function RiskGauge({ score = 0, riskLevel = 'Low' }) {
  const c = Math.max(0, Math.min(100, score));
  const r = 58;
  const circ = Math.PI * r;
  const off = circ - (c / 100) * circ;
  const stroke = riskLevel === 'High' ? '#fb7185' : riskLevel === 'Medium' ? '#fbbf24' : '#34d399';

  return (
    <div className="flex flex-col items-center">
      <svg viewBox="0 0 150 92" className="h-28 w-44">
        <path
          d="M 17 78 A 58 58 0 0 1 133 78"
          fill="none"
          stroke="rgba(148,163,184,0.18)"
          strokeWidth="12"
          strokeLinecap="round"
        />
        <path
          d="M 17 78 A 58 58 0 0 1 133 78"
          fill="none"
          stroke={stroke}
          strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={off}
          style={{ transition: 'stroke-dashoffset 600ms ease' }}
        />
        <text x="75" y="64" textAnchor="middle" fill="#f8fafc" className="font-mono text-3xl font-bold">
          {c}
        </text>
        <text x="75" y="81" textAnchor="middle" fill="#94a3b8" className="font-mono text-[10px]">
          / 100 RISK SCORE
        </text>
      </svg>
      <RiskBadge level={riskLevel} />
    </div>
  );
}