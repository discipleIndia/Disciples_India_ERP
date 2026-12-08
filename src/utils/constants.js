/**
 * Controlled value lists, status definitions, and Role-Based Access Control (RBAC)
 * matrix matching BRD Section 10 and SRS Sections 5 & 6.3.
 */

export const ROLES = {
  SUPER_ADMIN: 'Super Admin',
  COUNSELLOR: 'Counsellor',
  EMPLOYEE: 'Employee',
  // Legacy aliases retained for compatibility if existing Sheets contain them
  ADMIN_HR: 'Admin / HR',
  TRAINER: 'Trainer / Assessment Employee',
  FINANCE: 'Finance Employee',
};

export const ROLE_LIST = [
  ROLES.SUPER_ADMIN,
  ROLES.COUNSELLOR,
];

/** Counsellor and Employee are one role in the UI. */
export const roleLabel = (r) => (r === ROLES.COUNSELLOR || r === ROLES.EMPLOYEE ? 'Counsellor / Staff' : r);

/** Screen label of a pipeline stage. The stored value stays 'Assessment' (set when the free employability test is submitted). */
export const stageLabel = (s) => (s === 'Assessment' ? 'Employability Test Done' : s);

export const PIPELINE_STAGES = [
  'Enquiry',
  'Assessment',
  'Counselling',
  'Follow-up',
  'L1',
  'L2',
  'Offer',
  'Payment',
  'Joining',
  'Training',
  'Deployment',
];

export const OVERALL_STATUSES = [
  'Pending',
  'Ongoing',
  'Completed',
  'Rejected',
  'Dropped',
  'On Hold',
];

export const TRAINING_STATUSES = [
  'Not Started',
  'Ongoing',
  'Pending',
  'Completed',
  'Dropped',
  'On Hold',
];

export const DEPLOYMENT_STATUSES = [
  'Not Assigned',
  'Ready for Deployment',
  'Deployed',
  'Deployment Pending',
  'Deployment Cancelled',
];

export const COUNSELLING_OUTCOMES = [
  'Interested',
  'Not Interested',
  'Need More Information',
  'Follow-up Required',
  'Registered',
  'Rejected',
];

export const FOLLOWUP_STATUSES = ['Pending', 'Completed', 'Missed', 'Rescheduled'];

export const FOLLOWUP_TYPES = ['Phone Call', 'WhatsApp', 'Email', 'In-person Meeting'];

export const INTERVIEW_RESULTS = ['Selected', 'Rejected', 'On Hold', 'Rescheduled'];

export const OFFER_STATUSES = ['Draft', 'Released', 'Accepted', 'Rejected', 'Expired'];

export const PAYMENT_STATUSES = [
  'Pending',
  'Submitted',
  'Under Verification',
  'Verified',
  'Rejected',
  'Refunded',
];

export const PAYMENT_TYPES = ['Application Fee', 'Program Fee'];

export const PAYMENT_MODES = ['UPI', 'Bank Transfer', 'Cash', 'Other'];

export const JOINING_STATUSES = ['Not Joined', 'Joined', 'Joining Postponed', 'Cancelled'];

export const QUESTION_TYPES = ['MCQ', 'True/False', 'Short Answer'];

export const QUESTION_DIFFICULTIES = ['Easy', 'Medium', 'Hard'];

export const ASSESSMENT_CATEGORIES = [
  'Initial Program Assessment',
  'L1 Assessment',
  'L2 Assessment',
];

export const ENQUIRY_SOURCES = [
  'FB Ad',
  'Banners',
  'Hoarding',
  'Handbill',
  'Seminar',
  'Friends',
  'Relatives',
  'WhatsApp',
  'Online',
  'Other',
];

export const DOCUMENT_CATEGORIES = [
  'Candidate Photo',
  'Aadhaar Card',
  'PAN Card',
  'Degree Marks Card',
  'Other Document',
  'Enquiry',
  'Assessments',
  'Offer Letter',
  'Payments',
  'Joining',
  'Training',
];

