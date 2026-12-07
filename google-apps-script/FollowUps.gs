/**
 * FollowUps.gs - Candidate follow-up scheduling, status tracking, and overdue computation.
 */

function getFollowUps_(payload, actor) {
  var rows = readAllRows_('FollowUps');
  if (payload && payload.candidateId) {
    rows = rows.filter(function (r) { return r.CandidateID === payload.candidateId; });
  }
  if (actor && (actor.role === 'Counsellor' || actor.role === 'Trainer / Assessment Employee')) {
    rows = rows.filter(function (r) {
      return !r.AssignedTo || r.AssignedTo === actor.employeeId || r.AssignedTo === actor.name;
    });
  }
  var today = nowIso_().slice(0, 10);
  return rows.map(function (r) {
    var copy = Object.assign({}, r);
    copy.IsOverdue = r.Status === 'Pending' && r.Date && String(r.Date) < today;
    return copy;
  });
}

function createFollowUp_(payload, actor) {
  if (!payload.CandidateID || !payload.Date) {
    throw new Error('CandidateID and Follow-up Date are required.');
  }
  var now = nowIso_();
  var rec = {
    FollowUpID: generatePrefixedId_('FUP'),
    CandidateID: payload.CandidateID,
    AssignedTo: payload.AssignedTo || actor.employeeId || actor.name,
    Date: payload.Date,
    Time: payload.Time || '10:00',
    Type: payload.Type || 'Phone Call',
    Remarks: payload.Remarks || '',
    Outcome: payload.Outcome || '',
    NextDate: payload.NextDate || '',
    NextTime: payload.NextTime || '',
    Status: payload.Status || 'Pending',
    CreatedAt: now,
    UpdatedAt: now
  };
  appendObjectRow_('FollowUps', rec);
  updateObjectRow_('Candidates', 'CandidateID', payload.CandidateID, {
    PipelineStage: 'Follow-up',
    UpdatedBy: actor.name,
    UpdatedAt: now
  });
  logActivity_(payload.CandidateID, 'Follow-up Scheduled', rec.Type + ' scheduled for ' + rec.Date + ' ' + rec.Time, actor.name, '', rec.Status);
  return rec;
}

function updateFollowUp_(payload, actor) {
  if (!payload.FollowUpID) throw new Error('FollowUpID is required.');
  var existing = readAllRows_('FollowUps').filter(function (f) { return f.FollowUpID === payload.FollowUpID; })[0];
  if (!existing) throw new Error('Follow-up not found.');

  var updates = Object.assign({}, payload, { UpdatedAt: nowIso_() });
  var updated = updateObjectRow_('FollowUps', 'FollowUpID', payload.FollowUpID, updates);
  logActivity_(existing.CandidateID, 'Follow-up Updated', 'Status changed to ' + updated.Status + (updated.Outcome ? ' (' + updated.Outcome + ')' : ''), actor.name, existing.Status, updated.Status);

  // If NextDate is provided when completing/rescheduling, optionally create next follow-up
  if (payload.createNext && payload.NextDate) {
    createFollowUp_({
      CandidateID: existing.CandidateID,
      AssignedTo: existing.AssignedTo,
      Date: payload.NextDate,
      Time: payload.NextTime || '10:00',
      Type: payload.Type || existing.Type,
      Remarks: 'Follow-up continuation from ' + existing.FollowUpID,
      Status: 'Pending'
    }, actor);
  }
  return updated;
}
