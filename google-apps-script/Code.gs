/**
 * Code.gs - Apps Script Web App entrypoint, authentication, RBAC enforcement,
 * master data CRUD, offers, interviews, joining, activity logs, and settings.
 */

function doGet(e) {
  return handleRequest_({
    action: (e && e.parameter && e.parameter.action) || 'healthCheck',
    payload: e && e.parameter && e.parameter.payload ? JSON.parse(e.parameter.payload) : {},
    user: e && e.parameter && e.parameter.user ? JSON.parse(e.parameter.user) : null
  });
}

function doPost(e) {
  var body = {};
  try {
    body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
  } catch (err) {
    return jsonResponse_(false, null, 'Invalid JSON request payload', 'BAD_REQUEST');
  }
  return handleRequest_(body);
}

function jsonResponse_(success, data, error, code) {
  var out = ContentService.createTextOutput(JSON.stringify({
    success: Boolean(success),
    data: data !== undefined ? data : null,
    error: error || null,
    code: code || (success ? 'OK' : 'ERROR')
  }));
  out.setMimeType(ContentService.MimeType.JSON);
  return out;
}

/**
 * AUTH-03 & SEC-03: Validate user identity against Employees sheet and enforce
 * Section 5 Role & Permission Matrix on every action.
 */
var ACTION_PERMISSIONS = {
  healthCheck: ['*'],
  login: ['*'],
  registerEmployee: ['*'],
  studentRegisterEnquiry: ['*'],
  getPublishedAssessmentsForStudent: ['*'],
  uploadStudentPhoto: ['*'],
  getDashboardStats: ['Super Admin', 'Employee', 'Counsellor', 'Admin / HR', 'Trainer / Assessment Employee', 'Finance Employee'],
  getCandidates: ['Super Admin', 'Employee', 'Counsellor', 'Admin / HR', 'Trainer / Assessment Employee', 'Finance Employee'],
  getCandidateById: ['Super Admin', 'Employee', 'Counsellor', 'Admin / HR', 'Trainer / Assessment Employee', 'Finance Employee'],
  createCandidate: ['Super Admin', 'Employee', 'Counsellor', 'Admin / HR'],
  updateCandidate: ['Super Admin', 'Employee', 'Counsellor', 'Admin / HR', 'Trainer / Assessment Employee', 'Finance Employee'],
  deleteCandidate: ['Super Admin'],
  checkDuplicateCandidate: ['Super Admin', 'Employee', 'Counsellor', 'Admin / HR'],

  getPrograms: ['*'],
  saveProgram: ['Super Admin', 'Employee', 'Admin / HR'],
  deleteProgram: ['Super Admin'],
  getBankPartners: ['*'],
  saveBankPartner: ['Super Admin', 'Employee', 'Admin / HR'],
  getEmployees: ['Super Admin', 'Employee', 'Counsellor', 'Admin / HR', 'Trainer / Assessment Employee', 'Finance Employee'],
  saveEmployee: ['Super Admin'],
  approveEmployee: ['Super Admin'],

  getAssessments: ['Super Admin', 'Employee', 'Counsellor', 'Admin / HR', 'Trainer / Assessment Employee', 'Candidate'],
  createAssessment: ['Super Admin', 'Employee', 'Counsellor', 'Admin / HR', 'Trainer / Assessment Employee'],
  updateAssessment: ['Super Admin', 'Employee', 'Counsellor', 'Admin / HR', 'Trainer / Assessment Employee'],
  getQuestions: ['Super Admin', 'Employee', 'Counsellor', 'Admin / HR', 'Trainer / Assessment Employee', 'Candidate'],
  saveQuestion: ['Super Admin', 'Employee', 'Counsellor', 'Admin / HR', 'Trainer / Assessment Employee'],
  bulkUploadQuestions: ['Super Admin', 'Employee', 'Counsellor', 'Admin / HR', 'Trainer / Assessment Employee'],
  deleteQuestion: ['Super Admin'],
  submitAssessment: ['Super Admin', 'Employee', 'Counsellor', 'Admin / HR', 'Trainer / Assessment Employee', 'Candidate'],
  saveAssessmentResult: ['Super Admin', 'Employee', 'Counsellor', 'Admin / HR', 'Trainer / Assessment Employee'],
  getAssessmentAttempts: ['Super Admin', 'Employee', 'Counsellor', 'Admin / HR', 'Trainer / Assessment Employee'],

  getCounselling: ['Super Admin', 'Employee', 'Counsellor', 'Admin / HR'],
  createCounselling: ['Super Admin', 'Employee', 'Counsellor', 'Admin / HR'],

  getFollowUps: ['Super Admin', 'Employee', 'Counsellor', 'Admin / HR', 'Trainer / Assessment Employee'],
  createFollowUp: ['Super Admin', 'Employee', 'Counsellor', 'Admin / HR', 'Trainer / Assessment Employee'],
  updateFollowUp: ['Super Admin', 'Employee', 'Counsellor', 'Admin / HR', 'Trainer / Assessment Employee'],

  getL1L2Results: ['Super Admin', 'Employee', 'Counsellor', 'Admin / HR', 'Trainer / Assessment Employee'],
  saveL1Result: ['Super Admin', 'Employee', 'Counsellor', 'Admin / HR', 'Trainer / Assessment Employee'],
  saveL2Result: ['Super Admin', 'Employee', 'Counsellor', 'Admin / HR', 'Trainer / Assessment Employee'],

  getOffers: ['Super Admin', 'Employee', 'Counsellor', 'Admin / HR'],
  saveOffer: ['Super Admin', 'Employee', 'Admin / HR'],

  getPayments: ['Super Admin', 'Employee', 'Counsellor', 'Admin / HR', 'Finance Employee'],
  savePayment: ['Super Admin', 'Employee', 'Admin / HR', 'Finance Employee'],
  verifyPayment: ['Super Admin', 'Employee', 'Finance Employee'],

  getJoining: ['Super Admin', 'Employee', 'Counsellor', 'Admin / HR'],
  updateJoining: ['Super Admin', 'Employee', 'Admin / HR'],

  getTraining: ['Super Admin', 'Employee', 'Counsellor', 'Admin / HR', 'Trainer / Assessment Employee'],
  saveTrainingRecord: ['Super Admin', 'Employee', 'Admin / HR', 'Trainer / Assessment Employee'],
  saveTrainingProgress: ['Super Admin', 'Employee', 'Admin / HR', 'Trainer / Assessment Employee'],
  confirmCompletion: ['Super Admin', 'Employee', 'Admin / HR'],

  getDocuments: ['Super Admin', 'Employee', 'Counsellor', 'Admin / HR', 'Trainer / Assessment Employee', 'Finance Employee'],
  uploadDocument: ['Super Admin', 'Employee', 'Counsellor', 'Admin / HR', 'Trainer / Assessment Employee', 'Finance Employee'],
  getDocumentFile: ['Super Admin', 'Employee', 'Counsellor', 'Admin / HR', 'Trainer / Assessment Employee', 'Finance Employee'],

  getActivityLogs: ['Super Admin', 'Employee', 'Counsellor', 'Admin / HR', 'Trainer / Assessment Employee', 'Finance Employee'],
  getReports: ['Super Admin', 'Employee', 'Counsellor', 'Admin / HR', 'Trainer / Assessment Employee', 'Finance Employee'],
  getSettings: ['Super Admin', 'Employee', 'Admin / HR'],
  updateSettings: ['Super Admin']
};

