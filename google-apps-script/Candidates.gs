/**
 * Candidates.gs - Candidate registration, duplicate detection, HTD-YYYY-NNNN ID
 * generation, role-scoped listing, full profile aggregation, and updates.
 */

function generateCandidateId_() {
  var settings = getSettingsMap_();
  var prefix = settings.ID_PREFIX || APP_CONFIG.DEFAULT_ID_PREFIX || 'HTD';
  var year = new Date().getFullYear();
  var pattern = prefix + '-' + year + '-';
  var props = PropertiesService.getScriptProperties();
  var propKey = 'SEQ_CAND_' + year;
  var maxSeq = Number(props.getProperty(propKey) || 0);
  var candidates = readAllRows_('Candidates');
  candidates.forEach(function (c) {
    var id = String(c.CandidateID || '');
    if (id.indexOf(pattern) === 0) {
      var num = parseInt(id.substring(pattern.length), 10);
      if (!isNaN(num) && num > maxSeq) maxSeq = num;
    }
  });
  var next = maxSeq + 1;
  props.setProperty(propKey, String(next));
  var nextStr = ('0000' + next).slice(-4);
  return pattern + nextStr;
}

function checkDuplicateCandidate_(payload) {
  var settings = getSettingsMap_();
  var checkMobile = String(settings.CHECK_DUPLICATE_MOBILE || 'true').toLowerCase() === 'true';
  var checkEmail = String(settings.CHECK_DUPLICATE_EMAIL || 'true').toLowerCase() === 'true';
  var mobile = String(payload.Mobile || '').replace(/\D/g, '').slice(-10);
  var email = String(payload.Email || '').trim().toLowerCase();
  var excludeId = payload.CandidateID || '';

  var rows = readAllRows_('Candidates');
  var matches = [];
  rows.forEach(function (c) {
    if (excludeId && c.CandidateID === excludeId) return;
    var cMobile = String(c.Mobile || '').replace(/\D/g, '').slice(-10);
    var cEmail = String(c.Email || '').trim().toLowerCase();
    var mobileHit = checkMobile && mobile && cMobile === mobile;
    var emailHit = checkEmail && email && cEmail === email;
    if (mobileHit || emailHit) {
      matches.push({
        CandidateID: c.CandidateID,
        Name: c.Name,
        Mobile: c.Mobile,
        Email: c.Email,
        matchedBy: mobileHit && emailHit ? 'Mobile & Email' : (mobileHit ? 'Mobile' : 'Email')
      });
    }
  });
  return { hasDuplicate: matches.length > 0, matches: matches };
}

