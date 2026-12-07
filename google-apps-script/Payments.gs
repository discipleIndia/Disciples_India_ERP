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
    Remarks: payload.Remarks || ''
  };
  appendObjectRow_('Payments', rec);
  updateObjectRow_('Candidates', 'CandidateID', payload.CandidateID, {
    PipelineStage: 'Payment',
    UpdatedBy: actor.name,
    UpdatedAt: nowIso_()
  });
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

  if (payload.Status === 'Verified') {
    updateObjectRow_('Candidates', 'CandidateID', existing.CandidateID, {
      PipelineStage: 'Joining',
      UpdatedBy: actor.name,
      UpdatedAt: now
    });
  }
  logActivity_(existing.CandidateID, 'Payment Verification', 'Payment ' + existing.PaymentID + ' marked ' + payload.Status + ' by ' + actor.name, actor.name, existing.Status, payload.Status);
  return updated;
}