var ACTION_MODULE_MAP = {
  getDashboardStats: 'dashboard',
  getCandidates: 'candidates',
  getCandidateById: 'candidates',
  createCandidate: 'enquiries',
  updateCandidate: 'candidates',
  deleteCandidate: 'candidates',
  checkDuplicateCandidate: 'enquiries',
  saveProgram: 'programs',
  saveBankPartner: 'banks',
  saveEmployee: 'employees',
  approveEmployee: 'employees',
  getAssessments: 'assessments',
  createAssessment: 'assessments',
  updateAssessment: 'assessments',
  getQuestions: 'questions',
  saveQuestion: 'questions',
  bulkUploadQuestions: 'questions',
  deleteQuestion: 'questions',
  submitAssessment: 'assessments',
  saveAssessmentResult: 'assessments',
  getAssessmentAttempts: 'assessments',
  getCounselling: 'counselling',
  createCounselling: 'counselling',
  getFollowUps: 'followUps',
  createFollowUp: 'followUps',
  updateFollowUp: 'followUps',
  getL1L2Results: 'interviews',
  saveL1Result: 'interviews',
  saveL2Result: 'interviews',
  getOffers: 'offers',
  saveOffer: 'offers',
  getPayments: 'payments',
  savePayment: 'payments',
  verifyPayment: 'payments',
  getJoining: 'joining',
  updateJoining: 'joining',
  getTraining: 'training',
  saveTrainingRecord: 'training',
  saveTrainingProgress: 'training',
  confirmCompletion: 'training',
  getReports: 'reports',
  getSettings: 'settings',
  updateSettings: 'settings'
};