function createCandidate_(payload, actor) {
  if (!payload.Name || !payload.Mobile || !payload.Email) {
    throw new Error('Candidate Name, Mobile, and Email are required.');
  }

  var dup = checkDuplicateCandidate_(payload);
  if (dup.hasDuplicate && !payload.overrideDuplicate) {
    throw new Error('DUPLICATE_CANDIDATE: ' + JSON.stringify(dup.matches));
  }

  var candidateId = generateCandidateId_();
  var now = nowIso_();
  var aadhaar = String(payload.AadhaarNo || payload.AadhaarLast4 || '').replace(/\D/g, '').slice(0, 12);
  var pan = String(payload.PANNumber || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10);
  var mobile = String(payload.Mobile).replace(/\D/g, '').slice(-10);
  var whatsapp = String(payload.WhatsAppNo || mobile).replace(/\D/g, '').slice(-10);

  var record = {
    CandidateID: candidateId,
    EnquiryDate: payload.EnquiryDate || now.slice(0, 10),
    EnquiryTime: payload.EnquiryTime || now.slice(11, 16),
    ProgramInterested: payload.ProgramInterested || '',
    ProgramCode: payload.ProgramCode || '',
    Name: payload.Name,
    AadhaarNo: aadhaar,
    PANNumber: pan,
    Email: payload.Email,
    Mobile: mobile,
    WhatsAppNo: whatsapp,
    Gender: payload.Gender || '',
    DOB: payload.DOB || '',
    College: payload.College || '',
    Qualification: payload.Qualification || '',
    FatherName: payload.FatherName || '',
    FatherPhone: payload.FatherPhone || '',
    MotherName: payload.MotherName || '',
    MotherPhone: payload.MotherPhone || '',
    Address: payload.Address || '',
    Source: payload.Source || '',
    CounselledBy: payload.CounselledBy || '',
    ProgramEnquired: payload.ProgramEnquired || payload.ProgramInterested || '',
    ProgramSuggested: payload.ProgramSuggested || '',
    PreferredBatch: payload.PreferredBatch || '',
    Timings: payload.Timings || '',
    Remarks: payload.Remarks || '',
    PipelineStage: 'Enquiry',
    OverallStatus: 'Pending',
    TrainingStatus: 'Not Started',
    DeploymentStatus: 'Not Assigned',
    BankID: payload.BankID || '',
    CreatedBy: actor.name || 'System',
    CreatedAt: now,
    UpdatedBy: actor.name || 'System',
    UpdatedAt: now
  };

  appendObjectRow_('Candidates', record);
  ensureCandidateDriveFolder_(candidateId);
  logActivity_(candidateId, 'Enquiry Registered', 'New candidate registered via Enquiry Form', actor.name, '', 'Enquiry');
  return record;
}

function updateCandidate_(payload, actor) {
  if (!payload.CandidateID) throw new Error('CandidateID is required.');
  var existing = readAllRows_('Candidates').filter(function (c) {
    return c.CandidateID === payload.CandidateID;
  })[0];
  if (!existing) throw new Error('Candidate not found: ' + payload.CandidateID);

  // RULE-07 / CAND-07: Never allow OverallStatus to be automatically forced to Completed without explicit user intent
  var updates = Object.assign({}, payload, {
    UpdatedBy: actor.name || 'System',
    UpdatedAt: nowIso_()
  });
  delete updates.CandidateID;
  delete updates.CreatedBy;
  delete updates.CreatedAt;

  var updated = updateObjectRow_('Candidates', 'CandidateID', payload.CandidateID, updates);

  if (payload.PipelineStage && payload.PipelineStage !== existing.PipelineStage) {
    logActivity_(payload.CandidateID, 'Stage Updated', 'Pipeline stage updated', actor.name, existing.PipelineStage, payload.PipelineStage);
  }
  if (payload.OverallStatus && payload.OverallStatus !== existing.OverallStatus) {
    logActivity_(payload.CandidateID, 'Status Updated', 'Overall status updated', actor.name, existing.OverallStatus, payload.OverallStatus);
  }
  return updated;
}

function deleteCandidate_(payload, actor) {
  if (!payload.CandidateID) throw new Error('CandidateID is required.');
  var sheet = getSheet_('Candidates');
  var rows = readAllRows_('Candidates');
  for (var i = 0; i < rows.length; i++) {
    if (rows[i].CandidateID === payload.CandidateID) {
      sheet.deleteRow(rows[i]._rowIndex);
      logActivity_(payload.CandidateID, 'Candidate Deleted', 'Candidate record deleted by ' + actor.name + (payload.reason ? ': ' + payload.reason : ''), actor.name, rows[i].OverallStatus, 'Deleted');
      return { deleted: true, CandidateID: payload.CandidateID };
    }
  }
  throw new Error('Candidate not found.');
}

