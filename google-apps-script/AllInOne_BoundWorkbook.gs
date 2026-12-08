/**
 * AllInOne_BoundWorkbook.gs
 * Single-file Google Apps Script combining all 10 HTD ERP modules for ONE Google Workbook (20 tabs).
 * Paste into Extensions -> Apps Script inside your Google Sheet, run setupEnvironment(), and Deploy as Web App.
 */

// ==================== Config.gs ====================
/**
 * Config.gs - Central configuration, spreadsheet schema, RBAC matrix, and utilities
 * for HTD Candidate Management ERP / CRM (Version 1).
 *
 * Update SHEET_ID and DRIVE_FOLDER_ID (or set via Script Properties) before deploying.
 */

var APP_CONFIG = {
  SHEET_ID: PropertiesService.getScriptProperties().getProperty('GOOGLE_SHEET_ID') || 'CONFIGURE_YOUR_SHEET_ID',
  DRIVE_FOLDER_ID: PropertiesService.getScriptProperties().getProperty('GOOGLE_DRIVE_FOLDER_ID') || 'CONFIGURE_YOUR_DRIVE_FOLDER_ID',
  ORGANIZATION_NAME: 'Disciples Corporate School',
  DEFAULT_ID_PREFIX: 'HTD',
  MAX_UPLOAD_MB: 5,
  ALLOWED_MIME_TYPES: ['application/pdf', 'image/jpeg', 'image/png', 'image/jpg', 'image/webp'],
  ROLES: {
    SUPER_ADMIN: 'Super Admin',
    ADMIN_HR: 'Admin / HR',
    COUNSELLOR: 'Counsellor',
    TRAINER: 'Trainer / Assessment Employee',
    FINANCE: 'Finance Employee',
    CANDIDATE: 'Candidate'
  }
};

var SHEET_SCHEMA = {
  Candidates: [
    'CandidateID', 'EnquiryDate', 'EnquiryTime', 'ProgramInterested', 'ProgramCode',
    'Name', 'AadhaarNo', 'PANNumber', 'Email', 'Mobile', 'WhatsAppNo', 'Gender', 'DOB', 'College', 'Qualification',
    'FatherName', 'FatherPhone', 'MotherName', 'MotherPhone', 'Address', 'Source',
    'CounselledBy', 'ProgramEnquired', 'ProgramSuggested', 'PreferredBatch', 'Timings',
    'Remarks', 'PipelineStage', 'OverallStatus', 'TrainingStatus', 'DeploymentStatus',
    'BankID', 'CreatedBy', 'CreatedAt', 'UpdatedBy', 'UpdatedAt',
    'Stream', 'DashboardCode', 'ProgramOther', 'CounsellorName', 'ExtraFields',
    'PhotoURL', 'AadhaarDocURL', 'PANDocURL', 'MarksDocURL', 'TestScore', 'ApplicationFeeStatus',
    'SlotDate', 'SlotTime', 'SlotBookedAt'
  ],
  Programs: [
    'ProgramCode', 'Name', 'Description', 'Duration', 'Eligibility',
    'AssessmentRequired', 'TrainingDurationMonths', 'Active',
    'DashboardCode', 'CounsellorID', 'CounsellorName', 'ApplicationFee', 'ProgramFee', 'IsOther', 'CounsellorIDs'
  ],
  Dashboards: [
    'DashboardCode', 'DashboardName', 'FullFlow', 'Active'
  ],
  MasterLists: [
    'ListName', 'Value', 'Extra'
  ],
  EmployabilityTests: [
    'TestID', 'CandidateID', 'DashboardCode', 'ProgramCode', 'StartedAt', 'SubmittedAt',
    'TotalQuestions', 'Attempted', 'Correct', 'Percentage',
    'Communication', 'GeneralAwareness', 'InterviewSkills', 'Aptitude', 'QuestionSource'
  ],
  Employees: [
    'EmployeeID', 'Name', 'Email', 'Phone', 'Role', 'Active',
    'ApprovalStatus', 'AllowedModules', 'Password', 'ApprovedBy', 'ApprovedAt', 'AssignedPrograms'
  ],
  BankPartners: [
    'BankID', 'BankName', 'ProjectName', 'Location', 'ContactPerson',
    'ContactEmail', 'ContactNumber', 'Status'
  ],
  Assessments: [
    'AssessmentID', 'ProgramCode', 'Category', 'Title', 'DurationMin',
    'PassPercent', 'TotalMarks', 'Published', 'CreatedBy', 'CreatedAt'
  ],
  Questions: [
    'QuestionID', 'AssessmentID', 'ProgramCode', 'AssessmentType', 'QuestionType',
    'Question', 'OptionA', 'OptionB', 'OptionC', 'OptionD', 'CorrectAnswer',
    'Marks', 'Difficulty', 'Active'
  ],
  AssessmentAttempts: [
    'AttemptID', 'CandidateID', 'AssessmentID', 'StartedAt', 'SubmittedAt',
    'TotalQuestions', 'Attempted', 'Correct', 'Incorrect', 'Unanswered',
    'TotalMarks', 'ObtainedMarks', 'Percentage', 'Result', 'EvaluatedBy', 'EvalStatus'
  ],
  AssessmentAnswers: [
    'AnswerID', 'AttemptID', 'QuestionID', 'Answer', 'IsCorrect', 'MarksAwarded', 'EvaluatedBy'
  ],
  Counselling: [
    'CounsellingID', 'CandidateID', 'CounsellorID', 'Date', 'InterestedProgram',
    'RecommendedProgram', 'Expectations', 'Remarks', 'FeeDiscussion', 'Outcome', 'CreatedAt', 'CounsellorName'
  ],
  FollowUps: [
    'FollowUpID', 'CandidateID', 'AssignedTo', 'Date', 'Time', 'Type', 'Remarks',
    'Outcome', 'NextDate', 'NextTime', 'Status', 'CreatedAt', 'UpdatedAt', 'AssignedToName'
  ],
  L1Results: [
    'L1ID', 'CandidateID', 'ScheduledAt', 'Interviewer', 'AssessmentType',
    'TechnicalScore', 'CommunicationScore', 'OverallScore', 'Remarks', 'Result', 'DocumentID', 'InterviewerID', 'RecordedBy', 'RecordedAt'
  ],
  L2Results: [
    'L2ID', 'CandidateID', 'ScheduledAt', 'Interviewer', 'Feedback',
    'BankingKnowledge', 'CommunicationScore', 'OverallScore', 'Remarks', 'Result', 'DocumentID', 'InterviewerID', 'RecordedBy', 'RecordedAt'
  ],
  Offers: [
    'OfferID', 'CandidateID', 'OfferDate', 'ProgramCode', 'BankID', 'Designation',
    'Stipend', 'TrainingDuration', 'JoiningDate', 'Status', 'FileID'
  ],
  Payments: [
    'PaymentID', 'CandidateID', 'Amount', 'Date', 'Mode', 'TransactionID',
    'ScreenshotFileID', 'Status', 'VerifiedBy', 'VerifiedAt', 'Remarks', 'PaymentType'
  ],
  Joining: [
    'JoiningID', 'CandidateID', 'JoiningDate', 'Status', 'ProgramCode', 'TrainerID',
    'Batch', 'BankID', 'DocumentsVerified', 'Remarks'
  ],
  Training: [
    'TrainingID', 'CandidateID', 'StartDate', 'ExpectedCompletion', 'ActualCompletion',
    'TrainerID', 'ProgramCode', 'Batch', 'Status', 'ConfirmedBy'
  ],
  TrainingMonthlyProgress: [
    'ProgressID', 'CandidateID', 'MonthNo', 'Topics', 'AttendancePercent',
    'AssessmentScore', 'PracticalPerformance', 'TrainerRemarks', 'MonthStatus', 'UpdatedAt'
  ],
  Documents: [
    'DocumentID', 'CandidateID', 'Category', 'FileName', 'DriveFileID',
    'MimeType', 'SizeKB', 'UploadedBy', 'UploadedAt', 'FileURL'
  ],
  DeletedRecords: [
    'DeletedID', 'DeletedAt', 'DeletedBy', 'DeletedByRole', 'Tab', 'RecordID', 'CandidateID', 'DashboardCode', 'Reason', 'RecordJSON'
  ],
  ActivityLogs: [
    'ActivityID', 'CandidateID', 'ActivityType', 'Description', 'UpdatedBy',
    'DateTime', 'PreviousStatus', 'NewStatus'
  ],
  Settings: [
    'Key', 'Value', 'Description'
  ]
};

/**
 * One-time setup helper: Run from Apps Script Editor to create all 20 tabs,
 * headers, default settings, and Drive folder tree.
 */
function setupEnvironment() {
  var ss = getSpreadsheet_();
  var sheetNames = Object.keys(SHEET_SCHEMA);
  sheetNames.forEach(function (name) {
    var sheet = ss.getSheetByName(name);
    if (!sheet) {
      sheet = ss.insertSheet(name);
    }
    ensureHeaders_(sheet, SHEET_SCHEMA[name]);
  });

  // Seed default Settings if empty
  var settingsSheet = ss.getSheetByName('Settings');
  if (settingsSheet.getLastRow() <= 1) {
    var defaults = [
      ['ID_PREFIX', 'HTD', 'Candidate ID prefix (e.g. HTD-2026-0001)'],
      ['CHECK_DUPLICATE_MOBILE', 'true', 'Warn/prevent duplicate mobile numbers'],
      ['CHECK_DUPLICATE_EMAIL', 'true', 'Warn/prevent duplicate email addresses'],
      ['MAX_UPLOAD_SIZE_MB', '5', 'Maximum file upload size in MB'],
      ['ALLOWED_FILE_TYPES', 'PDF,JPG,PNG', 'Allowed document formats'],
      ['DEFAULT_TRAINING_MONTHS', '4', 'Default HTD training duration in months']
    ];
    settingsSheet.getRange(2, 1, defaults.length, 3).setValues(defaults);
  }

  // Seed ONE Super Admin (the script owner) if the Employees sheet is empty. No demo / placeholder staff.
  var empSheet = ss.getSheetByName('Employees');
  if (empSheet.getLastRow() <= 1) {
    seedSuperAdmin_();
  }

  ensureDefaultSettings_();
  seedMasterData_();
  formatSlotColumns_();

  // Ensure root Drive subfolders
  ensureRootDriveFolders_();
  return { success: true, message: 'All tabs, dashboards, programs, lists and Drive root folders initialized.' };
}

function onOpen() {
  try {
    SpreadsheetApp.getUi()
      .createMenu('HTD ERP')
      .addItem('0. RUN FULL SETUP (everything below, in one go)', 'runFullSetup')
      .addItem('1. Initialize All 20 Tabs & Drive Folder', 'setupEnvironment')
      .addItem('2. Show Workbook & Drive IDs', 'showSetupIds_')
      .addItem('3. Set up dashboard sheets (one Sheet per program)', 'setupDashboardBooks')
      .addItem('4. Copy existing data into dashboard sheets', 'migrateDataToDashboardBooks')
      .addToUi();
  } catch (e) {
    // Ignored when executed outside Spreadsheet UI context
  }
}

function showSetupIds_() {
  var ss = getSpreadsheet_();
  var root = ensureRootDriveFolders_();
  SpreadsheetApp.getUi().alert(
    'HTD ERP Configuration IDs:\n\n' +
    'GOOGLE_SHEET_ID: ' + ss.getId() + '\n' +
    'GOOGLE_DRIVE_FOLDER_ID: ' + root.getId() + '\n\n' +
    'Deploy this script as a Web App and copy the Web App URL into src/config/appConfig.js.'
  );
}

// ------------------------- Security helpers (v1.3) -------------------------

function toHex_(bytes) {
  return bytes.map(function (b) { return ('0' + (b & 0xff).toString(16)).slice(-2); }).join('');
}

function digestPassword_(salt, plain) {
  var h = salt + ':' + plain;
  for (var i = 0; i < 100; i++) {
    h = toHex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, h + salt, Utilities.Charset.UTF_8));
  }
  return h;
}

/** Salted, iterated SHA-256. Stored in the Password column as  h1$<salt>$<hash>  - never plain text. */
function hashPassword_(plain) {
  var salt = Utilities.getUuid().replace(/-/g, '').slice(0, 16);
  return 'h1$' + salt + '$' + digestPassword_(salt, String(plain));
}

function safeEquals_(a, b) {
  a = String(a); b = String(b);
  var diff = a.length ^ b.length;
  for (var i = 0; i < Math.max(a.length, b.length); i++) {
    diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  }
  return diff === 0;
}

function verifyPassword_(stored, plain) {
  stored = String(stored || '');
  if (stored.indexOf('h1$') === 0) {
    var parts = stored.split('$');
    return parts.length === 3 && safeEquals_(digestPassword_(parts[1], String(plain)), parts[2]);
  }
  return stored !== '' && safeEquals_(stored, String(plain)); // legacy plain text - upgraded on next successful login
}

function assertStrongPassword_(pw) {
  pw = String(pw || '');
  if (pw.length < 8) throw new Error('Password must be at least 8 characters.');
  if (!/[A-Za-z]/.test(pw) || !/[0-9]/.test(pw)) throw new Error('Password must contain letters and numbers.');
}

function randomPassword_() {
  return Utilities.getUuid().replace(/-/g, '').slice(0, 10) + 'Aa1!';
}

/**
 * Creates the first Super Admin = the Google account that owns the script (or Script Property INITIAL_ADMIN_EMAIL).
 * Password = Script Property INITIAL_ADMIN_PASSWORD, otherwise a random one that is shown ONCE in the execution log.
 */
function seedSuperAdmin_() {
  var props = PropertiesService.getScriptProperties();
  var email = String(props.getProperty('INITIAL_ADMIN_EMAIL') || '').trim() || Session.getEffectiveUser().getEmail() || 'admin@example.com';
  var pw = props.getProperty('INITIAL_ADMIN_PASSWORD');
  var generated = false;
  if (!pw) { pw = randomPassword_(); generated = true; }
  assertStrongPassword_(pw);
  appendObjectRow_('Employees', {
    EmployeeID: 'EMP-001', Name: 'Super Admin', Email: email.toLowerCase(), Phone: '', Role: 'Super Admin', Active: true,
    ApprovalStatus: 'Approved', AllowedModules: '*', Password: hashPassword_(pw), ApprovedBy: 'System', ApprovedAt: nowIso_(), AssignedPrograms: ''
  });
  props.deleteProperty('INITIAL_ADMIN_PASSWORD');
  Logger.log('SUPER ADMIN CREATED  login: ' + email.toLowerCase() + (generated ? '   TEMPORARY PASSWORD: ' + pw + '   (change it after first login)' : '   (password from INITIAL_ADMIN_PASSWORD)'));
}

/**
 * Run from the editor if you forgot / need to reset the Super Admin login (EMP-001).
 * Set Script Property INITIAL_ADMIN_PASSWORD first (and optionally INITIAL_ADMIN_EMAIL); otherwise a random one is logged.
 */
function resetSuperAdminAccess() {
  var props = PropertiesService.getScriptProperties();
  var email = String(props.getProperty('INITIAL_ADMIN_EMAIL') || '').trim() || Session.getEffectiveUser().getEmail();
  var pw = props.getProperty('INITIAL_ADMIN_PASSWORD'), generated = false;
  if (!pw) { pw = randomPassword_(); generated = true; }
  assertStrongPassword_(pw);
  var row = readAllRows_('Employees').filter(function (e) { return e.EmployeeID === 'EMP-001'; })[0];
  var upd = { Email: email.toLowerCase(), Role: 'Super Admin', Active: true, ApprovalStatus: 'Approved', AllowedModules: '*', Password: hashPassword_(pw) };
  if (row) updateObjectRow_('Employees', 'EmployeeID', 'EMP-001', upd);
  else appendObjectRow_('Employees', Object.assign({ EmployeeID: 'EMP-001', Name: 'Super Admin', Phone: '', ApprovedBy: 'System', ApprovedAt: nowIso_(), AssignedPrograms: '' }, upd));
  props.deleteProperty('INITIAL_ADMIN_PASSWORD');
  CacheService.getScriptCache().remove('emp_cache');
  Logger.log('Super Admin login: ' + email.toLowerCase() + (generated ? '   TEMPORARY PASSWORD: ' + pw : '   (password you set)'));
}

/**
 * GO-LIVE CLEAN-UP (destructive, guarded): removes every candidate / test / payment / log row and every employee except
 * the Super Admin (EMP-001). Dashboards, programs, form config and master lists are kept.
 * To run it you must first add Script Property  CONFIRM_RESET = YES  (it is removed again afterwards).
 */
function resetForGoLive() {
  var props = PropertiesService.getScriptProperties();
  if (props.getProperty('CONFIRM_RESET') !== 'YES') {
    throw new Error('Safety check: add Script Property CONFIRM_RESET = YES, then run resetForGoLive again.');
  }
  var wipe = ['Candidates', 'Assessments', 'Questions', 'AssessmentAttempts', 'AssessmentAnswers', 'Counselling', 'FollowUps',
    'L1Results', 'L2Results', 'Offers', 'Payments', 'Joining', 'Training', 'TrainingMonthlyProgress', 'Documents', 'ActivityLogs',
    'EmployabilityTests', 'BankPartners'];
  var ss = getSpreadsheet_();
  wipe.forEach(function (n) {
    var sh = ss.getSheetByName(n);
    if (sh && sh.getLastRow() > 1) sh.deleteRows(2, sh.getLastRow() - 1);
  });
  var emp = ss.getSheetByName('Employees');
  var rows = readAllRows_('Employees');
  for (var i = rows.length - 1; i >= 0; i--) {
    if (rows[i].EmployeeID !== 'EMP-001') emp.deleteRow(rows[i]._rowIndex);
  }
  var prog = ss.getSheetByName('Programs');
  if (prog && prog.getLastRow() > 1) {
    var header = prog.getRange(1, 1, 1, prog.getLastColumn()).getValues()[0];
    var iId = header.indexOf('CounsellorID'), iName = header.indexOf('CounsellorName');
    var rng = prog.getRange(2, 1, prog.getLastRow() - 1, header.length), vals = rng.getValues();
    vals.forEach(function (r) { r[iId] = ''; r[iName] = ''; });
    rng.setValues(vals);
  }
  ['SEQ_EMP', 'SEQ_CAND'].forEach(function (k) { props.deleteProperty(k); });
  props.getKeys().forEach(function (k) { if (k.indexOf('SEQ_') === 0 || k.indexOf('CAND_SEQ') === 0) props.deleteProperty(k); });
  props.deleteProperty('CONFIRM_RESET');
  CacheService.getScriptCache().removeAll(['emp_cache', 'pub_programs', 'pub_dashboards', 'pub_formcfg', 'pub_lists']);
  bumpBookMapVersion_();
  Logger.log('Go-live clean-up done. Only the Super Admin remains; run resetSuperAdminAccess() if you need a new password.');
}

// ------------------------- Public read cache + throttle (v1.3) -------------------------

var PUBLIC_CACHE_KEYS = ['pub_programs', 'pub_dashboards', 'pub_formcfg', 'pub_lists', 'emp_cache', 'mc_Settings', 'mc_Programs', 'mc_Dashboards', 'mc_Employees'];

/** The student form loads 4 public lists on every visit; serve them from cache (60 s) so bursts do not hit the Sheet. */
function publicCache_(key, producer) {
  var cache = CacheService.getScriptCache();
  var raw = cache.get(key);
  if (raw) { try { return JSON.parse(raw); } catch (e) { /* recompute */ } }
  var val = producer();
  try {
    var json = JSON.stringify(val === undefined ? null : val);
    if (json.length < 90000) cache.put(key, json, 600); // 10 min; every save through the website clears it at once
  } catch (e2) { /* too large to cache - fine */ }
  return val;
}
function invalidatePublicCache_() { try { CacheService.getScriptCache().removeAll(PUBLIC_CACHE_KEYS); } catch (e) { /* ignore */ } }

/** Simple per-minute cap on anonymous registrations so a bot cannot flood the Sheet / quota. */
function throttlePublic_(bucket, limitSetting, defaultLimit) {
  var settings = getSettingsMap_();
  var limit = Number(settings[limitSetting]) || defaultLimit;
  var cache = CacheService.getScriptCache();
  var key = 'thr_' + bucket + '_' + Math.floor(new Date().getTime() / 60000);
  var n = Number(cache.get(key) || 0) + 1;
  cache.put(key, String(n), 120);
  if (n > limit) throw new Error('The system is very busy right now. Please wait a minute and try again.');
}

function withLock_(fn) {
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try { return fn(); } finally { lock.releaseLock(); }
}

function sendMail_(opts) {
  if (opts && opts.subject) opts.subject = String(opts.subject).replace(/[\r\n]+/g, ' ').slice(0, 200);
  // During a save, e-mails wait until the data is written and the lock is released, so other people's saves are not held up.
  if (CTX_.mailQueue) { CTX_.mailQueue.push(opts); return; }
  MailApp.sendEmail(opts);
}

function flushMailQueue_() {
  var q = CTX_.mailQueue || [];
  CTX_.mailQueue = null;
  q.forEach(function (opts) {
    try { MailApp.sendEmail(opts); } catch (e) { Logger.log('E-mail failed (' + (opts && opts.subject) + '): ' + e); }
  });
}

function getSpreadsheet_() {
  if (APP_CONFIG.SHEET_ID && APP_CONFIG.SHEET_ID !== 'CONFIGURE_YOUR_SHEET_ID') {
    return SpreadsheetApp.openById(APP_CONFIG.SHEET_ID);
  }
  var active = SpreadsheetApp.getActiveSpreadsheet();
  if (active) {
    PropertiesService.getScriptProperties().setProperty('GOOGLE_SHEET_ID', active.getId());
    return active;
  }
  throw new Error('GOOGLE_SHEET_ID is not configured and script is not bound to a Google Sheet.');
}

/**
 * SEC-07: Prevent Google Sheets formula injection by prefixing =, +, -, @, tab, CR.
 */
function sanitizeCell_(val) {
  if (val === null || val === undefined) return '';
  if (typeof val === 'number' || typeof val === 'boolean') return val;
  var str = String(val);
  if (/^[=+\-@\t\r]/.test(str)) {
    return "'" + str;
  }
  return str;
}

function nowIso_() {
  return new Date().toISOString();
}

var ID_SEQUENCE_MAP = {
  PRG: { sheet: 'Programs', field: 'ProgramCode', pad: 3 },
  EMP: { sheet: 'Employees', field: 'EmployeeID', pad: 3 },
  BNK: { sheet: 'BankPartners', field: 'BankID', pad: 3 },
  ASM: { sheet: 'Assessments', field: 'AssessmentID', pad: 3 },
  QUE: { sheet: 'Questions', field: 'QuestionID', pad: 3 },
  ATT: { sheet: 'AssessmentAttempts', field: 'AttemptID', pad: 3 },
  ANS: { sheet: 'AssessmentAnswers', field: 'AnswerID', pad: 4 },
  CNS: { sheet: 'Counselling', field: 'CounsellingID', pad: 3 },
  FUP: { sheet: 'FollowUps', field: 'FollowUpID', pad: 3 },
  L1:  { sheet: 'L1Results', field: 'L1ID', pad: 3 },
  L2:  { sheet: 'L2Results', field: 'L2ID', pad: 3 },
  OFR: { sheet: 'Offers', field: 'OfferID', pad: 3 },
  PAY: { sheet: 'Payments', field: 'PaymentID', pad: 3 },
  JON: { sheet: 'Joining', field: 'JoiningID', pad: 3 },
  TRN: { sheet: 'Training', field: 'TrainingID', pad: 3 },
  TMP: { sheet: 'TrainingMonthlyProgress', field: 'ProgressID', pad: 3 },
  DOC: { sheet: 'Documents', field: 'DocumentID', pad: 3 },
  ACT: { sheet: 'ActivityLogs', field: 'ActivityID', pad: 4 },
  EMT: { sheet: 'EmployabilityTests', field: 'TestID', pad: 4 }
};

function generatePrefixedId_(prefix) {
  var meta = ID_SEQUENCE_MAP[prefix];
  var props = PropertiesService.getScriptProperties();
  var propKey = 'SEQ_' + prefix;
  var maxSeq = Number(props.getProperty(propKey) || 0);
  var padLen = meta ? meta.pad : 3;

  // The counter is the source of truth (one counter across ALL dashboard workbooks). A sheet scan is only needed the very
  // first time (counter missing) - scanning on every save made big sheets slow.
  if (meta && !maxSeq) {
    var rows = withDash_('*', function () { return readColumns_(meta.sheet, [meta.field]); });
    var pat = new RegExp('^' + prefix + '-(\d+)$');
    rows.forEach(function (r) {
      var val = String(r[meta.field] || '');
      var m = val.match(pat);
      if (m) {
        var n = parseInt(m[1], 10);
        if (!isNaN(n) && n > maxSeq) maxSeq = n;
      }
    });
  }

  var next = maxSeq + 1;
  props.setProperty(propKey, String(next));
  var numStr = String(next);
  while (numStr.length < padLen) numStr = '0' + numStr;
  return prefix + '-' + numStr;
}

// ------------------------- Per-dashboard workbooks (v2) -------------------------
/**
 * Each dashboard (program family) can keep its transactional data in its OWN Google Sheet so every dashboard loads and saves fast.
 * Setting  SHEET_ID_<DashboardCode>  (Settings tab) = Google Sheet ID or URL of that dashboard's workbook.
 * A dashboard WITHOUT that setting keeps using this (main) workbook, so nothing is lost and nothing breaks.
 * Master data (Employees, Programs, Dashboards, MasterLists, Settings, Assessments, Questions, BankPartners) always stays in the main workbook.
 */