/**
 * SESSION TOKENS (security hardening)
 * The browser can no longer simply *claim* a role or email: after a successful
 * password login the server issues a random token (kept in CacheService) and every
 * staff request must present it. Identity & role are then read from the Employees
 * sheet on the server, never trusted from the request body.
 */
var SESSION_TTL_SECONDS = 21600; // 6 hours (CacheService maximum); refreshed on every request

// Actions an anonymous student may perform while taking the public online assessment
var CANDIDATE_PUBLIC_ACTIONS = ['getQuestions', 'submitAssessment', 'getAssessments'];

function createSession_(employee) {
  var token = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '');
  CacheService.getScriptCache().put(
    'sess_' + token,
    JSON.stringify({ email: String(employee.Email).toLowerCase(), employeeId: employee.EmployeeID }),
    SESSION_TTL_SECONDS
  );
  return token;
}

function resolveSession_(token) {
  if (!token) return null;
  var cache = CacheService.getScriptCache();
  var raw = cache.get('sess_' + token);
  if (!raw) return null;
  cache.put('sess_' + token, raw, SESSION_TTL_SECONDS); // sliding expiry
  try {
    return JSON.parse(raw);
  } catch (e) {
    return null;
  }
}

function authenticateAndAuthorize_(action, user) {
  var allowed = ACTION_PERMISSIONS[action];
  if (!allowed) {
    return { ok: false, code: 'UNKNOWN_ACTION', error: 'Unknown action: ' + action };
  }
  if (allowed.indexOf('*') !== -1) {
    return { ok: true, user: user || { name: 'Anonymous', role: 'Guest' } };
  }
  if (!user || !user.role) {
    return { ok: false, code: 'UNAUTHORIZED', error: 'User authentication context is required.' };
  }

  // Anonymous student taking the public assessment (answers are stripped server-side)
  if (user.role === 'Candidate' && CANDIDATE_PUBLIC_ACTIONS.indexOf(action) !== -1) {
    return { ok: true, user: { name: String(user.name || 'Candidate'), role: 'Candidate' } };
  }

  // Every other action requires a valid staff session issued by handleLogin_
  var session = resolveSession_(user.token);
  if (!session || !session.email) {
    return { ok: false, code: 'SESSION_EXPIRED', error: 'Your session has expired. Please sign in again.' };
  }

  var grantedModules = null;
  var employees = readAllRows_('Employees');
  var matched = employees.filter(function (emp) {
    return String(emp.Email).toLowerCase() === String(session.email).toLowerCase();
  })[0];
  if (!matched) {
    return { ok: false, code: 'FORBIDDEN', error: 'Employee account is not registered.' };
  }
  if (String(matched.ApprovalStatus || 'Approved') !== 'Approved') {
    return { ok: false, code: 'PENDING_APPROVAL', error: 'Your account is pending Super Admin approval.' };
  }
  if (String(matched.Active).toLowerCase() === 'false') {
    return { ok: false, code: 'FORBIDDEN', error: 'Employee account is inactive.' };
  }
  // Identity comes from the sheet, not from the request
  user = {
    email: String(matched.Email).toLowerCase(),
    role: matched.Role,
    employeeId: matched.EmployeeID,
    name: matched.Name
  };
  if (matched.AllowedModules) {
    grantedModules = String(matched.AllowedModules).split(',').map(function (s) { return s.trim(); }).filter(Boolean);
  }

  if (user.role === 'Super Admin') {
    return { ok: true, user: user };
  }

  // Super-Admin-only actions (delete, approvals, settings) can never be unlocked by a tab grant
  if (allowed.length === 1 && allowed[0] === 'Super Admin') {
    return { ok: false, code: 'FORBIDDEN', error: 'Only Super Admin can perform "' + action + '".' };
  }

  var reqModule = ACTION_MODULE_MAP[action];
  if (grantedModules && reqModule) {
    if (grantedModules.indexOf('*') !== -1 || grantedModules.indexOf(reqModule) !== -1) {
      return { ok: true, user: user };
    }
    return { ok: false, code: 'FORBIDDEN', error: 'Module "' + reqModule + '" access was not granted by Admin.' };
  }

  if (allowed.indexOf(user.role) === -1) {
    return { ok: false, code: 'FORBIDDEN', error: 'Role "' + user.role + '" is not permitted for action "' + action + '".' };
  }
  return { ok: true, user: user };
}

