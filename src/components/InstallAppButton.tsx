import { MonitorDown } from 'lucide-react';
import { usePWAInstall } from '@/context/PWAInstallContext';

export default function InstallAppButton({
  variant = 'sidebar',
}: {
  variant?: 'sidebar' | 'login';
}) {
  const { isInstalled, accepted, promptInstall } = usePWAInstall();

  if (isInstalled || accepted) {
    if (variant !== 'login') {
      return (
        <span className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-green-700">
          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-green-100 text-xs">
            ✓
          </span>
          <span>App Installed</span>
        </span>
      );
    }
    return (
      <span className="mt-1 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-green-50 px-4 py-2.5 text-sm font-semibold text-green-700 ring-1 ring-green-200">
        App Installed
      </span>
    );
  }

  if (variant === 'login') {
    return (
      <button
        onClick={promptInstall}
        className="mt-1 inline-flex w-full items-center justify-center gap-2 rounded-lg border border-brand-200 bg-white px-4 py-2.5 text-sm font-semibold text-brand-700 shadow-sm transition hover:bg-brand-50 hover:text-brand-800"
      >
        <MonitorDown className="h-4 w-4" />
        Install App
      </button>
    );
  }

  return (
    <button
      onClick={promptInstall}
      className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-gray-600 transition-colors hover:bg-brand-50 hover:text-brand-700"
    >
      <MonitorDown className="h-5 w-5 shrink-0" />
      <span>Install App</span>
    </button>
  );
}
