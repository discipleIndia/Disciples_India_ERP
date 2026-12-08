import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Download, Search } from 'lucide-react';
import toast from 'react-hot-toast';
import { masterService } from '../services/masterService';
import { useMasterData } from '../hooks/useMasterData';
import { useDashboard } from '../context/DashboardContext';
import { Card, ErrorState, PageHeader, SkeletonRows } from '../components/common/UIPrimitives';
import { exportToCsv, todayLocal } from '../utils/helpers';

const BANDS = [
  { id: 'all', label: 'All results' },
  { id: 'notTaken', label: 'Test not taken' },
  { id: 'low', label: 'Below 40%' },
  { id: 'mid', label: '40% – 59%' },
  { id: 'good', label: '60% – 79%' },
  { id: 'top', label: '80% and above' },
];
const bandOf = (r) => {
  if (r.TestTaken !== 'Yes') return 'notTaken';
  const s = Number(r.ScorePercent);
  if (s < 40) return 'low';
  if (s < 60) return 'mid';
  if (s < 80) return 'good';
  return 'top';
};

const PAGE = 50;

/** Employability-test results of the candidates of the selected dashboard: analyse on screen and download with full details. */
export function ResultsPage() {
  const { programs } = useMasterData();
  const { activeDashboard, activeInfo } = useDashboard();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filters, setFilters] = useState({ fromDate: '', toDate: '', programCode: '', band: 'all', q: '' });
  const [page, setPage] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await masterService.getResultsReport({ fromDate: filters.fromDate, toDate: filters.toDate, programCode: filters.programCode });
      setRows(Array.isArray(res) ? res : []);
    } catch (err) {
      setError(err.message || 'Failed to load results');
    } finally {
      setLoading(false);
    }
  }, [filters.fromDate, filters.toDate, filters.programCode, activeDashboard]);

  useEffect(() => {
    load();
  }, [load]);

  const progOptions = useMemo(
    () => programs.filter((p) => activeDashboard === 'ALL' || !p.DashboardCode || p.DashboardCode === activeDashboard),
    [programs, activeDashboard]
  );

  const shown = useMemo(() => {
    const q = filters.q.trim().toLowerCase();
    return rows
      .filter((r) => (filters.band === 'all' || bandOf(r) === filters.band))
      .filter((r) => !q || [r.Name, r.CandidateID, r.Mobile, r.Email, r.College].some((v) => String(v || '').toLowerCase().includes(q)))
      .sort((a, b) => (Number(b.ScorePercent) || -1) - (Number(a.ScorePercent) || -1));
  }, [rows, filters.band, filters.q]);

  const stats = useMemo(() => {
    const taken = rows.filter((r) => r.TestTaken === 'Yes');
    const scores = taken.map((r) => Number(r.ScorePercent) || 0);
    const count = (id) => rows.filter((r) => bandOf(r) === id).length;
    const byProgram = {};
    rows.forEach((r) => {
      const k = r.Program || r.ProgramCode || '—';
      const o = (byProgram[k] = byProgram[k] || { program: k, registered: 0, taken: 0, sum: 0 });
      o.registered += 1;
      if (r.TestTaken === 'Yes') { o.taken += 1; o.sum += Number(r.ScorePercent) || 0; }
    });
    return {
      registered: rows.length,
      taken: taken.length,
      notTaken: rows.length - taken.length,
      avg: scores.length ? (scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(1) : '—',
      best: scores.length ? Math.max(...scores) : '—',
      bands: BANDS.slice(1).map((b) => ({ ...b, n: count(b.id) })),
      programs: Object.values(byProgram).sort((a, b) => b.registered - a.registered),
    };
  }, [rows]);

  const download = () => {
    if (!shown.length) return toast.error('No rows to download for this selection');
    exportToCsv(`employability_results_${activeDashboard}_${todayLocal()}.csv`, shown);
    toast.success(`Downloaded ${shown.length} candidate(s)`);
  };

  const setF = (patch) => {
    setPage(0);
    setFilters((f) => ({ ...f, ...patch }));
  };
  const input = 'rounded-lg border border-slate-300 px-3 py-2 text-xs';
  const pageRows = shown.slice(page * PAGE, page * PAGE + PAGE);
  const maxBand = Math.max(1, ...stats.bands.map((b) => b.n));

  return (
    <div className="space-y-5">
      <PageHeader
        title="Results"
        subtitle={`Employability Test results${activeInfo ? ` — ${activeInfo.DashboardName}` : ' — all dashboards'}. Filter, analyse and download with candidate details.`}
        actions={
          <button type="button" onClick={download} className="inline-flex items-center gap-1.5 rounded-lg bg-navy-700 px-4 py-2 text-xs font-semibold text-white hover:bg-navy-800">
            <Download className="h-4 w-4" /> Download Excel (CSV)
          </button>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {[
          ['Registered', stats.registered],
          ['Test completed', stats.taken],
          ['Test pending', stats.notTaken],
          ['Average score', stats.avg === '—' ? '—' : `${stats.avg}%`],
          ['Highest score', stats.best === '—' ? '—' : `${stats.best}%`],
        ].map(([label, value]) => (
          <div key={label} className="rounded-xl border border-slate-200 bg-white p-3.5">
            <div className="text-[11px] font-medium text-slate-500">{label}</div>
            <div className="mt-1 text-2xl font-bold text-navy-900">{value}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card title="Score bands">
          <div className="space-y-2 text-xs">
            {stats.bands.map((b) => (
              <button key={b.id} type="button" onClick={() => setF({ band: filters.band === b.id ? 'all' : b.id })} className="block w-full text-left">
                <div className="mb-0.5 flex justify-between"><span className={filters.band === b.id ? 'font-bold text-navy-800' : 'text-slate-700'}>{b.label}</span><span className="font-semibold">{b.n}</span></div>
                <div className="h-2 rounded-full bg-slate-100"><div className="h-2 rounded-full bg-navy-600" style={{ width: `${(b.n / maxBand) * 100}%` }} /></div>
              </button>
            ))}
          </div>
        </Card>
        <Card title="Program-wise">
          <div className="max-h-56 overflow-auto text-xs">
            <table className="w-full">
              <thead className="text-left text-slate-500"><tr><th className="py-1 pr-2">Program</th><th className="px-2">Reg.</th><th className="px-2">Tests</th><th className="px-2">Avg %</th></tr></thead>
              <tbody>
                {stats.programs.map((p) => (
                  <tr key={p.program} className="border-t border-slate-100">
                    <td className="py-1 pr-2 font-medium text-slate-800">{p.program}</td>
                    <td className="px-2">{p.registered}</td>
                    <td className="px-2">{p.taken}</td>
                    <td className="px-2">{p.taken ? (p.sum / p.taken).toFixed(1) : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>

      <Card title="Candidates">
        <div className="mb-3 flex flex-wrap items-end gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input value={filters.q} onChange={(e) => setF({ q: e.target.value })} placeholder="Search name, ID, mobile, college…" className={`${input} w-64 pl-8`} />
          </div>
          <select value={filters.programCode} onChange={(e) => setF({ programCode: e.target.value })} className={input}>
            <option value="">All courses</option>
            {progOptions.map((p) => <option key={p.ProgramCode} value={p.ProgramCode}>{p.Name}</option>)}
          </select>
          <select value={filters.band} onChange={(e) => setF({ band: e.target.value })} className={input}>
            {BANDS.map((b) => <option key={b.id} value={b.id}>{b.label}</option>)}
          </select>
          <label className="text-[11px] text-slate-500">From <input type="date" value={filters.fromDate} onChange={(e) => setF({ fromDate: e.target.value })} className={input} /></label>
          <label className="text-[11px] text-slate-500">To <input type="date" value={filters.toDate} onChange={(e) => setF({ toDate: e.target.value })} className={input} /></label>
        </div>

        {loading ? (
          <SkeletonRows rows={6} />
        ) : error ? (
          <ErrorState message={error} onRetry={load} />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-xs">
                <thead className="bg-slate-50 text-left text-slate-600">
                  <tr>
                    {['ID', 'Name', 'Mobile', 'Course', 'College', 'Counsellor', 'Score %', 'Comm.', 'Aware.', 'Interview', 'Aptitude', 'Slot', 'Status'].map((h) => <th key={h} className="px-2 py-2 font-semibold">{h}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {pageRows.map((r) => (
                    <tr key={r.CandidateID} className="border-t border-slate-100">
                      <td className="px-2 py-1.5 font-mono text-navy-700">{r.CandidateID}</td>
                      <td className="px-2 font-medium text-slate-900">{r.Name}</td>
                      <td className="px-2">{r.Mobile}</td>
                      <td className="px-2">{r.Program}</td>
                      <td className="px-2">{r.College}</td>
                      <td className="px-2">{r.Counsellor || '—'}</td>
                      <td className="px-2 font-bold">{r.TestTaken === 'Yes' ? r.ScorePercent : <span className="font-normal text-amber-600">Pending</span>}</td>
                      <td className="px-2">{r.Communication}</td>
                      <td className="px-2">{r.GeneralAwareness}</td>
                      <td className="px-2">{r.InterviewSkills}</td>
                      <td className="px-2">{r.Aptitude}</td>
                      <td className="px-2">{r.CounsellingSlot || '—'}</td>
                      <td className="px-2">{r.Status}</td>
                    </tr>
                  ))}
                  {pageRows.length === 0 && <tr><td colSpan={13} className="py-6 text-center text-slate-500">No candidates match.</td></tr>}
                </tbody>
              </table>
            </div>
            <div className="mt-3 flex items-center justify-between text-xs text-slate-600">
              <span>{shown.length} candidate(s)</span>
              <span className="flex items-center gap-2">
                <button type="button" disabled={page === 0} onClick={() => setPage((p) => p - 1)} className="rounded border border-slate-300 px-2.5 py-1 disabled:opacity-40">Prev</button>
                <span>Page {page + 1} / {Math.max(1, Math.ceil(shown.length / PAGE))}</span>
                <button type="button" disabled={(page + 1) * PAGE >= shown.length} onClick={() => setPage((p) => p + 1)} className="rounded border border-slate-300 px-2.5 py-1 disabled:opacity-40">Next</button>
              </span>
            </div>
          </>
        )}
      </Card>
    </div>
  );
}