function handleRequest_(req) {
  var action = req.action;
  var payload = req.payload || {};
  var user = req.user || null;

  try {
    var auth = authenticateAndAuthorize_(action, user);
    if (!auth.ok) {
      return jsonResponse_(false, null, auth.error, auth.code);
    }
    var actor = auth.user;
    var isWrite = action.indexOf('get') !== 0 && action !== 'healthCheck' && action !== 'login' && action !== 'checkDuplicateCandidate';
    var lock = null;
    if (isWrite) {
      if (payload.idempotencyKey) {
        var cached = checkIdempotency_(payload.idempotencyKey);
        if (cached) return jsonResponse_(true, cached, null, 'OK_IDEMPOTENT');
      }
      lock = LockService.getScriptLock();
      lock.waitLock(15000);
    }

    var result;
    try {
      result = dispatchAction_(action, payload, actor);
      if (isWrite && payload.idempotencyKey) {
        storeIdempotency_(payload.idempotencyKey, result);
      }
    } finally {
      if (lock) lock.releaseLock();
    }
    return jsonResponse_(true, result, null, 'OK');
  } catch (err) {
    return jsonResponse_(false, null, err.message || String(err), 'SERVER_ERROR');
  }
}

function dispatchAction_(action, payload, actor) {
  switch (action) {
    case 'healthCheck':
      return { status: 'healthy', timestamp: nowIso_(), org: APP_CONFIG.ORGANIZATION_NAME };
    case 'login':
      return handleLogin_(payload);
    case 'registerEmployee':
      return registerEmployee_(payload);
    case 'studentRegisterEnquiry':
      return createCandidate_(payload, { name: 'Student Self-Registration', role: 'Candidate' });
    case 'getPublishedAssessmentsForStudent':
      return getAssessments_(payload, { role: 'Candidate' });
    case 'uploadStudentPhoto':
      return uploadDocument_(Object.assign({}, payload, { Category: 'Candidate Photo' }), { name: 'Student Self-Registration', role: 'Candidate' });
    case 'getDashboardStats':
      return getDashboardStats_(payload, actor);

    // Candidates
    case 'getCandidates':
      return getCandidates_(payload, actor);
    case 'getCandidateById':
      return getCandidateById_(payload.candidateId, actor);
    case 'checkDuplicateCandidate':
      return checkDuplicateCandidate_(payload);
    case 'createCandidate':
      return createCandidate_(payload, actor);
    case 'updateCandidate':
      return updateCandidate_(payload, actor);
    case 'deleteCandidate':
      return deleteCandidate_(payload, actor);

    // Master data
    case 'getPrograms':
      return readAllRows_('Programs');
    case 'saveProgram':
      return saveProgram_(payload, actor);
    case 'deleteProgram':
      return deleteProgram_(payload, actor);
    case 'getBankPartners':
      return readAllRows_('BankPartners');
    case 'saveBankPartner':
      return saveBankPartner_(payload, actor);
    case 'getEmployees':
      return readAllRows_('Employees').map(function (e) {
        var copy = Object.assign({}, e);
        delete copy.Password;
        return copy;
      });
    case 'saveEmployee':
      return saveEmployee_(payload, actor);
    case 'approveEmployee':
      return approveEmployee_(payload, actor);

    // Assessments
    case 'getAssessments':
      return getAssessments_(payload, actor);
    case 'createAssessment':
      return createAssessment_(payload, actor);
    case 'updateAssessment':
      return updateAssessment_(payload, actor);
    case 'getQuestions':
      return getQuestions_(payload, actor);
    case 'saveQuestion':
      return saveQuestion_(payload, actor);
    case 'bulkUploadQuestions':
      return bulkUploadQuestions_(payload, actor);
    case 'deleteQuestion':
      return deleteQuestion_(payload, actor);
    case 'submitAssessment':
      return submitAssessment_(payload, actor);
    case 'saveAssessmentResult':
      return saveAssessmentResult_(payload, actor);
    case 'getAssessmentAttempts':
      return getAssessmentAttempts_(payload, actor);

    // Counselling & Follow-ups
    case 'getCounselling':
      return getCounselling_(payload, actor);
    case 'createCounselling':
      return createCounselling_(payload, actor);
    case 'getFollowUps':
      return getFollowUps_(payload, actor);
    case 'createFollowUp':
      return createFollowUp_(payload, actor);
    case 'updateFollowUp':
      return updateFollowUp_(payload, actor);

    // L1 & L2
    case 'getL1L2Results':
      return getL1L2Results_(payload);
    case 'saveL1Result':
      return saveL1Result_(payload, actor);
    case 'saveL2Result':
      return saveL2Result_(payload, actor);

    // Offers
    case 'getOffers':
      return getOffers_(payload);
    case 'saveOffer':
      return saveOffer_(payload, actor);

    // Payments
    case 'getPayments':
      return getPayments_(payload);
    case 'savePayment':
      return savePayment_(payload, actor);
    case 'verifyPayment':
      return verifyPayment_(payload, actor);

    // Joining & Training
    case 'getJoining':
      return getJoining_(payload);
    case 'updateJoining':
      return updateJoining_(payload, actor);
    case 'getTraining':
      return getTraining_(payload);
    case 'saveTrainingRecord':
      return saveTrainingRecord_(payload, actor);
    case 'saveTrainingProgress':
      return saveTrainingProgress_(payload, actor);
    case 'confirmCompletion':
      return confirmCompletion_(payload, actor);

    // Drive & Documents
    case 'getDocuments':
      return getDocuments_(payload);
    case 'uploadDocument':
      return uploadDocument_(payload, actor);
    case 'getDocumentFile':
      return getDocumentFile_(payload);

    // Logs, Reports & Settings
    case 'getActivityLogs':
      return getActivityLogs_(payload);
    case 'getReports':
      return getReports_(payload, actor);
    case 'getSettings':
      return readAllRows_('Settings');
    case 'updateSettings':
      return updateSettings_(payload, actor);

    default:
      throw new Error('Unhandled action: ' + action);
  }
}

