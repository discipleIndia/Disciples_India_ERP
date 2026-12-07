import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, CreditCard, Eye, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { paymentService } from '../services/paymentService';
import { candidateService } from '../services/candidateService';
import { masterService } from '../services/masterService';
import { driveService } from '../services/driveService';
import { useAuth } from '../context/AuthContext';
import { Card, ErrorState, PageHeader, SkeletonRows, StatusBadge } from '../components/common/UIPrimitives';
import { DocumentPreviewModal } from '../components/modals/DocumentPreviewModal';
import { ConfirmModal } from '../components/modals/ConfirmModal';
import { PAYMENT_MODES } from '../utils/constants';
import {
  formatDate,
  formatDateTime,
  validateUploadFile,
  todayLocal,
  formatCurrency,
} from '../utils/helpers';

/**
 * Shared ledger screen.
 *  - paymentType='Program Fee'      -> /payments        (module "payments")
 *  - paymentType='Application Fee'  -> /application-fee (module "applicationFee")
 */
export function PaymentsPage({ paymentType = 'Program Fee' }) {
  const { can: canRaw } = useAuth();
  const isAppFee = paymentType === 'Application Fee';
  const moduleKey = isAppFee ? 'applicationFee' : 'payments';
  const can = (_mod, action) => canRaw(moduleKey, action);
  const [programs, setPrograms] = useState([]);
  const [payments, setPayments] = useState([]);
  const [candidates, setCandidates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [form, setForm] = useState({
    CandidateID: '',
    Amount: '',
    Date: todayLocal(),
    Mode: PAYMENT_MODES[0],
    TransactionID: '',
    Remarks: '',
  });
  const [screenshotFile, setScreenshotFile] = useState(null);
  const [localPreviewUrl, setLocalPreviewUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [previewDoc, setPreviewDoc] = useState(null);
  const [verifyAction, setVerifyAction] = useState(null); // { payment, nextStatus }

  const load = useCallback(async () => {
    // Skeleton is shown only on the first load; later refreshes (after saves) update in place
    setError(null);
    try {
      const [pays, cands, progs] = await Promise.all([
        paymentService.list({ paymentType }),
        candidateService.list({ page: 1, pageSize: 200 }),
        masterService.getPrograms().catch(() => []),
      ]);
      setPrograms(progs || []);
      setPayments(pays || []);
      setCandidates(cands?.items || []);
    } catch (err) {
      setError(err.message || 'Failed to load payments');
    } finally {
      setLoading(false);
    }
  }, [paymentType]);

  useEffect(() => {
    load();
  }, [load]);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const err = validateUploadFile(file);
    if (err) {
      toast.error(err);
      e.target.value = '';
      return;
    }
    setScreenshotFile(file);
    if (file.type.startsWith('image/')) {
      setLocalPreviewUrl(URL.createObjectURL(file));
    } else {
      setLocalPreviewUrl('');
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.CandidateID || !form.Amount) return toast.error('Candidate and Amount are required');
    setSubmitting(true);
    try {
      let screenshotFileId = '';
      if (screenshotFile) {
        const doc = await driveService.uploadFile({
          candidateId: form.CandidateID,
          category: 'Payments',
          file: screenshotFile,
        });
        screenshotFileId = doc.DriveFileID;
      }
      // PAY-05: Upload NEVER marks payment Verified; backend sets Submitted or Pending
      await paymentService.create({ ...form, PaymentType: paymentType, ScreenshotFileID: screenshotFileId });
      toast.success(isAppFee ? 'Application fee recorded — awaiting verification' : 'Payment submitted for Finance verification');
      setForm((f) => ({ ...f, Amount: '', TransactionID: '', Remarks: '' }));
      setScreenshotFile(null);
      setLocalPreviewUrl('');
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const confirmVerification = async () => {
    if (!verifyAction) return;
    try {
      await paymentService.verify({
        PaymentID: verifyAction.payment.PaymentID,
        Status: verifyAction.nextStatus,
      });
      toast.success(`Payment ${verifyAction.payment.PaymentID} marked ${verifyAction.nextStatus}`);
      setVerifyAction(null);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={isAppFee ? 'Application Fee' : 'Payments & Verification'}
        subtitle={
          isAppFee
            ? 'Record the application fee collected from a student. Once an admin verifies it, the candidate moves on to Counselling.'
            : 'Upload payment proof screenshots privately; only Finance or Super Admin can mark Verified'
        }
      />

      {loading ? (
        <SkeletonRows rows={5} />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {can('payments', 'C') && (
            <Card title={isAppFee ? 'Record Application Fee' : 'Record Candidate Payment'}>
              <form onSubmit={handleCreate} className="space-y-3 text-xs">
                <div>
                  <label className="mb-1 block font-medium">Candidate *</label>
                  <select
                    required
                    value={form.CandidateID}
                    onChange={(e) => {
                      const id = e.target.value;
                      const cand = candidates.find((c) => c.CandidateID === id);
                      const prog = programs.find((p) => p.ProgramCode === cand?.ProgramCode);
                      const suggested = isAppFee ? prog?.ApplicationFee : prog?.ProgramFee;
                      setForm((f) => ({ ...f, CandidateID: id, Amount: Number(suggested) > 0 ? String(suggested) : f.Amount }));
                    }}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  >
                    <option value="">Select Candidate</option>
                    {candidates.map((c) => (
                      <option key={c.CandidateID} value={c.CandidateID}>{c.CandidateID} — {c.Name}</option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="mb-1 block font-medium">Amount (₹) *</label>
                    <input type="number" min={1} required value={form.Amount} onChange={(e) => setForm((f) => ({ ...f, Amount: e.target.value }))} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                  </div>
                  <div>
                    <label className="mb-1 block font-medium">Payment Date *</label>
                    <input type="date" required value={form.Date} onChange={(e) => setForm((f) => ({ ...f, Date: e.target.value }))} className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="mb-1 block font-medium">Mode *</label>
                    <select value={form.Mode} onChange={(e) => setForm((f) => ({ ...f, Mode: e.target.value }))} className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs">
                      {PAYMENT_MODES.map((m) => <option key={m} value={m}>{m}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block font-medium">Transaction ID</label>
                    <input type="text" value={form.TransactionID} onChange={(e) => setForm((f) => ({ ...f, TransactionID: e.target.value }))} className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs" />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block font-medium">Payment Screenshot (JPG / PNG / PDF)</label>
                  <input
                    type="file"
                    accept=".jpg,.jpeg,.png,.pdf"
                    onChange={handleFileChange}
                    className="block w-full rounded-lg border border-slate-200 bg-slate-50 p-1.5 text-xs text-slate-600 file:mr-3 file:rounded-md file:border-0 file:bg-navy-700 file:px-3 file:py-1 file:text-xs file:font-semibold file:text-white hover:file:bg-navy-800"
                  />
                  {localPreviewUrl && (
                    <img src={localPreviewUrl} alt="Screenshot preview" className="mt-2 max-h-36 rounded-lg border border-slate-200" />
                  )}
                </div>
                <div>
                  <label className="mb-1 block font-medium">Remarks</label>
                  <textarea rows={2} value={form.Remarks} onChange={(e) => setForm((f) => ({ ...f, Remarks: e.target.value }))} className="w-full rounded-lg border border-slate-300 p-2" />
                </div>
                <button type="submit" disabled={submitting} className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-navy-700 py-2 text-xs font-semibold text-white hover:bg-navy-800">
                  <CreditCard className="h-4 w-4" />
                  {submitting ? 'Submitting...' : isAppFee ? 'Record Application Fee' : 'Submit Payment Proof'}
                </button>
              </form>
            </Card>
          )}

          <div className={can('payments', 'C') ? 'lg:col-span-2' : 'lg:col-span-3'}>
            <Card title={isAppFee ? 'Application Fee Ledger' : 'Payment Ledger & Finance Verification Queue'}>
              <div className="space-y-3">
                {payments.map((p) => (
                  <div key={p.PaymentID} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-4 text-xs">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-navy-700">{p.PaymentID}</span>
                        <Link to={`/candidates/${p.CandidateID}`} className="font-semibold text-slate-900 hover:underline">
                          {p.CandidateID}
                        </Link>
                        <StatusBadge value={p.Status} />
                      </div>
                      <div className="mt-1 text-slate-700">
                        <strong>{formatCurrency(p.Amount)}</strong> • {p.Mode} • Txn: {p.TransactionID || '—'} • Date: {formatDate(p.Date)}
                      </div>
                      {p.VerifiedBy && (
                        <div className="mt-0.5 text-[11px] text-emerald-700">
                          Verified/Reviewed by {p.VerifiedBy} on {formatDateTime(p.VerifiedAt)}
                        </div>
                      )}
                      {p.Remarks && <div className="mt-0.5 text-slate-500">{p.Remarks}</div>}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {p.ScreenshotFileID && (
                        <button
                          type="button"
                          onClick={() => setPreviewDoc({ driveFileId: p.ScreenshotFileID, fileName: `Payment_${p.PaymentID}` })}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-2.5 py-1 font-medium hover:bg-slate-50"
                        >
                          <Eye className="h-3.5 w-3.5" /> Screenshot
                        </button>
                      )}
                      {can('payments', 'A') && !['Verified', 'Refunded'].includes(p.Status) && (
                        <>
                          <button
                            type="button"
                            onClick={() => setVerifyAction({ payment: p, nextStatus: 'Verified' })}
                            className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2.5 py-1 font-semibold text-white hover:bg-emerald-700"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" /> Verify
                          </button>
                          <button
                            type="button"
                            onClick={() => setVerifyAction({ payment: p, nextStatus: 'Rejected' })}
                            className="inline-flex items-center gap-1 rounded-md bg-rose-600 px-2.5 py-1 font-semibold text-white hover:bg-rose-700"
                          >
                            <XCircle className="h-3.5 w-3.5" /> Reject
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </div>
      )}

      <DocumentPreviewModal
        open={Boolean(previewDoc)}
        driveFileId={previewDoc?.driveFileId}
        fileName={previewDoc?.fileName}
        onClose={() => setPreviewDoc(null)}
      />

      <ConfirmModal
        open={Boolean(verifyAction)}
        title={`Mark Payment ${verifyAction?.nextStatus}`}
        message={`Confirm marking payment ${verifyAction?.payment?.PaymentID} (${formatCurrency(verifyAction?.payment?.Amount)}) as ${verifyAction?.nextStatus}? Your name and timestamp will be logged.`}
        confirmLabel={`Confirm ${verifyAction?.nextStatus}`}
        variant={verifyAction?.nextStatus === 'Rejected' ? 'danger' : 'primary'}
        onConfirm={confirmVerification}
        onCancel={() => setVerifyAction(null)}
      />
    </div>
  );
}
