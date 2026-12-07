import React, { useRef, useState } from 'react';
import { ArrowRight, CheckCircle2, FileText, Loader2, Upload } from 'lucide-react';
import toast from 'react-hot-toast';
import { callApi } from '../../services/apiClient';
import { compressImageFile, createIdempotencyKey, readFileAsBase64, resolveMimeType, validateUploadFile } from '../../utils/helpers';

/**
 * Step 2 – the student uploads the required documents (Aadhaar card, PAN card, Degree marks card …).
 * Each file is stored in the candidate's private Google Drive folder and the Drive link is written
 * to the Candidates sheet by the backend.
 */
export function DocumentsStep({ candidate, documents, uploaded, onUploaded, onContinue }) {
  const [busyKey, setBusyKey] = useState('');
  const inputs = useRef({});

  const requiredMissing = documents.filter((d) => d.required && !uploaded[d.key]);

  const handleFile = async (doc, picked) => {
    if (!picked) return;
    const problem = validateUploadFile(picked);
    if (problem) {
      toast.error(problem);
      return;
    }
    setBusyKey(doc.key);
    try {
      const file = await compressImageFile(picked, 1800, 0.85);
      const base64Data = await readFileAsBase64(file);
      const res = await callApi('uploadStudentDocument', {
        CandidateID: candidate.CandidateID,
        Category: doc.category,
        FileName: file.name,
        MimeType: resolveMimeType(file),
        SizeKB: Math.max(1, Math.round(file.size / 1024)),
        Base64Data: base64Data,
        idempotencyKey: createIdempotencyKey('SDOC'),
      });
      onUploaded(doc.key, { name: file.name, url: res?.FileURL || '' });
      toast.success(`${doc.label} uploaded`);
    } catch (err) {
      toast.error(err.message || `Could not upload ${doc.label}`);
    } finally {
      setBusyKey('');
    }
  };

  return (
    <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-8">
      <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-900">
        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
        <div>
          <strong>Registration saved.</strong> Your Candidate ID is <span className="font-mono font-bold">{candidate.CandidateID}</span>. Your counsellor
          {candidate.CounsellorName ? <> <strong>{candidate.CounsellorName}</strong> has</> : ' has'} been notified. Now upload your documents.
        </div>
      </div>

      <div>
        <h2 className="text-lg font-bold text-navy-900">Upload Documents</h2>
        <p className="mt-1 text-xs text-slate-600">PDF, JPG, PNG or WEBP · up to 5 MB each. You can take a photo of the document with your phone camera.</p>
      </div>

      <div className="space-y-3">
        {documents.map((doc) => {
          const done = uploaded[doc.key];
          const busy = busyKey === doc.key;
          return (
            <div key={doc.key} className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4 ${done ? 'border-emerald-200 bg-emerald-50/50' : 'border-slate-200'}`}>
              <div className="flex min-w-0 items-center gap-3">
                <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${done ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                  {done ? <CheckCircle2 className="h-5 w-5" /> : <FileText className="h-5 w-5" />}
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-slate-900">
                    {doc.label}
                    {doc.required ? <span className="text-rose-600"> *</span> : <span className="ml-1 text-[11px] font-normal text-slate-500">(optional)</span>}
                  </div>
                  <div className="truncate text-[11px] text-slate-500">{done ? `Uploaded: ${done.name}` : 'Not uploaded yet'}</div>
                </div>
              </div>
              <div>
                <input
                  ref={(el) => (inputs.current[doc.key] = el)}
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png,.webp,image/*,application/pdf"
                  className="hidden"
                  onChange={(e) => {
                    handleFile(doc, e.target.files?.[0]);
                    e.target.value = '';
                  }}
                />
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => inputs.current[doc.key]?.click()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-navy-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-navy-800 disabled:opacity-60"
                >
                  {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                  {busy ? 'Uploading…' : done ? 'Replace' : 'Upload'}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex flex-col-reverse items-stretch gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[11px] text-slate-500">
          {requiredMissing.length > 0 ? `Upload ${requiredMissing.map((d) => d.label).join(', ')} to continue.` : 'All required documents uploaded.'}
        </p>
        <button
          type="button"
          disabled={requiredMissing.length > 0 || Boolean(busyKey)}
          onClick={onContinue}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-accent-500 px-6 py-3 text-sm font-semibold text-white shadow-xs hover:bg-accent-600 disabled:opacity-50 sm:py-2.5"
        >
          Continue to Free Employability Test <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
