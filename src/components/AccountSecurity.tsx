import { useEffect, useState, type FormEvent } from 'react';
import {
  CircleAlert as AlertCircle,
  CircleCheck as CheckCircle2,
  Eye,
  EyeOff,
  Hash,
  KeyRound,
  Loader as Loader2,
  Mail,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import {
  updateLoginEmail,
  updateLoginPassword,
  verifyCurrentPassword,
  hasLoginPin,
  setLoginPin,
  errorMessage,
} from '@/lib/account';
import { createSecondaryClient } from '@/lib/supabase';

const inputClass =
  'mt-1.5 block w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm text-gray-900 placeholder-gray-400 outline-none transition focus:border-brand-600 focus:ring-2 focus:ring-brand-600/20';
const labelClass = 'block text-sm font-medium text-gray-700';

function EyeToggle({
  show,
  onToggle,
  ariaLabel,
}: {
  show: boolean;
  onToggle: () => void;
  ariaLabel: string;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1.5 text-gray-400 transition hover:text-gray-600"
      aria-label={ariaLabel}
    >
      {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
    </button>
  );
}

function Feedback({ kind, message }: { kind: 'success' | 'error'; message: string }) {
  return (
    <div
      className={`flex items-start gap-2 rounded-lg px-3 py-2.5 text-sm ${
        kind === 'success' ? 'bg-green-50 text-green-800' : 'bg-brand-50 text-brand-800'
      }`}
    >
      {kind === 'success' ? (
        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-green-600" />
      ) : (
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
      )}
      <span>{message}</span>
    </div>
  );
}

export default function AccountSecurity() {
  const { user } = useAuth();
  const toast = useToast();

  const [newEmail, setNewEmail] = useState('');
  const [savingEmail, setSavingEmail] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordFeedback, setPasswordFeedback] = useState<{
    kind: 'success' | 'error';
    message: string;
  } | null>(null);

  const [pinExists, setPinExists] = useState<boolean | null>(null);
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [showNewPin, setShowNewPin] = useState(false);
  const [showConfirmPin, setShowConfirmPin] = useState(false);
  const [savingPin, setSavingPin] = useState(false);

  useEffect(() => {
    setNewEmail(user?.email ?? '');
    (async () => {
      try {
        setPinExists(await hasLoginPin());
      } catch {
        setPinExists(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  async function handleEmailSubmit(e: FormEvent) {
    e.preventDefault();
    const email = newEmail.trim();
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      toast.error('Enter a valid email address.');
      return;
    }
    if (email.toLowerCase() === (user?.email ?? '').toLowerCase()) {
      toast.info('This is already your current email.');
      return;
    }
    setSavingEmail(true);
    try {
      await updateLoginEmail(email);
      toast.success('Confirmation sent. Check your new inbox to confirm the change.');
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSavingEmail(false);
    }
  }

  async function handlePasswordSubmit(e: FormEvent) {
    e.preventDefault();
    setPasswordFeedback(null);
    if (!user?.email) return;
    if (newPassword.length < 6) {
      setPasswordFeedback({ kind: 'error', message: 'Password must be at least 6 characters.' });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordFeedback({ kind: 'error', message: 'Passwords do not match.' });
      return;
    }
    setSavingPassword(true);
    try {
      const client = createSecondaryClient();
      const { error: checkError } = await client.auth.signInWithPassword({
        email: user.email,
        password: currentPassword,
      });
      if (checkError) {
        setPasswordFeedback({ kind: 'error', message: 'Current password is incorrect.' });
        return;
      }
      await updateLoginPassword(newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPasswordFeedback({ kind: 'success', message: 'Password updated successfully.' });
      toast.success('Password updated.');
    } catch (err) {
      setPasswordFeedback({ kind: 'error', message: errorMessage(err) });
    } finally {
      setSavingPassword(false);
    }
  }

  async function handlePinSubmit(e: FormEvent) {
    e.preventDefault();
    if (!/^\d{6}$/.test(newPin)) {
      toast.error('PIN must be exactly 6 digits.');
      return;
    }
    if (newPin !== confirmPin) {
      toast.error('PINs do not match.');
      return;
    }
    setSavingPin(true);
    try {
      await setLoginPin(newPin);
      setNewPin('');
      setConfirmPin('');
      setPinExists(true);
      toast.success('Login PIN saved. You can now sign in with Email + PIN.');
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSavingPin(false);
    }
  }

  const pinInput = (value: string, onChange: (v: string) => void, id: string) => (
    <input
      id={id}
      type="text"
      inputMode="numeric"
      autoComplete="off"
      maxLength={6}
      required
      value={value}
      onChange={(e) => onChange(e.target.value.replace(/\D/g, '').slice(0, 6))}
      placeholder="6 digits"
      className={`${inputClass} tracking-[0.3em]`}
    />
  );

  return (
    <section className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-gray-200 lg:col-span-2">
      <div className="flex items-center gap-2">
        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
          <ShieldCheck className="h-4.5 w-4.5" />
        </span>
        <div>
          <h2 className="text-base font-bold text-gray-900">Account &amp; Security</h2>
          <p className="text-xs text-gray-500">
            Update your sign-in email, password, and 6-digit login PIN.
          </p>
        </div>
      </div>

      <div className="mt-5 grid gap-6 lg:grid-cols-3">
        {/* Update Email */}
        <form onSubmit={handleEmailSubmit} className="space-y-4">
          <div className="flex items-center gap-2">
            <Mail className="h-4 w-4 text-gray-500" />
            <h3 className="text-sm font-semibold text-gray-900">Update Email</h3>
          </div>
          <div>
            <label htmlFor="account-email" className={labelClass}>
              New Email
            </label>
            <input
              id="account-email"
              type="email"
              required
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              placeholder="you@example.com"
              className={inputClass}
            />
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={savingEmail}
              className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {savingEmail ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />}
              {savingEmail ? 'Saving…' : 'Update Email'}
            </button>
          </div>
        </form>

        {/* Change Password */}
        <form onSubmit={handlePasswordSubmit} className="space-y-4">
          <div className="flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-gray-500" />
            <h3 className="text-sm font-semibold text-gray-900">Change Password</h3>
          </div>
          <div>
            <label htmlFor="account-current-password" className={labelClass}>
              Current Password
            </label>
            <div className="relative">
              <input
                id="account-current-password"
                type={showCurrentPassword ? 'text' : 'password'}
                required
                autoComplete="current-password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Enter your current password"
                className={`${inputClass} pr-10`}
              />
              <EyeToggle
                show={showCurrentPassword}
                onToggle={() => setShowCurrentPassword((v) => !v)}
                ariaLabel={showCurrentPassword ? 'Hide current password' : 'Show current password'}
              />
            </div>
          </div>
          <div>
            <label htmlFor="account-new-password" className={labelClass}>
              New Password
            </label>
            <div className="relative">
              <input
                id="account-new-password"
                type={showNewPassword ? 'text' : 'password'}
                required
                minLength={6}
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="At least 6 characters"
                className={`${inputClass} pr-10`}
              />
              <EyeToggle
                show={showNewPassword}
                onToggle={() => setShowNewPassword((v) => !v)}
                ariaLabel={showNewPassword ? 'Hide new password' : 'Show new password'}
              />
            </div>
          </div>
          <div>
            <label htmlFor="account-confirm-password" className={labelClass}>
              Confirm New Password
            </label>
            <div className="relative">
              <input
                id="account-confirm-password"
                type={showConfirmPassword ? 'text' : 'password'}
                required
                minLength={6}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter your new password"
                className={`${inputClass} pr-10`}
              />
              <EyeToggle
                show={showConfirmPassword}
                onToggle={() => setShowConfirmPassword((v) => !v)}
                ariaLabel={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
              />
            </div>
          </div>
          {passwordFeedback && <Feedback kind={passwordFeedback.kind} message={passwordFeedback.message} />}
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={savingPassword}
              className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {savingPassword ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
              {savingPassword ? 'Updating…' : 'Update Password'}
            </button>
          </div>
        </form>

        {/* 6-Digit PIN */}
        <form onSubmit={handlePinSubmit} className="space-y-4">
          <div className="flex items-center gap-2">
            <Hash className="h-4 w-4 text-gray-500" />
            <h3 className="text-sm font-semibold text-gray-900">6-Digit Login PIN</h3>
          </div>
          <p className="text-xs text-gray-400">
            {pinExists === null
              ? 'Checking PIN status…'
              : pinExists
                ? 'A PIN is set. Enter a new one to change it.'
                : 'No PIN set yet. Create one to enable PIN sign-in.'}
          </p>
          <div>
            <label htmlFor="account-new-pin" className={labelClass}>
              New PIN
            </label>
            <div className="relative">
              {pinInput(newPin, setNewPin, 'account-new-pin')}
              <EyeToggle
                show={showNewPin}
                onToggle={() => setShowNewPin((v) => !v)}
                ariaLabel={showNewPin ? 'Hide new PIN' : 'Show new PIN'}
              />
            </div>
          </div>
          <div>
            <label htmlFor="account-confirm-pin" className={labelClass}>
              Confirm PIN
            </label>
            <div className="relative">
              {pinInput(confirmPin, setConfirmPin, 'account-confirm-pin')}
              <EyeToggle
                show={showConfirmPin}
                onToggle={() => setShowConfirmPin((v) => !v)}
                ariaLabel={showConfirmPin ? 'Hide confirm PIN' : 'Show confirm PIN'}
              />
            </div>
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={savingPin}
              className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {savingPin ? <Loader2 className="h-4 w-4 animate-spin" /> : <Hash className="h-4 w-4" />}
              {savingPin ? 'Saving…' : pinExists ? 'Change PIN' : 'Set PIN'}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
