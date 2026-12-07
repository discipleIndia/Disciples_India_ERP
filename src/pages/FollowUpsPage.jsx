import React, { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CalendarPlus, Check } from 'lucide-react';
import toast from 'react-hot-toast';
import { followUpService } from '../services/followUpService';
import { candidateService } from '../services/candidateService';
import { useMasterData } from '../hooks/useMasterData';
import { useAuth } from '../context/AuthContext';
import { Card, ErrorState, PageHeader, SkeletonRows, StatusBadge } from '../components/common/UIPrimitives';
import { FOLLOWUP_STATUSES, FOLLOWUP_TYPES } from '../utils/constants';
import {
  formatDate,
  todayLocal,
} from '../utils/helpers';

export function FollowUpsPage() {
  const [searchParams] = useSearchParams();
  const { activeEmployees } = useMasterData();
  const { user, can } = useAuth();

  const [bucket, setBucket] = useState('all'); // all | today | upcoming | overdue | completed
  const [followUps, setFollowUps] = useState([]);
  const [candidates, setCandidates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [form, setForm] = useState({
    CandidateID: searchParams.get('candidateId') || '',
    AssignedTo: user?.employeeId || '',
    Date: todayLocal(),
    Time: '11:00',
    Type: FOLLOWUP_TYPES[0],
    Remarks: '',
  });

  const [outcomeModal, setOutcomeModal] = useState(null);

  const load = useCallback(async () => {
    // Skeleton is shown only on the first load; later refreshes (after saves) update in place
    setError(null);
    try {
      const [fups, cands] = await Promise.all([
        followUpService.list(),
        candidateService.list({ page: 1, pageSize: 200 }),
      ]);
      setFollowUps(fups || []);
      setCandidates(cands?.items || []);
    } catch (err) {
      setError(err.message || 'Failed to load follow-ups');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const today = todayLocal();
  const filtered = followUps.filter((f) => {
    if (bucket === 'today') return f.Status === 'Pending' && f.Date === today;
    if (bucket === 'upcoming') return f.Status === 'Pending' && f.Date > today;
    if (bucket === 'overdue') return f.Status === 'Pending' && f.Date < today;
    if (bucket === 'completed') return f.Status === 'Completed';
    return true;
  });

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.CandidateID) return toast.error('Select a candidate');
    try {
      await followUpService.create(form);
      toast.success('Follow-up scheduled');
      setForm((f) => ({ ...f, Remarks: '' }));
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleUpdateOutcome = async (e) => {
    e.preventDefault();
    if (!outcomeModal) return;
    try {
      await followUpService.update(outcomeModal);
      toast.success('Follow-up updated');
      setOutcomeModal(null);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Follow-ups" subtitle="Daily outreach tracking — Today, Upcoming, Overdue and Completed" />

      <div className="flex flex-wrap gap-2">
        {[
          { id: 'all', label: `All (${followUps.length})` },
          { id: 'today', label: `Today (${followUps.filter((f) => f.Status === 'Pending' && f.Date === today).length})` },
          { id: 'upcoming', label: `Upcoming (${followUps.filter((f) => f.Status === 'Pending' && f.Date > today).length})` },
          { id: 'overdue', label: `Overdue (${followUps.filter((f) => f.Status === 'Pending' && f.Date < today).length})` },
          { id: 'completed', label: `Completed (${followUps.filter((f) => f.Status === 'Completed').length})` },
        ].map((b) => (
          <button
            key={b.id}
            type="button"
            onClick={() => setBucket(b.id)}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
              bucket === b.id ? 'bg-navy-700 text-white' : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            {b.label}
          </button>
        ))}
      </div>

      {loading ? (
        <SkeletonRows rows={6} />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {can('followUps', 'C') && (
            <Card title="Schedule Follow-up">
              <form onSubmit={handleCreate} className="space-y-3 text-xs">
                <div>
                  <label className="mb-1 block font-medium">Candidate *</label>
                  <select
                    required
                    value={form.CandidateID}
                    onChange={(e) => setForm((f) => ({ ...f, CandidateID: e.target.value }))}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  >
                    <option value="">Select Candidate</option>
                    {candidates.map((c) => (
                      <option key={c.CandidateID} value={c.CandidateID}>{c.CandidateID} — {c.Name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-medium">Assigned Employee</label>
                  <select
                    value={form.AssignedTo}
                    onChange={(e) => setForm((f) => ({ ...f, AssignedTo: e.target.value }))}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  >
                    <option value="">Current User ({user?.name})</option>
                    {activeEmployees.map((emp) => (
                      <option key={emp.EmployeeID} value={emp.EmployeeID}>{emp.Name} ({emp.Role})</option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="mb-1 block font-medium">Date *</label>
                    <input type="date" required value={form.Date} onChange={(e) => setForm((f) => ({ ...f, Date: e.target.value }))} className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs" />
                  </div>
                  <div>
                    <label className="mb-1 block font-medium">Time *</label>
                    <input type="time" required value={form.Time} onChange={(e) => setForm((f) => ({ ...f, Time: e.target.value }))} className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs" />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block font-medium">Mode *</label>
                  <select value={form.Type} onChange={(e) => setForm((f) => ({ ...f, Type: e.target.value }))} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
                    {FOLLOWUP_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-medium">Remarks</label>
                  <textarea rows={2} value={form.Remarks} onChange={(e) => setForm((f) => ({ ...f, Remarks: e.target.value }))} className="w-full rounded-lg border border-slate-300 p-2 text-xs" />
                </div>
                <button type="submit" className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-navy-700 py-2 text-xs font-semibold text-white hover:bg-navy-800">
                  <CalendarPlus className="h-4 w-4" /> Schedule Follow-up
                </button>
              </form>
            </Card>
          )}

          <div className={can('followUps', 'C') ? 'lg:col-span-2' : 'lg:col-span-3'}>
            <Card title="Follow-up Queue">
              {filtered.length === 0 ? (
                <p className="text-xs text-slate-500">No follow-ups in this view.</p>
              ) : (
                <div className="space-y-2.5">
                  {filtered.map((f) => {
                    const overdue = f.Status === 'Pending' && f.Date < today;
                    return (
                      <div key={f.FollowUpID} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-3.5 text-xs">
                        <div>
                          <div className="flex items-center gap-2">
                            <Link to={`/candidates/${f.CandidateID}`} className="font-mono font-bold text-navy-700 hover:underline">
                              {f.CandidateID}
                            </Link>
                            <span className="font-semibold text-slate-800">{f.Type}</span>
                            <span className="text-slate-500">{formatDate(f.Date)} {f.Time}</span>
                            {overdue && <span className="rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold text-rose-700">OVERDUE</span>}
                          </div>
                          <p className="mt-1 text-slate-600">{f.Remarks || '—'} {f.Outcome ? `• Outcome: ${f.Outcome}` : ''}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <StatusBadge value={f.Status} />
                          {can('followUps', 'E') && f.Status !== 'Completed' && (
                            <button
                              type="button"
                              onClick={() =>
                                setOutcomeModal({
                                  FollowUpID: f.FollowUpID,
                                  Status: 'Completed',
                                  Outcome: '',
                                  NextDate: '',
                                  NextTime: '11:00',
                                  createNext: false,
                                })
                              }
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1 font-medium hover:bg-slate-50"
                            >
                              <Check className="h-3.5 w-3.5 text-emerald-600" /> Update
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </Card>
          </div>
        </div>
      )}

      {outcomeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form onSubmit={handleUpdateOutcome} className="w-full max-w-md space-y-3 rounded-xl bg-white p-6 text-xs shadow-xl">
            <h3 className="text-base font-bold text-navy-900">Update Follow-up Outcome</h3>
            <div>
              <label className="mb-1 block font-medium">Status</label>
              <select
                value={outcomeModal.Status}
                onChange={(e) => setOutcomeModal((m) => ({ ...m, Status: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                {FOLLOWUP_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1 block font-medium">Outcome / Notes *</label>
              <textarea
                required
                rows={2}
                value={outcomeModal.Outcome}
                onChange={(e) => setOutcomeModal((m) => ({ ...m, Outcome: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 p-2 text-sm"
              />
            </div>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={outcomeModal.createNext}
                onChange={(e) => setOutcomeModal((m) => ({ ...m, createNext: e.target.checked }))}
              />
              <span>Schedule next follow-up automatically</span>
            </label>
            {outcomeModal.createNext && (
              <div className="grid grid-cols-2 gap-2">
                <input type="date" required value={outcomeModal.NextDate} onChange={(e) => setOutcomeModal((m) => ({ ...m, NextDate: e.target.value }))} className="rounded-lg border px-2 py-1.5" />
                <input type="time" value={outcomeModal.NextTime} onChange={(e) => setOutcomeModal((m) => ({ ...m, NextTime: e.target.value }))} className="rounded-lg border px-2 py-1.5" />
              </div>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setOutcomeModal(null)} className="rounded-lg border px-3 py-1.5">Cancel</button>
              <button type="submit" className="rounded-lg bg-navy-700 px-4 py-1.5 font-semibold text-white">Save Outcome</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
