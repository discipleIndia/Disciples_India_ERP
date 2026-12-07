import React, { useCallback, useEffect, useState } from 'react';
import { Save, RefreshCw } from 'lucide-react';
import toast from 'react-hot-toast';
import { masterService } from '../services/masterService';
import { appConfig } from '../config/appConfig';
import { useAuth } from '../context/AuthContext';
import { Card, ErrorState, PageHeader, SkeletonRows } from '../components/common/UIPrimitives';

export function SettingsPage() {
  const { previewMode, togglePreviewMode } = useAuth();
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
        subtitle="Manage Spreadsheet Settings tab and inspect central appConfig.js deployment configuration"
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card title="Spreadsheet Operational Settings (Settings Tab)">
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

        <Card title="Central Deployment Config (src/config/appConfig.js)" subtitle="Edit src/config/appConfig.js to re-deploy to another Google account (SET-02 / NFR-09)">
          <dl className="space-y-2.5 text-xs">
            <div className="flex justify-between border-b border-slate-100 pb-2"><dt className="text-slate-500">Organization Name</dt><dd className="font-semibold">{appConfig.ORGANIZATION_NAME}</dd></div>
            <div className="flex justify-between border-b border-slate-100 pb-2"><dt className="text-slate-500">Admin Email</dt><dd className="font-semibold">{appConfig.ADMIN_EMAIL}</dd></div>
            <div className="flex justify-between border-b border-slate-100 pb-2"><dt className="text-slate-500">Google Sheet ID</dt><dd className="font-mono text-[11px]">{appConfig.GOOGLE_SHEET_ID}</dd></div>
            <div className="flex justify-between border-b border-slate-100 pb-2"><dt className="text-slate-500">Drive Folder ID</dt><dd className="font-mono text-[11px]">{appConfig.GOOGLE_DRIVE_FOLDER_ID}</dd></div>
            <div className="flex justify-between border-b border-slate-100 pb-2"><dt className="text-slate-500">Apps Script URL</dt><dd className="max-w-xs truncate font-mono text-[11px]">{appConfig.APPS_SCRIPT_URL}</dd></div>
            <div className="flex justify-between border-b border-slate-100 pb-2"><dt className="text-slate-500">Time Zone / Date Format</dt><dd className="font-semibold">{appConfig.TIME_ZONE} • {appConfig.DATE_FORMAT}</dd></div>
          </dl>

          <div className="mt-5 flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs">
            <div>
              <div className="font-semibold text-navy-900">Active Data Mode</div>
              <div className="text-slate-500">{previewMode ? 'Preview Mode (In-memory Demo Data)' : 'Live Google Sheets via Apps Script'}</div>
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