function handleLogin_(payload) {
  if (!payload.email || !payload.password) {
    throw new Error('Email and password are required to sign in.');
  }
  var employees = readAllRows_('Employees');
  var found = employees.filter(function (e) {
    return String(e.Email).toLowerCase() === String(payload.email).trim().toLowerCase();
  })[0];

  if (!found) {
    throw new Error('Account not found. Please register for first-time employee access.');
  }
  if (String(found.ApprovalStatus || 'Approved') === 'Pending') {
    throw new Error('Your first-time login is awaiting Super Admin approval.');
  }
  if (String(found.ApprovalStatus) === 'Rejected') {
    throw new Error('Your access request was rejected by Super Admin.');
  }
  if (String(found.Active).toLowerCase() === 'false') {
    throw new Error('Your employee account is deactivated. Contact Super Admin.');
  }
  if (String(found.Password || '') !== String(payload.password)) {
    throw new Error('Invalid email or password.');
  }
  var safeUser = Object.assign({}, found);
  delete safeUser.Password;
  safeUser.SessionToken = createSession_(found);
  return safeUser;
}

function registerEmployee_(payload) {
  if (!payload.Name || !payload.Email || !payload.Phone || !payload.Password) {
    throw new Error('Name, Email, Phone, and Password are required.');
  }
  var employees = readAllRows_('Employees');
  var dup = employees.filter(function (e) {
    return String(e.Email).toLowerCase() === String(payload.Email).trim().toLowerCase();
  })[0];
  if (dup) {
    throw new Error('An employee account with this email already exists (Status: ' + (dup.ApprovalStatus || 'Approved') + ').');
  }
  var rec = {
    EmployeeID: generatePrefixedId_('EMP'),
    Name: payload.Name.trim(),
    Email: payload.Email.trim().toLowerCase(),
    Phone: String(payload.Phone).replace(/\D/g, '').slice(-10),
    Role: payload.Role || 'Counsellor',
    Active: false,
    ApprovalStatus: 'Pending',
    AllowedModules: '',
    Password: payload.Password,
    ApprovedBy: '',
    ApprovedAt: ''
  };
  appendObjectRow_('Employees', rec);
  logActivity_('', 'Employee Signup Request', rec.Name + ' (' + rec.Email + ') requested ' + rec.Role + ' access', rec.Name, '', 'Pending');
  var safe = Object.assign({}, rec);
  delete safe.Password;
  return safe;
}

