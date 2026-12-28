import { useEffect, useState } from 'react';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { ToastProvider } from '@/context/ToastContext';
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
import AppShell from '@/components/AppShell';

function InnerApp() {
  const { session, loading, role } = useAuth();
  const [activeSection, setActiveSection] = useState<string | null>(null);

  useEffect(() => {
    if (!session) setActiveSection(null);
  }, [session]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-100">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-brand-200 border-t-brand-600" />
      </div>
    );
  }

  if (!session) return <Login />;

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
    <AuthProvider>
      <ToastProvider>
        <InnerApp />
      </ToastProvider>
    </AuthProvider>
  );
}
