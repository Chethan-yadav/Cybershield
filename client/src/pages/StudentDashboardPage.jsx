import React, { useCallback, useEffect, useState } from 'react';
import { ShieldAlert, Search, Upload, CheckCircle2, FileText } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import CaptchaWidget from '../components/CaptchaWidget';

const CATEGORIES = [
  'Phishing Email/SMS',
  'UPI / OTP Fraud',
  'Suspicious QR Code',
  'Fake Website / Impersonation',
  'Account Compromise',
  'Social Engineering',
  'Malicious Link / Attachment',
  'Other',
];

const TYPES = [
  'Student Targeted',
  'Campus Impersonation',
  'Suspicious Link',
  'Observed Threat',
];

const STATUS_STYLES = {
  Submitted: 'border-cyan-400/35 bg-cyan-500/15 text-cyan-200',
  'Under Review': 'border-amber-400/35 bg-amber-500/15 text-amber-200',
  Investigating: 'border-violet-400/35 bg-violet-500/15 text-violet-200',
  Resolved: 'border-emerald-400/35 bg-emerald-500/15 text-emerald-200',
};

export default function StudentDashboardPage() {
  const { user } = useAuth();
  const [reports, setReports] = useState([]);
  const [loadingReports, setLoadingReports] = useState(true);

  const [form, setForm] = useState({
    category: CATEGORIES[0],
    incidentType: TYPES[0],
    suspiciousUrl: '',
    occurredAt: new Date().toISOString().slice(0, 16),
    description: '',
  });
  const [file, setFile] = useState(null);
  const [captcha, setCaptcha] = useState({ token: '', answer: '' });
  const [sig, setSig] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const [trackId, setTrackId] = useState('');
  const [tracked, setTracked] = useState(null);
  const [trackErr, setTrackErr] = useState('');

  const loadReports = useCallback(async () => {
    setLoadingReports(true);
    try {
      const d = await apiRequest('/incidents/my');
      setReports(d.incidents || []);
    } catch {
      setReports([]);
    } finally {
      setLoadingReports(false);
    }
  }, []);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  const submitReport = async (e) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    setSubmitting(true);

    try {
      const fd = new FormData();
      fd.append('category', form.category);
      fd.append('incidentType', form.incidentType);
      fd.append('suspiciousUrl', form.suspiciousUrl);
      fd.append('occurredAt', new Date(form.occurredAt).toISOString());
      fd.append('description', form.description);
      fd.append('captchaToken', captcha.token);
      fd.append('captchaAnswer', captcha.answer);
      if (file) fd.append('screenshot', file);

      const d = await apiRequest('/incidents', {
        method: 'POST',
        body: fd,
        isFormData: true,
      });

      setMsg(`Submitted! Tracking ID: ${d.incident.incidentId}`);
      setForm((f) => ({ ...f, suspiciousUrl: '', description: '' }));
      setFile(null);
      setSig((s) => s + 1);
      await loadReports();
    } catch (ex) {
      setErr(ex.message || 'Failed to submit incident.');
      setSig((s) => s + 1);
    } finally {
      setSubmitting(false);
    }
  };

  const handleTrack = async (e) => {
    e.preventDefault();
    setTrackErr('');
    setTracked(null);
    const clean = trackId.trim().toUpperCase();
    if (!clean) return;
    try {
      const d = await apiRequest(`/incidents/track/${encodeURIComponent(clean)}`);
      setTracked(d.incident);
    } catch (ex) {
      setTrackErr(ex.message || 'Report not found.');
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-white">Student Incident Portal</h1>
          <p className="mt-1 text-sm text-slate-400">
            {user?.fullName} • <span className="font-mono text-cyan-300">{user?.usn}</span> • {user?.email}
          </p>
        </div>
        <div className="rounded-xl border border-cyan-400/25 bg-cyan-500/10 px-4 py-2 text-xs text-cyan-200">
          Total Reports: <strong className="font-mono">{reports.length}</strong>
        </div>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        <form onSubmit={submitReport} className="glass-card space-y-4 p-6 lg:col-span-7">
          <div className="flex items-center gap-2 text-white">
            <ShieldAlert className="h-5 w-5 text-cyan-400" />
            <h2 className="font-display text-xl font-semibold">Report Suspicious Incident</h2>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs text-slate-400">Category</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="cyber-input"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs text-slate-400">Incident Type</label>
              <select
                value={form.incidentType}
                onChange={(e) => setForm({ ...form, incidentType: e.target.value })}
                className="cyber-input"
              >
                {TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs text-slate-400">Suspicious URL (optional)</label>
              <input
                value={form.suspiciousUrl}
                onChange={(e) => setForm({ ...form, suspiciousUrl: e.target.value })}
                placeholder="http://example-phish.xyz"
                className="cyber-input font-mono"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs text-slate-400">When It Occurred</label>
              <input
                type="datetime-local"
                required
                value={form.occurredAt}
                onChange={(e) => setForm({ ...form, occurredAt: e.target.value })}
                className="cyber-input"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs text-slate-400">
              Description (min 20 chars — never include real OTPs or passwords)
            </label>
            <textarea
              rows={4}
              required
              minLength={20}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Describe what happened, sender address, or lure..."
              className="cyber-input"
            />
          </div>

          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-dashed border-slate-700 bg-slate-950/60 px-4 py-3 text-xs text-slate-300 hover:border-cyan-400/50">
            <span className="inline-flex items-center gap-2">
              <Upload className="h-4 w-4 text-cyan-400" />
              {file ? `${file.name} (${Math.round(file.size / 1024)} KB)` : 'Attach screenshot (PNG/JPG/WEBP, max 3 MB)'}
            </span>
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="hidden"
            />
          </label>

          <CaptchaWidget onChange={setCaptcha} refreshSignal={sig} />

          {err && <p className="text-xs text-rose-300">{err}</p>}
          {msg && (
            <p className="inline-flex items-center gap-1.5 text-xs text-emerald-300">
              <CheckCircle2 className="h-4 w-4" /> {msg}
            </p>
          )}

          <button disabled={submitting} className="btn-primary w-full">
            {submitting ? 'Submitting...' : 'Submit Incident Report'}
          </button>
        </form>

        <div className="space-y-6 lg:col-span-5">
          <div className="glass-card p-6">
            <h2 className="font-display text-lg font-semibold text-white">Track by Incident ID</h2>
            <form onSubmit={handleTrack} className="mt-3 flex gap-2">
              <input
                value={trackId}
                onChange={(e) => setTrackId(e.target.value.toUpperCase())}
                placeholder="CS-2026-XXXXXX"
                className="cyber-input font-mono"
              />
              <button type="submit" className="btn-secondary !px-4">
                <Search className="h-4 w-4" />
              </button>
            </form>
            {trackErr && <p className="mt-2 text-xs text-rose-300">{trackErr}</p>}
            {tracked && (
              <div className="mt-4 rounded-xl border border-slate-800 bg-slate-950/75 p-4 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-mono font-semibold text-cyan-300">{tracked.incidentId}</span>
                  <span className={`rounded-full border px-2.5 py-0.5 ${STATUS_STYLES[tracked.status] || ''}`}>
                    {tracked.status}
                  </span>
                </div>
                <p className="mt-2 font-medium text-white">{tracked.category}</p>
                <p className="mt-1 text-slate-400">{tracked.description}</p>
                {tracked.adminNotes?.length > 0 && (
                  <div className="mt-3 space-y-1 border-t border-slate-800 pt-2">
                    <p className="font-semibold text-violet-300">SOC Updates:</p>
                    {tracked.adminNotes.map((n, idx) => (
                      <p key={idx} className="text-slate-300">
                        - {n.text}
                      </p>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="glass-card p-6">
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-cyan-400" />
              <h2 className="font-display text-lg font-semibold text-white">My Reports</h2>
            </div>

            {loadingReports ? (
              <p className="mt-4 text-xs text-slate-400">Loading reports...</p>
            ) : reports.length === 0 ? (
              <p className="mt-4 text-xs text-slate-400">No incident reports submitted yet.</p>
            ) : (
              <div className="mt-4 space-y-3">
                {reports.map((r) => (
                  <div key={r.id} className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-semibold text-white">{r.incidentId}</span>
                      <span className={`rounded-full border px-2.5 py-0.5 ${STATUS_STYLES[r.status] || ''}`}>
                        {r.status}
                      </span>
                    </div>
                    <p className="mt-1.5 text-cyan-200">{r.category}</p>
                    <p className="mt-1 line-clamp-2 text-slate-400">{r.description}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}