function saveProgram_(payload, actor) {
  if (!payload.Name) throw new Error('Program Name is required.');
  var code = payload.ProgramCode ? String(payload.ProgramCode).trim() : generatePrefixedId_('PRG');
  var existing = readAllRows_('Programs').filter(function (p) { return p.ProgramCode === code; })[0];
  var record = {
    ProgramCode: code,
    Name: payload.Name,
    Description: payload.Description || '',
    Duration: payload.Duration || '4 Months',
    Eligibility: payload.Eligibility || '',
    AssessmentRequired: payload.AssessmentRequired !== undefined ? payload.AssessmentRequired : true,
    TrainingDurationMonths: Number(payload.TrainingDurationMonths || 4),
    Active: payload.Active !== undefined ? payload.Active : true
  };
  if (existing) {
    return updateObjectRow_('Programs', 'ProgramCode', code, record);
  }
  return appendObjectRow_('Programs', record);
}

function deleteProgram_(payload, actor) {
  if (actor.role !== 'Super Admin') {
    throw new Error('Only Super Admin can delete programs.');
  }
  if (!payload.ProgramCode) throw new Error('ProgramCode is required.');
  var sheet = getSheet_('Programs');
  var rows = readAllRows_('Programs');
  for (var i = 0; i < rows.length; i++) {
    if (rows[i].ProgramCode === payload.ProgramCode) {
      sheet.deleteRow(rows[i]._rowIndex);
      return { deleted: true, ProgramCode: payload.ProgramCode };
    }
  }
  throw new Error('Program not found.');
}

function saveBankPartner_(payload, actor) {
  var bankId = payload.BankID || generatePrefixedId_('BNK');
  var existing = readAllRows_('BankPartners').filter(function (b) { return b.BankID === bankId; })[0];
  var record = {
    BankID: bankId,
    BankName: payload.BankName || '',
    ProjectName: payload.ProjectName || '',
    Location: payload.Location || '',
    ContactPerson: payload.ContactPerson || '',
    ContactEmail: payload.ContactEmail || '',
    ContactNumber: payload.ContactNumber || '',
    Status: payload.Status || 'Active'
  };
  if (existing) {
    return updateObjectRow_('BankPartners', 'BankID', bankId, record);
  }
  return appendObjectRow_('BankPartners', record);
}

function saveEmployee_(payload, actor) {
  var empId = payload.EmployeeID || generatePrefixedId_('EMP');
  var existing = readAllRows_('Employees').filter(function (e) { return e.EmployeeID === empId; })[0];
  var allowedModulesStr = Array.isArray(payload.AllowedModules)
    ? payload.AllowedModules.join(',')
    : (payload.AllowedModules !== undefined ? payload.AllowedModules : (existing ? existing.AllowedModules : ''));

  var record = {
    EmployeeID: empId,
    Name: payload.Name || (existing ? existing.Name : ''),
    Email: payload.Email || (existing ? existing.Email : ''),
    Phone: payload.Phone || (existing ? existing.Phone : ''),
    Role: payload.Role || (existing ? existing.Role : 'Counsellor'),
    Active: payload.Active !== undefined ? payload.Active : (existing ? existing.Active : true),
    ApprovalStatus: payload.ApprovalStatus || (existing ? existing.ApprovalStatus : 'Approved'),
    AllowedModules: allowedModulesStr,
    Password: payload.Password ? payload.Password : (existing ? existing.Password : 'Welcome@123'),
    ApprovedBy: payload.ApprovedBy !== undefined ? payload.ApprovedBy : (existing ? existing.ApprovedBy : actor.name),
    ApprovedAt: payload.ApprovedAt !== undefined ? payload.ApprovedAt : (existing ? existing.ApprovedAt : nowIso_())
  };
  if (existing) {
    var updated = updateObjectRow_('Employees', 'EmployeeID', empId, record);
    delete updated.Password;
    return updated;
  }
  appendObjectRow_('Employees', record);
  var safe = Object.assign({}, record);
  delete safe.Password;
  return safe;
}

function approveEmployee_(payload, actor) {
  if (actor.role !== 'Super Admin') {
    throw new Error('Only Super Admin can approve or reject employee logins.');
  }
  if (!payload.EmployeeID || !payload.ApprovalStatus) {
    throw new Error('EmployeeID and ApprovalStatus are required.');
  }
  var existing = readAllRows_('Employees').filter(function (e) { return e.EmployeeID === payload.EmployeeID; })[0];
  if (!existing) throw new Error('Employee not found.');

  var approved = payload.ApprovalStatus === 'Approved';
  var allowedStr = Array.isArray(payload.AllowedModules)
    ? payload.AllowedModules.join(',')
    : (payload.AllowedModules !== undefined ? payload.AllowedModules : existing.AllowedModules);

  var updated = updateObjectRow_('Employees', 'EmployeeID', payload.EmployeeID, {
    ApprovalStatus: payload.ApprovalStatus,
    Active: approved,
    Role: payload.Role || existing.Role,
    AllowedModules: allowedStr,
    ApprovedBy: actor.name,
    ApprovedAt: nowIso_()
  });
  logActivity_('', 'Employee Approval', existing.Name + ' (' + existing.Email + ') ' + payload.ApprovalStatus + ' by ' + actor.name, actor.name, existing.ApprovalStatus || 'Pending', payload.ApprovalStatus);
  delete updated.Password;
  return updated;
}

