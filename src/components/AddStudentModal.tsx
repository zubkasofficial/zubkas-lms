import { useEffect, useState, type FormEvent } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import Modal from '@/components/Modal';

export interface AddStudentFormValues {
  full_name: string;
  email: string;
  password: string;
  course_id: string;
  join_date: string;
}

interface AddStudentModalProps {
  open: boolean;
  courses: { id: string; title: string }[];
  saving: boolean;
  onClose: () => void;
  onSubmit: (values: AddStudentFormValues) => void;
}

const inputClass =
  'mt-1.5 block w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm text-gray-900 placeholder-gray-400 outline-none transition focus:border-brand-600 focus:ring-2 focus:ring-brand-600/20';
const labelClass = 'block text-sm font-medium text-gray-700';

export default function AddStudentModal({
  open,
  courses,
  saving,
  onClose,
  onSubmit,
}: AddStudentModalProps) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [courseId, setCourseId] = useState('');
  const [joinDate, setJoinDate] = useState(() => todayIso());
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setFullName('');
    setEmail('');
    setPassword('');
    setCourseId(courses[0]?.id ?? '');
    setJoinDate(todayIso());
    setFormError(null);
  }, [open, courses]);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);

    if (!courseId) {
      setFormError('Please select a course.');
      return;
    }
    if (password.length < 6) {
      setFormError('Password must be at least 6 characters.');
      return;
    }
    if (!joinDate) {
      setFormError('Please pick a join date.');
      return;
    }

    onSubmit({
      full_name: fullName.trim(),
      email: email.trim(),
      password,
      course_id: courseId,
      join_date: joinDate,
    });
  }

  return (
    <Modal open={open} onClose={onClose} title="Add & Enroll Student">
      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label htmlFor="student-name" className={labelClass}>
            Full Name
          </label>
          <input
            id="student-name"
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="e.g. Priya Sharma"
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="student-email" className={labelClass}>
            Email
          </label>
          <input
            id="student-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="student@example.com"
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="student-password" className={labelClass}>
            Password
          </label>
          <div className="relative">
            <input
              id="student-password"
              type={showPassword ? 'text' : 'password'}
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 6 characters"
              className={`${inputClass} pr-11`}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-gray-400 transition hover:text-gray-600"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          <p className="mt-1.5 text-xs text-gray-400">
            Share this with the student — they use it to sign in.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="student-course" className={labelClass}>
              Select Course
            </label>
            <select
              id="student-course"
              required
              value={courseId}
              onChange={(e) => setCourseId(e.target.value)}
              className={inputClass}
            >
              <option value="" disabled>
                Choose a course…
              </option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="student-join-date" className={labelClass}>
              Join Date
            </label>
            <input
              id="student-join-date"
              type="date"
              required
              value={joinDate}
              onChange={(e) => setJoinDate(e.target.value)}
              className={inputClass}
            />
            <p className="mt-1.5 text-xs text-gray-400">
              Set any past or future date for late joiners.
            </p>
          </div>
        </div>

        {formError && (
          <div className="rounded-lg bg-brand-50 px-3 py-2.5 text-sm text-brand-800">
            {formError}
          </div>
        )}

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
            {saving ? 'Creating…' : 'Add & Enroll'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function todayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
