/**
 * Assessments.gs - Assessments, Question Bank, CSV bulk import with validation,
 * secure question retrieval (answers withheld), server-side scoring, and manual evaluation.
 */

function getAssessments_(payload, actor) {
  var rows = readAllRows_('Assessments');
  if (payload && payload.programCode) {
    rows = rows.filter(function (a) { return a.ProgramCode === payload.programCode; });
  }
  if (payload && payload.category) {
    rows = rows.filter(function (a) { return a.Category === payload.category; });
  }
  if (actor && actor.role === 'Candidate') {
    rows = rows.filter(function (a) { return String(a.Published).toLowerCase() === 'true'; });
  }
  return rows;
}

function createAssessment_(payload, actor) {
  if (!payload.Title || !payload.ProgramCode || !payload.Category) {
    throw new Error('Title, ProgramCode, and Category are required.');
  }
  var rec = {
    AssessmentID: generatePrefixedId_('ASM'),
    ProgramCode: payload.ProgramCode,
    Category: payload.Category,
    Title: payload.Title,
    DurationMin: Number(payload.DurationMin || 30),
    PassPercent: Number(payload.PassPercent || 60),
    TotalMarks: Number(payload.TotalMarks || 0),
    Published: Boolean(payload.Published),
    CreatedBy: actor.name || 'System',
    CreatedAt: nowIso_()
  };
  return appendObjectRow_('Assessments', rec);
}

function updateAssessment_(payload, actor) {
  if (!payload.AssessmentID) throw new Error('AssessmentID is required.');
  return updateObjectRow_('Assessments', 'AssessmentID', payload.AssessmentID, payload);
}

/**
 * SEC-06 / ASM-07: Never send CorrectAnswer to candidate before submission!
 */
function getQuestions_(payload, actor) {
  var rows = readAllRows_('Questions');
  if (payload && payload.assessmentId) {
    rows = rows.filter(function (q) { return q.AssessmentID === payload.assessmentId; });
  }
  if (payload && payload.programCode) {
    rows = rows.filter(function (q) { return q.ProgramCode === payload.programCode; });
  }
  if (payload && payload.forCandidate || (actor && actor.role === 'Candidate')) {
    rows = rows.filter(function (q) { return String(q.Active).toLowerCase() !== 'false'; });
    return rows.map(function (q) {
      var copy = Object.assign({}, q);
      delete copy.CorrectAnswer;
      return copy;
    });
  }
  return rows;
}

function saveQuestion_(payload, actor) {
  var qId = payload.QuestionID || generatePrefixedId_('QUE');
  var existing = readAllRows_('Questions').filter(function (q) { return q.QuestionID === qId; })[0];
  var rec = {
    QuestionID: qId,
    AssessmentID: payload.AssessmentID || '',
    ProgramCode: payload.ProgramCode || '',
    AssessmentType: payload.AssessmentType || 'Initial Program Assessment',
    QuestionType: payload.QuestionType || 'MCQ',
    Question: payload.Question || '',
    OptionA: payload.OptionA || '',
    OptionB: payload.OptionB || '',
    OptionC: payload.OptionC || '',
    OptionD: payload.OptionD || '',
    CorrectAnswer: payload.CorrectAnswer || '',
    Marks: Number(payload.Marks || 1),
    Difficulty: payload.Difficulty || 'Medium',
    Active: payload.Active !== undefined ? payload.Active : true
  };
  if (existing) {
    return updateObjectRow_('Questions', 'QuestionID', qId, rec);
  }
  appendObjectRow_('Questions', rec);
  recomputeAssessmentTotalMarks_(rec.AssessmentID);
  return rec;
}

