import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  FileUp,
  Printer,
  ShieldCheck,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { candidateService } from '../services/candidateService';
import { counsellingService } from '../services/counsellingService';
import { followUpService } from '../services/followUpService';
import { paymentService } from '../services/paymentService';
import { trainingService } from '../services/trainingService';
import { masterService } from '../services/masterService';
import { driveService } from '../services/driveService';
import { useMasterData } from '../hooks/useMasterData';
import { useAuth } from '../context/AuthContext';
import DeleteHistoryButton from '../components/common/DeleteHistoryButton';
import {
  Card,
  ErrorState,
  PageHeader,
  ProgressBar,
  SkeletonRows,
  StatusBadge,
} from '../components/common/UIPrimitives';
import { DocumentPreviewModal } from '../components/modals/DocumentPreviewModal';
import {
  COUNSELLING_OUTCOMES,
  DEPLOYMENT_STATUSES,
  DOCUMENT_CATEGORIES,
  FOLLOWUP_TYPES,
  INTERVIEW_RESULTS,
  JOINING_STATUSES,
  OFFER_STATUSES,
  OVERALL_STATUSES,
  PAYMENT_MODES,
  PIPELINE_STAGES,
} from '../utils/constants';
import {
  addMonthsToDate,
  formatDate,
  formatDateTime,
  todayLocal,
  formatCurrency,
} from '../utils/helpers';

const TABS = [
  'Overview',
  'Enquiry',
  'Employability Test',
  'Counselling',
  'Follow-ups',
  'L1 & L2',
  'Offer Letter',
  'Documents',
  'Payments',
  'Joining',
  'Training',
  'Deployment',
  'Activity History',
];

