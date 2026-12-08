/**
 * apiClient.js
 * Single transport abstraction between React UI services and Google Apps Script Web App.
 * Version 2 migration (SRS Section 13) replaces this transport with FastAPI calls
 * while leaving all screens and domain service signatures untouched.
 */
import { appConfig, isAppsScriptConfigured } from '../config/appConfig';
import { handlePreviewRequest } from './previewEngine';

let currentSession = {
  user: null,
  previewMode: false,
};

export function setApiSession({ user, previewMode }) {
  readCache.clear();
  currentSession = {
    user: user || null,
    previewMode: Boolean(previewMode),
  };
}

// The dashboard (program family) the logged-in staff member is working in. Data actions are sent with its code so the server
// reads/writes ONLY that dashboard's Google Sheet (small sheet = fast load and fast save). 'ALL' = combine every dashboard.
let activeDashboardCode = 'ALL';
const DASHBOARD_SCOPED = /^(getCandidates|getCandidateById|checkDuplicateCandidate|createCandidate|updateCandidate|deleteCandidate|deleteHistoryRecord|getCounselling|createCounselling|getFollowUps|createFollowUp|updateFollowUp|getL1L2Results|saveL1Result|saveL2Result|getOffers|saveOffer|getPayments|savePayment|verifyPayment|getJoining|updateJoining|getTraining|saveTrainingRecord|saveTrainingProgress|confirmCompletion|getDocuments|uploadDocument|getDocumentFile|getActivityLogs|getReports|getReportSummary|getDashboardStats|getEmployabilityTests|getResultsReport|getAssessmentAttempts|saveAssessmentResult|submitAssessment)$/;

// Dashboards grouped by the Google Sheet they live in. In the "All dashboards" view one request per Sheet is sent AT THE SAME TIME
// and the answers are combined here (instead of one slow server call that opens every Sheet one after another).
let bookReps = []; // one DashboardCode per distinct Sheet
let booksKnown;
const booksReady = new Promise((resolve) => {
  booksKnown = resolve;
});
export function setApiDashboards(list) {
  if ((list || []).some((d) => d.Book)) booksKnown(); // the server has told us which dashboard uses which Sheet
  const seen = new Set();
  bookReps = [];
  (list || []).forEach((d) => {
    if (d.Active === false || !d.DashboardCode) return;
    const b = d.Book || 'main';
    if (!seen.has(b)) {
      seen.add(b);
      bookReps.push(d.DashboardCode);
    }
  });
}

const sumInto = (a, b) => {
  Object.keys(b || {}).forEach((k) => {
    if (typeof b[k] === 'number') a[k] = (a[k] || 0) + b[k];
  });
};
function mergeStats(list) {
  const out = { kpis: {}, today: { registered: 0, tested: 0, upcoming: 0, visits: [] } };
  list.forEach((r) => {
    sumInto(out.kpis, r.kpis);
    sumInto(out.today, r.today);
    out.today.visits.push(...(r.today?.visits || []));
  });
  out.today.visits.sort((x, y) => String(x.SlotTime).localeCompare(String(y.SlotTime)));
  return out;
}
function mergeCandidates(list, payload) {
  const pageSize = Number(payload.pageSize || 25);
  const items = list.flatMap((r) => r.items || []).sort((x, y) => String(y.CreatedAt).localeCompare(String(x.CreatedAt)));
  return { items: items.slice(0, pageSize), total: list.reduce((n, r) => n + (r.total || 0), 0), page: 1, pageSize };
}

export function setApiDashboard(code) {
  const next = code || 'ALL';
  if (next !== activeDashboardCode) readCache.clear();
  activeDashboardCode = next;
}

export function getApiSession() {
  return currentSession;
}

// Short-lived read cache + in-flight de-duplication: repeat visits to a page show data instantly instead of
// waiting on Apps Script. Any write clears the whole cache, so users always see their own changes.
const READ_TTL_MS = 30000;
// Rarely-changing lists: kept 10 minutes in the browser (any save clears the cache, so edits still show at once).
const MASTER_TTL_MS = 600000;
const MASTER_READS = /^(getPrograms|getDashboards|getBankPartners|getEmployees|getMasterLists|getFormConfig)$/;
const NO_CACHE = /^(getSlotAvailability|getDocumentFile|getAssessmentAttempts|getPublishedAssessmentsForStudent|getQuestions)$/;
const readCache = new Map();

export function clearApiCache() {
  readCache.clear();
}