var DATA_SHEETS = {
  Candidates: 'CandidateID', EmployabilityTests: 'TestID', Counselling: 'CounsellingID', FollowUps: 'FollowUpID',
  L1Results: 'L1ID', L2Results: 'L2ID', Offers: 'OfferID', Payments: 'PaymentID', Joining: 'JoiningID',
  Training: 'TrainingID', TrainingMonthlyProgress: 'ProgressID', Documents: 'DocumentID', ActivityLogs: 'ActivityID',
  AssessmentAttempts: 'AttemptID', AssessmentAnswers: 'AnswerID'
};
var MEMO_SHEETS = { Settings: 1, Programs: 1, Employees: 1, Dashboards: 1 };
/** Per-execution state: dash = '' (main workbook) | DashboardCode | '*' (read across all dashboard workbooks). */
var CTX_ = { dash: '', memo: {}, books: {}, restrict: null };

/** Only Super Admin and Admin / HR may see every dashboard; everyone else is limited to the dashboards assigned to them. */
function isAdminActor_(actor) {
  return Boolean(actor) && (actor.role === 'Super Admin' || actor.role === 'Admin / HR');
}
function sameBook_(a, b) {
  var ia = dashBookId_(a), ib = dashBookId_(b);
  if (ia || ib) return ia === ib;
  return true; // both unmapped -> both live in the main workbook
}
function enforceDashAccess_(actor) {
  if (!actor || !actor.employeeId || isAdminActor_(actor)) return;
  var assigned = actor.assigned || [];
  var dash = CTX_.dash;
  if (dash === '*') {
    if (assigned.length === 1) CTX_.dash = assigned[0];
    else CTX_.restrict = assigned;
    return;
  }
  if (!dash) return; // main workbook: master data only
  var ok = assigned.some(function (c) { return c === dash || sameBook_(c, dash); });
  if (!ok) throw new Error('You do not have access to this dashboard. Ask the admin to assign it to you.');
}

function withDash_(code, fn) {
  var prev = CTX_.dash;
  CTX_.dash = code;
  try { return fn(); } finally { CTX_.dash = prev; }
}

/** Workbook ID configured for a dashboard ('' = use the main workbook). Accepts a bare ID or a full Google Sheets URL. */
function dashBookId_(code) {
  if (!code || code === '*') return '';
  var raw = String(getSettingsMap_()['SHEET_ID_' + code] || '').trim();
  if (!raw) return '';
  var m = raw.match(/\/d\/([a-zA-Z0-9_-]+)/);
  var id = m ? m[1] : raw;
  try {
    var main = getSpreadsheet_().getId();
    return id === main ? '' : id;
  } catch (e) { return id; }
}

function getDataSpreadsheet_(code) {
  var id = dashBookId_(code);
  if (!id) return getSpreadsheet_();
  if (!CTX_.books[id]) CTX_.books[id] = SpreadsheetApp.openById(id);
  return CTX_.books[id];
}

/** Distinct dashboard codes, one per workbook, used when reading "ALL dashboards". '' stands for the main workbook. */
function dataBookCodes_() {
  var seen = {}, out = [], needMain = false;
  readAllRows_('Dashboards').forEach(function (d) {
    if (String(d.Active).toLowerCase() === 'false') return;
    if (CTX_.restrict && CTX_.restrict.indexOf(d.DashboardCode) === -1) return;
    var id = dashBookId_(d.DashboardCode);
    if (!id) needMain = true;
    else if (!seen[id]) { seen[id] = 1; out.push(d.DashboardCode); }
  });
  if (needMain || !out.length) out.unshift('');
  return out;
}

/** CacheService holds 100 KB per value: big lists are gzipped and split into chunks. Returns null on any miss/problem. */
function bigCachePut_(key, obj, ttl) {
  try {
    var data = Utilities.base64Encode(Utilities.gzip(Utilities.newBlob(JSON.stringify(obj), 'text/plain')).getBytes());
    var size = 90000, n = Math.ceil(data.length / size);
    if (n > 20) return;
    var put = {};
    put[key + '_n'] = String(n);
    for (var i = 0; i < n; i++) put[key + '_' + i] = data.substr(i * size, size);
    CacheService.getScriptCache().putAll(put, ttl);
  } catch (e) { /* caching is optional */ }
}
function bigCacheGet_(key) {
  try {
    var cache = CacheService.getScriptCache();
    var n = Number(cache.get(key + '_n'));
    if (!n) return null;
    var keys = [];
    for (var i = 0; i < n; i++) keys.push(key + '_' + i);
    var got = cache.getAll(keys), data = '';
    for (var j = 0; j < n; j++) { var part = got[key + '_' + j]; if (part === undefined || part === null) return null; data += part; }
    var bytes = Utilities.ungzip(Utilities.newBlob(Utilities.base64Decode(data), 'application/x-gzip')).getBytes();
    return JSON.parse(Utilities.newBlob(bytes).getDataAsString());
  } catch (e) { return null; }
}
/** Changes whenever any write request finishes (see handleRequest_), so cached lists are never older than the last save. */
function dataVersion_() { return CacheService.getScriptCache().get('stats_ver') || '0'; }

function sheetFor_(name) {
  var ss = DATA_SHEETS[name] ? getDataSpreadsheet_(CTX_.dash) : getSpreadsheet_();
  var sheet = ss.getSheetByName(name);
  if (!sheet) {
    throw new Error('Missing worksheet tab: ' + name + '. Run setupEnvironment() / setupDashboardBooks() first.');
  }
  return sheet;
}

/** Sheet for WRITING. Touching a master sheet drops its in-memory copy so later reads in this request are fresh. */
function getSheet_(name) {
  if (MEMO_SHEETS[name]) {
    delete CTX_.memo[name];
    delete CTX_.memo.__settingsMap;
    try { CacheService.getScriptCache().remove('mc_' + name); } catch (e) { /* ignore */ }
  }
  if (name === 'Candidates') CTX_.dirty = true; // this request writes candidates: never serve its list from cache afterwards
  return sheetFor_(name);
}

function isAllCtx_(name) { return CTX_.dash === '*' && Boolean(DATA_SHEETS[name]); }

function readAllRows_(sheetName) {
  if (isAllCtx_(sheetName)) {
    var all = [];
    dataBookCodes_().forEach(function (code) {
      withDash_(code, function () {
        readAllRowsOne_(sheetName).forEach(function (r) { r._dash = code; all.push(r); });
      });
    });
    return all;
  }
  if (MEMO_SHEETS[sheetName]) {
    var hit = CTX_.memo[sheetName];
    if (!hit) {
      var shared = CacheService.getScriptCache().get('mc_' + sheetName);
      if (shared) { try { hit = JSON.parse(shared); } catch (e) { hit = null; } }
      if (!hit) {
        hit = readAllRowsOne_(sheetName);
        try { var js = JSON.stringify(hit); if (js.length < 90000) CacheService.getScriptCache().put('mc_' + sheetName, js, 120); } catch (e2) { /* too big */ }
      }
      CTX_.memo[sheetName] = hit;
    }
    return hit.map(function (r) { return Object.assign({}, r); });
  }
  return readAllRowsOne_(sheetName);
}

function readAllRowsOne_(sheetName) {
  if (sheetName === 'Candidates' && !CTX_.dirty) {
    var ckey = 'cr_' + dataVersion_() + '_' + (dashBookId_(CTX_.dash) || 'main');
    var cached = bigCacheGet_(ckey);
    if (cached) return cached;
    var fresh = readAllRowsFromSheet_(sheetName);
    bigCachePut_(ckey, fresh, 90);
    return fresh;
  }
  return readAllRowsFromSheet_(sheetName);
}

function readAllRowsFromSheet_(sheetName) {
  var sheet = sheetFor_(sheetName);
  var lastRow = sheet.getLastRow();
  var lastCol = sheet.getLastColumn();
  if (lastRow < 2 || lastCol < 1) return [];
  var values = sheet.getRange(1, 1, lastRow, lastCol).getValues();
  var headers = values[0];
  var rows = [];
  for (var i = 1; i < values.length; i++) {
    var rowObj = {};
    var empty = true;
    for (var j = 0; j < headers.length; j++) {
      var v = values[i][j];
      if (v instanceof Date) {
        v = v.toISOString();
      }
      if (v !== '' && v !== null && v !== undefined) empty = false;
      rowObj[headers[j]] = v;
    }
    if (!empty) {
      rowObj._rowIndex = i + 1;
      rows.push(rowObj);
    }
  }
  return rows;
}

/** Reads ONLY the requested columns (much cheaper than readAllRows_ on big sheets). Rows keep _rowIndex. */
function readColumns_(sheetName, fields) {
  if (isAllCtx_(sheetName)) {
    var all = [];
    dataBookCodes_().forEach(function (code) {
      withDash_(code, function () {
        readColumnsOne_(sheetName, fields).forEach(function (r) { r._dash = code; all.push(r); });
      });
    });
    return all;
  }
  return readColumnsOne_(sheetName, fields);
}

function readColumnsOne_(sheetName, fields) {
  var sheet = sheetFor_(sheetName);
  var lastRow = sheet.getLastRow();
  var lastCol = sheet.getLastColumn();
  if (lastRow < 2 || lastCol < 1) return [];
  var all = sheet.getRange(1, 1, lastRow, lastCol).getValues(); // ONE read per sheet (not one per column)
  var headers = all[0].map(String);
  var idx = fields.map(function (f) { return headers.indexOf(f); });
  var out = [];
  for (var i = 1; i < all.length; i++) {
    var o = { _rowIndex: i + 1 };
    var empty = true;
    for (var k = 0; k < fields.length; k++) {
      var v = idx[k] >= 0 ? all[i][idx[k]] : '';
      if (v instanceof Date) v = v.toISOString();
      if (v !== '' && v !== null && v !== undefined) empty = false;
      o[fields[k]] = v;
    }
    if (!empty) out.push(o);
  }
  return out;
}

/** Finds ONE row by key (TextFinder) and reads only that row - O(1) reads instead of scanning the whole sheet. */
function readRowByKey_(sheetName, keyField, keyValue) {
  if (isAllCtx_(sheetName)) {
    var codes = dataBookCodes_();
    for (var i = 0; i < codes.length; i++) {
      var hit = withDash_(codes[i], function () { return readRowByKeyOne_(sheetName, keyField, keyValue); });
      if (hit) { hit._dash = codes[i]; return hit; }
    }
    return null;
  }
  return readRowByKeyOne_(sheetName, keyField, keyValue);
}

function readRowByKeyOne_(sheetName, keyField, keyValue) {
  var sheet = sheetFor_(sheetName);
  var lastRow = sheet.getLastRow();
  var live = lastRow < 1 ? [] : sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  var col = live.indexOf(keyField) + 1;
  if (lastRow < 2 || col < 1) return null;
  var found = sheet.getRange(2, col, lastRow - 1, 1).createTextFinder(String(keyValue)).matchEntireCell(true).matchCase(true).findNext();
  if (!found) return null;
  var rowIdx = found.getRow();
  var vals = sheet.getRange(rowIdx, 1, 1, live.length).getValues()[0];
  var obj = { _rowIndex: rowIdx };
  for (var j = 0; j < live.length; j++) {
    var v = vals[j];
    if (v instanceof Date) v = v.toISOString();
    obj[live[j]] = v;
  }
  return obj;
}

/** All rows whose `field` equals `value` - reads only the matching rows (TextFinder), not the whole sheet. */
function readRowsByValue_(sheetName, field, value) {
  if (isAllCtx_(sheetName)) {
    var all = [];
    dataBookCodes_().forEach(function (code) {
      withDash_(code, function () { readRowsByValueOne_(sheetName, field, value).forEach(function (r) { all.push(r); }); });
    });
    return all;
  }
  return readRowsByValueOne_(sheetName, field, value);
}

function readRowsByValueOne_(sheetName, field, value) {
  var sheet = sheetFor_(sheetName);
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return [];
  var live = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  var col = live.indexOf(field) + 1;
  if (col < 1) return [];
  var hits = sheet.getRange(2, col, lastRow - 1, 1).createTextFinder(String(value)).matchEntireCell(true).matchCase(true).findAll();
  return hits.map(function (h) {
    var rowIdx = h.getRow();
    var vals = sheet.getRange(rowIdx, 1, 1, live.length).getValues()[0];
    var obj = { _rowIndex: rowIdx };
    for (var j = 0; j < live.length; j++) {
      var v = vals[j];
      if (v instanceof Date) v = v.toISOString();
      obj[live[j]] = v;
    }
    return obj;
  });
}

function appendObjectRow_(sheetName, obj) {
  var sheet = getSheet_(sheetName);
  var headers = SHEET_SCHEMA[sheetName];
  var row = headers.map(function (h) {
    return sanitizeCell_(obj[h] !== undefined ? obj[h] : '');
  });
  sheet.appendRow(row);
  return obj;
}

function updateObjectRow_(sheetName, keyField, keyValue, updates) {
  var sheet = getSheet_(sheetName);
  var headers = SHEET_SCHEMA[sheetName];
  var row = readRowByKey_(sheetName, keyField, keyValue);
  if (!row) return null;
  if (row._dash !== undefined) { // found while reading ALL dashboards: write into the workbook that holds it
    return withDash_(row._dash, function () { return updateObjectRow_(sheetName, keyField, keyValue, updates); });
  }
  var merged = {};
  headers.forEach(function (h) {
    merged[h] = updates.hasOwnProperty(h) ? updates[h] : row[h];
  });
  var rowArr = headers.map(function (h) {
    return sanitizeCell_(merged[h] !== undefined ? merged[h] : '');
  });
  sheet.getRange(row._rowIndex, 1, 1, headers.length).setValues([rowArr]);
  return merged;
}

/** Which candidate-keyed / id-keyed sheets can locate a record when the request carries no dashboard hint. */
var ID_FIELD_SHEET = {
  FollowUpID: 'FollowUps', PaymentID: 'Payments', TrainingID: 'Training', JoiningID: 'Joining', OfferID: 'Offers',
  CounsellingID: 'Counselling', L1ID: 'L1Results', L2ID: 'L2Results', AttemptID: 'AssessmentAttempts', DocumentID: 'Documents'
};

/** Cache key of the candidate -> workbook map. The version changes whenever dashboard sheets are (re)configured or data is migrated. */
function candCacheKey_(candidateId) {
  return 'cb' + (PropertiesService.getScriptProperties().getProperty('BOOK_MAP_VER') || '0') + '_' + candidateId;
}
function bumpBookMapVersion_() {
  var props = PropertiesService.getScriptProperties();
  props.setProperty('BOOK_MAP_VER', String(Number(props.getProperty('BOOK_MAP_VER') || 0) + 1));
  try { CacheService.getScriptCache().put('stats_ver', String(new Date().getTime()), 21600); } catch (e) { /* ignore */ } // drop cached lists too
}

/** Dashboard workbook that holds a candidate ('' = main). Cached 6 h so the student flow never scans. */
function candidateDash_(candidateId) {
  if (!candidateId) return null;
  var cache = CacheService.getScriptCache();
  var hit = cache.get(candCacheKey_(candidateId));
  if (hit !== null) return hit === '-' ? '' : hit;
  var codes = dataBookCodes_();
  for (var i = 0; i < codes.length; i++) {
    var row = withDash_(codes[i], function () { return readRowByKeyOne_('Candidates', 'CandidateID', candidateId); });
    if (row) {
      try { cache.put(candCacheKey_(candidateId), codes[i] || '-', 21600); } catch (e) { /* ignore */ }
      return codes[i];
    }
  }
  return null;
}

/**
 * Decides which workbook a request works on. Order: program (its dashboard) > explicit DashboardCode > candidate lookup >
 * other record IDs. Reads with no hint combine all dashboards ('*'); writes with no hint go to the main workbook.
 */
function resolveDashCtx_(payload, isWrite) {
  payload = payload || {};
  var pc = payload.ProgramCode || payload.programCode;
  if (pc) {
    var prog = readAllRows_('Programs').filter(function (p) { return p.ProgramCode === pc; })[0];
    if (prog && prog.DashboardCode) return String(prog.DashboardCode);
  }
  var dc = payload.DashboardCode || payload.dashboardCode;
  if (dc && dc !== 'ALL') return String(dc);
  var cid = payload.CandidateID || payload.candidateId;
  if (cid) {
    var d = candidateDash_(cid);
    if (d !== null) return d;
  }
  var keys = Object.keys(ID_FIELD_SHEET);
  for (var i = 0; i < keys.length; i++) {
    var v = payload[keys[i]];
    if (!v) continue;
    var codes = dataBookCodes_();
    for (var j = 0; j < codes.length; j++) {
      var found = withDash_(codes[j], function () { return readRowByKeyOne_(ID_FIELD_SHEET[keys[i]], keys[i], v); });
      if (found) return codes[j];
    }
  }
  return isWrite ? '' : '*';
}

function upsertSetting_(key, value, description) {
  var updated = updateObjectRow_('Settings', 'Key', key, { Key: key, Value: value });
  if (!updated) appendObjectRow_('Settings', { Key: key, Value: value, Description: description || '' });
}

/** Creates any missing tab (with headers) in one dashboard workbook. */
function initDashboardBook_(ss) {
  Object.keys(DATA_SHEETS).forEach(function (name) {
    var sh = ss.getSheetByName(name) || ss.insertSheet(name);
    ensureHeaders_(sh, SHEET_SCHEMA[name]);
  });
  var cand = ss.getSheetByName('Candidates');
  var header = cand.getRange(1, 1, 1, cand.getLastColumn()).getValues()[0];
  ['SlotDate', 'SlotTime'].forEach(function (h) {
    var c = header.indexOf(h);
    if (c >= 0) cand.getRange(2, c + 1, Math.max(cand.getMaxRows() - 1, 1), 1).setNumberFormat('@');
  });
  var blank = ss.getSheetByName('Sheet1');
  if (blank && blank.getLastRow() === 0 && ss.getSheets().length > 1) { try { ss.deleteSheet(blank); } catch (e) { /* ignore */ } }
}

/**
 * ONE-CLICK SETUP. Run this single function (menu: HTD ERP > 0. RUN FULL SETUP) after pasting the script.
 * It is safe to run again at any time (nothing is deleted, nothing is duplicated). It will:
 *  1. create/repair every tab + header in the main workbook, default settings, dashboards, programs, lists, Drive folders;
 *  2. rename the dashboards to their new names and point ERP_URL to the enquiry sub-domain;
 *  3. create one Google Sheet per dashboard (inside Drive > HTD_ERP > Dashboard_Sheets) with all tabs, and save their IDs;
 *  4. copy the data already in the main workbook into the right dashboard sheet;
 *  5. ask Google for the e-mail permission (sends one test mail to you).
 * The first run shows Google's "Authorization required" screen: Review permissions > choose your account > Allow.
 */
function runFullSetup() {
  var log = [];
  function step(label, fn) {
    try { fn(); log.push('OK    ' + label); } catch (e) { log.push('FAILED ' + label + ' -> ' + (e && e.message ? e.message : e)); }
  }
  step('1. Main workbook tabs, settings, master data, Drive folders', setupEnvironment);
  step('2. Dashboard names + ERP_URL', function () {
    getDashboards_(); // applies the dashboard renames
    var url = String(getSettingsMap_().ERP_URL || '').trim();
    if (!url || url.indexOf('enquiry.disciplesindia.com') === -1) {
      upsertSetting_('ERP_URL', 'https://enquiry.disciplesindia.com/#/login', 'Public URL of the ERP (used for the button in e-mails)');
    }
    invalidatePublicCache_();
  });
  step('3. One Google Sheet per dashboard', setupDashboardBooks);
  step('4. Copy existing data into dashboard sheets', migrateDataToDashboardBooks);
  step('5. E-mail permission (test mail to you)', authorizeMail);
  var sheets = [];
  readAllRows_('Dashboards').forEach(function (d) {
    var id = dashBookId_(d.DashboardCode);
    sheets.push(d.DashboardCode + ' (' + d.DashboardName + '): ' + (id ? 'https://docs.google.com/spreadsheets/d/' + id : 'main workbook'));
  });
  var text = log.join('\n') + '\n\nDashboard sheets:\n' + sheets.join('\n') +
    '\n\nLAST STEP (manual, 1 minute): Deploy > Manage deployments > pencil icon > Version: New version > Deploy.';
  Logger.log(text);
  try { SpreadsheetApp.getUi().alert('HTD ERP full setup', text, SpreadsheetApp.getUi().ButtonSet.OK); } catch (e) { /* run from editor: see Execution log */ }
  return log;
}

/**
 * RUN ONCE (menu: HTD ERP > 3. Set up dashboard sheets). For every active dashboard:
 *  - if Settings has SHEET_ID_<code>, that workbook gets all required tabs/headers;
 *  - otherwise a NEW Google Sheet "HTD ERP - <dashboard name>" is created and its ID saved to Settings.
 */
function setupDashboardBooks() {
  var report = [];
  readAllRows_('Dashboards').forEach(function (d) {
    if (String(d.Active).toLowerCase() === 'false') return;
    var code = String(d.DashboardCode);
    var id = dashBookId_(code);
    var ss;
    if (id) {
      ss = SpreadsheetApp.openById(id);
    } else {
      ss = SpreadsheetApp.create('HTD ERP - ' + d.DashboardName);
      upsertSetting_('SHEET_ID_' + code, ss.getId(), 'Google Sheet holding all data of dashboard ' + code + ' (' + d.DashboardName + ')');
      CTX_.books = {};
      try { DriveApp.getFileById(ss.getId()).moveTo(getOrCreateSubfolder_(ensureRootDriveFolders_(), 'Dashboard_Sheets')); } catch (mvErr) { Logger.log('Could not move sheet to Drive folder: ' + mvErr); }
    }
    initDashboardBook_(ss);
    report.push(code + ' -> ' + ss.getUrl());
  });
  bumpBookMapVersion_();
  Logger.log(report.join('\n'));
  return report;
}

/**
 * Copies existing rows from the MAIN workbook into each dashboard's own workbook (Candidates by DashboardCode, every other
 * tab by the candidate it belongs to). Nothing is deleted from the main workbook and already-copied rows are skipped,
 * so it is safe to run more than once. Run AFTER setupDashboardBooks().
 */
function migrateDataToDashboardBooks() {
  var mainSS = getSpreadsheet_();
  var candDash = {};
  withDash_('', function () {
    readColumnsOne_('Candidates', ['CandidateID', 'DashboardCode']).forEach(function (c) { candDash[c.CandidateID] = c.DashboardCode || ''; });
  });
  var attemptCand = {};
  withDash_('', function () {
    readColumnsOne_('AssessmentAttempts', ['AttemptID', 'CandidateID']).forEach(function (a) { attemptCand[a.AttemptID] = a.CandidateID; });
  });
  var summary = [];
  Object.keys(DATA_SHEETS).forEach(function (name) {
    var rows = withDash_('', function () { return readAllRowsOne_(name); });
    var key = DATA_SHEETS[name];
    var byDash = {};
    rows.forEach(function (r) {
      var cid = name === 'AssessmentAnswers' ? attemptCand[r.AttemptID] : r.CandidateID;
      var dash = candDash[cid];
      if (dash === undefined) return;
      (byDash[dash] = byDash[dash] || []).push(r);
    });
    Object.keys(byDash).forEach(function (dash) {
      var id = dashBookId_(dash);
      if (!id) return; // this dashboard still lives in the main workbook
      var ss = getDataSpreadsheet_(dash);
      var sh = ss.getSheetByName(name);
      if (!sh) return;
      var have = {};
      withDash_(dash, function () { readColumnsOne_(name, [key]).forEach(function (r) { have[r[key]] = true; }); });
      var headers = SHEET_SCHEMA[name];
      var out = byDash[dash].filter(function (r) { return !have[r[key]]; }).map(function (r) {
        return headers.map(function (h) { return sanitizeCell_(r[h] !== undefined ? r[h] : ''); });
      });
      if (out.length) {
        sh.getRange(sh.getLastRow() + 1, 1, out.length, headers.length).setValues(out);
        summary.push(name + ' -> ' + dash + ': ' + out.length + ' rows copied');
      }
    });
  });
  bumpBookMapVersion_();
  Logger.log(summary.length ? summary.join('\n') : 'Nothing to copy (already migrated, or dashboards still use the main workbook).');
  return summary;
}

function logActivity_(candidateId, activityType, description, updatedBy, prevStatus, newStatus) {
  appendObjectRow_('ActivityLogs', {
    ActivityID: generatePrefixedId_('ACT'),
    CandidateID: candidateId || '',
    ActivityType: activityType || 'Update',
    Description: description || '',
    UpdatedBy: updatedBy || 'System',
    DateTime: nowIso_(),
    PreviousStatus: prevStatus || '',
    NewStatus: newStatus || ''
  });
}

function getSettingsMap_() {
  if (CTX_.memo.__settingsMap) return CTX_.memo.__settingsMap;
  var rows = readAllRows_('Settings');
  var map = {};
  rows.forEach(function (r) {
    map[r.Key] = r.Value;
  });
  CTX_.memo.__settingsMap = map;
  return map;
}

/**
 * NFR-04 / ENQ-09: Check and store idempotency keys using CacheService + ScriptProperties.
 */
function checkIdempotency_(key) {
  if (!key) return null;
  var cache = CacheService.getScriptCache();
  var cached = cache.get('IDEM_' + key);
  if (cached) {
    return JSON.parse(cached);
  }
  return null;
}

function storeIdempotency_(key, result) {
  if (!key) return;
  try {
    var cache = CacheService.getScriptCache();
    cache.put('IDEM_' + key, JSON.stringify(result), 21600);
  } catch (e) {
    // Non-fatal if payload exceeds cache size
  }
}

// ==================== Code.gs ====================
/**
 * Code.gs - Apps Script Web App entrypoint, authentication, RBAC enforcement,
 * master data CRUD, offers, interviews, joining, activity logs, and settings.
 */

