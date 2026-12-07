/**
 * Counselling.gs - Candidate counselling records and counsellor assignment.
 */

function getCounselling_(payload, actor) {
  var rows = readAllRows_('Counselling');
  if (payload && payload.candidateId) {
    rows = rows.filter(function (r) { return r.CandidateID === payload.candidateId; });
  }
  if (actor && actor.role === 'Counsellor') {
    rows = rows.filter(function (r) {
      return r.CounsellorID === actor.employeeId || r.CounsellorID === actor.name;
    });
  }
  return rows;
}

function createCounselling_(payload, actor) {
  if (!payload.CandidateID) throw new Error('CandidateID is required.');
  var rec = {
    CounsellingID: generatePrefixedId_('CNS'),
    CandidateID: payload.CandidateID,
    CounsellorID: payload.CounsellorID || actor.employeeId || actor.name,
    Date: payload.Date || nowIso_().slice(0, 10),
    InterestedProgram: payload.InterestedProgram || '',
    RecommendedProgram: payload.RecommendedProgram || '',
    Expectations: payload.Expectations || '',
    Remarks: payload.Remarks || '',
    FeeDiscussion: payload.FeeDiscussion || '',
    Outcome: payload.Outcome || 'Interested',
    CreatedAt: nowIso_()
  };

  appendObjectRow_('Counselling', rec);

  var cand = readAllRows_('Candidates').filter(function (c) { return c.CandidateID === payload.CandidateID; })[0];
  if (cand) {
    var nextStage = rec.Outcome === 'Follow-up Required' ? 'Follow-up' : 'Counselling';
    var nextOverall = rec.Outcome === 'Not Interested' || rec.Outcome === 'Rejected' ? 'Rejected' : cand.OverallStatus;
    updateObjectRow_('Candidates', 'CandidateID', payload.CandidateID, {
      CounselledBy: rec.CounsellorID,
      ProgramSuggested: rec.RecommendedProgram || cand.ProgramSuggested,
      PipelineStage: nextStage,
      OverallStatus: nextOverall,
      UpdatedBy: actor.name,
      UpdatedAt: nowIso_()
    });
    logActivity_(payload.CandidateID, 'Counselling Recorded', 'Outcome: ' + rec.Outcome + (rec.RecommendedProgram ? ', Recommended: ' + rec.RecommendedProgram : ''), actor.name, cand.PipelineStage, nextStage);
  }
  return rec;
}
