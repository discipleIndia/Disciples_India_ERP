import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, Clock, Flag, Loader2, Play } from 'lucide-react';
import toast from 'react-hot-toast';
import { callApi } from '../../services/apiClient';
import { createIdempotencyKey } from '../../utils/helpers';
import {
  TEST_DURATION_MIN,
  TEST_SECTIONS,
  TEST_TOTAL_QUESTIONS,
  generateEmployabilityTest,
  gradeEmployabilityTest,
} from '../../utils/testBank';

const SECTION_LABEL = Object.fromEntries(TEST_SECTIONS.map((s) => [s.key, s.label]));

const formatTimer = (sec) => `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;

/**
 * Free Employability Test.
 *  - Default: 30 auto-generated questions (5 English + 5 General Awareness + 10 Interview Skills + 10 Aptitude),
 *    marked out of 100%.
 *  - If staff added a published assessment with questions for the program, that custom paper is used instead.
 */
export function EmployabilityTest({ candidate, dashboardCode, customAssessment, onComplete }) {
  const [phase, setPhase] = useState('intro'); // intro | loading | running | submitting
  const [agreed, setAgreed] = useState(false);
  const [test, setTest] = useState(null); // { questions, source, startedAt, durationSec }
  const [answers, setAnswers] = useState({});
  const [flagged, setFlagged] = useState({});
  const [index, setIndex] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const submittingRef = useRef(false);
  const autoTriedRef = useRef(false);
  const idemRef = useRef(createIdempotencyKey('EMT'));

  const isCustom = Boolean(customAssessment);
  const totalQuestions = isCustom ? null : TEST_TOTAL_QUESTIONS;
  const durationMin = isCustom ? Number(customAssessment.DurationMin || 20) : TEST_DURATION_MIN;

  const start = async () => {
    setPhase('loading');
    try {
      let questions;
      let source;
      if (isCustom) {
        const qs = await callApi(
          'getQuestions',
          { assessmentId: customAssessment.AssessmentID, forCandidate: true },
          { user: { role: 'Candidate', name: candidate.Name } }
        );
        questions = (qs || []).map((q) => ({ ...q, Section: 'aptitude' }));
        source = 'Custom (staff-added) questions';
        if (!questions.length) throw new Error('empty');
      } else {
        const gen = await generateEmployabilityTest(dashboardCode);
        questions = gen.questions;
        source = gen.source;
      }
      setTest({ questions, source, startedAt: new Date().toISOString() });
      setSecondsLeft(durationMin * 60);
      setPhase('running');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch {
      toast.error('Could not prepare the test. Please check your internet connection and try again.');
      setPhase('intro');
    }
  };

  const finish = useCallback(
    async (snapshot) => {
      if (!snapshot || submittingRef.current) return;
      submittingRef.current = true;
      setPhase('submitting');
      try {
        let result;
        if (isCustom) {
          const res = await callApi(
            'submitAssessment',
            {
              CandidateID: candidate.CandidateID,
              AssessmentID: customAssessment.AssessmentID,
              StartedAt: snapshot.test.startedAt,
              answers: snapshot.answers,
              idempotencyKey: idemRef.current,
            },
            { user: { role: 'Candidate', name: candidate.Name } }
          );
          result = {
            custom: true,
            percentage: Number(res.Percentage || 0),
            correct: Number(res.Correct ?? 0),
            total: Number(res.TotalQuestions || snapshot.test.questions.length),
            attempted: Number(res.Attempted || 0),
            bySection: null,
            raw: res,
          };
        } else {
          const graded = gradeEmployabilityTest(snapshot.test.questions, snapshot.answers);
          await callApi('submitEmployabilityTest', {
            CandidateID: candidate.CandidateID,
            DashboardCode: dashboardCode,
            StartedAt: snapshot.test.startedAt,
            Source: snapshot.test.source,
            Results: graded,
            idempotencyKey: idemRef.current,
          });
          result = { ...graded, custom: false };
        }
        toast.success('Test submitted!');
        onComplete(result);
      } catch (err) {
        submittingRef.current = false;
        setPhase('running');
        toast.error(err.message || 'Could not submit the test. Check your connection and press Submit again.');
      }
    },
    [candidate, customAssessment, dashboardCode, isCustom, onComplete]
  );

  // Countdown
  useEffect(() => {
    if (phase !== 'running') return undefined;
    const t = setInterval(() => setSecondsLeft((s) => (s > 0 ? s - 1 : 0)), 1000);
    return () => clearInterval(t);
  }, [phase]);

  // Auto-submit at zero
  useEffect(() => {
    if (phase === 'running' && test && secondsLeft <= 0 && !autoTriedRef.current) {
      autoTriedRef.current = true; // if the auto-submit fails (offline) the student retries manually
      toast('Time is up! Submitting your test…', { icon: '⏰' });
      finish({ test, answers });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [secondsLeft, phase]);

  // Warn before closing the tab mid-test
  useEffect(() => {
    if (phase !== 'running') return undefined;
    const handler = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [phase]);

  const confirmSubmit = () => {
    // numbers (1-based) of the questions that really have no answer
    const missing = [];
    test.questions.forEach((q, i) => {
      const a = answers[q.QuestionID];
      if (a === undefined || a === null || String(a).trim() === '') missing.push(i + 1);
    });
    if (missing.length > 0) {
      const list = missing.length > 6 ? `${missing.slice(0, 6).join(', ')} …` : missing.join(', ');
      const one = missing.length === 1;
      const goBack = window.confirm(
        `Question ${list} ${one ? 'is' : 'are'} not answered yet.\n\nPress OK to go to ${one ? 'it' : 'the first one'} and answer.\nPress Cancel to submit without answering ${one ? 'it' : 'them'} (cannot be changed later).`
      );
      if (goBack) {
        setIndex(missing[0] - 1);
        return;
      }
    } else if (!window.confirm('Submit your test now? You cannot change answers after submitting.')) {
      return;
    }
    finish({ test, answers });
  };

  /* ---------------------------- INTRO / INSTRUCTIONS ---------------------------- */
  if (phase === 'intro' || phase === 'loading') {
    return (
      <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-8">
        <div className="border-b border-slate-100 pb-4">
          <h2 className="text-lg font-bold text-navy-900">Free Employability Test — Instructions</h2>
          <p className="mt-1 text-xs text-slate-600">
            Candidate: <strong>{candidate.Name}</strong> ({candidate.CandidateID}). Please read the instructions carefully before you begin.
          </p>
        </div>

        {isCustom ? (
          <div className="rounded-xl border border-slate-200 p-4 text-sm">
            <div className="font-bold text-navy-900">{customAssessment.Title}</div>
            <div className="mt-1 text-xs text-slate-600">
              Duration: {durationMin} minutes · Total marks: {customAssessment.TotalMarks} · Pass mark: {customAssessment.PassPercent}%
            </div>
          </div>
        ) : (
          <div className="overflow-hidden rounded-xl border border-slate-200">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-4 py-2 font-semibold">Section</th>
                  <th className="px-4 py-2 text-right font-semibold">Questions</th>
                </tr>
              </thead>
              <tbody>
                {TEST_SECTIONS.map((s) => (
                  <tr key={s.key} className="border-t border-slate-100">
                    <td className="px-4 py-2 text-slate-800">{s.label}</td>
                    <td className="px-4 py-2 text-right font-semibold text-navy-800">{s.count}</td>
                  </tr>
                ))}
                <tr className="border-t border-slate-200 bg-navy-50/60">
                  <td className="px-4 py-2 font-bold text-navy-900">Total</td>
                  <td className="px-4 py-2 text-right font-bold text-navy-900">{totalQuestions}</td>
                </tr>
              </tbody>
            </table>
          </div>
        )}

        <ul className="space-y-2 text-xs text-slate-700">
          {[
            `Total time: ${durationMin} minutes. The timer starts as soon as you press “Start Test” and the test is submitted automatically when time ends.`,
            isCustom
              ? 'Marks are shown for every question. Your score is converted to a percentage.'
              : 'Every question carries 1 mark. There is no negative marking. Your score is converted to a percentage out of 100.',
            'You can move between questions, change answers and use “Mark for Review” before you submit.',
            'Do not refresh, close or go back in the browser during the test — your progress will be lost.',
            'Use a stable internet connection. This is a one-time test for your registration.',
            'Answer honestly and by yourself. Your counsellor will use the result to guide you.',
          ].map((t) => (
            <li key={t} className="flex gap-2">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <span>{t}</span>
            </li>
          ))}
        </ul>

        <label className="flex cursor-pointer items-start gap-2 rounded-lg bg-slate-50 p-3 text-xs text-slate-700">
          <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="mt-0.5" />I have read and understood the instructions and I am ready to start the test.
        </label>

        <div className="flex justify-end">
          <button
            type="button"
            disabled={!agreed || phase === 'loading'}
            onClick={start}
            className="inline-flex items-center gap-2 rounded-xl bg-accent-500 px-6 py-3 text-sm font-semibold text-white hover:bg-accent-600 disabled:opacity-50 sm:py-2.5"
          >
            {phase === 'loading' ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Preparing your questions…
              </>
            ) : (
              <>
                <Play className="h-4 w-4" /> Start Test
              </>
            )}
          </button>
        </div>
        {phase === 'loading' && !isCustom && <p className="text-right text-[11px] text-slate-500">Fetching fresh questions — this can take up to 15 seconds.</p>}
      </div>
    );
  }

  /* ---------------------------- RUNNING ---------------------------- */
  const q = test.questions[index];
  const val = answers[q.QuestionID] || '';
  const setAnswer = (v) => setAnswers((a) => ({ ...a, [q.QuestionID]: v }));
  const answeredCount = test.questions.filter((x) => answers[x.QuestionID]).length;
  const submitting = phase === 'submitting';

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-6 lg:col-span-3">
        <div className="mb-4 flex items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div className="min-w-0">
            <h2 className="truncate text-sm font-bold text-navy-900">{isCustom ? customAssessment.Title : 'Free Employability Test'}</h2>
            <p className="truncate text-xs text-slate-500">
              {candidate.Name} ({candidate.CandidateID}) · {answeredCount}/{test.questions.length} answered
            </p>
          </div>
          <div
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 font-mono text-xs font-bold ${
              secondsLeft <= 120 ? 'animate-pulse bg-rose-600 text-white' : 'bg-rose-50 text-rose-700'
            }`}
            role="timer"
            aria-label="Time remaining"
          >
            <Clock className="h-3.5 w-3.5" />
            {formatTimer(secondsLeft)}
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
            <span>
              Question {index + 1} of {test.questions.length}
              {!isCustom && q.Section && <span className="ml-2 rounded-full bg-navy-50 px-2 py-0.5 text-[10px] font-semibold text-navy-700">{SECTION_LABEL[q.Section]}</span>}
            </span>
            <button
              type="button"
              onClick={() => setFlagged((s) => ({ ...s, [q.QuestionID]: !s[q.QuestionID] }))}
              className={`inline-flex items-center gap-1 rounded px-2 py-1 font-medium ${flagged[q.QuestionID] ? 'bg-amber-100 text-amber-800' : 'text-slate-600 hover:bg-slate-100'}`}
            >
              <Flag className="h-3.5 w-3.5" /> Mark for Review
            </button>
          </div>

          <div className="text-base font-semibold text-slate-900">{q.Question}</div>

          {q.QuestionType === 'Short Answer' ? (
            <textarea rows={4} value={val} onChange={(e) => setAnswer(e.target.value)} placeholder="Type your answer…" className="w-full rounded-lg border border-slate-300 p-3 text-sm" />
          ) : (
            <div className="space-y-2">
              {(q.QuestionType === 'True/False' ? ['True', 'False'] : [q.OptionA, q.OptionB, q.OptionC, q.OptionD].filter(Boolean)).map((opt) => (
                <label
                  key={opt}
                  className={`flex cursor-pointer items-center gap-2.5 rounded-lg border p-3 text-sm hover:bg-slate-50 ${val === opt ? 'border-navy-500 bg-navy-50/60' : 'border-slate-200'}`}
                >
                  <input type="radio" name={q.QuestionID} checked={val === opt} onChange={() => setAnswer(opt)} />
                  <span>{opt}</span>
                </label>
              ))}
            </div>
          )}

          <div className="flex items-center justify-between pt-3">
            <button type="button" disabled={index === 0} onClick={() => setIndex((i) => i - 1)} className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium disabled:opacity-40">
              Previous
            </button>
            {index < test.questions.length - 1 ? (
              <button type="button" onClick={() => setIndex((i) => i + 1)} className="rounded-lg bg-navy-700 px-4 py-2 text-xs font-semibold text-white">
                Next
              </button>
            ) : (
              <button type="button" disabled={submitting} onClick={confirmSubmit} className="rounded-lg bg-accent-500 px-5 py-2 text-xs font-semibold text-white hover:bg-accent-600 disabled:opacity-60">
                {submitting ? 'Submitting…' : 'Submit Test'}
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <h3 className="mb-3 text-xs font-bold text-navy-900">Question Navigator</h3>
        <div className="grid grid-cols-6 gap-2 sm:grid-cols-10 lg:grid-cols-5">
          {test.questions.map((x, idx) => (
            <button
              key={x.QuestionID}
              type="button"
              onClick={() => setIndex(idx)}
              aria-label={`Go to question ${idx + 1}`}
              className={`rounded-lg border py-2 text-xs font-bold ${
                index === idx
                  ? 'border-navy-700 ring-2 ring-navy-500'
                  : flagged[x.QuestionID]
                  ? 'border-amber-300 bg-amber-100 text-amber-900'
                  : answers[x.QuestionID]
                  ? 'border-emerald-300 bg-emerald-100 text-emerald-900'
                  : 'border-slate-200 bg-white text-slate-600'
              }`}
            >
              {idx + 1}
            </button>
          ))}
        </div>
        <div className="mt-4 space-y-1.5 text-[11px] text-slate-600">
          <div className="flex items-center gap-2"><span className="h-3 w-3 rounded border border-emerald-300 bg-emerald-100" /> Answered</div>
          <div className="flex items-center gap-2"><span className="h-3 w-3 rounded border border-amber-300 bg-amber-100" /> Marked for review</div>
          <div className="flex items-center gap-2"><span className="h-3 w-3 rounded border border-slate-200 bg-white" /> Not answered</div>
        </div>
        <button type="button" disabled={submitting} onClick={confirmSubmit} className="mt-4 w-full rounded-lg bg-accent-500 py-2 text-xs font-semibold text-white hover:bg-accent-600 disabled:opacity-60">
          {submitting ? 'Submitting…' : 'Finish & Submit'}
        </button>
        {secondsLeft <= 120 && (
          <p className="mt-3 flex items-start gap-1.5 text-[11px] text-rose-700">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" /> Less than 2 minutes left.
          </p>
        )}
      </div>
    </div>
  );
}
