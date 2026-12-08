import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { RefreshCw, Plus } from 'lucide-react';
import { masterService } from '../services/masterService';
import { useAuth } from '../context/AuthContext';
import { ErrorState, PageHeader } from '../components/common/UIPrimitives';
import { TodaysCounselling } from '../components/dashboard/TodaysCounselling';

// Only the numbers that matter day to day (everything is computed from the Candidates + Counselling sheets).
const KPI_CONFIG = [
  { key: 'totalEnquiries', label: 'Total Enquiries', hint: 'Registered students', tone: 'border-l-navy-700' },
  { key: 'newCandidates', label: 'New (last 7 days)', hint: 'Registered this week', tone: 'border-l-sky-500' },
  { key: 'testCompleted', label: 'Employability Test Completed', hint: 'Finished the free test', tone: 'border-l-emerald-500' },
  { key: 'testNotCompleted', label: 'Employability Test Not Completed', hint: 'Registered, test not done yet', tone: 'border-l-rose-500' },
  { key: 'slotsBooked', label: 'Counselling Slots Booked', hint: 'Student chose a date and time', tone: 'border-l-indigo-500' },
  { key: 'counsellingCompleted', label: 'Counselling Completed', hint: 'Counselling recorded', tone: 'border-l-emerald-600' },
  { key: 'counsellingPending', label: 'Counselling Pending', hint: 'Counselling not done yet', tone: 'border-l-amber-500' },
];

export function DashboardPage() {
  const { previewMode, can } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await masterService.getDashboardStats();
      setData(res);
    } catch (err) {
      setError(err.message || 'Unable to compute dashboard statistics.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Executive Dashboard"
        subtitle={
          previewMode
            ? 'Showing live computations from in-memory Preview Mode dataset'
            : 'All KPIs & charts computed live from Google Sheets'
        }
        actions={
          <>
            <button
              type="button"
              onClick={load}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            {can('enquiries', 'C') && (
              <Link
                to="/enquiries?mode=new"
                className="inline-flex items-center gap-1.5 rounded-lg bg-accent-500 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-accent-600"
              >
                <Plus className="h-4 w-4" />
                New Enquiry
              </Link>
            )}
          </>
        }
      />

      {loading && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 7 }).map((_, idx) => (
            <div key={idx} className="h-24 animate-pulse rounded-xl border border-slate-200 bg-white p-4" />
          ))}
        </div>
      )}

      {!loading && error && <ErrorState message={error} onRetry={load} />}

      {!loading && !error && data && (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {KPI_CONFIG.map((item) => (
              <div key={item.key} className={`rounded-xl border border-slate-200 border-l-4 ${item.tone} bg-white p-4 shadow-xs`}>
                <div className="text-xs font-semibold text-slate-700">{item.label}</div>
                <div className="mt-1 text-3xl font-bold text-navy-900">{data.kpis?.[item.key] ?? 0}</div>
                <div className="mt-0.5 text-[11px] text-slate-400">{item.hint}</div>
              </div>
            ))}
          </div>

          <TodaysCounselling today={data.today} />
        </>
      )}
    </div>
  );
}
