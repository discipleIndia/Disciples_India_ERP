import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { RefreshCw, Plus } from 'lucide-react';
import { masterService } from '../services/masterService';
import { useAuth } from '../context/AuthContext';
import { ErrorState, PageHeader } from '../components/common/UIPrimitives';
import { TodaysCounselling } from '../components/dashboard/TodaysCounselling';

// One group per sidebar step, same names as the menu. Everything is computed from the Google Sheets on the server.
const KPI_GROUPS = [
  { title: 'Enquiries', cards: [
    { key: 'totalEnquiries', label: 'Total Enquiries', tone: 'border-l-navy-700' },
    { key: 'newCandidates', label: 'New Enquiries (Last 7 Days)', tone: 'border-l-sky-500' },
  ] },
  { title: 'Employability Test', cards: [
    { key: 'testCompleted', label: 'Employability Test Completed', tone: 'border-l-emerald-500' },
    { key: 'testNotCompleted', label: 'Employability Test Pending', tone: 'border-l-amber-500' },
  ] },
  { title: 'Counselling', cards: [
    { key: 'counsellingCompleted', label: 'Counselling Completed', tone: 'border-l-emerald-600' },
    { key: 'counsellingPending', label: 'Counselling Pending', tone: 'border-l-amber-500' },
    { key: 'slotsBooked', label: 'Counselling Slots Booked', tone: 'border-l-indigo-500' },
  ] },
  { title: 'Follow-ups', cards: [
    { key: 'followUpsCompleted', label: 'Follow-ups Completed', tone: 'border-l-emerald-500' },
    { key: 'followUpsPending', label: 'Follow-ups Pending', tone: 'border-l-amber-500' },
  ] },
  { title: 'Application Fee', cards: [
    { key: 'appFeePaid', label: 'Application Fee Paid', tone: 'border-l-emerald-500' },
    { key: 'appFeePending', label: 'Application Fee Pending', tone: 'border-l-amber-500' },
  ] },
  { title: 'L1 & L2', cards: [
    { key: 'l1Cleared', label: 'L1 Cleared', tone: 'border-l-navy-600' },
    { key: 'l2Cleared', label: 'L2 Cleared', tone: 'border-l-navy-600' },
  ] },
  { title: 'Offer Letters', cards: [{ key: 'offersReleased', label: 'Offer Letters Released', tone: 'border-l-accent-500' }] },
  { title: 'Payments', cards: [
    { key: 'paymentsVerified', label: 'Payments Verified', tone: 'border-l-emerald-500' },
    { key: 'paymentsPending', label: 'Payments Pending', tone: 'border-l-amber-500' },
  ] },
  { title: 'Joining', cards: [{ key: 'joined', label: 'Joined', tone: 'border-l-sky-600' }] },
  { title: 'Training', cards: [
    { key: 'trainingOngoing', label: 'Training Ongoing', tone: 'border-l-indigo-500' },
    { key: 'trainingCompleted', label: 'Training Completed', tone: 'border-l-emerald-600' },
  ] },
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
          {Array.from({ length: 12 }).map((_, idx) => (
            <div key={idx} className="h-20 animate-pulse rounded-xl border border-slate-200 bg-white p-4" />
          ))}
        </div>
      )}

      {!loading && error && <ErrorState message={error} onRetry={load} />}

      {!loading && !error && data && (
        <>
          <TodaysCounselling today={data.today} />

          {KPI_GROUPS.map((g) => (
            <section key={g.title}>
              <h2 className="mb-2 text-xs font-bold tracking-wide text-slate-500 uppercase">{g.title}</h2>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {g.cards.map((item) => (
                  <div key={item.key} className={`rounded-xl border border-slate-200 border-l-4 ${item.tone} bg-white p-4 shadow-xs`}>
                    <div className="text-xs font-semibold text-slate-700">{item.label}</div>
                    <div className="mt-1 text-3xl font-bold text-navy-900">{data.kpis?.[item.key] ?? 0}</div>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </>
      )}
    </div>
  );
}