function filterCandidatesByRole_(rows, actor) {
  if (!actor) return [];
  if (actor.role === 'Super Admin' || actor.role === 'Admin / HR' || actor.role === 'Employee' || actor.role === 'Finance Employee') {
    return rows;
  }
  if (actor.role === 'Counsellor') {
    return rows.filter(function (c) {
      return !c.CounselledBy || c.CounselledBy === actor.employeeId || c.CounselledBy === actor.name;
    });
  }
  if (actor.role === 'Trainer / Assessment Employee') {
    var trainings = readAllRows_('Training');
    var joining = readAllRows_('Joining');
    var assignedIds = {};
    trainings.forEach(function (t) {
      if (t.TrainerID === actor.employeeId || t.TrainerID === actor.name) assignedIds[t.CandidateID] = true;
    });
    joining.forEach(function (j) {
      if (j.TrainerID === actor.employeeId || j.TrainerID === actor.name) assignedIds[j.CandidateID] = true;
    });
    return rows.filter(function (c) {
      return assignedIds[c.CandidateID] || c.PipelineStage === 'Assessment' || c.PipelineStage === 'L1' || c.PipelineStage === 'L2' || c.PipelineStage === 'Training';
    });
  }
  return rows;
}

function getCandidates_(payload, actor) {
  var rows = filterCandidatesByRole_(readAllRows_('Candidates'), actor);
  var f = payload || {};
  var filtered = rows.filter(function (c) {
    if (f.search) {
      var q = String(f.search).toLowerCase();
      var hay = [c.CandidateID, c.Name, c.Mobile, c.Email, c.College, c.Qualification].join(' ').toLowerCase();
      if (hay.indexOf(q) === -1) return false;
    }
    if (f.programCode && c.ProgramCode !== f.programCode) return false;
    if (f.bankId && c.BankID !== f.bankId) return false;
    if (f.stage && c.PipelineStage !== f.stage) return false;
    if (f.overallStatus && c.OverallStatus !== f.overallStatus) return false;
    if (f.trainingStatus && c.TrainingStatus !== f.trainingStatus) return false;
    if (f.counsellor && c.CounselledBy !== f.counsellor) return false;
    return true;
  });

  filtered.sort(function (a, b) {
    return String(b.CreatedAt).localeCompare(String(a.CreatedAt));
  });

  var page = Math.max(1, Number(f.page || 1));
  var pageSize = Math.max(1, Math.min(200, Number(f.pageSize || 25)));
  var start = (page - 1) * pageSize;
  return {
    items: filtered.slice(start, start + pageSize),
    total: filtered.length,
    page: page,
    pageSize: pageSize
  };
}

function getCandidateById_(candidateId, actor) {
  if (!candidateId) throw new Error('candidateId is required.');
  var candidate = readAllRows_('Candidates').filter(function (c) { return c.CandidateID === candidateId; })[0];
  if (!candidate) throw new Error('Candidate not found.');

  return {
    candidate: candidate,
    assessments: readAllRows_('AssessmentAttempts').filter(function (a) { return a.CandidateID === candidateId; }),
    counselling: readAllRows_('Counselling').filter(function (c) { return c.CandidateID === candidateId; }),
    followUps: readAllRows_('FollowUps').filter(function (f) { return f.CandidateID === candidateId; }),
    l1Results: readAllRows_('L1Results').filter(function (r) { return r.CandidateID === candidateId; }),
    l2Results: readAllRows_('L2Results').filter(function (r) { return r.CandidateID === candidateId; }),
    offers: readAllRows_('Offers').filter(function (o) { return o.CandidateID === candidateId; }),
    payments: readAllRows_('Payments').filter(function (p) { return p.CandidateID === candidateId; }),
    joining: readAllRows_('Joining').filter(function (j) { return j.CandidateID === candidateId; }),
    training: readAllRows_('Training').filter(function (t) { return t.CandidateID === candidateId; }),
    trainingProgress: readAllRows_('TrainingMonthlyProgress').filter(function (p) { return p.CandidateID === candidateId; }),
    documents: readAllRows_('Documents').filter(function (d) { return d.CandidateID === candidateId; }),
    activityLogs: readAllRows_('ActivityLogs').filter(function (l) { return l.CandidateID === candidateId; })
  };
}
