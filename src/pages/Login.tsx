import { useState, useEffect, useRef, type FormEvent } from 'react';
import { GraduationCap, Mail, Lock, CircleAlert as AlertCircle, Eye, EyeOff, ArrowRight, Layers, TrendingUp, MonitorPlay, UsersRound, ShieldCheck, KeyRound, CircleCheck as CheckCircle2, ArrowLeft, RefreshCw } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { supabase, createSecondaryClient, type SecondaryClient } from '@/lib/supabase';
import OtpInput from '@/components/OtpInput';
import Footer from '@/components/Footer';
import InstallAppButton from '@/components/InstallAppButton';
const logoColor = '/zubkas_icon_hd_new.png';
const logoWhite = '/zubkas_icon_hd_white.png';

const features = [
  {
    icon: Layers,
    title: 'Structured Course & Phase Management',
    text: 'Organize curriculum into phases and daily topics with ease.',
  },
  {
    icon: TrendingUp,
    title: 'Real-time Student Progress & Delay Tracking',
    text: 'Spot who is on track, ahead, or falling behind instantly.',
  },
  {
    icon: MonitorPlay,
    title: 'Self-Service Student Portal & Completion Controls',
    text: 'Students track lessons and mark topics complete themselves.',
  },
  {
    icon: UsersRound,
    title: 'Role-Based Admin & Student Dashboards',
    text: 'Tailored views for administrators and learners alike.',
  },
];

type LoginTab = 'password' | 'otp';
type ForgotStep = 'email' | 'otp' | 'reset';

const RESEND_COOLDOWN_SECONDS = 30;

