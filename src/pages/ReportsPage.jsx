import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Download, Printer, ShieldCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import { masterService } from '../services/masterService';
import { useMasterData } from '../hooks/useMasterData';
import { DataTable } from '../components/tables/DataTable';
import { Card, ErrorState, PageHeader, SkeletonRows } from '../components/common/UIPrimitives';
import { OVERALL_STATUSES, TRAINING_STATUSES, DEPLOYMENT_STATUSES } from '../utils/constants';
import {
  exportToCsv,
  todayLocal,
} from '../utils/helpers';

const DOWNLOADS = [
  { id: 'candidates', label: 'Candidates' },
  { id: 'l1', label: 'L1 report' },
  { id: 'l2', label: 'L2 report' },
  { id: 'offers', label: 'Offer letters' },
  { id: 'payments', label: 'Payments' },
  { id: 'overall', label: 'Overall (all stages)' },
];

const REPORT_TYPES = [
  { id: 'candidates', label: 'Candidates (confidential fields removed)' },
  { id: 'l1', label: 'L1 Report' },
  { id: 'l2', label: 'L2 Report' },
  { id: 'offers', label: 'Offer Letters Report' },
  { id: 'payments', label: 'Payments Report' },
  { id: 'overall', label: 'Overall Funnel Report' },
  { id: 'daily-enquiry', label: 'Daily Enquiry Report' },
  { id: 'monthly-enquiry', label: 'Monthly Enquiry Report' },
  { id: 'program-wise', label: 'Program-wise Report' },
  { id: 'bank-wise', label: 'Bank-wise Report' },
  { id: 'counsellor-wise', label: 'Counsellor-wise Report' },
  { id: 'assessment-pass-fail', label: 'Employability Test Pass / Fail Report' },
  { id: 'l1-l2-selection', label: 'L1 / L2 Selection Report' },
  { id: 'offer-released', label: 'Offer Released Report' },
  { id: 'payment-pending', label: 'Payment Verification Report' },
  { id: 'joining', label: 'Joining Report' },
  { id: 'training-progress', label: 'Training Progress Report' },
  { id: 'four-month-completion', label: 'Four-Month Completion Report' },
  { id: 'deployment', label: 'Deployment Report' },
];

