import { useEffect, useState, type FormEvent } from 'react';
import { CircleAlert as AlertCircle, Building2, CircleCheck as CheckCircle2, Eye, EyeOff, KeyRound, Loader as Loader2, Save, UserRound } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { supabase } from '@/lib/supabase';
import Footer from '@/components/Footer';
import AccountSecurity from '@/components/AccountSecurity';

function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : 'Something went wrong.';
}

const inputClass =
  'mt-1.5 block w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm text-gray-900 placeholder-gray-400 outline-none transition focus:border-brand-600 focus:ring-2 focus:ring-brand-600/20';
const labelClass = 'block text-sm font-medium text-gray-700';

export default function SettingsPage() {
  const { profile, user } = useAuth();
  const toast = useToast();

  const [fullName, setFullName] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordFeedback, setPasswordFeedback] = useState<{
    kind: 'success' | 'error';
    message: string;
  } | null>(null);

  const [instituteName, setInstituteName] = useState('ZUBKAS LMS');
  const [savedInstituteName, setSavedInstituteName] = useState('ZUBKAS LMS');
  const [savingInstitute, setSavingInstitute] = useState(false);

  useEffect(() => {
    if (profile?.full_name) setFullName(profile.full_name);
  }, [profile?.full_name]);

  useEffect(() => {
    if (!supabase) return;
    (async () => {
      const { data, error } = await supabase
        .from('app_settings')
        .select('key, value')
        .in('key', ['institute_name']);
      if (!error && data) {
        for (const row of data as { key: string; value: string }[]) {
          if (row.key === 'institute_name' && row.value.trim()) {
            setInstituteName(row.value);
            setSavedInstituteName(row.value);
          }
        }
      }
    })();
  }, []);

  async function handleProfileSubmit(e: FormEvent) {
    e.preventDefault();
    if (!supabase) return;
    const name = fullName.trim();
    if (!name) {
      toast.error('Display name cannot be empty.');
      return;
    }
    setSavingProfile(true);
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ full_name: name })
        .eq('id', profile?.id ?? '');
      if (error) throw new Error(error.message);
      toast.success('Profile updated.');
      window.location.reload();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSavingProfile(false);
    }
  }

  async function handlePasswordSubmit(e: FormEvent) {
    e.preventDefault();
    setPasswordFeedback(null);
    if (!supabase) return;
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
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw new Error(error.message);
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

  async function handleInstituteSubmit(e: FormEvent) {
    e.preventDefault();
    if (!supabase) return;
    const name = instituteName.trim();
    if (!name) {
      toast.error('Institute name cannot be empty.');
      return;
    }
    setSavingInstitute(true);
    try {
      const { error } = await supabase
        .from('app_settings')
        .upsert(
          { key: 'institute_name', value: name, updated_at: new Date().toISOString() },
          { onConflict: 'key' },
        );
      if (error) throw new Error(error.message);
      setSavedInstituteName(name);
      toast.success('Institute name saved.');
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSavingInstitute(false);
    }
  }

  return (
    <div className="pb-0">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-gray-900">Settings</h1>
        <p className="mt-1 text-sm text-gray-500">
          Manage your admin profile, password, and basic LMS information.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Admin Profile */}
        <section className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-gray-200">
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
              <UserRound className="h-4.5 w-4.5" />
            </span>
            <h2 className="text-base font-bold text-gray-900">Admin Profile</h2>
          </div>
          <form onSubmit={handleProfileSubmit} className="mt-5 space-y-4">
            <div>
              <label htmlFor="settings-name" className={labelClass}>
                Display Name
              </label>
              <input
                id="settings-name"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. ZUBKAS Admin"
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="settings-email" className={labelClass}>
                Email
              </label>
              <input
                id="settings-email"
                type="email"
                value={profile?.email ?? user?.email ?? ''}
                disabled
                className="mt-1.5 block w-full cursor-not-allowed rounded-lg border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm text-gray-500"
              />
              <p className="mt-1.5 text-xs text-gray-400">
                Your sign-in email cannot be changed here.
              </p>
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={savingProfile}
                className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {savingProfile ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                {savingProfile ? 'Saving…' : 'Save Profile'}
              </button>
            </div>
          </form>
        </section>

        {/* Change Password */}
        <section className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-gray-200">
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
              <KeyRound className="h-4.5 w-4.5" />
            </span>
            <h2 className="text-base font-bold text-gray-900">Change Password</h2>
          </div>
          <form onSubmit={handlePasswordSubmit} className="mt-5 space-y-4">
            <div>
              <label htmlFor="settings-new-password" className={labelClass}>
                New Password
              </label>
              <div className="relative">
                <input
                  id="settings-new-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className={`${inputClass} pr-10`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1.5 text-gray-400 transition hover:text-gray-600"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
            <div>
              <label htmlFor="settings-confirm-password" className={labelClass}>
                Confirm New Password
              </label>
              <div className="relative">
                <input
                  id="settings-confirm-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter your new password"
                  className={`${inputClass} pr-10`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1.5 text-gray-400 transition hover:text-gray-600"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
            {passwordFeedback && (
              <div
                className={`flex items-start gap-2 rounded-lg px-3 py-2.5 text-sm ${
                  passwordFeedback.kind === 'success'
                    ? 'bg-green-50 text-green-800'
                    : 'bg-brand-50 text-brand-800'
                }`}
              >
                {passwordFeedback.kind === 'success' ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-green-600" />
                ) : (
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
                )}
                <span>{passwordFeedback.message}</span>
              </div>
            )}
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={savingPassword}
                className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {savingPassword ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <KeyRound className="h-4 w-4" />
                )}
                {savingPassword ? 'Updating…' : 'Update Password'}
              </button>
            </div>
          </form>
        </section>

        {/* Account & Security (email, password, PIN) */}
        <AccountSecurity />

        {/* LMS Info */}
        <section className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-gray-200 lg:col-span-2">
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
              <Building2 className="h-4.5 w-4.5" />
            </span>
            <h2 className="text-base font-bold text-gray-900">LMS Information</h2>
          </div>
          <div className="mt-5 grid gap-5 lg:grid-cols-2">
            <form onSubmit={handleInstituteSubmit} className="space-y-4">
              <div>
                <label htmlFor="settings-institute" className={labelClass}>
                  Institute Name
                </label>
                <input
                  id="settings-institute"
                  type="text"
                  required
                  value={instituteName}
                  onChange={(e) => setInstituteName(e.target.value)}
                  placeholder="e.g. ZUBKAS LMS"
                  className={inputClass}
                />
                <p className="mt-1.5 text-xs text-gray-400">
                  Shown in the LMS info section. Defaults to “ZUBKAS LMS”.
                </p>
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={savingInstitute}
                  className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {savingInstitute ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  {savingInstitute ? 'Saving…' : 'Save LMS Info'}
                </button>
              </div>
            </form>

            <div className="rounded-xl border border-gray-200 bg-gray-50/60 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                Footer Preview
              </p>
              <div className="mt-3 rounded-lg border border-gray-200 bg-white px-4 py-3">
                <p className="text-xs text-gray-500 sm:text-sm">
                  Powered by{' '}
                  <span className="font-semibold text-gray-700">{savedInstituteName}</span>
                </p>
                <p className="mt-0.5 text-xs text-gray-400">Learning Management System</p>
              </div>
              <p className="mt-2 text-xs text-gray-400">
                This mirrors how the footer will appear with your institute name.
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