export function CandidateProfilePage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, can } = useAuth();
  const { banks, programs, activePrograms, activeBanks, employees, trainers } = useMasterData();

  const [activeTab, setActiveTab] = useState('Overview');
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [uploadCategory, setUploadCategory] = useState('Candidate Photo');
  const [uploading, setUploading] = useState(false);
  const [previewDoc, setPreviewDoc] = useState(null);

  // Inline Quick Update States
  const [counForm, setCounForm] = useState({
    Date: todayLocal(),
    RecommendedProgram: '',
    Outcome: COUNSELLING_OUTCOMES[0],
    Expectations: '',
    FeeDiscussion: '',
    Remarks: '',
  });
  const [fupForm, setFupForm] = useState({
    Date: todayLocal(),
    Time: '11:00',
    Type: FOLLOWUP_TYPES[0],
    Remarks: '',
  });
  const [intForm, setIntForm] = useState({
    round: 'L1',
    Result: 'Selected',
    Remarks: '',
  });
  const [offerForm, setOfferForm] = useState({
    OfferDate: todayLocal(),
    Designation: 'Banking Officer (Trainee)',
    Stipend: '₹12,000 / month',
    BankID: '',
    JoiningDate: '',
    Status: 'Draft',
  });
  const [payForm, setPayForm] = useState({
    Amount: '',
    Date: todayLocal(),
    Mode: PAYMENT_MODES[0],
    TransactionID: '',
    Remarks: '',
  });
  const [payFile, setPayFile] = useState(null);
  const [joinForm, setJoinForm] = useState({
    JoiningDate: todayLocal(),
    Status: 'Joined',
    Batch: '',
    TrainerID: '',
    BankID: '',
    DocumentsVerified: true,
    Remarks: '',
  });
  const [trnForm, setTrnForm] = useState({
    StartDate: todayLocal(),
    Batch: '',
    TrainerID: '',
  });
  const [deployForm, setDeployForm] = useState({ DeploymentStatus: '', BankID: '', OverallStatus: '' });
  const [savingDeploy, setSavingDeploy] = useState(false);

  // Prevents duplicate records when a quick-update form is clicked twice
  const busyRef = useRef(false);
  const [busy, setBusy] = useState(false);
  const guarded = (handler) => async (e) => {
    e.preventDefault();
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    try {
      await handler(e);
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const loadProfile = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    setError(null);
    try {
      const data = await candidateService.getById(id);
      setProfile(data);
      const c = data.candidate;
      setCounForm((f) => ({ ...f, RecommendedProgram: c.ProgramSuggested || c.ProgramCode || '' }));
      setOfferForm((f) => ({ ...f, BankID: c.BankID || '' }));
      setJoinForm((f) => ({ ...f, BankID: c.BankID || '' }));
      setDeployForm({
        DeploymentStatus: c.DeploymentStatus || 'Not Assigned',
        BankID: c.BankID || '',
        OverallStatus: c.OverallStatus || 'Pending',
      });
    } catch (err) {
      setError(err.message || 'Unable to fetch candidate profile');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  useEffect(() => {
    if (searchParams.get('print') === '1' && profile) {
      setTimeout(() => window.print(), 300);
    }
  }, [searchParams, profile]);

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      await driveService.uploadFile({ candidateId: id, category: uploadCategory, file });
      toast.success(`Uploaded ${file.name} to ${uploadCategory}`);
      loadProfile({ silent: true });
    } catch (err) {
      toast.error(err.message || 'Document upload failed');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleQuickCounselling = async (e) => {
    e.preventDefault();
    try {
      await counsellingService.create({
        CandidateID: id,
        CounsellorID: user?.employeeId || user?.name,
        InterestedProgram: profile.candidate.ProgramCode,
        ...counForm,
      });
      toast.success('Counselling saved');
      setCounForm((f) => ({ ...f, Expectations: '', FeeDiscussion: '', Remarks: '' }));
      loadProfile({ silent: true });
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleQuickFollowUp = async (e) => {
    e.preventDefault();
    try {
      await followUpService.create({
        CandidateID: id,
        AssignedTo: user?.employeeId || user?.name,
        ...fupForm,
      });
      toast.success('Follow-up scheduled');
      setFupForm((f) => ({ ...f, Remarks: '' }));
      loadProfile({ silent: true });
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleQuickInterview = async (e) => {
    e.preventDefault();
    try {
      const base = {
        CandidateID: id,
        ScheduledAt: new Date().toISOString(),
        InterviewerID: user?.employeeId,
        Interviewer: user?.name,
        Remarks: intForm.Remarks,
        Result: intForm.Result,
      };
      if (intForm.round === 'L1') await masterService.saveL1Result(base);
      else await masterService.saveL2Result({ ...base, Feedback: intForm.Remarks });
      toast.success(`${intForm.round} evaluation saved`);
      loadProfile({ silent: true });
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleQuickOffer = async (e) => {
    e.preventDefault();
    try {
      await masterService.saveOffer({
        CandidateID: id,
        ProgramCode: profile.candidate.ProgramCode,
        TrainingDuration: '4 Months',
        ...offerForm,
      });
      toast.success('Offer record saved');
      loadProfile({ silent: true });
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleQuickPayment = async (e) => {
    e.preventDefault();
    try {
      let screenshotFileId = '';
      if (payFile) {
        const doc = await driveService.uploadFile({ candidateId: id, category: 'Payments', file: payFile });
        screenshotFileId = doc.DriveFileID;
      }
      await paymentService.create({
        CandidateID: id,
        ...payForm,
        ScreenshotFileID: screenshotFileId,
      });
      toast.success('Payment submitted for verification');
      setPayForm((f) => ({ ...f, Amount: '', TransactionID: '', Remarks: '' }));
      setPayFile(null);
      loadProfile({ silent: true });
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleQuickJoining = async (e) => {
    e.preventDefault();
    try {
      await masterService.updateJoining({
        CandidateID: id,
        ProgramCode: profile.candidate.ProgramCode,
        ...joinForm,
      });
      toast.success('Joining record updated');
      loadProfile({ silent: true });
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleQuickTraining = async (e) => {
    e.preventDefault();
    try {
      await trainingService.saveRecord({
        CandidateID: id,
        ProgramCode: profile.candidate.ProgramCode,
        StartDate: trnForm.StartDate,
        ExpectedCompletion: addMonthsToDate(trnForm.StartDate, 4),
        Batch: trnForm.Batch,
        TrainerID: trnForm.TrainerID,
        Status: 'Ongoing',
      });
      toast.success('4-Month Training started');
      loadProfile({ silent: true });
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleSaveDeployment = async (e) => {
    e.preventDefault();
    setSavingDeploy(true);
    try {
      await candidateService.update({
        CandidateID: id,
        DeploymentStatus: deployForm.DeploymentStatus,
        BankID: deployForm.BankID,
        OverallStatus: deployForm.OverallStatus,
      });
      toast.success('Deployment & status updated');
      loadProfile({ silent: true });
    } catch (err) {
      toast.error(err.message || 'Failed to update deployment');
    } finally {
      setSavingDeploy(false);
    }
  };

  if (loading) return <SkeletonRows rows={8} />;
  if (error) return <ErrorState message={error} onRetry={loadProfile} />;
  if (!profile) return null;

  const c = profile.candidate;
  const stageIndex = PIPELINE_STAGES.indexOf(c.PipelineStage);
  const completedMonths = (profile.trainingProgress || []).filter((m) => m.MonthStatus === 'Completed').length;
  const trainingPct = Math.round((completedMonths / 4) * 100);
  const progName = programs.find((p) => p.ProgramCode === c.ProgramCode)?.Name || c.ProgramInterested;
  const bankObj = banks.find((b) => b.BankID === c.BankID);
  const counsellorName = employees.find((e) => e.EmployeeID === c.CounselledBy)?.Name || c.CounselledBy || 'Unassigned';

  // 12-stage live tracker aligned with user's exact 12-step lifecycle
  const TRACKER_STEPS = [
    { num: 1, label: 'Enquiry Registration', tab: 'Enquiry', done: true },
    { num: 2, label: 'Employability Test', tab: 'Employability Test', done: profile.assessments.length > 0 || (c.TestScore !== '' && c.TestScore !== undefined && c.TestScore !== null) },
    { num: 3, label: 'Counselling', tab: 'Counselling', done: profile.counselling.length > 0 },
    { num: 4, label: 'Follow-ups', tab: 'Follow-ups', done: profile.followUps.length > 0 },
    { num: 5, label: 'L1 Assessment', tab: 'L1 & L2', done: profile.l1Results.some((r) => r.Result === 'Selected') },
    { num: 6, label: 'L2 Assessment', tab: 'L1 & L2', done: profile.l2Results.some((r) => r.Result === 'Selected') },
    { num: 7, label: 'Offer Letter', tab: 'Offer Letter', done: profile.offers.some((o) => ['Released', 'Accepted'].includes(o.Status)) },
    { num: 8, label: 'Documents Upload', tab: 'Documents', done: profile.documents.length > 0 },
    { num: 9, label: 'Payment Verification', tab: 'Payments', done: profile.payments.some((p) => p.Status === 'Verified') },
    { num: 10, label: 'Joining', tab: 'Joining', done: profile.joining.some((j) => j.Status === 'Joined') },
    { num: 11, label: 'Training (4 Months)', tab: 'Training', done: c.TrainingStatus === 'Completed' },
    { num: 12, label: 'Deployment / Completion', tab: 'Deployment', done: c.DeploymentStatus === 'Deployed' || c.OverallStatus === 'Completed' },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${c.Name} (${c.CandidateID})`}
        subtitle={`${progName || 'Program Pending'} • Registered ${formatDate(c.EnquiryDate)}`}
        actions={
          <>
            <Link
              to="/candidates"
              className="no-print inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Directory
            </Link>
            <button
              type="button"
              onClick={() => window.print()}
              className="no-print inline-flex items-center gap-1.5 rounded-lg bg-navy-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-navy-800"
            >
              <Printer className="h-3.5 w-3.5" />
              Print Profile
            </button>
          </>
        }
      />

      {/* Four Independent Status Fields */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-[11px] font-medium text-slate-500 uppercase">Pipeline Stage</div>
          <div className="mt-1.5"><StatusBadge value={c.PipelineStage} /></div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-[11px] font-medium text-slate-500 uppercase">Overall Status</div>
          <div className="mt-1.5"><StatusBadge value={c.OverallStatus} /></div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-[11px] font-medium text-slate-500 uppercase">Training Status</div>
          <div className="mt-1.5"><StatusBadge value={c.TrainingStatus} /></div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-[11px] font-medium text-slate-500 uppercase">Deployment Status</div>
          <div className="mt-1.5"><StatusBadge value={c.DeploymentStatus} /></div>
        </div>
      </div>

      {/* Easy 12-Stage Interactive Progress Tracker */}
      <Card title="12-Stage Candidate Tracking (Click any stage to view or update)">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {TRACKER_STEPS.map((st, idx) => {
            const isCurrent = !st.done && (idx === 0 || TRACKER_STEPS[idx - 1].done);
            return (
              <button
                key={st.num}
                type="button"
                onClick={() => setActiveTab(st.tab)}
                className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-2 text-left text-[11px] font-semibold transition ${
                  st.done
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                    : isCurrent || idx <= stageIndex
                    ? 'border-accent-500 bg-accent-50 text-accent-700 hover:bg-accent-100'
                    : 'border-slate-200 bg-slate-50 text-slate-500 hover:bg-slate-100'
                }`}
              >
                {st.done ? (
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                ) : (
                  <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-white text-[10px] font-bold">
                    {st.num}
                  </span>
                )}
                <span className="truncate">{st.label}</span>
              </button>
            );
          })}
        </div>
      </Card>

      {/* Profile Tabs */}
      <div className="no-print flex flex-wrap gap-1.5 border-b border-slate-200 pb-2">
        {TABS.map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setActiveTab(tab)}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
              activeTab === tab
                ? 'bg-navy-700 text-white shadow-xs'
                : 'bg-white text-slate-600 hover:bg-slate-100'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {activeTab === 'Overview' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <Card title="Candidate Summary">
            <dl className="grid grid-cols-2 gap-3 text-xs">
              <div><dt className="text-slate-500">Mobile</dt><dd className="font-semibold">{c.Mobile}</dd></div>
              <div><dt className="text-slate-500">WhatsApp No</dt><dd className="font-semibold">{c.WhatsAppNo || c.Mobile}</dd></div>
              <div><dt className="text-slate-500">Email</dt><dd className="font-semibold">{c.Email}</dd></div>
              <div><dt className="text-slate-500">Highest Qualification</dt><dd className="font-semibold">{c.Qualification}{c.Stream ? ` — ${c.Stream}` : ''}</dd></div>
              <div><dt className="text-slate-500">College</dt><dd className="font-semibold">{c.College}</dd></div>
              <div><dt className="text-slate-500">Dashboard / Program ID</dt><dd className="font-semibold">{c.DashboardCode || '—'} / <span className="font-mono">{c.ProgramCode || '—'}</span></dd></div>
              <div><dt className="text-slate-500">Free Employability Test</dt><dd className="font-semibold">{c.TestScore !== undefined && c.TestScore !== '' ? `${c.TestScore}%` : 'Not taken'}</dd></div>
              <div><dt className="text-slate-500">Counselling Slot</dt><dd className="font-semibold">{c.SlotDate ? `${c.SlotDate} at ${c.SlotTime}` : 'Not booked'}</dd></div>
              <div><dt className="text-slate-500">Application Fee</dt><dd className="font-semibold">{c.ApplicationFeeStatus || 'Not paid'}</dd></div>
              <div><dt className="text-slate-500">Counsellor</dt><dd className="font-semibold">{counsellorName}</dd></div>
              <div><dt className="text-slate-500">Bank Partner</dt><dd className="font-semibold">{bankObj ? `${bankObj.BankName} (${bankObj.ProjectName})` : 'Not Assigned'}</dd></div>
              <div><dt className="text-slate-500">Aadhaar Number</dt><dd className="font-mono font-semibold">{c.AadhaarNo || c.AadhaarLast4 || 'Not provided'}</dd></div>
              <div><dt className="text-slate-500">Source</dt><dd className="font-semibold">{c.Source}</dd></div>
            </dl>
          </Card>

          <Card title="Photo, Documents & Extra Answers">
            <dl className="grid grid-cols-2 gap-3 text-xs">
              {[
                ['Photo', c.PhotoURL],
                ['Aadhaar Card', c.AadhaarDocURL],
                ['PAN Card', c.PANDocURL],
                ['Degree Marks Card', c.MarksDocURL],
              ].map(([label, url]) => (
                <div key={label}>
                  <dt className="text-slate-500">{label}</dt>
                  <dd className="font-semibold">
                    {url && /^https?:/.test(url) ? (
                      <a href={url} target="_blank" rel="noreferrer" className="text-navy-700 underline">Open in Google Drive</a>
                    ) : url ? (
                      <span className="text-emerald-700">Uploaded (see Documents tab)</span>
                    ) : (
                      <span className="text-slate-400">Not uploaded</span>
                    )}
                  </dd>
                </div>
              ))}
              {(() => {
                let extra = {};
                try {
                  extra = typeof c.ExtraFields === 'string' && c.ExtraFields ? JSON.parse(c.ExtraFields) : c.ExtraFields || {};
                } catch {
                  extra = {};
                }
                return Object.entries(extra).map(([k, v]) => (
                  <div key={k}>
                    <dt className="text-slate-500">{k}</dt>
                    <dd className="font-semibold">{String(v)}</dd>
                  </div>
                ));
              })()}
            </dl>
          </Card>

          <Card title="Quick Summary & Shortcuts">
            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <button type="button" onClick={() => setActiveTab('Employability Test')} className="rounded-lg border border-slate-200 p-3 text-left hover:bg-slate-50">
                <div className="font-semibold text-navy-900">Employability Test ({profile.assessments.length})</div>
                <div className="text-slate-500">View score &amp; attempts</div>
              </button>
              <button type="button" onClick={() => setActiveTab('Counselling')} className="rounded-lg border border-slate-200 p-3 text-left hover:bg-slate-50">
                <div className="font-semibold text-navy-900">Counselling ({profile.counselling.length})</div>
                <div className="text-slate-500">Record remarks &amp; outcome</div>
              </button>
              <button type="button" onClick={() => setActiveTab('Follow-ups')} className="rounded-lg border border-slate-200 p-3 text-left hover:bg-slate-50">
                <div className="font-semibold text-navy-900">Follow-ups ({profile.followUps.length})</div>
                <div className="text-slate-500">Schedule calls &amp; reminders</div>
              </button>
              <button type="button" onClick={() => navigate(`/training?candidateId=${id}`)} className="rounded-lg border border-slate-200 p-3 text-left hover:bg-slate-50">
                <div className="font-semibold text-navy-900">4-Month Training</div>
                <div className="text-slate-500">{completedMonths} of 4 months complete</div>
              </button>
            </div>
            <div className="mt-4">
              <ProgressBar percent={trainingPct} label="4-Month Training Progress" />
            </div>
          </Card>
        </div>
      )}

      {activeTab === 'Enquiry' && (
        <Card title="1. Original Enquiry Form Record">
          <dl className="grid grid-cols-1 gap-4 text-xs sm:grid-cols-3">
            <div><dt className="text-slate-500">Enquiry Date / Time</dt><dd className="font-semibold">{formatDate(c.EnquiryDate)} {c.EnquiryTime}</dd></div>
            <div><dt className="text-slate-500">Program Interested</dt><dd className="font-semibold">{c.ProgramInterested} ({c.ProgramCode})</dd></div>
            <div><dt className="text-slate-500">Program Suggested</dt><dd className="font-semibold">{c.ProgramSuggested || '—'}</dd></div>
            <div><dt className="text-slate-500">Gender / DOB</dt><dd className="font-semibold">{c.Gender} / {formatDate(c.DOB)}</dd></div>
            <div><dt className="text-slate-500">Aadhaar No</dt><dd className="font-mono font-semibold">{c.AadhaarNo || c.AadhaarLast4 || '—'}</dd></div>
            <div><dt className="text-slate-500">Mobile / WhatsApp</dt><dd className="font-semibold">{c.Mobile} / {c.WhatsAppNo || c.Mobile}</dd></div>
            <div><dt className="text-slate-500">Father Name &amp; Phone</dt><dd className="font-semibold">{c.FatherName || '—'} ({c.FatherPhone || '—'})</dd></div>
            <div><dt className="text-slate-500">Mother Name &amp; Phone</dt><dd className="font-semibold">{c.MotherName || '—'} ({c.MotherPhone || '—'})</dd></div>
            <div className="sm:col-span-2"><dt className="text-slate-500">Address</dt><dd className="font-semibold">{c.Address}</dd></div>
            <div><dt className="text-slate-500">Preferred Batch / Timings</dt><dd className="font-semibold">{c.PreferredBatch || '—'} / {c.Timings || '—'}</dd></div>
            <div className="sm:col-span-3"><dt className="text-slate-500">Remarks</dt><dd className="font-semibold">{c.Remarks || '—'}</dd></div>
          </dl>
        </Card>
      )}

      {activeTab === 'Employability Test' && (
        <Card
          title="2. Employability Test Attempts"
          headerRight={
            can('assessments', 'V') && (
              <button type="button" onClick={() => navigate(`/assessments?candidateId=${id}`)} className="rounded-lg bg-navy-700 px-3 py-1.5 text-xs font-semibold text-white">
                Open Assessment Module
              </button>
            )
          }
        >
          {profile.assessments.length === 0 ? (
            <p className="text-xs text-slate-500">No employability test attempts recorded yet.</p>
          ) : (
            <div className="space-y-3">
              {profile.assessments.map((a) => (
                <div key={a.AttemptID} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 p-3 text-xs">
                  <div>
                    <div className="font-semibold text-navy-900">{a.AttemptID} • Assessment {a.AssessmentID}</div>
                    <div className="text-slate-500">
                      Submitted {formatDateTime(a.SubmittedAt)} • Score: {a.ObtainedMarks}/{a.TotalMarks} ({a.Percentage}%) • Evaluated by: {a.EvaluatedBy}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge value={a.EvalStatus} />
                    <StatusBadge value={a.Result} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {activeTab === 'Counselling' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {can('counselling', 'C') && (
            <Card title="3. Record Counselling Update">
              <form onSubmit={guarded(handleQuickCounselling)} className="space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="mb-1 block font-medium">Date</label>
                    <input type="date" value={counForm.Date} onChange={(e) => setCounForm((f) => ({ ...f, Date: e.target.value }))} className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5" />
                  </div>
                  <div>
                    <label className="mb-1 block font-medium">Outcome</label>
                    <select value={counForm.Outcome} onChange={(e) => setCounForm((f) => ({ ...f, Outcome: e.target.value }))} className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5">
                      {COUNSELLING_OUTCOMES.map((o) => <option key={o} value={o}>{o}</option>)}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="mb-1 block font-medium">Recommended Program</label>
                  <select value={counForm.RecommendedProgram} onChange={(e) => setCounForm((f) => ({ ...f, RecommendedProgram: e.target.value }))} className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5">
                    <option value="">Select Program</option>
                    {activePrograms.map((p) => <option key={p.ProgramCode} value={p.ProgramCode}>{p.Name}</option>)}
                  </select>
                </div>
                <input type="text" placeholder="Candidate Expectations" value={counForm.Expectations} onChange={(e) => setCounForm((f) => ({ ...f, Expectations: e.target.value }))} className="w-full rounded-lg border border-slate-300 px-3 py-1.5" />
                <input type="text" placeholder="Fee Discussion" value={counForm.FeeDiscussion} onChange={(e) => setCounForm((f) => ({ ...f, FeeDiscussion: e.target.value }))} className="w-full rounded-lg border border-slate-300 px-3 py-1.5" />
                <textarea rows={2} placeholder="Counselling Remarks" value={counForm.Remarks} onChange={(e) => setCounForm((f) => ({ ...f, Remarks: e.target.value }))} className="w-full rounded-lg border border-slate-300 p-2" />
                <button type="submit" disabled={busy} className="rounded-lg bg-navy-700 px-4 py-2 font-semibold text-white disabled:opacity-60">Save Counselling</button>
              </form>
            </Card>
          )}
          <Card title="Counselling History">
            {profile.counselling.length === 0 ? (
              <p className="text-xs text-slate-500">No counselling entries yet.</p>
            ) : (
              <div className="space-y-3">
                {profile.counselling.map((r) => (
                  <div key={r.CounsellingID} className="rounded-lg border border-slate-200 p-3 text-xs">
                    <div className="flex items-center justify-between">
                      <strong>{formatDate(r.Date)} — Recommended: {r.RecommendedProgram || '—'}</strong>
                      <div className="flex items-center gap-2">
                        <StatusBadge value={r.Outcome} />
                        <DeleteHistoryButton idField="CounsellingID" id={r.CounsellingID} label="counselling entry" onDone={() => loadProfile({ silent: true })} />
                      </div>
                    </div>
                    <p className="mt-1 text-slate-700">Remarks: {r.Remarks}</p>
                    <p className="text-slate-500">Fee Discussion: {r.FeeDiscussion || '—'}</p>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      {activeTab === 'Follow-ups' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {can('followUps', 'C') && (
            <Card title="4. Schedule Follow-up">
              <form onSubmit={guarded(handleQuickFollowUp)} className="space-y-3 text-xs">
                <div className="grid grid-cols-3 gap-2">
                  <input type="date" required value={fupForm.Date} onChange={(e) => setFupForm((f) => ({ ...f, Date: e.target.value }))} className="rounded-lg border border-slate-300 px-2 py-1.5" />
                  <input type="time" required value={fupForm.Time} onChange={(e) => setFupForm((f) => ({ ...f, Time: e.target.value }))} className="rounded-lg border border-slate-300 px-2 py-1.5" />
                  <select value={fupForm.Type} onChange={(e) => setFupForm((f) => ({ ...f, Type: e.target.value }))} className="rounded-lg border border-slate-300 px-2 py-1.5">
                    {FOLLOWUP_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <textarea rows={2} placeholder="Follow-up notes..." value={fupForm.Remarks} onChange={(e) => setFupForm((f) => ({ ...f, Remarks: e.target.value }))} className="w-full rounded-lg border border-slate-300 p-2" />
                <button type="submit" disabled={busy} className="rounded-lg bg-navy-700 px-4 py-2 font-semibold text-white disabled:opacity-60">Add Follow-up</button>
              </form>
            </Card>
          )}
          <Card title="Follow-up Log">
            {profile.followUps.length === 0 ? (
              <p className="text-xs text-slate-500">No follow-ups recorded.</p>
            ) : (
              <div className="space-y-2.5">
                {profile.followUps.map((f) => (
                  <div key={f.FollowUpID} className="flex items-center justify-between rounded-lg border border-slate-200 p-3 text-xs">
                    <div>
                      <div className="font-semibold">{f.Type} on {formatDate(f.Date)} at {f.Time}</div>
                      <div className="text-slate-600">{f.Remarks} {f.Outcome ? `• Outcome: ${f.Outcome}` : ''}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge value={f.Status} />
                      <DeleteHistoryButton idField="FollowUpID" id={f.FollowUpID} label="follow-up" onDone={() => loadProfile({ silent: true })} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      {activeTab === 'L1 & L2' && (
        <div className="space-y-5">
          {can('interviews', 'C') && (
            <Card title="5 & 6. Quick Record L1 / L2 Result (full form with interviewer + confirmation screenshot: L1 & L2 tab)">
              <form onSubmit={guarded(handleQuickInterview)} className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
                <select value={intForm.round} onChange={(e) => setIntForm((f) => ({ ...f, round: e.target.value }))} className="rounded-lg border border-slate-300 px-2.5 py-1.5">
                  <option value="L1">L1 Assessment</option>
                  <option value="L2">L2 Assessment</option>
                </select>
                <select value={intForm.Result} onChange={(e) => setIntForm((f) => ({ ...f, Result: e.target.value }))} className="rounded-lg border border-slate-300 px-2.5 py-1.5">
                  {INTERVIEW_RESULTS.map((r) => <option key={r} value={r}>{r}</option>)}
                </select>
                <button type="submit" disabled={busy} className="rounded-lg bg-navy-700 px-3 py-1.5 font-semibold text-white disabled:opacity-60">Save {intForm.round}</button>
                <input type="text" placeholder="Interview remarks / feedback" value={intForm.Remarks} onChange={(e) => setIntForm((f) => ({ ...f, Remarks: e.target.value }))} className="col-span-2 sm:col-span-4 rounded-lg border border-slate-300 px-3 py-1.5" />
              </form>
            </Card>
          )}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <Card title="L1 Assessment Results">
              {profile.l1Results.length === 0 ? <p className="text-xs text-slate-500">No L1 records.</p> : profile.l1Results.map((r) => (
                <div key={r.L1ID} className="mb-2 rounded-lg border border-slate-200 p-3 text-xs">
                  <div className="flex justify-between font-semibold"><span>{r.Interviewer} ({formatDate(r.ScheduledAt)})</span><span className="flex items-center gap-2"><StatusBadge value={r.Result} /><DeleteHistoryButton idField="L1ID" id={r.L1ID} label="L1 result" onDone={() => loadProfile({ silent: true })} /></span></div>
                  <p className="text-slate-600">{r.Remarks}</p>
                </div>
              ))}
            </Card>
            <Card title="L2 Assessment Results">
              {profile.l2Results.length === 0 ? <p className="text-xs text-slate-500">No L2 records.</p> : profile.l2Results.map((r) => (
                <div key={r.L2ID} className="mb-2 rounded-lg border border-slate-200 p-3 text-xs">
                  <div className="flex justify-between font-semibold"><span>{r.Interviewer} ({formatDate(r.ScheduledAt)})</span><span className="flex items-center gap-2"><StatusBadge value={r.Result} /><DeleteHistoryButton idField="L2ID" id={r.L2ID} label="L2 result" onDone={() => loadProfile({ silent: true })} /></span></div>
                  <p className="text-slate-600">{r.Feedback} {r.Remarks}</p>
                </div>
              ))}
            </Card>
          </div>
        </div>
      )}

      {activeTab === 'Offer Letter' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {can('offers', 'C') && (
            <Card title="7. Create / Update Offer Letter">
              <form onSubmit={guarded(handleQuickOffer)} className="space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-2">
                  <input type="date" required value={offerForm.OfferDate} onChange={(e) => setOfferForm((f) => ({ ...f, OfferDate: e.target.value }))} className="rounded-lg border border-slate-300 px-2.5 py-1.5" />
                  <select value={offerForm.Status} onChange={(e) => setOfferForm((f) => ({ ...f, Status: e.target.value }))} className="rounded-lg border border-slate-300 px-2.5 py-1.5">
                    {OFFER_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <input type="text" required placeholder="Designation" value={offerForm.Designation} onChange={(e) => setOfferForm((f) => ({ ...f, Designation: e.target.value }))} className="w-full rounded-lg border border-slate-300 px-3 py-1.5" />
                <div className="grid grid-cols-2 gap-2">
                  <input type="text" placeholder="Stipend / Salary" value={offerForm.Stipend} onChange={(e) => setOfferForm((f) => ({ ...f, Stipend: e.target.value }))} className="rounded-lg border border-slate-300 px-2.5 py-1.5" />
                  <select value={offerForm.BankID} onChange={(e) => setOfferForm((f) => ({ ...f, BankID: e.target.value }))} className="rounded-lg border border-slate-300 px-2.5 py-1.5">
                    <option value="">Select Bank Partner</option>
                    {activeBanks.map((b) => <option key={b.BankID} value={b.BankID}>{b.BankName}</option>)}
                  </select>
                </div>
                <button type="submit" disabled={busy} className="rounded-lg bg-navy-700 px-4 py-2 font-semibold text-white disabled:opacity-60">Save Offer</button>
              </form>
            </Card>
          )}
          <Card title="Offer Letters">
            {profile.offers.length === 0 ? (
              <p className="text-xs text-slate-500">No offer letters recorded.</p>
            ) : (
              <div className="space-y-3">
                {profile.offers.map((o) => (
                  <div key={o.OfferID} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 p-3 text-xs">
                    <div>
                      <div className="font-semibold text-navy-900">{o.OfferID} — {o.Designation}</div>
                      <div className="text-slate-500">Date: {formatDate(o.OfferDate)} • Stipend: {o.Stipend} • Joining: {formatDate(o.JoiningDate)}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge value={o.Status} />
                      {o.FileID && (
                        <button
                          type="button"
                          onClick={() => {
                            const doc = profile.documents.find((d) => d.DocumentID === o.FileID || d.DriveFileID === o.FileID);
                            setPreviewDoc({ driveFileId: doc?.DriveFileID || o.FileID, fileName: doc?.FileName || `${o.OfferID}.pdf` });
                          }}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-2.5 py-1 font-medium hover:bg-slate-50"
                        >
                          <Eye className="h-3.5 w-3.5" /> View PDF
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      {activeTab === 'Documents' && (
        <Card
          title="8. Private Candidate Drive Documents & Photos"
          subtitle="Stored privately in HTD_ERP/Candidates/<CandidateID>/ — never shared via public links"
          headerRight={
            <div className="flex items-center gap-2">
              <select
                value={uploadCategory}
                onChange={(e) => setUploadCategory(e.target.value)}
                className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
              >
                {DOCUMENT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-navy-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-navy-800">
                <FileUp className="h-3.5 w-3.5" />
                {uploading ? 'Uploading...' : 'Upload Photo / PDF / Doc'}
                <input type="file" accept=".pdf,.jpg,.jpeg,.png,.webp" className="hidden" onChange={handleUpload} disabled={uploading} />
              </label>
            </div>
          }
        >
          {profile.documents.length === 0 ? (
            <p className="text-xs text-slate-500">No documents uploaded yet.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {profile.documents.map((doc) => (
                <div key={doc.DocumentID} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-emerald-600" />
                    <div>
                      <div className="font-semibold text-slate-900">{doc.FileName}</div>
                      <div className="text-slate-500">{doc.Category} • {doc.SizeKB} KB • Uploaded by {doc.UploadedBy} on {formatDateTime(doc.UploadedAt)}</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPreviewDoc({ driveFileId: doc.DriveFileID, fileName: doc.FileName })}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <Eye className="h-3.5 w-3.5" /> View Private File
                  </button>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {activeTab === 'Payments' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {can('payments', 'C') && (
            <Card title="9. Record Payment Proof">
              <form onSubmit={guarded(handleQuickPayment)} className="space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-2">
                  <input type="number" min={1} required placeholder="Amount (₹)" value={payForm.Amount} onChange={(e) => setPayForm((f) => ({ ...f, Amount: e.target.value }))} className="rounded-lg border border-slate-300 px-2.5 py-1.5" />
                  <input type="date" required value={payForm.Date} onChange={(e) => setPayForm((f) => ({ ...f, Date: e.target.value }))} className="rounded-lg border border-slate-300 px-2.5 py-1.5" />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <select value={payForm.Mode} onChange={(e) => setPayForm((f) => ({ ...f, Mode: e.target.value }))} className="rounded-lg border border-slate-300 px-2.5 py-1.5">
                    {PAYMENT_MODES.map((m) => <option key={m} value={m}>{m}</option>)}
                  </select>
                  <input type="text" placeholder="Transaction ID" value={payForm.TransactionID} onChange={(e) => setPayForm((f) => ({ ...f, TransactionID: e.target.value }))} className="rounded-lg border border-slate-300 px-2.5 py-1.5" />
                </div>
                <input type="file" accept=".jpg,.jpeg,.png,.pdf,.webp" onChange={(e) => setPayFile(e.target.files?.[0] || null)} className="block w-full rounded-lg border border-slate-200 bg-slate-50 p-1.5 text-xs file:mr-2 file:rounded file:border-0 file:bg-navy-700 file:px-2.5 file:py-1 file:text-white" />
                <button type="submit" disabled={busy} className="rounded-lg bg-navy-700 px-4 py-2 font-semibold text-white disabled:opacity-60">Submit Payment</button>
              </form>
            </Card>
          )}
          <Card title="Payment & Verification History">
            {profile.payments.length === 0 ? (
              <p className="text-xs text-slate-500">No payments recorded.</p>
            ) : (
              <div className="space-y-3">
                {profile.payments.map((p) => (
                  <div key={p.PaymentID} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 p-3 text-xs">
                    <div>
                      <div className="font-semibold text-navy-900">{p.PaymentID} — {formatCurrency(p.Amount)} ({p.Mode})</div>
                      <div className="text-slate-500">
                        Date: {formatDate(p.Date)} • Txn: {p.TransactionID || '—'}
                        {p.VerifiedBy ? ` • Verified by ${p.VerifiedBy} on ${formatDateTime(p.VerifiedAt)}` : ''}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge value={p.Status} />
                      {p.ScreenshotFileID && (
                        <button
                          type="button"
                          onClick={() => {
                            const doc = profile.documents.find((d) => d.DocumentID === p.ScreenshotFileID || d.DriveFileID === p.ScreenshotFileID);
                            setPreviewDoc({ driveFileId: doc?.DriveFileID || p.ScreenshotFileID, fileName: doc?.FileName || `Screenshot_${p.PaymentID}` });
                          }}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-2.5 py-1 font-medium hover:bg-slate-50"
                        >
                          <Eye className="h-3.5 w-3.5" /> Screenshot
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      {activeTab === 'Joining' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {can('joining', 'C') && (
            <Card title="10. Update Joining Details">
              <form onSubmit={guarded(handleQuickJoining)} className="space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-2">
                  <input type="date" required value={joinForm.JoiningDate} onChange={(e) => setJoinForm((f) => ({ ...f, JoiningDate: e.target.value }))} className="rounded-lg border border-slate-300 px-2.5 py-1.5" />
                  <select value={joinForm.Status} onChange={(e) => setJoinForm((f) => ({ ...f, Status: e.target.value }))} className="rounded-lg border border-slate-300 px-2.5 py-1.5">
                    {JOINING_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input type="text" placeholder="Batch Code" value={joinForm.Batch} onChange={(e) => setJoinForm((f) => ({ ...f, Batch: e.target.value }))} className="rounded-lg border border-slate-300 px-2.5 py-1.5" />
                  <select value={joinForm.BankID} onChange={(e) => setJoinForm((f) => ({ ...f, BankID: e.target.value }))} className="rounded-lg border border-slate-300 px-2.5 py-1.5">
                    <option value="">Bank Partner</option>
                    {activeBanks.map((b) => <option key={b.BankID} value={b.BankID}>{b.BankName}</option>)}
                  </select>
                </div>
                <button type="submit" disabled={busy} className="rounded-lg bg-navy-700 px-4 py-2 font-semibold text-white disabled:opacity-60">Save Joining</button>
              </form>
            </Card>
          )}
          <Card title="Joining Details">
            {profile.joining.length === 0 ? (
              <p className="text-xs text-slate-500">No joining record created yet.</p>
            ) : (
              profile.joining.map((j) => (
                <dl key={j.JoiningID} className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
                  <div><dt className="text-slate-500">Joining Status</dt><dd className="mt-1"><StatusBadge value={j.Status} /></dd></div>
                  <div><dt className="text-slate-500">Joining Date</dt><dd className="font-semibold">{formatDate(j.JoiningDate)}</dd></div>
                  <div><dt className="text-slate-500">Batch</dt><dd className="font-semibold">{j.Batch || '—'}</dd></div>
                  <div><dt className="text-slate-500">Documents Verified</dt><dd className="font-semibold">{j.DocumentsVerified ? 'Yes' : 'Pending'}</dd></div>
                </dl>
              ))
            )}
          </Card>
        </div>
      )}

      {activeTab === 'Training' && (
        <Card
          title="11. 4-Month Training Progress"
          headerRight={
            <button type="button" onClick={() => navigate(`/training?candidateId=${id}`)} className="rounded-lg bg-navy-700 px-3 py-1.5 text-xs font-semibold text-white">
              Open Full 4-Month Tracker
            </button>
          }
        >
          <ProgressBar percent={trainingPct} label={`${completedMonths} of 4 months completed`} />
          {profile.training.length === 0 && can('training', 'C') && (
            <form onSubmit={guarded(handleQuickTraining)} className="mt-4 grid grid-cols-1 gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs sm:grid-cols-4">
              <input type="date" required value={trnForm.StartDate} onChange={(e) => setTrnForm((f) => ({ ...f, StartDate: e.target.value }))} className="rounded border px-2 py-1.5" />
              <input type="text" placeholder="Batch (e.g. B1)" value={trnForm.Batch} onChange={(e) => setTrnForm((f) => ({ ...f, Batch: e.target.value }))} className="rounded border px-2 py-1.5" />
              <select value={trnForm.TrainerID} onChange={(e) => setTrnForm((f) => ({ ...f, TrainerID: e.target.value }))} className="rounded border px-2 py-1.5">
                <option value="">Assign Trainer</option>
                {trainers.map((t) => <option key={t.EmployeeID} value={t.EmployeeID}>{t.Name}</option>)}
              </select>
              <button type="submit" disabled={busy} className="rounded-lg bg-navy-700 px-3 py-1.5 font-semibold text-white disabled:opacity-60">Start 4-Month Training</button>
            </form>
          )}
          <div className="mt-4 space-y-2.5">
            {profile.trainingProgress.length === 0 ? (
              <p className="text-xs text-slate-500">No monthly training logs yet.</p>
            ) : (
              profile.trainingProgress.map((m) => (
                <div key={m.ProgressID} className="rounded-lg border border-slate-200 p-3 text-xs">
                  <div className="flex items-center justify-between">
                    <strong>Month {m.MonthNo}: {m.Topics}</strong>
                    <StatusBadge value={m.MonthStatus} />
                  </div>
                  <p className="mt-1 text-slate-600">
                    Attendance: {m.AttendancePercent}% • Score: {m.AssessmentScore}% • Practical: {m.PracticalPerformance}
                  </p>
                  <p className="text-slate-500">Remarks: {m.TrainerRemarks}</p>
                </div>
              ))
            )}
          </div>
        </Card>
      )}

      {activeTab === 'Deployment' && (
        <Card title="12. Bank Partner Assignment & Deployment Status">
          <form onSubmit={handleSaveDeployment} className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Bank Partner &amp; Project</label>
              <select
                disabled={!can('candidates', 'E')}
                value={deployForm.BankID}
                onChange={(e) => setDeployForm((f) => ({ ...f, BankID: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="">Not Assigned</option>
                {banks.map((b) => (
                  <option key={b.BankID} value={b.BankID}>{b.BankName} — {b.ProjectName}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Deployment Status</label>
              <select
                disabled={!can('candidates', 'E')}
                value={deployForm.DeploymentStatus}
                onChange={(e) => setDeployForm((f) => ({ ...f, DeploymentStatus: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                {DEPLOYMENT_STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Overall Status (Manual Only)</label>
              <select
                disabled={!can('candidates', 'E')}
                value={deployForm.OverallStatus}
                onChange={(e) => setDeployForm((f) => ({ ...f, OverallStatus: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                {OVERALL_STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            {can('candidates', 'E') && (
              <div className="sm:col-span-3 flex justify-end">
                <button
                  type="submit"
                  disabled={savingDeploy}
                  className="rounded-lg bg-navy-700 px-4 py-2 text-xs font-semibold text-white hover:bg-navy-800"
                >
                  {savingDeploy ? 'Saving...' : 'Update Deployment & Status'}
                </button>
              </div>
            )}
          </form>
        </Card>
      )}

      {activeTab === 'Activity History' && (
        <Card title="Audit Trail (Append-Only)">
          {profile.activityLogs.length === 0 ? (
            <p className="text-xs text-slate-500">No activity logs yet.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {profile.activityLogs.map((log) => (
                <div key={log.ActivityID} className="py-2.5 text-xs">
                  <div className="flex justify-between font-semibold text-slate-900">
                    <span>{log.ActivityType}</span>
                    <span className="text-slate-400">{formatDateTime(log.DateTime)}</span>
                  </div>
                  <p className="text-slate-600">{log.Description}</p>
                  <p className="text-[11px] text-slate-400">
                    By {log.UpdatedBy} {log.PreviousStatus || log.NewStatus ? `• ${log.PreviousStatus || '—'} → ${log.NewStatus || '—'}` : ''}
                  </p>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      <DocumentPreviewModal
        open={Boolean(previewDoc)}
        driveFileId={previewDoc?.driveFileId}
        fileName={previewDoc?.fileName}
        onClose={() => setPreviewDoc(null)}
      />
    </div>
  );
}
