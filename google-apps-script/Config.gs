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
    'BankID', 'CreatedBy', 'CreatedAt', 'UpdatedBy', 'UpdatedAt'
  ],
  Programs: [
    'ProgramCode', 'Name', 'Description', 'Duration', 'Eligibility',
    'AssessmentRequired', 'TrainingDurationMonths', 'Active'
  ],
  Employees: [
    'EmployeeID', 'Name', 'Email', 'Phone', 'Role', 'Active',
    'ApprovalStatus', 'AllowedModules', 'Password', 'ApprovedBy', 'ApprovedAt'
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
    'RecommendedProgram', 'Expectations', 'Remarks', 'FeeDiscussion', 'Outcome', 'CreatedAt'
  ],
  FollowUps: [
    'FollowUpID', 'CandidateID', 'AssignedTo', 'Date', 'Time', 'Type', 'Remarks',
    'Outcome', 'NextDate', 'NextTime', 'Status', 'CreatedAt', 'UpdatedAt'
  ],
  L1Results: [
    'L1ID', 'CandidateID', 'ScheduledAt', 'Interviewer', 'AssessmentType',
    'TechnicalScore', 'CommunicationScore', 'OverallScore', 'Remarks', 'Result', 'DocumentID'
  ],
  L2Results: [
    'L2ID', 'CandidateID', 'ScheduledAt', 'Interviewer', 'Feedback',
    'BankingKnowledge', 'CommunicationScore', 'OverallScore', 'Remarks', 'Result', 'DocumentID'
  ],
  Offers: [
    'OfferID', 'CandidateID', 'OfferDate', 'ProgramCode', 'BankID', 'Designation',
    'Stipend', 'TrainingDuration', 'JoiningDate', 'Status', 'FileID'
  ],
  Payments: [
    'PaymentID', 'CandidateID', 'Amount', 'Date', 'Mode', 'TransactionID',
    'ScreenshotFileID', 'Status', 'VerifiedBy', 'VerifiedAt', 'Remarks'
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
    'MimeType', 'SizeKB', 'UploadedBy', 'UploadedAt'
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
    var headers = SHEET_SCHEMA[name];
    if (sheet.getLastRow() === 0) {
      sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
      sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
      sheet.setFrozenRows(1);
    }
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

  // Seed initial Super Admin account if Employees sheet is empty
  var empSheet = ss.getSheetByName('Employees');
  if (empSheet.getLastRow() <= 1) {
    empSheet.appendRow([
      'EMP-001', 'Super Admin', 'superadmin@disciples.edu', '9845011001',
      'Super Admin', true, 'Approved', '*', 'Admin@123', 'System', nowIso_()
    ]);
  }

  // Ensure root Drive subfolders
  ensureRootDriveFolders_();
  return { success: true, message: 'All 20 tabs and Drive root folders initialized.' };
}

function onOpen() {
  try {
    SpreadsheetApp.getUi()
      .createMenu('HTD ERP')
      .addItem('1. Initialize All 20 Tabs & Drive Folder', 'setupEnvironment')
      .addItem('2. Show Workbook & Drive IDs', 'showSetupIds_')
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

function getSheet_(name) {
  var ss = getSpreadsheet_();
  var sheet = ss.getSheetByName(name);
  if (!sheet) {
    throw new Error('Missing worksheet tab: ' + name + '. Run setupEnvironment() first.');
  }
  return sheet;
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
  ACT: { sheet: 'ActivityLogs', field: 'ActivityID', pad: 4 }
};

function generatePrefixedId_(prefix) {
  var meta = ID_SEQUENCE_MAP[prefix];
  var props = PropertiesService.getScriptProperties();
  var propKey = 'SEQ_' + prefix;
  var maxSeq = Number(props.getProperty(propKey) || 0);
  var padLen = meta ? meta.pad : 3;

  if (meta) {
    var rows = readAllRows_(meta.sheet);
    var pat = new RegExp('^' + prefix + '-(\\d+)$');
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

function readAllRows_(sheetName) {
  var sheet = getSheet_(sheetName);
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
  var rows = readAllRows_(sheetName);
  for (var i = 0; i < rows.length; i++) {
    if (String(rows[i][keyField]) === String(keyValue)) {
      var rowIdx = rows[i]._rowIndex;
      var merged = {};
      headers.forEach(function (h) {
        merged[h] = updates.hasOwnProperty(h) ? updates[h] : rows[i][h];
      });
      var rowArr = headers.map(function (h) {
        return sanitizeCell_(merged[h] !== undefined ? merged[h] : '');
      });
      sheet.getRange(rowIdx, 1, 1, headers.length).setValues([rowArr]);
      return merged;
    }
  }
  return null;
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
  var rows = readAllRows_('Settings');
  var map = {};
  rows.forEach(function (r) {
    map[r.Key] = r.Value;
  });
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
