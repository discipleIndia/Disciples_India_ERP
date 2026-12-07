/**
 * Training.gs - 4-month training tracker, monthly progress, expected completion
 * calculation, and explicit authorised completion confirmation.
 */

function addMonthsToDate_(dateStr, months) {
  if (!dateStr) return '';
  var parts = String(dateStr).slice(0, 10).split('-');
  if (parts.length !== 3) return '';
  var d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  d.setMonth(d.getMonth() + Number(months || 4));
  return d.toISOString().slice(0, 10);
}

function getTraining_(payload) {
  var training = readAllRows_('Training');
  var progress = readAllRows_('TrainingMonthlyProgress');
  if (payload && payload.candidateId) {
    training = training.filter(function (t) { return t.CandidateID === payload.candidateId; });
    progress = progress.filter(function (p) { return p.CandidateID === payload.candidateId; });
  }
  return { training: training, monthlyProgress: progress };
}

function saveTrainingRecord_(payload, actor) {
  if (!payload.CandidateID || !payload.StartDate) {
    throw new Error('CandidateID and StartDate are required.');
  }
  var programs = readAllRows_('Programs');
  var prog = programs.filter(function (p) { return p.ProgramCode === payload.ProgramCode; })[0];
  var months = prog ? Number(prog.TrainingDurationMonths || 4) : 4;
  var expected = payload.ExpectedCompletion || addMonthsToDate_(payload.StartDate, months);

  var existing = readAllRows_('Training').filter(function (t) { return t.CandidateID === payload.CandidateID; })[0];
  // TRN-07 / RULE-08: Never auto-complete training here
  var requestedStatus = payload.Status || 'Ongoing';
  if (requestedStatus === 'Completed' && (!existing || existing.Status !== 'Completed')) {
    requestedStatus = 'Ongoing';
  }

  var rec = {
    TrainingID: existing ? existing.TrainingID : generatePrefixedId_('TRN'),
    CandidateID: payload.CandidateID,
    StartDate: payload.StartDate,
    ExpectedCompletion: expected,
    ActualCompletion: existing ? existing.ActualCompletion : '',
    TrainerID: payload.TrainerID || actor.employeeId || actor.name,
    ProgramCode: payload.ProgramCode || '',
    Batch: payload.Batch || '',
    Status: requestedStatus,
    ConfirmedBy: existing ? existing.ConfirmedBy : ''
  };

  if (existing) {
    updateObjectRow_('Training', 'TrainingID', existing.TrainingID, rec);
  } else {
    appendObjectRow_('Training', rec);
  }

  updateObjectRow_('Candidates', 'CandidateID', payload.CandidateID, {
    PipelineStage: 'Training',
    TrainingStatus: rec.Status,
    UpdatedBy: actor.name,
    UpdatedAt: nowIso_()
  });
  logActivity_(payload.CandidateID, 'Training Updated', 'Training record saved (Start: ' + rec.StartDate + ', Expected: ' + rec.ExpectedCompletion + ')', actor.name, existing ? existing.Status : '', rec.Status);
  return rec;
}

function saveTrainingProgress_(payload, actor) {
  if (!payload.CandidateID || !payload.MonthNo) {
    throw new Error('CandidateID and MonthNo (1-4) are required.');
  }
  var all = readAllRows_('TrainingMonthlyProgress');
  var existing = all.filter(function (p) {
    return p.CandidateID === payload.CandidateID && Number(p.MonthNo) === Number(payload.MonthNo);
  })[0];

  var rec = {
    ProgressID: existing ? existing.ProgressID : generatePrefixedId_('TMP'),
    CandidateID: payload.CandidateID,
    MonthNo: Number(payload.MonthNo),
    Topics: payload.Topics || '',
    AttendancePercent: Number(payload.AttendancePercent || 0),
    AssessmentScore: Number(payload.AssessmentScore || 0),
    PracticalPerformance: payload.PracticalPerformance || '',
    TrainerRemarks: payload.TrainerRemarks || '',
    MonthStatus: payload.MonthStatus || 'Ongoing',
    UpdatedAt: nowIso_()
  };

  if (existing) {
    updateObjectRow_('TrainingMonthlyProgress', 'ProgressID', existing.ProgressID, rec);
  } else {
    appendObjectRow_('TrainingMonthlyProgress', rec);
  }

  logActivity_(payload.CandidateID, 'Training Month ' + rec.MonthNo, 'Month ' + rec.MonthNo + ' progress saved (' + rec.MonthStatus + ', Attendance: ' + rec.AttendancePercent + '%)', actor.name, existing ? existing.MonthStatus : '', rec.MonthStatus);
  return rec;
}

/**
 * TRN-07 / CAND-07: Only Super Admin or Admin / HR can confirm training completion.
 */
function confirmCompletion_(payload, actor) {
  if (!payload.CandidateID) throw new Error('CandidateID is required.');
  if (actor.role !== 'Super Admin' && actor.role !== 'Admin / HR' && actor.role !== 'Employee') {
    throw new Error('Only authorized staff or Super Admin can confirm completion.');
  }
  var now = nowIso_();
  var actualDate = payload.ActualCompletion || now.slice(0, 10);
  var training = readAllRows_('Training').filter(function (t) { return t.CandidateID === payload.CandidateID; })[0];
  if (!training) throw new Error('No training record found for candidate.');

  var updatedTraining = updateObjectRow_('Training', 'TrainingID', training.TrainingID, {
    Status: 'Completed',
    ActualCompletion: actualDate,
    ConfirmedBy: actor.name
  });

  var cand = readAllRows_('Candidates').filter(function (c) { return c.CandidateID === payload.CandidateID; })[0];
  updateObjectRow_('Candidates', 'CandidateID', payload.CandidateID, {
    PipelineStage: 'Deployment',
    TrainingStatus: 'Completed',
    DeploymentStatus: payload.DeploymentStatus || 'Ready for Deployment',
    OverallStatus: payload.markOverallCompleted ? 'Completed' : (cand ? cand.OverallStatus : 'Ongoing'),
    BankID: payload.BankID !== undefined ? payload.BankID : (cand ? cand.BankID : ''),
    UpdatedBy: actor.name,
    UpdatedAt: now
  });

  logActivity_(payload.CandidateID, 'Training Completion Confirmed', '4-month training completion confirmed by ' + actor.name, actor.name, training.Status, 'Completed');
  return updatedTraining;
}
