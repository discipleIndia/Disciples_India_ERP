import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Award, GraduationCap, Save } from 'lucide-react';
import toast from 'react-hot-toast';
import { trainingService } from '../services/trainingService';
import { candidateService } from '../services/candidateService';
import { useMasterData } from '../hooks/useMasterData';
import { useAuth } from '../context/AuthContext';
import { Card, ErrorState, PageHeader, ProgressBar, SkeletonRows, StatusBadge } from '../components/common/UIPrimitives';
import { ConfirmModal } from '../components/modals/ConfirmModal';
import {
  DEPLOYMENT_STATUSES,
  MONTH_STATUSES,
  TRAINING_MONTHS,
  TRAINING_STATUSES,
} from '../utils/constants';
import {
  addMonthsToDate,
  formatDate,
  todayLocal,
} from '../utils/helpers';

export function TrainingPage() {
  const [searchParams] = useSearchParams();
  const { activePrograms, activeBanks, trainers } = useMasterData();
  const { can } = useAuth();

  const [trainingList, setTrainingList] = useState([]);
  const [monthlyList, setMonthlyList] = useState([]);
  const [candidates, setCandidates] = useState([]);
  const [selectedCandId, setSelectedCandId] = useState(searchParams.get('candidateId') || '');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [trnForm, setTrnForm] = useState({
    CandidateID: '',
    StartDate: todayLocal(),
    ExpectedCompletion: addMonthsToDate(todayLocal(), 4),
    TrainerID: '',
    ProgramCode: '',
    Batch: '',
    Status: 'Ongoing',
  });

  const [monthForms, setMonthForms] = useState({});
  const [confirmModal, setConfirmModal] = useState(false);
  const [completionData, setCompletionData] = useState({
    DeploymentStatus: 'Ready for Deployment',
    BankID: '',
    markOverallCompleted: false,
  });

  const selectedRef = useRef(selectedCandId);
  selectedRef.current = selectedCandId;

  const load = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    setError(null);
    try {
      const [trn, cands] = await Promise.all([
        trainingService.getAll(),
        candidateService.list({ page: 1, pageSize: 200 }),
      ]);
      const tList = trn?.training || [];
      const mList = trn?.monthlyProgress || [];
      setTrainingList(tList);
      setMonthlyList(mList);
      setCandidates(cands?.items || []);
      if (!selectedRef.current && tList.length > 0) {
        setSelectedCandId(tList[0].CandidateID);
      }
    } catch (err) {
      setError(err.message || 'Failed to load training tracker');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!selectedCandId) return;
    const cand = candidates.find((c) => c.CandidateID === selectedCandId);
    const existing = trainingList.find((t) => t.CandidateID === selectedCandId);
    const startDate = existing?.StartDate || todayLocal();
    const prog = activePrograms.find((p) => p.ProgramCode === (existing?.ProgramCode || cand?.ProgramCode));
    const months = Number(prog?.TrainingDurationMonths || 4);

    setTrnForm({
      CandidateID: selectedCandId,
      StartDate: startDate,
      ExpectedCompletion: existing?.ExpectedCompletion || addMonthsToDate(startDate, months),
      TrainerID: existing?.TrainerID || '',
      ProgramCode: existing?.ProgramCode || cand?.ProgramCode || '',
      Batch: existing?.Batch || '',
      Status: existing?.Status || 'Ongoing',
    });

    setCompletionData({
      // A candidate completing training becomes "Ready for Deployment" unless already further along
      DeploymentStatus:
        cand?.DeploymentStatus && cand.DeploymentStatus !== 'Not Assigned' ? cand.DeploymentStatus : 'Ready for Deployment',
      BankID: cand?.BankID || '',
      markOverallCompleted: false,
    });

    const nextMonths = {};
    TRAINING_MONTHS.forEach((tm) => {
      const found = monthlyList.find((m) => m.CandidateID === selectedCandId && Number(m.MonthNo) === tm.monthNo);
      nextMonths[tm.monthNo] = {
        CandidateID: selectedCandId,
        MonthNo: tm.monthNo,
        Topics: found?.Topics || tm.subtitle,
        AttendancePercent: found?.AttendancePercent ?? 90,
        AssessmentScore: found?.AssessmentScore ?? 80,
        PracticalPerformance: found?.PracticalPerformance || 'Good',
        TrainerRemarks: found?.TrainerRemarks || '',
        MonthStatus: found?.MonthStatus || 'Not Started',
      };
    });
    setMonthForms(nextMonths);
  }, [selectedCandId, trainingList, monthlyList, candidates, activePrograms]);

  const handleSaveRecord = async (e) => {
    e.preventDefault();
    if (!selectedCandId) return toast.error('Select a candidate');
    try {
      await trainingService.saveRecord(trnForm);
      toast.success('Training schedule saved');
      load({ silent: true });
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleSaveMonth = async (monthNo) => {
    try {
      await trainingService.saveMonthlyProgress(monthForms[monthNo]);
      toast.success(`Month ${monthNo} progress saved`);
      load({ silent: true });
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleConfirmCompletion = async () => {
    try {
      await trainingService.confirmCompletion({
        CandidateID: selectedCandId,
        ...completionData,
      });
      toast.success('4-Month Training Completion Confirmed');
      setConfirmModal(false);
      load({ silent: true });
    } catch (err) {
      toast.error(err.message);
    }
  };

  const activeTraining = trainingList.find((t) => t.CandidateID === selectedCandId);
  const completedCount = TRAINING_MONTHS.filter(
    (tm) => monthForms[tm.monthNo]?.MonthStatus === 'Completed'
  ).length;
  const pct = Math.round((completedCount / 4) * 100);

  return (
    <div className="space-y-6">
      <PageHeader
        title="4-Month Training Tracker"
        subtitle="Monthly attendance, scores, practical performance & authorized completion confirmation"
      />

      {loading ? (
        <SkeletonRows rows={6} />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : (
        <>
          <Card>
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="w-full max-w-md">
                <label className="mb-1 block text-xs font-semibold text-slate-700">Select Candidate</label>
                <select
                  value={selectedCandId}
                  onChange={(e) => setSelectedCandId(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                >
                  <option value="">Choose candidate...</option>
                  {candidates.map((c) => (
                    <option key={c.CandidateID} value={c.CandidateID}>
                      {c.CandidateID} — {c.Name} ({c.TrainingStatus})
                    </option>
                  ))}
                </select>
              </div>
              {selectedCandId && (
                <div className="flex flex-wrap items-center gap-3">
                  <div className="w-56">
                    <ProgressBar percent={pct} label={`${completedCount} of 4 months completed`} />
                  </div>
                  <Link
                    to={`/candidates/${selectedCandId}`}
                    className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium text-navy-700 hover:bg-slate-50"
                  >
                    Open Full Profile
                  </Link>
                  {can('completion', 'A') && activeTraining && activeTraining.Status !== 'Completed' && (
                    <button
                      type="button"
                      onClick={() => setConfirmModal(true)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      <Award className="h-4 w-4" />
                      Confirm 4-Month Completion
                    </button>
                  )}
                </div>
              )}
            </div>
          </Card>

          {selectedCandId && (
            <>
              <Card
                title="Training Schedule & Master Record"
                headerRight={activeTraining && <StatusBadge value={activeTraining.Status} />}
              >
                <form onSubmit={handleSaveRecord} className="grid grid-cols-1 gap-4 text-xs sm:grid-cols-3 lg:grid-cols-6">
                  <div>
                    <label className="mb-1 block font-medium">Start Date *</label>
                    <input
                      type="date"
                      required
                      value={trnForm.StartDate}
                      onChange={(e) => {
                        const start = e.target.value;
                        const prog = activePrograms.find((p) => p.ProgramCode === trnForm.ProgramCode);
                        setTrnForm((f) => ({
                          ...f,
                          StartDate: start,
                          ExpectedCompletion: addMonthsToDate(start, Number(prog?.TrainingDurationMonths || 4)),
                        }));
                      }}
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-medium">Expected Completion (Auto +4m)</label>
                    <input
                      type="date"
                      value={trnForm.ExpectedCompletion}
                      readOnly
                      className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-slate-600"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-medium">Program</label>
                    <select value={trnForm.ProgramCode} onChange={(e) => setTrnForm((f) => ({ ...f, ProgramCode: e.target.value }))} className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5">
                      <option value="">Select</option>
                      {activePrograms.map((p) => <option key={p.ProgramCode} value={p.ProgramCode}>{p.Name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block font-medium">Trainer</label>
                    <select value={trnForm.TrainerID} onChange={(e) => setTrnForm((f) => ({ ...f, TrainerID: e.target.value }))} className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5">
                      <option value="">Select</option>
                      {trainers.map((t) => <option key={t.EmployeeID} value={t.EmployeeID}>{t.Name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block font-medium">Batch</label>
                    <input type="text" value={trnForm.Batch} onChange={(e) => setTrnForm((f) => ({ ...f, Batch: e.target.value }))} className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5" />
                  </div>
                  <div>
                    <label className="mb-1 block font-medium">Training Status</label>
                    <select value={trnForm.Status} onChange={(e) => setTrnForm((f) => ({ ...f, Status: e.target.value }))} className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5">
                      {TRAINING_STATUSES.filter((s) => s !== 'Completed').map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </div>

                  {activeTraining?.ConfirmedBy && (
                    <div className="sm:col-span-3 lg:col-span-5 text-emerald-700 font-medium">
                      Completion confirmed by {activeTraining.ConfirmedBy} on {formatDate(activeTraining.ActualCompletion)}
                    </div>
                  )}

                  {can('training', 'E') && (
                    <div className="sm:col-span-3 lg:col-span-6 flex justify-end">
                      <button type="submit" className="inline-flex items-center gap-1.5 rounded-lg bg-navy-700 px-4 py-2 text-xs font-semibold text-white hover:bg-navy-800">
                        <GraduationCap className="h-4 w-4" /> Save Training Schedule
                      </button>
                    </div>
                  )}
                </form>
              </Card>

              {/* 4 Monthly Stage Cards (TRN-03, TRN-04) */}
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                {TRAINING_MONTHS.map((tm) => {
                  const mf = monthForms[tm.monthNo] || {};
                  return (
                    <Card
                      key={tm.monthNo}
                      title={tm.title}
                      subtitle={tm.subtitle}
                      headerRight={<StatusBadge value={mf.MonthStatus || 'Not Started'} />}
                    >
                      <div className="space-y-3 text-xs">
                        <div>
                          <label className="mb-1 block font-medium">Topics Covered</label>
                          <input
                            type="text"
                            value={mf.Topics || ''}
                            onChange={(e) =>
                              setMonthForms((p) => ({ ...p, [tm.monthNo]: { ...p[tm.monthNo], Topics: e.target.value } }))
                            }
                            className="w-full rounded-lg border border-slate-300 px-3 py-1.5"
                          />
                        </div>
                        <div className="grid grid-cols-3 gap-2">
                          <div>
                            <label className="mb-1 block font-medium">Attendance %</label>
                            <input
                              type="number"
                              min={0}
                              max={100}
                              value={mf.AttendancePercent ?? 0}
                              onChange={(e) =>
                                setMonthForms((p) => ({ ...p, [tm.monthNo]: { ...p[tm.monthNo], AttendancePercent: Number(e.target.value) } }))
                              }
                              className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block font-medium">Score %</label>
                            <input
                              type="number"
                              min={0}
                              max={100}
                              value={mf.AssessmentScore ?? 0}
                              onChange={(e) =>
                                setMonthForms((p) => ({ ...p, [tm.monthNo]: { ...p[tm.monthNo], AssessmentScore: Number(e.target.value) } }))
                              }
                              className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block font-medium">Month Status</label>
                            <select
                              value={mf.MonthStatus || 'Not Started'}
                              onChange={(e) =>
                                setMonthForms((p) => ({ ...p, [tm.monthNo]: { ...p[tm.monthNo], MonthStatus: e.target.value } }))
                              }
                              className="w-full rounded-lg border border-slate-300 px-2 py-1.5"
                            >
                              {MONTH_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                            </select>
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="mb-1 block font-medium">Practical Performance</label>
                            <input
                              type="text"
                              value={mf.PracticalPerformance || ''}
                              onChange={(e) =>
                                setMonthForms((p) => ({ ...p, [tm.monthNo]: { ...p[tm.monthNo], PracticalPerformance: e.target.value } }))
                              }
                              className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block font-medium">Trainer Remarks</label>
                            <input
                              type="text"
                              value={mf.TrainerRemarks || ''}
                              onChange={(e) =>
                                setMonthForms((p) => ({ ...p, [tm.monthNo]: { ...p[tm.monthNo], TrainerRemarks: e.target.value } }))
                              }
                              className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5"
                            />
                          </div>
                        </div>
                        {can('training', 'E') && (
                          <div className="flex justify-end">
                            <button
                              type="button"
                              onClick={() => handleSaveMonth(tm.monthNo)}
                              className="inline-flex items-center gap-1 rounded-lg bg-navy-700 px-3 py-1.5 font-semibold text-white hover:bg-navy-800"
                            >
                              <Save className="h-3.5 w-3.5" /> Save Month {tm.monthNo}
                            </button>
                          </div>
                        )}
                      </div>
                    </Card>
                  );
                })}
              </div>
            </>
          )}
        </>
      )}

      {confirmModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md space-y-4 rounded-xl bg-white p-6 text-xs shadow-xl">
            <h3 className="text-base font-bold text-navy-900">Confirm 4-Month Training Completion</h3>
            <p className="text-slate-600">
              Training is never auto-completed by date (TRN-07 / RULE-08). Confirm completion for <strong>{selectedCandId}</strong> and optionally update deployment readiness:
            </p>
            <div>
              <label className="mb-1 block font-medium">Bank Partner</label>
              <select
                value={completionData.BankID}
                onChange={(e) => setCompletionData((d) => ({ ...d, BankID: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="">Not Assigned</option>
                {activeBanks.map((b) => <option key={b.BankID} value={b.BankID}>{b.BankName} — {b.ProjectName}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1 block font-medium">Deployment Status</label>
              <select
                value={completionData.DeploymentStatus}
                onChange={(e) => setCompletionData((d) => ({ ...d, DeploymentStatus: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                {DEPLOYMENT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={completionData.markOverallCompleted}
                onChange={(e) => setCompletionData((d) => ({ ...d, markOverallCompleted: e.target.checked }))}
              />
              <span>Also mark Overall Candidate Status as Completed</span>
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setConfirmModal(false)} className="rounded-lg border px-3 py-1.5">Cancel</button>
              <button type="button" onClick={handleConfirmCompletion} className="rounded-lg bg-emerald-600 px-4 py-1.5 font-semibold text-white">
                Confirm Completion
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
