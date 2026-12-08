import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { PortalHeader } from '../components/layout/PortalHeader';
import { BrandFooter } from '../components/layout/BrandFooter';
import { QuickAddProgramModal } from '../components/modals/QuickAddProgramModal';
import { GraduationCap, LogIn, UserCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import { appConfig } from '../config/appConfig';
import { callApi } from '../services/apiClient';
import { useAuth } from '../context/AuthContext';
import { useRegistrationConfig } from '../hooks/useRegistrationConfig';
import { RegistrationForm } from '../components/student/RegistrationForm';
import { SlotBooking } from '../components/student/SlotBooking';
import { EmployabilityTest } from '../components/student/EmployabilityTest';
import { OTHER_VALUE } from '../components/student/SearchableSelect';
import {
  createIdempotencyKey,
  readFileAsBase64,
  resolveMimeType,
  toLocalDateString,
} from '../utils/helpers';

const FLOW_KEY = 'htd_student_flow_v3';

const STEPS = [
  { num: 1, label: '1. Registration' },
  { num: 2, label: '2. Free Employability Test' },
  { num: 3, label: '3. Submitted' },
];

function loadFlow() {
  try {
    const raw = sessionStorage.getItem(FLOW_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function StudentPortalPage() {
  const { user, can, isConfigured } = useAuth();
  const cfg = useRegistrationConfig();

  const saved = isConfigured ? loadFlow() : null;
  const [step, setStep] = useState(saved?.step || 1);
  const [registeredCandidate, setRegisteredCandidate] = useState(saved?.candidate || null);
  const [dashboardCode, setDashboardCode] = useState(saved?.dashboardCode || '');
  const [booked, setBooked] = useState(null);
  const [customAssessment, setCustomAssessment] = useState(null);
  const [testResult, setTestResult] = useState(saved?.testResult || null);
  const [submitting, setSubmitting] = useState(false);
  const [addProgramOpen, setAddProgramOpen] = useState(false);
  const [regStatus, setRegStatus] = useState({ open: true, message: '' });
  useEffect(() => {
    if (step !== 1) return;
    callApi('getRegistrationStatus')
      .then((s) => s && setRegStatus(s))
      .catch(() => {}); // if the check fails the server still enforces the daily limit on submit
  }, [step]);

  const registeredRef = useRef(saved?.candidate || null);
  const photoDoneRef = useRef(Boolean(saved?.photoDone));
  const idempotencyRef = useRef(createIdempotencyKey('STD'));
  const [formKey, setFormKey] = useState(0);

  // Keep the student on the same step if they refresh the page (Live mode only)
  useEffect(() => {
    if (!isConfigured) return;
    try {
      if (registeredCandidate && !booked) {
        sessionStorage.setItem(
          FLOW_KEY,
          JSON.stringify({ step, candidate: registeredCandidate, dashboardCode, testResult, photoDone: photoDoneRef.current })
        );
      } else {
        sessionStorage.removeItem(FLOW_KEY);
      }
    } catch {
      // storage unavailable
    }
  }, [step, registeredCandidate, dashboardCode, testResult, booked, isConfigured]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [step]);

  const resetForNewRegistration = () => {
    registeredRef.current = null;
    photoDoneRef.current = false;
    idempotencyRef.current = createIdempotencyKey('STD');
    setRegisteredCandidate(null);
    setBooked(null);
    setCustomAssessment(null);
    setTestResult(null);
    setDashboardCode('');
    setFormKey((k) => k + 1);
    setStep(1);
  };

  const onRegister = async (values, photoFile, { selectedProgram, slot, counsellorId }) => {
    setSubmitting(true);
    try {
      let candidate = registeredRef.current;

      if (!candidate) {
        const d = new Date();
        const prog = selectedProgram || cfg.programs.find((p) => p.ProgramCode === values.ProgramCode);
        const isOtherProgram = prog && String(prog.IsOther) === 'true';
        const finalQual = values.Qualification === 'Other' ? values.OtherQualification.trim() : values.Qualification;
        const finalStream = values.Stream === 'Other' ? values.OtherStream.trim() : values.Stream;
        const finalCollege = values.College === OTHER_VALUE ? values.OtherCollege.trim() : values.College;
        const finalDomain = values.Domain === 'Other' ? (values.OtherDomain || '').trim() : values.Domain;

        // Custom (admin-added) fields are kept together in ExtraFields
        const extra = {};
        if (finalDomain) extra.Domain = finalDomain;
        cfg.config.fields
          .filter((f) => !f.core && f.visible)
          .forEach((f) => {
            if (values[f.key] !== undefined && values[f.key] !== '') extra[f.label || f.key] = values[f.key];
          });

        const coreValues = {};
        cfg.config.fields
          .filter((f) => f.core && f.visible && f.type !== 'photo')
          .forEach((f) => {
            if (values[f.key] !== undefined) coreValues[f.key] = typeof values[f.key] === 'string' ? values[f.key].trim() : values[f.key];
          });

        const programName = prog?.Name || values.ProgramCode;
        candidate = await callApi('studentRegisterEnquiry', {
          ...coreValues,
          ProgramCode: values.ProgramCode,
          CounselledBy: counsellorId || '',
          Qualification: finalQual || '',
          Stream: finalStream || '',
          College: finalCollege || '',
          EnquiryDate: toLocalDateString(d),
          EnquiryTime: d.toTimeString().slice(0, 5),
          ProgramInterested: isOtherProgram ? `Other: ${values.ProgramOther.trim()}` : programName,
          ProgramEnquired: isOtherProgram ? `Other: ${values.ProgramOther.trim()}` : programName,
          ProgramSuggested: values.ProgramCode,
          ProgramOther: isOtherProgram ? values.ProgramOther.trim() : '',
          DashboardCode: prog?.DashboardCode || '',
          ExtraFields: JSON.stringify(extra),
          idempotencyKey: idempotencyRef.current,
        });
        registeredRef.current = candidate;
        setRegisteredCandidate(candidate);
        setDashboardCode(candidate.DashboardCode || prog?.DashboardCode || '');
      }

      if (photoFile && !photoDoneRef.current) {
        const base64Data = await readFileAsBase64(photoFile);
        await callApi('uploadStudentDocument', {
          CandidateID: candidate.CandidateID,
          Category: 'Candidate Photo',
          FileName: photoFile.name,
          MimeType: resolveMimeType(photoFile),
          SizeKB: Math.max(1, Math.round(photoFile.size / 1024)),
          Base64Data: base64Data,
          idempotencyKey: createIdempotencyKey('SPH'),
        });
        photoDoneRef.current = true;
      }

      if (slot?.date && slot?.time && !booked) {
        try {
          const b = await callApi('bookCounsellingSlot', { CandidateID: candidate.CandidateID, SlotDate: slot.date, SlotTime: slot.time });
          setBooked({ ...b, CounsellorName: b.CounsellorName || candidate.CounsellorName });
        } catch (slotErr) {
          toast.error((slotErr.message || 'Slot could not be booked') + ' You can choose another slot after the test.', { duration: 6000 });
        }
      }

      toast.success(`Registered! Your Candidate ID is ${candidate.CandidateID}`);
      await goToTest(candidate);
    } catch (err) {
      const hint = registeredRef.current
        ? ' Your registration is saved — press Submit again to retry the photo upload.'
        : '';
      toast.error((err.message || 'Unable to register enquiry') + hint, { duration: 6000 });
    } finally {
      setSubmitting(false);
    }
  };

  const goToTest = async (cand = registeredCandidate) => {
    // If staff added a published assessment (with questions) for this program, use that paper instead of the auto 30-question test
    try {
      const asms = await callApi('getPublishedAssessmentsForStudent', { programCode: cand.ProgramCode });
      for (const asm of asms || []) {
        const qs = await callApi('getQuestions', { assessmentId: asm.AssessmentID, forCandidate: true }, { user: { role: 'Candidate', name: cand.Name } });
        if (qs && qs.length > 0) {
          setCustomAssessment(asm);
          break;
        }
      }
    } catch {
      // fall back to the auto-generated test
    }
    setStep(2);
  };

  const finishedPercent = testResult ? Math.round(testResult.percentage) : 0;
  const counsellorName = registeredCandidate?.CounsellorName;

  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-b from-slate-50 to-slate-100/70">
      <PortalHeader
        notice="Admissions open · Free Employability Test & Career Counselling"
        tagline="Candidate Registration & Free Employability Test"
        to={user ? '/dashboard' : '/login'}
        label={user ? 'Go to ERP Dashboard' : 'Staff / Admin Login'}
        shortLabel={user ? 'ERP' : 'Staff'}
        icon={LogIn}
      />

      <main className="mx-auto w-full max-w-4xl flex-1 px-3 py-5 sm:px-6 sm:py-8">
        <ol className="mb-5 grid grid-cols-3 gap-1.5 sm:mb-8 sm:gap-2" aria-label="Progress">
          {STEPS.map((s) => (
            <li
              key={s.num}
              aria-current={step === s.num ? 'step' : undefined}
              className={`rounded-xl border px-1.5 py-2 text-center text-[11px] leading-tight font-semibold sm:px-3 sm:py-2.5 sm:text-xs ${
                step === s.num
                  ? 'border-accent-500 bg-accent-50 text-accent-600'
                  : step > s.num
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                  : 'border-slate-200 bg-white text-slate-400'
              }`}
            >
              {s.label}
            </li>
          ))}
        </ol>

        {/* STEP 1 */}
        {step === 1 && !regStatus.open && (
          <div className="mx-auto mt-6 max-w-xl rounded-2xl border border-amber-300 bg-amber-50 p-6 text-center text-sm text-amber-900">
            <div className="mb-2 text-lg font-bold">Registrations are full for today</div>
            <p>{regStatus.message}</p>
          </div>
        )}
        {step === 1 && regStatus.open && (
          <RegistrationForm
            key={formKey}
            config={cfg.config}
            programs={cfg.programs}
            dashboards={cfg.dashboards}
            colleges={cfg.colleges}
            streams={cfg.streams}
            domains={cfg.domains}
            loading={cfg.loading}
            submitting={submitting}
            canAddProgram={can('programs', 'C')}
            onAddProgram={() => setAddProgramOpen(true)}
            onSubmit={onRegister}
          />
        )}

        {/* STEP 2 */}
        {step === 2 && registeredCandidate && (
          <EmployabilityTest
            candidate={registeredCandidate}
            dashboardCode={dashboardCode}
            customAssessment={customAssessment}
            onComplete={(res) => {
              setTestResult(res);
              setStep(3);
            }}
          />
        )}

        {/* STEP 3 */}
        {step === 3 && registeredCandidate && (
          <div className="rounded-2xl border border-emerald-200 bg-white p-6 text-center shadow-xs sm:p-8">
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
              <GraduationCap className="h-7 w-7" />
            </div>
            <h2 className="text-xl font-bold text-navy-900">{booked ? 'All set — see you at counselling!' : 'Registration & Test Completed!'}</h2>
            <p className="mt-2 text-sm text-slate-600">
              Thank you, <strong>{registeredCandidate.Name}</strong>. Your Candidate ID is{' '}
              <span className="rounded bg-navy-50 px-2 py-0.5 font-mono font-bold text-navy-800">{registeredCandidate.CandidateID}</span>.
            </p>

            {testResult && (
              <div className="mx-auto mt-5 max-w-md rounded-xl border border-slate-200 bg-slate-50 p-4 text-left">
                <div className="flex items-center gap-4">
                  <div
                    className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full text-lg font-extrabold text-navy-900"
                    style={{ background: `conic-gradient(#f97316 ${finishedPercent * 3.6}deg, #e2e8f0 0deg)` }}
                    aria-label={`Score ${finishedPercent} percent`}
                  >
                    <span className="flex h-16 w-16 items-center justify-center rounded-full bg-white">{finishedPercent}%</span>
                  </div>
                  <div className="text-xs text-slate-700">
                    <div className="text-sm font-bold text-navy-900">Your Employability Score</div>
                    <div className="mt-0.5">
                      {testResult.correct} of {testResult.total} correct · {testResult.attempted} attempted
                    </div>
                  </div>
                </div>
                {testResult.bySection && (
                  <div className="mt-3 space-y-1.5">
                    {Object.entries(testResult.bySection).map(([k, v]) => (
                      <div key={k} className="flex items-center gap-2 text-[11px]">
                        <span className="w-40 shrink-0 text-slate-600">{v.label}</span>
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200">
                          <div className="h-full rounded-full bg-navy-600" style={{ width: `${v.total ? (v.correct / v.total) * 100 : 0}%` }} />
                        </div>
                        <span className="w-10 text-right font-semibold text-slate-700">
                          {v.correct}/{v.total}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            <SlotBooking candidate={registeredCandidate} booked={booked} onBooked={setBooked} />
            {counsellorName && !booked && (
              <p className="mt-3 inline-flex items-center gap-1.5 text-xs text-slate-600">
                <UserCheck className="h-4 w-4 text-emerald-600" /> Your counsellor: <strong>{counsellorName}</strong>
              </p>
            )}
            <p className="mt-3 text-[11px] text-slate-500">Please note down your Candidate ID for future reference.</p>
            <div className="no-print mt-5 flex flex-wrap items-center justify-center gap-2">
              <button type="button" onClick={() => window.print()} className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                Print / Save Acknowledgement
              </button>
              <button type="button" onClick={resetForNewRegistration} className="rounded-lg bg-navy-700 px-4 py-2 text-xs font-semibold text-white hover:bg-navy-800">
                Register Another Candidate
              </button>
            </div>
          </div>
        )}
      </main>

      <QuickAddProgramModal
        open={addProgramOpen}
        onClose={() => setAddProgramOpen(false)}
        onCreated={() => {
          cfg.reload();
        }}
      />
      <BrandFooter />
    </div>
  );
}
