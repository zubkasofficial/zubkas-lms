import { useEffect, useState } from 'react';
import { ArrowRight, BadgeCheck, CalendarDays, CircleCheck as CheckCircle2, KeyRound, Layers, Lock, Menu, MonitorDown, MonitorPlay, TrendingUp, X } from 'lucide-react';

import { usePWAInstall } from '@/context/PWAInstallContext';

const LOGO = '/zubkas_icon_hd_new.png';

const NAV_LINKS = [
  { label: 'Features', target: 'features' },
  { label: 'Progress', target: 'progress' },
  { label: 'How It Works', target: 'how-it-works' },
];

const STATS = [
  { value: '35+', label: 'Days of Structured Content' },
  { value: '5+', label: 'Guided Learning Phases' },
  { value: '100%', label: 'Mobile & PWA Ready' },
  { value: '24/7', label: 'Self-Paced Access' },
];

const FEATURES = [
  {
    icon: Layers,
    title: 'Phase-Wise Curriculum',
    text: 'Organized into clear phases and daily topics so you always know what to learn next.',
  },
  {
    icon: MonitorPlay,
    title: 'Video & Reference Links',
    text: 'Open lesson videos and reference materials directly inside each unlocked topic.',
  },
  {
    icon: CalendarDays,
    title: 'Smart Holiday Schedule',
    text: 'Automatically skips Sundays and configured holidays so your course timeline stays accurate.',
  },
  {
    icon: Lock,
    title: 'Controlled Topic Access',
    text: 'Admins unlock lessons per student for focused, step-by-step progression.',
  },
  {
    icon: TrendingUp,
    title: 'Real-Time Progress Tracking',
    text: 'Mark topics completed and watch your completion percentage update instantly.',
  },
  {
    icon: KeyRound,
    title: 'Quick & Secure Login',
    text: 'Sign in effortlessly with Email & Password, 6-Digit PIN, or Email OTP reset.',
  },
];

const PROGRESS_POINTS = [
  'Daily scheduled dates with holiday banners',
  'One-click Mark as Completed',
  'Locked/unlocked lesson indicators',
  'Admin & Student dashboards',
];

const STEPS = [
  {
    step: 'STEP 01',
    title: 'Sign In',
    text: 'Log in using your registered email, password, or assigned 6-digit PIN.',
  },
  {
    step: 'STEP 02',
    title: 'Follow Your Schedule',
    text: 'Open unlocked topics on their scheduled dates with video and reference links.',
  },
  {
    step: 'STEP 03',
    title: 'Track & Complete',
    text: 'Mark each lesson complete and stay on track through every phase.',
  },
];

