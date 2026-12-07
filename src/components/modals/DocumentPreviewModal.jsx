import React, { useEffect, useState } from 'react';
import { Download, Loader2, ShieldCheck, X } from 'lucide-react';
import { driveService } from '../../services/driveService';

export function DocumentPreviewModal({ open, driveFileId, fileName, onClose }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [fileData, setFileData] = useState(null);

  useEffect(() => {
    if (!open || !driveFileId) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    driveService
      .fetchFile(driveFileId)
      .then((res) => {
        if (!cancelled) setFileData(res);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || 'Unable to load private document.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, driveFileId]);

  if (!open) return null;

  const dataUrl = fileData ? `data:${fileData.mimeType};base64,${fileData.base64Data}` : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            <h3 className="text-sm font-semibold text-navy-900">
              {fileName || fileData?.fileName || 'Private Drive Document'}
            </h3>
          </div>
          <div className="flex items-center gap-2">
            {dataUrl && (
              <a
                href={dataUrl}
                download={fileName || fileData?.fileName || 'document'}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <Download className="h-3.5 w-3.5" />
                Download
              </a>
            )}
            <button type="button" onClick={onClose} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600">
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-auto bg-slate-50 p-5">
          {loading && (
            <div className="flex h-64 items-center justify-center gap-2 text-sm text-slate-600">
              <Loader2 className="h-5 w-5 animate-spin text-navy-600" />
              Fetching private file from Drive...
            </div>
          )}
          {error && <p className="rounded-lg bg-rose-50 p-4 text-sm text-rose-700">{error}</p>}
          {!loading && !error && dataUrl && (
            fileData.mimeType === 'application/pdf' ? (
              <iframe title="Document Preview" src={dataUrl} className="h-[65vh] w-full rounded-lg border border-slate-200 bg-white" />
            ) : (
              <img src={dataUrl} alt={fileName || 'Document'} className="mx-auto max-h-[65vh] rounded-lg border border-slate-200 bg-white shadow-xs" />
            )
          )}
        </div>
      </div>
    </div>
  );
}
