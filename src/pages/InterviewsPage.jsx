import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { UserCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import { masterService } from '../services/masterService';
import { candidateService } from '../services/candidateService';
import { driveService } from '../services/driveService';
import { useAuth } from '../context/AuthContext';
import { Card, ErrorState, PageHeader, SkeletonRows, StatusBadge } from '../components/common/UIPrimitives';
import { INTERVIEW_RESULTS, roleLabel } from '../utils/constants';
import { formatDateTime } from '../utils/helpers';

export function InterviewsPage() {
  const { user, can } = useAuth();
  const [round, setRound] = useState('L1');
  const [data, setData] = useState({ l1: [], l2: [] });
  const [candidates, setCandidates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [docFile, setDocFile] = useState(null);

  const [interviewers, setInterviewers] = useState([]);
  const blank = () => ({
    CandidateID: '',
    ScheduledAt: new Date().toISOString().slice(0, 16),
    InterviewerID: user?.employeeId || '',
    Feedback: '',
    Remarks: '',
    Result: 'Selected',
  });
  const [l1Form, setL1Form] = useState(blank);
  const [l2Form, setL2Form] = useState(blank);

  const load = useCallback(async () => {
    // Skeleton is shown only on the first load; later refreshes (after saves) update in place
    setError(null);
    try {
      const [res, cands, emps] = await Promise.all([
        masterService.getL1L2Results(),
        candidateService.list({ page: 1, pageSize: 200 }),
        masterService.getEmployees(),
      ]);
      setInterviewers(
        (emps || []).filter(
          (e) =>
            String(e.Active).toLowerCase() !== 'false' &&
            String(e.ApprovalStatus || 'Approved') === 'Approved' &&
            ['Super Admin', 'Admin / HR', 'Counsellor', 'Employee'].includes(e.Role)
        )
      );
      setData(res || { l1: [], l2: [] });
      setCandidates(cands?.items || []);
    } catch (err) {
      setError(err.message || 'Failed to load interview results');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleSave = async (e) => {
    e.preventDefault();
    const form = round === 'L1' ? l1Form : l2Form;
    if (!form.CandidateID) return toast.error('Select a candidate');

    try {
      let documentId = '';
      if (docFile) {
        const uploaded = await driveService.uploadFile({
          candidateId: form.CandidateID,
          category: 'Assessments',
          file: docFile,
        });
        documentId = uploaded.DocumentID;
      }

      if (round === 'L1') {
        await masterService.saveL1Result({ ...l1Form, DocumentID: documentId });
      } else {
        await masterService.saveL2Result({ ...l2Form, DocumentID: documentId });
      }
      toast.success(`${round} result saved`);
      setDocFile(null);
      (round === 'L1' ? setL1Form : setL2Form)((f) => ({ ...blank(), InterviewerID: f.InterviewerID }));
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="L1 & L2 Assessments / Interviews" subtitle="Record who interviewed each candidate, the result and the confirmation e-mail screenshot for L1 and L2" />

      <div className="flex gap-2">
        {['L1', 'L2'].map((r) => (
          <button
            key={r}
            type="button"
            onClick={() => setRound(r)}
            className={`rounded-lg px-4 py-2 text-xs font-semibold ${
              round === r ? 'bg-navy-700 text-white' : 'border border-slate-200 bg-white text-slate-700'
            }`}
          >
            {r} Assessment ({r === 'L1' ? data.l1.length : data.l2.length})
          </button>
        ))}
      </div>

      {loading ? (
        <SkeletonRows rows={5} />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {can('interviews', 'C') && (
            <Card title={`Record ${round} Evaluation`}>
              <form onSubmit={handleSave} className="space-y-3 text-xs">
                <div>
                  <label className="mb-1 block font-medium">Candidate *</label>
                  <select
                    required
                    value={round === 'L1' ? l1Form.CandidateID : l2Form.CandidateID}
                    onChange={(e) =>
                      round === 'L1'
                        ? setL1Form((f) => ({ ...f, CandidateID: e.target.value }))
                        : setL2Form((f) => ({ ...f, CandidateID: e.target.value }))
                    }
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
                    <label className="mb-1 block font-medium">Scheduled Date/Time</label>
                    <input
                      type="datetime-local"
                      value={round === 'L1' ? l1Form.ScheduledAt : l2Form.ScheduledAt}
                      onChange={(e) =>
                        round === 'L1'
                          ? setL1Form((f) => ({ ...f, ScheduledAt: e.target.value }))
                          : setL2Form((f) => ({ ...f, ScheduledAt: e.target.value }))
                      }
                      className="w-full rounded-lg border border-slate-300 px-2 py-1.5"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-medium">Interviewer *</label>
                    <select
                      required
                      value={round === 'L1' ? l1Form.InterviewerID : l2Form.InterviewerID}
                      onChange={(e) =>
                        round === 'L1'
                          ? setL1Form((f) => ({ ...f, InterviewerID: e.target.value }))
                          : setL2Form((f) => ({ ...f, InterviewerID: e.target.value }))
                      }
                      className="w-full rounded-lg border border-slate-300 px-2 py-1.5"
                    >
                      <option value="">Select interviewer…</option>
                      {interviewers.map((e) => (
                        <option key={e.EmployeeID} value={e.EmployeeID}>{e.Name} ({roleLabel(e.Role)})</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="mb-1 block font-medium">Result</label>
                  <select
                    value={round === 'L1' ? l1Form.Result : l2Form.Result}
                    onChange={(e) =>
                      round === 'L1'
                        ? setL1Form((f) => ({ ...f, Result: e.target.value }))
                        : setL2Form((f) => ({ ...f, Result: e.target.value }))
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  >
                    {INTERVIEW_RESULTS.map((r) => <option key={r} value={r}>{r}</option>)}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block font-medium">Remarks</label>
                  <textarea
                    rows={2}
                    value={round === 'L1' ? l1Form.Remarks : l2Form.Remarks}
                    onChange={(e) =>
                      round === 'L1'
                        ? setL1Form((f) => ({ ...f, Remarks: e.target.value }))
                        : setL2Form((f) => ({ ...f, Remarks: e.target.value }))
                    }
                    className="w-full rounded-lg border border-slate-300 p-2"
                  />
                </div>

                <div>
                  <label className="mb-1 block font-medium">{round === 'L1' ? 'Upload L1 confirmation email screenshot' : 'Upload L2 confirmation email screenshot'} (PDF/JPG/PNG)</label>
                  <input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png"
                    onChange={(e) => setDocFile(e.target.files?.[0] || null)}
                    className="block w-full rounded-lg border border-slate-200 bg-slate-50 p-1.5 text-xs text-slate-600 file:mr-3 file:rounded-md file:border-0 file:bg-navy-700 file:px-3 file:py-1 file:text-xs file:font-semibold file:text-white hover:file:bg-navy-800"
                  />
                </div>

                <button type="submit" className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-navy-700 py-2 text-xs font-semibold text-white hover:bg-navy-800">
                  <UserCheck className="h-4 w-4" /> Save {round} Result
                </button>
              </form>
            </Card>
          )}

          <div className={can('interviews', 'C') ? 'lg:col-span-2' : 'lg:col-span-3'}>
            <Card title={`${round} Results History`}>
              {(round === 'L1' ? data.l1 : data.l2).map((r) => (
                <div key={r.L1ID || r.L2ID} className="mb-3 rounded-xl border border-slate-200 p-3.5 text-xs">
                  <div className="flex items-center justify-between">
                    <div>
                      <Link to={`/candidates/${r.CandidateID}`} className="font-mono font-bold text-navy-700 hover:underline">
                        {r.CandidateID}
                      </Link>
                      <span className="ml-2 text-slate-500">Interviewer: {r.Interviewer} • {formatDateTime(r.ScheduledAt)}</span>
                    </div>
                    <StatusBadge value={r.Result} />
                  </div>
                  <div className="mt-1.5 text-slate-700">
                    {r.DocumentID ? 'Confirmation email screenshot uploaded' : 'No confirmation screenshot'}
                  </div>
                  <p className="mt-1 text-slate-500">{r.Feedback ? `${r.Feedback} — ` : ''}{r.Remarks}</p>
                </div>
              ))}
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
