import React, { useCallback, useEffect, useState } from 'react';
import { RefreshCw, ShieldCheck, Search, Flag, CheckCircle2, Ban, RotateCcw } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, AreaChart, Area } from 'recharts';
import { apiRequest } from '../lib/api';

const STATUSES = ['Submitted', 'Under Review', 'Investigating', 'Resolved'];

export default function AdminDashboardPage() {
  const verifyStudent = async (userId) => { await apiRequest(`/admin/users/${userId}/verify`, { method: 'PATCH' }); if (typeof loadUsers === 'function') await loadUsers(); else if (typeof fetchUsers === 'function') await fetchUsers(); else if (typeof loadAll === 'function') await loadAll(); else if (typeof refresh === 'function') await refresh(); };
  const verifyStudent = async (userId) => {
    await apiRequest(`/admin/users/${userId}/verify`, { method: 'PATCH' });
    if (typeof loadUsers === 'function') await loadUsers();
    else if (typeof fetchUsers === 'function') await fetchUsers();
    else if (typeof loadAll === 'function') await loadAll();
    else if (typeof refresh === 'function') await refresh();
  };
  const [tab, setTab] = useState('incidents');
  const [stats, setStats] = useState(null);
  const [incidents, setIncidents] = useState([]);
  const [users, setUsers] = useState([]);
  const [logs, setLogs] = useState([]);

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [flaggedOnly, setFlaggedOnly] = useState(false);

  const [drafts, setDrafts] = useState({});
  const [busyId, setBusyId] = useState('');
  const [notice, setNotice] = useState('');
  const [err, setErr] = useState('');

  const loadAll = useCallback(async () => {
    setErr('');
    try {
      const params = new URLSearchParams();
      if (query.trim()) params.set('q', query.trim());
      if (statusFilter !== 'All') params.set('status', statusFilter);
      if (flaggedOnly) params.set('flagged', 'true');

      const [sRes, iRes, uRes, lRes] = await Promise.all([
        apiRequest('/admin/stats'),
        apiRequest(`/admin/incidents?${params.toString()}`),
        apiRequest('/admin/users'),
        apiRequest('/admin/audit-logs'),
      ]);

      setStats(sRes);
      setIncidents(iRes.incidents || []);
      setUsers(uRes.users || []);
      setLogs(lRes.logs || []);
    } catch (ex) {
      setErr(ex.message || 'Failed to load SOC data.');
    }
  }, [query, statusFilter, flaggedOnly]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const updateIncident = async (inc, extra = {}) => {
    setBusyId(inc.id);
    setErr('');
    setNotice('');
    const d = drafts[inc.id] || {};
    const payload = {
      status: d.status || inc.status,
      note: (d.note || '').trim() || undefined,
      clearFlag: Boolean(extra.clearFlag),
    };
    try {
      await apiRequest(`/admin/incidents/${inc.id}`, {
        method: 'PATCH',
        body: payload,
      });
      setDrafts((prev) => ({ ...prev, [inc.id]: { status: payload.status, note: '' } }));
      setNotice(`Updated ${inc.incidentId}.`);
      await loadAll();
    } catch (ex) {
      setErr(ex.message || 'Update failed.');
    } finally {
      setBusyId('');
    }
  };

  const toggleUserStatus = async (u, nextStatus) => {
    setBusyId(u.id);
    setErr('');
    setNotice('');
    try {
      await apiRequest(`/admin/users/${u.id}/status`, {
        method: 'PATCH',
        body: {
          status: nextStatus,
          reason: nextStatus === 'suspended' ? 'Suspended by SOC administrator.' : 'Reactivated by SOC administrator.',
          clearFlag: nextStatus === 'active',
        },
      });
      setNotice(`${u.usn || u.email} set to ${nextStatus}.`);
      await loadAll();
    } catch (ex) {
      setErr(ex.message || 'Failed to update student status.');
    } finally {
      setBusyId('');
    }
  };

  const openAttachment = async (id) => {
    try {
      const res = await fetch(`/api/incidents/${id}/attachment`, {
        credentials: 'include',
        headers: { 'X-CyberShield-CSRF': '1' },
      });
      if (!res.ok) throw new Error('Attachment unavailable.');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      window.open(url, '_blank', 'noopener,noreferrer');
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (ex) {
      setErr(ex.message);
    }
  };

  const sum = stats?.summary || {};

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-violet-400/30 bg-violet-500/10 px-3 py-1 text-xs text-violet-200">
            <ShieldCheck className="h-3.5 w-3.5" /> DSCE SOC Console
          </div>
          <h1 className="mt-2 font-display text-3xl font-bold text-white">Administrator Dashboard</h1>
        </div>
        <button type="button" onClick={loadAll} className="btn-secondary">
          <RefreshCw className="h-4 w-4" /> Refresh
        </button>
      </div>

      {err && <p className="mt-4 text-sm text-rose-300">{err}</p>}
      {notice && (
        <p className="mt-4 inline-flex items-center gap-1.5 text-sm text-emerald-300">
          <CheckCircle2 className="h-4 w-4" /> {notice}
        </p>
      )}

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="glass-card p-5">
          <p className="text-xs text-slate-400">Students</p>
          <p className="mt-1 font-mono text-2xl font-bold text-white">{sum.totalStudents ?? 0}</p>
          <p className="mt-1 text-[11px] text-slate-500">
            {sum.activeStudents ?? 0} active â€¢ {sum.suspendedStudents ?? 0} suspended
          </p>
        </div>
        <div className="glass-card p-5">
          <p className="text-xs text-slate-400">Total Reports</p>
          <p className="mt-1 font-mono text-2xl font-bold text-cyan-300">{sum.totalReports ?? 0}</p>
          <p className="mt-1 text-[11px] text-slate-500">{sum.pendingReports ?? 0} pending triage</p>
        </div>
        <div className="glass-card p-5">
          <p className="text-xs text-slate-400">Flagged Reports</p>
          <p className="mt-1 font-mono text-2xl font-bold text-amber-300">{sum.flaggedReports ?? 0}</p>
          <p className="mt-1 text-[11px] text-slate-500">{sum.flaggedStudents ?? 0} flagged students</p>
        </div>
        <div className="glass-card p-5">
          <p className="text-xs text-slate-400">Resolved</p>
          <p className="mt-1 font-mono text-2xl font-bold text-emerald-300">{sum.resolvedReports ?? 0}</p>
          <p className="mt-1 text-[11px] text-slate-500">Closed cases</p>
        </div>
      </div>

      {stats && (
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <div className="glass-card p-5">
            <h2 className="text-sm font-semibold text-white">14-Day Report Trend</h2>
            <div className="mt-3 h-52">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={stats.trend || []}>
                  <XAxis dataKey="date" stroke="#64748b" fontSize={11} />
                  <YAxis allowDecimals={false} stroke="#64748b" fontSize={11} />
                  <Tooltip contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #38bdf8' }} />
                  <Area type="monotone" dataKey="reports" stroke="#00e5ff" fill="rgba(0,229,255,0.2)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
          <div className="glass-card p-5">
            <h2 className="text-sm font-semibold text-white">Reports by Category</h2>
            <div className="mt-3 h-52">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.byCategory || []}>
                  <XAxis dataKey="name" stroke="#64748b" fontSize={10} interval={0} angle={-12} textAnchor="end" height={50} />
                  <YAxis allowDecimals={false} stroke="#64748b" fontSize={11} />
                  <Tooltip contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #8b5cf6' }} />
                  <Bar dataKey="count" fill="#8b5cf6" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      <div className="mt-8 flex flex-wrap gap-2 border-b border-slate-800 pb-3">
        {[
          { id: 'incidents', label: `Incidents (${incidents.length})` },
          { id: 'users', label: `Students (${users.length})` },
          { id: 'audit', label: `Audit Logs (${logs.length})` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`rounded-xl px-4 py-2 text-xs font-semibold ${
              tab === t.id ? 'bg-violet-500/20 text-violet-200 border border-violet-400/40' : 'text-slate-400 hover:text-white'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'incidents' && (
        <div className="mt-5 space-y-4">
          <div className="flex flex-wrap gap-3">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-500" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search ID, USN, name, category, description..."
                className="cyber-input pl-10"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="cyber-input !w-44"
            >
              <option value="All">All Statuses</option>
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setFlaggedOnly((f) => !f)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-4 text-xs font-semibold ${
                flaggedOnly ? 'border-amber-400 bg-amber-500/20 text-amber-200' : 'border-slate-700 text-slate-300'
              }`}
            >
              <Flag className="h-3.5 w-3.5" /> Flagged Only
            </button>
          </div>

          {incidents.length === 0 ? (
            <div className="glass-card p-6 text-sm text-slate-400">No incident reports match the filter.</div>
          ) : (
            incidents.map((inc) => {
              const dr = drafts[inc.id] || { status: inc.status, note: '' };
              return (
                <div key={inc.id} className="glass-card space-y-3 p-5 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm font-bold text-cyan-300">{inc.incidentId}</span>
                      <span className="rounded bg-slate-800 px-2 py-0.5 text-slate-200">{inc.category}</span>
                      {inc.flagged && (
                        <span className="rounded border border-amber-400/40 bg-amber-500/15 px-2 py-0.5 text-amber-200">
                          FLAGGED: {inc.flagReason || 'Review'}
                        </span>
                      )}
                    </div>
                    <span className="font-mono text-slate-500">{new Date(inc.createdAt).toLocaleString()}</span>
                  </div>

                  <p className="text-slate-400">
                    Reporter: <strong className="text-white">{inc.reporter?.fullName}</strong> ({inc.reporter?.usn || 'N/A'}) â€¢ {inc.reporter?.email}
                  </p>
                  <p className="text-sm text-slate-200">{inc.description}</p>
                  {inc.suspiciousUrl && (
                    <p className="break-all font-mono text-amber-200">URL: {inc.suspiciousUrl}</p>
                  )}
                  {inc.hasAttachment && (
                    <button
                      type="button"
                      onClick={() => openAttachment(inc.id)}
                      className="text-cyan-300 underline"
                    >
                      View Screenshot Attachment
                    </button>
                  )}

                  <div className="flex flex-wrap items-center gap-2 pt-2">
                    <select
                      value={dr.status}
                      onChange={(e) =>
                        setDrafts((prev) => ({ ...prev, [inc.id]: { ...dr, status: e.target.value } }))
                      }
                      className="cyber-input !w-44 !py-2"
                    >
                      {STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                    <input
                      value={dr.note}
                      onChange={(e) =>
                        setDrafts((prev) => ({ ...prev, [inc.id]: { ...dr, note: e.target.value } }))
                      }
                      placeholder="Add SOC triage note..."
                      className="cyber-input flex-1 !py-2"
                    />
                    <button
                      type="button"
                      disabled={busyId === inc.id}
                      onClick={() => updateIncident(inc)}
                      className="btn-primary !py-2"
                    >
                      Save
                    </button>
                    {inc.flagged && (
                      <button
                        type="button"
                        disabled={busyId === inc.id}
                        onClick={() => updateIncident(inc, { clearFlag: true })}
                        className="btn-secondary !py-2"
                      >
                        Clear Flag
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {tab === 'users' && (
        <div className="mt-5 space-y-3">
          {users.map((u) => (
            <div
              key={u.id}
              className="glass-card flex flex-wrap items-center justify-between gap-4 p-4 text-xs"
            >
              <div>
                <p className="text-sm font-semibold text-white">
                  {u.fullName} <span className="font-mono text-cyan-300">{u.usn}</span>
                </p>
                <p className="text-slate-400">
                  {u.email} â€¢ Reports: {u.reportCount} â€¢ Status:{' '}
                  <strong className={u.status === 'suspended' ? 'text-rose-300' : 'text-emerald-300'}>
                    {u.status}
                  </strong>
                </p>
                {u.flaggedReason && <p className="mt-1 text-amber-200">Flag: {u.flaggedReason}</p>}
              </div>
              {u.status === 'active' ? (
                <button
                  type="button"
                  disabled={busyId === u.id}
                  {!u.emailVerified && (<button type="button" onClick={() => verifyStudent(u.id)} className="btn-secondary !py-1 !px-2.5 text-xs">Verify Email</button>)} onClick={() => toggleUserStatus(u, 'suspended')}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-rose-400/40 bg-rose-500/15 px-3.5 py-2 text-rose-200 hover:bg-rose-500/25"
                >
                  <Ban className="h-3.5 w-3.5" /> Suspend
                </button>
              ) : (
                <button
                  type="button"
                  disabled={busyId === u.id}
                  onClick={() => toggleUserStatus(u, 'active')}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-3.5 py-2 text-emerald-200 hover:bg-emerald-500/25"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Reactivate
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {tab === 'audit' && (
        <div className="mt-5 space-y-2">
          {logs.map((l) => (
            <div key={l.id} className="glass-card flex flex-wrap justify-between gap-2 p-3.5 text-xs">
              <div>
                <span className="font-mono font-semibold text-violet-300">{l.action}</span>{' '}
                <span className="text-slate-400">by {l.actorEmail}</span>
                {l.details && <p className="mt-0.5 text-slate-300">{l.details}</p>}
              </div>
              <span className="font-mono text-slate-500">{new Date(l.createdAt).toLocaleString()}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}