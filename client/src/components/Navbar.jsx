import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Menu, X, ShieldAlert, ChevronDown, LogOut, LayoutDashboard } from 'lucide-react';
import BrandLogo from './BrandLogo';
import { useAuth } from '../context/AuthContext';

const TOOLS = [
  { to: '/tools/url', label: 'URL Security Analyzer' },
  { to: '/tools/message', label: 'Phishing Message Analyzer' },
  { to: '/tools/qr', label: 'QR Code Scanner' },
  { to: '/tools/password', label: 'Password Strength Checker' },
];

export default function Navbar() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  const [tOpen, setTOpen] = useState(false);

  const cls = ({ isActive }) =>
    `text-sm font-medium transition ${isActive ? 'text-cyan-300' : 'text-slate-300 hover:text-white'}`;

  const doLogout = async () => {
    await logout();
    setOpen(false);
    nav('/');
  };

  return (
    <header className="sticky top-0 z-40 border-b border-cyan-400/10 bg-slate-950/75 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6">
        <Link to="/" onClick={() => setOpen(false)}>
          <BrandLogo />
        </Link>

        <nav className="hidden items-center gap-6 lg:flex">
          <NavLink to="/" className={cls}>
            Home
          </NavLink>
          <div
            className="relative"
            onMouseEnter={() => setTOpen(true)}
            onMouseLeave={() => setTOpen(false)}
          >
            <button
              type="button"
              onClick={() => setTOpen((v) => !v)}
              className="inline-flex items-center gap-1 text-sm font-medium text-slate-300 hover:text-white"
            >
              Security Tools <ChevronDown className="h-3.5 w-3.5" />
            </button>
            {tOpen && (
              <div className="absolute left-0 top-full w-60 pt-2">
                <div className="glass-card p-2">
                  {TOOLS.map((t) => (
                    <Link
                      key={t.to}
                      to={t.to}
                      onClick={() => setTOpen(false)}
                      className="block rounded-lg px-3 py-2 text-sm text-slate-200 hover:bg-cyan-500/15 hover:text-cyan-300"
                    >
                      {t.label}
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
          <NavLink to="/academy" className={cls}>
            Academy
          </NavLink>
          <NavLink to="/about" className={cls}>
            About
          </NavLink>
          {user?.role === 'student' && (
            <NavLink to="/dashboard" className={cls}>
              Report & Track
            </NavLink>
          )}
          {user?.role === 'admin' && (
            <NavLink to="/admin" className="text-sm font-medium text-violet-300">
              Admin SOC
            </NavLink>
          )}
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          {user ? (
            <>
              <Link
                to={user.role === 'admin' ? '/admin' : '/dashboard'}
                className="btn-secondary !py-2 !px-3.5 text-xs"
              >
                <LayoutDashboard className="h-3.5 w-3.5" />
                {user.role === 'admin' ? 'Admin Panel' : user.usn}
              </Link>
              <button
                type="button"
                onClick={doLogout}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-700 px-3 py-2 text-xs text-slate-300 hover:text-rose-300"
              >
                <LogOut className="h-3.5 w-3.5" /> Logout
              </button>
            </>
          ) : (
            <Link to="/auth" className="btn-primary !py-2 !px-4 text-xs">
              <ShieldAlert className="h-3.5 w-3.5" /> Student Login
            </Link>
          )}
        </div>

        <button
          type="button"
          className="rounded-lg border border-slate-700 p-2 lg:hidden"
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open && (
        <div className="border-t border-slate-800 bg-slate-950/95 px-4 pb-5 pt-3 lg:hidden">
          <div className="flex flex-col gap-1.5">
            <Link to="/" onClick={() => setOpen(false)} className="rounded-lg px-3 py-2 text-sm text-slate-200">
              Home
            </Link>
            {TOOLS.map((t) => (
              <Link
                key={t.to}
                to={t.to}
                onClick={() => setOpen(false)}
                className="rounded-lg px-3 py-2 text-sm text-cyan-200"
              >
                {t.label}
              </Link>
            ))}
            <Link to="/academy" onClick={() => setOpen(false)} className="rounded-lg px-3 py-2 text-sm text-slate-200">
              Academy
            </Link>
            <Link to="/about" onClick={() => setOpen(false)} className="rounded-lg px-3 py-2 text-sm text-slate-200">
              About
            </Link>
            {user ? (
              <>
                <Link
                  to={user.role === 'admin' ? '/admin' : '/dashboard'}
                  onClick={() => setOpen(false)}
                  className="btn-primary mt-2"
                >
                  Dashboard
                </Link>
                <button onClick={doLogout} className="btn-secondary mt-1">
                  Logout
                </button>
              </>
            ) : (
              <Link to="/auth" onClick={() => setOpen(false)} className="btn-primary mt-2">
                Student Login / Register
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}