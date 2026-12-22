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

  return (
    <AppShell activePath={section} onNavigate={setActiveSection}>
      {role === 'admin' && section === 'Courses' ? (
        <CoursesPage />
      ) : role === 'admin' && section === 'Students' ? (
        <StudentsPage />
      ) : role === 'admin' && section === 'Holidays' ? (
        <HolidaysPage />
      ) : role === 'admin' && section === 'Progress Tracker' ? (
        <ProgressTrackerPage />
      ) : role === 'admin' && section === 'Settings' ? (
        <SettingsPage />
      ) : (
        <Dashboard onGoToProgressTracker={() => setActiveSection('Progress Tracker')} />
      )}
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
