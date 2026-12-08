import React, { useCallback, useEffect, useState } from 'react';
import { Save, RefreshCw } from 'lucide-react';
import toast from 'react-hot-toast';
import { masterService } from '../services/masterService';
import { appConfig } from '../config/appConfig';
import { useAuth } from '../context/AuthContext';
import { ConfirmModal } from '../components/modals/ConfirmModal';
import { ROLES } from '../utils/constants';
import { Card, ErrorState, PageHeader, SkeletonRows } from '../components/common/UIPrimitives';

/** Super Admin: moves old candidates (and everything linked to them) to an archive Google Sheet so the live sheets stay fast. */
function ArchiveCard() {
  const [days, setDays] = useState(365);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [confirm, setConfirm] = useState(false);

  const run = async (dryRun) => {
    setBusy(true);
    try {
      const r = await masterService.archiveOldData({ days: Number(days) || 365, dryRun });
      setResult(r);
      if (!dryRun) toast.success(`Archived ${r.candidates} candidate(s)`);
    } catch (err) {
      toast.error(err.message || 'Archive failed - nothing was removed');
    } finally {
      setBusy(false);
      setConfirm(false);
    }
  };

  return (
    <Card title="Archive old data" subtitle="Keeps the live Google Sheets small and fast. Candidates with no activity for the chosen number of days, and all their records, move to a separate archive Google Sheet (nothing is lost).">
      <div className="flex flex-wrap items-end gap-3 text-xs">
        <div>
          <label className="mb-1 block font-medium text-slate-700">No activity for (days)</label>
          <input type="number" min={30} value={days} onChange={(e) => setDays(e.target.value)} className="w-28 rounded-lg border border-slate-300 px-3 py-2 text-sm" />
        </div>
        <button type="button" disabled={busy} onClick={() => run(true)} className="rounded-lg border border-slate-300 px-4 py-2 font-semibold text-navy-700 hover:bg-slate-50 disabled:opacity-50">
          {busy ? 'Checking…' : 'Preview (nothing changes)'}
        </button>
        <button type="button" disabled={busy || !result || !result.dryRun || result.candidates === 0} onClick={() => setConfirm(true)} className="rounded-lg bg-navy-700 px-4 py-2 font-semibold text-white hover:bg-navy-800 disabled:opacity-50">
          Archive now
        </button>
      </div>
      {result && (
        <div className="mt-3 rounded-lg bg-slate-50 p-3 text-xs text-slate-700">
          <div className="font-semibold">
            {result.dryRun ? 'Preview' : 'Done'}: {result.candidates} candidate(s) with no activity since {result.cutoff}
          </div>
          {Object.keys(result.rows || {}).length > 0 && (
            <div className="mt-1 text-slate-600">{Object.entries(result.rows).map(([k, v]) => `${k}: ${v}`).join(' • ')}</div>
          )}
          {!result.dryRun && result.archiveUrl && (
            <a href={result.archiveUrl} target="_blank" rel="noopener noreferrer" className="mt-1 inline-block font-semibold text-navy-700 underline">Open archive sheet</a>
          )}
        </div>
      )}
      <ConfirmModal
        open={confirm}
        title="Archive old data?"
        message={`This moves ${result?.candidates || 0} candidate(s) and their records out of the live sheets into the archive sheet. They will no longer appear in the website. Run Preview again first if you changed the days.`}
        confirmLabel="Archive"
        variant="danger"
        loading={busy}
        onConfirm={() => run(false)}
        onCancel={() => setConfirm(false)}
      />
    </Card>
  );
}

export function SettingsPage() {
  const { user, previewMode, togglePreviewMode } = useAuth();
  const [settings, setSettings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    // Skeleton is shown only on the first load; later refreshes (after saves) update in place
    setError(null);
    try {
      const res = await masterService.getSettings();
      setSettings(res || []);
    } catch (err) {
      setError(err.message || 'Failed to load settings');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await masterService.updateSettings(settings);
      setSettings(updated);
      toast.success('Settings saved to Settings sheet');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="System Settings & Configuration"
        subtitle="Manage operational settings for emails, slots and registration limits"
      />

      {user?.role === ROLES.SUPER_ADMIN && <ArchiveCard />}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card title="Operational Settings">
          {loading ? (
            <SkeletonRows rows={4} />
          ) : error ? (
            <ErrorState message={error} onRetry={load} />
          ) : (
            <form onSubmit={handleSave} className="space-y-3 text-xs">
              {settings.map((s, idx) => (
                <div key={s.Key} className="rounded-lg border border-slate-200 p-3">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <div className="font-mono font-bold text-navy-800">{s.Key}</div>
                      <div className="text-[11px] text-slate-500">{s.Description}</div>
                    </div>
                    <input
                      type="text"
                      value={s.Value}
                      onChange={(e) => {
                        const val = e.target.value;
                        setSettings((prev) => prev.map((item, i) => (i === idx ? { ...item, Value: val } : item)));
                      }}
                      className="w-40 rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm font-medium"
                    />
                  </div>
                </div>
              ))}
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={load} className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-2 font-medium">
                  <RefreshCw className="h-3.5 w-3.5" /> Reload
                </button>
                <button type="submit" disabled={saving} className="inline-flex items-center gap-1.5 rounded-lg bg-navy-700 px-4 py-2 font-semibold text-white hover:bg-navy-800">
                  <Save className="h-3.5 w-3.5" /> {saving ? 'Saving...' : 'Save Settings'}
                </button>
              </div>
            </form>
          )}
        </Card>

        <Card title="Central Deployment Config (src/config/appConfig.js)">
          <dl className="space-y-2.5 text-xs">
            <div className="flex justify-between border-b border-slate-100 pb-2"><dt className="text-slate-500">Organization Name</dt><dd className="font-semibold">{appConfig.ORGANIZATION_NAME}</dd></div>
            <div className="flex justify-between border-b border-slate-100 pb-2"><dt className="text-slate-500">Admin Email</dt><dd className="font-semibold">{appConfig.ADMIN_EMAIL}</dd></div>
            <div className="flex justify-between border-b border-slate-100 pb-2"><dt className="text-slate-500">Time Zone / Date Format</dt><dd className="font-semibold">{appConfig.TIME_ZONE} • {appConfig.DATE_FORMAT}</dd></div>
          </dl>

          <div className="mt-5 flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs">
            <div>
              <div className="font-semibold text-navy-900">Active Data Mode</div>
              <div className="text-slate-500">{previewMode ? 'Preview Mode (In-memory Demo Data)' : 'Live data'}</div>
            </div>
            <button
              type="button"
              onClick={() => togglePreviewMode(!previewMode)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-semibold text-navy-700 hover:bg-slate-100"
            >
              Switch to {previewMode ? 'Live Mode' : 'Preview Mode'}
            </button>
          </div>
        </Card>
      </div>
    </div>
  );
}
