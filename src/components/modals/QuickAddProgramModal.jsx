import React, { useEffect, useState } from 'react';
import { BookOpen, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { masterService } from '../../services/masterService';
import { invalidateMasterCache } from '../../hooks/useMasterData';

const EMPTY = {
  ProgramCode: '',
  Name: '',
  Description: '',
  Duration: '4 Months',
  Eligibility: '',
  TrainingDurationMonths: 4,
  AssessmentRequired: true,
  Active: true,
  DashboardCode: '',
  CounsellorID: '',
  CounsellorName: '',
  ApplicationFee: 0,
  ProgramFee: 0,
  IsOther: false,
};

/** Staff shortcut (from the student form) to add a new course under a dashboard and assign its counsellor. */
export function QuickAddProgramModal({ open, onClose, onCreated }) {
  const [form, setForm] = useState(EMPTY);
  const [dashboards, setDashboards] = useState([]);
  const [counsellors, setCounsellors] = useState([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    masterService.getDashboards().then((d) => setDashboards(d || [])).catch(() => {});
    masterService
      .getEmployees()
      .then((emps) =>
        setCounsellors(
          (emps || []).filter(
            (e) =>
              ['Counsellor', 'Employee', 'Super Admin'].includes(e.Role) &&
              String(e.Active).toLowerCase() !== 'false' &&
              String(e.ApprovalStatus || 'Approved') === 'Approved'
          )
        )
      )
      .catch(() => {});
  }, [open]);

  if (!open) return null;

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.Name.trim()) return toast.error('Program Name is required.');
    if (!form.DashboardCode) return toast.error('Please choose the dashboard this program belongs to.');
    setSaving(true);
    try {
      const counsellor = counsellors.find((c) => c.EmployeeID === form.CounsellorID);
      const created = await masterService.saveProgram({
        ...form,
        Name: form.Name.trim(),
        ProgramCode: form.ProgramCode.trim(),
        CounsellorName: counsellor?.Name || '',
      });
      invalidateMasterCache();
      toast.success(`Added program: ${created.Name} (${created.ProgramCode})`);
      setForm(EMPTY);
      onCreated?.(created);
      onClose();
    } catch (err) {
      toast.error(err.message || 'Failed to add program');
    } finally {
      setSaving(false);
    }
  };

  const input = 'w-full rounded-lg border border-slate-300 px-3 py-2 text-sm';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4" role="dialog" aria-modal="true" aria-label="Add program">
      <form onSubmit={handleSave} className="w-full max-w-md space-y-3 rounded-xl bg-white p-6 text-xs shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-navy-700" />
            <h3 className="text-sm font-bold text-navy-900">Add New Program</h3>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded p-1 text-slate-400 hover:bg-slate-100">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div>
          <label className="mb-1 block font-medium text-slate-700">Dashboard *</label>
          <select required value={form.DashboardCode} onChange={(e) => setForm((f) => ({ ...f, DashboardCode: e.target.value }))} className={input}>
            <option value="">Select dashboard…</option>
            {dashboards.map((d) => (
              <option key={d.DashboardCode} value={d.DashboardCode}>
                {d.DashboardName} ({d.DashboardCode})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block font-medium text-slate-700">Program Name *</label>
          <input type="text" required placeholder="e.g. Digital Banking & Operations" value={form.Name} onChange={(e) => setForm((f) => ({ ...f, Name: e.target.value }))} className={input} />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="mb-1 block font-medium text-slate-700">Program ID (optional)</label>
            <input
              type="text"
              placeholder="Auto if blank"
              value={form.ProgramCode}
              onChange={(e) => setForm((f) => ({ ...f, ProgramCode: e.target.value.toUpperCase() }))}
              className={`${input} font-mono`}
            />
          </div>
          <div>
            <label className="mb-1 block font-medium text-slate-700">Counsellor</label>
            <select value={form.CounsellorID} onChange={(e) => setForm((f) => ({ ...f, CounsellorID: e.target.value }))} className={input}>
              <option value="">— Not assigned —</option>
              {counsellors.map((c) => (
                <option key={c.EmployeeID} value={c.EmployeeID}>
                  {c.Name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="rounded-lg border border-slate-300 px-3.5 py-2 font-medium text-slate-700">
            Cancel
          </button>
          <button type="submit" disabled={saving} className="rounded-lg bg-navy-700 px-4 py-2 font-semibold text-white hover:bg-navy-800 disabled:opacity-60">
            {saving ? 'Saving…' : 'Save Program'}
          </button>
        </div>
      </form>
    </div>
  );
}
