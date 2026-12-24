import { useState, useEffect, type FormEvent } from 'react';
import { GraduationCap, Mail, Lock, CircleAlert as AlertCircle, Eye, EyeOff, ArrowRight, Layers, TrendingUp, MonitorPlay, UsersRound, Hash, KeyRound } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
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

type LoginTab = 'password' | 'pin';

export default function Login() {
  const { signIn, signInWithPin } = useAuth();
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
  const [pinEmail, setPinEmail] = useState('');
  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [pinError, setPinError] = useState<string | null>(null);
  const [pinSubmitting, setPinSubmitting] = useState(false);

  useEffect(() => {
    try {
      window.localStorage.setItem('zubkas_remember', remember ? '1' : '0');
    } catch {
      /* storage unavailable */
    }
  }, [remember]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    const { error: signInError } = await signIn(email.trim(), password);
    if (signInError) setError(signInError);
    setSubmitting(false);
  }

  function handlePinSubmit(e: FormEvent) {
    e.preventDefault();
    setPinError(null);
    if (!/^\d{6}$/.test(pin)) {
      setPinError('Enter your 6-digit PIN.');
      return;
    }
    setPinSubmitting(true);
    signInWithPin(pinEmail.trim(), pin).then(({ error: signInError }) => {
      if (signInError) setPinError(signInError);
      setPinSubmitting(false);
    });
  }

  const tabButtonClass = (active: boolean) =>
    `inline-flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition ${
      active
        ? 'bg-brand-600 text-white shadow-sm'
        : 'text-gray-600 hover:bg-brand-50 hover:text-brand-700'
    }`;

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
              <div className="hidden items-center gap-3 lg:flex">
                <img src={logoColor} alt="ZUBKAS logo" className="h-11 w-11 rounded-xl" />
                <div className="leading-tight">
                  <p className="text-base font-bold tracking-tight text-gray-900">ZUBKAS LMS</p>
                  <p className="text-xs text-gray-500">Learning Management System</p>
                </div>
              </div>

              <h2 className="mt-6 text-xl font-bold text-gray-900 lg:mt-8">Welcome Back</h2>
              <p className="mt-1 text-sm text-gray-500">Sign in to access Zubkas LMS.</p>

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
                    setTab('pin');
                    setPinError(null);
                  }}
                  className={tabButtonClass(tab === 'pin')}
                >
                  <Hash className="h-4 w-4" />
                  6-Digit PIN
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

                <label className="flex w-fit cursor-pointer items-center gap-2 text-sm text-gray-600">
                  <input
                    type="checkbox"
                    checked={remember}
                    onChange={(e) => setRemember(e.target.checked)}
                    className="h-4 w-4 rounded border-gray-300 accent-brand-600"
                  />
                  Remember me
                </label>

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

              {tab === 'pin' && (
              <form onSubmit={handlePinSubmit} className="mt-7 space-y-5">
                <div>
                  <label htmlFor="pin-email" className="block text-sm font-medium text-gray-700">
                    Email
                  </label>
                  <div className="relative mt-1.5">
                    <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                    <input
                      id="pin-email"
                      type="email"
                      required
                      autoComplete="email"
                      value={pinEmail}
                      onChange={(e) => setPinEmail(e.target.value)}
                      placeholder="Enter your email"
                      className="block w-full rounded-lg border border-gray-300 py-2.5 pl-10 pr-3 text-sm text-gray-900 placeholder-gray-400 outline-none transition focus:border-brand-600 focus:ring-2 focus:ring-brand-600/20"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="login-pin" className="block text-sm font-medium text-gray-700">
                    6-Digit PIN
                  </label>
                  <div className="relative mt-1.5">
                    <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                    <input
                      id="login-pin"
                      type={showPin ? 'text' : 'password'}
                      inputMode="numeric"
                      autoComplete="off"
                      maxLength={6}
                      required
                      value={pin}
                      onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      placeholder="••••••"
                      className="block w-full rounded-lg border border-gray-300 py-2.5 pl-10 pr-11 text-sm font-semibold tracking-[0.4em] text-gray-900 placeholder-gray-300 outline-none transition focus:border-brand-600 focus:ring-2 focus:ring-brand-600/20"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPin((v) => !v)}
                      className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-gray-400 transition hover:text-gray-600"
                      aria-label={showPin ? 'Hide PIN' : 'Show PIN'}
                    >
                      {showPin ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  <p className="mt-1.5 text-xs text-gray-400">
                    Set your PIN from Settings → Account &amp; Security after signing in.
                  </p>
                </div>

                {pinError && (
                  <div className="flex items-start gap-2 rounded-lg bg-brand-50 px-3 py-2.5 text-sm text-brand-800">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
                    <span>{pinError}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={pinSubmitting}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-brand-600 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-600 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {pinSubmitting ? 'Signing in…' : 'Sign In'}
                  {!pinSubmitting && <ArrowRight className="h-4 w-4" />}
                </button>
              </form>
              )}
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
}
