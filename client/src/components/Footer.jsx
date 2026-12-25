import React from 'react';
import { Link } from 'react-router-dom';
import BrandLogo from './BrandLogo';

export default function Footer() {
  return (
    <footer className="mt-20 border-t border-cyan-400/10 bg-slate-950/70">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-3">
        <div>
          <BrandLogo />
          <p className="mt-3 text-xs text-slate-400">
            IDT cybersecurity awareness and threat-reporting platform for Dayananda Sagar College of Engineering
            (DSCE), Bengaluru.
          </p>
        </div>
        <div className="text-xs text-slate-400">
          <h4 className="mb-2 font-display text-sm font-semibold text-white">Tools</h4>
          <ul className="space-y-1.5">
            <li>
              <Link to="/tools/url" className="hover:text-cyan-300">
                URL Analyzer
              </Link>
            </li>
            <li>
              <Link to="/tools/message" className="hover:text-cyan-300">
                Phishing Analyzer
              </Link>
            </li>
            <li>
              <Link to="/tools/qr" className="hover:text-cyan-300">
                QR Scanner
              </Link>
            </li>
            <li>
              <Link to="/tools/password" className="hover:text-cyan-300">
                Password Checker
              </Link>
            </li>
          </ul>
        </div>
        <div className="text-xs text-slate-400">
          <h4 className="mb-2 font-display text-sm font-semibold text-white">Project Info</h4>
          <p>Dept. of CSE (Cyber Security)</p>
          <p className="mt-1">Guide: Prof. Matthews</p>
          <p className="mt-1">Team: Aryan Jangra, Viraj Rishit, D Rohan, Chethan N</p>
          <p className="mt-3 rounded-lg border border-amber-400/20 bg-amber-500/5 p-2 text-[11px] text-amber-200/90">
            Educational defensive prototype. Never submit real OTPs or passwords.
          </p>
        </div>
      </div>
    </footer>
  );
}