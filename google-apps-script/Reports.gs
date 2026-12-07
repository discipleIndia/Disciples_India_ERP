/**
 * Reports.gs - Live Dashboard KPIs, chart aggregations, and filtered reports.
 * DASH-04 / RPT-01 to RPT-03: All metrics computed directly from stored Sheets rows.
 */

function getDashboardStats_(payload, actor) {
  var candidates = filterCandidatesByRole_(readAllRows_('Candidates'), actor);
  var attempts = readAllRows_('AssessmentAttempts');
  var followUps = getFollowUps_({}, actor);
  var l1 = readAllRows_('L1Results');
  var l2 = readAllRows_('L2Results');
  var offers = readAllRows_('Offers');
  var payments = readAllRows_('Payments');
  var joining = readAllRows_('Joining');
  var training = readAllRows_('Training');
  var programs = readAllRows_('Programs');
  var banks = readAllRows_('BankPartners');
  var activityLogs = readAllRows_('ActivityLogs');

  var today = nowIso_().slice(0, 10);
  var sevenDaysAgo = new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10);

  var kpis = {
    totalEnquiries: candidates.length,
    newCandidates: candidates.filter(function (c) { return String(c.EnquiryDate) >= sevenDaysAgo; }).length,
    assessmentsPending: candidates.filter(function (c) { return c.PipelineStage === 'Enquiry' || c.PipelineStage === 'Assessment'; }).length,
    assessmentQualified: attempts.filter(function (a) { return a.Result === 'Pass'; }).length,
    counsellingPending: candidates.filter(function (c) { return c.PipelineStage === 'Enquiry' || c.PipelineStage === 'Assessment'; }).length,
    followUpsDue: followUps.filter(function (f) { return f.Status === 'Pending' && String(f.Date) <= today; }).length,
    l1Cleared: l1.filter(function (r) { return r.Result === 'Selected'; }).length,
    l2Cleared: l2.filter(function (r) { return r.Result === 'Selected'; }).length,
    offersReleased: offers.filter(function (o) { return o.Status === 'Released' || o.Status === 'Accepted'; }).length,
    paymentPending: payments.filter(function (p) { return p.Status === 'Pending' || p.Status === 'Submitted' || p.Status === 'Under Verification'; }).length,
    joined: joining.filter(function (j) { return j.Status === 'Joined'; }).length,
    trainingOngoing: candidates.filter(function (c) { return c.TrainingStatus === 'Ongoing'; }).length,
    trainingCompleted: candidates.filter(function (c) { return c.TrainingStatus === 'Completed'; }).length,
    deployed: candidates.filter(function (c) { return c.DeploymentStatus === 'Deployed'; }).length
  };

  // Monthly enquiries
  var monthMap = {};
  candidates.forEach(function (c) {
    var m = String(c.EnquiryDate || '').slice(0, 7) || 'Unknown';
    monthMap[m] = (monthMap[m] || 0) + 1;
  });
  var monthlyEnquiries = Object.keys(monthMap).sort().map(function (m) {
    return { month: m, enquiries: monthMap[m] };
  });

  // Program-wise
  var progNameMap = {};
  programs.forEach(function (p) { progNameMap[p.ProgramCode] = p.Name; });
  var progMap = {};
  candidates.forEach(function (c) {
    var key = progNameMap[c.ProgramCode] || c.ProgramInterested || c.ProgramCode || 'Unassigned';
    progMap[key] = (progMap[key] || 0) + 1;
  });
  var programWise = Object.keys(progMap).map(function (k) {
    return { name: k, count: progMap[k] };
  });

  // Bank-wise
  var bankNameMap = {};
  banks.forEach(function (b) { bankNameMap[b.BankID] = b.BankName; });
  var bankMap = {};
  candidates.forEach(function (c) {
    if (!c.BankID) return;
    var name = bankNameMap[c.BankID] || c.BankID;
    if (!bankMap[name]) bankMap[name] = { bank: name, allocated: 0, deployed: 0 };
    bankMap[name].allocated++;
    if (c.DeploymentStatus === 'Deployed') bankMap[name].deployed++;
  });
  var bankWise = Object.keys(bankMap).map(function (k) { return bankMap[k]; });

  // Conversion funnel
  var stageOrder = ['Enquiry', 'Assessment', 'Counselling', 'Follow-up', 'L1', 'L2', 'Offer', 'Payment', 'Joining', 'Training', 'Deployment'];
  var stageCounts = {};
  stageOrder.forEach(function (s) { stageCounts[s] = 0; });
  candidates.forEach(function (c) {
    if (stageCounts.hasOwnProperty(c.PipelineStage)) stageCounts[c.PipelineStage]++;
  });
  var conversionFunnel = stageOrder.map(function (s) {
    return { stage: s, count: stageCounts[s] };
  });

  // Assessment pass/fail
  var assessmentPassFail = [
    { name: 'Pass', value: attempts.filter(function (a) { return a.Result === 'Pass'; }).length },
    { name: 'Fail', value: attempts.filter(function (a) { return a.Result === 'Fail'; }).length },
    { name: 'Pending', value: attempts.filter(function (a) { return a.Result === 'Pending'; }).length }
  ];

  // Counsellor performance
  var counMap = {};
  candidates.forEach(function (c) {
    var key = c.CounselledBy || 'Unassigned';
    if (!counMap[key]) counMap[key] = { counsellor: key, total: 0, joined: 0 };
    counMap[key].total++;
    if (c.PipelineStage === 'Training' || c.PipelineStage === 'Deployment' || c.OverallStatus === 'Completed') {
      counMap[key].joined++;
    }
  });
  var counsellorPerformance = Object.keys(counMap).map(function (k) { return counMap[k]; });

  // Training completion breakdown
  var trnStatusMap = {};
  candidates.forEach(function (c) {
    var st = c.TrainingStatus || 'Not Started';
    trnStatusMap[st] = (trnStatusMap[st] || 0) + 1;
  });
  var trainingCompletion = Object.keys(trnStatusMap).map(function (k) {
    return { status: k, count: trnStatusMap[k] };
  });

  // Overall status distribution
  var overallMap = {};
  candidates.forEach(function (c) {
    var st = c.OverallStatus || 'Pending';
    overallMap[st] = (overallMap[st] || 0) + 1;
  });
  var statusDistribution = Object.keys(overallMap).map(function (k) {
    return { name: k, value: overallMap[k] };
  });

  // Recent activity
  var recentLogs = activityLogs.slice().sort(function (a, b) {
    return String(b.DateTime).localeCompare(String(a.DateTime));
  }).slice(0, 12);

  return {
    kpis: kpis,
    charts: {
      monthlyEnquiries: monthlyEnquiries,
      programWise: programWise,
      bankWise: bankWise,
      conversionFunnel: conversionFunnel,
      assessmentPassFail: assessmentPassFail,
      counsellorPerformance: counsellorPerformance,
      trainingCompletion: trainingCompletion,
      statusDistribution: statusDistribution
    },
    recentActivity: recentLogs,
    upcomingFollowUps: followUps.filter(function (f) { return f.Status === 'Pending'; }).slice(0, 8)
  };
}

function getReports_(payload, actor) {
  var reportType = (payload && payload.reportType) || 'daily-enquiry';
  var fromDate = (payload && payload.fromDate) || '';
  var toDate = (payload && payload.toDate) || '';
  var programCode = (payload && payload.programCode) || '';
  var bankId = (payload && payload.bankId) || '';
  var status = (payload && payload.status) || '';

  var candidates = filterCandidatesByRole_(readAllRows_('Candidates'), actor).filter(function (c) {
    if (fromDate && String(c.EnquiryDate) < fromDate) return false;
    if (toDate && String(c.EnquiryDate) > toDate) return false;
    if (programCode && c.ProgramCode !== programCode) return false;
    if (bankId && c.BankID !== bankId) return false;
    if (status && c.OverallStatus !== status && c.TrainingStatus !== status && c.DeploymentStatus !== status) return false;
    return true;
  });

  var candIds = {};
  candidates.forEach(function (c) { candIds[c.CandidateID] = c; });

  switch (reportType) {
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