export default function Login({ onBackToHome }: { onBackToHome?: () => void }) {
  const { signIn } = useAuth();
  const [tab, setTab] = useState<LoginTab>('password');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(() => {
    try {
      return window.localStorage.getItem('zubkas_remember') === '1';
    } catch {
      return false;
    }
  });
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  // Email OTP sign-in state
  const [otpEmail, setOtpEmail] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [otpError, setOtpError] = useState<string | null>(null);
  const [otpSuccess, setOtpSuccess] = useState<string | null>(null);
  const [otpBusy, setOtpBusy] = useState(false);
  const [otpCooldown, setOtpCooldown] = useState(0);

  // Forgot password flow state
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotStep, setForgotStep] = useState<ForgotStep>('email');
  const [forgotEmail, setForgotEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [forgotError, setForgotError] = useState<string | null>(null);
  const [forgotSuccess, setForgotSuccess] = useState<string | null>(null);
  const [forgotBusy, setForgotBusy] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  // Holds the throwaway client that verified the recovery code, so the password
  // update in step 3 reuses the same in-memory session.
  const recoveryClientRef = useRef<SecondaryClient | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem('zubkas_remember', remember ? '1' : '0');
    } catch {
      /* storage unavailable */
    }
  }, [remember]);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setInterval(
      () => setResendCooldown((s) => (s <= 1 ? 0 : s - 1)),
      1000,
    );
    return () => window.clearInterval(timer);
  }, [resendCooldown]);

  useEffect(() => {
    if (otpCooldown <= 0) return;
    const timer = window.setInterval(
      () => setOtpCooldown((s) => (s <= 1 ? 0 : s - 1)),
      1000,
    );
    return () => window.clearInterval(timer);
  }, [otpCooldown]);

  function openForgot() {
    recoveryClientRef.current = null;
    setError(null);
    setForgotOpen(true);
    setForgotStep('email');
    setForgotEmail(email);
    setOtp('');
    setNewPassword('');
    setConfirmPassword('');
    setForgotError(null);
    setForgotSuccess(null);
    setResendCooldown(0);
  }

  function closeForgot() {
    setForgotOpen(false);
  }

  function backToSignIn() {
    closeForgot();
    setTab('password');
  }

  async function handleSendOtp() {
    setForgotError(null);
    setForgotSuccess(null);
    const target = forgotEmail.trim();
    if (!/^\S+@\S+\.\S+$/.test(target)) {
      setForgotError('Enter a valid email address.');
      return;
    }
    if (!supabase) {
      setForgotError('Sign-in service is not configured.');
      return;
    }
    setForgotBusy(true);
    try {
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(target);
      if (resetError) throw new Error(resetError.message);
      setForgotStep('otp');
      setOtp('');
      setResendCooldown(RESEND_COOLDOWN_SECONDS);
      setForgotSuccess(`We sent a 6-digit code to ${target}. It may take a minute to arrive.`);
    } catch (err) {
      setForgotError(err instanceof Error ? err.message : 'Could not send the code.');
    } finally {
      setForgotBusy(false);
    }
  }

  async function handleResendOtp() {
    if (resendCooldown > 0) return;
    await handleSendOtp();
  }

  async function handleVerifyOtp() {
    setForgotError(null);
    setForgotSuccess(null);
    if (!/^\d{6}$/.test(otp)) {
      setForgotError('Enter the full 6-digit code.');
      return;
    }
    setForgotBusy(true);
    try {
      const recoveryClient = createSecondaryClient();
      recoveryClientRef.current = recoveryClient;
      const { error: verifyError } = await recoveryClient.auth.verifyOtp({
        email: forgotEmail.trim(),
        token: otp,
        type: 'recovery',
      });
      if (verifyError) throw new Error(verifyError.message);
      setForgotStep('reset');
      setNewPassword('');
      setConfirmPassword('');
      setForgotSuccess('Code verified. Choose a new password.');
    } catch (err) {
      setForgotError(err instanceof Error ? err.message : 'Could not verify the code.');
    } finally {
      setForgotBusy(false);
    }
  }

  async function handleUpdatePassword(e: FormEvent) {
    e.preventDefault();
    setForgotError(null);
    setForgotSuccess(null);
    if (newPassword.length < 6) {
      setForgotError('Password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setForgotError('Passwords do not match.');
      return;
    }
    setForgotBusy(true);
    try {
      const recoveryClient = recoveryClientRef.current ?? createSecondaryClient();
      const { error: updateError } = await recoveryClient.auth.updateUser({
        password: newPassword,
      });
      if (updateError) throw new Error(updateError.message);
      setForgotSuccess('Password updated. You can now sign in with your new password.');
      recoveryClientRef.current = null;
      window.setTimeout(backToSignIn, 1800);
    } catch (err) {
      setForgotError(err instanceof Error ? err.message : 'Could not update the password.');
    } finally {
      setForgotBusy(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    const { error: signInError } = await signIn(email.trim(), password);
    if (signInError) setError(signInError);
    setSubmitting(false);
  }

  function friendlyOtpError(message: string): string {
    if (/not found|not registered|sign.?up|disabled|allowed/i.test(message)) {
      return "We couldn't find an account with that email. Check the address or sign in with your password.";
    }
    if (/invalid|expired/i.test(message)) {
      return 'That code is invalid or has expired. Request a new one and try again.';
    }
    return message;
  }

  async function handleOtpSend() {
    setOtpError(null);
    setOtpSuccess(null);
    const target = otpEmail.trim();
    if (!/^\S+@\S+\.\S+$/.test(target)) {
      setOtpError('Enter a valid email address.');
      return;
    }
    if (!supabase) {
      setOtpError('Sign-in service is not configured.');
      return;
    }
    setOtpBusy(true);
    try {
      const { error } = await supabase.auth.signInWithOtp({
        email: target,
        options: { shouldCreateUser: false },
      });
      if (error) throw new Error(friendlyOtpError(error.message));
      setOtpSent(true);
      setOtpCode('');
      setOtpCooldown(RESEND_COOLDOWN_SECONDS);
      setOtpSuccess('A 6-digit login code has been sent to your email.');
    } catch (err) {
      setOtpError(err instanceof Error ? err.message : 'Could not send the code.');
    } finally {
      setOtpBusy(false);
    }
  }

  async function handleOtpResend() {
    if (otpCooldown > 0) return;
    await handleOtpSend();
  }

  async function handleOtpVerify() {
    setOtpError(null);
    setOtpSuccess(null);
    if (!/^\d{6}$/.test(otpCode)) {
      setOtpError('Enter the full 6-digit code.');
      return;
    }
    if (!supabase) {
      setOtpError('Sign-in service is not configured.');
      return;
    }
    setOtpBusy(true);
    try {
      const { error } = await supabase.auth.verifyOtp({
        email: otpEmail.trim(),
        token: otpCode,
        type: 'email',
      });
      if (error) throw new Error(friendlyOtpError(error.message));
      // The auth listener picks up the new session and renders the dashboard.
    } catch (err) {
      setOtpError(err instanceof Error ? err.message : 'Could not verify the code.');
    } finally {
      setOtpBusy(false);
    }
  }

  const tabButtonClass = (active: boolean) =>
    `inline-flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition ${
      active
        ? 'bg-brand-600 text-white shadow-sm'
        : 'text-gray-600 hover:bg-brand-50 hover:text-brand-700'
    }`;

  const forgotTitle =
    forgotStep === 'email'
      ? 'Reset Password'
      : forgotStep === 'otp'
        ? 'Enter Reset Code'
        : 'Choose New Password';

  return (
    <div className="flex min-h-screen flex-col bg-gray-100">
      <div className="flex flex-1 flex-col lg:flex-row">
        {/* Left brand panel */}
        <div className="relative overflow-hidden bg-brand-800 px-6 py-10 sm:px-8 lg:flex lg:w-[46%] lg:flex-col lg:justify-between xl:px-14">
          <div className="pointer-events-none absolute -left-24 -top-24 h-96 w-96 rounded-full bg-brand-700/60 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -right-24 h-96 w-96 rounded-full bg-brand-600/50 blur-3xl" />

          <div className="relative z-10">
            <div className="flex items-center gap-3">
              <img src={logoWhite} alt="ZUBKAS logo" className="h-11 w-11 rounded-xl" />
              <div className="leading-tight">
                <p className="text-lg font-bold tracking-tight text-white">ZUBKAS LMS</p>
                <p className="text-xs text-brand-100">Learning Management System</p>
              </div>
            </div>

            <h1 className="mt-8 max-w-md text-2xl font-bold leading-tight tracking-tight text-white lg:mt-10 xl:text-4xl">
              Empowering Student Learning &amp; Course Tracking with Intelligent
              Precision
            </h1>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-brand-100 xl:text-base">
              Manage courses, monitor student progress, and deliver structured
              learning from a single unified platform.
            </p>
          </div>

          <div className="relative z-10 mt-8 grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 sm:grid-cols-2 lg:mt-10">
            {features.map(({ icon: Icon, title, text }) => (
              <div
                key={title}
                className="rounded-2xl bg-white/10 p-4 ring-1 ring-white/20 backdrop-blur-sm transition hover:bg-white/15"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/20">
                  <Icon className="h-4.5 w-4.5 text-white" />
                </span>
                <p className="mt-3 text-sm font-semibold leading-snug text-white">{title}</p>
                <p className="mt-1 text-xs leading-relaxed text-brand-100">{text}</p>
              </div>
            ))}
          </div>

          <div className="relative z-10 mt-8 lg:mt-10">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-1.5 text-xs font-medium text-brand-100 ring-1 ring-white/20">
              <GraduationCap className="h-3.5 w-3.5" />
              Built by Zubkas Technology Private Limited
            </span>
          </div>
        </div>

        {/* Right form panel */}
        <div className="flex flex-1 items-center justify-center px-4 py-10 sm:px-8">
          <div className="w-full max-w-md">
            <div className="rounded-2xl bg-white p-7 shadow-sm ring-1 ring-gray-200 sm:p-9">
              {forgotOpen ? (
                /* ---------- Forgot password flow ---------- */
                <div>
                  <button
                    type="button"
                    onClick={backToSignIn}
                    className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-gray-500 transition hover:text-brand-700"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    Back to Sign In
                  </button>
                  <h2 className="text-xl font-bold text-gray-900">{forgotTitle}</h2>
                  <p className="mt-1 text-sm text-gray-500">
                    {forgotStep === 'email'
                      ? "Enter your registered email and we'll send you a 6-digit code."
                      : forgotStep === 'otp'
                        ? `Enter the 6-digit code sent to ${forgotEmail.trim()}.`
                        : 'Pick a new password for your account.'}
                  </p>

                  {forgotStep === 'email' && (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        void handleSendOtp();
                      }}
                      className="mt-7 space-y-5"
                    >
                      <div>
                        <label htmlFor="forgot-email" className="block text-sm font-medium text-gray-700">
                          Registered Email
                        </label>
                        <div className="relative mt-1.5">
                          <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                          <input
                            id="forgot-email"
                            type="email"
                            required
                            autoComplete="email"
                            value={forgotEmail}
                            onChange={(e) => setForgotEmail(e.target.value)}
                            placeholder="Enter your email"
                            className="block w-full rounded-lg border border-gray-300 py-2.5 pl-10 pr-3 text-sm text-gray-900 placeholder-gray-400 outline-none transition focus:border-brand-600 focus:ring-2 focus:ring-brand-600/20"
                          />
                        </div>
                        <p className="mt-1.5 text-xs text-gray-400">
                          The code is emailed as a 6-digit one-time password.
                        </p>
                      </div>

                      {forgotError && (
                        <div className="flex items-start gap-2 rounded-lg bg-brand-50 px-3 py-2.5 text-sm text-brand-800">
                          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
                          <span>{forgotError}</span>
                        </div>
                      )}
                      {forgotSuccess && (
                        <div className="flex items-start gap-2 rounded-lg bg-green-50 px-3 py-2.5 text-sm text-green-800">
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-green-600" />
                          <span>{forgotSuccess}</span>
                        </div>
                      )}

                      <button
                        type="submit"
                        disabled={forgotBusy}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-brand-600 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-600 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {forgotBusy ? 'Sending…' : 'Send OTP'}
                        {!forgotBusy && <ArrowRight className="h-4 w-4" />}
                      </button>
                    </form>
                  )}

                  {forgotStep === 'otp' && (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        void handleVerifyOtp();
                      }}
                      className="mt-7 space-y-5"
                    >
                      <div>
                        <label htmlFor="forgot-otp" className="block text-sm font-medium text-gray-700">
                          6-Digit Code
                        </label>
                        <div className="mt-1.5">
                          <OtpInput value={otp} onChange={setOtp} disabled={forgotBusy} autoFocus />
                        </div>
                      </div>

                      {forgotError && (
                        <div className="flex items-start gap-2 rounded-lg bg-brand-50 px-3 py-2.5 text-sm text-brand-800">
                          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
                          <span>{forgotError}</span>
                        </div>
                      )}
                      {forgotSuccess && (
                        <div className="flex items-start gap-2 rounded-lg bg-green-50 px-3 py-2.5 text-sm text-green-800">
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-green-600" />
                          <span>{forgotSuccess}</span>
                        </div>
                      )}

                      <div className="flex items-center justify-between text-sm">
                        <button
                          type="button"
                          onClick={() => void handleResendOtp()}
                          disabled={resendCooldown > 0 || forgotBusy}
                          className="inline-flex items-center gap-1.5 font-semibold text-brand-700 transition hover:text-brand-800 disabled:cursor-not-allowed disabled:text-gray-400"
                        >
                          <RefreshCw className={`h-3.5 w-3.5 ${forgotBusy ? 'animate-spin' : ''}`} />
                          {resendCooldown > 0
                            ? `Resend OTP in ${resendCooldown}s`
                            : 'Resend OTP'}
                        </button>
                      </div>

                      <button
                        type="submit"
                        disabled={forgotBusy}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-brand-600 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-600 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {forgotBusy ? 'Verifying…' : 'Verify OTP'}
                        {!forgotBusy && <ArrowRight className="h-4 w-4" />}
                      </button>
                    </form>
                  )}

                  {forgotStep === 'reset' && (
                    <form onSubmit={handleUpdatePassword} className="mt-7 space-y-5">
                      <div>
                        <label htmlFor="forgot-new-password" className="block text-sm font-medium text-gray-700">
                          New Password
                        </label>
                        <div className="relative mt-1.5">
                          <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                          <input
                            id="forgot-new-password"
                            type={showNewPassword ? 'text' : 'password'}
                            required
                            minLength={6}
                            autoComplete="new-password"
                            value={newPassword}
                            onChange={(e) => setNewPassword(e.target.value)}
                            placeholder="At least 6 characters"
                            className="block w-full rounded-lg border border-gray-300 py-2.5 pl-10 pr-11 text-sm text-gray-900 placeholder-gray-400 outline-none transition focus:border-brand-600 focus:ring-2 focus:ring-brand-600/20"
                          />
                          <button
                            type="button"
                            onClick={() => setShowNewPassword((v) => !v)}
                            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-gray-400 transition hover:text-gray-600"
                            aria-label={showNewPassword ? 'Hide new password' : 'Show new password'}
                          >
                            {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                          </button>
                        </div>
                      </div>

                      <div>
                        <label htmlFor="forgot-confirm-password" className="block text-sm font-medium text-gray-700">
                          Confirm Password
                        </label>
                        <div className="relative mt-1.5">
                          <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                          <input
                            id="forgot-confirm-password"
                            type={showConfirmPassword ? 'text' : 'password'}
                            required
                            minLength={6}
                            autoComplete="new-password"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            placeholder="Re-enter your new password"
                            className="block w-full rounded-lg border border-gray-300 py-2.5 pl-10 pr-11 text-sm text-gray-900 placeholder-gray-400 outline-none transition focus:border-brand-600 focus:ring-2 focus:ring-brand-600/20"
                          />
                          <button
                            type="button"
                            onClick={() => setShowConfirmPassword((v) => !v)}
                            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-gray-400 transition hover:text-gray-600"
                            aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                          >
                            {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                          </button>
                        </div>
                      </div>

                      {forgotError && (
                        <div className="flex items-start gap-2 rounded-lg bg-brand-50 px-3 py-2.5 text-sm text-brand-800">
                          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
                          <span>{forgotError}</span>
                        </div>
                      )}
                      {forgotSuccess && (
                        <div className="flex items-start gap-2 rounded-lg bg-green-50 px-3 py-2.5 text-sm text-green-800">
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-green-600" />
                          <span>{forgotSuccess}</span>
                        </div>
                      )}

                      <button
                        type="submit"
                        disabled={forgotBusy}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-brand-600 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-600 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {forgotBusy ? 'Updating…' : 'Update Password'}
                        {!forgotBusy && <ArrowRight className="h-4 w-4" />}
                      </button>
                    </form>
                  )}
                </div>
              ) : (
                /* ---------- Default sign-in tabs ---------- */
                <>
                  <div className="hidden items-center gap-3 lg:flex">
                    <img src={logoColor} alt="ZUBKAS logo" className="h-11 w-11 rounded-xl" />
                    <div className="leading-tight">
                      <p className="text-base font-bold tracking-tight text-gray-900">ZUBKAS LMS</p>
                      <p className="text-xs text-gray-500">Learning Management System</p>
                    </div>
                  </div>

                  <h2 className="mt-6 text-xl font-bold text-gray-900 lg:mt-8">Welcome Back</h2>
                  <p className="mt-1 text-sm text-gray-500">Sign in to access Zubkas LMS.</p>
                  {onBackToHome && (
                    <button
                      type="button"
                      onClick={onBackToHome}
                      className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 transition hover:text-brand-800 hover:underline"
                    >
                      <ArrowLeft className="h-4 w-4" />
                      Back to Home
                    </button>
                  )}

                  <div className="mt-5 flex gap-1.5 rounded-xl bg-gray-100 p-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setTab('password');
                        setError(null);
                      }}
                      className={tabButtonClass(tab === 'password')}
                    >
                      <Mail className="h-4 w-4" />
                      Email &amp; Password
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setTab('otp');
                        setOtpError(null);
                        setOtpSuccess(null);
                      }}
                      className={tabButtonClass(tab === 'otp')}
                    >
                      <ShieldCheck className="h-4 w-4" />
                      Email OTP
                    </button>
                  </div>

                  {tab === 'password' && (
                    <form onSubmit={handleSubmit} className="mt-7 space-y-5">
                      <div>
                        <label htmlFor="email" className="block text-sm font-medium text-gray-700">
                          Email
                        </label>
                        <div className="relative mt-1.5">
                          <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                          <input
                            id="email"
                            type="email"
                            required
                            autoComplete="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="Enter your email"
                            className="block w-full rounded-lg border border-gray-300 py-2.5 pl-10 pr-3 text-sm text-gray-900 placeholder-gray-400 outline-none transition focus:border-brand-600 focus:ring-2 focus:ring-brand-600/20"
                          />
                        </div>
                      </div>

                      <div>
                        <label htmlFor="password" className="block text-sm font-medium text-gray-700">
                          Password
                        </label>
                        <div className="relative mt-1.5">
                          <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                          <input
                            id="password"
                            type={showPassword ? 'text' : 'password'}
                            required
                            autoComplete="current-password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="Enter your password"
                            className="block w-full rounded-lg border border-gray-300 py-2.5 pl-10 pr-11 text-sm text-gray-900 placeholder-gray-400 outline-none transition focus:border-brand-600 focus:ring-2 focus:ring-brand-600/20"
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
                      </div>

                      {error && (
                        <div className="flex items-start gap-2 rounded-lg bg-brand-50 px-3 py-2.5 text-sm text-brand-800">
                          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
                          <span>{error}</span>
                        </div>
                      )}

                      <div className="flex items-center justify-between">
                        <label className="flex cursor-pointer items-center gap-2 text-sm text-gray-600">
                          <input
                            type="checkbox"
                            checked={remember}
                            onChange={(e) => setRemember(e.target.checked)}
                            className="h-4 w-4 rounded border-gray-300 accent-brand-600"
                          />
                          Remember me
                        </label>
                        <button
                          type="button"
                          onClick={openForgot}
                          className="text-sm font-semibold text-brand-700 transition hover:text-brand-800 hover:underline"
                        >
                          Forgot Password?
                        </button>
                      </div>

                      <button
                        type="submit"
                        disabled={submitting}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-brand-600 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-600 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {submitting ? 'Signing in…' : 'Sign In'}
                        {!submitting && <ArrowRight className="h-4 w-4" />}
                      </button>
                      <InstallAppButton variant="login" />
                      <div className="pt-1" />
                    </form>
                  )}

                  {tab === 'otp' && (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        void (otpSent ? handleOtpVerify() : handleOtpSend());
                      }}
                      className="mt-7 space-y-5"
                    >
                      {!otpSent ? (
                        <div>
                          <label htmlFor="otp-login-email" className="block text-sm font-medium text-gray-700">
                            Email
                          </label>
                          <div className="relative mt-1.5">
                            <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                            <input
                              id="otp-login-email"
                              type="email"
                              required
                              autoComplete="email"
                              value={otpEmail}
                              onChange={(e) => setOtpEmail(e.target.value)}
                              placeholder="Enter your email"
                              className="block w-full rounded-lg border border-gray-300 py-2.5 pl-10 pr-3 text-sm text-gray-900 placeholder-gray-400 outline-none transition focus:border-brand-600 focus:ring-2 focus:ring-brand-600/20"
                            />
                          </div>
                          <p className="mt-1.5 text-xs text-gray-400">
                            We&apos;ll email a one-time code. Only registered accounts can sign in.
                          </p>
                        </div>
                      ) : (
                        <div>
                          <label htmlFor="otp-login-code" className="block text-sm font-medium text-gray-700">
                            6-Digit Code
                          </label>
                          <div className="mt-1.5">
                            <OtpInput value={otpCode} onChange={setOtpCode} disabled={otpBusy} autoFocus />
                          </div>
                          <p className="mt-1.5 text-xs text-gray-400">
                            Sent to {otpEmail.trim()}. It may take a minute to arrive.
                          </p>
                        </div>
                      )}

                      {otpError && (
                        <div className="flex items-start gap-2 rounded-lg bg-brand-50 px-3 py-2.5 text-sm text-brand-800">
                          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
                          <span>{otpError}</span>
                        </div>
                      )}
                      {otpSuccess && (
                        <div className="flex items-start gap-2 rounded-lg bg-green-50 px-3 py-2.5 text-sm text-green-800">
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-green-600" />
                          <span>{otpSuccess}</span>
                        </div>
                      )}

                      {otpSent && (
                        <div className="text-sm">
                          <button
                            type="button"
                            onClick={() => void handleOtpResend()}
                            disabled={otpCooldown > 0 || otpBusy}
                            className="inline-flex items-center gap-1.5 font-semibold text-brand-700 transition hover:text-brand-800 disabled:cursor-not-allowed disabled:text-gray-400"
                          >
                            <RefreshCw className={`h-3.5 w-3.5 ${otpBusy ? 'animate-spin' : ''}`} />
                            {otpCooldown > 0 ? `Resend OTP in ${otpCooldown}s` : 'Resend OTP'}
                          </button>
                        </div>
                      )}

                      <button
                        type="submit"
                        disabled={otpBusy}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-brand-600 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-600 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {otpBusy
                          ? otpSent
                            ? 'Verifying…'
                            : 'Sending…'
                          : otpSent
                            ? 'Verify & Sign In'
                            : 'Send OTP'}
                        {!otpBusy && <ArrowRight className="h-4 w-4" />}
                      </button>
                    </form>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
}
