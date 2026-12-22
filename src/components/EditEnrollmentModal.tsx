import { useEffect, useState, type FormEvent } from 'react';
import Modal from '@/components/Modal';
import type { EnrollmentStatus } from '@/lib/types';

export interface EditEnrollmentFormValues {
  join_date: string;
  status: EnrollmentStatus;
}

interface EditEnrollmentModalProps {
  open: boolean;
  initial: EditEnrollmentFormValues | null;
  saving: boolean;
  onClose: () => void;
  onSubmit: (values: EditEnrollmentFormValues) => void;
}

const inputClass =
  'mt-1.5 block w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm text-gray-900 outline-none transition focus:border-brand-600 focus:ring-2 focus:ring-brand-600/20';
const labelClass = 'block text-sm font-medium text-gray-700';

const statusOptions: { value: EnrollmentStatus; label: string }[] = [
  { value: 'active', label: 'Active' },
  { value: 'completed', label: 'Completed' },
  { value: 'dropped', label: 'Dropped' },
];

export default function EditEnrollmentModal({
  open,
  initial,
  saving,
  onClose,
  onSubmit,
}: EditEnrollmentModalProps) {
  const [joinDate, setJoinDate] = useState('');
  const [status, setStatus] = useState<EnrollmentStatus>('active');

  useEffect(() => {
    if (!open || !initial) return;
    setJoinDate(initial.join_date);
    setStatus(initial.status);
  }, [open, initial]);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!joinDate) return;
    onSubmit({ join_date: joinDate, status });
  }

  return (
    <Modal open={open} onClose={onClose} title="Edit Enrollment">
      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label htmlFor="edit-join-date" className={labelClass}>
            Join Date
          </label>
          <input
            id="edit-join-date"
            type="date"
            required
            value={joinDate}
            onChange={(e) => setJoinDate(e.target.value)}
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="edit-status" className={labelClass}>
            Status
          </label>
          <select
            id="edit-status"
            value={status}
            onChange={(e) => setStatus(e.target.value as EnrollmentStatus)}
            className={inputClass}
          >
            {statusOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex justify-end gap-3 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-4 py-2.5 text-sm font-semibold text-gray-600 transition hover:bg-gray-100"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? 'Saving…' : 'Save changes'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