export async function callApi(action, payload = {}, options = {}) {
  const actor = options.user || currentSession.user;

  if (
    actor && !currentSession.previewMode && activeDashboardCode !== 'ALL' && DASHBOARD_SCOPED.test(action) &&
    payload && payload.DashboardCode === undefined && payload.dashboardCode === undefined
  ) {
    payload = { ...payload, DashboardCode: activeDashboardCode };
  }

  if (
    actor && !currentSession.previewMode && activeDashboardCode === 'ALL' &&
    /^(getDashboardStats|getCandidates)$/.test(action) && payload && payload.DashboardCode === undefined && Number(payload.page || 1) === 1
  ) {
    await Promise.race([booksReady, new Promise((r) => setTimeout(r, 4000))]);
  }
  if (
    actor && !currentSession.previewMode && activeDashboardCode === 'ALL' && bookReps.length > 1 &&
    /^(getDashboardStats|getCandidates)$/.test(action) && payload && payload.DashboardCode === undefined && Number(payload.page || 1) === 1
  ) {
    const results = await Promise.all(bookReps.map((code) => callApi(action, { ...payload, DashboardCode: code }, options)));
    return action === 'getDashboardStats' ? mergeStats(results) : mergeCandidates(results, payload);
  }

  if (currentSession.previewMode) return callApiLive(action, payload, options, actor);

  const cacheable = /^get/.test(action) && !NO_CACHE.test(action);
  if (!cacheable) {
    const result = await callApiLive(action, payload, options, actor);
    if (!/^(healthCheck|checkDuplicate)/.test(action)) readCache.clear();
    return result;
  }

  const key = `${actor?.EmployeeID || actor?.id || actor?.email || ''}|${action}|${JSON.stringify(payload)}`;
  const hit = readCache.get(key);
  if (hit && (hit.promise || Date.now() - hit.at < (MASTER_READS.test(action) ? MASTER_TTL_MS : READ_TTL_MS))) return hit.promise || hit.data;

  const promise = callApiLive(action, payload, options, actor).then(
    (data) => {
      readCache.set(key, { at: Date.now(), data });
      return data;
    },
    (err) => {
      readCache.delete(key);
      throw err;
    }
  );
  readCache.set(key, { promise });
  return promise;
}

async function callApiLive(action, payload, options, actor) {

  if (currentSession.previewMode) {
    return handlePreviewRequest(action, payload, actor);
  }

  if (!isAppsScriptConfigured()) {
    throw new Error(
      'Google Apps Script URL is not configured in src/config/appConfig.js. Configure your Apps Script Web App URL or switch to Preview Mode on the Login screen.'
    );
  }

  // Resilience under load: retry transient failures with back-off. Reads and writes that carry an idempotencyKey are safe to
  // repeat; other writes are repeated only when the server says it was BUSY (i.e. nothing was executed).
  const isRead = /^get|^healthCheck$|^checkDuplicate/.test(action);
  const safeToRepeat = isRead || Boolean(payload && payload.idempotencyKey);
  const delays = [900, 2200];
  let lastErr;
  for (let attempt = 0; attempt <= delays.length; attempt += 1) {
    try {
      return await callOnce(action, payload, actor, options);
    } catch (err) {
      lastErr = err;
      const transient = err.code === 'BUSY' || (safeToRepeat && (err.transient || err.message?.startsWith('Request timed out')));
      if (!transient || attempt === delays.length) throw err;
      await new Promise((r) => setTimeout(r, delays[attempt] + Math.random() * 400));
    }
  }
  throw lastErr;
}

async function callOnce(action, payload, actor, options) {
  const controller = new AbortController();
  const timeoutMs = options.timeoutMs || appConfig.REQUEST_TIMEOUT_MS || 30000;
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    // Using text/plain avoids CORS preflight issues with Google Apps Script Web Apps
    const res = await fetch(appConfig.APPS_SCRIPT_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        action,
        payload,
        user: actor,
      }),
      signal: controller.signal,
    });

    if (!res.ok) {
      const httpErr = new Error(`Server responded with HTTP ${res.status}`);
      httpErr.transient = res.status >= 500 || res.status === 429;
      throw httpErr;
    }

    const json = await res.json();
    if (!json.success) {
      const err = new Error(json.error || 'Request failed');
      err.code = json.code || 'API_ERROR';
      if (err.code === 'SESSION_EXPIRED' && typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('htd:session-expired'));
      }
      throw err;
    }
    return json.data;
  } catch (err) {
    if (err.name === 'AbortError') {
      throw new Error(`Request timed out after ${Math.round(timeoutMs / 1000)}s. Please retry.`);
    }
    if (err instanceof TypeError) {
      // fetch() network failure (offline, DNS, blocked by browser)
      const netErr = new Error('Unable to reach the server. Please check your internet connection and try again.');
      netErr.transient = true;
      throw netErr;
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}
