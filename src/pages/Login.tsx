import { useState, useEffect, type FormEvent } from 'react';
import { GraduationCap, Mail, Lock, CircleAlert as AlertCircle, Eye, EyeOff, ArrowRight, Layers, TrendingUp, MonitorPlay, UsersRound } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import Footer from '@/components/Footer';
import InstallAppButton from '@/components/InstallAppButton';
import logoColor from '@/assets/zubkas_icon_hd_new.png';
import logoWhite from '@/assets/zubkas_icon_hd_white.png';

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

export default function Login() {
  const { signIn } = useAuth();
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

  return (
    <div className="flex min-h-screen flex-col bg-gray-100">
      <div className="flex flex-1 flex-col lg:flex-row">
        {/* Left brand panel */}
        <div className="relative hidden overflow-hidden bg-brand-800 px-8 py-10 lg:flex lg:w-[46%] lg:flex-col lg:justify-between xl:px-14">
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

            <h1 className="mt-10 max-w-md text-3xl font-bold leading-tight tracking-tight text-white xl:text-4xl">
              Empowering Student Learning &amp; Course Tracking with Intelligent
              Precision
            </h1>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-brand-100 xl:text-base">
              Manage courses, monitor student progress, and deliver structured
              learning from a single unified platform.
            </p>
          </div>

          <div className="relative z-10 mt-10 grid gap-3 sm:grid-cols-2">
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

          <div className="relative z-10 mt-10">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-1.5 text-xs font-medium text-brand-100 ring-1 ring-white/20">
              <GraduationCap className="h-3.5 w-3.5" />
              Built by Zubkas Technology Private Limited
            </span>
          </div>
        </div>

        {/* Right form panel */}
        <div className="flex flex-1 items-center justify-center px-4 py-10 sm:px-8">
          <div className="w-full max-w-md">
            {/* Mobile brand header */}
            <div className="mb-8 text-center lg:hidden">
              <img src={logoColor} alt="ZUBKAS logo" className="mx-auto h-14 w-14 rounded-xl" />
              <p className="mt-3 text-xl font-bold text-gray-900">ZUBKAS LMS</p>
              <p className="text-xs text-gray-500">Learning Management System</p>
            </div>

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
              </form>
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
}
