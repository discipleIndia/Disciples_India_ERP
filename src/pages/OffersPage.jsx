import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, FileText, Send } from 'lucide-react';
import toast from 'react-hot-toast';
import { masterService } from '../services/masterService';
import { candidateService } from '../services/candidateService';
import { driveService } from '../services/driveService';
import { useMasterData } from '../hooks/useMasterData';
import { useAuth } from '../context/AuthContext';
import { Card, ErrorState, PageHeader, SkeletonRows, StatusBadge } from '../components/common/UIPrimitives';
import { DocumentPreviewModal } from '../components/modals/DocumentPreviewModal';
import { OFFER_STATUSES } from '../utils/constants';
import {
  formatDate,
  todayLocal,
} from '../utils/helpers';

export function OffersPage() {
  const { activePrograms, activeBanks } = useMasterData();
  const { can } = useAuth();
  const [offers, setOffers] = useState([]);
  const [candidates, setCandidates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [pdfFile, setPdfFile] = useState(null);
  const [previewDoc, setPreviewDoc] = useState(null);

  const [form, setForm] = useState({
    CandidateID: '',
    OfferDate: todayLocal(),
    ProgramCode: '',
    BankID: '',
    Designation: 'Banking Officer (Trainee)',
    Stipend: '₹12,000 / month',
    TrainingDuration: '4 Months',
    JoiningDate: '',
    Status: 'Draft',
  });

  const load = useCallback(async () => {
    // Skeleton is shown only on the first load; later refreshes (after saves) update in place
    setError(null);
    try {
      const [ofrs, cands] = await Promise.all([
        masterService.getOffers(),
        candidateService.list({ page: 1, pageSize: 200 }),
      ]);
      setOffers(ofrs || []);
      setCandidates(cands?.items || []);
    } catch (err) {
      setError(err.message || 'Failed to load offer letters');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.CandidateID) return toast.error('Select a candidate');
    try {
      let fileId = '';
      if (pdfFile) {
        const doc = await driveService.uploadFile({
          candidateId: form.CandidateID,
          category: 'Offer Letter',
          file: pdfFile,
        });
        fileId = doc.DriveFileID;
      }
      await masterService.saveOffer({ ...form, FileID: fileId });
      toast.success('Offer record saved');
      setPdfFile(null);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const updateStatus = async (offer, newStatus) => {
    try {
      await masterService.saveOffer({ ...offer, Status: newStatus });
      toast.success(`Offer ${offer.OfferID} marked ${newStatus}`);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Offer Letters"
        subtitle="Manage Draft, Released, Accepted, Rejected and Expired offers with Drive PDF storage"
      />

      {loading ? (
        <SkeletonRows rows={5} />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {can('offers', 'C') && (
            <Card title="Prepare / Upload Offer Letter">
              <form onSubmit={handleSave} className="space-y-3 text-xs">
                <div>
                  <label className="mb-1 block font-medium">Candidate *</label>
                  <select
                    required
                    value={form.CandidateID}
                    onChange={(e) => {
                      const c = candidates.find((x) => x.CandidateID === e.target.value);
                      setForm((f) => ({
                        ...f,
                        CandidateID: e.target.value,
                        ProgramCode: c?.ProgramCode || f.ProgramCode,
                        BankID: c?.BankID || f.BankID,
                      }));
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
                    <label className="mb-1 block font-medium">Offer Date *</label>
                    <input type="date" required value={form.OfferDate} onChange={(e) => setForm((f) => ({ ...f, OfferDate: e.target.value }))} className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5" />
                  </div>
                  <div>
                    <label className="mb-1 block font-medium">Joining Date</label>
                    <input type="date" value={form.JoiningDate} onChange={(e) => setForm((f) => ({ ...f, JoiningDate: e.target.value }))} className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5" />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block font-medium">Program</label>
                  <select value={form.ProgramCode} onChange={(e) => setForm((f) => ({ ...f, ProgramCode: e.target.value }))} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
                    <option value="">Select Program</option>
                    {activePrograms.map((p) => <option key={p.ProgramCode} value={p.ProgramCode}>{p.Name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-medium">Bank Partner</label>
                  <select value={form.BankID} onChange={(e) => setForm((f) => ({ ...f, BankID: e.target.value }))} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
                    <option value="">Select Bank Partner</option>
                    {activeBanks.map((b) => <option key={b.BankID} value={b.BankID}>{b.BankName} — {b.ProjectName}</option>)}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-medium">Designation *</label>
                  <input type="text" required value={form.Designation} onChange={(e) => setForm((f) => ({ ...f, Designation: e.target.value }))} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="mb-1 block font-medium">Salary / Stipend</label>
                    <input type="text" value={form.Stipend} onChange={(e) => setForm((f) => ({ ...f, Stipend: e.target.value }))} className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5" />
                  </div>
                  <div>
                    <label className="mb-1 block font-medium">Initial Status</label>
                    <select value={form.Status} onChange={(e) => setForm((f) => ({ ...f, Status: e.target.value }))} className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5">
                      {OFFER_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="mb-1 block font-medium">Upload Offer Letter (PDF)</label>
                  <input
                    type="file"
                    accept=".pdf,.jpg,.png"
                    onChange={(e) => setPdfFile(e.target.files?.[0] || null)}
                    className="block w-full rounded-lg border border-slate-200 bg-slate-50 p-1.5 text-xs text-slate-600 file:mr-3 file:rounded-md file:border-0 file:bg-navy-700 file:px-3 file:py-1 file:text-xs file:font-semibold file:text-white hover:file:bg-navy-800"
                  />
                </div>
                <button type="submit" className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-navy-700 py-2 text-xs font-semibold text-white hover:bg-navy-800">
                  <FileText className="h-4 w-4" /> Save Offer Record
                </button>
              </form>
            </Card>
          )}

          <div className={can('offers', 'C') ? 'lg:col-span-2' : 'lg:col-span-3'}>
            <Card title="Offer Tracking">
              <div className="space-y-3">
                {offers.map((o) => (
                  <div key={o.OfferID} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-4 text-xs">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-navy-700">{o.OfferID}</span>
                        <Link to={`/candidates/${o.CandidateID}`} className="font-semibold text-slate-900 hover:underline">
                          {o.CandidateID}
                        </Link>
                        <StatusBadge value={o.Status} />
                      </div>
                      <div className="mt-1 text-slate-600">
                        {o.Designation} • {o.Stipend} • Offer Date: {formatDate(o.OfferDate)} • Joining: {formatDate(o.JoiningDate)}
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {o.FileID && (
                        <button
                          type="button"
                          onClick={() => setPreviewDoc({ driveFileId: o.FileID, fileName: `${o.OfferID}.pdf` })}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-2.5 py-1 font-medium hover:bg-slate-50"
                        >
                          <Eye className="h-3.5 w-3.5" /> PDF
                        </button>
                      )}
                      {can('offers', 'E') && o.Status === 'Draft' && (
                        <button
                          type="button"
                          onClick={() => updateStatus(o, 'Released')}
                          className="inline-flex items-center gap-1 rounded-md bg-navy-700 px-2.5 py-1 font-semibold text-white"
                        >
                          <Send className="h-3 w-3" /> Release
                        </button>
                      )}
                      {can('offers', 'E') && o.Status === 'Released' && (
                        <>
                          <button type="button" onClick={() => updateStatus(o, 'Accepted')} className="rounded-md bg-emerald-600 px-2.5 py-1 font-semibold text-white">Accept</button>
                          <button type="button" onClick={() => updateStatus(o, 'Rejected')} className="rounded-md bg-rose-600 px-2.5 py-1 font-semibold text-white">Reject</button>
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
    </div>
  );
}