function getL1L2Results_(payload) {
  var l1 = readAllRows_('L1Results');
  var l2 = readAllRows_('L2Results');
  if (payload.candidateId) {
    l1 = l1.filter(function (r) { return r.CandidateID === payload.candidateId; });
    l2 = l2.filter(function (r) { return r.CandidateID === payload.candidateId; });
  }
  return { l1: l1, l2: l2 };
}

function saveL1Result_(payload, actor) {
  if (!payload.CandidateID) throw new Error('CandidateID is required.');
  var rec = {
    L1ID: generatePrefixedId_('L1'),
    CandidateID: payload.CandidateID,
    ScheduledAt: payload.ScheduledAt || nowIso_(),
    Interviewer: payload.Interviewer || actor.name,
    AssessmentType: payload.AssessmentType || 'Technical & Communication',
    TechnicalScore: Number(payload.TechnicalScore || 0),
    CommunicationScore: Number(payload.CommunicationScore || 0),
    OverallScore: Number(payload.OverallScore || 0),
    Remarks: payload.Remarks || '',
    Result: payload.Result || 'On Hold',
    DocumentID: payload.DocumentID || ''
  };
  appendObjectRow_('L1Results', rec);
  var candidate = readAllRows_('Candidates').filter(function (c) { return c.CandidateID === payload.CandidateID; })[0];
  if (candidate) {
    var prevStage = candidate.PipelineStage;
    var nextStage = rec.Result === 'Selected' ? 'L2' : 'L1';
    updateObjectRow_('Candidates', 'CandidateID', payload.CandidateID, {
      PipelineStage: nextStage,
      UpdatedBy: actor.name,
      UpdatedAt: nowIso_()
    });
    logActivity_(payload.CandidateID, 'L1 Assessment', 'L1 result recorded: ' + rec.Result + ' (Score: ' + rec.OverallScore + ')', actor.name, prevStage, nextStage);
  }
  return rec;
}

function saveL2Result_(payload, actor) {
  if (!payload.CandidateID) throw new Error('CandidateID is required.');
  var rec = {
    L2ID: generatePrefixedId_('L2'),
    CandidateID: payload.CandidateID,
    ScheduledAt: payload.ScheduledAt || nowIso_(),
    Interviewer: payload.Interviewer || actor.name,
    Feedback: payload.Feedback || '',
    BankingKnowledge: Number(payload.BankingKnowledge || 0),
    CommunicationScore: Number(payload.CommunicationScore || 0),
    OverallScore: Number(payload.OverallScore || 0),
    Remarks: payload.Remarks || '',
    Result: payload.Result || 'On Hold',
    DocumentID: payload.DocumentID || ''
  };
  appendObjectRow_('L2Results', rec);
  var candidate = readAllRows_('Candidates').filter(function (c) { return c.CandidateID === payload.CandidateID; })[0];
  if (candidate) {
    var prevStage = candidate.PipelineStage;
    var nextStage = rec.Result === 'Selected' ? 'Offer' : 'L2';
    updateObjectRow_('Candidates', 'CandidateID', payload.CandidateID, {
      PipelineStage: nextStage,
      UpdatedBy: actor.name,
      UpdatedAt: nowIso_()
    });
    logActivity_(payload.CandidateID, 'L2 Assessment', 'L2 result recorded: ' + rec.Result + ' (Score: ' + rec.OverallScore + ')', actor.name, prevStage, nextStage);
  }
  return rec;
}

function getOffers_(payload) {
  var rows = readAllRows_('Offers');
  if (payload.candidateId) {
    return rows.filter(function (r) { return r.CandidateID === payload.candidateId; });
  }
  return rows;
}

