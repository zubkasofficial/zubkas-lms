import { useEffect, useState } from 'react';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { ToastProvider } from '@/context/ToastContext';
import { PWAInstallProvider } from '@/context/PWAInstallContext';
import { isSupabaseConfigured } from '@/lib/supabase';
import Login from '@/pages/Login';
import ConfigError from '@/pages/ConfigError';
import Dashboard from '@/pages/Dashboard';
import CoursesPage from '@/pages/CoursesPage';
import StudentsPage from '@/pages/StudentsPage';
import HolidaysPage from '@/pages/HolidaysPage';
import ProgressTrackerPage from '@/pages/ProgressTrackerPage';
import SettingsPage from '@/pages/SettingsPage';
import StudentDashboard from '@/pages/StudentDashboard';
import StudentHolidaysPage from '@/pages/StudentHolidaysPage';
import StudentSettingsPage from '@/pages/StudentSettingsPage';
import StudentCourse from '@/pages/StudentCourse';
import HomePage from '@/pages/HomePage';
import AppShell from '@/components/AppShell';

function currentPath(): '/' | '/login' {
  return window.location.pathname === '/login' ? '/login' : '/';
}

function InnerApp() {
  const { session, loading, role } = useAuth();
  const [activeSection, setActiveSection] = useState<string | null>(null);
  const [path, setPath] = useState<'/' | '/login'>(currentPath);

  useEffect(() => {
    if (!session) setActiveSection(null);
  }, [session]);

  function goHome() {
    window.history.pushState({}, '', '/');
    setPath('/');
    window.scrollTo(0, 0);
  }

  function goLogin() {
    window.history.pushState({}, '', '/login');
    setPath('/login');
    window.scrollTo(0, 0);
  }

  useEffect(() => {
    const onPop = () => setPath(currentPath());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-100">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-brand-200 border-t-brand-600" />
      </div>
    );
  }

  if (!session) {
    return path === '/login' ? (
      <Login onBackToHome={goHome} />
    ) : (
      <HomePage onSignIn={goLogin} />
    );
  }

  const fallback = role === 'admin' ? 'Dashboard' : 'My Dashboard';
  const section = activeSection ?? fallback;

  const adminPage =
    section === 'Courses' ? (
      <CoursesPage />
    ) : section === 'Students' ? (
      <StudentsPage />
    ) : section === 'Holidays' ? (
      <HolidaysPage />
    ) : section === 'Progress Tracker' ? (
      <ProgressTrackerPage />
    ) : section === 'Settings' ? (
      <SettingsPage />
    ) : (
      <Dashboard onGoToProgressTracker={() => setActiveSection('Progress Tracker')} />
    );

  const studentPage =
    section === 'My Course' ? (
      <StudentCourse />
    ) : section === 'Holidays' ? (
      <StudentHolidaysPage />
    ) : section === 'Settings' ? (
      <StudentSettingsPage />
    ) : (
      <StudentDashboard onGoToMyCourse={() => setActiveSection('My Course')} />
    );

  return (
    <AppShell activePath={section} onNavigate={setActiveSection}>
      {role === 'admin' ? adminPage : studentPage}
    </AppShell>
  );
}

export default function App() {
  if (!isSupabaseConfigured) return <ConfigError />;

  return (
    <PWAInstallProvider>
      <AuthProvider>
        <ToastProvider>
          <InnerApp />
        </ToastProvider>
      </AuthProvider>
    </PWAInstallProvider>
  );
}
