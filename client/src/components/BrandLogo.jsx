import React from 'react';

export default function BrandLogo() {
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-cyan-400/40 bg-gradient-to-br from-cyan-500/20 to-violet-600/25 shadow-glow">
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none">
          <path
            d="M12 2.5L4.5 5.8v5.5c0 4.9 3.2 9.4 7.5 10.7 4.3-1.3 7.5-5.8 7.5-10.7V5.8L12 2.5z"
            stroke="#00e5ff"
            strokeWidth="1.8"
            fill="rgba(0,229,255,0.12)"
          />
          <circle cx="12" cy="11" r="2" fill="#00e5ff" />
          <path d="M12 13v3.2" stroke="#a78bfa" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      </div>
      <div className="leading-tight">
        <span className="font-display text-lg font-bold text-white">
          Cyber<span className="text-cyan-400">Shield</span>
        </span>
        <span className="block font-mono text-[10px] uppercase tracking-[0.18em] text-slate-400">
          DSCE Security
        </span>
      </div>
    </div>
  );
}