function saveOffer_(payload, actor) {
  if (!payload.CandidateID) throw new Error('CandidateID is required.');
  var offerId = payload.OfferID || generatePrefixedId_('OFR');
  var existing = readAllRows_('Offers').filter(function (o) { return o.OfferID === offerId; })[0];
  var rec = {
    OfferID: offerId,
    CandidateID: payload.CandidateID,
    OfferDate: payload.OfferDate || nowIso_().slice(0, 10),
    ProgramCode: payload.ProgramCode || '',
    BankID: payload.BankID || '',
    Designation: payload.Designation || '',
    Stipend: payload.Stipend || '',
    TrainingDuration: payload.TrainingDuration || '4 Months',
    JoiningDate: payload.JoiningDate || '',
    Status: payload.Status || 'Draft',
    FileID: payload.FileID || ''
  };
  if (existing) {
    updateObjectRow_('Offers', 'OfferID', offerId, rec);
    logActivity_(payload.CandidateID, 'Offer Update', 'Offer ' + offerId + ' status updated to ' + rec.Status, actor.name, existing.Status, rec.Status);
  } else {
    appendObjectRow_('Offers', rec);
    logActivity_(payload.CandidateID, 'Offer Created', 'Offer ' + offerId + ' created (' + rec.Status + ')', actor.name, '', rec.Status);
  }
  if (rec.Status === 'Released' || rec.Status === 'Accepted') {
    updateObjectRow_('Candidates', 'CandidateID', payload.CandidateID, {
      PipelineStage: rec.Status === 'Accepted' ? 'Payment' : 'Offer',
      BankID: rec.BankID || '',
      UpdatedBy: actor.name,
      UpdatedAt: nowIso_()
    });
  }
  return rec;
}

function getJoining_(payload) {
  var rows = readAllRows_('Joining');
  if (payload.candidateId) {
    return rows.filter(function (r) { return r.CandidateID === payload.candidateId; });
  }
  return rows;
}

function updateJoining_(payload, actor) {
  if (!payload.CandidateID) throw new Error('CandidateID is required.');
  var joiningId = payload.JoiningID || generatePrefixedId_('JON');
  var existing = readAllRows_('Joining').filter(function (j) { return j.CandidateID === payload.CandidateID; })[0];
  var rec = {
    JoiningID: existing ? existing.JoiningID : joiningId,
    CandidateID: payload.CandidateID,
    JoiningDate: payload.JoiningDate || '',
    Status: payload.Status || 'Not Joined',
    ProgramCode: payload.ProgramCode || '',
    TrainerID: payload.TrainerID || '',
    Batch: payload.Batch || '',
    BankID: payload.BankID || '',
    DocumentsVerified: Boolean(payload.DocumentsVerified),
    Remarks: payload.Remarks || ''
  };
  if (existing) {
    updateObjectRow_('Joining', 'JoiningID', existing.JoiningID, rec);
  } else {
    appendObjectRow_('Joining', rec);
  }
  var candUpdates = {
    BankID: rec.BankID || '',
    UpdatedBy: actor.name,
    UpdatedAt: nowIso_()
  };
  if (rec.Status === 'Joined') {
    candUpdates.PipelineStage = 'Training';
    candUpdates.OverallStatus = 'Ongoing';
  }
  updateObjectRow_('Candidates', 'CandidateID', payload.CandidateID, candUpdates);
  logActivity_(payload.CandidateID, 'Joining', 'Joining status set to ' + rec.Status + (rec.Batch ? ' (Batch: ' + rec.Batch + ')' : ''), actor.name, existing ? existing.Status : '', rec.Status);
  return rec;
}

function getActivityLogs_(payload) {
  var rows = readAllRows_('ActivityLogs');
  if (payload.candidateId) {
    rows = rows.filter(function (r) { return r.CandidateID === payload.candidateId; });
  }
  rows.sort(function (a, b) {
    return String(b.DateTime).localeCompare(String(a.DateTime));
  });
  return rows;
}

function updateSettings_(payload, actor) {
  var items = Array.isArray(payload.settings) ? payload.settings : [payload];
  items.forEach(function (item) {
    if (!item.Key) return;
    var updated = updateObjectRow_('Settings', 'Key', item.Key, {
      Key: item.Key,
      Value: item.Value,
      Description: item.Description || ''
    });
    if (!updated) {
      appendObjectRow_('Settings', {
        Key: item.Key,
        Value: item.Value,
        Description: item.Description || ''
      });
    }
  });
  logActivity_('', 'Settings Updated', 'System settings modified by ' + actor.name, actor.name, '', '');
  return readAllRows_('Settings');
}