function doGet(e) {
  // GET is read-only health check only: actions / session tokens must never travel in URLs (they end up in logs).
  return handleRequest_({ action: 'healthCheck', payload: {}, user: null });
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
  uploadStudentDocument: ['*'],
  getFormConfig: ['*'],
  getRegistrationStatus: ['*'],
  getMasterLists: ['*'],
  getDashboards: ['*'],
  submitEmployabilityTest: ['*'],
  getSlotAvailability: ['*'],
  bookCounsellingSlot: ['*'],
  getEmployabilityTests: ['Super Admin', 'Employee', 'Counsellor', 'Admin / HR', 'Trainer / Assessment Employee', 'Finance Employee'],
  getResultsReport: ['Super Admin', 'Employee', 'Counsellor', 'Admin / HR', 'Trainer / Assessment Employee', 'Finance Employee'],
  saveDashboard: ['Super Admin'],
  saveFormConfig: ['Super Admin'],
  saveMasterListItem: ['Super Admin'],
  deleteMasterListItem: ['Super Admin'],
  getDashboardStats: ['Super Admin', 'Employee', 'Counsellor', 'Admin / HR', 'Trainer / Assessment Employee', 'Finance Employee'],
  getCandidates: ['Super Admin', 'Employee', 'Counsellor', 'Admin / HR', 'Trainer / Assessment Employee', 'Finance Employee'],
  getCandidateById: ['Super Admin', 'Employee', 'Counsellor', 'Admin / HR', 'Trainer / Assessment Employee', 'Finance Employee'],
  createCandidate: ['Super Admin', 'Employee', 'Counsellor', 'Admin / HR'],
  updateCandidate: ['Super Admin', 'Employee', 'Counsellor', 'Admin / HR', 'Trainer / Assessment Employee', 'Finance Employee'],
  deleteCandidate: ['Super Admin', 'Employee', 'Counsellor', 'Admin / HR', 'Trainer / Assessment Employee', 'Finance Employee'],
  deleteHistoryRecord: ['Super Admin'],
  archiveOldData: ['Super Admin'],
  checkDuplicateCandidate: ['Super Admin', 'Employee', 'Counsellor', 'Admin / HR'],

  getPrograms: ['*'],
  saveProgram: ['Super Admin', 'Admin / HR'],
  assignDashboardCounsellor: ['Super Admin', 'Admin / HR'],
  deleteProgram: ['Super Admin'],
  getBankPartners: ['*'],
  saveBankPartner: ['Super Admin', 'Employee', 'Admin / HR'],
  getEmployees: ['Super Admin', 'Employee', 'Counsellor', 'Admin / HR', 'Trainer / Assessment Employee', 'Finance Employee'],
  saveEmployee: ['Super Admin'],
  approveEmployee: ['Super Admin'],
  changeMyPassword: ['Super Admin', 'Employee', 'Counsellor', 'Admin / HR', 'Trainer / Assessment Employee', 'Finance Employee'],
  updateMyProfile: ['Super Admin', 'Employee', 'Counsellor', 'Admin / HR', 'Trainer / Assessment Employee', 'Finance Employee'],

  getAssessments: ['Super Admin', 'Employee', 'Counsellor', 'Admin / HR', 'Trainer / Assessment Employee', 'Candidate'],
  createAssessment: ['Super Admin', 'Employee', 'Counsellor', 'Admin / HR', 'Trainer / Assessment Employee'],
  updateAssessment: ['Super Admin', 'Employee', 'Counsellor', 'Admin / HR', 'Trainer / Assessment Employee'],
  getQuestions: ['Super Admin', 'Employee', 'Counsellor', 'Admin / HR', 'Trainer / Assessment Employee', 'Candidate'],
  saveQuestion: ['Super Admin', 'Employee', 'Counsellor', 'Admin / HR', 'Trainer / Assessment Employee'],
  bulkUploadQuestions: ['Super Admin', 'Employee', 'Counsellor', 'Admin / HR', 'Trainer / Assessment Employee'],
  deleteQuestion: ['Super Admin', 'Employee', 'Counsellor', 'Admin / HR', 'Trainer / Assessment Employee', 'Finance Employee'],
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
  getReportSummary: ['Super Admin', 'Employee', 'Counsellor', 'Admin / HR', 'Trainer / Assessment Employee', 'Finance Employee'],
  getSettings: ['Super Admin', 'Employee', 'Admin / HR'],
  updateSettings: ['Super Admin']
};

var ACTION_MODULE_MAP = {
  getDashboardStats: 'dashboard',
  getCandidates: 'candidates',
  getCandidateById: 'candidates',
  getResultsReport: 'candidates',
  createCandidate: 'enquiries',
  updateCandidate: 'candidates',
  deleteCandidate: 'candidates',
  checkDuplicateCandidate: 'enquiries',
  saveProgram: 'programs',
  assignDashboardCounsellor: 'programs',
  getEmployabilityTests: 'candidates',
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
  getReportSummary: 'reports',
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
  var employees = getEmployeesCached_();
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
    name: matched.Name,
    assigned: String(matched.AssignedPrograms || '').split(',').map(function (x) { return x.trim(); }).filter(Boolean)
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

var LOCK_FREE_ACTIONS = ['uploadStudentDocument', 'uploadStudentPhoto', 'uploadDocument'];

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
      if (action === 'studentRegisterEnquiry') throttlePublic_('reg', 'PUBLIC_REG_PER_MIN', 60);
      if (action === 'registerEmployee') throttlePublic_('emp', 'PUBLIC_SIGNUP_PER_MIN', 10);
      // File uploads are slow (Drive); they take the lock only around their short Sheet writes, so they never block everyone else.
      if (LOCK_FREE_ACTIONS.indexOf(action) === -1) {
        lock = LockService.getScriptLock();
        try {
          lock.waitLock(30000);
        } catch (lockErr) {
          return jsonResponse_(false, null, 'The system is busy, please retry in a few seconds.', 'BUSY');
        }
        // A retry of a request that was still running may have been queued behind it - re-check after getting the lock
        if (payload.idempotencyKey) {
          var cached2 = checkIdempotency_(payload.idempotencyKey);
          if (cached2) { lock.releaseLock(); return jsonResponse_(true, cached2, null, 'OK_IDEMPOTENT'); }
        }
      }
    }

    var result;
    try {
      CTX_.restrict = null;
      CTX_.mailQueue = isWrite ? [] : null;
      CTX_.dash = resolveDashCtx_(payload, isWrite);
      enforceDashAccess_(actor);
      result = dispatchAction_(action, payload, actor);
      if (isWrite) { invalidatePublicCache_(); try { CacheService.getScriptCache().put('stats_ver', String(new Date().getTime()), 21600); } catch (sv) { /* ignore */ } }
      if (isWrite && payload.idempotencyKey) {
        storeIdempotency_(payload.idempotencyKey, result);
      }
    } finally {
      if (lock) lock.releaseLock();
    }
    flushMailQueue_(); // data is already saved; e-mails go out after the lock is free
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
      return uploadStudentDocument_(Object.assign({}, payload, { Category: 'Candidate Photo' }));
    case 'uploadStudentDocument':
      return uploadStudentDocument_(payload);
    case 'getRegistrationStatus':
      return registrationStatus_();
    case 'getFormConfig':
      return publicCache_('pub_formcfg', getFormConfig_);
    case 'saveFormConfig':
      return saveFormConfig_(payload, actor);
    case 'getMasterLists':
      return publicCache_('pub_lists', getMasterLists_);
    case 'saveMasterListItem':
      return saveMasterListItem_(payload, actor);
    case 'deleteMasterListItem':
      return deleteMasterListItem_(payload, actor);
    case 'getDashboards':
      return publicCache_('pub_dashboards', getDashboards_);
    case 'saveDashboard':
      return saveDashboard_(payload, actor);
    case 'submitEmployabilityTest':
      return submitEmployabilityTest_(payload, actor);
    case 'getSlotAvailability':
      return getSlotAvailability_(payload);
    case 'bookCounsellingSlot':
      return bookCounsellingSlot_(payload);
    case 'getEmployabilityTests':
      return getEmployabilityTests_(payload);
    case 'getDashboardStats':
      return cachedStats_(payload, actor);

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
    case 'deleteHistoryRecord':
      return deleteHistoryRecord_(payload, actor);
    case 'archiveOldData':
      return archiveOldData_(payload, actor);

    // Master data
    case 'getPrograms':
      return publicCache_('pub_programs', getProgramsWithContacts_);
    case 'saveProgram':
      return saveProgram_(payload, actor);
    case 'assignDashboardCounsellor':
      return assignDashboardCounsellor_(payload, actor);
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
    case 'getResultsReport':
      return getResultsReport_(payload, actor);
    case 'getReports':
      return getReports_(payload, actor);
    case 'getReportSummary':
      return getReportSummary_(payload, actor);
    case 'changeMyPassword':
      return changeMyPassword_(payload, actor);
    case 'updateMyProfile':
      return updateMyProfile_(payload, actor);
    case 'getSettings':
      return readAllRows_('Settings');
    case 'updateSettings':
      return updateSettings_(payload, actor);

    default:
      throw new Error('Unhandled action: ' + action);
  }
}

var MAX_LOGIN_FAILURES = 5, LOGIN_LOCK_SECONDS = 900;

function assertLoginAllowed_(emailKey) {
  var n = Number(CacheService.getScriptCache().get('lf_' + emailKey) || 0);
  if (n >= MAX_LOGIN_FAILURES) throw new Error('Too many failed attempts. This account is locked for 15 minutes.');
}
function registerLoginFailure_(emailKey) {
  var cache = CacheService.getScriptCache();
  cache.put('lf_' + emailKey, String(Number(cache.get('lf_' + emailKey) || 0) + 1), LOGIN_LOCK_SECONDS);
}
function clearLoginFailures_(emailKey) { CacheService.getScriptCache().remove('lf_' + emailKey); }

/** Employees are read on EVERY authenticated request; cache them briefly (cleared on any employee change). */
function getEmployeesCached_() {
  var cache = CacheService.getScriptCache();
  var raw = cache.get('emp_cache');
  if (raw) { try { return JSON.parse(raw); } catch (e) { /* fall through */ } }
  var rows = readAllRows_('Employees');
  try { cache.put('emp_cache', JSON.stringify(rows), 60); } catch (e2) { /* too large - skip */ }
  return rows;
}
function invalidateEmployeeCache_() { CacheService.getScriptCache().remove('emp_cache'); }

function handleLogin_(payload) {
  if (!payload.email || !payload.password) {
    throw new Error('Email and password are required to sign in.');
  }
  var emailKey = String(payload.email).trim().toLowerCase();
  assertLoginAllowed_(emailKey);
  var employees = getEmployeesCached_();
  var found = employees.filter(function (e) {
    return String(e.Email).toLowerCase() === emailKey;
  })[0];

  if (!found) {
    registerLoginFailure_(emailKey);
    throw new Error('Invalid email or password.');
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
  if (!verifyPassword_(found.Password, payload.password)) {
    registerLoginFailure_(emailKey);
    throw new Error('Invalid email or password.');
  }
  clearLoginFailures_(emailKey);
  if (String(found.Password).indexOf('h1$') !== 0) {
    // upgrade legacy plain-text password to a salted hash (best effort, under lock)
    var lk = LockService.getScriptLock();
    if (lk.tryLock(3000)) {
      try { updateObjectRow_('Employees', 'EmployeeID', found.EmployeeID, { Password: hashPassword_(payload.password) }); invalidateEmployeeCache_(); } finally { lk.releaseLock(); }
    }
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
  assertStrongPassword_(payload.Password);
  var employees = readAllRows_('Employees');
  var dup = employees.filter(function (e) {
    return String(e.Email).toLowerCase() === String(payload.Email).trim().toLowerCase();
  })[0];
  if (dup) {
    throw new Error('An employee account with this email already exists (Status: ' + (dup.ApprovalStatus || 'Approved') + ').');
  }
  var rec = {
    EmployeeID: generatePrefixedId_('EMP'),
    Name: String(payload.Name).trim().slice(0, 100),
    Email: String(payload.Email).trim().toLowerCase().slice(0, 120),
    Phone: String(payload.Phone).replace(/\D/g, '').slice(-10),
    Role: 'Counsellor', // public sign-up can never request Super Admin; admin changes the role on approval
    Active: false,
    ApprovalStatus: 'Pending',
    AllowedModules: '',
    Password: hashPassword_(payload.Password),
    ApprovedBy: '',
    ApprovedAt: '',
    AssignedPrograms: Array.isArray(payload.AssignedPrograms) ? payload.AssignedPrograms.join(',') : String(payload.AssignedPrograms || '')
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
    Active: payload.Active !== undefined ? payload.Active : true,
    DashboardCode: payload.DashboardCode !== undefined ? payload.DashboardCode : (existing ? existing.DashboardCode : ''),
    CounsellorID: payload.CounsellorID !== undefined ? payload.CounsellorID : (existing ? existing.CounsellorID : ''),
    CounsellorName: payload.CounsellorName !== undefined ? payload.CounsellorName : (existing ? existing.CounsellorName : ''),
    CounsellorIDs: payload.CounsellorIDs !== undefined ? (Array.isArray(payload.CounsellorIDs) ? payload.CounsellorIDs.join(',') : String(payload.CounsellorIDs)) : (existing ? existing.CounsellorIDs || '' : ''),
    ApplicationFee: Number(payload.ApplicationFee !== undefined ? payload.ApplicationFee : (existing ? existing.ApplicationFee : 0)) || 0,
    ProgramFee: Number(payload.ProgramFee !== undefined ? payload.ProgramFee : (existing ? existing.ProgramFee : 0)) || 0,
    IsOther: payload.IsOther !== undefined ? payload.IsOther : (existing ? existing.IsOther : false)
  };
  if (existing) {
    return updateObjectRow_('Programs', 'ProgramCode', code, record);
  }
  return appendObjectRow_('Programs', record);
}

/**
 * Assigns one OR MORE registered employees as counsellors of every course in a dashboard (one batch write).
 * payload.CounsellorIDs = array (or comma list); the first one is the primary counsellor (slots / CounselledBy).
 * The dashboard is also added to each employee's own dashboards so they can open it.
 */
function assignDashboardCounsellor_(payload, actor) {
  var dash = String(payload.DashboardCode || '').trim();
  if (!dash) throw new Error('DashboardCode is required.');
  var ids = payload.CounsellorIDs !== undefined ? payload.CounsellorIDs : (payload.CounsellorID ? [payload.CounsellorID] : []);
  if (!Array.isArray(ids)) ids = String(ids || '').split(',');
  ids = ids.map(function (x) { return String(x).trim(); }).filter(function (x, i, arr) { return x && arr.indexOf(x) === i; });
  var allEmps = readAllRows_('Employees');
  var emps = ids.map(function (id) {
    var e = allEmps.filter(function (x) { return x.EmployeeID === id; })[0];
    if (!e) throw new Error('Counsellor not found: ' + id);
    if (String(e.ApprovalStatus || 'Approved') !== 'Approved' || String(e.Active).toLowerCase() === 'false') throw new Error(e.Name + ' is not an approved, active user.');
    return e;
  });
  var overwrite = payload.overwrite !== false;
  var sheet = getSheet_('Programs');
  if (sheet.getLastRow() <= 1) return { updated: 0 };
  var header = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  if (header.indexOf('CounsellorIDs') === -1) { ensureHeaders_(sheet, SHEET_SCHEMA.Programs); header = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0]; }
  var iDash = header.indexOf('DashboardCode'), iId = header.indexOf('CounsellorID'), iName = header.indexOf('CounsellorName'), iMulti = header.indexOf('CounsellorIDs');
  var rng = sheet.getRange(2, 1, sheet.getLastRow() - 1, header.length), vals = rng.getValues(), n = 0;
  vals.forEach(function (r) {
    if (String(r[iDash]) === dash && (overwrite || !r[iId])) {
      r[iId] = emps[0] ? emps[0].EmployeeID : '';
      r[iName] = emps[0] ? emps[0].Name : '';
      if (iMulti >= 0) r[iMulti] = ids.join(',');
      n++;
    }
  });
  if (n) rng.setValues(vals);
  // let each counsellor see this dashboard
  emps.forEach(function (e) {
    if (e.Role === 'Super Admin' || e.Role === 'Admin / HR') return;
    var cur = String(e.AssignedPrograms || '').split(',').map(function (x) { return x.trim(); }).filter(Boolean);
    if (cur.indexOf(dash) === -1) {
      cur.push(dash);
      updateObjectRow_('Employees', 'EmployeeID', e.EmployeeID, { AssignedPrograms: cur.join(',') });
    }
  });
  if (emps.length) invalidateEmployeeCache_();
  logActivity_('', 'Counsellor Assigned', (emps.length ? emps.map(function (e) { return e.Name; }).join(', ') : '(none)') + ' assigned to ' + n + ' course(s) of ' + dash, actor.name, '', '');
  return { updated: n };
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
      archiveDeleted_('Programs', rows[i], 'ProgramCode', actor, 'Program deleted');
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

function empNameById_(id) {
  if (!id) return '';
  var e = readAllRows_('Employees').filter(function (x) { return x.EmployeeID === id; })[0];
  return e ? String(e.Name || '') : '';
}

/**
 * Keeps the programs' counsellor lists in step with the staff accounts: an approved, active counsellor / staff member is
 * a counsellor of every course in the dashboards ticked on their account (and removed again when unticked / deactivated).
 * The first counsellor of a course is its main one; a course with none falls back to the admin automatically.
 */
function syncEmployeeToPrograms_(emp) {
  try {
    if (!emp || !emp.EmployeeID) return;
    var staff = emp.Role !== 'Super Admin' && emp.Role !== 'Admin / HR';
    var live = staff && String(emp.ApprovalStatus || 'Approved') === 'Approved' && String(emp.Active).toLowerCase() !== 'false';
    var assigned = live ? String(emp.AssignedPrograms || '').split(',').map(function (x) { return x.trim(); }).filter(Boolean) : [];
    var sheet = getSheet_('Programs');
    if (sheet.getLastRow() <= 1) return;
    var header = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
    if (header.indexOf('CounsellorIDs') === -1) { ensureHeaders_(sheet, SHEET_SCHEMA.Programs); header = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0]; }
    var iDash = header.indexOf('DashboardCode'), iId = header.indexOf('CounsellorID'), iName = header.indexOf('CounsellorName'), iMulti = header.indexOf('CounsellorIDs');
    var rng = sheet.getRange(2, 1, sheet.getLastRow() - 1, header.length), vals = rng.getValues(), changed = false;
    var emps = readAllRows_('Employees');
    var nameOf = function (id) { var e = emps.filter(function (x) { return x.EmployeeID === id; })[0]; return e ? e.Name : ''; };
    vals.forEach(function (r) {
      var ids = String(r[iMulti] || '').split(',').map(function (x) { return x.trim(); }).filter(Boolean);
      if (r[iId] && ids.indexOf(String(r[iId])) === -1) ids.unshift(String(r[iId]));
      var has = ids.indexOf(emp.EmployeeID) !== -1, want = assigned.indexOf(String(r[iDash])) !== -1;
      if (want && !has) ids.push(emp.EmployeeID);
      else if (!want && has) ids = ids.filter(function (x) { return x !== emp.EmployeeID; });
      else return;
      r[iMulti] = ids.join(',');
      r[iId] = ids[0] || '';
      r[iName] = ids[0] ? (ids[0] === emp.EmployeeID ? emp.Name : nameOf(ids[0])) : '';
      changed = true;
    });
    if (changed) { rng.setValues(vals); }
  } catch (e) { Logger.log('syncEmployeeToPrograms_ failed: ' + e); }
}

function saveEmployee_(payload, actor) {
  if (!payload.EmployeeID && !payload.Password) throw new Error('A password is required for a new employee.');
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
    Password: payload.Password ? (assertStrongPassword_(payload.Password), hashPassword_(payload.Password)) : (existing ? existing.Password : ''),
    ApprovedBy: payload.ApprovedBy !== undefined ? payload.ApprovedBy : (existing ? existing.ApprovedBy : actor.name),
    ApprovedAt: payload.ApprovedAt !== undefined ? payload.ApprovedAt : (existing ? existing.ApprovedAt : nowIso_()),
    AssignedPrograms: payload.AssignedPrograms !== undefined
      ? (Array.isArray(payload.AssignedPrograms) ? payload.AssignedPrograms.join(',') : String(payload.AssignedPrograms))
      : (existing ? existing.AssignedPrograms : '')
  };
  invalidateEmployeeCache_();
  if (existing) {
    var updated = updateObjectRow_('Employees', 'EmployeeID', empId, record);
    syncEmployeeToPrograms_(record);
    delete updated.Password;
    if (payload.Password) sendPasswordChangedEmail_(record.Email, record.Name, 'reset by ' + actor.name + ' (' + actor.role + ')');
    return updated;
  }
  appendObjectRow_('Employees', record);
  syncEmployeeToPrograms_(record);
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
  invalidateEmployeeCache_();
  syncEmployeeToPrograms_(Object.assign({}, existing, updated, { ApprovalStatus: payload.ApprovalStatus, Active: approved, Role: payload.Role || existing.Role }));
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

function resolveInterviewer_(payload, actor) {
  var id = String(payload.InterviewerID || '').trim();
  if (id) {
    var emp = getEmployeesCached_().filter(function (e) { return e.EmployeeID === id; })[0];
    if (!emp) throw new Error('Selected interviewer was not found.');
    return { id: emp.EmployeeID, name: emp.Name };
  }
  return { id: actor.employeeId || '', name: String(payload.Interviewer || actor.name || '') };
}

function saveInterviewResult_(round, payload, actor) {
  if (!payload.CandidateID) throw new Error('CandidateID is required.');
  var iv = resolveInterviewer_(payload, actor);
  var rec = {
    CandidateID: payload.CandidateID,
    ScheduledAt: payload.ScheduledAt || nowIso_(),
    Interviewer: clampText_(iv.name, 120),
    InterviewerID: iv.id,
    Remarks: clampText_(sanitizeCell_(payload.Remarks || ''), 1000),
    Result: payload.Result || 'On Hold',
    DocumentID: payload.DocumentID || '',
    RecordedBy: actor.name,
    RecordedAt: nowIso_()
  };
  if (round === 'L1') { rec.L1ID = generatePrefixedId_('L1'); rec.AssessmentType = 'L1 Interview'; }
  else { rec.L2ID = generatePrefixedId_('L2'); rec.Feedback = clampText_(sanitizeCell_(payload.Feedback || ''), 500); }
  appendObjectRow_(round === 'L1' ? 'L1Results' : 'L2Results', rec);
  var candidate = readRowByKey_('Candidates', 'CandidateID', payload.CandidateID);
  if (candidate) {
    var prevStage = candidate.PipelineStage;
    var nextStage = rec.Result === 'Selected' ? (round === 'L1' ? 'L2' : 'Offer') : round;
    updateObjectRow_('Candidates', 'CandidateID', payload.CandidateID, {
      PipelineStage: nextStage,
      UpdatedBy: actor.name,
      UpdatedAt: nowIso_()
    });
    logActivity_(payload.CandidateID, round + ' Assessment', round + ' result recorded: ' + rec.Result + ' (interviewer: ' + iv.name + ')', actor.name, prevStage, nextStage);
  }
  return rec;
}

function saveL1Result_(payload, actor) { return saveInterviewResult_('L1', payload, actor); }
function saveL2Result_(payload, actor) { return saveInterviewResult_('L2', payload, actor); }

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

// ==================== Candidates.gs ====================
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
  // One counter for all dashboards. Scan the sheets only when the counter does not exist yet (first ever registration).
  if (!maxSeq) {
    withDash_('*', function () { return readColumns_('Candidates', ['CandidateID']); }).forEach(function (c) {
      var id = String(c.CandidateID || '');
      if (id.indexOf(pattern) === 0) {
        var num = parseInt(id.substring(pattern.length), 10);
        if (!isNaN(num) && num > maxSeq) maxSeq = num;
      }
    });
  }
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

  var rows = readColumns_('Candidates', ['CandidateID', 'Name', 'Mobile', 'Email']);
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

// ------------------------- Daily registration cap -------------------------

var DEFAULT_DAILY_REG_LIMIT = 1500;

function regDayKey_() {
  return 'REGDAY_' + Utilities.formatDate(new Date(), APP_CONFIG.TIMEZONE || 'Asia/Kolkata', 'yyyyMMdd');
}

/** Online self-registrations accepted per day (Settings key DAILY_REG_LIMIT, default 1500). The day ends at midnight India time. */
function registrationStatus_() {
  var lim = Number(getSettingsMap_().DAILY_REG_LIMIT);
  if (!lim || lim < 1) lim = DEFAULT_DAILY_REG_LIMIT;
  var used = Number(PropertiesService.getScriptProperties().getProperty(regDayKey_()) || 0);
  var open = used < lim;
  var tz = APP_CONFIG.TIMEZONE || 'Asia/Kolkata';
  var tomorrow = Utilities.formatDate(new Date(new Date().getTime() + 24 * 3600 * 1000), tz, 'dd MMM yyyy');
  return {
    open: open,
    limit: lim,
    message: open ? '' : 'Registrations for today are full. Please register after 12:00 AM (midnight) on ' + tomorrow + '. Thank you for your interest in Disciples Corporate School.'
  };
}

function countRegistration_() {
  var props = PropertiesService.getScriptProperties();
  var key = regDayKey_();
  props.setProperty(key, String(Number(props.getProperty(key) || 0) + 1));
  props.getKeys().forEach(function (k) { if (k.indexOf('REGDAY_') === 0 && k !== key) props.deleteProperty(k); }); // keep only today's counter
}

function createCandidate_(payload, actor) {
  if (actor && actor.role === 'Candidate') {
    var regStatus = registrationStatus_();
    if (!regStatus.open) throw new Error(regStatus.message);
  }
  if (!payload.Name || !payload.Mobile || !payload.Email) {
    throw new Error('Candidate Name, Mobile, and Email are required.');
  }

  Object.keys(payload).forEach(function (k) {
    if (typeof payload[k] === 'string') payload[k] = payload[k].slice(0, k === 'ExtraFields' ? 4000 : 500);
  });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(payload.Email))) throw new Error('Please enter a valid email address.');
  if (String(payload.Mobile).replace(/\D/g, '').length < 10) throw new Error('Please enter a valid 10-digit mobile number.');
  var dup = checkDuplicateCandidate_(payload);
  if (dup.hasDuplicate && (!payload.overrideDuplicate || actor.role === 'Candidate')) {
    // never reveal another person's details to an anonymous student
    if (actor.role === 'Candidate') throw new Error('You have already registered with this mobile number or email. Please contact our counsellor.');
    throw new Error('DUPLICATE_CANDIDATE: ' + JSON.stringify(dup.matches));
  }

  var candidateId = generateCandidateId_();
  var routing = resolveProgramCounsellor_(payload.ProgramCode, payload.CounselledBy);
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
    CounselledBy: (actor.role === 'Candidate' ? '' : payload.CounselledBy) || (routing.counsellor ? routing.counsellor.EmployeeID : ''),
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
    UpdatedAt: now,
    Stream: payload.Stream || '',
    DashboardCode: (routing.program && routing.program.DashboardCode) || payload.DashboardCode || '',
    ProgramOther: payload.ProgramOther || '',
    CounsellorName: (actor.role !== 'Candidate' && payload.CounselledBy) ? (empNameById_(payload.CounselledBy) || '') : (routing.counsellor ? routing.counsellor.Name : ''),
    ExtraFields: typeof payload.ExtraFields === 'string' ? payload.ExtraFields : JSON.stringify(payload.ExtraFields || {}),
    PhotoURL: '',
    AadhaarDocURL: '',
    PANDocURL: '',
    MarksDocURL: '',
    TestScore: '',
    ApplicationFeeStatus: '',
    SlotDate: '',
    SlotTime: '',
    SlotBookedAt: ''
  };

  appendObjectRow_('Candidates', record);
  if (actor && actor.role === 'Candidate') { try { countRegistration_(); } catch (cnt) { /* never block a saved registration */ } }
  try { CacheService.getScriptCache().put(candCacheKey_(candidateId), CTX_.dash && CTX_.dash !== '*' && dashBookId_(CTX_.dash) ? CTX_.dash : '-', 21600); } catch (cbErr) { /* ignore */ }
  // Drive folder is created lazily on the first upload (keeps registration fast under load)
  logActivity_(candidateId, 'Enquiry Registered', 'New candidate registered via Enquiry Form', actor.name, '', 'Enquiry');
  // Self-registration: the program's counsellor(s) get the candidate details; the candidate gets a full confirmation with counsellor, school and contact details.
  if (actor && actor.role === 'Candidate') {
    try { notifyCounsellorNewRegistration_(record, routing.program, routing.all); } catch (e1) { Logger.log('Counsellor e-mail failed: ' + e1); }
    try { sendStudentConfirmation_(record, routing.all); } catch (e2) { Logger.log('Candidate e-mail failed: ' + e2); }
  }
  return record;
}