function scrollToSection(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

export default function HomePage({ onSignIn }: { onSignIn: () => void }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const { isInstalled, promptInstall } = usePWAInstall();

  useEffect(() => {
    document.documentElement.classList.add('scroll-smooth');
    return () => document.documentElement.classList.remove('scroll-smooth');
  }, []);

  const primaryBtn =
    'inline-flex items-center justify-center gap-2 rounded-lg bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2';

  const outlineBtn =
    'inline-flex items-center justify-center gap-2 rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-gray-800 ring-1 ring-gray-300 transition hover:border-brand-600 hover:text-brand-700 hover:ring-brand-600';

  function handleNav(target: string) {
    setMenuOpen(false);
    scrollToSection(target);
  }

  return (
    <div className="min-h-screen bg-white text-gray-900">
      {/* ---------- Navbar ---------- */}
      <header className="sticky top-0 z-40 border-b border-gray-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <a href="/" className="flex items-center gap-3">
            <img src={LOGO} alt="ZUBKAS logo" className="h-10 w-10 rounded-xl" />
            <div className="leading-tight">
              <p className="text-base font-bold tracking-tight text-gray-900">ZUBKAS LMS</p>
              <p className="text-[11px] text-gray-500">Learning Management System</p>
            </div>
          </a>

          <nav className="hidden items-center gap-8 md:flex">
            {NAV_LINKS.map((link) => (
              <button
                key={link.target}
                type="button"
                onClick={() => handleNav(link.target)}
                className="text-sm font-medium text-gray-600 transition hover:text-brand-600"
              >
                {link.label}
              </button>
            ))}
          </nav>

          <div className="hidden md:block">
            <button type="button" onClick={onSignIn} className={primaryBtn}>
              Sign In
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <button
            type="button"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-gray-700 ring-1 ring-gray-200 transition hover:bg-gray-50 md:hidden"
            onClick={() => setMenuOpen((open) => !open)}
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {menuOpen && (
          <div className="border-t border-gray-200 bg-white px-4 pb-4 pt-2 md:hidden">
            <nav className="flex flex-col">
              {NAV_LINKS.map((link) => (
                <button
                  key={link.target}
                  type="button"
                  onClick={() => handleNav(link.target)}
                  className="rounded-lg px-3 py-2.5 text-left text-sm font-medium text-gray-700 transition hover:bg-brand-50 hover:text-brand-700"
                >
                  {link.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onSignIn();
                }}
                className={`${primaryBtn} mt-2 w-full`}
              >
                Sign In
                <ArrowRight className="h-4 w-4" />
              </button>
            </nav>
          </div>
        )}
      </header>

      {/* ---------- Hero ---------- */}
      <section className="relative overflow-hidden bg-gray-50">
        <div
          className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-brand-100 blur-3xl"
          aria-hidden="true"
        />
        <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-1.5 text-xs font-semibold text-brand-700 ring-1 ring-brand-200">
              <BadgeCheck className="h-3.5 w-3.5" />
              ZUBKAS LEARNING PLATFORM
            </span>
            <h1 className="mt-6 text-4xl font-bold leading-tight tracking-tight text-gray-900 sm:text-5xl lg:text-6xl">
              Master real-world skills{' '}
              <span className="text-brand-600">with structured daily learning</span> built for
              steady progress
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-gray-600 sm:text-lg">
              Follow phase-wise courses, watch lesson videos, track daily schedules with holiday
              adjustments, and mark topics complete — all from one unified LMS portal.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <button type="button" onClick={onSignIn} className={`${primaryBtn} w-full sm:w-auto`}>
                Student Sign In
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('features')}
                className={`${outlineBtn} w-full sm:w-auto`}
              >
                Explore Features
              </button>
            </div>
            <div className="mt-10 flex flex-wrap items-center justify-center gap-x-6 gap-y-3 text-sm font-medium text-gray-700">
              {['Phase-Wise Curriculum', 'Smart Holiday Tracking', 'Secure 6-Digit PIN Login'].map(
                (item) => (
                  <span key={item} className="inline-flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-brand-600" />
                    {item}
                  </span>
                ),
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ---------- Stats strip ---------- */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {STATS.map((stat) => (
            <div
              key={stat.label}
              className="rounded-2xl bg-white p-6 text-center shadow-sm ring-1 ring-gray-200 transition hover:shadow-md"
            >
              <p className="text-3xl font-bold tracking-tight text-brand-600 sm:text-4xl">
                {stat.value}
              </p>
              <p className="mt-2 text-sm font-medium text-gray-600">{stat.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ---------- Features ---------- */}
      <section id="features" className="scroll-mt-20 bg-gray-50 py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">
              Everything you need to learn
            </h2>
            <p className="mt-4 text-base leading-relaxed text-gray-600">
              A complete toolkit that keeps your lessons organized, your schedule accurate, and
              your progress visible.
            </p>
          </div>
          <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map(({ icon: Icon, title, text }) => (
              <div
                key={title}
                className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-gray-200 transition hover:-translate-y-1 hover:shadow-md"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600 ring-1 ring-brand-100">
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="mt-4 text-lg font-semibold text-gray-900">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-gray-600">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- Progress preview ---------- */}
      <section id="progress" className="scroll-mt-20 py-16 sm:py-20">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:gap-16 lg:px-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-brand-600">
              Real-Time Tracking
            </p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">
              Watch your progress grow
            </h2>
            <ul className="mt-8 space-y-4">
              {PROGRESS_POINTS.map((point) => (
                <li key={point} className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" />
                  <span className="text-sm font-medium text-gray-700 sm:text-base">{point}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="relative mx-auto w-full max-w-md">
            <div
              className="pointer-events-none absolute -inset-6 rounded-3xl bg-brand-50 blur-2xl"
              aria-hidden="true"
            />
            <div className="relative space-y-4">
              <div className="rounded-2xl bg-white p-6 shadow-lg ring-1 ring-gray-200">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-gray-900">Course Completion</p>
                  <p className="text-2xl font-bold text-brand-600">72%</p>
                </div>
                <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-gray-100">
                  <div className="h-full w-[72%] rounded-full bg-brand-600" />
                </div>
                <div className="mt-3 flex items-center gap-2 text-xs text-gray-500">
                  <BadgeCheck className="h-3.5 w-3.5 text-emerald-600" />
                  Ahead of schedule
                </div>
              </div>

              <div className="rounded-2xl bg-white p-6 shadow-lg ring-1 ring-gray-200">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-gray-900">Active Topics</p>
                  <p className="text-2xl font-bold text-gray-900">
                    24<span className="text-base font-medium text-gray-400">/34</span>
                  </p>
                </div>
                <div
                  className="mt-4 grid grid-cols-[repeat(17,minmax(0,1fr))] gap-1.5"
                  aria-hidden="true"
                >
                  {Array.from({ length: 34 }, (_, i) => (
                    <span
                      key={i}
                      className={`h-2 rounded-sm ${i < 24 ? 'bg-brand-500' : 'bg-gray-200'}`}
                    />
                  ))}
                </div>
              </div>

              <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-700 ring-1 ring-emerald-200">
                <CheckCircle2 className="h-4 w-4" />
                On Track
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- How it works ---------- */}
      <section id="how-it-works" className="scroll-mt-20 bg-gray-50 py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">
              Start learning in 3 simple steps
            </h2>
          </div>
          <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
            {STEPS.map((step) => (
              <div
                key={step.step}
                className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-gray-200 transition hover:shadow-md"
              >
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-600 text-white shadow-sm">
                  <TrendingUp className="h-5 w-5" />
                </span>
                <p className="mt-5 text-xs font-bold uppercase tracking-widest text-brand-600">
                  {step.step}
                </p>
                <h3 className="mt-2 text-lg font-semibold text-gray-900">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-gray-600">{step.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- Bottom CTA ---------- */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl bg-brand-800 px-6 py-12 text-center sm:px-12 sm:py-16">
          <div
            className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-brand-700/60 blur-3xl"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute -bottom-24 -right-24 h-72 w-72 rounded-full bg-brand-600/50 blur-3xl"
            aria-hidden="true"
          />
          <div className="relative">
            <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Ready to start learning?
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-brand-100 sm:text-base">
              Sign in to access your ZUBKAS LMS dashboard, view your course schedule, and continue
              your lessons.
            </p>
            <button
              type="button"
              onClick={onSignIn}
              className="mt-8 inline-flex items-center justify-center gap-2 rounded-lg bg-white px-6 py-3 text-sm font-semibold text-brand-700 shadow-sm transition hover:bg-brand-50"
            >
              Sign In to Dashboard
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>

      {/* ---------- Footer ---------- */}
      <footer className="border-t border-gray-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-8 sm:flex-row sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <img src={LOGO} alt="ZUBKAS logo" className="h-9 w-9 rounded-lg" />
            <div className="leading-tight">
              <p className="text-sm font-bold text-gray-900">ZUBKAS LMS</p>
              <p className="text-[11px] text-gray-500">Learning Management System</p>
            </div>
          </div>
          <p className="text-center text-xs text-gray-500 sm:text-right">
            © 2026 | ZUBKAS LMS | All rights reserved | Powered by ZUBKAS
          </p>
        </div>
        {!isInstalled && (
          <button
            type="button"
            onClick={promptInstall}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-400 transition hover:text-brand-600"
          >
            <MonitorDown className="h-3.5 w-3.5" />
            Install App
          </button>
        )}
      </footer>
    </div>
  );
}
