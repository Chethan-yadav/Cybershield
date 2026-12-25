import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, XCircle } from 'lucide-react';
import { apiRequest } from '../lib/api';

export default function VerifyEmailPage() {
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const [status, setStatus] = useState('verifying');
  const [message, setMessage] = useState('Verifying your college email...');

  useEffect(() => {
    if (!token) {
      setStatus('error');
      setMessage('Missing verification token.');
      return;
    }

    let cancelled = false;
    apiRequest('/auth/verify-email', {
      method: 'POST',
      body: { token },
    })
      .then((d) => {
        if (cancelled) return;
        setStatus('success');
        setMessage(d.message || 'Email verified. You can now sign in.');
      })
      .catch((e) => {
        if (cancelled) return;
        setStatus('error');
        setMessage(e.message || 'Verification link invalid or expired.');
      });

    return () => {
      cancelled = true;
    };
  }, [token]);

  return (
    <div className="mx-auto max-w-md px-4 py-14">
      <div className="glass-card p-7 text-center">
        {status === 'verifying' && (
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-2 border-cyan-400/30 border-t-cyan-400" />
        )}
        {status === 'success' && <CheckCircle2 className="mx-auto h-11 w-11 text-emerald-400" />}
        {status === 'error' && <XCircle className="mx-auto h-11 w-11 text-rose-400" />}

        <h1 className="mt-4 font-display text-2xl font-bold text-white">Email Verification</h1>
        <p className="mt-2 text-sm text-slate-300">{message}</p>

        <Link to="/auth" className="btn-primary mt-6 w-full">
          Go to Student Login
        </Link>
      </div>
    </div>
  );
}