export const TRAINING_MONTHS = [
  { monthNo: 1, title: 'Month 1: Foundation', subtitle: 'Orientation, banking basics & workplace communication' },
  { monthNo: 2, title: 'Month 2: Core Banking / Program', subtitle: 'Core domain modules, compliance & operations' },
  { monthNo: 3, title: 'Month 3: Practical and Projects', subtitle: 'Simulations, CRM drills & real-world case projects' },
  { monthNo: 4, title: 'Month 4: Final Evaluation and Deployment Preparation', subtitle: 'Mock interviews, capstone assessment & bank readiness' },
];

export const MONTH_STATUSES = ['Not Started', 'Ongoing', 'Completed', 'Needs Attention'];

export { HIGHEST_QUALIFICATIONS } from '../config/seedData';

export const DEGREE_OPTIONS = [
  'B.Com',
  'BBA',
  'B.Sc',
  'B.A',
  'BCA',
  'B.Tech / B.E',
  'M.Com',
  'MBA / PGDM',
  'M.Sc',
  'MCA',
  'M.A',
  'PG Diploma',
  'Diploma',
  '12th / HSC',
  'Other',
];

export const ALL_MODULES = [
  { key: 'dashboard', label: 'Dashboard' },
  { key: 'candidates', label: 'Candidates' },
  { key: 'enquiries', label: 'Enquiries' },
  { key: 'assessments', label: 'Employability Test' },
  { key: 'questions', label: 'Question Bank' },
  { key: 'counselling', label: 'Counselling' },
  { key: 'followUps', label: 'Follow-ups' },
  { key: 'applicationFee', label: 'Application Fee' },
  { key: 'interviews', label: 'L1 & L2 Interviews' },
  { key: 'offers', label: 'Offer Letters' },
  { key: 'payments', label: 'Payments' },
  { key: 'joining', label: 'Joining' },
  { key: 'training', label: 'Training' },
  { key: 'completion', label: 'Confirm Completion' },
  { key: 'banks', label: 'Bank Partners' },
  { key: 'programs', label: 'Programs & Dashboards' },
  { key: 'formBuilder', label: 'Form Builder & Lists' },
  { key: 'employees', label: 'Employees / Access' },
  { key: 'reports', label: 'Reports' },
  { key: 'settings', label: 'Settings' },
];

/**
 * Role and Permission Matrix
 * Capabilities: V = View, C = Create, E = Edit/Update, A = Approve/Verify, D = Delete (Super Admin ONLY)
 */