function updateCandidate_(payload, actor) {
  if (!payload.CandidateID) throw new Error('CandidateID is required.');
  var existing = readRowByKey_('Candidates', 'CandidateID', payload.CandidateID);
  if (!existing) throw new Error('Candidate not found: ' + payload.CandidateID);

  // RULE-07 / CAND-07: Never allow OverallStatus to be automatically forced to Completed without explicit user intent
  var updates = Object.assign({}, payload, {
    UpdatedBy: actor.name || 'System',
    UpdatedAt: nowIso_()
  });
  delete updates.CandidateID;
  delete updates.CreatedBy;
  delete updates.CreatedAt;

  if (updates.CounselledBy !== undefined && updates.CounselledBy !== existing.CounselledBy) updates.CounsellorName = empNameById_(updates.CounselledBy) || updates.CounsellorName || '';
  var updated = updateObjectRow_('Candidates', 'CandidateID', payload.CandidateID, updates);

  if (payload.PipelineStage && payload.PipelineStage !== existing.PipelineStage) {
    logActivity_(payload.CandidateID, 'Stage Updated', 'Pipeline stage updated', actor.name, existing.PipelineStage, payload.PipelineStage);
  }
  if (payload.OverallStatus && payload.OverallStatus !== existing.OverallStatus) {
    logActivity_(payload.CandidateID, 'Status Updated', 'Overall status updated', actor.name, existing.OverallStatus, payload.OverallStatus);
  }
  return updated;
}

/**
 * Every delete made in the website is copied here first (tab "DeletedRecords" of the main Google Sheet), so the admin can
 * always see who deleted what and restore it by hand. Never throws away data silently.
 */
function archiveDeleted_(tab, row, idField, actor, reason) {
  var ss = getSpreadsheet_();
  var sh = ss.getSheetByName('DeletedRecords');
  if (!sh) sh = ss.insertSheet('DeletedRecords');
  ensureHeaders_(sh, SHEET_SCHEMA.DeletedRecords);
  var copy = {};
  Object.keys(row).forEach(function (k) { if (k.charAt(0) !== '_' && k !== 'Password') copy[k] = row[k]; });
  appendObjectRow_('DeletedRecords', {
    DeletedID: 'DEL-' + new Date().getTime() + '-' + Math.floor(Math.random() * 1000),
    DeletedAt: nowIso_(),
    DeletedBy: actor && actor.name || '',
    DeletedByRole: actor && actor.role || '',
    Tab: tab,
    RecordID: row[idField] || '',
    CandidateID: row.CandidateID || '',
    DashboardCode: row.DashboardCode || (CTX_.dash && CTX_.dash !== '*' ? CTX_.dash : ''),
    Reason: reason || '',
    RecordJSON: JSON.stringify(copy).slice(0, 45000)
  });
}

function deleteCandidate_(payload, actor) {
  if (!payload.CandidateID) throw new Error('CandidateID is required.');
  var sheet = getSheet_('Candidates');
  var row = readRowByKey_('Candidates', 'CandidateID', payload.CandidateID);
  if (!row) throw new Error('Candidate not found.');
  archiveDeleted_('Candidates', row, 'CandidateID', actor, payload.reason);
  sheet.deleteRow(row._rowIndex);
  logActivity_(payload.CandidateID, 'Candidate Deleted', 'Candidate record deleted by ' + actor.name + (payload.reason ? ': ' + payload.reason : ''), actor.name, row.OverallStatus, 'Deleted');
  return { deleted: true, CandidateID: payload.CandidateID };
}

// ------------------------- Archive (keeps the live sheets small and fast) -------------------------

var ARCHIVE_TABS = ['EmployabilityTests', 'Counselling', 'FollowUps', 'L1Results', 'L2Results', 'Offers', 'Payments', 'Joining',
  'Training', 'TrainingMonthlyProgress', 'Documents', 'ActivityLogs', 'AssessmentAttempts', 'AssessmentAnswers'];

function archiveCell_(v) {
  return v instanceof Date ? Utilities.formatDate(v, APP_CONFIG.TIMEZONE || 'Asia/Kolkata', 'yyyy-MM-dd') : String(v === null || v === undefined ? '' : v);
}

function archiveWorkbook_(dryRun) {
  var settings = getSettingsMap_();
  var raw = String(settings.ARCHIVE_SHEET_ID || '').trim();
  if (raw) {
    var m = raw.match(/\/d\/([a-zA-Z0-9_-]+)/);
    return SpreadsheetApp.openById(m ? m[1] : raw);
  }
  if (dryRun) return null;
  var ss = SpreadsheetApp.create('Disciples ERP Archive ' + Utilities.formatDate(new Date(), APP_CONFIG.TIMEZONE || 'Asia/Kolkata', 'yyyy'));
  upsertSetting_('ARCHIVE_SHEET_ID', ss.getId(), 'Google Sheet that receives archived (old) records. Put a new sheet ID here to start a fresh archive workbook.');
  return ss;
}

/**
 * Moves candidates untouched for N days (default 365) and ALL their related rows (tests, counselling, follow-ups, payments,
 * documents, logs ...) from the live dashboard sheets to the archive workbook. dryRun (default true) only counts.
 * Rows are written to the archive and checked BEFORE they are removed from the live sheet.
 */
function archiveOldData_(payload, actor) {
  var days = Math.max(30, Number(payload.days) || 365);
  var dryRun = payload.dryRun !== false;
  var cutoff = Utilities.formatDate(new Date(new Date().getTime() - days * 86400000), APP_CONFIG.TIMEZONE || 'Asia/Kolkata', 'yyyy-MM-dd');
  var archive = archiveWorkbook_(dryRun);
  var stamp = nowIso_();
  var totals = {}, candTotal = 0;
  CTX_.restrict = null;
  dataBookCodes_().forEach(function (code) {
    withDash_(code, function () {
      var ss = getDataSpreadsheet_(code);
      var cSheet = ss.getSheetByName('Candidates');
      if (!cSheet || cSheet.getLastRow() < 2) return;
      var cVals = cSheet.getDataRange().getValues();
      var cH = cVals[0], iId = cH.indexOf('CandidateID');
      var iUp = cH.indexOf('UpdatedAt'), iCr = cH.indexOf('CreatedAt'), iEn = cH.indexOf('EnquiryDate');
      var old = {};
      var cKeep = [cVals[0]], cMove = [];
      for (var r = 1; r < cVals.length; r++) {
        var row = cVals[r];
        var last = archiveCell_(row[iUp] || row[iCr] || row[iEn]).slice(0, 10);
        if (row[iId] && last && last < cutoff) { old[row[iId]] = true; cMove.push(row); } else cKeep.push(row);
      }
      if (!cMove.length) return;
      candTotal += cMove.length;
      var plan = [{ tab: 'Candidates', sheet: cSheet, header: cH, keep: cKeep, move: cMove }];
      var attemptIds = {};
      ARCHIVE_TABS.forEach(function (tab) {
        var sh = ss.getSheetByName(tab);
        if (!sh || sh.getLastRow() < 2) return;
        var v = sh.getDataRange().getValues(), h = v[0], ci = h.indexOf('CandidateID'), ai = h.indexOf('AttemptID');
        var keep = [v[0]], move = [];
        for (var i = 1; i < v.length; i++) {
          var mine = ci >= 0 ? old[v[i][ci]] : (ai >= 0 && attemptIds[v[i][ai]]);
          if (mine) { move.push(v[i]); if (tab === 'AssessmentAttempts') attemptIds[v[i][h.indexOf('AttemptID')]] = true; } else keep.push(v[i]);
        }
        if (move.length) plan.push({ tab: tab, sheet: sh, header: h, keep: keep, move: move });
      });
      plan.forEach(function (p) { totals[p.tab] = (totals[p.tab] || 0) + p.move.length; });
      if (dryRun) return;
      plan.forEach(function (p) {
        var aSheet = archive.getSheetByName(p.tab);
        var head = ['ArchivedAt', 'Book'].concat(p.header);
        if (!aSheet) { aSheet = archive.insertSheet(p.tab); aSheet.getRange(1, 1, 1, head.length).setValues([head]).setFontWeight('bold'); aSheet.setFrozenRows(1); }
        var start = aSheet.getLastRow() + 1;
        var out = p.move.map(function (row) { return [stamp, code || 'main'].concat(row.map(function (c) { return c instanceof Date ? archiveCell_(c) : c; })); });
        aSheet.getRange(start, 1, out.length, head.length).setValues(out);
        SpreadsheetApp.flush();
        if (aSheet.getLastRow() < start + out.length - 1) throw new Error('Archive check failed for ' + p.tab + ' - nothing was removed.');
      });
      // only now remove the archived rows from the live sheets
      plan.forEach(function (p) {
        var cols = p.header.length, rows = p.sheet.getLastRow() - 1;
        if (rows > 0) p.sheet.getRange(2, 1, rows, cols).clearContent();
        var kept = p.keep.slice(1);
        if (kept.length) p.sheet.getRange(2, 1, kept.length, cols).setValues(kept);
      });
    });
  });
  if (!dryRun && candTotal) {
    logActivity_('', 'Data Archived', candTotal + ' candidate(s) older than ' + days + ' days moved to the archive workbook', actor.name, '', '');
    bumpBookMapVersion_();
  }
  return { dryRun: dryRun, days: days, cutoff: cutoff, candidates: candTotal, rows: totals, archiveUrl: archive ? archive.getUrl() : '' };
}

/** Super Admin only: removes one counselling / follow-up / L1 / L2 history entry. */
function deleteHistoryRecord_(payload, actor) {
  var map = { CounsellingID: ['Counselling', 'Counselling'], FollowUpID: ['FollowUps', 'Follow-up'], L1ID: ['L1Results', 'L1 result'], L2ID: ['L2Results', 'L2 result'] };
  var field = Object.keys(map).filter(function (k) { return payload[k]; })[0];
  if (!field) throw new Error('A history record ID is required.');
  var sheetName = map[field][0];
  var row = readRowByKey_(sheetName, field, payload[field]);
  if (!row) throw new Error('Record not found (it may already be deleted).');
  archiveDeleted_(sheetName, row, field, actor, 'History entry deleted');
  getSheet_(sheetName).deleteRow(row._rowIndex);
  if (row.CandidateID) logActivity_(row.CandidateID, map[field][1] + ' Deleted', map[field][1] + ' ' + payload[field] + ' deleted by ' + actor.name, actor.name, '', '');
  return { deleted: true, id: payload[field] };
}

/**
 * Each dashboard shows only its own candidates: a row is kept only when its DashboardCode is the selected dashboard
 * (or, for "all my dashboards", one of the user's dashboards). Guards against any row stored in the wrong sheet.
 */
function filterByDashboard_(rows) {
  var dash = CTX_.dash;
  if (dash && dash !== '*') return rows.filter(function (c) { return !c.DashboardCode || String(c.DashboardCode) === String(dash); });
  if (dash === '*' && CTX_.restrict) return rows.filter(function (c) { return CTX_.restrict.indexOf(String(c.DashboardCode)) !== -1; });
  return rows;
}