export function ReportsPage() {
  const { programs, banks } = useMasterData();
  const [dashboards, setDashboards] = useState([]);
  useEffect(() => { masterService.getDashboards().then((d) => setDashboards(d || [])).catch(() => {}); }, []);
  const [dash, setDash] = useState('');
  const [summary, setSummary] = useState(null);
  const [dlBusy, setDlBusy] = useState('');
  const [reportType, setReportType] = useState('overall');
  const [filters, setFilters] = useState({
    fromDate: '',
    toDate: '',
    programCode: '',
    bankId: '',
    status: '',
  });

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let alive = true;
    masterService
      .getReportSummary({ dashboardCode: dash, fromDate: filters.fromDate, toDate: filters.toDate })
      .then((r) => alive && setSummary(r))
      .catch(() => alive && setSummary(null));
    return () => { alive = false; };
  }, [dash, filters.fromDate, filters.toDate]);

  const download = async (id, label) => {
    setDlBusy(id);
    try {
      const res = await masterService.getReports({ reportType: id, dashboardCode: dash, fromDate: filters.fromDate, toDate: filters.toDate, download: true });
      if (!Array.isArray(res) || !res.length) return toast.error(`No ${label} rows for this selection`);
      exportToCsv(`htd_${id}_${dash || 'all'}_${todayLocal()}.csv`, res);
      toast.success(`${label} downloaded (${res.length} rows)`);
    } catch (err) {
      toast.error(err.message || 'Download failed');
    } finally {
      setDlBusy('');
    }
  };

  const loadReport = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await masterService.getReports({ reportType, dashboardCode: dash, ...filters });
      if (reportType === 'l1-l2-selection' && res && !Array.isArray(res)) {
        const merged = [
          ...(res.l1 || []).map((x) => ({ Round: 'L1', ...x })),
          ...(res.l2 || []).map((x) => ({ Round: 'L2', ...x })),
        ];
        setRows(merged);
      } else {
        setRows(Array.isArray(res) ? res : []);
      }
    } catch (err) {
      setError(err.message || 'Failed to generate report');
    } finally {
      setLoading(false);
    }
  }, [reportType, filters, dash]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  const columns = useMemo(() => {
    if (!rows.length) return [];
    const keys = Object.keys(rows[0]).filter((k) => !k.startsWith('_')).slice(0, 9);
    return keys.map((k) => ({
      accessorKey: k,
      header: k,
      cell: ({ row }) => {
        const v = row.original[k];
        return <span className="text-xs">{v === null || v === undefined || v === '' ? '—' : String(v)}</span>;
      },
    }));
  }, [rows]);

  const handleExport = () => {
    if (!rows.length) return toast.error('No rows to export');
    exportToCsv(`htd_${reportType}_${todayLocal()}.csv`, rows);
    toast.success('CSV exported');
  };

  const allStatuses = Array.from(new Set([...OVERALL_STATUSES, ...TRAINING_STATUSES, ...DEPLOYMENT_STATUSES]));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reports & Analytics"
        subtitle="Clear, confidential candidate data per dashboard: L1, L2, offers, payments and overall"
        actions={
          <div className="no-print flex gap-2">
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Download className="h-3.5 w-3.5" /> Export CSV
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-navy-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-navy-800"
            >
              <Printer className="h-3.5 w-3.5" /> Print Report
            </button>
          </div>
        }
      />

      <Card title="Funnel summary" className="no-print">
        <div className="mb-3 flex flex-wrap items-center gap-2 text-xs">
          <label className="font-medium text-slate-700">Dashboard</label>
          <select value={dash} onChange={(e) => setDash(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold">
            <option value="">All dashboards</option>
            {(dashboards || []).map((d) => <option key={d.DashboardCode} value={d.DashboardCode}>{d.DashboardName}</option>)}
          </select>
          <span className="ml-auto inline-flex items-center gap-1 text-[11px] text-slate-500">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" /> Aadhaar, PAN and document links are never included in downloads. Every download is logged.
          </span>
        </div>
        {summary ? (
          <>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {[
                ['Candidates', summary.total.candidates],
                ['Free test done', summary.total.testsDone],
                ['L1 completed', summary.total.l1Completed],
                ['L2 completed', summary.total.l2Completed],
                ['Offer letters', summary.total.offerLetters],
                ['Payments done', summary.total.paymentsDone],
              ].map(([label, value]) => (
                <div key={label} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <div className="text-[11px] font-medium uppercase text-slate-500">{label}</div>
                  <div className="mt-1 text-2xl font-bold text-navy-800">{value}</div>
                </div>
              ))}
            </div>
            <div className="mt-2 text-[11px] text-slate-500">
              L1 selected: {summary.total.l1Selected} · L2 selected: {summary.total.l2Selected} · Amount collected: ₹{Number(summary.total.amountCollected || 0).toLocaleString('en-IN')}
            </div>
            {!dash && summary.byDashboard.length > 0 && (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-[11px] uppercase text-slate-500">
                      {['Dashboard', 'Candidates', 'Test done', 'L1 done', 'L2 done', 'Offers', 'Payments'].map((h) => <th key={h} className="px-2 py-1.5">{h}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {summary.byDashboard.map((g) => (
                      <tr key={g.DashboardCode} className="border-b border-slate-100">
                        <td className="px-2 py-1.5 font-medium text-slate-800">{g.DashboardName}</td>
                        <td className="px-2 py-1.5">{g.candidates}</td>
                        <td className="px-2 py-1.5">{g.testsDone}</td>
                        <td className="px-2 py-1.5">{g.l1Completed}</td>
                        <td className="px-2 py-1.5">{g.l2Completed}</td>
                        <td className="px-2 py-1.5">{g.offerLetters}</td>
                        <td className="px-2 py-1.5">{g.paymentsDone}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        ) : (
          <SkeletonRows rows={2} />
        )}
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
          <span className="text-xs font-semibold text-slate-700">Download ({dash ? (dashboards || []).find((d) => d.DashboardCode === dash)?.DashboardName : 'all dashboards'}):</span>
          {DOWNLOADS.map((d) => (
            <button
              key={d.id}
              type="button"
              disabled={!!dlBusy}
              onClick={() => download(d.id, d.label)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              <Download className="h-3.5 w-3.5" /> {dlBusy === d.id ? 'Preparing…' : d.label}
            </button>
          ))}
        </div>
      </Card>

      <Card className="no-print">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6">
          <div className="lg:col-span-2">
            <label className="mb-1 block text-xs font-medium text-slate-700">Report Type</label>
            <select
              value={reportType}
              onChange={(e) => setReportType(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold"
            >
              {REPORT_TYPES.map((r) => (
                <option key={r.id} value={r.id}>{r.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">From Date</label>
            <input type="date" value={filters.fromDate} onChange={(e) => setFilters((f) => ({ ...f, fromDate: e.target.value }))} className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">To Date</label>
            <input type="date" value={filters.toDate} onChange={(e) => setFilters((f) => ({ ...f, toDate: e.target.value }))} className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Program</label>
            <select value={filters.programCode} onChange={(e) => setFilters((f) => ({ ...f, programCode: e.target.value }))} className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs">
              <option value="">All Programs</option>
              {programs.map((p) => <option key={p.ProgramCode} value={p.ProgramCode}>{p.Name}</option>)}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Bank / Status</label>
            <div className="flex gap-1.5">
              <select value={filters.bankId} onChange={(e) => setFilters((f) => ({ ...f, bankId: e.target.value }))} className="w-1/2 rounded-lg border border-slate-300 px-2 py-2 text-xs">
                <option value="">All Banks</option>
                {banks.map((b) => <option key={b.BankID} value={b.BankID}>{b.BankName}</option>)}
              </select>
              <select value={filters.status} onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))} className="w-1/2 rounded-lg border border-slate-300 px-2 py-2 text-xs">
                <option value="">Any Status</option>
                {allStatuses.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          </div>
        </div>
      </Card>

      {loading ? (
        <SkeletonRows rows={6} />
      ) : error ? (
        <ErrorState message={error} onRetry={loadReport} />
      ) : (
        <DataTable
          data={rows}
          columns={columns}
          initialPageSize={20}
          emptyTitle="No report rows match filters"
          emptyDescription="Adjust date range, program, bank or status filters."
        />
      )}
    </div>
  );
}
