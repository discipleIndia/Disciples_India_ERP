import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Briefcase } from 'lucide-react';
import toast from 'react-hot-toast';
import { masterService } from '../services/masterService';
import { candidateService } from '../services/candidateService';
import { useMasterData } from '../hooks/useMasterData';
import { useAuth } from '../context/AuthContext';
import { Card, ErrorState, PageHeader, SkeletonRows, StatusBadge } from '../components/common/UIPrimitives';
import { JOINING_STATUSES } from '../utils/constants';
import {
  formatDate,
  todayLocal,
} from '../utils/helpers';

export function JoiningPage() {
  const { activePrograms, activeBanks, trainers } = useMasterData();
  const { can } = useAuth();
  const [records, setRecords] = useState([]);
  const [candidates, setCandidates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [form, setForm] = useState({
    CandidateID: '',
    JoiningDate: todayLocal(),
    Status: 'Joined',
    ProgramCode: '',
    TrainerID: '',
    Batch: '',
    BankID: '',
    DocumentsVerified: true,
    Remarks: '',
  });

  const load = useCallback(async () => {
    // Skeleton is shown only on the first load; later refreshes (after saves) update in place
    setError(null);
    try {
      const [joins, cands] = await Promise.all([
        masterService.getJoining(),
        candidateService.list({ page: 1, pageSize: 200 }),
      ]);
      setRecords(joins || []);
      setCandidates(cands?.items || []);
    } catch (err) {
      setError(err.message || 'Failed to load joining records');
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
    try {
      await masterService.updateJoining(form);
      toast.success('Joining details saved');
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Candidate Joining" subtitle="Assign batch, trainer, bank partner and verify onboarding documents" />

      {loading ? (
        <SkeletonRows rows={5} />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {can('joining', 'C') && (
            <Card title="Record / Update Joining">
              <form onSubmit={handleSubmit} className="space-y-3 text-xs">
                <div>
                  <label className="mb-1 block font-medium">Candidate *</label>
                  <select
                    required
                    value={form.CandidateID}
                    onChange={(e) => {
                      const c = candidates.find((x) => x.CandidateID === e.target.value);
                      setForm((f) => ({
                        ...f,
                        CandidateID: e.target.value,
                        ProgramCode: c?.ProgramCode || f.ProgramCode,
                        BankID: c?.BankID || f.BankID,
                      }));
                    }}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  >
                    <option value="">Select Candidate</option>
                    {candidates.map((c) => (
                      <option key={c.CandidateID} value={c.CandidateID}>{c.CandidateID} — {c.Name}</option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="mb-1 block font-medium">Joining Date *</label>
                    <input type="date" required value={form.JoiningDate} onChange={(e) => setForm((f) => ({ ...f, JoiningDate: e.target.value }))} className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5" />
                  </div>
                  <div>
                    <label className="mb-1 block font-medium">Status *</label>
                    <select value={form.Status} onChange={(e) => setForm((f) => ({ ...f, Status: e.target.value }))} className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5">
                      {JOINING_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="mb-1 block font-medium">Program</label>
                  <select value={form.ProgramCode} onChange={(e) => setForm((f) => ({ ...f, ProgramCode: e.target.value }))} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
                    <option value="">Select Program</option>
                    {activePrograms.map((p) => <option key={p.ProgramCode} value={p.ProgramCode}>{p.Name}</option>)}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="mb-1 block font-medium">Trainer</label>
                    <select value={form.TrainerID} onChange={(e) => setForm((f) => ({ ...f, TrainerID: e.target.value }))} className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5">
                      <option value="">Select Trainer</option>
                      {trainers.map((t) => <option key={t.EmployeeID} value={t.EmployeeID}>{t.Name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block font-medium">Batch Code</label>
                    <input type="text" placeholder="e.g. BFSI-2026-B3" value={form.Batch} onChange={(e) => setForm((f) => ({ ...f, Batch: e.target.value }))} className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5" />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block font-medium">Bank Partner</label>
                  <select value={form.BankID} onChange={(e) => setForm((f) => ({ ...f, BankID: e.target.value }))} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
                    <option value="">Select Bank Partner</option>
                    {activeBanks.map((b) => <option key={b.BankID} value={b.BankID}>{b.BankName} — {b.ProjectName}</option>)}
                  </select>
                </div>
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={form.DocumentsVerified} onChange={(e) => setForm((f) => ({ ...f, DocumentsVerified: e.target.checked }))} />
                  <span>All joining documents verified</span>
                </label>
                <div>
                  <label className="mb-1 block font-medium">Remarks</label>
                  <textarea rows={2} value={form.Remarks} onChange={(e) => setForm((f) => ({ ...f, Remarks: e.target.value }))} className="w-full rounded-lg border border-slate-300 p-2" />
                </div>
                <button type="submit" className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-navy-700 py-2 text-xs font-semibold text-white hover:bg-navy-800">
                  <Briefcase className="h-4 w-4" /> Save Joining Record
                </button>
              </form>
            </Card>
          )}

          <div className={can('joining', 'C') ? 'lg:col-span-2' : 'lg:col-span-3'}>
            <Card title="Joined & Scheduled Candidates">
              <div className="space-y-3">
                {records.map((j) => (
                  <div key={j.JoiningID} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 p-4 text-xs">
                    <div>
                      <div className="flex items-center gap-2">
                        <Link to={`/candidates/${j.CandidateID}`} className="font-mono font-bold text-navy-700 hover:underline">
                          {j.CandidateID}
                        </Link>
                        <span className="font-semibold">Batch: {j.Batch || '—'}</span>
                        <StatusBadge value={j.Status} />
                      </div>
                      <div className="mt-1 text-slate-600">
                        Joining Date: {formatDate(j.JoiningDate)} • Program: {j.ProgramCode} • Docs Verified: {j.DocumentsVerified ? 'Yes' : 'No'}
                      </div>
                      {j.Remarks && <div className="text-slate-500">{j.Remarks}</div>}
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