export const ROLE_PERMISSIONS = {
  [ROLES.SUPER_ADMIN]: {
    dashboard: ['V'],
    candidates: ['V', 'C', 'E', 'D'],
    enquiries: ['V', 'C'],
    programs: ['V', 'C', 'E', 'D'],
    banks: ['V', 'C', 'E', 'D'],
    employees: ['V', 'C', 'E', 'A', 'D'],
    questions: ['V', 'C', 'E', 'D'],
    assessments: ['V', 'C', 'E', 'A', 'D'],
    counselling: ['V', 'C', 'E', 'D'],
    followUps: ['V', 'C', 'E', 'D'],
    applicationFee: ['V', 'C', 'E', 'A', 'D'],
    formBuilder: ['V', 'C', 'E', 'D'],
    interviews: ['V', 'C', 'E', 'D'],
    offers: ['V', 'C', 'E', 'D'],
    payments: ['V', 'C', 'E', 'A', 'D'],
    joining: ['V', 'C', 'E', 'D'],
    training: ['V', 'C', 'E', 'D'],
    completion: ['A'],
    reports: ['V'],
    settings: ['V', 'C', 'E'],
  },
  [ROLES.ADMIN_HR]: {
    dashboard: ['V'],
    candidates: ['V', 'C', 'E'],
    enquiries: ['V', 'C'],
    programs: ['V', 'C', 'E'],
    banks: ['V', 'C', 'E'],
    employees: ['V'],
    questions: ['V', 'C', 'E'],
    assessments: ['V', 'C', 'E'],
    counselling: ['V', 'C', 'E'],
    followUps: ['V', 'C', 'E'],
    applicationFee: ['V', 'C', 'E'],
    formBuilder: [],
    interviews: ['V', 'C', 'E'],
    offers: ['V', 'C', 'E'],
    payments: ['V'],
    joining: ['V', 'C', 'E'],
    training: ['V', 'C', 'E'],
    completion: ['A'],
    reports: ['V'],
    settings: [],
  },
  [ROLES.COUNSELLOR]: {
    dashboard: ['V'],
    candidates: ['V', 'E'],
    enquiries: ['V', 'C'],
    programs: [],
    banks: [],
    employees: [],
    questions: ['V', 'C', 'E'],
    assessments: ['V', 'C', 'E'],
    counselling: ['V', 'C', 'E'],
    followUps: ['V', 'C', 'E'],
    applicationFee: ['V', 'C', 'E'],
    formBuilder: [],
    interviews: ['V', 'C', 'E'],
    offers: ['V'],
    payments: ['V'],
    joining: ['V'],
    training: ['V'],
    completion: [],
    reports: ['V'],
    settings: [],
  },
  [ROLES.EMPLOYEE]: {
    dashboard: ['V'],
    candidates: ['V', 'C', 'E'],
    enquiries: ['V', 'C'],
    programs: ['V'],
    banks: ['V'],
    employees: [],
    questions: ['V', 'C', 'E'],
    assessments: ['V', 'C', 'E', 'A'],
    counselling: ['V', 'C', 'E'],
    followUps: ['V', 'C', 'E'],
    applicationFee: ['V', 'C', 'E'],
    formBuilder: [],
    interviews: ['V', 'C', 'E'],
    offers: ['V', 'C', 'E'],
    payments: ['V', 'C', 'E'],
    joining: ['V', 'C', 'E'],
    training: ['V', 'C', 'E'],
    completion: [],
    reports: ['V'],
    settings: [],
  },
  [ROLES.TRAINER]: {
    dashboard: ['V'],
    candidates: ['V', 'E'],
    enquiries: [],
    programs: [],
    banks: [],
    employees: [],
    questions: ['V', 'C', 'E'],
    assessments: ['V', 'C', 'E', 'A'],
    counselling: [],
    followUps: ['V', 'C', 'E'],
    applicationFee: [],
    formBuilder: [],
    interviews: ['V', 'C', 'E'],
    offers: [],
    payments: [],
    joining: [],
    training: ['V', 'C', 'E'],
    completion: [],
    reports: ['V'],
    settings: [],
  },
  [ROLES.FINANCE]: {
    dashboard: ['V'],
    candidates: ['V', 'E'],
    enquiries: [],
    programs: [],
    banks: [],
    employees: [],
    questions: [],
    assessments: [],
    counselling: [],
    followUps: [],
    applicationFee: ['V', 'C', 'E', 'A'],
    formBuilder: [],
    interviews: [],
    offers: [],
    payments: ['V', 'C', 'E', 'A'],
    joining: [],
    training: [],
    completion: [],
    reports: ['V'],
    settings: [],
  },
};

export function getDefaultModulesForRole(role) {
  const perms = ROLE_PERMISSIONS[role] || {};
  return Object.keys(perms).filter((k) => (perms[k] || []).length > 0);
}

export function hasPermission(role, moduleKey, action = 'V', allowedModules = null) {
  if (!role || !ROLE_PERMISSIONS[role]) return false;
  // Delete ('D'): Super Admin everywhere; counsellor / staff only in the record tabs they were given
  // (every delete is copied to the "DeletedRecords" sheet first, so nothing is lost)
  if (action === 'D') {
    if (role === ROLES.SUPER_ADMIN) return true;
    if (!['candidates', 'questions'].includes(moduleKey)) return false;
    if (Array.isArray(allowedModules) && allowedModules.length > 0) {
      return allowedModules.includes('*') || allowedModules.includes(moduleKey);
    }
    return (ROLE_PERMISSIONS[role]?.[moduleKey] || []).length > 0;
  }
  if (role === ROLES.SUPER_ADMIN) {
    return (ROLE_PERMISSIONS[ROLES.SUPER_ADMIN][moduleKey] || []).includes(action);
  }
  // If Super Admin granted specific tabs/modules (or Choose All = '*'), allow V/C/E/A on those modules (never Delete)
  if (Array.isArray(allowedModules) && allowedModules.length > 0) {
    if (allowedModules.includes('*') || allowedModules.includes(moduleKey)) {
      return ['V', 'C', 'E', 'A'].includes(action);
    }
    return false;
  }
  const caps = ROLE_PERMISSIONS[role][moduleKey] || [];
  return caps.includes(action);
}
