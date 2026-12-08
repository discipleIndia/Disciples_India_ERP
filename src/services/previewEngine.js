/**
 * previewEngine.js
 * In-memory simulation of the 20-tab Google Spreadsheet + Google Drive + Apps Script backend.
 * Used ONLY when Preview Mode is active (DASH-04). Never persists candidate data in localStorage
 * (SRS Section 2.5 constraint).
 */
import { buildSlotDays, SLOT_DEFAULTS } from '../utils/slots';
import { addMonthsToDate, todayLocal, toLocalDateString } from '../utils/helpers';
import { ROLES } from '../utils/constants';
import {
  DEFAULT_DASHBOARDS,
  DEFAULT_DOMAINS,
  DEFAULT_STREAMS,
  DEFAULT_COLLEGES,
  DEFAULT_FORM_CONFIG,
  buildDefaultPrograms,
} from '../config/seedData';

const nowIso = () => new Date().toISOString();
const dayOffset = (days) => {
  const d = new Date(Date.now() + days * 86400000);
  return toLocalDateString(d);
};

const LEGACY_PROGRAMS = [
      {
        ProgramCode: 'BFSI-HTD',
        Name: 'Banking & Financial Services HTD',
        Description: '4-month intensive banking operations, KYC/AML, retail lending & CRM deployment program.',
        Duration: '4 Months',
        Eligibility: 'Any Graduate (Min 50%)',
        AssessmentRequired: true,
        TrainingDurationMonths: 4,
        Active: true,
      },
      {
        ProgramCode: 'REL-MGR',
        Name: 'Relationship Officer Banking Program',
        Description: 'Customer acquisition, wealth products, digital banking & compliance readiness.',
        Duration: '4 Months',
        Eligibility: 'Graduate / Post-Graduate',
        AssessmentRequired: true,
        TrainingDurationMonths: 4,
        Active: true,
      },
      {
        ProgramCode: 'OPS-FIN',
        Name: 'FinTech & Back-Office Operations',
        Description: 'Payment settlement, reconciliation, trade finance & core banking systems.',
        Duration: '4 Months',
        Eligibility: 'B.Com / BBA / MBA / B.Sc',
        AssessmentRequired: true,
        TrainingDurationMonths: 4,
        Active: true,
      },
];

function createInitialStore() {
  return {
    Programs: [
      ...buildDefaultPrograms(),
    ],
    Dashboards: DEFAULT_DASHBOARDS.map((d) => ({ ...d })),
    MasterLists: [
      ...DEFAULT_COLLEGES.map((v) => ({ ListName: 'Colleges', Value: v, Extra: '' })),
      ...DEFAULT_STREAMS.map((v) => ({ ListName: 'Streams', Value: v, Extra: '' })),
      ...DEFAULT_DOMAINS.map((d) => ({ ListName: 'Domains', Value: d.Value, Extra: d.DashboardCode })),
    ],
    EmployabilityTests: [],
    EmailOutbox: [],
    Employees: [
      { EmployeeID: 'EMP-001', Name: 'Super Admin', Email: 'superadmin@disciples.edu', Phone: '9845011001', Role: ROLES.SUPER_ADMIN, Active: true, ApprovalStatus: 'Approved', AllowedModules: '*', Password: 'Admin@123', ApprovedBy: 'System', ApprovedAt: nowIso() },
    ],
    BankPartners: [],
    Candidates: [],
    Assessments: [],
    Questions: [],
    AssessmentAttempts: [],
    AssessmentAnswers: [],
    Counselling: [],
    FollowUps: [],
    L1Results: [],
    L2Results: [],
    Offers: [],
    Payments: [],
    Joining: [],
    Training: [],
    TrainingMonthlyProgress: [],
    Documents: [],
    ActivityLogs: [],
    Settings: [
      { Key: 'ID_PREFIX', Value: 'HTD', Description: 'Candidate ID prefix (e.g. HTD-2026-0001)' },
      { Key: 'CHECK_DUPLICATE_MOBILE', Value: 'true', Description: 'Warn/prevent duplicate mobile numbers' },
      { Key: 'CHECK_DUPLICATE_EMAIL', Value: 'true', Description: 'Warn/prevent duplicate email addresses' },
      { Key: 'MAX_UPLOAD_SIZE_MB', Value: '5', Description: 'Maximum file upload size in MB' },
      { Key: 'ALLOWED_FILE_TYPES', Value: 'PDF,JPG,PNG', Description: 'Allowed document formats' },
      { Key: 'DEFAULT_TRAINING_MONTHS', Value: '4', Description: 'Default HTD training duration in months' },
      { Key: 'FORM_CONFIG_JSON', Value: '', Description: 'Student registration form definition (edited in Form Builder)' },
    ],
    PreviewFileBlobs: {},
    IdempotencyCache: {},
  };
}

let store = createInitialStore();
let seqCounters = {};

const PREVIEW_ID_MAP = {
  PRG: { list: 'Programs', field: 'ProgramCode', pad: 3 },
  EMP: { list: 'Employees', field: 'EmployeeID', pad: 3 },
  BNK: { list: 'BankPartners', field: 'BankID', pad: 3 },
  ASM: { list: 'Assessments', field: 'AssessmentID', pad: 3 },
  QUE: { list: 'Questions', field: 'QuestionID', pad: 3 },
  ATT: { list: 'AssessmentAttempts', field: 'AttemptID', pad: 3 },
  ANS: { list: 'AssessmentAnswers', field: 'AnswerID', pad: 4 },
  CNS: { list: 'Counselling', field: 'CounsellingID', pad: 3 },
  FUP: { list: 'FollowUps', field: 'FollowUpID', pad: 3 },
  L1:  { list: 'L1Results', field: 'L1ID', pad: 3 },
  L2:  { list: 'L2Results', field: 'L2ID', pad: 3 },
  OFR: { list: 'Offers', field: 'OfferID', pad: 3 },
  PAY: { list: 'Payments', field: 'PaymentID', pad: 3 },
  JON: { list: 'Joining', field: 'JoiningID', pad: 3 },
  TRN: { list: 'Training', field: 'TrainingID', pad: 3 },
  TMP: { list: 'TrainingMonthlyProgress', field: 'ProgressID', pad: 3 },
  DOC: { list: 'Documents', field: 'DocumentID', pad: 3 },
  EMT: { list: 'EmployabilityTests', field: 'TestID', pad: 4 },
  ACT: { list: 'ActivityLogs', field: 'ActivityID', pad: 4 },
};

const genId = (prefix) => {
  const meta = PREVIEW_ID_MAP[prefix];
  let maxSeq = seqCounters[prefix] || 0;
  const padLen = meta ? meta.pad : 3;

  if (meta && Array.isArray(store[meta.list])) {
    const pat = new RegExp(`^${prefix}-(\\d+)$`);
    for (const row of store[meta.list]) {
      const m = String(row[meta.field] || '').match(pat);
      if (m) {
        const n = parseInt(m[1], 10);
        if (!Number.isNaN(n) && n > maxSeq) maxSeq = n;
      }
    }
  }
  const next = maxSeq + 1;
  seqCounters[prefix] = next;
  return `${prefix}-${String(next).padStart(padLen, '0')}`;
};

function getSettingValue(key, fallback) {
  const row = store.Settings.find((s) => s.Key === key);
  return row ? row.Value : fallback;
}

function logActivity(candidateId, activityType, description, updatedBy, previousStatus = '', newStatus = '') {
  store.ActivityLogs.unshift({
    ActivityID: genId('ACT'),
    CandidateID: candidateId || '',
    ActivityType: activityType,
    Description: description,
    UpdatedBy: updatedBy || 'System',
    DateTime: nowIso(),
    PreviousStatus: previousStatus,
    NewStatus: newStatus,
  });
}

function filterCandidatesByRole(rows, actor) {
  if (!actor) return [];
  if ([ROLES.SUPER_ADMIN, ROLES.EMPLOYEE, ROLES.ADMIN_HR, ROLES.FINANCE].includes(actor.role)) return rows;
  if (actor.role === ROLES.COUNSELLOR) {
    return rows.filter((c) => !c.CounselledBy || c.CounselledBy === actor.employeeId || c.CounselledBy === actor.name);
  }
  if (actor.role === ROLES.TRAINER) {
    const assigned = new Set(
      store.Training.filter((t) => t.TrainerID === actor.employeeId || t.TrainerID === actor.name).map((t) => t.CandidateID)
    );
    return rows.filter(
      (c) => assigned.has(c.CandidateID) || ['Assessment', 'L1', 'L2', 'Training'].includes(c.PipelineStage)
    );
  }
  return rows;
}

export function resetPreviewStore() {
  store = createInitialStore();
  seqCounters = {};
}

function reportScope(payload, actor) {
  return filterCandidatesByRole(store.Candidates, actor).filter((c) => {
    if (payload.dashboardCode && c.DashboardCode !== payload.dashboardCode) return false;
    if (payload.fromDate && c.EnquiryDate < payload.fromDate) return false;
    if (payload.toDate && c.EnquiryDate > payload.toDate) return false;
    return true;
  });
}

