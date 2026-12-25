import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Activity, AlertTriangle, CheckCircle2, ClipboardList, Download, ExternalLink, RefreshCw, Search, ShieldCheck, UserCheck, UserX, Users } from 'lucide-react';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { apiRequest } from '../lib/api';

const STATUS_OPTIONS = ['All', 'Submitted', 'Under Review', 'Investigating', 'Resolved'];
const NEXT_STATUSES = ['Submitted', 'Under Review', 'Investigating', 'Resolved'];
const statusBadgeClass = (s) => s === 'Resolved' ? 'border-emerald-400/35 bg-emerald-500/15 text-emerald-300' : s === 'Investigating' ? 'border-violet-400/35 bg-violet-500/15 text-violet-300' : s === 'Under Review' ? 'border-amber-400/35 bg-amber-500/15 text-amber-300' : 'border-cyan-400/35 bg-cyan-500/15 text-cyan-300';

export default function AdminDashboardPage() {
  const [tab, setTab] = useState('overview');
  const [stats, setStats] = useState(null);
  const [incidents, setIncidents] = useState([]);
  const [users, setUsers] = useState([]);
  const [logs, setLogs] = useState([]);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [flaggedOnly, setFlaggedOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [toast, setToast] = useState(null);
  const [notesDraft, setNotesDraft] = useState({});

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const p = new URLSearchParams();
      if (query.trim()) p.set('q', query.trim());
      if (statusFilter !== 'All') p.set('status', statusFilter);
      if (flaggedOnly) p.set('flagged', 'true');
      const [s, i, u, l] = await Promise.all([apiRequest('/admin/stats'), apiRequest('/admin/incidents?' + p.toString()), apiRequest('/admin/users?q=' + encodeURIComponent(query.trim())), apiRequest('/admin/audit-logs')]);
      setStats(s); setIncidents(i.incidents || []); setUsers(u.users || []); setLogs(l.logs || []);
    } catch (e) { setToast({ type: 'error', message: e?.message || 'Failed to load SOC data.' }); }
    finally { setLoading(false); }
  }, [flaggedOnly, query, statusFilter]);

  useEffect(() => { loadAll(); }, [loadAll]);

  const runAction = async (id, fn, okMsg) => {
    setBusyId(id);
    try { await fn(); setToast({ type: 'success', message: okMsg }); await loadAll(); }
    catch (e) { setToast({ type: 'error', message: e?.message || 'Action failed.' }); }
    finally { setBusyId(null); }
  };

  const exportCsv = () => {
    const rows = [['Incident ID', 'Category', 'Status', 'Flagged', 'USN', 'Email', 'Created At'], ...incidents.map((i) => [i.incidentId, i.category, i.status, i.flagged ? 'YES' : 'NO', i.reporter?.usn || '', i.reporter?.email || '', i.createdAt])];
    const blob = new Blob([rows.map((r) => r.map((v) => '"' + String(v ?? '').replace(/"/g, '""') + '"').join(',')).join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = 'cybershield-incidents.csv'; a.click(); URL.revokeObjectURL(url);
  };

  const summary = stats?.summary || { totalStudents: 0, pendingReports: 0, flaggedReports: 0, resolvedReports: 0 };
  const kpis = useMemo(() => [
    { label: 'Total Students', value: summary.totalStudents, icon: Users, accent: 'text-cyan-300' },
    { label: 'Open Reports', value: summary.pendingReports, icon: ClipboardList, accent: 'text-amber-300' },
    { label: 'Flagged Reports', value: summary.flaggedReports, icon: AlertTriangle, accent: 'text-rose-300' },
    { label: 'Resolved', value: summary.resolvedReports, icon: CheckCircle2, accent: 'text-emerald-300' },
  ], [summary]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-400/35 bg-violet-500/15 px-3 py-1 font-mono text-xs text-violet-200"><ShieldCheck className="h-3.5 w-3.5" /> DSCE Campus SOC</span>
          <h1 className="mt-2 font-display text-3xl font-bold text-white">Admin SOC Console</h1>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={exportCsv} className="btn-secondary !py-2 !px-3.5 text-xs"><Download className="h-4 w-4" /> Export CSV</button>
          <button type="button" onClick={loadAll} disabled={loading} className="btn-primary !py-2 !px-3.5 text-xs"><RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> Refresh</button>
        </div>
      </div>
      {toast && <div className={`mt-4 flex items-center justify-between rounded-xl border px-4 py-3 text-sm ${toast.type === 'error' ? 'border-rose-400/40 bg-rose-500/15 text-rose-200' : 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'}`}><span>{toast.message}</span><button type="button" onClick={() => setToast(null)} className="text-xs underline">Dismiss</button></div>}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{kpis.map(({ label, value, icon: Icon, accent }) => <div key={label} className="glass-card p-5"><div className="flex items-center justify-between"><span className="text-xs uppercase tracking-wider text-slate-400">{label}</span><Icon className={`h-5 w-5 ${accent}`} /></div><p className="mt-2 font-mono text-3xl font-bold text-white">{value}</p></div>)}</div>
      <div className="mt-6 flex flex-wrap gap-2 border-b border-slate-800 pb-3">{[['overview', 'Overview'], ['incidents', `Incidents (${incidents.length})`], ['students', `Students (${users.length})`], ['audit', `Audit Logs (${logs.length})`]].map(([id, label]) => <button key={id} type="button" onClick={() => setTab(id)} className={`rounded-xl px-4 py-2 text-sm font-medium ${tab === id ? 'bg-cyan-500/20 text-cyan-200 ring-1 ring-cyan-400/40' : 'text-slate-400 hover:bg-slate-900 hover:text-white'}`}>{label}</button>)}</div>
      {tab === 'overview' && <div className="mt-6 grid gap-6 lg:grid-cols-2"><div className="glass-card p-5"><h2 className="font-display text-base font-semibold text-white">14-Day Report Trend</h2><div className="mt-4 h-64"><ResponsiveContainer width="100%" height="100%"><AreaChart data={stats?.trend || []}><CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" /><XAxis dataKey="date" stroke="#94a3b8" fontSize={12} /><YAxis stroke="#94a3b8" fontSize={12} allowDecimals={false} /><Tooltip contentStyle={{ backgroundColor: '#0b1224', borderColor: '#334155' }} /><Area type="monotone" dataKey="reports" stroke="#22d3ee" fill="rgba(34,211,238,0.2)" /></AreaChart></ResponsiveContainer></div></div><div className="glass-card p-5"><h2 className="font-display text-base font-semibold text-white">Reports by Category</h2><div className="mt-4 h-64"><ResponsiveContainer width="100%" height="100%"><BarChart data={stats?.byCategory || []}><CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" /><XAxis dataKey="name" stroke="#94a3b8" fontSize={11} interval={0} angle={-18} textAnchor="end" height={60} /><YAxis stroke="#94a3b8" fontSize={12} allowDecimals={false} /><Tooltip contentStyle={{ backgroundColor: '#0b1224', borderColor: '#334155' }} /><Bar dataKey="count" fill="#8b5cf6" radius={[6, 6, 0, 0]} /></BarChart></ResponsiveContainer></div></div></div>}
      {tab === 'incidents' && <div className="mt-6 space-y-4"><div className="glass-card flex flex-wrap items-center gap-3 p-4"><div className="relative min-w-[220px] flex-1"><Search className="absolute left-3 top-3 h-4 w-4 text-slate-500" /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search ID, USN, email, category..." className="cyber-input pl-9 !py-2" /></div><select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="cyber-input !w-auto !py-2">{STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}</select><label className="inline-flex items-center gap-2 text-xs text-slate-300"><input type="checkbox" checked={flaggedOnly} onChange={(e) => setFlaggedOnly(e.target.checked)} />Flagged only</label></div>{incidents.map((inc) => <div key={inc.id} className="glass-card space-y-3 p-5"><div className="flex flex-wrap items-center justify-between gap-2"><div className="flex flex-wrap items-center gap-2"><span className="font-mono text-sm font-bold text-cyan-300">{inc.incidentId}</span><span className={`rounded-full border px-2.5 py-0.5 text-xs ${statusBadgeClass(inc.status)}`}>{inc.status}</span>{inc.flagged && <span className="rounded-full border border-rose-400/40 bg-rose-500/15 px-2.5 py-0.5 text-xs text-rose-200">Flagged</span>}</div><span className="text-xs text-slate-400">{inc.reporter?.usn || 'N/A'} · {inc.reporter?.email || 'N/A'}</span></div><p className="text-sm text-slate-200">{inc.description}</p><div className="flex flex-wrap items-center gap-2"><select value={inc.status} disabled={busyId === inc.id} onChange={(e) => runAction(inc.id, () => apiRequest('/admin/incidents/' + inc.id, { method: 'PATCH', body: { status: e.target.value } }), 'Incident updated.')} className="cyber-input !w-auto !py-1.5 text-xs">{NEXT_STATUSES.map((st) => <option key={st} value={st}>{st}</option>)}</select><input value={notesDraft[inc.id] || ''} onChange={(e) => setNotesDraft((p) => ({ ...p, [inc.id]: e.target.value }))} placeholder="Add SOC note..." className="cyber-input !w-64 !py-1.5 text-xs" /><button type="button" disabled={busyId === inc.id || !(notesDraft[inc.id] || '').trim()} onClick={() => { const note = notesDraft[inc.id].trim(); setNotesDraft((p) => ({ ...p, [inc.id]: '' })); runAction(inc.id, () => apiRequest('/admin/incidents/' + inc.id, { method: 'PATCH', body: { note } }), 'Note saved.'); }} className="btn-secondary !py-1.5 !px-3 text-xs">Save Note</button>{inc.flagged && <button type="button" disabled={busyId === inc.id} onClick={() => runAction(inc.id, () => apiRequest('/admin/incidents/' + inc.id, { method: 'PATCH', body: { clearFlag: true } }), 'Flag cleared.')} className="rounded-xl border border-amber-400/40 bg-amber-500/15 px-3 py-1.5 text-xs text-amber-200">Clear Flag</button>}{inc.hasAttachment && <a href={`/api/incidents/${inc.id}/attachment`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs text-cyan-300 hover:underline">Attachment <ExternalLink className="h-3.5 w-3.5" /></a>}</div></div>)}</div>}
      {tab === 'students' && <div className="mt-6 space-y-3">{users.map((u) => <div key={u.id} className="glass-card flex flex-wrap items-center justify-between gap-4 p-4"><div><div className="flex flex-wrap items-center gap-2"><span className="font-semibold text-white">{u.fullName}</span><span className="font-mono text-xs text-cyan-300">{u.usn || 'NO-USN'}</span><span className={`rounded-full border px-2 py-0.5 text-[11px] ${u.emailVerified ? 'border-emerald-400/35 bg-emerald-500/15 text-emerald-300' : 'border-amber-400/35 bg-amber-500/15 text-amber-300'}`}>{u.emailVerified ? 'Verified' : 'Unverified'}</span></div><p className="text-xs text-slate-400">{u.email} · Status: <span className="text-slate-200">{u.status}</span> · Reports: {u.reportCount ?? 0}</p></div><div className="flex flex-wrap items-center gap-2">{!u.emailVerified && <button type="button" disabled={busyId === u.id} onClick={() => runAction(u.id, () => apiRequest('/admin/users/' + u.id + '/verify', { method: 'PATCH' }), `Email verified for ${u.email}.`)} className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-400/40 bg-cyan-500/15 px-3 py-2 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/25 disabled:opacity-50"><UserCheck className="h-3.5 w-3.5" /> Verify Email</button>}{u.status === 'suspended' ? <button type="button" disabled={busyId === u.id} onClick={() => runAction(u.id, () => apiRequest('/admin/users/' + u.id + '/status', { method: 'PATCH', body: { status: 'active', clearFlag: true, reason: 'Reactivated by SOC admin.' } }), `${u.email} reactivated.`)} className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-3 py-2 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/25 disabled:opacity-50"><Activity className="h-3.5 w-3.5" /> Reactivate</button> : <button type="button" disabled={busyId === u.id} onClick={() => runAction(u.id, () => apiRequest('/admin/users/' + u.id + '/status', { method: 'PATCH', body: { status: 'suspended', reason: 'Suspended by SOC admin.' } }), `${u.email} suspended.`)} className="inline-flex items-center gap-1.5 rounded-xl border border-rose-400/40 bg-rose-500/15 px-3 py-2 text-xs font-semibold text-rose-200 hover:bg-rose-500/25 disabled:opacity-50"><UserX className="h-3.5 w-3.5" /> Suspend</button>}</div></div>)}</div>}
      {tab === 'audit' && <div className="mt-6 space-y-2">{logs.map((l) => <div key={l.id} className="glass-card flex flex-wrap justify-between gap-2 p-3.5 text-xs"><div><span className="font-mono font-semibold text-cyan-300">{l.action}</span> <span className="text-slate-300">{l.details}</span></div><span className="text-slate-500">{l.actorEmail} · {new Date(l.createdAt).toLocaleString()}</span></div>)}</div>}
    </div>
  );
}