function bulkUploadQuestions_(payload, actor) {
  var rows = payload.rows || [];
  var errors = [];
  var saved = [];
  rows.forEach(function (r, idx) {
    var rowNum = idx + 1;
    if (!r.Question || !r.QuestionType) {
      errors.push({ row: rowNum, error: 'Missing Question or QuestionType' });
      return;
    }
    if ((r.QuestionType === 'MCQ' || r.QuestionType === 'True/False') && !r.CorrectAnswer) {
      errors.push({ row: rowNum, error: 'CorrectAnswer is required for ' + r.QuestionType });
      return;
    }
    var rec = saveQuestion_(Object.assign({}, r, {
      AssessmentID: payload.AssessmentID || r.AssessmentID || '',
      ProgramCode: payload.ProgramCode || r.ProgramCode || '',
      AssessmentType: payload.AssessmentType || r.AssessmentType || 'Initial Program Assessment'
    }), actor);
    saved.push(rec);
  });
  return { savedCount: saved.length, errors: errors };
}

function deleteQuestion_(payload, actor) {
  if (!payload.QuestionID) throw new Error('QuestionID is required.');
  var sheet = getSheet_('Questions');
  var rows = readAllRows_('Questions');
  for (var i = 0; i < rows.length; i++) {
    if (rows[i].QuestionID === payload.QuestionID) {
      var asmId = rows[i].AssessmentID;
      sheet.deleteRow(rows[i]._rowIndex);
      recomputeAssessmentTotalMarks_(asmId);
      return { deleted: true, QuestionID: payload.QuestionID };
    }
  }
  throw new Error('Question not found.');
}

function recomputeAssessmentTotalMarks_(assessmentId) {
  if (!assessmentId) return;
  var questions = readAllRows_('Questions').filter(function (q) {
    return q.AssessmentID === assessmentId && String(q.Active).toLowerCase() !== 'false';
  });
  var sum = 0;
  questions.forEach(function (q) { sum += Number(q.Marks || 0); });
  updateObjectRow_('Assessments', 'AssessmentID', assessmentId, { TotalMarks: sum });
}

/**
 * ASM-07 / ASM-09 / RULE-03: Score assessment server-side; store attempt and answers append-only.
 */
function submitAssessment_(payload, actor) {
  if (!payload.CandidateID || !payload.AssessmentID) {
    throw new Error('CandidateID and AssessmentID are required.');
  }
  var assessment = readAllRows_('Assessments').filter(function (a) { return a.AssessmentID === payload.AssessmentID; })[0];
  if (!assessment) throw new Error('Assessment not found.');

  var questions = readAllRows_('Questions').filter(function (q) {
    return q.AssessmentID === payload.AssessmentID && String(q.Active).toLowerCase() !== 'false';
  });
  var answersMap = payload.answers || {};
  var attemptId = generatePrefixedId_('ATT');
  var totalMarks = 0;
  var obtainedMarks = 0;
  var attempted = 0;
  var correct = 0;
  var incorrect = 0;
  var unanswered = 0;
  var hasShortAnswer = false;

  questions.forEach(function (q) {
    var marks = Number(q.Marks || 1);
    totalMarks += marks;
    var userAns = answersMap[q.QuestionID];
    var hasAns = userAns !== undefined && userAns !== null && String(userAns).trim() !== '';
    if (hasAns) attempted++;
    else unanswered++;

    var isCorrect = false;
    var marksAwarded = 0;
    var evalBy = 'Auto';

    if (q.QuestionType === 'Short Answer') {
      hasShortAnswer = true;
      evalBy = 'Pending Manual';
    } else if (hasAns) {
      if (String(userAns).trim().toLowerCase() === String(q.CorrectAnswer).trim().toLowerCase()) {
        isCorrect = true;
        marksAwarded = marks;
        obtainedMarks += marks;
        correct++;
      } else {
        incorrect++;
      }
    }

    appendObjectRow_('AssessmentAnswers', {
      AnswerID: generatePrefixedId_('ANS'),
      AttemptID: attemptId,
      QuestionID: q.QuestionID,
      Answer: hasAns ? String(userAns) : '',
      IsCorrect: q.QuestionType === 'Short Answer' ? 'Pending' : isCorrect,
      MarksAwarded: marksAwarded,
      EvaluatedBy: evalBy
    });
  });

  var percentage = totalMarks > 0 ? Math.round((obtainedMarks / totalMarks) * 10000) / 100 : 0;
  var evalStatus = hasShortAnswer ? 'Pending Evaluation' : 'Evaluated';
  var passPct = Number(assessment.PassPercent || 60);
  var result = hasShortAnswer ? 'Pending' : (percentage >= passPct ? 'Pass' : 'Fail');

  var attempt = {
    AttemptID: attemptId,
    CandidateID: payload.CandidateID,
    AssessmentID: payload.AssessmentID,
    StartedAt: payload.StartedAt || nowIso_(),
    SubmittedAt: nowIso_(),
    TotalQuestions: questions.length,
    Attempted: attempted,
    Correct: correct,
    Incorrect: incorrect,
    Unanswered: unanswered,
    TotalMarks: totalMarks,
    ObtainedMarks: obtainedMarks,
    Percentage: percentage,
    Result: result,
    EvaluatedBy: hasShortAnswer ? 'Pending' : 'Auto-System',
    EvalStatus: evalStatus
  };

  appendObjectRow_('AssessmentAttempts', attempt);
  updateObjectRow_('Candidates', 'CandidateID', payload.CandidateID, {
    PipelineStage: 'Assessment',
    UpdatedBy: actor.name || 'Candidate',
    UpdatedAt: nowIso_()
  });
  logActivity_(payload.CandidateID, 'Assessment Submitted', 'Completed ' + assessment.Title + ' (' + percentage + '% - ' + result + ')', actor.name || 'Candidate', '', result);
  return attempt;
}

