import React from 'react';

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <h1 className="font-display text-3xl font-bold text-white">About CyberShield</h1>
      <div className="glass-card mt-6 space-y-4 p-6 text-sm leading-relaxed text-slate-300">
        <p>
          CyberShield is an Innovation & Design Thinking (IDT) cybersecurity awareness and incident-reporting
          platform for Dayananda Sagar College of Engineering (DSCE), Bengaluru.
        </p>
        <p>
          Client-side heuristic analyzers run locally in the browser. Authenticated backend routes enforce bcrypt
          hashing, HTTP-only session cookies, CSRF headers, rate limiting, magic-byte upload checks, and role-based
          access control.
        </p>
        <div className="rounded-xl border border-cyan-400/20 bg-slate-950/60 p-4 text-xs">
          <p>
            <strong className="text-white">Department:</strong> CSE (Cyber Security), DSCE
          </p>
          <p className="mt-1">
            <strong className="text-white">Guide:</strong> Prof. Matthews
          </p>
          <p className="mt-1">
            <strong className="text-white">Team:</strong> Aryan Jangra, Viraj Rishit, D Rohan, Chethan N
          </p>
        </div>
        <p className="rounded-xl border border-amber-400/25 bg-amber-500/5 p-3 text-xs text-amber-200">
          Scope Disclaimer: Educational defensive prototype. Not a replacement for enterprise SOC/EDR or CERT-In
          reporting. THANKYOU
        </p>
      </div>
    </div>
  );
}