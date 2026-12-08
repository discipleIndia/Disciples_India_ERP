import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  Clock,
  Download,
  Eye,
  FileSpreadsheet,
  Flag,
  Play,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { assessmentService } from '../services/assessmentService';
import { candidateService } from '../services/candidateService';
import { useMasterData } from '../hooks/useMasterData';
import { useAuth } from '../context/AuthContext';
import { Card, ErrorState, PageHeader, SkeletonRows, StatusBadge } from '../components/common/UIPrimitives';
import { ConfirmModal } from '../components/modals/ConfirmModal';
import {
  ASSESSMENT_CATEGORIES,
  QUESTION_DIFFICULTIES,
  QUESTION_TYPES,
} from '../utils/constants';
import { createIdempotencyKey, formatDateTime, parseQuestionsCsv } from '../utils/helpers';

export function AssessmentsPage() {
  const [searchParams] = useSearchParams();
  const { activePrograms } = useMasterData();
  const { can } = useAuth();

  const [tab, setTab] = useState('assessments'); // assessments | questions | test | evaluate
  const [assessments, setAssessments] = useState([]);
  const [candidates, setCandidates] = useState([]);
  const [attempts, setAttempts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [selectedAsmId, setSelectedAsmId] = useState('');
  const [questions, setQuestions] = useState([]);

  // New assessment form
  const [newAsm, setNewAsm] = useState({
    ProgramCode: '',
    Category: ASSESSMENT_CATEGORIES[0],
    Title: '',
    DurationMin: 30,
    PassPercent: 60,
    Published: true,
  });

  // New question form
  const [newQ, setNewQ] = useState({
    QuestionType: 'MCQ',
    Question: '',
    OptionA: '',
    OptionB: '',
    OptionC: '',
    OptionD: '',
    CorrectAnswer: '',
    Marks: 5,
    Difficulty: 'Medium',
  });
  const [csvText, setCsvText] = useState('');
  const [csvErrors, setCsvErrors] = useState([]);
  const [csvPreviewCount, setCsvPreviewCount] = useState(0);

  const downloadSampleFormat = () => {
    const sampleCsv = [
      'QuestionType,Question,OptionA,OptionB,OptionC,OptionD,CorrectAnswer,Marks,Difficulty',
      'MCQ,"What does KYC stand for in banking?",Keep Your Credit,Know Your Customer,Key Yield Calculation,None of the above,Know Your Customer,5,Easy',
      'True/False,"CASA stands for Current Account and Savings Account.",True,False,,,True,5,Easy',
      'Short Answer,"Briefly explain why Anti-Money Laundering (AML) checks are important.",,,,,,5,Medium',
    ].join('\n');
    const blob = new Blob([sampleCsv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'question_bank_sample_format.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success('Sample format CSV downloaded');
  };

  const handleCsvFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = String(reader.result || '');
      setCsvText(content);
      const parsed = parseQuestionsCsv(content);
      setCsvErrors(parsed.errors);
      setCsvPreviewCount(parsed.rows.length);
      if (parsed.rows.length > 0) {
        toast.success(`Loaded ${parsed.rows.length} valid question(s) from ${file.name}`);
      } else {
        toast.error('No valid question rows found in uploaded CSV');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  // Online Test runner state
  const [testState, setTestState] = useState(null); // { assessment, candidateId, questions, answers, flagged, currentIndex, secondsLeft, startedAt, result }
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const [testCandidateId, setTestCandidateId] = useState(searchParams.get('candidateId') || '');

  // Manual Evaluation state
  const [evalTarget, setEvalTarget] = useState(null); // { attempt, answers, grades }

  const submittingTestRef = useRef(false);
  const selectedAsmRef = useRef(selectedAsmId);
  selectedAsmRef.current = selectedAsmId;

  const loadAll = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    setError(null);
    try {
      const [asms, cands, atts] = await Promise.all([
        assessmentService.list(),
        candidateService.list({ page: 1, pageSize: 200 }),
        assessmentService.getAttempts(),
      ]);
      setAssessments(asms || []);
      setCandidates(cands?.items || []);
      setAttempts(atts || []);
      if (!selectedAsmRef.current && asms?.length) setSelectedAsmId(asms[0].AssessmentID);
    } catch (err) {
      setError(err.message || 'Failed to load employability tests');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (!selectedAsmId) return;
    assessmentService.getQuestions({ assessmentId: selectedAsmId }).then(setQuestions).catch(() => {});
  }, [selectedAsmId]);

  // Countdown timer for active online test (ASM-06, ASM-11)
  useEffect(() => {
    if (!testState || testState.result) return;
    const timer = setInterval(() => {
      setTestState((prev) => {
        if (!prev || prev.result || prev.secondsLeft <= 0) return prev;
        return { ...prev, secondsLeft: prev.secondsLeft - 1 };
      });
    }, 1000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [testState?.startedAt, testState?.result]);

  // Auto-submit exactly once when time runs out
  useEffect(() => {
    if (testState && !testState.result && testState.secondsLeft <= 0 && !submittingTestRef.current) {
      toast('Time is up! Auto-submitting the test...', { icon: '⏰' });
      handleFinalSubmitTest(testState);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [testState?.secondsLeft, testState?.result]);

  const handleCreateAssessment = async (e) => {
    e.preventDefault();
    try {
      const created = await assessmentService.create(newAsm);
      toast.success('Employability test created');
      setNewAsm((p) => ({ ...p, Title: '' }));
      setSelectedAsmId(created.AssessmentID);
      loadAll({ silent: true });
    } catch (err) {
      toast.error(err.message);
    }
  };

  const togglePublish = async (asm) => {
    try {
      await assessmentService.update({ AssessmentID: asm.AssessmentID, Published: !asm.Published });
      toast.success(asm.Published ? 'Employability test unpublished' : 'Employability test published');
      loadAll({ silent: true });
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleAddQuestion = async (e) => {
    e.preventDefault();
    const asm = assessments.find((a) => a.AssessmentID === selectedAsmId);
    if (!asm) return toast.error('Select an employability test first');
    try {
      await assessmentService.saveQuestion({
        ...newQ,
        AssessmentID: asm.AssessmentID,
        ProgramCode: asm.ProgramCode,
        AssessmentType: asm.Category,
        Active: true,
      });
      toast.success('Question saved');
      setNewQ({
        QuestionType: 'MCQ',
        Question: '',
        OptionA: '',
        OptionB: '',
        OptionC: '',
        OptionD: '',
        CorrectAnswer: '',
        Marks: 5,
        Difficulty: 'Medium',
      });
      const qs = await assessmentService.getQuestions({ assessmentId: asm.AssessmentID });
      setQuestions(qs);
      loadAll({ silent: true });
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleBulkCsv = async () => {
    const asm = assessments.find((a) => a.AssessmentID === selectedAsmId);
    if (!asm) return toast.error('Select an employability test first');
    const parsed = parseQuestionsCsv(csvText);
    setCsvErrors(parsed.errors);
    if (parsed.rows.length === 0) {
      toast.error('No valid questions found in CSV');
      return;
    }
    try {
      const res = await assessmentService.bulkUploadQuestions({
        AssessmentID: asm.AssessmentID,
        ProgramCode: asm.ProgramCode,
        AssessmentType: asm.Category,
        rows: parsed.rows,
      });
      toast.success(`Imported ${res.savedCount} question(s)`);
      if (parsed.errors.length === 0) {
        setCsvText('');
        setCsvPreviewCount(0);
      }
      const qs = await assessmentService.getQuestions({ assessmentId: asm.AssessmentID });
      setQuestions(qs);
      loadAll({ silent: true });
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDeleteQuestion = async (qId) => {
    if (!window.confirm(`Delete question ${qId}? This cannot be undone.`)) return;
    try {
      await assessmentService.deleteQuestion(qId);
      toast.success('Question deleted');
      const qs = await assessmentService.getQuestions({ assessmentId: selectedAsmId });
      setQuestions(qs);
      loadAll({ silent: true });
    } catch (err) {
      toast.error(err.message);
    }
  };

  const startOnlineTest = async (asm) => {
    if (!testCandidateId) {
      toast.error('Please select a candidate before starting the test.');
      return;
    }
    try {
      // ASM-07 & SEC-06: fetch questions with forCandidate=true so CorrectAnswer is withheld
      const qs = await assessmentService.getQuestions({ assessmentId: asm.AssessmentID, forCandidate: true });
      if (!qs.length) {
        toast.error('This employability test has no active questions yet.');
        return;
      }
      setTestState({
        assessment: asm,
        candidateId: testCandidateId,
        questions: qs,
        answers: {},
        flagged: {},
        currentIndex: 0,
        secondsLeft: Number(asm.DurationMin || 30) * 60,
        startedAt: new Date().toISOString(),
        idempotencyKey: createIdempotencyKey('TEST'),
        result: null,
      });
      setTab('test');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleFinalSubmitTest = async (stateSnapshot = testState) => {
    if (!stateSnapshot || stateSnapshot.result || submittingTestRef.current) return;
    submittingTestRef.current = true;
    setConfirmSubmit(false);
    try {
      const attempt = await assessmentService.submit(
        {
          CandidateID: stateSnapshot.candidateId,
          AssessmentID: stateSnapshot.assessment.AssessmentID,
          StartedAt: stateSnapshot.startedAt,
          answers: stateSnapshot.answers,
        },
        stateSnapshot.idempotencyKey
      );
      setTestState((prev) => (prev ? { ...prev, result: attempt } : prev));
      toast.success('Test submitted & scored');
      loadAll({ silent: true });
    } catch (err) {
      toast.error(err.message || 'Submission failed');
    } finally {
      submittingTestRef.current = false;
    }
  };

  const openEvaluation = async (attempt) => {
    try {
      const detail = await assessmentService.getAttempts({ attemptId: attempt.AttemptID });
      const qs = await assessmentService.getQuestions({ assessmentId: attempt.AssessmentID });
      const qMap = {};
      qs.forEach((q) => { qMap[q.QuestionID] = q; });
      const grades = {};
      (detail.answers || []).forEach((a) => {
        grades[a.AnswerID] = a.MarksAwarded || 0;
      });
      setEvalTarget({ attempt, answers: detail.answers || [], qMap, grades });
    } catch (err) {
      toast.error(err.message);
    }
  };

  const saveEvaluation = async () => {
    if (!evalTarget) return;
    try {
      await assessmentService.saveManualEvaluation({
        AttemptID: evalTarget.attempt.AttemptID,
        answerGrades: evalTarget.grades,
      });
      toast.success('Manual evaluation finalized');
      setEvalTarget(null);
      loadAll({ silent: true });
    } catch (err) {
      toast.error(err.message);
    }
  };

  const formatTimer = (sec) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Employability Test & Question Bank"
        subtitle="Employability tests, CSV question import, timed online test & manual short-answer evaluation"
      />

      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2">
        {[
          { id: 'assessments', label: 'Employability Tests' },
          { id: 'questions', label: 'Question Bank & CSV' },
          { id: 'test', label: 'Candidate Test Runner' },
          { id: 'evaluate', label: `Attempts & Evaluation (${attempts.filter((a) => a.EvalStatus === 'Pending Evaluation').length} Pending)` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
              tab === t.id ? 'bg-navy-700 text-white' : 'bg-white text-slate-700 hover:bg-slate-100'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <SkeletonRows rows={6} />
      ) : error ? (
        <ErrorState message={error} onRetry={loadAll} />
      ) : (
        <>
          {tab === 'assessments' && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
              {can('assessments', 'C') && (
                <Card title="Create Employability Test">
                  <form onSubmit={handleCreateAssessment} className="space-y-3 text-xs">
                    <div>
                      <label className="mb-1 block font-medium">Program *</label>
                      <select
                        required
                        value={newAsm.ProgramCode}
                        onChange={(e) => setNewAsm((p) => ({ ...p, ProgramCode: e.target.value }))}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      >
                        <option value="">Select Program</option>
                        {activePrograms.map((p) => (
                          <option key={p.ProgramCode} value={p.ProgramCode}>{p.Name}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block font-medium">Category *</label>
                      <select
                        value={newAsm.Category}
                        onChange={(e) => setNewAsm((p) => ({ ...p, Category: e.target.value }))}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      >
                        {ASSESSMENT_CATEGORIES.map((c) => (
                          <option key={c} value={c}>{c}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block font-medium">Test Title *</label>
                      <input
                        type="text"
                        required
                        value={newAsm.Title}
                        onChange={(e) => setNewAsm((p) => ({ ...p, Title: e.target.value }))}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="mb-1 block font-medium">Duration (Min)</label>
                        <input
                          type="number"
                          min={5}
                          value={newAsm.DurationMin}
                          onChange={(e) => setNewAsm((p) => ({ ...p, DurationMin: Number(e.target.value) }))}
                          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block font-medium">Pass %</label>
                        <input
                          type="number"
                          min={1}
                          max={100}
                          value={newAsm.PassPercent}
                          onChange={(e) => setNewAsm((p) => ({ ...p, PassPercent: Number(e.target.value) }))}
                          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                        />
                      </div>
                    </div>
                    <button type="submit" className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-navy-700 py-2 text-xs font-semibold text-white hover:bg-navy-800">
                      <Plus className="h-4 w-4" /> Create Employability Test
                    </button>
                  </form>
                </Card>
              )}

              <div className={can('assessments', 'C') ? 'lg:col-span-2' : 'lg:col-span-3'}>
                <Card
                  title="Configured Employability Tests"
                  headerRight={
                    <div className="flex items-center gap-2 text-xs">
                      <select
                        value={testCandidateId}
                        onChange={(e) => setTestCandidateId(e.target.value)}
                        className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                      >
                        <option value="">Select Candidate for Test...</option>
                        {candidates.map((c) => (
                          <option key={c.CandidateID} value={c.CandidateID}>
                            {c.CandidateID} — {c.Name}
                          </option>
                        ))}
                      </select>
                    </div>
                  }
                >
                  <div className="space-y-3">
                    {assessments.map((a) => (
                      <div key={a.AssessmentID} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-4 text-xs">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-navy-700">{a.AssessmentID}</span>
                            <span className="font-bold text-slate-900">{a.Title}</span>
                            <StatusBadge value={a.Published ? 'Active' : 'Draft'} />
                          </div>
                          <div className="mt-1 text-slate-500">
                            {a.ProgramCode} • {a.Category} • {a.DurationMin} mins • Pass {a.PassPercent}% • Total Marks: {a.TotalMarks}
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedAsmId(a.AssessmentID);
                              setTab('questions');
                            }}
                            className="rounded-lg border border-slate-300 px-2.5 py-1.5 font-medium hover:bg-slate-50"
                          >
                            Questions
                          </button>
                          {can('assessments', 'E') && (
                            <button
                              type="button"
                              onClick={() => togglePublish(a)}
                              className="rounded-lg border border-slate-300 px-2.5 py-1.5 font-medium hover:bg-slate-50"
                            >
                              {a.Published ? 'Unpublish' : 'Publish'}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => startOnlineTest(a)}
                            className="inline-flex items-center gap-1 rounded-lg bg-accent-500 px-3 py-1.5 font-semibold text-white hover:bg-accent-600"
                          >
                            <Play className="h-3.5 w-3.5" /> Start Test
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </Card>
              </div>
            </div>
          )}

          {tab === 'questions' && (
            <div className="space-y-5">
              <Card title="Select Employability Test">
                <select
                  value={selectedAsmId}
                  onChange={(e) => setSelectedAsmId(e.target.value)}
                  className="w-full max-w-md rounded-lg border border-slate-300 px-3 py-2 text-sm"
                >
                  {assessments.map((a) => (
                    <option key={a.AssessmentID} value={a.AssessmentID}>
                      {a.Title} ({a.ProgramCode} — {a.Category})
                    </option>
                  ))}
                </select>
              </Card>

              <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                {can('questions', 'C') && (
                  <Card title="Add Question Manually">
                    <form onSubmit={handleAddQuestion} className="space-y-3 text-xs">
                      <div className="grid grid-cols-3 gap-2">
                        <select
                          value={newQ.QuestionType}
                          onChange={(e) => setNewQ((q) => ({ ...q, QuestionType: e.target.value }))}
                          className="rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
                        >
                          {QUESTION_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                        </select>
                        <select
                          value={newQ.Difficulty}
                          onChange={(e) => setNewQ((q) => ({ ...q, Difficulty: e.target.value }))}
                          className="rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
                        >
                          {QUESTION_DIFFICULTIES.map((d) => <option key={d} value={d}>{d}</option>)}
                        </select>
                        <input
                          type="number"
                          min={1}
                          value={newQ.Marks}
                          onChange={(e) => setNewQ((q) => ({ ...q, Marks: Number(e.target.value) }))}
                          placeholder="Marks"
                          className="rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
                        />
                      </div>
                      <textarea
                        required
                        rows={2}
                        placeholder="Question text..."
                        value={newQ.Question}
                        onChange={(e) => setNewQ((q) => ({ ...q, Question: e.target.value }))}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                      {newQ.QuestionType === 'MCQ' && (
                        <div className="grid grid-cols-2 gap-2">
                          <input type="text" required placeholder="Option A" value={newQ.OptionA} onChange={(e) => setNewQ((q) => ({ ...q, OptionA: e.target.value }))} className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs" />
                          <input type="text" required placeholder="Option B" value={newQ.OptionB} onChange={(e) => setNewQ((q) => ({ ...q, OptionB: e.target.value }))} className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs" />
                          <input type="text" placeholder="Option C" value={newQ.OptionC} onChange={(e) => setNewQ((q) => ({ ...q, OptionC: e.target.value }))} className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs" />
                          <input type="text" placeholder="Option D" value={newQ.OptionD} onChange={(e) => setNewQ((q) => ({ ...q, OptionD: e.target.value }))} className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs" />
                        </div>
                      )}
                      {newQ.QuestionType !== 'Short Answer' && (
                        <input
                          type="text"
                          required
                          placeholder={newQ.QuestionType === 'True/False' ? 'Correct Answer (True or False)' : 'Exact Correct Answer text'}
                          value={newQ.CorrectAnswer}
                          onChange={(e) => setNewQ((q) => ({ ...q, CorrectAnswer: e.target.value }))}
                          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                        />
                      )}
                      <button type="submit" className="rounded-lg bg-navy-700 px-4 py-2 text-xs font-semibold text-white hover:bg-navy-800">
                        Add Question
                      </button>
                    </form>
                  </Card>
                )}

                {can('questions', 'C') && (
                  <Card
                    title="Bulk Upload Questions (One Standard CSV Format)"
                    subtitle="Download the sample format, fill your questions in Excel/Sheets, and upload the .csv file"
                    headerRight={
                      <button
                        type="button"
                        onClick={downloadSampleFormat}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-navy-200 bg-navy-50 px-3 py-1.5 text-xs font-semibold text-navy-800 hover:bg-navy-100"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Download Sample Format (.csv)
                      </button>
                    }
                  >
                    <div className="space-y-3 text-xs">
                      <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-[11px] text-slate-600">
                        <div>
                          <strong>Required Columns:</strong>{' '}
                          <code className="text-navy-800">QuestionType,Question,OptionA,OptionB,OptionC,OptionD,CorrectAnswer,Marks,Difficulty</code>
                        </div>
                        <div className="mt-1">
                          <strong>Allowed Types:</strong> <code>MCQ</code>, <code>True/False</code>, <code>Short Answer</code> •{' '}
                          <strong>Difficulty:</strong> <code>Easy</code>, <code>Medium</code>, <code>Hard</code>
                        </div>
                      </div>

                      <div>
                        <label className="mb-1 block font-semibold text-slate-700">
                          Upload Filled CSV File (.csv)
                        </label>
                        <div className="flex flex-wrap items-center gap-3">
                          <input
                            type="file"
                            accept=".csv,text/csv"
                            onChange={handleCsvFileUpload}
                            className="block w-full max-w-sm rounded-lg border border-slate-200 bg-slate-50 p-1.5 text-xs text-slate-600 file:mr-3 file:rounded-md file:border-0 file:bg-navy-700 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white hover:file:bg-navy-800"
                          />
                          {csvPreviewCount > 0 && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
                              <Upload className="h-3 w-3" /> {csvPreviewCount} question(s) ready to import
                            </span>
                          )}
                        </div>
                      </div>

                      <div>
                        <label className="mb-1 block font-medium text-slate-600">
                          Or Paste / Review CSV Content
                        </label>
                        <textarea
                          rows={4}
                          value={csvText}
                          onChange={(e) => {
                            const val = e.target.value;
                            setCsvText(val);
                            if (val.trim()) {
                              const p = parseQuestionsCsv(val);
                              setCsvPreviewCount(p.rows.length);
                            } else {
                              setCsvPreviewCount(0);
                            }
                          }}
                          placeholder={'QuestionType,Question,OptionA,OptionB,OptionC,OptionD,CorrectAnswer,Marks,Difficulty\nMCQ,What is RBI?,Reserve Bank of India,Royal Bank,Rural Bank,None,Reserve Bank of India,5,Easy'}
                          className="w-full rounded-lg border border-slate-300 p-2.5 font-mono text-[11px]"
                        />
                      </div>

                      {csvErrors.length > 0 && (
                        <div className="rounded-lg border border-rose-200 bg-rose-50 p-2.5 text-[11px] text-rose-700">
                          {csvErrors.map((er, i) => (
                            <div key={i}>Row {er.row}: {er.error}</div>
                          ))}
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={handleBulkCsv}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-navy-700 px-4 py-2 text-xs font-semibold text-white hover:bg-navy-800"
                      >
                        <FileSpreadsheet className="h-4 w-4" /> Validate &amp; Import Questions
                      </button>
                    </div>
                  </Card>
                )}
              </div>

              <Card title={`Question Bank (${questions.length} Questions)`}>
                <div className="space-y-2.5">
                  {questions.map((q, idx) => (
                    <div key={q.QuestionID} className="flex items-start justify-between gap-3 rounded-lg border border-slate-200 p-3 text-xs">
                      <div>
                        <div className="font-semibold text-slate-900">
                          Q{idx + 1}. [{q.QuestionType}] {q.Question}
                        </div>
                        <div className="mt-1 text-slate-500">
                          Marks: {q.Marks} • Difficulty: {q.Difficulty}
                          {q.CorrectAnswer ? ` • Answer: ${q.CorrectAnswer}` : ' • Manual Evaluation'}
                        </div>
                      </div>
                      {can('questions', 'D') && (
                        <button
                          type="button"
                          title="Delete Question (Super Admin Only)"
                          onClick={() => handleDeleteQuestion(q.QuestionID)}
                          className="rounded p-1 text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          )}

          {tab === 'test' && (
            !testState ? (
              <Card title="No Active Test Session">
                <p className="text-xs text-slate-600">
                  Go to the <strong>Employability Tests</strong> tab, pick a candidate, and click <strong>Start Test</strong> to launch the timed online test screen.
                </p>
              </Card>
            ) : testState.result ? (
              <Card title="Test Result Summary">
                <div className="space-y-4">
                  <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <CheckCircle2 className="h-8 w-8 text-emerald-600" />
                    <div>
                      <div className="text-base font-bold text-navy-900">
                        {testState.assessment.Title} — <StatusBadge value={testState.result.Result} />
                      </div>
                      <div className="text-xs text-slate-600">
                        Candidate {testState.result.CandidateID} • Attempt {testState.result.AttemptID} • Evaluation: {testState.result.EvalStatus}
                      </div>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
                    <div className="rounded-lg border p-3"><span className="text-slate-500">Total Questions</span><div className="text-lg font-bold">{testState.result.TotalQuestions}</div></div>
                    <div className="rounded-lg border p-3"><span className="text-slate-500">Attempted / Unanswered</span><div className="text-lg font-bold">{testState.result.Attempted} / {testState.result.Unanswered}</div></div>
                    <div className="rounded-lg border p-3"><span className="text-slate-500">Obtained Marks</span><div className="text-lg font-bold">{testState.result.ObtainedMarks} / {testState.result.TotalMarks}</div></div>
                    <div className="rounded-lg border p-3"><span className="text-slate-500">Percentage</span><div className="text-lg font-bold">{testState.result.Percentage}%</div></div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTestState(null)}
                    className="rounded-lg bg-navy-700 px-4 py-2 text-xs font-semibold text-white"
                  >
                    Close Result
                  </button>
                </div>
              </Card>
            ) : (
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-4">
                <div className="lg:col-span-3">
                  <Card
                    title={`${testState.assessment.Title} — Candidate ${testState.candidateId}`}
                    subtitle="Answers are secured on server and auto-submitted when timer expires"
                    headerRight={
                      <div className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-3 py-1 font-mono text-xs font-bold text-rose-700">
                        <Clock className="h-3.5 w-3.5" />
                        {formatTimer(testState.secondsLeft)}
                      </div>
                    }
                  >
                    {(() => {
                      const q = testState.questions[testState.currentIndex];
                      const val = testState.answers[q.QuestionID] || '';
                      return (
                        <div className="space-y-4">
                          <div className="flex items-center justify-between text-xs text-slate-500">
                            <span>Question {testState.currentIndex + 1} of {testState.questions.length} ({q.QuestionType} • {q.Marks} marks)</span>
                            <button
                              type="button"
                              onClick={() =>
                                setTestState((s) => ({
                                  ...s,
                                  flagged: { ...s.flagged, [q.QuestionID]: !s.flagged[q.QuestionID] },
                                }))
                              }
                              className={`inline-flex items-center gap-1 rounded-md px-2 py-1 font-medium ${
                                testState.flagged[q.QuestionID] ? 'bg-amber-100 text-amber-800' : 'text-slate-600 hover:bg-slate-100'
                              }`}
                            >
                              <Flag className="h-3.5 w-3.5" />
                              {testState.flagged[q.QuestionID] ? 'Marked for Review' : 'Mark for Review'}
                            </button>
                          </div>

                          <div className="text-base font-semibold text-slate-900">{q.Question}</div>

                          {q.QuestionType === 'MCQ' && (
                            <div className="space-y-2">
                              {[q.OptionA, q.OptionB, q.OptionC, q.OptionD].filter(Boolean).map((opt) => (
                                <label key={opt} className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-slate-200 p-3 text-sm hover:bg-slate-50">
                                  <input
                                    type="radio"
                                    name={q.QuestionID}
                                    checked={val === opt}
                                    onChange={() =>
                                      setTestState((s) => ({ ...s, answers: { ...s.answers, [q.QuestionID]: opt } }))
                                    }
                                  />
                                  <span>{opt}</span>
                                </label>
                              ))}
                            </div>
                          )}

                          {q.QuestionType === 'True/False' && (
                            <div className="flex gap-3">
                              {['True', 'False'].map((opt) => (
                                <label key={opt} className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 px-5 py-3 text-sm hover:bg-slate-50">
                                  <input
                                    type="radio"
                                    name={q.QuestionID}
                                    checked={val === opt}
                                    onChange={() =>
                                      setTestState((s) => ({ ...s, answers: { ...s.answers, [q.QuestionID]: opt } }))
                                    }
                                  />
                                  <span>{opt}</span>
                                </label>
                              ))}
                            </div>
                          )}

                          {q.QuestionType === 'Short Answer' && (
                            <textarea
                              rows={4}
                              value={val}
                              onChange={(e) =>
                                setTestState((s) => ({ ...s, answers: { ...s.answers, [q.QuestionID]: e.target.value } }))
                              }
                              placeholder="Type your response..."
                              className="w-full rounded-lg border border-slate-300 p-3 text-sm"
                            />
                          )}

                          <div className="flex items-center justify-between pt-3">
                            <button
                              type="button"
                              disabled={testState.currentIndex === 0}
                              onClick={() => setTestState((s) => ({ ...s, currentIndex: s.currentIndex - 1 }))}
                              className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium disabled:opacity-40"
                            >
                              Previous
                            </button>
                            <div className="flex gap-2">
                              {testState.currentIndex < testState.questions.length - 1 ? (
                                <button
                                  type="button"
                                  onClick={() => setTestState((s) => ({ ...s, currentIndex: s.currentIndex + 1 }))}
                                  className="rounded-lg bg-navy-700 px-4 py-2 text-xs font-semibold text-white"
                                >
                                  Next
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmSubmit(true)}
                                  className="rounded-lg bg-accent-500 px-5 py-2 text-xs font-semibold text-white hover:bg-accent-600"
                                >
                                  Submit Assessment
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })()}
                  </Card>
                </div>

                <Card title="Question Navigator">
                  <div className="grid grid-cols-5 gap-2">
                    {testState.questions.map((q, idx) => {
                      const answered = Boolean(testState.answers[q.QuestionID]);
                      const flagged = Boolean(testState.flagged[q.QuestionID]);
                      return (
                        <button
                          key={q.QuestionID}
                          type="button"
                          onClick={() => setTestState((s) => ({ ...s, currentIndex: idx }))}
                          className={`rounded-lg border py-2 text-xs font-bold ${
                            testState.currentIndex === idx
                              ? 'border-navy-700 ring-2 ring-navy-500'
                              : flagged
                              ? 'border-amber-300 bg-amber-100 text-amber-900'
                              : answered
                              ? 'border-emerald-300 bg-emerald-100 text-emerald-900'
                              : 'border-slate-200 bg-white text-slate-600'
                          }`}
                        >
                          {idx + 1}
                        </button>
                      );
                    })}
                  </div>
                  <button
                    type="button"
                    onClick={() => setConfirmSubmit(true)}
                    className="mt-4 w-full rounded-lg bg-accent-500 py-2 text-xs font-semibold text-white hover:bg-accent-600"
                  >
                    Finish &amp; Submit
                  </button>
                </Card>
              </div>
            )
          )}

          {tab === 'evaluate' && (
            <div className="space-y-4">
              <Card title="Employability Test Attempts">
                <div className="space-y-2.5">
                  {attempts.map((a) => (
                    <div key={a.AttemptID} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 p-3 text-xs">
                      <div>
                        <div className="font-semibold text-navy-900">{a.AttemptID} • Candidate {a.CandidateID} • {a.AssessmentID}</div>
                        <div className="text-slate-500">
                          {formatDateTime(a.SubmittedAt)} • Score {a.ObtainedMarks}/{a.TotalMarks} ({a.Percentage}%)
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <StatusBadge value={a.EvalStatus} />
                        <StatusBadge value={a.Result} />
                        {can('assessments', 'A') && (
                          <button
                            type="button"
                            onClick={() => openEvaluation(a)}
                            className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-2.5 py-1 font-medium hover:bg-slate-50"
                          >
                            <Eye className="h-3.5 w-3.5" /> Evaluate
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </Card>

              {evalTarget && (
                <Card title={`Manual Evaluation — ${evalTarget.attempt.AttemptID}`}>
                  <div className="space-y-3 text-xs">
                    {evalTarget.answers.map((ans) => {
                      const q = evalTarget.qMap[ans.QuestionID];
                      return (
                        <div key={ans.AnswerID} className="rounded-lg border border-slate-200 p-3">
                          <div className="font-semibold text-slate-900">{q?.Question || ans.QuestionID} (Max {q?.Marks || 5} marks)</div>
                          <div className="mt-1 text-slate-700">Candidate Answer: <strong>{ans.Answer || '(Unanswered)'}</strong></div>
                          <div className="mt-2 flex items-center gap-2">
                            <label className="font-medium">Marks Awarded:</label>
                            <input
                              type="number"
                              min={0}
                              max={q?.Marks || 100}
                              value={evalTarget.grades[ans.AnswerID] ?? 0}
                              onChange={(e) =>
                                setEvalTarget((ev) => ({
                                  ...ev,
                                  grades: { ...ev.grades, [ans.AnswerID]: Math.max(0, Math.min(Number(q?.Marks || 100), Number(e.target.value) || 0)) },
                                }))
                              }
                              className="w-24 rounded border border-slate-300 px-2 py-1"
                            />
                          </div>
                        </div>
                      );
                    })}
                    <div className="flex justify-end gap-2">
                      <button type="button" onClick={() => setEvalTarget(null)} className="rounded-lg border px-3 py-1.5">Cancel</button>
                      <button type="button" onClick={saveEvaluation} className="rounded-lg bg-navy-700 px-4 py-1.5 font-semibold text-white">
                        Finalize Evaluation
                      </button>
                    </div>
                  </div>
                </Card>
              )}
            </div>
          )}
        </>
      )}

      <ConfirmModal
        open={confirmSubmit}
        title="Submit Test"
        message="Are you sure you want to submit your responses? Earlier attempts are preserved and this attempt will be scored."
        confirmLabel="Submit Now"
        variant="primary"
        onConfirm={() => handleFinalSubmitTest(testState)}
        onCancel={() => setConfirmSubmit(false)}
      />
    </div>
  );
}
