import React, { useState } from 'react';
import { Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { masterService } from '../../services/masterService';
import { ConfirmModal } from '../modals/ConfirmModal';
import { ROLES } from '../../utils/constants';

/** Super Admin only: removes one history entry (counselling, follow-up, L1/L2 result). Renders nothing for everyone else. */
export default function DeleteHistoryButton({ idField, id, label = 'record', onDone }) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  if (user?.role !== ROLES.SUPER_ADMIN || !id) return null;

  const run = async () => {
    setBusy(true);
    try {
      await masterService.deleteHistoryRecord({ [idField]: id });
      toast.success('Deleted');
      setOpen(false);
      if (onDone) await onDone();
    } catch (err) {
      toast.error(err?.message || 'Could not delete. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        title={`Delete ${label}`}
        aria-label={`Delete ${label}`}
        className="inline-flex items-center gap-1 rounded-md border border-red-200 px-2 py-1 text-[11px] font-medium text-red-600 hover:bg-red-50"
      >
        <Trash2 className="h-3.5 w-3.5" /> Delete
      </button>
      <ConfirmModal
        open={open}
        title={`Delete ${label}?`}
        message="This permanently removes the entry from the history. This cannot be undone."
        confirmLabel="Delete"
        variant="danger"
        loading={busy}
        onConfirm={run}
        onCancel={() => setOpen(false)}
      />
    </>
  );
}