function filterCandidatesByRole_(rows, actor) {
  if (!actor) return [];
  rows = filterByDashboard_(rows);
  if (actor.role === 'Super Admin' || actor.role === 'Admin / HR' || actor.role === 'Employee' || actor.role === 'Finance Employee') {
    return rows;
  }
  if (actor.role === 'Counsellor') {
    // own candidates + unassigned ones + those that were parked with the admin (registered before a counsellor existed)
    var adminIds = {};
    getEmployeesCached_().forEach(function (e) { if (e.Role === 'Super Admin') { adminIds[e.EmployeeID] = 1; adminIds[e.Name] = 1; } });
    return rows.filter(function (c) {
      return !c.CounselledBy || c.CounselledBy === actor.employeeId || c.CounselledBy === actor.name || adminIds[c.CounselledBy];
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
  var candidate = readRowByKey_('Candidates', 'CandidateID', candidateId);
  if (!candidate) throw new Error('Candidate not found.');
  function mine(sheet) { return readRowsByValue_(sheet, 'CandidateID', candidateId); }
  return {
    candidate: candidate,
    assessments: mine('AssessmentAttempts'),
    counselling: mine('Counselling'),
    followUps: mine('FollowUps'),
    l1Results: mine('L1Results'),
    l2Results: mine('L2Results'),
    offers: mine('Offers'),
    payments: mine('Payments'),
    joining: mine('Joining'),
    training: mine('Training'),
    trainingProgress: mine('TrainingMonthlyProgress'),
    documents: mine('Documents'),
    activityLogs: mine('ActivityLogs')
  };
}

// ==================== Assessments.gs ====================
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
      archiveDeleted_('Questions', rows[i], 'QuestionID', actor, 'Question deleted');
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

// ==================== Counselling.gs ====================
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
  rec.CounsellorName = empNameById_(rec.CounsellorID) || (rec.CounsellorID === actor.employeeId ? actor.name : '');

  appendObjectRow_('Counselling', rec);

  var cand = readRowByKey_('Candidates', 'CandidateID', payload.CandidateID);
  if (cand) {
    var nextStage = rec.Outcome === 'Follow-up Required' ? 'Follow-up' : 'Counselling';
    var nextOverall = rec.Outcome === 'Not Interested' || rec.Outcome === 'Rejected' ? 'Rejected' : cand.OverallStatus;
    updateObjectRow_('Candidates', 'CandidateID', payload.CandidateID, {
      CounselledBy: rec.CounsellorID,
      CounsellorName: rec.CounsellorName || cand.CounsellorName,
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

// ==================== FollowUps.gs ====================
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
  rec.AssignedToName = empNameById_(rec.AssignedTo) || (rec.AssignedTo === actor.employeeId ? actor.name : '');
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

// ==================== Payments.gs ====================
/**
 * Payments.gs - Payment recording and Finance verification workflow.
 * RULE-06 / PAY-04 / PAY-05: Upload/create NEVER marks Verified; only Finance or Super Admin can verify.
 */

function getPayments_(payload) {
  var rows = readAllRows_('Payments');
  if (payload && payload.candidateId) {
    rows = rows.filter(function (p) { return p.CandidateID === payload.candidateId; });
  }
  if (payload && payload.status) {
    rows = rows.filter(function (p) { return p.Status === payload.status; });
  }
  if (payload && payload.paymentType) {
    rows = rows.filter(function (p) { return (p.PaymentType || 'Program Fee') === payload.paymentType; });
  }
  return rows;
}

function savePayment_(payload, actor) {
  if (!payload.CandidateID || !payload.Amount) {
    throw new Error('CandidateID and Amount are required.');
  }
  var initialStatus = payload.ScreenshotFileID ? 'Submitted' : 'Pending';
  // Enforce rule: never allow direct creation as Verified
  if (payload.Status && ['Pending', 'Submitted', 'Under Verification'].indexOf(payload.Status) !== -1) {
    initialStatus = payload.Status;
  }

  var rec = {
    PaymentID: generatePrefixedId_('PAY'),
    CandidateID: payload.CandidateID,
    Amount: Number(payload.Amount),
    Date: payload.Date || nowIso_().slice(0, 10),
    Mode: payload.Mode || 'UPI',
    TransactionID: payload.TransactionID || '',
    ScreenshotFileID: payload.ScreenshotFileID || '',
    Status: initialStatus,
    VerifiedBy: '',
    VerifiedAt: '',
    Remarks: payload.Remarks || '',
    PaymentType: payload.PaymentType === 'Application Fee' ? 'Application Fee' : 'Program Fee'
  };
  appendObjectRow_('Payments', rec);
  if (rec.PaymentType === 'Application Fee') {
    updateObjectRow_('Candidates', 'CandidateID', payload.CandidateID, {
      ApplicationFeeStatus: rec.Status,
      UpdatedBy: actor.name,
      UpdatedAt: nowIso_()
    });
  } else {
    updateObjectRow_('Candidates', 'CandidateID', payload.CandidateID, {
      PipelineStage: 'Payment',
      UpdatedBy: actor.name,
      UpdatedAt: nowIso_()
    });
  }
  logActivity_(payload.CandidateID, 'Payment Recorded', 'Payment ' + rec.PaymentID + ' (' + rec.Amount + ' via ' + rec.Mode + ') submitted with status ' + rec.Status, actor.name, '', rec.Status);
  return rec;
}

function verifyPayment_(payload, actor) {
  if (!payload.PaymentID || !payload.Status) {
    throw new Error('PaymentID and verification Status are required.');
  }
  if (actor.role !== 'Finance Employee' && actor.role !== 'Super Admin' && actor.role !== 'Employee') {
    throw new Error('Only authorized Finance/Employee or Super Admin may verify payments.');
  }
  if (['Under Verification', 'Verified', 'Rejected', 'Refunded'].indexOf(payload.Status) === -1) {
    throw new Error('Invalid payment verification status.');
  }

  var existing = readAllRows_('Payments').filter(function (p) { return p.PaymentID === payload.PaymentID; })[0];
  if (!existing) throw new Error('Payment record not found.');

  var now = nowIso_();
  var updated = updateObjectRow_('Payments', 'PaymentID', payload.PaymentID, {
    Status: payload.Status,
    VerifiedBy: actor.name,
    VerifiedAt: now,
    Remarks: payload.Remarks !== undefined ? payload.Remarks : existing.Remarks
  });

  if (existing.PaymentType === 'Application Fee') {
    var feeUpdate = { ApplicationFeeStatus: payload.Status, UpdatedBy: actor.name, UpdatedAt: now };
    var feeCand = readRowByKey_('Candidates', 'CandidateID', existing.CandidateID);
    if (payload.Status === 'Verified' && feeCand && (feeCand.PipelineStage === 'Enquiry' || feeCand.PipelineStage === 'Assessment')) {
      feeUpdate.PipelineStage = 'Counselling';
    }
    updateObjectRow_('Candidates', 'CandidateID', existing.CandidateID, feeUpdate);
  } else if (payload.Status === 'Verified') {
    updateObjectRow_('Candidates', 'CandidateID', existing.CandidateID, {
      PipelineStage: 'Joining',
      UpdatedBy: actor.name,
      UpdatedAt: now
    });
  }
  logActivity_(existing.CandidateID, 'Payment Verification', 'Payment ' + existing.PaymentID + ' marked ' + payload.Status + ' by ' + actor.name, actor.name, existing.Status, payload.Status);
  return updated;
}

// ==================== Training.gs ====================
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

  var cand = readRowByKey_('Candidates', 'CandidateID', payload.CandidateID);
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

// ==================== Drive.gs ====================
/**
 * Drive.gs - Private Google Drive folder tree and document uploads.
 * DOC-01 to DOC-04 & SEC-04: Files are stored privately in HTD_ERP/Candidates/<CandidateID>/<Category>
 * and never shared publicly.
 */

var SUBFOLDER_MAP = {
  'Candidate Photo': 'Photos',
  'Aadhaar Card': 'Documents',
  'PAN Card': 'Documents',
  'Degree Marks Card': 'Documents',
  'Other Document': 'Documents',
  'Photo': 'Photos',
  'Photos': 'Photos',
  'Enquiry': 'Enquiry',
  'Assessment': 'Assessments',
  'Assessments': 'Assessments',
  'Offer Letter': 'Offer_Letter',
  'Offer_Letter': 'Offer_Letter',
  'Payment': 'Payments',
  'Payments': 'Payments',
  'Joining': 'Joining',
  'Training': 'Training'
};

function getRootDriveFolder_() {
  var configuredId = PropertiesService.getScriptProperties().getProperty('GOOGLE_DRIVE_FOLDER_ID') || APP_CONFIG.DRIVE_FOLDER_ID;
  if (configuredId && configuredId !== 'CONFIGURE_YOUR_DRIVE_FOLDER_ID') {
    return DriveApp.getFolderById(configuredId);
  }
  // Auto-create private HTD_ERP root folder on first run and persist ID
  var iter = DriveApp.getFoldersByName('HTD_ERP');
  var folder = iter.hasNext() ? iter.next() : DriveApp.createFolder('HTD_ERP');
  PropertiesService.getScriptProperties().setProperty('GOOGLE_DRIVE_FOLDER_ID', folder.getId());
  return folder;
}

function getOrCreateSubfolder_(parentFolder, name) {
  var iter = parentFolder.getFoldersByName(name);
  if (iter.hasNext()) return iter.next();
  return parentFolder.createFolder(name);
}

function ensureRootDriveFolders_() {
  var root = getRootDriveFolder_();
  ['Candidates', 'Assessment_Question_Banks', 'Programs', 'Reports', 'System_Documents'].forEach(function (name) {
    getOrCreateSubfolder_(root, name);
  });
  return root;
}

function ensureCandidateDriveFolder_(candidateId) {
  var root = ensureRootDriveFolders_();
  var candidatesDir = getOrCreateSubfolder_(root, 'Candidates');
  var candFolder = getOrCreateSubfolder_(candidatesDir, candidateId);
  ['Photos', 'Documents', 'Enquiry', 'Assessments', 'Offer_Letter', 'Payments', 'Joining', 'Training'].forEach(function (sub) {
    getOrCreateSubfolder_(candFolder, sub);
  });
  return candFolder;
}

/**
 * Diagnostic helper: Run from Apps Script Editor to verify Drive permissions and
 * inspect the root HTD_ERP folder ID & URL.
 */
function testDriveSetup() {
  var root = ensureRootDriveFolders_();
  Logger.log('Drive Root Folder Name: ' + root.getName());
  Logger.log('Drive Root Folder ID: ' + root.getId());
  Logger.log('Drive Root Folder URL: ' + root.getUrl());
  return { id: root.getId(), name: root.getName(), url: root.getUrl() };
}

function getDocuments_(payload) {
  var rows = readAllRows_('Documents');
  if (payload && payload.candidateId) {
    rows = rows.filter(function (d) { return d.CandidateID === payload.candidateId; });
  }
  if (payload && payload.category) {
    rows = rows.filter(function (d) { return d.Category === payload.category; });
  }
  return rows;
}

function inferMimeType_(fileName, providedMime) {
  if (providedMime && providedMime !== 'application/octet-stream') {
    return providedMime === 'image/jpg' ? 'image/jpeg' : providedMime;
  }
  var lower = String(fileName || '').toLowerCase();
  if (lower.indexOf('.pdf', lower.length - 4) !== -1) return 'application/pdf';
  if (lower.indexOf('.jpg', lower.length - 4) !== -1 || lower.indexOf('.jpeg', lower.length - 5) !== -1) return 'image/jpeg';
  if (lower.indexOf('.png', lower.length - 4) !== -1) return 'image/png';
  if (lower.indexOf('.webp', lower.length - 5) !== -1) return 'image/webp';
  return providedMime || 'application/octet-stream';
}

function uploadDocument_(payload, actor) {
  if (!payload.CandidateID || !payload.FileName || !payload.Base64Data) {
    throw new Error('CandidateID, FileName, and Base64Data are required.');
  }

  var settings = getSettingsMap_();
  var maxMb = Number(settings.MAX_UPLOAD_SIZE_MB || APP_CONFIG.MAX_UPLOAD_MB || 5);
  var mimeType = inferMimeType_(payload.FileName, payload.MimeType);
  if (APP_CONFIG.ALLOWED_MIME_TYPES.indexOf(mimeType) === -1) {
    throw new Error('Unsupported file type: ' + mimeType + '. Allowed: PDF, JPG, PNG, WEBP.');
  }

  if (String(payload.Base64Data).length > maxMb * 1024 * 1024 * 1.4) {
    throw new Error('File exceeds maximum allowed size of ' + maxMb + ' MB.');
  }
  var decoded = Utilities.base64Decode(payload.Base64Data);
  var sizeKB = Math.round(decoded.length / 1024);
  if (sizeKB > maxMb * 1024) {
    throw new Error('File exceeds maximum allowed size of ' + maxMb + ' MB.');
  }

  var candFolder = ensureCandidateDriveFolder_(payload.CandidateID);
  var categorySub = SUBFOLDER_MAP[payload.Category] || 'Enquiry';
  var targetFolder = getOrCreateSubfolder_(candFolder, categorySub);

  var blob = Utilities.newBlob(decoded, mimeType, payload.FileName);
  var file = targetFolder.createFile(blob);
  // SEC-04: Ensure private access only
  try {
    file.setSharing(DriveApp.Access.PRIVATE, DriveApp.Permission.NONE);
  } catch (e) {
    // Ignore if domain policy prevents explicit reset on newly created private file
  }

  var docRec = {
    DocumentID: '',
    CandidateID: payload.CandidateID,
    Category: payload.Category || 'Enquiry',
    FileName: payload.FileName,
    DriveFileID: file.getId(),
    MimeType: mimeType,
    SizeKB: sizeKB,
    UploadedBy: actor.name || 'System',
    UploadedAt: nowIso_(),
    FileURL: file.getUrl()
  };

  withLock_(function () {
    docRec.DocumentID = generatePrefixedId_('DOC');
    appendObjectRow_('Documents', docRec);
    var urlField = STUDENT_DOC_URL_FIELD[docRec.Category];
    if (urlField) {
      var urlUpdate = {};
      urlUpdate[urlField] = docRec.FileURL;
      updateObjectRow_('Candidates', 'CandidateID', payload.CandidateID, urlUpdate);
    }
    logActivity_(payload.CandidateID, 'Document Uploaded', 'Uploaded ' + docRec.Category + ': ' + docRec.FileName + ' (' + sizeKB + ' KB)', actor.name, '', docRec.DocumentID);
  });
  invalidatePublicCache_();
  return docRec;
}

/**
 * Serves private Drive file bytes back through authenticated Apps Script API
 * so documents are never exposed via public Drive links.
 */
function getDocumentFile_(payload) {
  if (!payload.DriveFileID) throw new Error('DriveFileID is required.');
  var file = DriveApp.getFileById(payload.DriveFileID);
  var blob = file.getBlob();
  return {
    fileName: file.getName(),
    mimeType: blob.getContentType(),
    base64Data: Utilities.base64Encode(blob.getBytes())
  };
}

// ==================== Reports.gs ====================
/**
 * Reports.gs - Live Dashboard KPIs, chart aggregations, and filtered reports.
 * DASH-04 / RPT-01 to RPT-03: All metrics computed directly from stored Sheets rows.
 */

/** Dashboard numbers are cached for 2 minutes per dashboard + user; any write anywhere invalidates them at once. */
function cachedStats_(payload, actor) {
  var cache = CacheService.getScriptCache();
  var ver = cache.get('stats_ver') || '0';
  var key = 'st_' + ver + '_' + (CTX_.dash || 'main') + '_' + (actor && (actor.employeeId || actor.role) || '');
  var raw = cache.get(key);
  if (raw) { try { return JSON.parse(raw); } catch (e) { /* recompute */ } }
  var res = getDashboardStats_(payload, actor);
  try { var json = JSON.stringify(res); if (json.length < 90000) cache.put(key, json, 120); } catch (e2) { /* too big - fine */ }
  return res;
}

/**
 * LEAN dashboard numbers - one count per sidebar step (Enquiries, Employability Test, Counselling, Follow-ups, Application Fee,
 * L1 & L2, Offer Letters, Payments, Joining, Training). Only the few needed columns are read (one read per sheet); no charts,
 * no activity log. Counsellors only see counts of their own candidates (same rule as the Candidates list).
 */
function getDashboardStats_(payload, actor) {
  var cands = filterCandidatesByRole_(readColumns_('Candidates', [
    'CandidateID', 'EnquiryDate', 'CreatedAt', 'UpdatedAt', 'TestScore', 'SlotDate', 'SlotTime', 'OverallStatus',
    'PipelineStage', 'CounselledBy', 'Name', 'Mobile', 'ProgramInterested', 'CounsellorName',
    'ApplicationFeeStatus', 'TrainingStatus', 'DashboardCode'
  ]), actor);
  var visible = {};
  cands.forEach(function (c) { visible[c.CandidateID] = true; });
  function mine(sheet, fields) {
    return readColumns_(sheet, ['CandidateID'].concat(fields)).filter(function (r) { return visible[r.CandidateID]; });
  }

  var counselled = {};
  mine('Counselling', []).forEach(function (r) { counselled[r.CandidateID] = true; });
  var followUps = mine('FollowUps', ['Status']);
  var l1 = mine('L1Results', ['Result']);
  var l2 = mine('L2Results', ['Result']);
  var offers = mine('Offers', ['Status']);
  var payments = mine('Payments', ['Status', 'PaymentType']);
  var joining = mine('Joining', ['Status']);

  var tz = slotTz_();
  var today = Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd');
  var weekAgo = Utilities.formatDate(new Date(new Date().getTime() - 7 * 86400000), tz, 'yyyy-MM-dd');
  function day(v) { return String(v || '').slice(0, 10); }
  function hasTest(c) { return c.TestScore !== '' && c.TestScore !== null && c.TestScore !== undefined; }
  function cnt(rows, fn) { return rows.filter(fn).length; }
  var openPay = ['Pending', 'Submitted', 'Under Verification'];

  var k = {
    totalEnquiries: cands.length, newCandidates: 0, testCompleted: 0, testNotCompleted: 0,
    slotsBooked: 0, counsellingCompleted: 0, counsellingPending: 0,
    followUpsPending: cnt(followUps, function (f) { return f.Status === 'Pending' || f.Status === 'Rescheduled'; }),
    followUpsCompleted: cnt(followUps, function (f) { return f.Status === 'Completed'; }),
    appFeePaid: 0, appFeePending: 0,
    l1Cleared: cnt(l1, function (r) { return r.Result === 'Selected'; }),
    l2Cleared: cnt(l2, function (r) { return r.Result === 'Selected'; }),
    offersReleased: cnt(offers, function (o) { return o.Status === 'Released' || o.Status === 'Accepted'; }),
    paymentsPending: cnt(payments, function (p) { return p.PaymentType !== 'Application Fee' && openPay.indexOf(p.Status) !== -1; }),
    paymentsVerified: cnt(payments, function (p) { return p.PaymentType !== 'Application Fee' && p.Status === 'Verified'; }),
    joined: cnt(joining, function (j) { return j.Status === 'Joined'; }),
    trainingOngoing: 0, trainingCompleted: 0
  };
  var t = { registered: 0, tested: 0, upcoming: 0, visits: [] };
  cands.forEach(function (c) {
    var enq = day(c.EnquiryDate) || day(c.CreatedAt);
    var slot = c.SlotDate ? slotCell_(c.SlotDate, true) : '';
    var active = c.OverallStatus !== 'Rejected';
    if (enq >= weekAgo) k.newCandidates++;
    if (hasTest(c)) k.testCompleted++; else k.testNotCompleted++;
    if (slot) k.slotsBooked++;
    if (counselled[c.CandidateID]) k.counsellingCompleted++;
    else if (active) k.counsellingPending++;
    if (c.ApplicationFeeStatus === 'Verified') k.appFeePaid++;
    else if (active) k.appFeePending++;
    if (c.TrainingStatus === 'Ongoing') k.trainingOngoing++;
    if (c.TrainingStatus === 'Completed') k.trainingCompleted++;
    if (enq === today) t.registered++;
    if (hasTest(c) && day(c.UpdatedAt) === today) t.tested++;
    if (slot > today) t.upcoming++;
    if (slot === today) {
      t.visits.push({
        CandidateID: c.CandidateID, Name: c.Name, Mobile: c.Mobile, ProgramInterested: c.ProgramInterested,
        CounsellorName: c.CounsellorName, SlotTime: slotCell_(c.SlotTime, false), TestScore: c.TestScore
      });
    }
  });
  t.visits.sort(function (a, b) { return String(a.SlotTime).localeCompare(String(b.SlotTime)); });
  return { kpis: k, today: t, generatedAt: nowIso_() };
}

function getReports_(payload, actor) {
  var reportType = (payload && payload.reportType) || 'daily-enquiry';
  var fromDate = (payload && payload.fromDate) || '';
  var toDate = (payload && payload.toDate) || '';
  var programCode = (payload && payload.programCode) || '';
  var bankId = (payload && payload.bankId) || '';
  var status = (payload && payload.status) || '';

  var dashboardCode = (payload && payload.dashboardCode) || '';
  var candidates = filterCandidatesByRole_(readAllRows_('Candidates'), actor).filter(function (c) {
    if (dashboardCode && c.DashboardCode !== dashboardCode) return false;
    if (fromDate && String(c.EnquiryDate) < fromDate) return false;
    if (toDate && String(c.EnquiryDate) > toDate) return false;
    if (programCode && c.ProgramCode !== programCode) return false;
    if (bankId && c.BankID !== bankId) return false;
    if (status && c.OverallStatus !== status && c.TrainingStatus !== status && c.DeploymentStatus !== status) return false;
    return true;
  });

  var candIds = {};
  candidates.forEach(function (c) { candIds[c.CandidateID] = c; });

  if (payload && payload.download) logActivity_('', 'Report Download', reportType + (dashboardCode ? ' / ' + dashboardCode : ' / all') + ' downloaded by ' + actor.name, actor.name, '', '');
  switch (reportType) {
    case 'candidates':
      return stripReportCols_(candidates);
    case 'overall':
      return buildOverallRows_(candidates);
    case 'l1':
      return withCandidateInfo_(readAllRows_('L1Results'), candidates);
    case 'l2':
      return withCandidateInfo_(readAllRows_('L2Results'), candidates);
    case 'offers':
      return withCandidateInfo_(readAllRows_('Offers'), candidates);
    case 'payments':
      return withCandidateInfo_(readAllRows_('Payments'), candidates);
    case 'daily-enquiry':
    case 'monthly-enquiry':
    case 'program-wise':
    case 'bank-wise':
    case 'counsellor-wise':
    case 'deployment':
      return candidates;
    case 'assessment-pass-fail':
      return readAllRows_('AssessmentAttempts').filter(function (a) { return candIds[a.CandidateID]; });
    case 'l1-l2-selection':
      return {
        l1: readAllRows_('L1Results').filter(function (r) { return candIds[r.CandidateID]; }),
        l2: readAllRows_('L2Results').filter(function (r) { return candIds[r.CandidateID]; })
      };
    case 'offer-released':
      return readAllRows_('Offers').filter(function (o) { return candIds[o.CandidateID]; });
    case 'payment-pending':
      return readAllRows_('Payments').filter(function (p) { return candIds[p.CandidateID]; });
    case 'joining':
      return readAllRows_('Joining').filter(function (j) { return candIds[j.CandidateID]; });
    case 'training-progress':
    case 'four-month-completion':
      return readAllRows_('Training').filter(function (t) { return candIds[t.CandidateID]; });
    default:
      return candidates;
  }
}

function clampText_(val, max) {
  return String(val === null || val === undefined ? '' : val).slice(0, max || 500);
}

/** Security notice - NEVER contains the password itself. */
function sendPasswordChangedEmail_(to, name, how) {
  if (!to || String(to).indexOf('@') < 1) return;
  try {
    var settings = getSettingsMap_();
    var html = emailLayout_(
      'Your password was changed',
      'Hello ' + htmlEscape_(name || '') + ', the password of your ERP account was changed. If this was you, no action is needed. ' +
        '<b>If it was not you, contact the Super Admin immediately.</b>',
      [['Account', to], ['Changed', Utilities.formatDate(new Date(), APP_CONFIG.TIMEZONE || 'Asia/Kolkata', 'dd MMM yyyy, hh:mm a')], ['Details', how || 'changed by you']],
      settings.ERP_URL ? 'Open ERP' : '', settings.ERP_URL || '',
      'For your security the password is never sent by e-mail.'
    );
    sendMail_({ to: String(to), subject: 'Your ERP password was changed', htmlBody: html, name: settings.MAIL_SENDER_NAME || APP_CONFIG.ORGANIZATION_NAME, replyTo: settings.MAIL_REPLY_TO || undefined });
  } catch (err) {
    Logger.log('Password mail failed: ' + err);
  }
}

/** Any signed-in staff member changes THEIR OWN password (current password required). */
/** Any signed-in user edits their OWN name and mobile number (e-mail is the login id; only an admin changes it). */
function updateMyProfile_(payload, actor) {
  var key = String(actor.email || '').toLowerCase();
  var emp = readAllRows_('Employees').filter(function (e) { return String(e.Email).toLowerCase() === key; })[0];
  if (!emp) throw new Error('Account not found.');
  var name = String(payload.Name || '').trim().slice(0, 100);
  var phone = String(payload.Phone || '').replace(/\D/g, '').slice(-10);
  if (!name) throw new Error('Name is required.');
  if (phone.length !== 10) throw new Error('Please enter a valid 10-digit mobile number.');
  updateObjectRow_('Employees', 'EmployeeID', emp.EmployeeID, { Name: name, Phone: phone });
  invalidateEmployeeCache_();
  logActivity_('', 'Profile Updated', 'Profile updated by ' + name, name, '', '');
  return { EmployeeID: emp.EmployeeID, Name: name, Phone: phone, Email: emp.Email };
}

function changeMyPassword_(payload, actor) {
  var key = String(actor.email || '').toLowerCase();
  assertLoginAllowed_('pw_' + key);
  var emp = readAllRows_('Employees').filter(function (e) { return String(e.Email).toLowerCase() === key; })[0];
  if (!emp) throw new Error('Account not found.');
  if (!verifyPassword_(emp.Password, payload.CurrentPassword || '')) {
    registerLoginFailure_('pw_' + key);
    throw new Error('Current password is incorrect.');
  }
  clearLoginFailures_('pw_' + key);
  assertStrongPassword_(payload.NewPassword);
  if (String(payload.NewPassword) === String(payload.CurrentPassword)) throw new Error('The new password must be different from the current one.');
  updateObjectRow_('Employees', 'EmployeeID', emp.EmployeeID, { Password: hashPassword_(payload.NewPassword) });
  invalidateEmployeeCache_();
  logActivity_('', 'Password Changed', 'Password changed by ' + actor.name, actor.name, '', '');
  sendPasswordChangedEmail_(emp.Email, emp.Name, 'changed by you');
  return { changed: true };
}

// ---------- Reports (counts + downloads) ----------
var REPORT_HIDDEN_COLS_ = ['AadhaarNo', 'PANNumber', 'AadhaarDocURL', 'PANDocURL', 'MarksDocURL', 'Password', 'ExtraFields', 'TechnicalScore', 'CommunicationScore', 'OverallScore', 'BankingKnowledge'];

function reportCandidates_(payload, actor) {
  var from = (payload && payload.fromDate) || '', to = (payload && payload.toDate) || '';
  var dash = (payload && payload.dashboardCode) || '';
  return filterCandidatesByRole_(readAllRows_('Candidates'), actor).filter(function (c) {
    if (dash && c.DashboardCode !== dash) return false;
    if (from && String(c.EnquiryDate) < from) return false;
    if (to && String(c.EnquiryDate) > to) return false;
    return true;
  });
}

function latestBy_(rows) {
  var m = {};
  rows.forEach(function (r) { m[r.CandidateID] = r; });
  return m;
}

function getReportSummary_(payload, actor) {
  var cands = reportCandidates_(payload, actor);
  var ids = {};
  cands.forEach(function (c) { ids[c.CandidateID] = c; });
  var l1 = latestBy_(readAllRows_('L1Results').filter(function (r) { return ids[r.CandidateID]; }));
  var l2 = latestBy_(readAllRows_('L2Results').filter(function (r) { return ids[r.CandidateID]; }));
  var offers = latestBy_(readAllRows_('Offers').filter(function (r) { return ids[r.CandidateID]; }));
  var pays = {}, payAmount = {};
  readAllRows_('Payments').forEach(function (p) {
    if (!ids[p.CandidateID]) return;
    if (p.Status === 'Verified' && (!p.PaymentType || p.PaymentType !== 'Application Fee')) { pays[p.CandidateID] = true; payAmount[p.CandidateID] = (payAmount[p.CandidateID] || 0) + Number(p.Amount || 0); }
  });
  var dashNames = {};
  readAllRows_('Dashboards').forEach(function (d) { dashNames[d.DashboardCode] = d.DashboardName; });
  var groups = {};
  function g(code) {
    if (!groups[code]) groups[code] = { DashboardCode: code, DashboardName: dashNames[code] || code || 'Unassigned', candidates: 0, testsDone: 0, l1Completed: 0, l1Selected: 0, l2Completed: 0, l2Selected: 0, offerLetters: 0, paymentsDone: 0, amountCollected: 0 };
    return groups[code];
  }
  var total = g('__TOTAL__');
  total.DashboardName = 'All dashboards';
  cands.forEach(function (c) {
    var row = g(c.DashboardCode || '');
    [row, total].forEach(function (t) {
      t.candidates++;
      if (c.TestScore !== '' && c.TestScore !== null && c.TestScore !== undefined) t.testsDone++;
      if (l1[c.CandidateID]) { t.l1Completed++; if (l1[c.CandidateID].Result === 'Selected') t.l1Selected++; }
      if (l2[c.CandidateID]) { t.l2Completed++; if (l2[c.CandidateID].Result === 'Selected') t.l2Selected++; }
      if (offers[c.CandidateID]) t.offerLetters++;
      if (pays[c.CandidateID]) { t.paymentsDone++; t.amountCollected += payAmount[c.CandidateID]; }
    });
  });
  var list = Object.keys(groups).filter(function (k) { return k !== '__TOTAL__'; }).map(function (k) { return groups[k]; });
  return { total: total, byDashboard: list };
}

/** One tidy, confidential row per candidate across the whole funnel. */
function buildOverallRows_(cands) {
  var ids = {};
  cands.forEach(function (c) { ids[c.CandidateID] = true; });
  var l1 = latestBy_(readAllRows_('L1Results').filter(function (r) { return ids[r.CandidateID]; }));
  var l2 = latestBy_(readAllRows_('L2Results').filter(function (r) { return ids[r.CandidateID]; }));
  var offers = latestBy_(readAllRows_('Offers').filter(function (r) { return ids[r.CandidateID]; }));
  var pays = {};
  readAllRows_('Payments').forEach(function (p) { if (ids[p.CandidateID]) pays[p.CandidateID] = (pays[p.CandidateID] || []).concat([p]); });
  return cands.map(function (c) {
    var a = l1[c.CandidateID] || {}, b = l2[c.CandidateID] || {}, o = offers[c.CandidateID] || {};
    var ps = pays[c.CandidateID] || [];
    var verified = ps.filter(function (p) { return p.Status === 'Verified'; });
    return {
      CandidateID: c.CandidateID, Name: c.Name, Mobile: c.Mobile, Email: c.Email, Dashboard: c.DashboardCode,
      Course: c.ProgramInterested, Counsellor: c.CounsellorName, EnquiryDate: c.EnquiryDate,
      SlotDate: c.SlotDate, SlotTime: c.SlotTime, TestScore: c.TestScore, ApplicationFee: c.ApplicationFeeStatus,
      L1Interviewer: a.Interviewer || '', L1Date: a.ScheduledAt || '', L1Result: a.Result || '',
      L2Interviewer: b.Interviewer || '', L2Date: b.ScheduledAt || '', L2Result: b.Result || '',
      OfferStatus: o.Status || '', OfferDate: o.OfferDate || '',
      PaymentStatus: verified.length ? 'Done' : (ps.length ? 'Pending verification' : ''),
      AmountPaid: verified.reduce(function (t, p) { return t + Number(p.Amount || 0); }, 0),
      PipelineStage: c.PipelineStage
    };
  });
}

function withCandidateInfo_(rows, cands) {
  var m = {};
  cands.forEach(function (c) { m[c.CandidateID] = c; });
  return rows.filter(function (r) { return m[r.CandidateID]; }).map(function (r) {
    var c = m[r.CandidateID];
    var out = { CandidateID: r.CandidateID, Name: c.Name, Mobile: c.Mobile, Dashboard: c.DashboardCode, Course: c.ProgramInterested };
    Object.keys(r).forEach(function (k) { if (k.charAt(0) !== '_' && REPORT_HIDDEN_COLS_.indexOf(k) === -1 && k !== 'CandidateID') out[k] = r[k]; });
    return out;
  });
}

function stripReportCols_(rows) {
  return rows.map(function (r) {
    var o = {};
    Object.keys(r).forEach(function (k) { if (k.charAt(0) !== '_' && REPORT_HIDDEN_COLS_.indexOf(k) === -1) o[k] = r[k]; });
    return o;
  });
}

// ==================== Enhancements.gs (v1.1) ====================
/**
 * Enhancements.gs - Dashboards (program families), program -> counsellor routing, editable registration
 * form, college / stream / domain lists, free employability test results, application-fee payments and
 * professional e-mail notifications (MailApp).
 *
 * After pasting this script run  HTD ERP > 1. Initialize All Tabs & Drive Folder  (setupEnvironment) ONCE.
 * It is safe to re-run: it only ADDS missing columns / tabs / seed rows and never deletes anything.
 */

var HTD_SEED_ = {"dashboards":[{"DashboardCode":"BFSI-01","DashboardName":"Banking and Finance Jobs","FullFlow":true,"Active":true},{"DashboardCode":"APTM-02","DashboardName":"Internship and Placements","FullFlow":false,"Active":true},{"DashboardCode":"ITTM-03","DashboardName":"IT Training","FullFlow":false,"Active":true},{"DashboardCode":"AFTT-04","DashboardName":"Accounts and Taxation Training","FullFlow":false,"Active":true},{"DashboardCode":"OEPS-05","DashboardName":"Overseas and Online Education","FullFlow":false,"Active":true},{"DashboardCode":"CEA-06","DashboardName":"Competitive Exam Coaching","FullFlow":false,"Active":true},{"DashboardCode":"EES-07","DashboardName":"Employability and English Skill","FullFlow":false,"Active":true}],"programs":[{"ProgramCode":"BFSI-01-01","Name":"Axis Bank Young Bankers Program","Description":"","Duration":"4 Months","Eligibility":"","AssessmentRequired":true,"TrainingDurationMonths":4,"Active":true,"DashboardCode":"BFSI-01","CounsellorID":"","CounsellorName":"","ApplicationFee":0,"ProgramFee":0,"IsOther":false},{"ProgramCode":"BFSI-01-02","Name":"Axis Bank Retail Lending Program","Description":"","Duration":"4 Months","Eligibility":"","AssessmentRequired":true,"TrainingDurationMonths":4,"Active":true,"DashboardCode":"BFSI-01","CounsellorID":"","CounsellorName":"","ApplicationFee":0,"ProgramFee":0,"IsOther":false},{"ProgramCode":"BFSI-01-03","Name":"Axis Bank Operations Program","Description":"","Duration":"4 Months","Eligibility":"","AssessmentRequired":true,"TrainingDurationMonths":4,"Active":true,"DashboardCode":"BFSI-01","CounsellorID":"","CounsellorName":"","ApplicationFee":0,"ProgramFee":0,"IsOther":false},{"ProgramCode":"BFSI-01-04","Name":"HDFC Future Banker Program","Description":"","Duration":"4 Months","Eligibility":"","AssessmentRequired":true,"TrainingDurationMonths":4,"Active":true,"DashboardCode":"BFSI-01","CounsellorID":"","CounsellorName":"","ApplicationFee":0,"ProgramFee":0,"IsOther":false},{"ProgramCode":"BFSI-01-05","Name":"Kotak NextGen Bankers 2.0","Description":"","Duration":"4 Months","Eligibility":"","AssessmentRequired":true,"TrainingDurationMonths":4,"Active":true,"DashboardCode":"BFSI-01","CounsellorID":"","CounsellorName":"","ApplicationFee":0,"ProgramFee":0,"IsOther":false},{"ProgramCode":"BFSI-01-06","Name":"Kotak Accelerate Operations Program","Description":"","Duration":"4 Months","Eligibility":"","AssessmentRequired":true,"TrainingDurationMonths":4,"Active":true,"DashboardCode":"BFSI-01","CounsellorID":"","CounsellorName":"","ApplicationFee":0,"ProgramFee":0,"IsOther":false},{"ProgramCode":"BFSI-01-07","Name":"IDFC FIRST Emerging Bankers Program","Description":"","Duration":"4 Months","Eligibility":"","AssessmentRequired":true,"TrainingDurationMonths":4,"Active":true,"DashboardCode":"BFSI-01","CounsellorID":"","CounsellorName":"","ApplicationFee":0,"ProgramFee":0,"IsOther":false},{"ProgramCode":"BFSI-01-08","Name":"IDFC FIRST Bank Elevate Program","Description":"","Duration":"4 Months","Eligibility":"","AssessmentRequired":true,"TrainingDurationMonths":4,"Active":true,"DashboardCode":"BFSI-01","CounsellorID":"","CounsellorName":"","ApplicationFee":0,"ProgramFee":0,"IsOther":false},{"ProgramCode":"BFSI-01-09","Name":"Bandhan Bank","Description":"","Duration":"4 Months","Eligibility":"","AssessmentRequired":true,"TrainingDurationMonths":4,"Active":true,"DashboardCode":"BFSI-01","CounsellorID":"","CounsellorName":"","ApplicationFee":0,"ProgramFee":0,"IsOther":false},{"ProgramCode":"BFSI-01-10","Name":"DCB Bank Launchpad Program","Description":"","Duration":"4 Months","Eligibility":"","AssessmentRequired":true,"TrainingDurationMonths":4,"Active":true,"DashboardCode":"BFSI-01","CounsellorID":"","CounsellorName":"","ApplicationFee":0,"ProgramFee":0,"IsOther":false},{"ProgramCode":"BFSI-01-11","Name":"RBL Bank Branch Manager Leadership Program","Description":"","Duration":"4 Months","Eligibility":"","AssessmentRequired":true,"TrainingDurationMonths":4,"Active":true,"DashboardCode":"BFSI-01","CounsellorID":"","CounsellorName":"","ApplicationFee":0,"ProgramFee":0,"IsOther":false},{"ProgramCode":"BFSI-01-12","Name":"Mahindra Finance Prarambh Program","Description":"","Duration":"4 Months","Eligibility":"","AssessmentRequired":true,"TrainingDurationMonths":4,"Active":true,"DashboardCode":"BFSI-01","CounsellorID":"","CounsellorName":"","ApplicationFee":0,"ProgramFee":0,"IsOther":false},{"ProgramCode":"BFSI-01-13","Name":"Grihum Housing Finance","Description":"","Duration":"4 Months","Eligibility":"","AssessmentRequired":true,"TrainingDurationMonths":4,"Active":true,"DashboardCode":"BFSI-01","CounsellorID":"","CounsellorName":"","ApplicationFee":0,"ProgramFee":0,"IsOther":false},{"ProgramCode":"BFSI-01-14","Name":"Aditya Birla Capital","Description":"","Duration":"4 Months","Eligibility":"","AssessmentRequired":true,"TrainingDurationMonths":4,"Active":true,"DashboardCode":"BFSI-01","CounsellorID":"","CounsellorName":"","ApplicationFee":0,"ProgramFee":0,"IsOther":false},{"ProgramCode":"BFSI-01-15","Name":"HDFC Life Smart Achievers Program","Description":"","Duration":"4 Months","Eligibility":"","AssessmentRequired":true,"TrainingDurationMonths":4,"Active":true,"DashboardCode":"BFSI-01","CounsellorID":"","CounsellorName":"","ApplicationFee":0,"ProgramFee":0,"IsOther":false},{"ProgramCode":"BFSI-01-16","Name":"Care Health Insurance Online Sales Program","Description":"","Duration":"4 Months","Eligibility":"","AssessmentRequired":true,"TrainingDurationMonths":4,"Active":true,"DashboardCode":"BFSI-01","CounsellorID":"","CounsellorName":"","ApplicationFee":0,"ProgramFee":0,"IsOther":false},{"ProgramCode":"BFSI-01-17","Name":"TATA AIG Young Achievers Program","Description":"","Duration":"4 Months","Eligibility":"","AssessmentRequired":true,"TrainingDurationMonths":4,"Active":true,"DashboardCode":"BFSI-01","CounsellorID":"","CounsellorName":"","ApplicationFee":0,"ProgramFee":0,"IsOther":false},{"ProgramCode":"BFSI-01-OTH","Name":"Other (please specify)","Description":"Course / domain not listed above","Duration":"","Eligibility":"","AssessmentRequired":true,"TrainingDurationMonths":0,"Active":true,"DashboardCode":"BFSI-01","CounsellorID":"","CounsellorName":"","ApplicationFee":0,"ProgramFee":0,"IsOther":true},{"ProgramCode":"APTM-02-01","Name":"30 Working Days","Description":"","Duration":"","Eligibility":"","AssessmentRequired":true,"TrainingDurationMonths":0,"Active":true,"DashboardCode":"APTM-02","CounsellorID":"","CounsellorName":"","ApplicationFee":0,"ProgramFee":0,"IsOther":false},{"ProgramCode":"APTM-02-02","Name":"60 Working Days","Description":"","Duration":"","Eligibility":"","AssessmentRequired":true,"TrainingDurationMonths":0,"Active":true,"DashboardCode":"APTM-02","CounsellorID":"","CounsellorName":"","ApplicationFee":0,"ProgramFee":0,"IsOther":false},{"ProgramCode":"APTM-02-03","Name":"90 Working Days","Description":"","Duration":"","Eligibility":"","AssessmentRequired":true,"TrainingDurationMonths":0,"Active":true,"DashboardCode":"APTM-02","CounsellorID":"","CounsellorName":"","ApplicationFee":0,"ProgramFee":0,"IsOther":false},{"ProgramCode":"APTM-02-04","Name":"Placements Support","Description":"","Duration":"","Eligibility":"","AssessmentRequired":true,"TrainingDurationMonths":0,"Active":true,"DashboardCode":"APTM-02","CounsellorID":"","CounsellorName":"","ApplicationFee":0,"ProgramFee":0,"IsOther":false},{"ProgramCode":"APTM-02-OTH","Name":"Other (please specify)","Description":"Course / domain not listed above","Duration":"","Eligibility":"","AssessmentRequired":true,"TrainingDurationMonths":0,"Active":true,"DashboardCode":"APTM-02","CounsellorID":"","CounsellorName":"","ApplicationFee":0,"ProgramFee":0,"IsOther":true},{"ProgramCode":"ITTM-03-01","Name":"Data Analytics","Description":"","Duration":"","Eligibility":"","AssessmentRequired":true,"TrainingDurationMonths":0,"Active":true,"DashboardCode":"ITTM-03","CounsellorID":"","CounsellorName":"","ApplicationFee":0,"ProgramFee":0,"IsOther":false},{"ProgramCode":"ITTM-03-02","Name":"Data Science","Description":"","Duration":"","Eligibility":"","AssessmentRequired":true,"TrainingDurationMonths":0,"Active":true,"DashboardCode":"ITTM-03","CounsellorID":"","CounsellorName":"","ApplicationFee":0,"ProgramFee":0,"IsOther":false},{"ProgramCode":"ITTM-03-03","Name":"Data Engineering","Description":"","Duration":"","Eligibility":"","AssessmentRequired":true,"TrainingDurationMonths":0,"Active":true,"DashboardCode":"ITTM-03","CounsellorID":"","CounsellorName":"","ApplicationFee":0,"ProgramFee":0,"IsOther":false},{"ProgramCode":"ITTM-03-04","Name":"GenAI / Agentic AI","Description":"","Duration":"","Eligibility":"","AssessmentRequired":true,"TrainingDurationMonths":0,"Active":true,"DashboardCode":"ITTM-03","CounsellorID":"","CounsellorName":"","ApplicationFee":0,"ProgramFee":0,"IsOther":false},{"ProgramCode":"ITTM-03-05","Name":"DevOps","Description":"","Duration":"","Eligibility":"","AssessmentRequired":true,"TrainingDurationMonths":0,"Active":true,"DashboardCode":"ITTM-03","CounsellorID":"","CounsellorName":"","ApplicationFee":0,"ProgramFee":0,"IsOther":false},{"ProgramCode":"ITTM-03-06","Name":"Full Stack with Java","Description":"","Duration":"","Eligibility":"","AssessmentRequired":true,"TrainingDurationMonths":0,"Active":true,"DashboardCode":"ITTM-03","CounsellorID":"","CounsellorName":"","ApplicationFee":0,"ProgramFee":0,"IsOther":false},{"ProgramCode":"ITTM-03-07","Name":"Full Stack with Python","Description":"","Duration":"","Eligibility":"","AssessmentRequired":true,"TrainingDurationMonths":0,"Active":true,"DashboardCode":"ITTM-03","CounsellorID":"","CounsellorName":"","ApplicationFee":0,"ProgramFee":0,"IsOther":false},{"ProgramCode":"ITTM-03-08","Name":"IoT","Description":"","Duration":"","Eligibility":"","AssessmentRequired":true,"TrainingDurationMonths":0,"Active":true,"DashboardCode":"ITTM-03","CounsellorID":"","CounsellorName":"","ApplicationFee":0,"ProgramFee":0,"IsOther":false},{"ProgramCode":"ITTM-03-09","Name":"Embedded Systems","Description":"","Duration":"","Eligibility":"","AssessmentRequired":true,"TrainingDurationMonths":0,"Active":true,"DashboardCode":"ITTM-03","CounsellorID":"","CounsellorName":"","ApplicationFee":0,"ProgramFee":0,"IsOther":false},{"ProgramCode":"ITTM-03-OTH","Name":"Other (please specify)","Description":"Course / domain not listed above","Duration":"","Eligibility":"","AssessmentRequired":true,"TrainingDurationMonths":0,"Active":true,"DashboardCode":"ITTM-03","CounsellorID":"","CounsellorName":"","ApplicationFee":0,"ProgramFee":0,"IsOther":true},{"ProgramCode":"AFTT-04-01","Name":"CSBA – Certificate in SAP FICO Business Accounting Program","Description":"","Duration":"","Eligibility":"","AssessmentRequired":true,"TrainingDurationMonths":0,"Active":true,"DashboardCode":"AFTT-04","CounsellorID":"","CounsellorName":"","ApplicationFee":0,"ProgramFee":0,"IsOther":false},{"ProgramCode":"AFTT-04-02","Name":"PGDFAP – PG Diploma in Financial Accounting Program","Description":"","Duration":"","Eligibility":"","AssessmentRequired":true,"TrainingDurationMonths":0,"Active":true,"DashboardCode":"AFTT-04","CounsellorID":"","CounsellorName":"","ApplicationFee":0,"ProgramFee":0,"IsOther":false},{"ProgramCode":"AFTT-04-03","Name":"ADFAP – Advanced Diploma in Financial Accounting Program","Description":"","Duration":"","Eligibility":"","AssessmentRequired":true,"TrainingDurationMonths":0,"Active":true,"DashboardCode":"AFTT-04","CounsellorID":"","CounsellorName":"","ApplicationFee":0,"ProgramFee":0,"IsOther":false},{"ProgramCode":"AFTT-04-04","Name":"DFAP – Diploma in Financial Accounting Program","Description":"","Duration":"","Eligibility":"","AssessmentRequired":true,"TrainingDurationMonths":0,"Active":true,"DashboardCode":"AFTT-04","CounsellorID":"","CounsellorName":"","ApplicationFee":0,"ProgramFee":0,"IsOther":false},{"ProgramCode":"AFTT-04-05","Name":"CTFAP – Certificate in Tally Financial Accounting Program","Description":"","Duration":"","Eligibility":"","AssessmentRequired":true,"TrainingDurationMonths":0,"Active":true,"DashboardCode":"AFTT-04","CounsellorID":"","CounsellorName":"","ApplicationFee":0,"ProgramFee":0,"IsOther":false},{"ProgramCode":"AFTT-04-06","Name":"Tally Fundamentals & Basic of Accounting","Description":"","Duration":"","Eligibility":"","AssessmentRequired":true,"TrainingDurationMonths":0,"Active":true,"DashboardCode":"AFTT-04","CounsellorID":"","CounsellorName":"","ApplicationFee":0,"ProgramFee":0,"IsOther":false},{"ProgramCode":"AFTT-04-07","Name":"Inventory with Goods & Service Tax","Description":"","Duration":"","Eligibility":"","AssessmentRequired":true,"TrainingDurationMonths":0,"Active":true,"DashboardCode":"AFTT-04","CounsellorID":"","CounsellorName":"","ApplicationFee":0,"ProgramFee":0,"IsOther":false},{"ProgramCode":"AFTT-04-08","Name":"GST on Services, Order Processing, TDS & TCS","Description":"","Duration":"","Eligibility":"","AssessmentRequired":true,"TrainingDurationMonths":0,"Active":true,"DashboardCode":"AFTT-04","CounsellorID":"","CounsellorName":"","ApplicationFee":0,"ProgramFee":0,"IsOther":false},{"ProgramCode":"AFTT-04-09","Name":"Budget, Import Export, SEZ, Job Work on GST & E-Way Bill","Description":"","Duration":"","Eligibility":"","AssessmentRequired":true,"TrainingDurationMonths":0,"Active":true,"DashboardCode":"AFTT-04","CounsellorID":"","CounsellorName":"","ApplicationFee":0,"ProgramFee":0,"IsOther":false},{"ProgramCode":"AFTT-04-10","Name":"Payroll Accounting, PF & ESI","Description":"","Duration":"","Eligibility":"","AssessmentRequired":true,"TrainingDurationMonths":0,"Active":true,"DashboardCode":"AFTT-04","CounsellorID":"","CounsellorName":"","ApplicationFee":0,"ProgramFee":0,"IsOther":false},{"ProgramCode":"AFTT-04-11","Name":"E-Filing with e-Filing Server","Description":"","Duration":"","Eligibility":"","AssessmentRequired":true,"TrainingDurationMonths":0,"Active":true,"DashboardCode":"AFTT-04","CounsellorID":"","CounsellorName":"","ApplicationFee":0,"ProgramFee":0,"IsOther":false},{"ProgramCode":"AFTT-04-12","Name":"Advanced MS Excel","Description":"","Duration":"","Eligibility":"","AssessmentRequired":true,"TrainingDurationMonths":0,"Active":true,"DashboardCode":"AFTT-04","CounsellorID":"","CounsellorName":"","ApplicationFee":0,"ProgramFee":0,"IsOther":false},{"ProgramCode":"AFTT-04-13","Name":"Microsoft Office","Description":"","Duration":"","Eligibility":"","AssessmentRequired":true,"TrainingDurationMonths":0,"Active":true,"DashboardCode":"AFTT-04","CounsellorID":"","CounsellorName":"","ApplicationFee":0,"ProgramFee":0,"IsOther":false},{"ProgramCode":"AFTT-04-14","Name":"SAP FICO","Description":"","Duration":"","Eligibility":"","AssessmentRequired":true,"TrainingDurationMonths":0,"Active":true,"DashboardCode":"AFTT-04","CounsellorID":"","CounsellorName":"","ApplicationFee":0,"ProgramFee":0,"IsOther":false},{"ProgramCode":"AFTT-04-OTH","Name":"Other (please specify)","Description":"Course / domain not listed above","Duration":"","Eligibility":"","AssessmentRequired":true,"TrainingDurationMonths":0,"Active":true,"DashboardCode":"AFTT-04","CounsellorID":"","CounsellorName":"","ApplicationFee":0,"ProgramFee":0,"IsOther":true},{"ProgramCode":"OEPS-05-01","Name":"B.Com","Description":"","Duration":"","Eligibility":"","AssessmentRequired":true,"TrainingDurationMonths":0,"Active":true,"DashboardCode":"OEPS-05","CounsellorID":"","CounsellorName":"","ApplicationFee":0,"ProgramFee":0,"IsOther":false},{"ProgramCode":"OEPS-05-02","Name":"BBA","Description":"","Duration":"","Eligibility":"","AssessmentRequired":true,"TrainingDurationMonths":0,"Active":true,"DashboardCode":"OEPS-05","CounsellorID":"","CounsellorName":"","ApplicationFee":0,"ProgramFee":0,"IsOther":false},{"ProgramCode":"OEPS-05-03","Name":"BCA","Description":"","Duration":"","Eligibility":"","AssessmentRequired":true,"TrainingDurationMonths":0,"Active":true,"DashboardCode":"OEPS-05","CounsellorID":"","CounsellorName":"","ApplicationFee":0,"ProgramFee":0,"IsOther":false},{"ProgramCode":"OEPS-05-04","Name":"M.Com","Description":"","Duration":"","Eligibility":"","AssessmentRequired":true,"TrainingDurationMonths":0,"Active":true,"DashboardCode":"OEPS-05","CounsellorID":"","CounsellorName":"","ApplicationFee":0,"ProgramFee":0,"IsOther":false},{"ProgramCode":"OEPS-05-05","Name":"MBA","Description":"","Duration":"","Eligibility":"","AssessmentRequired":true,"TrainingDurationMonths":0,"Active":true,"DashboardCode":"OEPS-05","CounsellorID":"","CounsellorName":"","ApplicationFee":0,"ProgramFee":0,"IsOther":false},{"ProgramCode":"OEPS-05-06","Name":"MCA","Description":"","Duration":"","Eligibility":"","AssessmentRequired":true,"TrainingDurationMonths":0,"Active":true,"DashboardCode":"OEPS-05","CounsellorID":"","CounsellorName":"","ApplicationFee":0,"ProgramFee":0,"IsOther":false},{"ProgramCode":"OEPS-05-07","Name":"Japan Placements","Description":"","Duration":"","Eligibility":"","AssessmentRequired":true,"TrainingDurationMonths":0,"Active":true,"DashboardCode":"OEPS-05","CounsellorID":"","CounsellorName":"","ApplicationFee":0,"ProgramFee":0,"IsOther":false},{"ProgramCode":"OEPS-05-08","Name":"Dubai Placements","Description":"","Duration":"","Eligibility":"","AssessmentRequired":true,"TrainingDurationMonths":0,"Active":true,"DashboardCode":"OEPS-05","CounsellorID":"","CounsellorName":"","ApplicationFee":0,"ProgramFee":0,"IsOther":false},{"ProgramCode":"OEPS-05-09","Name":"Germany Placements","Description":"","Duration":"","Eligibility":"","AssessmentRequired":true,"TrainingDurationMonths":0,"Active":true,"DashboardCode":"OEPS-05","CounsellorID":"","CounsellorName":"","ApplicationFee":0,"ProgramFee":0,"IsOther":false},{"ProgramCode":"OEPS-05-OTH","Name":"Other (please specify)","Description":"Course / domain not listed above","Duration":"","Eligibility":"","AssessmentRequired":true,"TrainingDurationMonths":0,"Active":true,"DashboardCode":"OEPS-05","CounsellorID":"","CounsellorName":"","ApplicationFee":0,"ProgramFee":0,"IsOther":true},{"ProgramCode":"CEA-06-01","Name":"NMAT SNAP 2026","Description":"","Duration":"","Eligibility":"","AssessmentRequired":true,"TrainingDurationMonths":0,"Active":true,"DashboardCode":"CEA-06","CounsellorID":"","CounsellorName":"","ApplicationFee":0,"ProgramFee":0,"IsOther":false},{"ProgramCode":"CEA-06-02","Name":"CAT 2027 Full Course","Description":"","Duration":"","Eligibility":"","AssessmentRequired":true,"TrainingDurationMonths":0,"Active":true,"DashboardCode":"CEA-06","CounsellorID":"","CounsellorName":"","ApplicationFee":0,"ProgramFee":0,"IsOther":false},{"ProgramCode":"CEA-06-03","Name":"CAT 2027 + IIMABC Batch","Description":"","Duration":"","Eligibility":"","AssessmentRequired":true,"TrainingDurationMonths":0,"Active":true,"DashboardCode":"CEA-06","CounsellorID":"","CounsellorName":"","ApplicationFee":0,"ProgramFee":0,"IsOther":false},{"ProgramCode":"CEA-06-04","Name":"CAT 2027 + Books","Description":"","Duration":"","Eligibility":"","AssessmentRequired":true,"TrainingDurationMonths":0,"Active":true,"DashboardCode":"CEA-06","CounsellorID":"","CounsellorName":"","ApplicationFee":0,"ProgramFee":0,"IsOther":false},{"ProgramCode":"CEA-06-05","Name":"CAT 2027 PRO","Description":"","Duration":"","Eligibility":"","AssessmentRequired":true,"TrainingDurationMonths":0,"Active":true,"DashboardCode":"CEA-06","CounsellorID":"","CounsellorName":"","ApplicationFee":0,"ProgramFee":0,"IsOther":false},{"ProgramCode":"CEA-06-06","Name":"IPMAT 2027","Description":"","Duration":"","Eligibility":"","AssessmentRequired":true,"TrainingDurationMonths":0,"Active":true,"DashboardCode":"CEA-06","CounsellorID":"","CounsellorName":"","ApplicationFee":0,"ProgramFee":0,"IsOther":false},{"ProgramCode":"CEA-06-07","Name":"IPMAT 2028","Description":"","Duration":"","Eligibility":"","AssessmentRequired":true,"TrainingDurationMonths":0,"Active":true,"DashboardCode":"CEA-06","CounsellorID":"","CounsellorName":"","ApplicationFee":0,"ProgramFee":0,"IsOther":false},{"ProgramCode":"CEA-06-08","Name":"IAS Foundation Program","Description":"","Duration":"","Eligibility":"","AssessmentRequired":true,"TrainingDurationMonths":0,"Active":true,"DashboardCode":"CEA-06","CounsellorID":"","CounsellorName":"","ApplicationFee":0,"ProgramFee":0,"IsOther":false},{"ProgramCode":"CEA-06-09","Name":"KAS Foundation Program","Description":"","Duration":"","Eligibility":"","AssessmentRequired":true,"TrainingDurationMonths":0,"Active":true,"DashboardCode":"CEA-06","CounsellorID":"","CounsellorName":"","ApplicationFee":0,"ProgramFee":0,"IsOther":false},{"ProgramCode":"CEA-06-OTH","Name":"Other (please specify)","Description":"Course / domain not listed above","Duration":"","Eligibility":"","AssessmentRequired":true,"TrainingDurationMonths":0,"Active":true,"DashboardCode":"CEA-06","CounsellorID":"","CounsellorName":"","ApplicationFee":0,"ProgramFee":0,"IsOther":true},{"ProgramCode":"EES-07-01","Name":"Basic English for Beginners","Description":"","Duration":"","Eligibility":"","AssessmentRequired":true,"TrainingDurationMonths":0,"Active":true,"DashboardCode":"EES-07","CounsellorID":"","CounsellorName":"","ApplicationFee":0,"ProgramFee":0,"IsOther":false},{"ProgramCode":"EES-07-02","Name":"Communicative English Skills for Kids","Description":"","Duration":"","Eligibility":"","AssessmentRequired":true,"TrainingDurationMonths":0,"Active":true,"DashboardCode":"EES-07","CounsellorID":"","CounsellorName":"","ApplicationFee":0,"ProgramFee":0,"IsOther":false},{"ProgramCode":"EES-07-03","Name":"Certified Professional in Communicative English – Level 1","Description":"","Duration":"","Eligibility":"","AssessmentRequired":true,"TrainingDurationMonths":0,"Active":true,"DashboardCode":"EES-07","CounsellorID":"","CounsellorName":"","ApplicationFee":0,"ProgramFee":0,"IsOther":false},{"ProgramCode":"EES-07-04","Name":"Certified Professional in Communicative English – Level 2","Description":"","Duration":"","Eligibility":"","AssessmentRequired":true,"TrainingDurationMonths":0,"Active":true,"DashboardCode":"EES-07","CounsellorID":"","CounsellorName":"","ApplicationFee":0,"ProgramFee":0,"IsOther":false},{"ProgramCode":"EES-07-05","Name":"IELTS","Description":"","Duration":"","Eligibility":"","AssessmentRequired":true,"TrainingDurationMonths":0,"Active":true,"DashboardCode":"EES-07","CounsellorID":"","CounsellorName":"","ApplicationFee":0,"ProgramFee":0,"IsOther":false},{"ProgramCode":"EES-07-06","Name":"Diploma in Entrepreneurship Development","Description":"","Duration":"","Eligibility":"","AssessmentRequired":true,"TrainingDurationMonths":0,"Active":true,"DashboardCode":"EES-07","CounsellorID":"","CounsellorName":"","ApplicationFee":0,"ProgramFee":0,"IsOther":false},{"ProgramCode":"EES-07-07","Name":"Certified Professional in Entrepreneurship","Description":"","Duration":"","Eligibility":"","AssessmentRequired":true,"TrainingDurationMonths":0,"Active":true,"DashboardCode":"EES-07","CounsellorID":"","CounsellorName":"","ApplicationFee":0,"ProgramFee":0,"IsOther":false},{"ProgramCode":"EES-07-08","Name":"Diploma in Career Counselling & Guidance","Description":"","Duration":"","Eligibility":"","AssessmentRequired":true,"TrainingDurationMonths":0,"Active":true,"DashboardCode":"EES-07","CounsellorID":"","CounsellorName":"","ApplicationFee":0,"ProgramFee":0,"IsOther":false},{"ProgramCode":"EES-07-09","Name":"Certificate in Online Teaching Skills","Description":"","Duration":"","Eligibility":"","AssessmentRequired":true,"TrainingDurationMonths":0,"Active":true,"DashboardCode":"EES-07","CounsellorID":"","CounsellorName":"","ApplicationFee":0,"ProgramFee":0,"IsOther":false},{"ProgramCode":"EES-07-10","Name":"Certificate in Leadership Skills","Description":"","Duration":"","Eligibility":"","AssessmentRequired":true,"TrainingDurationMonths":0,"Active":true,"DashboardCode":"EES-07","CounsellorID":"","CounsellorName":"","ApplicationFee":0,"ProgramFee":0,"IsOther":false},{"ProgramCode":"EES-07-11","Name":"Certificate in Risk Management","Description":"","Duration":"","Eligibility":"","AssessmentRequired":true,"TrainingDurationMonths":0,"Active":true,"DashboardCode":"EES-07","CounsellorID":"","CounsellorName":"","ApplicationFee":0,"ProgramFee":0,"IsOther":false},{"ProgramCode":"EES-07-12","Name":"Certificate in Change Management","Description":"","Duration":"","Eligibility":"","AssessmentRequired":true,"TrainingDurationMonths":0,"Active":true,"DashboardCode":"EES-07","CounsellorID":"","CounsellorName":"","ApplicationFee":0,"ProgramFee":0,"IsOther":false},{"ProgramCode":"EES-07-13","Name":"Certificate in Project Management Professional","Description":"","Duration":"","Eligibility":"","AssessmentRequired":true,"TrainingDurationMonths":0,"Active":true,"DashboardCode":"EES-07","CounsellorID":"","CounsellorName":"","ApplicationFee":0,"ProgramFee":0,"IsOther":false},{"ProgramCode":"EES-07-14","Name":"Certificate in Time Management Skills","Description":"","Duration":"","Eligibility":"","AssessmentRequired":true,"TrainingDurationMonths":0,"Active":true,"DashboardCode":"EES-07","CounsellorID":"","CounsellorName":"","ApplicationFee":0,"ProgramFee":0,"IsOther":false},{"ProgramCode":"EES-07-15","Name":"Certificate in Personality Development","Description":"","Duration":"","Eligibility":"","AssessmentRequired":true,"TrainingDurationMonths":0,"Active":true,"DashboardCode":"EES-07","CounsellorID":"","CounsellorName":"","ApplicationFee":0,"ProgramFee":0,"IsOther":false},{"ProgramCode":"EES-07-OTH","Name":"Other (please specify)","Description":"Course / domain not listed above","Duration":"","Eligibility":"","AssessmentRequired":true,"TrainingDurationMonths":0,"Active":true,"DashboardCode":"EES-07","CounsellorID":"","CounsellorName":"","ApplicationFee":0,"ProgramFee":0,"IsOther":true}],"domains":[{"DashboardCode":"APTM-02","Value":"Data Analytics"},{"DashboardCode":"APTM-02","Value":"Data Science"},{"DashboardCode":"APTM-02","Value":"Data Engineering"},{"DashboardCode":"APTM-02","Value":"GenAI / Agentic AI"},{"DashboardCode":"APTM-02","Value":"DevOps"},{"DashboardCode":"APTM-02","Value":"Full Stack with Java"},{"DashboardCode":"APTM-02","Value":"Full Stack with Python"},{"DashboardCode":"APTM-02","Value":"IoT"},{"DashboardCode":"APTM-02","Value":"Embedded Systems"},{"DashboardCode":"APTM-02","Value":"Other"}],"streams":["Commerce","Management / Business Administration","Computer Science / IT","Engineering","Science (PCM / PCB)","Arts / Humanities","Economics","Finance / Banking","Accounting","Law","Other"],"colleges":["Christ (Deemed to be University), Bengaluru","St. Joseph's University, Bengaluru","Mount Carmel College, Bengaluru","Jain (Deemed-to-be University), Bengaluru","Bangalore University","Bengaluru City University","Bengaluru North University","University of Mysore","Mangalore University","Karnatak University, Dharwad","Kuvempu University","Tumkur University","Davangere University","Visvesvaraya Technological University (VTU)","RV College of Engineering, Bengaluru","BMS College of Engineering, Bengaluru","PES University, Bengaluru","M S Ramaiah Institute of Technology, Bengaluru","Dayananda Sagar College of Engineering, Bengaluru","Bangalore Institute of Technology","Reva University, Bengaluru","Presidency University, Bengaluru","CMR University, Bengaluru","Alliance University, Bengaluru","Garden City University, Bengaluru","Kristu Jayanti College, Bengaluru","St. Francis College, Bengaluru","Surana College, Bengaluru","Vijaya College, Bengaluru","National College, Jayanagar, Bengaluru","MES College of Arts, Commerce & Science, Bengaluru","Jyoti Nivas College, Bengaluru","Bishop Cotton Women's Christian College, Bengaluru","Seshadripuram College, Bengaluru","Sri Bhagawan Mahaveer Jain College, Bengaluru","Indian Institute of Science (IISc), Bengaluru","IIM Bangalore","IIIT Bangalore","NMKRV College for Women, Bengaluru","Acharya Institute of Technology, Bengaluru","JSS Science and Technology University, Mysuru","NIE Mysuru","SDM College, Ujire","St. Aloysius College, Mangaluru","NITK Surathkal","Manipal Academy of Higher Education","University of Delhi","Delhi Technological University","Jawaharlal Nehru University","Shri Ram College of Commerce, Delhi","Hindu College, Delhi","Hansraj College, Delhi","Lady Shri Ram College, Delhi","IIT Delhi","IIT Bombay","IIT Madras","IIT Kanpur","IIT Kharagpur","University of Mumbai","St. Xavier's College, Mumbai","H.R. College of Commerce & Economics, Mumbai","NMIMS, Mumbai","Symbiosis International University, Pune","Savitribai Phule Pune University","Fergusson College, Pune","MIT World Peace University, Pune","Anna University, Chennai","University of Madras","Loyola College, Chennai","Madras Christian College","SRM Institute of Science and Technology","VIT Vellore","SASTRA University","PSG College of Technology, Coimbatore","Amrita Vishwa Vidyapeetham","Osmania University, Hyderabad","JNTU Hyderabad","University of Hyderabad","Andhra University","Sri Venkateswara University, Tirupati","Acharya Nagarjuna University","Kakatiya University","University of Kerala","Mahatma Gandhi University, Kottayam","Cochin University of Science and Technology","University of Calicut","Calcutta University","Presidency University, Kolkata","Jadavpur University","Gujarat University","MS University of Baroda","University of Rajasthan","Banaras Hindu University","Aligarh Muslim University","University of Lucknow","Amity University, Noida","Chandigarh University","Lovely Professional University","Panjab University, Chandigarh","Delhi University – School of Open Learning","IGNOU","Karnataka State Open University","Government First Grade College","Government Arts and Science College"]};

var STUDENT_DOC_CATEGORIES = ['Candidate Photo', 'Aadhaar Card', 'PAN Card', 'Degree Marks Card', 'Other Document'];
var STUDENT_DOC_URL_FIELD = {
  'Candidate Photo': 'PhotoURL',
  'Aadhaar Card': 'AadhaarDocURL',
  'PAN Card': 'PANDocURL',
  'Degree Marks Card': 'MarksDocURL'
};
var STUDENT_WINDOW_MS = 24 * 60 * 60 * 1000; // a student can attach documents / test only within 24h of registering

/** Adds any missing header columns to the RIGHT of an existing sheet (never reorders or deletes). */
function ensureHeaders_(sheet, headers) {
  var lastCol = sheet.getLastColumn();
  if (sheet.getLastRow() === 0 || lastCol === 0) {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
    sheet.setFrozenRows(1);
    return;
  }
  var existing = sheet.getRange(1, 1, 1, lastCol).getValues()[0].map(String);
  var missing = headers.filter(function (h) { return existing.indexOf(h) === -1; });
  if (missing.length) {
    // Only safe when the existing header row is an exact prefix of the schema (appendObjectRow_ relies on order)
    var prefixOk = existing.every(function (h, i) { return headers[i] === h; });
    if (prefixOk) {
      sheet.getRange(1, existing.length + 1, 1, missing.length).setValues([missing]);
      sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
    } else {
      Logger.log('WARNING: header order of sheet "' + sheet.getName() + '" differs from the schema; columns not auto-added.');
    }
  }
}

/** Seeds Dashboards, Programs and master lists on first run (only when those tabs are empty). */
function seedMasterData_() {
  var ss = getSpreadsheet_();
  var seed = HTD_SEED_;
  if (!seed) return;

  var dash = ss.getSheetByName('Dashboards');
  if (dash && dash.getLastRow() <= 1) {
    var drows = seed.dashboards.map(function (d) {
      return [d.DashboardCode, d.DashboardName, d.FullFlow, d.Active];
    });
    dash.getRange(2, 1, drows.length, 4).setValues(drows);
  }

  var prog = ss.getSheetByName('Programs');
  if (prog && prog.getLastRow() <= 1) {
    var headers = SHEET_SCHEMA.Programs;
    var prows = seed.programs.map(function (p) {
      return headers.map(function (h) { return p[h] !== undefined ? p[h] : ''; });
    });
    prog.getRange(2, 1, prows.length, headers.length).setValues(prows);
  }

  var lists = ss.getSheetByName('MasterLists');
  if (lists && lists.getLastRow() <= 1) {
    var lrows = [];
    seed.colleges.forEach(function (v) { lrows.push(['Colleges', v, '']); });
    seed.streams.forEach(function (v) { lrows.push(['Streams', v, '']); });
    seed.domains.forEach(function (d) { lrows.push(['Domains', d.Value, d.DashboardCode]); });
    lists.getRange(2, 1, lrows.length, 3).setValues(lrows);
  }
}

/** Adds default settings keys that do not exist yet. */
function ensureDefaultSettings_() {
  var defaults = [
    ['FORM_CONFIG_JSON', '', 'Student registration form definition (edited in ERP > Form Builder)'],
    ['SEND_COUNSELLOR_EMAIL', 'true', 'E-mail the program counsellor when a candidate registers / finishes the test'],
    ['SEND_STUDENT_EMAIL', 'true', 'Send a confirmation e-mail to the student'],
    ['DEFAULT_COUNSELLOR_EMAIL', '', 'Fallback e-mail when a program has no counsellor assigned (blank = script owner)'],
    ['ERP_URL', 'https://enquiry.disciplesindia.com/#/login', 'Public URL of the ERP (used for the button in e-mails), e.g. https://enquiry.disciplesindia.com/#/login'],
    ['MAIL_SENDER_NAME', 'Disciples Corporate School', 'Display name used in outgoing e-mails'],
    ['MAIL_REPLY_TO', '', 'Reply-To address for candidate e-mails (blank = script owner)'],
    ['SLOT_TIMES', DEFAULT_SLOT_TIMES, 'Bookable 1-hour slots as start-end (24h), comma separated. 13:00-14:00 lunch break is NOT bookable'],
    ['SLOT_LUNCH_START', '13:00', 'Lunch break start - no slots'],
    ['SLOT_LUNCH_END', '14:00', 'Lunch break end'],
    ['SLOT_CAPACITY', '2', 'Students per slot per counsellor'],
    ['SLOT_DAYS', '7', 'Working days offered for booking (Sundays closed)'],
    ['SLOT_LEAD_MINUTES', '30', 'Minimum notice in minutes: a slot today must start this long after the current time'],
    ['SLOT_TIMEZONE', 'Asia/Kolkata', 'Timezone used to decide which slots are in the past']
  ];
  try { var setSheet = getSheet_('Settings'); setSheet.getRange(1, 2, Math.max(setSheet.getMaxRows(), 2), 1).setNumberFormat('@'); } catch (fmtErr) { Logger.log('Settings format: ' + fmtErr); }
  var existing = getSettingsMap_();
  defaults.forEach(function (row) {
    if (!Object.prototype.hasOwnProperty.call(existing, row[0])) {
      appendObjectRow_('Settings', { Key: row[0], Value: row[1], Description: row[2] });
    }
  });
}

// ------------------------- Dashboards / Forms / Lists -------------------------

/** Old dashboard names -> current names. Applied automatically (once) to the Dashboards tab, so no manual edit is needed. */
var DASHBOARD_RENAMES = {
  'AFTT-04': ['Accounts and Finance Training', 'Accounts and Taxation Training'],
  'CEA-06': ['Competitive Exams', 'Competitive Exam Coaching'],
  'EES-07': ['English & Entrepreneurship Skill', 'Employability and English Skill'],
  'OEPS-05': ['Overseas Online Education & Placement', 'Overseas and Online Education']
};

function getDashboards_() {
  var bookLabel = {}, nBooks = 0;
  return readAllRows_('Dashboards').map(function (d) {
    var bid = dashBookId_(d.DashboardCode) || 'main';
    if (!bookLabel[bid]) bookLabel[bid] = bid === 'main' ? 'main' : 'b' + (++nBooks);
    d._book = bookLabel[bid];
    var ren = DASHBOARD_RENAMES[d.DashboardCode];
    if (ren && String(d.DashboardName).trim() === ren[0]) {
      d.DashboardName = ren[1];
      try { updateObjectRow_('Dashboards', 'DashboardCode', d.DashboardCode, { DashboardName: ren[1] }); } catch (e) { Logger.log('Dashboard rename: ' + e); }
    }
    return {
      DashboardCode: d.DashboardCode,
      DashboardName: d.DashboardName,
      FullFlow: String(d.FullFlow).toLowerCase() === 'true',
      Active: String(d.Active).toLowerCase() !== 'false',
      Book: d._book
    };
  });
}

function saveDashboard_(payload, actor) {
  if (!payload.DashboardCode || !payload.DashboardName) throw new Error('Dashboard code and name are required.');
  var code = String(payload.DashboardCode).trim().toUpperCase();
  var rec = {
    DashboardCode: code,
    DashboardName: payload.DashboardName,
    FullFlow: String(payload.FullFlow) === 'true' || payload.FullFlow === true,
    Active: payload.Active !== false && String(payload.Active) !== 'false'
  };
  var existing = readAllRows_('Dashboards').filter(function (d) { return d.DashboardCode === code; })[0];
  if (existing) {
    updateObjectRow_('Dashboards', 'DashboardCode', code, rec);
  } else {
    appendObjectRow_('Dashboards', rec);
  }
  return rec;
}

function getFormConfig_() {
  var raw = getSettingsMap_().FORM_CONFIG_JSON;
  if (!raw) return null;
  try { return JSON.parse(raw); } catch (e) { return null; }
}

function saveFormConfig_(payload, actor) {
  if (!payload.config || !Array.isArray(payload.config.fields)) throw new Error('A valid form configuration is required.');
  var json = JSON.stringify(payload.config);
  if (json.length > 45000) throw new Error('Form configuration is too large (max ~45,000 characters).');
  var updated = updateObjectRow_('Settings', 'Key', 'FORM_CONFIG_JSON', { Key: 'FORM_CONFIG_JSON', Value: json });
  if (!updated) {
    appendObjectRow_('Settings', { Key: 'FORM_CONFIG_JSON', Value: json, Description: 'Student registration form definition' });
  }
  logActivity_('', 'Form Updated', 'Registration form edited by ' + actor.name, actor.name, '', '');
  return payload.config;
}

function getMasterLists_() {
  var rows = readAllRows_('MasterLists');
  var out = { colleges: [], streams: [], domains: [] };
  rows.forEach(function (r) {
    if (r.ListName === 'Colleges') out.colleges.push(String(r.Value));
    else if (r.ListName === 'Streams') out.streams.push(String(r.Value));
    else if (r.ListName === 'Domains') out.domains.push({ DashboardCode: String(r.Extra || ''), Value: String(r.Value) });
  });
  return out;
}

function saveMasterListItem_(payload, actor) {
  if (['Colleges', 'Streams', 'Domains'].indexOf(payload.ListName) === -1) throw new Error('Unknown list.');
  var values = (Array.isArray(payload.Values) ? payload.Values : [payload.Value])
    .map(function (v) { return String(v || '').trim(); })
    .filter(function (v) { return v; });
  if (!values.length) throw new Error('Value is required.');
  var extra = payload.Extra || '';
  var seen = {};
  readAllRows_('MasterLists').forEach(function (r) {
    if (r.ListName === payload.ListName) seen[String(r.Value).toLowerCase() + '|' + (r.Extra || '')] = true;
  });
  var added = 0;
  var sheet = getSheet_('MasterLists');
  var newRows = [];
  values.forEach(function (v) {
    var key = v.toLowerCase() + '|' + extra;
    if (!seen[key]) {
      seen[key] = true;
      newRows.push([payload.ListName, sanitizeCell_(v), extra]);
      added++;
    }
  });
  if (newRows.length) {
    sheet.getRange(sheet.getLastRow() + 1, 1, newRows.length, 3).setValues(newRows);
  }
  return { added: added, skipped: values.length - added };
}

function deleteMasterListItem_(payload, actor) {
  if (actor.role !== 'Super Admin') throw new Error('Only Super Admin can delete list items.');
  var sheet = getSheet_('MasterLists');
  var rows = readAllRows_('MasterLists');
  for (var i = rows.length - 1; i >= 0; i--) {
    var r = rows[i];
    if (r.ListName === payload.ListName && String(r.Value) === String(payload.Value) && String(r.Extra || '') === String(payload.Extra || '')) {
      archiveDeleted_('MasterLists', r, 'Value', actor, 'List item deleted');
      sheet.deleteRow(r._rowIndex);
      return { deleted: true };
    }
  }
  return { deleted: false };
}

// ------------------------- Program -> counsellor routing -------------------------

/** The Super Admin (first approved, active one) - used whenever a program has no counsellor / staff assigned. */
function adminContact_() {
  var admins = readAllRows_('Employees').filter(function (e) {
    return e.Role === 'Super Admin' && String(e.ApprovalStatus || 'Approved') === 'Approved' && String(e.Active).toLowerCase() !== 'false';
  });
  return admins[0] || null;
}

/**
 * Counsellors of one program: the ones ticked on the course PLUS every approved, active counsellor / staff member who has the
 * course's dashboard on their account. Nobody -> the admin. Read live from the Employees sheet, so a newly approved
 * counsellor shows up on the form at once.
 */
function programCounsellorList_(program, emps, admin) {
  var byId = {};
  emps.forEach(function (e) { byId[e.EmployeeID] = e; });
  var ok = function (e) { return e && String(e.Active).toLowerCase() !== 'false' && String(e.ApprovalStatus || 'Approved') === 'Approved'; };
  var ids = [];
  var add = function (id) { id = String(id || '').trim(); if (id && ids.indexOf(id) === -1) ids.push(id); };
  if (program) {
    add(program.CounsellorID);
    String(program.CounsellorIDs || '').split(',').forEach(add);
    var dash = String(program.DashboardCode || '');
    if (dash) {
      emps.forEach(function (e) {
        if (e.Role === 'Super Admin' || e.Role === 'Admin / HR' || !ok(e)) return;
        var mine = String(e.AssignedPrograms || '').split(',').map(function (x) { return x.trim(); });
        if (mine.indexOf(dash) !== -1) add(e.EmployeeID);
      });
    }
  }
  var list = ids.map(function (id) { return byId[id]; }).filter(ok);
  // an admin ticked on the course stays only when no real counsellor exists
  var staff = list.filter(function (e) { return e.Role !== 'Super Admin'; });
  if (staff.length) list = staff;
  if (!list.length && admin) list = [admin];
  return list;
}

/** chosenId: the counsellor the candidate picked (only honoured when it belongs to the program). */
function resolveProgramCounsellor_(programCode, chosenId) {
  var program = readAllRows_('Programs').filter(function (p) { return p.ProgramCode === programCode; })[0] || null;
  var all = programCounsellorList_(program, readAllRows_('Employees'), adminContact_());
  var chosen = chosenId ? all.filter(function (e) { return e.EmployeeID === chosenId; })[0] : null;
  if (chosen) return { program: program, counsellor: chosen, all: [chosen] };
  return { program: program, counsellor: all[0] || null, all: all };
}

function assertStudentWindow_(candidateId) {
  var cand = candidateId ? readRowByKey_('Candidates', 'CandidateID', candidateId) : null;
  if (!cand) throw new Error('Candidate not found.');
  if (cand.CreatedBy !== 'Student Self-Registration') throw new Error('Not allowed for this candidate.');
  var created = new Date(cand.CreatedAt).getTime();
  if (isNaN(created) || (new Date().getTime() - created) > STUDENT_WINDOW_MS) {
    throw new Error('This registration is older than 24 hours. Please contact the counsellor to add documents.');
  }
  return cand;
}

function uploadStudentDocument_(payload) {
  var category = STUDENT_DOC_CATEGORIES.indexOf(payload.Category) !== -1 ? payload.Category : 'Candidate Photo';
  assertStudentWindow_(payload.CandidateID);
  return uploadDocument_(Object.assign({}, payload, { Category: category }), { name: 'Student Self-Registration', role: 'Candidate' });
}

// ------------------------- Free employability test -------------------------

function submitEmployabilityTest_(payload, actor) {
  var cand = assertStudentWindow_(payload.CandidateID);
  var already = readColumns_('EmployabilityTests', ['CandidateID', 'TestID', 'Percentage']).filter(function (t) { return t.CandidateID === cand.CandidateID; })[0];
  if (already) return already; // one attempt per registration
  var r = payload.Results || {};
  var sec = r.bySection || {};
  var rec = {
    TestID: generatePrefixedId_('EMT'),
    CandidateID: cand.CandidateID,
    DashboardCode: cand.DashboardCode || payload.DashboardCode || '',
    ProgramCode: cand.ProgramCode || '',
    StartedAt: payload.StartedAt || nowIso_(),
    SubmittedAt: nowIso_(),
    TotalQuestions: Number(r.total || 0),
    Attempted: Number(r.attempted || 0),
    Correct: Number(r.correct || 0),
    Percentage: Number(r.percentage || 0),
    Communication: sec.communication ? Number(sec.communication.correct || 0) : '',
    GeneralAwareness: sec.awareness ? Number(sec.awareness.correct || 0) : '',
    InterviewSkills: sec.interview ? Number(sec.interview.correct || 0) : '',
    Aptitude: sec.aptitude ? Number(sec.aptitude.correct || 0) : '',
    QuestionSource: payload.Source || ''
  };
  appendObjectRow_('EmployabilityTests', rec);
  var upd = { TestScore: rec.Percentage, UpdatedBy: 'Student Self-Registration', UpdatedAt: nowIso_() };
  if (cand.PipelineStage === 'Enquiry') upd.PipelineStage = 'Assessment';
  updateObjectRow_('Candidates', 'CandidateID', cand.CandidateID, upd);
  logActivity_(cand.CandidateID, 'Employability Test', 'Free employability test completed: ' + rec.Percentage + '%', 'Student Self-Registration', 'Enquiry', 'Assessment');
  if (cand.SlotDate) {
    var sinfo = resolveProgramCounsellor_(cand.ProgramCode, cand.CounselledBy);
    var sd = slotCell_(cand.SlotDate, true), st = slotCell_(cand.SlotTime, false);
    try { notifyCounsellorBooking_(cand, sinfo.all, rec, sd, st); } catch (e) { Logger.log('Counsellor e-mail failed: ' + e); }
    try { sendStudentBooking_(cand, sinfo.all, rec, sd, st); } catch (e2) { Logger.log('Student e-mail failed: ' + e2); }
  }
  return rec;
}

/** Employability-test results joined with candidate details (no Aadhaar / PAN) for the Results tab and its download. */
function getResultsReport_(payload, actor) {
  payload = payload || {};
  var from = payload.fromDate || '', to = payload.toDate || '';
  var cands = filterCandidatesByRole_(readAllRows_('Candidates'), actor).filter(function (c) {
    var d = String(c.EnquiryDate || '').slice(0, 10);
    if (from && d < from) return false;
    if (to && d > to) return false;
    if (payload.programCode && c.ProgramCode !== payload.programCode) return false;
    return true;
  });
  var tests = {};
  readAllRows_('EmployabilityTests').forEach(function (t) { tests[t.CandidateID] = t; });
  return cands.map(function (c) {
    var t = tests[c.CandidateID];
    return {
      CandidateID: c.CandidateID, EnquiryDate: String(c.EnquiryDate || '').slice(0, 10), Name: c.Name, Mobile: c.Mobile, WhatsAppNo: c.WhatsAppNo,
      Email: c.Email, Gender: c.Gender, DOB: String(c.DOB || '').slice(0, 10), College: c.College, Qualification: c.Qualification, Stream: c.Stream, Address: c.Address,
      Dashboard: c.DashboardCode, ProgramCode: c.ProgramCode, Program: c.ProgramInterested, Counsellor: c.CounsellorName || empNameById_(c.CounselledBy),
      CounsellingSlot: c.SlotDate ? (slotCell_(c.SlotDate, true) + ' ' + slotCell_(c.SlotTime, false)) : '',
      Stage: c.PipelineStage, Status: c.OverallStatus,
      TestTaken: t ? 'Yes' : 'No', ScorePercent: t ? Number(t.Percentage) : '', Correct: t ? t.Correct : '', TotalQuestions: t ? t.TotalQuestions : '',
      Communication: t ? t.Communication : '', GeneralAwareness: t ? t.GeneralAwareness : '', InterviewSkills: t ? t.InterviewSkills : '', Aptitude: t ? t.Aptitude : '',
      TestSubmittedAt: t ? String(t.SubmittedAt || '') : ''
    };
  });
}

function getEmployabilityTests_(payload) {
  var rows = readAllRows_('EmployabilityTests');
  if (payload && payload.candidateId) {
    rows = rows.filter(function (t) { return t.CandidateID === payload.candidateId; });
  }
  return rows;
}

// ------------------------- E-mail (MailApp) -------------------------

function mailEnabled_(key) {
  var v = getSettingsMap_()[key];
  return String(v === undefined || v === '' ? 'true' : v).toLowerCase() !== 'false';
}

function htmlEscape_(v) {
  return String(v === undefined || v === null ? '' : v)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

var MAIL_ADDRESS_DEFAULT = "Disciples Corporate School\n#3444, 'Karma Koushalya Bhavan', Service Road, Opp. Attiguppe Metro Station, 2nd Stage Vijaynagar, Bengaluru - 560040.";
var MAIL_CONTACT_DEFAULT = '9986299159 / 9964901444';
var MAIL_LOGO_DEFAULT = 'https://enquiry.disciplesindia.com/assets/dcs-seal.png';
var MAIL_LOGO2_DEFAULT = 'https://enquiry.disciplesindia.com/assets/disciples-india-logo.png';
var MAIL_SITE_URL = 'https://www.disciplesindia.com';

/** Counsellor line shown in every e-mail: name, mobile number and e-mail of the counsellor of the candidate's program. */
function counsellorBlock_(counsellor) {
  var list = Array.isArray(counsellor) ? counsellor.filter(Boolean) : (counsellor ? [counsellor] : []);
  if (!list.length) list = [{}];
  var adm = null;
  list = list.map(function (c) {
    if (c.Name && c.Phone) return c;
    if (adm === null) { try { adm = adminContact_() || false; } catch (e) { adm = false; } }
    return {
      Name: c.Name || (adm && adm.Name) || 'Disciples Corporate School',
      Phone: c.Phone || (adm && adm.Phone) || String(getSettingsMap_().MAIL_CONTACT || MAIL_CONTACT_DEFAULT).split('/')[0].trim(),
      Email: c.Email || (adm && adm.Email) || ''
    };
  });
  var rows = list.map(function (c) {
    var bits = [];
    if (c.Phone) bits.push('<a href="tel:' + htmlEscape_(String(c.Phone).replace(/[^\d+]/g, '')) + '" style="color:#0f2a52;text-decoration:none;font-weight:700">' + htmlEscape_(c.Phone) + '</a>');
    if (c.Email) bits.push('<a href="mailto:' + htmlEscape_(c.Email) + '" style="color:#0f2a52;text-decoration:none">' + htmlEscape_(c.Email) + '</a>');
    return '<div style="margin-top:6px"><div style="font-weight:700;color:#0f172a">' + htmlEscape_(c.Name) + '</div>' +
      (bits.length ? '<div>' + bits.join(' &nbsp;|&nbsp; ') + '</div>' : '') + '</div>';
  }).join('');
  return '<div style="margin-top:18px;padding:12px 14px;background:#fff7ed;border:1px solid #fed7aa;border-radius:8px;font-size:13px;color:#334155;line-height:1.6">' +
    '<div style="font-size:11px;color:#9a3412;font-weight:700;text-transform:uppercase;letter-spacing:.04em">' + (list.length > 1 ? 'Your counsellors' : 'Your counsellor') + '</div>' + rows + '</div>';
}

function emailLayout_(heading, intro, rows, buttonLabel, buttonUrl, footerNote, counsellor) {
  var settings = getSettingsMap_();
  var org = htmlEscape_(settings.MAIL_SENDER_NAME || APP_CONFIG.ORGANIZATION_NAME);
  var logo = htmlEscape_(MAIL_LOGO_DEFAULT), logo2 = htmlEscape_(MAIL_LOGO2_DEFAULT), site = htmlEscape_(MAIL_SITE_URL);
  var address = htmlEscape_(settings.MAIL_ADDRESS || MAIL_ADDRESS_DEFAULT).replace(/\n/g, '<br>');
  var contact = String(settings.MAIL_CONTACT || MAIL_CONTACT_DEFAULT).split('/').map(function (n) {
    n = n.trim();
    return '<a href="tel:' + htmlEscape_(n.replace(/[^\d+]/g, '')) + '" style="color:#ffffff;text-decoration:none">' + htmlEscape_(n) + '</a>';
  }).join(' / ');
  var tr = rows.map(function (r) {
    return '<tr><td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;color:#64748b;font-size:13px;width:38%">' + htmlEscape_(r[0]) +
      '</td><td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;color:#0f172a;font-size:13px;font-weight:600">' + htmlEscape_(r[1] || '—') + '</td></tr>';
  }).join('');
  var btn = buttonUrl
    ? '<p style="margin:22px 0 4px"><a href="' + htmlEscape_(buttonUrl) + '" style="background:#ea580c;color:#ffffff;text-decoration:none;padding:11px 22px;border-radius:8px;font-weight:600;font-size:14px;display:inline-block">' + htmlEscape_(buttonLabel) + '</a></p>'
    : '';
  return '<div style="background:#f1f5f9;padding:24px 12px;font-family:Segoe UI,Arial,sans-serif">' +
    '<div style="max-width:620px;margin:0 auto;background:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #e2e8f0">' +
    '<div style="background:#ffffff;padding:14px 24px;border-bottom:3px solid #ea580c"><a href="' + site + '" style="text-decoration:none"><table role="presentation" style="border-collapse:collapse"><tr><td style="padding-right:12px"><img src="' + logo + '" alt="Disciples Corporate School" width="76" height="76" style="display:block;border:0"></td><td style="padding-right:14px"><img src="' + logo2 + '" alt="Disciples India" width="72" height="72" style="display:block;border:0;border-radius:12px"></td><td style="font-family:Segoe UI,Arial,sans-serif"><div style="font-size:17px;font-weight:700;color:#0f2a52">' + org + '</div><div style="font-size:12px;color:#ea580c;font-weight:600">Aspire to excel</div></td></tr></table></a></div>' +
    '<div style="padding:24px"><h2 style="margin:0 0 10px;color:#0f172a;font-size:18px">' + htmlEscape_(heading) + '</h2>' +
    '<p style="margin:0 0 16px;color:#334155;font-size:14px;line-height:1.55">' + intro + '</p>' +
    '<table style="width:100%;border-collapse:collapse;border:1px solid #e5e7eb;border-radius:8px">' + tr + '</table>' + btn +
    counsellorBlock_(counsellor) +
    (footerNote ? '<p style="margin:18px 0 0;color:#64748b;font-size:12px;line-height:1.5">' + footerNote + '</p>' : '') +
    '</div><div style="background:#0f2a52;padding:14px 24px;color:#cbd5e1;font-size:12px;line-height:1.6">' +
    '<div style="color:#ffffff;font-weight:700;font-size:13px">' + address.split('<br>')[0] + '</div>' + address.split('<br>').slice(1).join('<br>') +
    '<div style="margin-top:6px;color:#ffffff;font-weight:600">Contact: ' + contact + '</div>' +
    '</div></div></div>';
}

function counsellorEmailFor_(counsellor) {
  var settings = getSettingsMap_();
  var list = Array.isArray(counsellor) ? counsellor : (counsellor ? [counsellor] : []);
  var emails = [];
  list.forEach(function (c) { if (c && c.Email && emails.indexOf(String(c.Email)) === -1) emails.push(String(c.Email)); });
  if (emails.length) return emails.join(',');
  if (settings.DEFAULT_COUNSELLOR_EMAIL) return String(settings.DEFAULT_COUNSELLOR_EMAIL);
  try { return Session.getEffectiveUser().getEmail(); } catch (e) { return ''; }
}
function counsellorGreeting_(counsellor) {
  var list = Array.isArray(counsellor) ? counsellor.filter(Boolean) : (counsellor ? [counsellor] : []);
  if (list.length === 1 && list[0].Name) return 'Dear ' + htmlEscape_(list[0].Name) + ',';
  return list.length > 1 ? 'Dear team,' : 'Hello,';
}

function notifyCounsellorNewRegistration_(cand, program, counsellor) {
  if (!mailEnabled_('SEND_COUNSELLOR_EMAIL')) return;
  var settings = getSettingsMap_();
  var to = counsellorEmailFor_(counsellor);
  if (!to) return;
  var greeting = counsellorGreeting_(counsellor);
  var html = emailLayout_(
    'New candidate registration - counselling required',
    greeting + '<br><br>A candidate has <b>completed the online registration</b> for <b>' + htmlEscape_(cand.ProgramInterested) +
      '</b>. Please take the counselling session, finalise the enrolment and update the follow-up in the ERP.',
    [
      ['Candidate ID', cand.CandidateID],
      ['Name', cand.Name],
      ['Mobile / WhatsApp', cand.Mobile + ' / ' + (cand.WhatsAppNo || cand.Mobile)],
      ['Email', cand.Email],
      ['Dashboard', (program && program.DashboardCode) || cand.DashboardCode],
      ['Program', cand.ProgramInterested + (cand.ProgramOther ? ' (' + cand.ProgramOther + ')' : '')],
      ['Highest qualification', cand.Qualification + (cand.Stream ? ' - ' + cand.Stream : '')],
      ['College', cand.College],
      ['Photo', cand.PhotoURL ? 'Uploaded' : 'Pending'],
      ['Next steps', 'Documents -> Free Employability Test -> Application fee -> Counselling']
    ],
    'Open candidate in ERP',
    settings.ERP_URL || '',
    'Test result and uploaded documents will appear on the candidate profile once the candidate completes the next steps.',
    counsellor
  );
  sendMail_({
    to: to,
    subject: 'New registration: ' + cand.Name + ' (' + cand.CandidateID + ') - ' + cand.ProgramInterested,
    htmlBody: html,
    name: settings.MAIL_SENDER_NAME || APP_CONFIG.ORGANIZATION_NAME,
    replyTo: cand.Email
  });
}

function notifyCounsellorTestResult_(cand, test) {
  if (!mailEnabled_('SEND_COUNSELLOR_EMAIL')) return;
  var settings = getSettingsMap_();
  var info = resolveProgramCounsellor_(cand.ProgramCode, cand.CounselledBy);
  var to = counsellorEmailFor_(info.all);
  if (!to) return;
  var html = emailLayout_(
    'Free Employability Test completed',
    '<b>' + htmlEscape_(cand.Name) + '</b> (' + htmlEscape_(cand.CandidateID) + ') has completed the free employability test. Please review the score and contact the candidate for counselling.',
    [
      ['Overall score', test.Percentage + ' / 100 (' + test.Correct + ' of ' + test.TotalQuestions + ' correct)'],
      ['Communication English', test.Communication + ' / 5'],
      ['General Awareness', test.GeneralAwareness + ' / 5'],
      ['Interview Skills', test.InterviewSkills + ' / 10'],
      ['Aptitude (program related)', test.Aptitude + ' / 10'],
      ['Mobile', cand.Mobile],
      ['Program', cand.ProgramInterested]
    ],
    'Open candidate in ERP',
    settings.ERP_URL || '',
    '',
    info.all
  );
  sendMail_({
    to: to,
    subject: 'Test completed: ' + cand.Name + ' scored ' + test.Percentage + '% (' + cand.CandidateID + ')',
    htmlBody: html,
    name: settings.MAIL_SENDER_NAME || APP_CONFIG.ORGANIZATION_NAME,
    replyTo: cand.Email
  });
}

function sendStudentConfirmation_(cand, counsellor) {
  if (!mailEnabled_('SEND_STUDENT_EMAIL')) return;
  var settings = getSettingsMap_();
  if (!cand.Email) return;
  var html = emailLayout_(
    'Registration received',
    'Dear ' + htmlEscape_(cand.Name) + ',<br><br>Thank you for registering with ' + htmlEscape_(settings.MAIL_SENDER_NAME || APP_CONFIG.ORGANIZATION_NAME) +
      '. Please keep your Candidate ID safe. Our counsellor will contact you shortly.',
    [
      ['Candidate ID', cand.CandidateID],
      ['Name', cand.Name],
      ['Mobile / WhatsApp', cand.Mobile + ' / ' + (cand.WhatsAppNo || cand.Mobile)],
      ['Email', cand.Email],
      ['Program', cand.ProgramInterested + (cand.ProgramOther ? ' (' + cand.ProgramOther + ')' : '')],
      ['Highest qualification', (cand.Qualification || '') + (cand.Stream ? ' - ' + cand.Stream : '')],
      ['College', cand.College],
      ['Next steps', 'Free Employability Test, then book your counselling slot']
    ],
    '',
    '',
    'If you did not register, please ignore this message.',
    counsellor
  );
  var opts = {
    to: cand.Email,
    subject: 'Registration received - ' + cand.CandidateID,
    htmlBody: html,
    name: settings.MAIL_SENDER_NAME || APP_CONFIG.ORGANIZATION_NAME
  };
  if (settings.MAIL_REPLY_TO) opts.replyTo = settings.MAIL_REPLY_TO;
  sendMail_(opts);
}

/**
 * Run ONCE from the Apps Script editor (select authorizeMail > Run) so Google asks you to grant
 * the "send e-mail" permission. A test mail is sent to your own address.
 */
function authorizeMail() {
  var me = Session.getEffectiveUser().getEmail();
  MailApp.sendEmail(me, 'HTD ERP - e-mail permission granted', 'Your HTD ERP script can now send e-mail. Remaining daily quota: ' + MailApp.getRemainingDailyQuota());
  Logger.log('Test e-mail sent to ' + me + '. Quota left: ' + MailApp.getRemainingDailyQuota());
}


// ------------------------- Counselling slots -------------------------

/** Google Sheets silently turns "10:00" into a time value; accept text, Date and day-fraction numbers. */
function slotTime_(v, fallback) {
  if (v === null || v === undefined || v === '') return fallback;
  if (v instanceof Date) return Utilities.formatDate(v, slotTz_(), 'HH:mm');
  if (typeof v === 'number') { var mins = Math.round(v * 1440); return slotHHMM_(Math.floor(mins / 60) % 24 * 60 + mins % 60); }
  var m = String(v).trim().match(/^(\d{1,2}):(\d{2})/);
  return m ? slotPad_(Number(m[1])) + ':' + m[2] : fallback;
}

/** One-hour counselling slots. 13:00-14:00 is the lunch break (no booking). Edit Settings > SLOT_TIMES to change (start-end, comma separated, 24h). */
var DEFAULT_SLOT_TIMES = '10:00-11:00,11:00-12:00,12:00-13:00,14:00-15:00,15:00-16:00,16:00-17:00,18:00-19:00,19:00-20:00';

function slotSettings_() {
  var m = getSettingsMap_();
  function num(k, d) { var v = Number(m[k]); return isNaN(v) || !v ? d : v; }
  var list = String(m.SLOT_TIMES || DEFAULT_SLOT_TIMES).split(',').map(function (x) {
    var p = x.split('-');
    var st = slotTime_(p[0], ''), en = slotTime_(p[1], '');
    return st && en ? { start: st, end: en } : null;
  }).filter(Boolean);
  return {
    slots: list,
    lunchStart: slotTime_(m.SLOT_LUNCH_START, '13:00'), lunchEnd: slotTime_(m.SLOT_LUNCH_END, '14:00'),
    capacity: num('SLOT_CAPACITY', 2), days: num('SLOT_DAYS', 7),
    lead: m.SLOT_LEAD_MINUTES === undefined || m.SLOT_LEAD_MINUTES === '' || isNaN(Number(m.SLOT_LEAD_MINUTES)) ? 30 : Number(m.SLOT_LEAD_MINUTES)
  };
}

/** Slots are ALWAYS judged in the school's own timezone (Settings: SLOT_TIMEZONE, default Asia/Kolkata), not the script default. */
function slotTz_() { return String(getSettingsMap_().SLOT_TIMEZONE || 'Asia/Kolkata'); }

function slotToMin_(hhmm) { var p = String(hhmm).split(':'); return Number(p[0]) * 60 + Number(p[1] || 0); }
function slotPad_(n) { return (n < 10 ? '0' : '') + n; }
function slotHHMM_(min) { return slotPad_(Math.floor(min / 60)) + ':' + slotPad_(min % 60); }
function slotYmd_(d) { return Utilities.formatDate(d, slotTz_(), 'yyyy-MM-dd'); }

function slotCell_(v, isDate) {
  if (v instanceof Date) return Utilities.formatDate(v, slotTz_(), isDate ? 'yyyy-MM-dd' : 'HH:mm');
  var t = String(v || '');
  if (isDate && t.length > 10 && t.indexOf('T') === 10) return t.slice(0, 10); // ISO fallback
  return t;
}

/** SlotDate / SlotTime must stay plain text (otherwise Sheets turns them into Date values). */
function formatSlotColumns_() {
  var sheet = getSpreadsheet_().getSheetByName('Candidates');
  if (!sheet) return;
  var header = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  ['SlotDate', 'SlotTime'].forEach(function (h) {
    var c = header.indexOf(h);
    if (c >= 0) sheet.getRange(2, c + 1, Math.max(sheet.getMaxRows() - 1, 1), 1).setNumberFormat('@');
  });
}

/** Builds the bookable days for one counsellor, lunch break removed, Sundays closed, past times hidden. */
function buildSlotDays_(cfg, counsellorId, excludeCandidateId) {
  var counts = {};
  readColumns_('Candidates', ['CandidateID', 'CounselledBy', 'SlotDate', 'SlotTime']).forEach(function (c) {
    if (c.CounselledBy === counsellorId && c.SlotDate && c.CandidateID !== excludeCandidateId) {
      var k = slotCell_(c.SlotDate, true) + '|' + slotCell_(c.SlotTime, false);
      counts[k] = (counts[k] || 0) + 1;
    }
  });
  var endOf = {};
  var times = [];
  cfg.slots.forEach(function (sl) {
    var lunch = slotToMin_(sl.start) < slotToMin_(cfg.lunchEnd) && slotToMin_(sl.end) > slotToMin_(cfg.lunchStart);
    if (!lunch) { times.push(sl.start); endOf[sl.start] = sl.end; }
  });
  var now = new Date();
  var tz = slotTz_();
  var nowMin = Number(Utilities.formatDate(now, tz, 'H')) * 60 + Number(Utilities.formatDate(now, tz, 'm'));
  var lead = cfg.lead === undefined ? 30 : cfg.lead;
  var days = [];
  for (var i = 0; days.length < cfg.days && i < cfg.days + 7; i++) {
    var d = new Date(now.getTime() + i * 86400000);
    if (Utilities.formatDate(d, tz, 'u') === '7') continue; // Sunday
    var date = slotYmd_(d);
    // Today: only slots that START after the current time + notice period. Once the day's last slot has passed, today disappears and tomorrow is first.
    var slots = times.filter(function (tm) { return i > 0 || slotToMin_(tm) >= nowMin + lead; }).map(function (tm) {
      var used = counts[date + '|' + tm] || 0;
      // No capacity limit: students may choose any time; 'booked' only tells staff how many are coming.
      return { time: tm, end: endOf[tm], booked: used, available: true };
    });
    if (slots.length) days.push({ date: date, slots: slots });
  }
  return { config: cfg, days: days };
}

function getProgramsWithContacts_() {
  var emps = readAllRows_('Employees');
  var admin = adminContact_();
  return readAllRows_('Programs').map(function (p) {
    var list = programCounsellorList_(p, emps, admin);
    var e = list[0] || null;
    p.CounsellorID = e ? e.EmployeeID : '';
    p.CounsellorName = e ? e.Name : (p.CounsellorName || '');
    p.CounsellorPhone = e ? String(e.Phone || '') : '';
    p.CounsellorEmail = e ? String(e.Email || '') : '';
    p.Counsellors = list.map(function (x) { return { EmployeeID: x.EmployeeID, Name: x.Name, Phone: String(x.Phone || ''), Email: String(x.Email || ''), IsAdmin: x.Role === 'Super Admin' }; });
    return p;
  });
}

function getSlotAvailability_(payload) {
  if (!payload.CandidateID) {
    // Used by the registration form BEFORE the student is registered: availability of the program's counsellor
    var info = resolveProgramCounsellor_(payload.ProgramCode, payload.CounsellorID);
    var pre = buildSlotDays_(slotSettings_(), info.counsellor ? info.counsellor.EmployeeID : '', '');
    pre.counsellorName = info.counsellor ? info.counsellor.Name : '';
    return pre;
  }
  var cand = assertStudentWindow_(payload.CandidateID);
  var res = buildSlotDays_(slotSettings_(), cand.CounselledBy, cand.CandidateID);
  res.counsellorName = cand.CounsellorName || '';
  res.SlotDate = slotCell_(cand.SlotDate, true);
  res.SlotTime = slotCell_(cand.SlotTime, false);
  return res;
}

function bookCounsellingSlot_(payload) {
  // Runs inside handleRequest_'s global lock, so the capacity check below is race-free.
  {
    var cand = assertStudentWindow_(payload.CandidateID);
    if (cand.SlotDate) {
      return { SlotDate: slotCell_(cand.SlotDate, true), SlotTime: slotCell_(cand.SlotTime, false), CounsellorName: cand.CounsellorName };
    }
    var avail = buildSlotDays_(slotSettings_(), cand.CounselledBy, cand.CandidateID);
    var day = avail.days.filter(function (d) { return d.date === payload.SlotDate; })[0];
    var slot = day && day.slots.filter(function (x) { return x.time === payload.SlotTime; })[0];
    if (!slot || !slot.available) throw new Error('That time is no longer offered. Please choose another one.');
    updateObjectRow_('Candidates', 'CandidateID', cand.CandidateID, {
      SlotDate: payload.SlotDate, SlotTime: payload.SlotTime, SlotBookedAt: nowIso_(),
      UpdatedBy: 'Student Self-Registration', UpdatedAt: nowIso_()
    });
    logActivity_(cand.CandidateID, 'Slot Booked', 'Counselling slot ' + payload.SlotDate + ' ' + payload.SlotTime, 'Student Self-Registration', '', '');
    var info = resolveProgramCounsellor_(cand.ProgramCode, cand.CounselledBy);
    var test = readAllRows_('EmployabilityTests').filter(function (t) { return t.CandidateID === cand.CandidateID; })[0] || null;
    // E-mails carry the test score, so when the slot is booked BEFORE the test they are sent when the test is submitted.
    if (test) {
      try { notifyCounsellorBooking_(cand, info.all, test, payload.SlotDate, payload.SlotTime); } catch (e) { Logger.log('Counsellor e-mail failed: ' + e); }
      try { sendStudentBooking_(cand, info.all, test, payload.SlotDate, payload.SlotTime); } catch (e2) { Logger.log('Student e-mail failed: ' + e2); }
    }
    return { SlotDate: payload.SlotDate, SlotTime: payload.SlotTime, CounsellorName: cand.CounsellorName };
  }
}

function slotPretty_(date, time) {
  var pp = String(date).split('-');
  var d = new Date(Number(pp[0]), Number(pp[1]) - 1, Number(pp[2]), 12, 0, 0); // noon avoids any day shift
  var day = Utilities.formatDate(d, Session.getScriptTimeZone(), 'EEE, dd MMM yyyy');
  function ap(hhmm) { var h = Number(hhmm.split(':')[0]), m = hhmm.split(':')[1]; return (((h + 11) % 12) + 1) + ':' + m + ' ' + (h >= 12 ? 'PM' : 'AM'); }
  var end = '';
  slotSettings_().slots.forEach(function (sl) { if (sl.start === time) end = sl.end; });
  if (!end) end = slotHHMM_(slotToMin_(time) + 60);
  return day + ', ' + ap(time) + ' - ' + ap(end);
}

function notifyCounsellorBooking_(cand, counsellor, test, date, time) {
  if (!mailEnabled_('SEND_COUNSELLOR_EMAIL')) return;
  var settings = getSettingsMap_();
  var to = counsellorEmailFor_(counsellor);
  if (!to) return;
  var score = test ? test.Percentage + ' / 100 (' + test.Correct + ' of ' + test.TotalQuestions + ' correct)' : 'Not taken';
  var html = emailLayout_(
    'Candidate waiting for counselling',
    counsellorGreeting_(counsellor) + '<br><br>' +
      '<b>' + htmlEscape_(cand.Name) + '</b> has completed the registration and the free employability test and has booked a counselling slot. ' +
      'Please take the counselling session and finalise the admission.',
    [
      ['Counselling slot', slotPretty_(date, time)],
      ['Candidate ID', cand.CandidateID],
      ['Name', cand.Name],
      ['Mobile / WhatsApp', cand.Mobile + ' / ' + (cand.WhatsAppNo || cand.Mobile)],
      ['Email', cand.Email],
      ['Program', cand.ProgramInterested + (cand.ProgramOther ? ' (' + cand.ProgramOther + ')' : '') + (cand.ProgramCode ? ' [' + cand.ProgramCode + ']' : '')],
      ['Highest qualification', cand.Qualification + (cand.Stream ? ' - ' + cand.Stream : '')],
      ['College', cand.College],
      ['Employability test score', score],
      ['Photo', cand.PhotoURL || 'Pending']
    ],
    'Open candidate in ERP',
    settings.ERP_URL || '',
    'Status: waiting for counselling. Update the follow-up in the ERP after the session.',
    counsellor
  );
  sendMail_({
    to: to,
    subject: 'Counselling ' + slotPretty_(date, time) + ': ' + cand.Name + ' (' + cand.CandidateID + ')' + (test ? ' - score ' + test.Percentage + '%' : ''),
    htmlBody: html,
    name: settings.MAIL_SENDER_NAME || APP_CONFIG.ORGANIZATION_NAME,
    replyTo: cand.Email
  });
}

function sendStudentBooking_(cand, counsellor, test, date, time) {
  if (!mailEnabled_('SEND_STUDENT_EMAIL')) return;
  var settings = getSettingsMap_();
  if (!cand.Email) return;
  var html = emailLayout_(
    'Your counselling slot is confirmed',
    'Dear ' + htmlEscape_(cand.Name) + ',<br><br>Thank you for completing the free employability test. Your counselling session is booked.',
    [
      ['Candidate ID', cand.CandidateID],
      ['Employability score', test ? test.Percentage + ' / 100' : '-'],
      ['Counselling slot', slotPretty_(date, time)],
      ['Program', cand.ProgramInterested]
    ],
    '', '',
    'Please be available on time. If you need to change the slot, call your counsellor on the number above.',
    counsellor
  );
  var opts = { to: cand.Email, subject: 'Counselling confirmed - ' + slotPretty_(date, time) + ' (' + cand.CandidateID + ')', htmlBody: html, name: settings.MAIL_SENDER_NAME || APP_CONFIG.ORGANIZATION_NAME };
  if (settings.MAIL_REPLY_TO) opts.replyTo = settings.MAIL_REPLY_TO;
  sendMail_(opts);
}