export async function handlePreviewRequest(action, payload = {}, actor = null) {
  // Simulate light network latency
  await new Promise((r) => setTimeout(r, 120));

  if (payload?.idempotencyKey && store.IdempotencyCache[payload.idempotencyKey]) {
    return store.IdempotencyCache[payload.idempotencyKey];
  }

  const run = () => {
    switch (action) {
      case 'healthCheck':
        return { status: 'preview', timestamp: nowIso() };

      case 'login': {
        if (!payload.email || !payload.password) {
          throw new Error('Email and password are required.');
        }
        const emp = store.Employees.find((e) => String(e.Email || '').toLowerCase() === payload.email.trim().toLowerCase());
        if (!emp) {
          throw new Error('Account not found. Please register for first-time employee access.');
        }
        if ((emp.ApprovalStatus || 'Approved') === 'Pending') {
          throw new Error('Your first-time login is awaiting Super Admin approval.');
        }
        if (emp.ApprovalStatus === 'Rejected') {
          throw new Error('Your access request was rejected by Super Admin.');
        }
        if (!emp.Active) {
          throw new Error('Your employee account is deactivated. Contact Super Admin.');
        }
        if (emp.Password !== payload.password) {
          throw new Error('Invalid email or password.');
        }
        const { Password, ...safeEmp } = emp;
        return safeEmp;
      }

      case 'registerEmployee': {
        if (!payload.Name || !payload.Email || !payload.Phone || !payload.Password) {
          throw new Error('Name, Email, Phone, and Password are required.');
        }
        const dup = store.Employees.find((e) => String(e.Email || '').toLowerCase() === payload.Email.trim().toLowerCase());
        if (dup) {
          throw new Error(`An account with this email already exists (Status: ${dup.ApprovalStatus || 'Approved'}).`);
        }
        const rec = {
          EmployeeID: genId('EMP'),
          Name: payload.Name.trim(),
          Email: payload.Email.trim().toLowerCase(),
          Phone: String(payload.Phone).replace(/\D/g, '').slice(-10),
          Role: payload.Role || ROLES.COUNSELLOR,
          Active: false,
          ApprovalStatus: 'Pending',
          AllowedModules: '',
          AssignedPrograms: Array.isArray(payload.AssignedPrograms) ? payload.AssignedPrograms.join(',') : String(payload.AssignedPrograms || ''),
          Password: payload.Password,
          ApprovedBy: '',
          ApprovedAt: '',
        };
        store.Employees.unshift(rec);
        logActivity('', 'Employee Signup Request', `${rec.Name} (${rec.Email}) requested ${rec.Role} access`, rec.Name, '', 'Pending');
        const { Password, ...safe } = rec;
        return safe;
      }

      case 'getDashboardStats': {
        const candidates = filterCandidatesByRole(store.Candidates, actor);
        const today = todayLocal();
        const sevenDaysAgo = dayOffset(-7);
        const counselled = new Set(store.Counselling.map((r) => r.CandidateID));
        const hasTest = (c) => c.TestScore !== undefined && c.TestScore !== '' && c.TestScore !== null;
        const kpis = {
          totalEnquiries: candidates.length,
          newCandidates: candidates.filter((c) => c.EnquiryDate >= sevenDaysAgo).length,
          testCompleted: candidates.filter(hasTest).length,
          testNotCompleted: candidates.filter((c) => !hasTest(c)).length,
          slotsBooked: candidates.filter((c) => c.SlotDate).length,
          counsellingCompleted: candidates.filter((c) => counselled.has(c.CandidateID)).length,
          counsellingPending: candidates.filter((c) => !counselled.has(c.CandidateID) && c.OverallStatus !== 'Rejected').length,
          followUpsPending: store.FollowUps.filter((f) => ['Pending', 'Rescheduled'].includes(f.Status)).length,
          followUpsCompleted: store.FollowUps.filter((f) => f.Status === 'Completed').length,
          appFeePaid: candidates.filter((c) => c.ApplicationFeeStatus === 'Verified').length,
          appFeePending: candidates.filter((c) => c.ApplicationFeeStatus !== 'Verified' && c.OverallStatus !== 'Rejected').length,
          l1Cleared: store.L1Results.filter((r) => r.Result === 'Selected').length,
          l2Cleared: store.L2Results.filter((r) => r.Result === 'Selected').length,
          offersReleased: store.Offers.filter((o) => ['Released', 'Accepted'].includes(o.Status)).length,
          paymentsPending: store.Payments.filter((p) => p.PaymentType !== 'Application Fee' && ['Pending', 'Submitted', 'Under Verification'].includes(p.Status)).length,
          paymentsVerified: store.Payments.filter((p) => p.PaymentType !== 'Application Fee' && p.Status === 'Verified').length,
          joined: store.Joining.filter((j) => j.Status === 'Joined').length,
          trainingOngoing: candidates.filter((c) => c.TrainingStatus === 'Ongoing').length,
          trainingCompleted: candidates.filter((c) => c.TrainingStatus === 'Completed').length,
        };
        const visits = candidates
          .filter((c) => c.SlotDate === today)
          .sort((a, b) => String(a.SlotTime).localeCompare(String(b.SlotTime)))
          .map((c) => ({ CandidateID: c.CandidateID, Name: c.Name, Mobile: c.Mobile, ProgramInterested: c.ProgramInterested, CounsellorName: c.CounsellorName, SlotTime: c.SlotTime, TestScore: c.TestScore }));
        return {
          kpis,
          today: {
            registered: candidates.filter((c) => c.EnquiryDate === today).length,
            tested: candidates.filter((c) => hasTest(c) && String(c.UpdatedAt || '').slice(0, 10) === today).length,
            upcoming: candidates.filter((c) => c.SlotDate && c.SlotDate > today).length,
            visits,
          },
        };
      }

      case 'checkDuplicateCandidate': {
        const checkMobile = getSettingValue('CHECK_DUPLICATE_MOBILE', 'true') === 'true';
        const checkEmail = getSettingValue('CHECK_DUPLICATE_EMAIL', 'true') === 'true';
        const mobile = String(payload.Mobile || '').replace(/\D/g, '').slice(-10);
        const email = String(payload.Email || '').trim().toLowerCase();
        const matches = store.Candidates.filter((c) => {
          if (payload.CandidateID && c.CandidateID === payload.CandidateID) return false;
          const mHit = checkMobile && mobile && c.Mobile === mobile;
          const eHit = checkEmail && email && String(c.Email || '').toLowerCase() === email;
          return mHit || eHit;
        }).map((c) => ({
          CandidateID: c.CandidateID,
          Name: c.Name,
          Mobile: c.Mobile,
          Email: c.Email,
          matchedBy: c.Mobile === mobile && String(c.Email || '').toLowerCase() === email ? 'Mobile & Email' : c.Mobile === mobile ? 'Mobile' : 'Email',
        }));
        return { hasDuplicate: matches.length > 0, matches };
      }

      case 'getCandidates': {
        const rows = filterCandidatesByRole(store.Candidates, actor).filter((c) => {
          if (payload.search) {
            const q = payload.search.toLowerCase();
            const hay = [c.CandidateID, c.Name, c.Mobile, c.Email, c.College, c.Qualification].join(' ').toLowerCase();
            if (!hay.includes(q)) return false;
          }
          if (payload.programCode && c.ProgramCode !== payload.programCode) return false;
          if (payload.bankId && c.BankID !== payload.bankId) return false;
          if (payload.stage && c.PipelineStage !== payload.stage) return false;
          if (payload.overallStatus && c.OverallStatus !== payload.overallStatus) return false;
          if (payload.trainingStatus && c.TrainingStatus !== payload.trainingStatus) return false;
          if (payload.counsellor && c.CounselledBy !== payload.counsellor) return false;
          if (payload.qualification && !String(c.Qualification).toLowerCase().includes(payload.qualification.toLowerCase())) return false;
          if (payload.enquiryDate && c.EnquiryDate !== payload.enquiryDate) return false;
          return true;
        });
        const sorted = [...rows].sort((a, b) => String(b.CreatedAt).localeCompare(String(a.CreatedAt)));
        const page = Math.max(1, Number(payload.page || 1));
        const pageSize = Math.max(1, Number(payload.pageSize || 25));
        const start = (page - 1) * pageSize;
        return { items: sorted.slice(start, start + pageSize), total: sorted.length, page, pageSize };
      }

      case 'getCandidateById': {
        const candidate = store.Candidates.find((c) => c.CandidateID === payload.candidateId);
        if (!candidate) throw new Error('Candidate not found.');
        return {
          candidate,
          assessments: store.AssessmentAttempts.filter((a) => a.CandidateID === payload.candidateId),
          counselling: store.Counselling.filter((c) => c.CandidateID === payload.candidateId),
          followUps: store.FollowUps.filter((f) => f.CandidateID === payload.candidateId),
          l1Results: store.L1Results.filter((r) => r.CandidateID === payload.candidateId),
          l2Results: store.L2Results.filter((r) => r.CandidateID === payload.candidateId),
          offers: store.Offers.filter((o) => o.CandidateID === payload.candidateId),
          payments: store.Payments.filter((p) => p.CandidateID === payload.candidateId),
          joining: store.Joining.filter((j) => j.CandidateID === payload.candidateId),
          training: store.Training.filter((t) => t.CandidateID === payload.candidateId),
          trainingProgress: store.TrainingMonthlyProgress.filter((p) => p.CandidateID === payload.candidateId),
          documents: store.Documents.filter((d) => d.CandidateID === payload.candidateId),
          activityLogs: store.ActivityLogs.filter((l) => l.CandidateID === payload.candidateId),
        };
      }

      case 'studentRegisterEnquiry': {
        const dup = store.Candidates.filter((c) => c.Mobile === payload.Mobile || String(c.Email || '').toLowerCase() === String(payload.Email).toLowerCase());
        if (dup.length > 0) {
          throw new Error('You have already registered with this mobile number or email. Please contact our counsellor.');
        }
        const prefix = getSettingValue('ID_PREFIX', 'HTD');
        const year = new Date().getFullYear();
        const pattern = `${prefix}-${year}-`;
        const candKey = `CAND_${year}`;
        const maxFromStore = store.Candidates.reduce((max, c) => {
          if (c.CandidateID.startsWith(pattern)) {
            const n = parseInt(c.CandidateID.slice(pattern.length), 10);
            return !Number.isNaN(n) && n > max ? n : max;
          }
          return max;
        }, seqCounters[candKey] || 0);
        const nextCand = maxFromStore + 1;
        seqCounters[candKey] = nextCand;
        const candidateId = `${pattern}${String(nextCand).padStart(4, '0')}`;
        const now = nowIso();
        const prog = store.Programs.find((p) => p.ProgramCode === payload.ProgramCode) || {};
        const counsellor = store.Employees.find((e) => e.EmployeeID === prog.CounsellorID);
        const record = {
          ...payload,
          CandidateID: candidateId,
          DashboardCode: prog.DashboardCode || payload.DashboardCode || '',
          CounselledBy: prog.CounsellorID || '',
          CounsellorName: counsellor?.Name || prog.CounsellorName || '',
          ExtraFields: typeof payload.ExtraFields === 'string' ? payload.ExtraFields : JSON.stringify(payload.ExtraFields || {}),
          PhotoURL: '',
          AadhaarDocURL: '',
          PANDocURL: '',
          MarksDocURL: '',
          TestScore: '',
          AadhaarNo: String(payload.AadhaarNo || payload.AadhaarLast4 || '').replace(/\D/g, '').slice(0, 12),
          PANNumber: String(payload.PANNumber || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10),
          WhatsAppNo: String(payload.WhatsAppNo || payload.Mobile || '').replace(/\D/g, '').slice(-10),
          PipelineStage: 'Enquiry',
          OverallStatus: 'Pending',
          TrainingStatus: 'Not Started',
          DeploymentStatus: 'Not Assigned',
          BankID: '',
          CreatedBy: 'Student Self-Registration',
          CreatedAt: now,
          UpdatedBy: 'Student Self-Registration',
          UpdatedAt: now,
        };
        store.Candidates.unshift(record);
        logActivity(candidateId, 'Enquiry Registered', 'Student completed online enquiry registration', 'Student Self-Registration', '', 'Enquiry');
        return { ...record, CounsellorNotified: true };
      }

      case 'getPublishedAssessmentsForStudent':
        return store.Assessments.filter(
          (a) => a.Published && (!payload.programCode || a.ProgramCode === payload.programCode)
        );

      case 'uploadStudentPhoto':
      case 'uploadStudentDocument': {
        const driveId = genId('DRV');
        store.PreviewFileBlobs[driveId] = {
          fileName: payload.FileName,
          mimeType: payload.MimeType,
          base64Data: payload.Base64Data,
        };
        const doc = {
          DocumentID: genId('DOC'),
          CandidateID: payload.CandidateID,
          Category: ['Candidate Photo', 'Aadhaar Card', 'PAN Card', 'Degree Marks Card', 'Other Document'].includes(payload.Category) ? payload.Category : 'Candidate Photo',
          FileName: payload.FileName,
          DriveFileID: driveId,
          FileURL: `preview://drive/${driveId}`,
          MimeType: payload.MimeType,
          SizeKB: payload.SizeKB || 100,
          UploadedBy: 'Student Self-Registration',
          UploadedAt: nowIso(),
        };
        store.Documents.unshift(doc);
        const urlCol = { 'Candidate Photo': 'PhotoURL', 'Aadhaar Card': 'AadhaarDocURL', 'PAN Card': 'PANDocURL', 'Degree Marks Card': 'MarksDocURL' }[doc.Category];
        const candRow = store.Candidates.find((c) => c.CandidateID === payload.CandidateID);
        if (candRow && urlCol) candRow[urlCol] = doc.FileURL;
        logActivity(payload.CandidateID, 'Document Uploaded', `Student uploaded ${doc.Category}: ${doc.FileName}`, 'Student Self-Registration', '', doc.DocumentID);
        return doc;
      }

      case 'createCandidate': {
        const dup = store.Candidates.filter((c) => c.Mobile === payload.Mobile || String(c.Email || '').toLowerCase() === String(payload.Email).toLowerCase());
        if (dup.length > 0 && !payload.overrideDuplicate) {
          throw new Error('Duplicate mobile or email found. Confirm override or open existing candidate.');
        }
        const prefix = getSettingValue('ID_PREFIX', 'HTD');
        const year = new Date().getFullYear();
        const pattern = `${prefix}-${year}-`;
        const candKey = `CAND_${year}`;
        const maxFromStore = store.Candidates.reduce((max, c) => {
          if (c.CandidateID.startsWith(pattern)) {
            const n = parseInt(c.CandidateID.slice(pattern.length), 10);
            return !Number.isNaN(n) && n > max ? n : max;
          }
          return max;
        }, seqCounters[candKey] || 0);
        const nextCand = maxFromStore + 1;
        seqCounters[candKey] = nextCand;
        const candidateId = `${pattern}${String(nextCand).padStart(4, '0')}`;
        const now = nowIso();
        const record = {
          ...payload,
          CandidateID: candidateId,
          AadhaarNo: String(payload.AadhaarNo || payload.AadhaarLast4 || '').replace(/\D/g, '').slice(0, 12),
          PANNumber: String(payload.PANNumber || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10),
          WhatsAppNo: String(payload.WhatsAppNo || payload.Mobile || '').replace(/\D/g, '').slice(-10),
          PipelineStage: 'Enquiry',
          OverallStatus: 'Pending',
          TrainingStatus: 'Not Started',
          DeploymentStatus: 'Not Assigned',
          BankID: payload.BankID || '',
          CreatedBy: actor?.name || 'System',
          CreatedAt: now,
          UpdatedBy: actor?.name || 'System',
          UpdatedAt: now,
        };
        store.Candidates.unshift(record);
        logActivity(candidateId, 'Enquiry Registered', 'New candidate registered via Enquiry Form', actor?.name, '', 'Enquiry');
        return record;
      }

      case 'updateCandidate': {
        const idx = store.Candidates.findIndex((c) => c.CandidateID === payload.CandidateID);
        if (idx === -1) throw new Error('Candidate not found.');
        const prev = store.Candidates[idx];
        const next = { ...prev, ...payload, UpdatedBy: actor?.name || 'System', UpdatedAt: nowIso() };
        store.Candidates[idx] = next;
        if (payload.PipelineStage && payload.PipelineStage !== prev.PipelineStage) {
          logActivity(prev.CandidateID, 'Stage Updated', 'Pipeline stage updated', actor?.name, prev.PipelineStage, payload.PipelineStage);
        }
        if (payload.OverallStatus && payload.OverallStatus !== prev.OverallStatus) {
          logActivity(prev.CandidateID, 'Status Updated', 'Overall status updated', actor?.name, prev.OverallStatus, payload.OverallStatus);
        }
        return next;
      }

      case 'deleteHistoryRecord': {
        if (actor?.role !== ROLES.SUPER_ADMIN) throw new Error('Only Super Admin can delete history.');
        const map = { CounsellingID: 'Counselling', FollowUpID: 'FollowUps', L1ID: 'L1Results', L2ID: 'L2Results' };
        const field = Object.keys(map).find((k) => payload[k]);
        if (!field) throw new Error('A history record ID is required.');
        const list = store[map[field]];
        const i = list.findIndex((r) => r[field] === payload[field]);
        if (i === -1) throw new Error('Record not found (it may already be deleted).');
        list.splice(i, 1);
        return { deleted: true, id: payload[field] };
      }

      case 'deleteCandidate': {
        if (actor?.role !== ROLES.SUPER_ADMIN) {
          throw new Error('Only Super Admin has permission to delete candidates.');
        }
        const idx = store.Candidates.findIndex((c) => c.CandidateID === payload.CandidateID);
        if (idx === -1) throw new Error('Candidate not found.');
        const [removed] = store.Candidates.splice(idx, 1);
        logActivity(removed.CandidateID, 'Candidate Deleted', `Record deleted by ${actor?.name}`, actor?.name, removed.OverallStatus, 'Deleted');
        return { deleted: true, CandidateID: removed.CandidateID };
      }

      case 'getDashboards':
        return store.Dashboards.map((d) => ({ ...d }));
      case 'saveDashboard': {
        if (actor?.role !== ROLES.SUPER_ADMIN) throw new Error('Only Super Admin can edit dashboards.');
        if (!payload.DashboardCode || !payload.DashboardName) throw new Error('Dashboard code and name are required.');
        const code = String(payload.DashboardCode).trim().toUpperCase();
        const idx = store.Dashboards.findIndex((d) => d.DashboardCode === code);
        const rec = {
          DashboardCode: code,
          DashboardName: payload.DashboardName,
          FullFlow: String(payload.FullFlow) === 'true' || payload.FullFlow === true,
          Active: payload.Active !== false && String(payload.Active) !== 'false',
        };
        if (idx >= 0) store.Dashboards[idx] = rec;
        else store.Dashboards.push(rec);
        return rec;
      }

      case 'archiveOldData':
        return { dryRun: true, days: 365, candidates: 0, rows: {}, archiveUrl: '' };
      case 'getRegistrationStatus':
        return { open: true, limit: 1500, message: '' };
      case 'getFormConfig': {
        const raw = getSettingValue('FORM_CONFIG_JSON', '');
        if (!raw) return null;
        try {
          return JSON.parse(raw);
        } catch {
          return null;
        }
      }
      case 'saveFormConfig': {
        if (actor?.role !== ROLES.SUPER_ADMIN) throw new Error('Only Super Admin can edit the registration form.');
        const cfg = payload.config || DEFAULT_FORM_CONFIG;
        const existing = store.Settings.find((s) => s.Key === 'FORM_CONFIG_JSON');
        if (existing) existing.Value = JSON.stringify(cfg);
        else store.Settings.push({ Key: 'FORM_CONFIG_JSON', Value: JSON.stringify(cfg), Description: 'Student registration form definition' });
        logActivity('', 'Form Updated', `Registration form edited by ${actor?.name}`, actor?.name);
        return cfg;
      }

      case 'getMasterLists': {
        const pickList = (n) => store.MasterLists.filter((m) => m.ListName === n);
        return {
          colleges: pickList('Colleges').map((m) => m.Value),
          streams: pickList('Streams').map((m) => m.Value),
          domains: pickList('Domains').map((m) => ({ DashboardCode: m.Extra, Value: m.Value })),
        };
      }
      case 'saveMasterListItem': {
        if (!['Colleges', 'Streams', 'Domains'].includes(payload.ListName)) throw new Error('Unknown list.');
        const values = (Array.isArray(payload.Values) ? payload.Values : [payload.Value]).map((v) => String(v || '').trim()).filter(Boolean);
        if (!values.length) throw new Error('Value is required.');
        let added = 0;
        values.forEach((v) => {
          const exists = store.MasterLists.some(
            (m) => m.ListName === payload.ListName && m.Value.toLowerCase() === v.toLowerCase() && (m.Extra || '') === (payload.Extra || '')
          );
          if (!exists) {
            store.MasterLists.push({ ListName: payload.ListName, Value: v, Extra: payload.Extra || '' });
            added += 1;
          }
        });
        return { added, skipped: values.length - added };
      }
      case 'deleteMasterListItem': {
        if (actor?.role !== ROLES.SUPER_ADMIN) throw new Error('Only Super Admin can delete list items.');
        store.MasterLists = store.MasterLists.filter(
          (m) => !(m.ListName === payload.ListName && m.Value === payload.Value && (m.Extra || '') === (payload.Extra || ''))
        );
        return { deleted: true };
      }

      case 'submitEmployabilityTest': {
        const cand = store.Candidates.find((c) => c.CandidateID === payload.CandidateID);
        if (!cand) throw new Error('Candidate not found.');
        const r = payload.Results || {};
        const rec = {
          TestID: genId('EMT'),
          CandidateID: cand.CandidateID,
          DashboardCode: cand.DashboardCode || payload.DashboardCode || '',
          ProgramCode: cand.ProgramCode || '',
          StartedAt: payload.StartedAt || nowIso(),
          SubmittedAt: nowIso(),
          TotalQuestions: Number(r.total || 0),
          Attempted: Number(r.attempted || 0),
          Correct: Number(r.correct || 0),
          Percentage: Number(r.percentage || 0),
          Communication: r.bySection?.communication?.correct ?? '',
          GeneralAwareness: r.bySection?.awareness?.correct ?? '',
          InterviewSkills: r.bySection?.interview?.correct ?? '',
          Aptitude: r.bySection?.aptitude?.correct ?? '',
          QuestionSource: payload.Source || '',
        };
        store.EmployabilityTests.unshift(rec);
        cand.TestScore = rec.Percentage;
        if (cand.PipelineStage === 'Enquiry') cand.PipelineStage = 'Assessment';
        logActivity(cand.CandidateID, 'Employability Test', `Free employability test completed: ${rec.Percentage}%`, 'Student Self-Registration', 'Enquiry', 'Assessment');
        if (cand.SlotDate) {
          const cs = store.Employees.find((e) => e.EmployeeID === cand.CounselledBy);
          store.EmailOutbox.push({ To: cs?.Email || '', Subject: `Counselling ${cand.SlotDate} ${cand.SlotTime}: ${cand.Name} (${cand.CandidateID}) - score ${rec.Percentage}%`, At: nowIso() });
        }
        return rec;
      }
      case 'getResultsReport': {
        const tests = {};
        store.EmployabilityTests.forEach((t) => { tests[t.CandidateID] = t; });
        return store.Candidates.map((c) => {
          const t = tests[c.CandidateID];
          return {
            CandidateID: c.CandidateID, EnquiryDate: c.EnquiryDate, Name: c.Name, Mobile: c.Mobile, Email: c.Email, College: c.College,
            Dashboard: c.DashboardCode, Program: c.ProgramInterested, ProgramCode: c.ProgramCode, Counsellor: c.CounsellorName,
            CounsellingSlot: c.SlotDate ? `${c.SlotDate} ${c.SlotTime}` : '', Status: c.OverallStatus,
            TestTaken: t ? 'Yes' : 'No', ScorePercent: t ? Number(t.Percentage) : '', Communication: t?.Communication ?? '',
            GeneralAwareness: t?.GeneralAwareness ?? '', InterviewSkills: t?.InterviewSkills ?? '', Aptitude: t?.Aptitude ?? '',
          };
        });
      }
      case 'getEmployabilityTests':
        return store.EmployabilityTests.filter((t) => !payload.candidateId || t.CandidateID === payload.candidateId);

      case 'getSlotAvailability': {
        if (!payload.CandidateID) {
          const pr = store.Programs.find((x) => x.ProgramCode === payload.ProgramCode) || {};
          const booked0 = store.Candidates.filter((c) => c.CounselledBy === pr.CounsellorID && c.SlotDate).map((c) => ({ date: c.SlotDate, time: c.SlotTime }));
          const emp = store.Employees.find((x) => x.EmployeeID === pr.CounsellorID);
          return { ...buildSlotDays({}, booked0, new Date()), counsellorName: emp?.Name || '' };
        }
        const cand = store.Candidates.find((c) => c.CandidateID === payload.CandidateID);
        if (!cand) throw new Error('Candidate not found.');
        const booked = store.Candidates.filter((c) => c.CounselledBy === cand.CounselledBy && c.SlotDate && c.CandidateID !== cand.CandidateID).map((c) => ({ date: c.SlotDate, time: c.SlotTime }));
        const res = buildSlotDays({}, booked, new Date());
        return { ...res, counsellorName: cand.CounsellorName || '', SlotDate: cand.SlotDate || '', SlotTime: cand.SlotTime || '' };
      }
      case 'bookCounsellingSlot': {
        const cand = store.Candidates.find((c) => c.CandidateID === payload.CandidateID);
        if (!cand) throw new Error('Candidate not found.');
        if (cand.SlotDate) return { SlotDate: cand.SlotDate, SlotTime: cand.SlotTime, CounsellorName: cand.CounsellorName };
        const booked = store.Candidates.filter((c) => c.CounselledBy === cand.CounselledBy && c.SlotDate).map((c) => ({ date: c.SlotDate, time: c.SlotTime }));
        const day = buildSlotDays({}, booked, new Date()).days.find((d) => d.date === payload.SlotDate);
        const slot = day?.slots.find((x) => x.time === payload.SlotTime);
        if (!slot || !slot.available) throw new Error('That slot is no longer available. Please choose another one.');
        cand.SlotDate = payload.SlotDate;
        cand.SlotTime = payload.SlotTime;
        cand.SlotBookedAt = nowIso();
        const counsellor = store.Employees.find((e) => e.EmployeeID === cand.CounselledBy);
        if (cand.TestScore !== '' && cand.TestScore !== undefined) {
          store.EmailOutbox.push({
            To: counsellor?.Email || getSettingValue('DEFAULT_COUNSELLOR_EMAIL', ''),
            Subject: `Counselling booked: ${cand.Name} (${cand.CandidateID}) - ${cand.SlotDate} ${cand.SlotTime} - score ${cand.TestScore}%`,
            At: nowIso(),
          });
        }
        logActivity(cand.CandidateID, 'Slot Booked', `Counselling slot ${cand.SlotDate} ${cand.SlotTime}`, 'Student Self-Registration', '', '');
        return { SlotDate: cand.SlotDate, SlotTime: cand.SlotTime, CounsellorName: cand.CounsellorName };
      }

      case 'updateMyProfile': {
        const emp = store.Employees.find((e) => e.EmployeeID === actor?.employeeId);
        if (!emp) throw new Error('Account not found.');
        emp.Name = String(payload.Name || '').trim() || emp.Name;
        emp.Phone = String(payload.Phone || '').replace(/\D/g, '').slice(-10);
        return { EmployeeID: emp.EmployeeID, Name: emp.Name, Phone: emp.Phone, Email: emp.Email };
      }

      case 'getPrograms':
        return store.Programs.map((pr) => {
          const admin = store.Employees.find((x) => x.Role === ROLES.SUPER_ADMIN);
          const found = store.Employees.find((x) => x.EmployeeID === pr.CounsellorID);
          const e = found || admin; // no counsellor / staff for the program -> admin
          return { ...pr, CounsellorName: e?.Name || pr.CounsellorName || '', CounsellorPhone: e?.Phone || '', CounsellorEmail: e?.Email || '' };
        });
      case 'assignDashboardCounsellor': {
        const ids = payload.CounsellorIDs || (payload.CounsellorID ? [payload.CounsellorID] : []);
        const emp = store.Employees.find((e) => e.EmployeeID === ids[0]);
        let n = 0;
        store.Programs.forEach((pr) => {
          if (pr.DashboardCode === payload.DashboardCode && (payload.overwrite !== false || !pr.CounsellorID)) {
            pr.CounsellorID = emp?.EmployeeID || '';
            pr.CounsellorName = emp?.Name || '';
            pr.CounsellorIDs = ids.join(',');
            n += 1;
          }
        });
        return { updated: n };
      }
      case 'saveProgram': {
        const code = payload.ProgramCode ? String(payload.ProgramCode).trim() : genId('PRG');
        const rec = { ...payload, ProgramCode: code };
        const idx = store.Programs.findIndex((p) => p.ProgramCode === code);
        if (idx >= 0) {
          store.Programs[idx] = { ...store.Programs[idx], ...rec };
          return store.Programs[idx];
        }
        store.Programs.push(rec);
        return rec;
      }
      case 'deleteProgram': {
        if (actor?.role !== ROLES.SUPER_ADMIN) {
          throw new Error('Only Super Admin can delete programs.');
        }
        store.Programs = store.Programs.filter((p) => p.ProgramCode !== payload.ProgramCode);
        return { deleted: true, ProgramCode: payload.ProgramCode };
      }

      case 'getBankPartners':
        return [...store.BankPartners];
      case 'saveBankPartner': {
        const id = payload.BankID || genId('BNK');
        const idx = store.BankPartners.findIndex((b) => b.BankID === id);
        const rec = { ...payload, BankID: id };
        if (idx >= 0) store.BankPartners[idx] = rec;
        else store.BankPartners.push(rec);
        return rec;
      }

      case 'getEmployees':
        return store.Employees.map(({ Password, ...rest }) => rest);
      case 'saveEmployee': {
        const id = payload.EmployeeID || genId('EMP');
        const idx = store.Employees.findIndex((e) => e.EmployeeID === id);
        const existing = idx >= 0 ? store.Employees[idx] : null;
        const allowedStr = Array.isArray(payload.AllowedModules)
          ? payload.AllowedModules.join(',')
          : payload.AllowedModules !== undefined
          ? payload.AllowedModules
          : existing?.AllowedModules || '';
        const rec = {
          ...existing,
          ...payload,
          EmployeeID: id,
          AllowedModules: allowedStr,
          ApprovalStatus: payload.ApprovalStatus || existing?.ApprovalStatus || 'Approved',
          Password: payload.Password ? payload.Password : existing?.Password || 'Welcome@123',
        };
        if (idx >= 0) store.Employees[idx] = rec;
        else store.Employees.unshift(rec);
        const { Password, ...safe } = rec;
        return safe;
      }
      case 'approveEmployee': {
        if (actor?.role !== ROLES.SUPER_ADMIN) {
          throw new Error('Only Super Admin can approve employee logins.');
        }
        const idx = store.Employees.findIndex((e) => e.EmployeeID === payload.EmployeeID);
        if (idx === -1) throw new Error('Employee not found.');
        const approved = payload.ApprovalStatus === 'Approved';
        const allowedStr = Array.isArray(payload.AllowedModules)
          ? payload.AllowedModules.join(',')
          : payload.AllowedModules ?? store.Employees[idx].AllowedModules;
        store.Employees[idx] = {
          ...store.Employees[idx],
          ApprovalStatus: payload.ApprovalStatus,
          Active: approved,
          Role: payload.Role || store.Employees[idx].Role,
          AllowedModules: allowedStr,
          ApprovedBy: actor.name,
          ApprovedAt: nowIso(),
        };
        logActivity('', 'Employee Approval', `${store.Employees[idx].Name} ${payload.ApprovalStatus} by ${actor.name}`, actor.name, 'Pending', payload.ApprovalStatus);
        const { Password, ...safe } = store.Employees[idx];
        return safe;
      }

      case 'getAssessments':
        return store.Assessments.filter((a) => (!payload.programCode || a.ProgramCode === payload.programCode));
      case 'createAssessment': {
        const rec = {
          AssessmentID: genId('ASM'),
          ...payload,
          TotalMarks: Number(payload.TotalMarks || 0),
          CreatedBy: actor?.name || 'System',
          CreatedAt: nowIso(),
        };
        store.Assessments.push(rec);
        return rec;
      }
      case 'updateAssessment': {
        const idx = store.Assessments.findIndex((a) => a.AssessmentID === payload.AssessmentID);
        if (idx === -1) throw new Error('Assessment not found.');
        store.Assessments[idx] = { ...store.Assessments[idx], ...payload };
        return store.Assessments[idx];
      }

      case 'getQuestions': {
        let rows = store.Questions.filter((q) => (!payload.assessmentId || q.AssessmentID === payload.assessmentId));
        if (payload.forCandidate || actor?.role === 'Candidate') {
          rows = rows
            .filter((q) => q.Active !== false)
            .map(({ CorrectAnswer, ...rest }) => rest);
        }
        return rows;
      }
      case 'saveQuestion': {
        const id = payload.QuestionID || genId('QUE');
        const idx = store.Questions.findIndex((q) => q.QuestionID === id);
        const rec = { ...payload, QuestionID: id, Marks: Number(payload.Marks || 1) };
        if (idx >= 0) store.Questions[idx] = rec;
        else store.Questions.push(rec);
        const asm = store.Assessments.find((a) => a.AssessmentID === rec.AssessmentID);
        if (asm) {
          asm.TotalMarks = store.Questions.filter((q) => q.AssessmentID === asm.AssessmentID && q.Active !== false).reduce((s, q) => s + Number(q.Marks || 0), 0);
        }
        return rec;
      }
      case 'bulkUploadQuestions': {
        const rows = payload.rows || [];
        const errors = [];
        let savedCount = 0;
        rows.forEach((r, idx) => {
          if (!r.Question || !r.QuestionType) {
            errors.push({ row: idx + 1, error: 'Missing Question or QuestionType' });
            return;
          }
          store.Questions.push({
            ...r,
            QuestionID: genId('QUE'),
            AssessmentID: payload.AssessmentID,
            ProgramCode: payload.ProgramCode,
            AssessmentType: payload.AssessmentType,
            Active: true,
          });
          savedCount++;
        });
        const asm = store.Assessments.find((a) => a.AssessmentID === payload.AssessmentID);
        if (asm) {
          asm.TotalMarks = store.Questions.filter((q) => q.AssessmentID === asm.AssessmentID && q.Active !== false).reduce((s, q) => s + Number(q.Marks || 0), 0);
        }
        return { savedCount, errors };
      }
      case 'deleteQuestion': {
        if (actor?.role !== ROLES.SUPER_ADMIN) {
          throw new Error('Only Super Admin has permission to delete questions.');
        }
        const q = store.Questions.find((x) => x.QuestionID === payload.QuestionID);
        store.Questions = store.Questions.filter((x) => x.QuestionID !== payload.QuestionID);
        if (q) {
          const asm = store.Assessments.find((a) => a.AssessmentID === q.AssessmentID);
          if (asm) {
            asm.TotalMarks = store.Questions.filter((x) => x.AssessmentID === asm.AssessmentID && x.Active !== false).reduce((s, x) => s + Number(x.Marks || 0), 0);
          }
        }
        return { deleted: true };
      }
      case 'submitAssessment': {
        const asm = store.Assessments.find((a) => a.AssessmentID === payload.AssessmentID);
        if (!asm) throw new Error('Assessment not found.');
        const questions = store.Questions.filter((q) => q.AssessmentID === asm.AssessmentID && q.Active !== false);
        const attemptId = genId('ATT');
        let totalMarks = 0;
        let obtainedMarks = 0;
        let attempted = 0;
        let correct = 0;
        let incorrect = 0;
        let unanswered = 0;
        let hasShort = false;

        questions.forEach((q) => {
          const marks = Number(q.Marks || 1);
          totalMarks += marks;
          const ans = payload.answers?.[q.QuestionID];
          const hasAns = ans !== undefined && ans !== null && String(ans).trim() !== '';
          if (hasAns) attempted++;
          else unanswered++;

          let isCorrect = false;
          let awarded = 0;
          let evalBy = 'Auto';

          if (q.QuestionType === 'Short Answer') {
            hasShort = true;
            evalBy = 'Pending Manual';
          } else if (hasAns) {
            if (String(ans).trim().toLowerCase() === String(q.CorrectAnswer).trim().toLowerCase()) {
              isCorrect = true;
              awarded = marks;
              obtainedMarks += marks;
              correct++;
            } else {
              incorrect++;
            }
          }

          store.AssessmentAnswers.push({
            AnswerID: genId('ANS'),
            AttemptID: attemptId,
            QuestionID: q.QuestionID,
            Answer: hasAns ? String(ans) : '',
            IsCorrect: q.QuestionType === 'Short Answer' ? 'Pending' : isCorrect,
            MarksAwarded: awarded,
            EvaluatedBy: evalBy,
          });
        });

        const percentage = totalMarks > 0 ? Math.round((obtainedMarks / totalMarks) * 10000) / 100 : 0;
        const result = hasShort ? 'Pending' : percentage >= Number(asm.PassPercent || 60) ? 'Pass' : 'Fail';
        const attempt = {
          AttemptID: attemptId,
          CandidateID: payload.CandidateID,
          AssessmentID: asm.AssessmentID,
          StartedAt: payload.StartedAt || nowIso(),
          SubmittedAt: nowIso(),
          TotalQuestions: questions.length,
          Attempted: attempted,
          Correct: correct,
          Incorrect: incorrect,
          Unanswered: unanswered,
          TotalMarks: totalMarks,
          ObtainedMarks: obtainedMarks,
          Percentage: percentage,
          Result: result,
          EvaluatedBy: hasShort ? 'Pending' : 'Auto-System',
          EvalStatus: hasShort ? 'Pending Evaluation' : 'Evaluated',
        };
        store.AssessmentAttempts.unshift(attempt);
        const cand = store.Candidates.find((c) => c.CandidateID === payload.CandidateID);
        if (cand) {
          cand.PipelineStage = 'Assessment';
          cand.UpdatedAt = nowIso();
        }
        logActivity(payload.CandidateID, 'Assessment Submitted', `Completed ${asm.Title} (${percentage}% - ${result})`, actor?.name || 'Candidate', '', result);
        return attempt;
      }
      case 'saveAssessmentResult': {
        const attempt = store.AssessmentAttempts.find((a) => a.AttemptID === payload.AttemptID);
        if (!attempt) throw new Error('Attempt not found.');
        const asm = store.Assessments.find((a) => a.AssessmentID === attempt.AssessmentID);
        const answers = store.AssessmentAnswers.filter((a) => a.AttemptID === attempt.AttemptID);
        let totalObtained = 0;
        answers.forEach((ans) => {
          if (payload.answerGrades && Object.prototype.hasOwnProperty.call(payload.answerGrades, ans.AnswerID)) {
            ans.MarksAwarded = Number(payload.answerGrades[ans.AnswerID] || 0);
            ans.IsCorrect = ans.MarksAwarded > 0;
            ans.EvaluatedBy = actor?.name;
          }
          totalObtained += Number(ans.MarksAwarded || 0);
        });
        attempt.ObtainedMarks = totalObtained;
        attempt.Percentage = attempt.TotalMarks > 0 ? Math.round((totalObtained / attempt.TotalMarks) * 10000) / 100 : 0;
        attempt.Result = attempt.Percentage >= Number(asm?.PassPercent || 60) ? 'Pass' : 'Fail';
        attempt.EvaluatedBy = actor?.name;
        attempt.EvalStatus = 'Evaluated';
        logActivity(attempt.CandidateID, 'Assessment Evaluated', `Manual evaluation completed: ${attempt.Percentage}% (${attempt.Result})`, actor?.name, 'Pending', attempt.Result);
        return attempt;
      }
      case 'getAssessmentAttempts': {
        if (payload.attemptId) {
          return {
            attempt: store.AssessmentAttempts.find((a) => a.AttemptID === payload.attemptId) || null,
            answers: store.AssessmentAnswers.filter((x) => x.AttemptID === payload.attemptId),
          };
        }
        return store.AssessmentAttempts.filter((a) => (!payload.candidateId || a.CandidateID === payload.candidateId));
      }

      case 'getCounselling': {
        let rows = store.Counselling;
        if (payload.candidateId) rows = rows.filter((r) => r.CandidateID === payload.candidateId);
        if (actor?.role === ROLES.COUNSELLOR) {
          rows = rows.filter((r) => r.CounsellorID === actor.employeeId || r.CounsellorID === actor.name);
        }
        return rows;
      }
      case 'createCounselling': {
        const rec = {
          CounsellingID: genId('CNS'),
          ...payload,
          CounsellorID: payload.CounsellorID || actor?.employeeId || actor?.name,
          CreatedAt: nowIso(),
        };
        store.Counselling.unshift(rec);
        const cand = store.Candidates.find((c) => c.CandidateID === payload.CandidateID);
        if (cand) {
          const prevStage = cand.PipelineStage;
          cand.CounselledBy = rec.CounsellorID;
          cand.ProgramSuggested = rec.RecommendedProgram || cand.ProgramSuggested;
          cand.PipelineStage = rec.Outcome === 'Follow-up Required' ? 'Follow-up' : 'Counselling';
          if (['Not Interested', 'Rejected'].includes(rec.Outcome)) cand.OverallStatus = 'Rejected';
          cand.UpdatedAt = nowIso();
          logActivity(cand.CandidateID, 'Counselling Recorded', `Outcome: ${rec.Outcome}`, actor?.name, prevStage, cand.PipelineStage);
        }
        return rec;
      }

      case 'getFollowUps': {
        const today = todayLocal();
        let rows = store.FollowUps;
        if (payload.candidateId) rows = rows.filter((r) => r.CandidateID === payload.candidateId);
        if (actor?.role === ROLES.COUNSELLOR || actor?.role === ROLES.TRAINER) {
          rows = rows.filter((r) => !r.AssignedTo || r.AssignedTo === actor.employeeId || r.AssignedTo === actor.name);
        }
        return rows.map((r) => ({ ...r, IsOverdue: r.Status === 'Pending' && r.Date < today }));
      }
      case 'createFollowUp': {
        const now = nowIso();
        const rec = {
          FollowUpID: genId('FUP'),
          ...payload,
          AssignedTo: payload.AssignedTo || actor?.employeeId || actor?.name,
          Status: payload.Status || 'Pending',
          CreatedAt: now,
          UpdatedAt: now,
        };
        store.FollowUps.unshift(rec);
        const cand = store.Candidates.find((c) => c.CandidateID === payload.CandidateID);
        if (cand) cand.PipelineStage = 'Follow-up';
        logActivity(payload.CandidateID, 'Follow-up Scheduled', `${rec.Type} on ${rec.Date} ${rec.Time}`, actor?.name, '', rec.Status);
        return rec;
      }
      case 'updateFollowUp': {
        const idx = store.FollowUps.findIndex((f) => f.FollowUpID === payload.FollowUpID);
        if (idx === -1) throw new Error('Follow-up not found.');
        const prev = store.FollowUps[idx];
        const next = { ...prev, ...payload, UpdatedAt: nowIso() };
        store.FollowUps[idx] = next;
        logActivity(prev.CandidateID, 'Follow-up Updated', `Status changed to ${next.Status}`, actor?.name, prev.Status, next.Status);
        if (payload.createNext && payload.NextDate) {
          store.FollowUps.unshift({
            FollowUpID: genId('FUP'),
            CandidateID: prev.CandidateID,
            AssignedTo: prev.AssignedTo,
            Date: payload.NextDate,
            Time: payload.NextTime || '10:00',
            Type: prev.Type,
            Remarks: `Follow-up continuation from ${prev.FollowUpID}`,
            Outcome: '',
            NextDate: '',
            NextTime: '',
            Status: 'Pending',
            CreatedAt: nowIso(),
            UpdatedAt: nowIso(),
          });
        }
        return next;
      }

      case 'getL1L2Results':
        return {
          l1: payload.candidateId ? store.L1Results.filter((r) => r.CandidateID === payload.candidateId) : store.L1Results,
          l2: payload.candidateId ? store.L2Results.filter((r) => r.CandidateID === payload.candidateId) : store.L2Results,
        };
      case 'saveL1Result':
      case 'saveL2Result': {
        const round = action === 'saveL1Result' ? 'L1' : 'L2';
        if (!payload.CandidateID) throw new Error('CandidateID is required.');
        const emp = store.Employees.find((e) => e.EmployeeID === payload.InterviewerID);
        const rec = {
          [round === 'L1' ? 'L1ID' : 'L2ID']: genId(round),
          CandidateID: payload.CandidateID,
          ScheduledAt: payload.ScheduledAt || new Date().toISOString(),
          Interviewer: emp?.Name || payload.Interviewer || actor?.name || '',
          InterviewerID: emp?.EmployeeID || '',
          Remarks: payload.Remarks || '',
          Result: payload.Result || 'On Hold',
          DocumentID: payload.DocumentID || '',
          RecordedBy: actor?.name || '',
          RecordedAt: new Date().toISOString(),
        };
        (round === 'L1' ? store.L1Results : store.L2Results).unshift(rec);
        const cand = store.Candidates.find((c) => c.CandidateID === payload.CandidateID);
        if (cand) {
          const prev = cand.PipelineStage;
          cand.PipelineStage = rec.Result === 'Selected' ? (round === 'L1' ? 'L2' : 'Offer') : round;
          logActivity(cand.CandidateID, `${round} Assessment`, `${round} result: ${rec.Result} (interviewer: ${rec.Interviewer})`, actor?.name, prev, cand.PipelineStage);
        }
        return rec;
      }

      case 'getOffers':
        return payload.candidateId ? store.Offers.filter((o) => o.CandidateID === payload.candidateId) : store.Offers;
      case 'saveOffer': {
        const id = payload.OfferID || genId('OFR');
        const idx = store.Offers.findIndex((o) => o.OfferID === id);
        const rec = { ...payload, OfferID: id };
        if (idx >= 0) {
          const prev = store.Offers[idx];
          store.Offers[idx] = rec;
          logActivity(rec.CandidateID, 'Offer Updated', `Offer ${id} marked ${rec.Status}`, actor?.name, prev.Status, rec.Status);
        } else {
          store.Offers.unshift(rec);
          logActivity(rec.CandidateID, 'Offer Created', `Offer ${id} created (${rec.Status})`, actor?.name, '', rec.Status);
        }
        const cand = store.Candidates.find((c) => c.CandidateID === rec.CandidateID);
        if (cand && ['Released', 'Accepted'].includes(rec.Status)) {
          cand.PipelineStage = rec.Status === 'Accepted' ? 'Payment' : 'Offer';
          if (rec.BankID) cand.BankID = rec.BankID;
        }
        return rec;
      }

      case 'getPayments': {
        let rows = payload.candidateId ? store.Payments.filter((p) => p.CandidateID === payload.candidateId) : store.Payments;
        if (payload.paymentType) rows = rows.filter((p) => (p.PaymentType || 'Program Fee') === payload.paymentType);
        return rows;
      }
      case 'savePayment': {
        const initialStatus = payload.ScreenshotFileID ? 'Submitted' : 'Pending';
        const rec = {
          PaymentID: genId('PAY'),
          ...payload,
          PaymentType: payload.PaymentType || 'Program Fee',
          Amount: Number(payload.Amount),
          Status: ['Pending', 'Submitted', 'Under Verification'].includes(payload.Status) ? payload.Status : initialStatus,
          VerifiedBy: '',
          VerifiedAt: '',
        };
        store.Payments.unshift(rec);
        const cand = store.Candidates.find((c) => c.CandidateID === rec.CandidateID);
        if (cand && rec.PaymentType !== 'Application Fee') cand.PipelineStage = 'Payment';
        if (cand && rec.PaymentType === 'Application Fee') cand.ApplicationFeeStatus = rec.Status;
        logActivity(rec.CandidateID, 'Payment Recorded', `Payment ${rec.PaymentID} (₹${rec.Amount}) submitted`, actor?.name, '', rec.Status);
        return rec;
      }
      case 'verifyPayment': {
        if (![ROLES.FINANCE, ROLES.SUPER_ADMIN].includes(actor?.role)) {
          throw new Error('Only Finance Employee or Super Admin may verify payments.');
        }
        const p = store.Payments.find((x) => x.PaymentID === payload.PaymentID);
        if (!p) throw new Error('Payment not found.');
        const prev = p.Status;
        p.Status = payload.Status;
        p.VerifiedBy = actor.name;
        p.VerifiedAt = nowIso();
        if (payload.Remarks !== undefined) p.Remarks = payload.Remarks;
        {
          const cand = store.Candidates.find((c) => c.CandidateID === p.CandidateID);
          if (cand && p.PaymentType === 'Application Fee') {
            cand.ApplicationFeeStatus = p.Status;
            if (p.Status === 'Verified' && ['Enquiry', 'Assessment'].includes(cand.PipelineStage)) cand.PipelineStage = 'Counselling';
          } else if (cand && p.Status === 'Verified') {
            cand.PipelineStage = 'Joining';
          }
        }
        logActivity(p.CandidateID, 'Payment Verification', `Payment ${p.PaymentID} marked ${p.Status} by ${actor.name}`, actor.name, prev, p.Status);
        return p;
      }

      case 'getJoining':
        return payload.candidateId ? store.Joining.filter((j) => j.CandidateID === payload.candidateId) : store.Joining;
      case 'updateJoining': {
        const idx = store.Joining.findIndex((j) => j.CandidateID === payload.CandidateID);
        const rec = { JoiningID: idx >= 0 ? store.Joining[idx].JoiningID : genId('JON'), ...payload };
        if (idx >= 0) store.Joining[idx] = rec;
        else store.Joining.unshift(rec);
        const cand = store.Candidates.find((c) => c.CandidateID === rec.CandidateID);
        if (cand) {
          if (rec.BankID) cand.BankID = rec.BankID;
          if (rec.Status === 'Joined') {
            cand.PipelineStage = 'Training';
            cand.OverallStatus = 'Ongoing';
          }
        }
        logActivity(rec.CandidateID, 'Joining', `Joining status updated to ${rec.Status}`, actor?.name, '', rec.Status);
        return rec;
      }

      case 'getTraining':
        return {
          training: payload.candidateId ? store.Training.filter((t) => t.CandidateID === payload.candidateId) : store.Training,
          monthlyProgress: payload.candidateId ? store.TrainingMonthlyProgress.filter((p) => p.CandidateID === payload.candidateId) : store.TrainingMonthlyProgress,
        };
      case 'saveTrainingRecord': {
        const prog = store.Programs.find((p) => p.ProgramCode === payload.ProgramCode);
        const months = prog ? Number(prog.TrainingDurationMonths || 4) : 4;
        const expected = payload.ExpectedCompletion || addMonthsToDate(payload.StartDate, months);
        const idx = store.Training.findIndex((t) => t.CandidateID === payload.CandidateID);
        const existing = idx >= 0 ? store.Training[idx] : null;
        let status = payload.Status || 'Ongoing';
        if (status === 'Completed' && (!existing || existing.Status !== 'Completed')) {
          status = 'Ongoing';
        }
        const rec = {
          TrainingID: existing ? existing.TrainingID : genId('TRN'),
          ...payload,
          ExpectedCompletion: expected,
          ActualCompletion: existing ? existing.ActualCompletion : '',
          ConfirmedBy: existing ? existing.ConfirmedBy : '',
          Status: status,
        };
        if (idx >= 0) store.Training[idx] = rec;
        else store.Training.unshift(rec);
        const cand = store.Candidates.find((c) => c.CandidateID === payload.CandidateID);
        if (cand) {
          cand.PipelineStage = 'Training';
          cand.TrainingStatus = rec.Status;
        }
        logActivity(payload.CandidateID, 'Training Updated', `Training record saved (Start: ${rec.StartDate})`, actor?.name, existing?.Status || '', rec.Status);
        return rec;
      }
      case 'saveTrainingProgress': {
        const idx = store.TrainingMonthlyProgress.findIndex(
          (p) => p.CandidateID === payload.CandidateID && Number(p.MonthNo) === Number(payload.MonthNo)
        );
        const rec = {
          ProgressID: idx >= 0 ? store.TrainingMonthlyProgress[idx].ProgressID : genId('TMP'),
          ...payload,
          MonthNo: Number(payload.MonthNo),
          AttendancePercent: Number(payload.AttendancePercent || 0),
          AssessmentScore: Number(payload.AssessmentScore || 0),
          UpdatedAt: nowIso(),
        };
        if (idx >= 0) store.TrainingMonthlyProgress[idx] = rec;
        else store.TrainingMonthlyProgress.push(rec);
        logActivity(payload.CandidateID, `Training Month ${rec.MonthNo}`, `Month ${rec.MonthNo} updated (${rec.MonthStatus})`, actor?.name, '', rec.MonthStatus);
        return rec;
      }
      case 'confirmCompletion': {
        if (![ROLES.SUPER_ADMIN, ROLES.ADMIN_HR].includes(actor?.role)) {
          throw new Error('Only Super Admin or Admin / HR can confirm completion.');
        }
        const trn = store.Training.find((t) => t.CandidateID === payload.CandidateID);
        if (!trn) throw new Error('No training record found.');
        trn.Status = 'Completed';
        trn.ActualCompletion = payload.ActualCompletion || todayLocal();
        trn.ConfirmedBy = actor.name;
        const cand = store.Candidates.find((c) => c.CandidateID === payload.CandidateID);
        if (cand) {
          cand.PipelineStage = 'Deployment';
          cand.TrainingStatus = 'Completed';
          cand.DeploymentStatus = payload.DeploymentStatus || 'Ready for Deployment';
          if (payload.BankID !== undefined) cand.BankID = payload.BankID;
          if (payload.markOverallCompleted) cand.OverallStatus = 'Completed';
        }
        logActivity(payload.CandidateID, 'Training Completion Confirmed', `4-month training completion confirmed by ${actor.name}`, actor.name, 'Ongoing', 'Completed');
        return trn;
      }

      case 'getDocuments':
        return store.Documents.filter((d) => (!payload.candidateId || d.CandidateID === payload.candidateId));
      case 'uploadDocument': {
        const driveId = genId('DRV');
        store.PreviewFileBlobs[driveId] = {
          fileName: payload.FileName,
          mimeType: payload.MimeType,
          base64Data: payload.Base64Data,
        };
        const doc = {
          DocumentID: genId('DOC'),
          CandidateID: payload.CandidateID,
          Category: payload.Category || 'Enquiry',
          FileName: payload.FileName,
          DriveFileID: driveId,
          MimeType: payload.MimeType,
          SizeKB: payload.SizeKB || 100,
          UploadedBy: actor?.name || 'System',
          UploadedAt: nowIso(),
        };
        store.Documents.unshift(doc);
        logActivity(payload.CandidateID, 'Document Uploaded', `Uploaded ${doc.Category}: ${doc.FileName}`, actor?.name, '', doc.DocumentID);
        return doc;
      }
      case 'getDocumentFile': {
        const blob = store.PreviewFileBlobs[payload.DriveFileID];
        if (blob) return blob;
        const doc = store.Documents.find((d) => d.DriveFileID === payload.DriveFileID);
        // Generate an inline SVG placeholder preview for seeded sample files
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="520" height="300"><rect width="100%" height="100%" fill="#f8fafc"/><rect x="16" y="16" width="488" height="268" rx="12" fill="#ffffff" stroke="#cbd5e1"/><text x="36" y="64" font-family="sans-serif" font-size="18" font-weight="bold" fill="#0f223e">Preview Mode Document</text><text x="36" y="104" font-family="sans-serif" font-size="14" fill="#334155">File: ${doc?.FileName || payload.DriveFileID}</text><text x="36" y="132" font-family="sans-serif" font-size="14" fill="#334155">Category: ${doc?.Category || 'Document'}</text><text x="36" y="170" font-family="sans-serif" font-size="12" fill="#64748b">In Live Google Workspace mode, this file streams privately from Google Drive.</text></svg>`;
        return {
          fileName: doc?.FileName || 'preview.svg',
          mimeType: 'image/svg+xml',
          base64Data: btoa(svg),
        };
      }

      case 'getActivityLogs':
        return payload.candidateId
          ? store.ActivityLogs.filter((l) => l.CandidateID === payload.candidateId)
          : store.ActivityLogs;

      case 'changeMyPassword': {
        const emp = store.Employees.find((e) => e.EmployeeID === actor?.employeeId || String(e.Email).toLowerCase() === String(actor?.email || '').toLowerCase());
        if (!emp) throw new Error('Account not found.');
        if (emp.Password !== payload.CurrentPassword) throw new Error('Current password is incorrect.');
        const np = String(payload.NewPassword || '');
        if (np.length < 8 || !/[A-Za-z]/.test(np) || !/[0-9]/.test(np)) throw new Error('Password must be at least 8 characters with letters and numbers.');
        if (np === payload.CurrentPassword) throw new Error('The new password must be different from the current one.');
        emp.Password = np;
        store.EmailOutbox.push({ To: emp.Email, Subject: 'Your ERP password was changed', At: new Date().toISOString() });
        return { changed: true };
      }

      case 'getReportSummary': {
        const cands = reportScope(payload, actor);
        const ids = new Set(cands.map((c) => c.CandidateID));
        const latest = (rows) => { const m = {}; rows.filter((r) => ids.has(r.CandidateID)).forEach((r) => { if (!m[r.CandidateID]) m[r.CandidateID] = r; }); return m; };
        const l1 = latest(store.L1Results), l2 = latest(store.L2Results), off = latest(store.Offers);
        const paid = {};
        store.Payments.forEach((p) => { if (ids.has(p.CandidateID) && p.Status === 'Verified' && p.PaymentType !== 'Application Fee') paid[p.CandidateID] = (paid[p.CandidateID] || 0) + Number(p.Amount || 0); });
        const groups = {};
        const mk = (code, name) => (groups[code] ||= { DashboardCode: code, DashboardName: name, candidates: 0, testsDone: 0, l1Completed: 0, l1Selected: 0, l2Completed: 0, l2Selected: 0, offerLetters: 0, paymentsDone: 0, amountCollected: 0 });
        const total = mk('__TOTAL__', 'All dashboards');
        cands.forEach((c) => {
          const d = store.Dashboards.find((x) => x.DashboardCode === c.DashboardCode);
          const row = mk(c.DashboardCode || '', d?.DashboardName || c.DashboardCode || 'Unassigned');
          [row, total].forEach((t) => {
            t.candidates++;
            if (c.TestScore !== '' && c.TestScore != null) t.testsDone++;
            if (l1[c.CandidateID]) { t.l1Completed++; if (l1[c.CandidateID].Result === 'Selected') t.l1Selected++; }
            if (l2[c.CandidateID]) { t.l2Completed++; if (l2[c.CandidateID].Result === 'Selected') t.l2Selected++; }
            if (off[c.CandidateID]) t.offerLetters++;
            if (paid[c.CandidateID] != null) { t.paymentsDone++; t.amountCollected += paid[c.CandidateID]; }
          });
        });
        return { total, byDashboard: Object.values(groups).filter((g) => g !== total) };
      }

      case 'getReports': {
        const candidates = filterCandidatesByRole(store.Candidates, actor).filter((c) => {
          if (payload.dashboardCode && c.DashboardCode !== payload.dashboardCode) return false;
          if (payload.fromDate && c.EnquiryDate < payload.fromDate) return false;
          if (payload.toDate && c.EnquiryDate > payload.toDate) return false;
          if (payload.programCode && c.ProgramCode !== payload.programCode) return false;
          if (payload.bankId && c.BankID !== payload.bankId) return false;
          if (payload.status && c.OverallStatus !== payload.status && c.TrainingStatus !== payload.status && c.DeploymentStatus !== payload.status) return false;
          return true;
        });
        const ids = new Set(candidates.map((c) => c.CandidateID));
        const candById = Object.fromEntries(candidates.map((c) => [c.CandidateID, c]));
        const HIDDEN = ['AadhaarNo', 'PANNumber', 'AadhaarDocURL', 'PANDocURL', 'MarksDocURL', 'Password', 'ExtraFields', 'TechnicalScore', 'CommunicationScore', 'OverallScore', 'BankingKnowledge'];
        const withInfo = (rows) => rows.filter((r) => ids.has(r.CandidateID)).map((r) => {
          const c = candById[r.CandidateID];
          const out = { CandidateID: r.CandidateID, Name: c.Name, Mobile: c.Mobile, Dashboard: c.DashboardCode, Course: c.ProgramInterested };
          Object.keys(r).forEach((k) => { if (!k.startsWith('_') && !HIDDEN.includes(k) && k !== 'CandidateID') out[k] = r[k]; });
          return out;
        });
        if (payload.download) logActivity('', 'Report Download', `${payload.reportType} downloaded by ${actor?.name}`, actor?.name, '', '');
        switch (payload.reportType) {
          case 'candidates':
            return candidates.map((c) => Object.fromEntries(Object.entries(c).filter(([k]) => !k.startsWith('_') && !HIDDEN.includes(k))));
          case 'l1': return withInfo(store.L1Results);
          case 'l2': return withInfo(store.L2Results);
          case 'offers': return withInfo(store.Offers);
          case 'payments': return withInfo(store.Payments);
          case 'overall': {
            const first = (rows) => { const m = {}; rows.forEach((r) => { if (ids.has(r.CandidateID) && !m[r.CandidateID]) m[r.CandidateID] = r; }); return m; };
            const l1 = first(store.L1Results), l2 = first(store.L2Results), off = first(store.Offers);
            return candidates.map((c) => {
              const a = l1[c.CandidateID] || {}, b = l2[c.CandidateID] || {}, o = off[c.CandidateID] || {};
              const ps = store.Payments.filter((p) => p.CandidateID === c.CandidateID);
              const ok = ps.filter((p) => p.Status === 'Verified');
              return {
                CandidateID: c.CandidateID, Name: c.Name, Mobile: c.Mobile, Email: c.Email, Dashboard: c.DashboardCode,
                Course: c.ProgramInterested, Counsellor: c.CounsellorName, EnquiryDate: c.EnquiryDate,
                SlotDate: c.SlotDate, SlotTime: c.SlotTime, TestScore: c.TestScore, ApplicationFee: c.ApplicationFeeStatus,
                L1Interviewer: a.Interviewer || '', L1Date: a.ScheduledAt || '', L1Result: a.Result || '',
                L2Interviewer: b.Interviewer || '', L2Date: b.ScheduledAt || '', L2Result: b.Result || '',
                OfferStatus: o.Status || '', OfferDate: o.OfferDate || '',
                PaymentStatus: ok.length ? 'Done' : ps.length ? 'Pending verification' : '',
                AmountPaid: ok.reduce((t, p) => t + Number(p.Amount || 0), 0), PipelineStage: c.PipelineStage,
              };
            });
          }
          case 'assessment-pass-fail':
            return store.AssessmentAttempts.filter((a) => ids.has(a.CandidateID));
          case 'l1-l2-selection':
            return {
              l1: store.L1Results.filter((r) => ids.has(r.CandidateID)),
              l2: store.L2Results.filter((r) => ids.has(r.CandidateID)),
            };
          case 'offer-released':
            return store.Offers.filter((o) => ids.has(o.CandidateID));
          case 'payment-pending':
            return store.Payments.filter((p) => ids.has(p.CandidateID));
          case 'joining':
            return store.Joining.filter((j) => ids.has(j.CandidateID));
          case 'training-progress':
          case 'four-month-completion':
            return store.Training.filter((t) => ids.has(t.CandidateID));
          default:
            return candidates;
        }
      }

      case 'getSettings':
        return [...store.Settings];
      case 'updateSettings': {
        const items = Array.isArray(payload.settings) ? payload.settings : [payload];
        items.forEach((item) => {
          const existing = store.Settings.find((s) => s.Key === item.Key);
          if (existing) existing.Value = item.Value;
          else store.Settings.push(item);
        });
        logActivity('', 'Settings Updated', `Settings updated by ${actor?.name}`, actor?.name);
        return [...store.Settings];
      }

      default:
        throw new Error(`Unsupported preview action: ${action}`);
    }
  };

  const data = run();
  if (payload?.idempotencyKey) {
    store.IdempotencyCache[payload.idempotencyKey] = data;
  }
  return data;
}
