import React, { useState } from 'react';
import { KeyRound, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { masterService } from '../../services/masterService';

/** Any signed-in user changes their own password. A security e-mail (never containing the password) is sent. */
export function ChangePasswordModal({ open, onClose }) {
  const [form, setForm] = useState({ CurrentPassword: '', NewPassword: '', Confirm: '' });
  const [saving, setSaving] = useState(false);
  if (!open) return null;

  const input = 'w-full rounded-lg border border-slate-300 px-3 py-2 text-sm';
  const submit = async (e) => {
    e.preventDefault();
    if (form.NewPassword.length < 8 || !/[A-Za-z]/.test(form.NewPassword) || !/\d/.test(form.NewPassword)) {
      return toast.error('New password needs 8+ characters with letters and numbers.');
    }
    if (form.NewPassword !== form.Confirm) return toast.error('New password and confirmation do not match.');
    setSaving(true);
    try {
      await masterService.changeMyPassword({ CurrentPassword: form.CurrentPassword, NewPassword: form.NewPassword });
      toast.success('Password changed. A confirmation e-mail has been sent.');
      setForm({ CurrentPassword: '', NewPassword: '', Confirm: '' });
      onClose();
    } catch (err) {
      toast.error(err.message || 'Could not change password');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4" role="dialog" aria-modal="true" aria-label="Change password">
      <form onSubmit={submit} className="w-full max-w-sm space-y-3 rounded-xl bg-white p-6 text-xs shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-navy-700" />
            <h3 className="text-sm font-bold text-navy-900">Change my password</h3>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded p-1 text-slate-400 hover:bg-slate-100">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div>
          <label className="mb-1 block font-medium text-slate-700">Current password</label>
          <input type="password" required autoComplete="current-password" value={form.CurrentPassword} onChange={(e) => setForm((f) => ({ ...f, CurrentPassword: e.target.value }))} className={input} />
        </div>
        <div>
          <label className="mb-1 block font-medium text-slate-700">New password</label>
          <input type="password" required autoComplete="new-password" value={form.NewPassword} onChange={(e) => setForm((f) => ({ ...f, NewPassword: e.target.value }))} className={input} />
          <p className="mt-1 text-[11px] text-slate-500">At least 8 characters, letters and numbers.</p>
        </div>
        <div>
          <label className="mb-1 block font-medium text-slate-700">Confirm new password</label>
          <input type="password" required autoComplete="new-password" value={form.Confirm} onChange={(e) => setForm((f) => ({ ...f, Confirm: e.target.value }))} className={input} />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="rounded-lg border border-slate-300 px-3.5 py-2 font-medium text-slate-700">Cancel</button>
          <button type="submit" disabled={saving} className="rounded-lg bg-navy-700 px-4 py-2 font-semibold text-white hover:bg-navy-800 disabled:opacity-60">
            {saving ? 'Saving…' : 'Change password'}
          </button>
        </div>
      </form>
    </div>
  );
}
