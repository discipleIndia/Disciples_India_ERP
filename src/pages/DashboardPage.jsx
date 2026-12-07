import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { RefreshCw, Plus, ArrowRight, Activity, CalendarClock } from 'lucide-react';
import { masterService } from '../services/masterService';
import { useAuth } from '../context/AuthContext';
import { Card, ErrorState, PageHeader, SkeletonRows, StatusBadge } from '../components/common/UIPrimitives';
import { TodaysCounselling } from '../components/dashboard/TodaysCounselling';
import { DashboardCharts } from '../components/charts/DashboardCharts';
import { formatDate, formatDateTime } from '../utils/helpers';

const KPI_CONFIG = [
  { key: 'totalEnquiries', label: 'Total Enquiries', tone: 'border-l-navy-700' },
  { key: 'newCandidates', label: 'New Candidates (7d)', tone: 'border-l-sky-500' },
  { key: 'assessmentsPending', label: 'Assessments Pending', tone: 'border-l-amber-500' },
  { key: 'assessmentQualified', label: 'Assessment Qualified', tone: 'border-l-emerald-500' },
  { key: 'counsellingPending', label: 'Counselling Pending', tone: 'border-l-amber-500' },
  { key: 'followUpsDue', label: 'Follow-ups Due', tone: 'border-l-rose-500' },
  { key: 'l1Cleared', label: 'L1 Cleared', tone: 'border-l-navy-600' },
  { key: 'l2Cleared', label: 'L2 Cleared', tone: 'border-l-navy-600' },
  { key: 'offersReleased', label: 'Offers Released', tone: 'border-l-accent-500' },
  { key: 'paymentPending', label: 'Payment Pending', tone: 'border-l-amber-500' },
  { key: 'joined', label: 'Joined', tone: 'border-l-sky-600' },
  { key: 'trainingOngoing', label: 'Training Ongoing', tone: 'border-l-indigo-500' },
  { key: 'trainingCompleted', label: 'Training Completed', tone: 'border-l-emerald-600' },
  { key: 'deployed', label: 'Deployed', tone: 'border-l-emerald-700' },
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
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
            {Array.from({ length: 14 }).map((_, idx) => (
              <div key={idx} className="h-20 animate-pulse rounded-xl border border-slate-200 bg-white p-4" />
            ))}
          </div>
          <SkeletonRows rows={4} />
        </div>
      )}

      {!loading && error && <ErrorState message={error} onRetry={load} />}

      {!loading && !error && data && (
        <>
          {/* 14 KPI Cards (DASH-01) */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7">
            {KPI_CONFIG.map((item) => (
              <div
                key={item.key}
                className={`rounded-xl border border-slate-200 border-l-4 ${item.tone} bg-white p-3.5 shadow-xs`}
              >
                <div className="text-[11px] font-medium text-slate-500">{item.label}</div>
                <div className="mt-1 text-2xl font-bold text-navy-900">{data.kpis?.[item.key] ?? 0}</div>
              </div>
            ))}
          </div>

          <TodaysCounselling key={data?.generatedAt || 'tc'} />

          {/* 8 Charts (DASH-02) */}
          <DashboardCharts charts={data.charts} />

          {/* Recent Activity & Upcoming Follow-ups (DASH-03) */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <Card
              title="Recent Activity"
              subtitle="Latest candidate lifecycle updates"
              headerRight={
                <Link to="/candidates" className="inline-flex items-center gap-1 text-xs font-medium text-navy-700 hover:underline">
                  Directory <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              }
            >
              {!data.recentActivity?.length ? (
                <p className="py-6 text-center text-xs text-slate-400">No recent activity logged yet.</p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {data.recentActivity.map((log) => (
                    <div key={log.ActivityID} className="flex items-start gap-3 py-2.5">
                      <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-navy-50 text-navy-700">
                        <Activity className="h-3.5 w-3.5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-slate-900">{log.ActivityType}</span>
                          <span className="text-[11px] text-slate-400">{formatDateTime(log.DateTime)}</span>
                        </div>
                        <p className="text-xs text-slate-600">{log.Description}</p>
                        <div className="mt-0.5 flex items-center gap-2 text-[11px] text-slate-400">
                          {log.CandidateID && (
                            <Link to={`/candidates/${log.CandidateID}`} className="font-medium text-navy-600 hover:underline">
                              {log.CandidateID}
                            </Link>
                          )}
                          <span>By {log.UpdatedBy}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            <Card
              title="Upcoming & Due Follow-ups"
              subtitle="Pending candidate outreach actions"
              headerRight={
                <Link to="/follow-ups" className="inline-flex items-center gap-1 text-xs font-medium text-navy-700 hover:underline">
                  Manage <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              }
            >
              {!data.upcomingFollowUps?.length ? (
                <p className="py-6 text-center text-xs text-slate-400">No pending follow-ups.</p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {data.upcomingFollowUps.map((f) => (
                    <div key={f.FollowUpID} className="flex items-center justify-between gap-3 py-2.5">
                      <div className="flex items-start gap-3">
                        <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-amber-50 text-amber-600">
                          <CalendarClock className="h-3.5 w-3.5" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <Link to={`/candidates/${f.CandidateID}`} className="text-xs font-semibold text-navy-700 hover:underline">
                              {f.CandidateID}
                            </Link>
                            <span className="text-xs text-slate-500">({f.Type})</span>
                          </div>
                          <p className="text-xs text-slate-600">{f.Remarks || 'Scheduled follow-up'}</p>
                          <p className="text-[11px] text-slate-400">
                            {formatDate(f.Date)} at {f.Time}
                          </p>
                        </div>
                      </div>
                      <StatusBadge value={f.IsOverdue ? 'Missed' : f.Status} />
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
