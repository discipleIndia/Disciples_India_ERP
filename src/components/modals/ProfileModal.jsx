import React, { useEffect, useState } from 'react';
import { UserRound, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { masterService } from '../../services/masterService';
import { useAuth } from '../../context/AuthContext';

/** Every signed-in user edits their own name and mobile number. (E-mail is the login id - only the admin can change it.) */
export function ProfileModal({ open, onClose }) {
  const { user, updateProfile } = useAuth();
  const [form, setForm] = useState({ Name: '', Phone: '' });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) setForm({ Name: user?.name || '', Phone: user?.phone || '' });
  }, [open, user]);

  if (!open) return null;
  const input = 'w-full rounded-lg border border-slate-300 px-3 py-2 text-sm';

  const submit = async (e) => {
    e.preventDefault();
    if (!form.Name.trim()) return toast.error('Please enter your name.');
    if (form.Phone.length !== 10) return toast.error('Please enter a valid 10-digit mobile number.');
    setSaving(true);
    try {
      const res = await masterService.updateMyProfile({ Name: form.Name.trim(), Phone: form.Phone });
      updateProfile({ name: res.Name, phone: res.Phone });
      toast.success('Profile updated');
      onClose();
    } catch (err) {
      toast.error(err.message || 'Could not update profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4" role="dialog" aria-modal="true" aria-label="My profile">
      <form onSubmit={submit} className="w-full max-w-sm space-y-3 rounded-xl bg-white p-6 text-xs shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <UserRound className="h-4 w-4 text-navy-700" />
            <h3 className="text-sm font-bold text-navy-900">My profile</h3>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded p-1 text-slate-400 hover:bg-slate-100">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div>
          <label className="mb-1 block font-medium text-slate-700">Full name</label>
          <input type="text" required value={form.Name} onChange={(e) => setForm((f) => ({ ...f, Name: e.target.value }))} className={input} />
        </div>
        <div>
          <label className="mb-1 block font-medium text-slate-700">Mobile number</label>
          <input type="tel" required maxLength={10} value={form.Phone} onChange={(e) => setForm((f) => ({ ...f, Phone: e.target.value.replace(/\D/g, '') }))} className={input} />
          <p className="mt-1 text-[11px] text-slate-500">Candidates see your name and mobile number in their emails.</p>
        </div>
        <div>
          <label className="mb-1 block font-medium text-slate-700">Login e-mail</label>
          <input type="email" value={user?.email || ''} disabled className={`${input} bg-slate-50 text-slate-500`} />
          <p className="mt-1 text-[11px] text-slate-500">Only the admin can change the login e-mail.</p>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="rounded-lg border border-slate-300 px-4 py-2 font-medium text-slate-700 hover:bg-slate-50">Cancel</button>
          <button type="submit" disabled={saving} className="rounded-lg bg-navy-700 px-4 py-2 font-semibold text-white hover:bg-navy-800 disabled:opacity-60">
            {saving ? 'Saving…' : 'Save'}
          </button>
        </div>
      </form>
    </div>
  );
}