/**
 * ASM-10 / RULE-04: Manual evaluation of Short Answer questions by authorised staff.
 */
function saveAssessmentResult_(payload, actor) {
  if (!payload.AttemptID) throw new Error('AttemptID is required.');
  var attempt = readAllRows_('AssessmentAttempts').filter(function (a) { return a.AttemptID === payload.AttemptID; })[0];
  if (!attempt) throw new Error('Attempt not found.');

  var assessments = readAllRows_('Assessments');
  var assessment = assessments.filter(function (a) { return a.AssessmentID === attempt.AssessmentID; })[0];
  var passPct = assessment ? Number(assessment.PassPercent || 60) : 60;

  var manualMarks = payload.answerGrades || {};
  var answers = readAllRows_('AssessmentAnswers').filter(function (a) { return a.AttemptID === payload.AttemptID; });
  var totalObtained = 0;
  answers.forEach(function (ans) {
    if (manualMarks.hasOwnProperty(ans.AnswerID)) {
      var awarded = Number(manualMarks[ans.AnswerID] || 0);
      updateObjectRow_('AssessmentAnswers', 'AnswerID', ans.AnswerID, {
        MarksAwarded: awarded,
        IsCorrect: awarded > 0,
        EvaluatedBy: actor.name
      });
      totalObtained += awarded;
    } else {
      totalObtained += Number(ans.MarksAwarded || 0);
    }
  });

  var totalMarks = Number(attempt.TotalMarks || 0);
  var pct = totalMarks > 0 ? Math.round((totalObtained / totalMarks) * 10000) / 100 : 0;
  var res = pct >= passPct ? 'Pass' : 'Fail';

  var updated = updateObjectRow_('AssessmentAttempts', 'AttemptID', payload.AttemptID, {
    ObtainedMarks: totalObtained,
    Percentage: pct,
    Result: res,
    EvaluatedBy: actor.name,
    EvalStatus: 'Evaluated'
  });

  logActivity_(attempt.CandidateID, 'Assessment Evaluated', 'Manual evaluation completed: ' + pct + '% (' + res + ')', actor.name, attempt.Result, res);
  return updated;
}

function getAssessmentAttempts_(payload, actor) {
  var attempts = readAllRows_('AssessmentAttempts');
  if (payload && payload.candidateId) {
    attempts = attempts.filter(function (a) { return a.CandidateID === payload.candidateId; });
  }
  if (payload && payload.attemptId) {
    var answers = readAllRows_('AssessmentAnswers').filter(function (x) { return x.AttemptID === payload.attemptId; });
    return {
      attempt: attempts.filter(function (a) { return a.AttemptID === payload.attemptId; })[0] || null,
      answers: answers
    };
  }
  return attempts;
}
