import { useEffect, useState } from 'react';
import { Menu, X, LogOut } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { linksForRole } from '@/lib/nav';
import Footer from '@/components/Footer';
import InstallAppButton from '@/components/InstallAppButton';
import type { Role } from '@/lib/types';
import logoNew from '@/assets/zubkas_icon_hd_new.png';

interface AppShellProps {
  activePath: string;
  onNavigate: (label: string) => void;
  children: React.ReactNode;
}

export default function AppShell({ activePath, onNavigate, children }: AppShellProps) {
  const { role, signOut } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileOpen]);
  const links = linksForRole((role ?? 'student') as Role);
  const activeLabel = links.some((l) => l.label === activePath)
    ? activePath
    : links[0]?.label ?? '';

  const nav = (
    <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
      {links.map(({ label, icon: Icon }) => {
        const active = label === activeLabel;
        return (
          <button
            key={label}
            onClick={() => {
              onNavigate(label);
              setMobileOpen(false);
            }}
            className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
              active
                ? 'bg-brand-600 text-white shadow-sm'
                : 'text-gray-600 hover:bg-brand-50 hover:text-brand-700'
            }`}
          >
            <Icon className="h-5 w-5 shrink-0" />
            <span className="truncate">{label}</span>
          </button>
        );
      })}
    </nav>
  );

  const brand = (
    <div className="flex h-16 shrink-0 items-center gap-2.5 border-b border-gray-200 px-5">
      <span className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-lg bg-white ring-1 ring-gray-200">
        <img
          src={logoNew}
          alt="ZUBKAS logo"
          className="h-7 w-7 object-contain"
        />
      </span>
      <div className="leading-tight">
        <p className="text-sm font-bold tracking-tight text-gray-900">ZUBKAS LMS</p>
        <p className="text-[11px] text-gray-500">
          {role === 'admin' ? 'Admin Portal' : 'Student Portal'}
        </p>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-gray-100">
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-gray-900/50 lg:hidden"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 transform flex-col bg-white shadow-lg transition-transform duration-200 ease-in-out lg:static lg:translate-x-0 lg:shadow-none ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between lg:hidden">
          {brand}
          <button
            onClick={() => setMobileOpen(false)}
            className="mr-3 rounded-lg p-2 text-gray-500 hover:bg-gray-100"
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="hidden lg:block">{brand}</div>
        {nav}
        <div className="border-t border-gray-200 p-3">
          <InstallAppButton variant="sidebar" />
          <button
            onClick={signOut}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-gray-600 transition-colors hover:bg-brand-50 hover:text-brand-700"
          >
            <LogOut className="h-5 w-5 shrink-0" />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      <div className="flex min-h-screen flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-gray-200 bg-white px-4 shadow-sm lg:hidden">
          <button
            onClick={() => setMobileOpen(true)}
            className="rounded-lg p-2 text-gray-600 hover:bg-gray-100"
            aria-label="Open sidebar"
          >
            <Menu className="h-6 w-6" />
          </button>
          <span className="flex items-center gap-2 text-sm font-bold text-gray-900">
            <span className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-lg bg-white ring-1 ring-gray-200">
              <img src={logoNew} alt="ZUBKAS logo" className="h-6 w-6 object-contain" />
            </span>
            ZUBKAS LMS
          </span>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto w-full max-w-7xl">{children}</div>
        </main>
        <Footer />
      </div>
    </div>
  );
}
