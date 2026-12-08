import React, { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { MessageSquarePlus } from 'lucide-react';
import toast from 'react-hot-toast';
import { counsellingService } from '../services/counsellingService';
import { candidateService } from '../services/candidateService';
import { useMasterData } from '../hooks/useMasterData';
import { useAuth } from '../context/AuthContext';
import DeleteHistoryButton from '../components/common/DeleteHistoryButton';
import { Card, ErrorState, PageHeader, SkeletonRows, StatusBadge } from '../components/common/UIPrimitives';
import { COUNSELLING_OUTCOMES } from '../utils/constants';
import {
  formatDate,
  todayLocal,
} from '../utils/helpers';

export function CounsellingPage() {
  const [searchParams] = useSearchParams();
  const { activePrograms, counsellors } = useMasterData();
  const { user, can } = useAuth();

  const [records, setRecords] = useState([]);
  const [candidates, setCandidates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    CandidateID: searchParams.get('candidateId') || '',
    CounsellorID: user?.employeeId || '',
    Date: todayLocal(),
    InterestedProgram: '',
    RecommendedProgram: '',
    Expectations: '',
    FeeDiscussion: '',
    Remarks: '',
    Outcome: COUNSELLING_OUTCOMES[0],
  });

  const load = useCallback(async () => {
    // Skeleton is shown only on the first load; later refreshes (after saves) update in place
    setError(null);
    try {
      const [coun, cands] = await Promise.all([
        counsellingService.list(),
        candidateService.list({ page: 1, pageSize: 200 }),
      ]);
      setRecords(coun || []);
      setCandidates(cands?.items || []);
    } catch (err) {
      setError(err.message || 'Failed to load counselling records');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.CandidateID) return toast.error('Select a candidate');
    setSubmitting(true);
    try {
      await counsellingService.create(form);
      toast.success('Counselling record saved');
      setForm((f) => ({ ...f, Expectations: '', FeeDiscussion: '', Remarks: '' }));
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Counselling" subtitle="Assign counsellors, record fee discussions, expectations and outcomes" />

      {loading ? (
        <SkeletonRows rows={6} />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {can('counselling', 'C') && (
            <Card title="Record Counselling Session">
              <form onSubmit={handleSubmit} className="space-y-3 text-xs">
                <div>
                  <label className="mb-1 block font-medium">Candidate *</label>
                  <select
                    required
                    value={form.CandidateID}
                    onChange={(e) => {
                      const cand = candidates.find((c) => c.CandidateID === e.target.value);
                      setForm((f) => ({
                        ...f,
                        CandidateID: e.target.value,
                        InterestedProgram: cand?.ProgramCode || '',
                        RecommendedProgram: cand?.ProgramCode || '',
                      }));
                    }}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  >
                    <option value="">Select Candidate</option>
                    {candidates.map((c) => (
                      <option key={c.CandidateID} value={c.CandidateID}>
                        {c.CandidateID} — {c.Name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="mb-1 block font-medium">Counsellor</label>
                    <select
                      value={form.CounsellorID}
                      onChange={(e) => setForm((f) => ({ ...f, CounsellorID: e.target.value }))}
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
                    >
                      <option value="">Current User ({user?.name})</option>
                      {counsellors.map((c) => (
                        <option key={c.EmployeeID} value={c.EmployeeID}>{c.Name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block font-medium">Date *</label>
                    <input
                      type="date"
                      required
                      value={form.Date}
                      onChange={(e) => setForm((f) => ({ ...f, Date: e.target.value }))}
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block font-medium">Recommended Program</label>
                  <select
                    value={form.RecommendedProgram}
                    onChange={(e) => setForm((f) => ({ ...f, RecommendedProgram: e.target.value }))}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  >
                    <option value="">Select Program</option>
                    {activePrograms.map((p) => (
                      <option key={p.ProgramCode} value={p.ProgramCode}>{p.Name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block font-medium">Outcome *</label>
                  <select
                    value={form.Outcome}
                    onChange={(e) => setForm((f) => ({ ...f, Outcome: e.target.value }))}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  >
                    {COUNSELLING_OUTCOMES.map((o) => <option key={o} value={o}>{o}</option>)}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block font-medium">Candidate Expectations</label>
                  <textarea rows={2} value={form.Expectations} onChange={(e) => setForm((f) => ({ ...f, Expectations: e.target.value }))} className="w-full rounded-lg border border-slate-300 p-2 text-xs" />
                </div>
                <div>
                  <label className="mb-1 block font-medium">Fee Discussion</label>
                  <textarea rows={2} value={form.FeeDiscussion} onChange={(e) => setForm((f) => ({ ...f, FeeDiscussion: e.target.value }))} className="w-full rounded-lg border border-slate-300 p-2 text-xs" />
                </div>
                <div>
                  <label className="mb-1 block font-medium">Counsellor Remarks</label>
                  <textarea rows={2} value={form.Remarks} onChange={(e) => setForm((f) => ({ ...f, Remarks: e.target.value }))} className="w-full rounded-lg border border-slate-300 p-2 text-xs" />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-navy-700 py-2 text-xs font-semibold text-white hover:bg-navy-800"
                >
                  <MessageSquarePlus className="h-4 w-4" />
                  {submitting ? 'Saving...' : 'Save Counselling'}
                </button>
              </form>
            </Card>
          )}

          <div className={can('counselling', 'C') ? 'lg:col-span-2' : 'lg:col-span-3'}>
            <Card title="Counselling History">
              {records.length === 0 ? (
                <p className="text-xs text-slate-500">No counselling sessions recorded yet.</p>
              ) : (
                <div className="space-y-3">
                  {records.map((r) => (
                    <div key={r.CounsellingID} className="rounded-xl border border-slate-200 p-4 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <Link to={`/candidates/${r.CandidateID}`} className="font-mono font-bold text-navy-700 hover:underline">
                            {r.CandidateID}
                          </Link>
                          <span className="ml-2 text-slate-500">{formatDate(r.Date)} • Recommended: {r.RecommendedProgram || '—'}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <StatusBadge value={r.Outcome} />
                          <DeleteHistoryButton idField="CounsellingID" id={r.CounsellingID} label="counselling entry" onDone={load} />
                        </div>
                      </div>
                      <p className="mt-2 text-slate-700"><strong>Expectations:</strong> {r.Expectations || '—'}</p>
                      <p className="text-slate-700"><strong>Fee Discussion:</strong> {r.FeeDiscussion || '—'}</p>
                      <p className="text-slate-600"><strong>Remarks:</strong> {r.Remarks || '—'}</p>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
