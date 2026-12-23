import { useEffect, useState } from 'react';
import { MonitorDown } from 'lucide-react';
import { useToast } from '@/context/ToastContext';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

function isStandalone(): boolean {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (window.navigator as { standalone?: boolean }).standalone === true
  );
}

export default function InstallAppButton({ variant = 'sidebar' }: { variant?: 'sidebar' | 'login' }) {
  const [promptEvent, setPromptEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const { info } = useToast();

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setPromptEvent(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setInstalled(true);
      setPromptEvent(null);
    };
    window.addEventListener('beforeinstallprompt', handler);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handler);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  if (installed || isStandalone()) return null;

  function handleInstall() {
    if (!promptEvent) {
      info('Tap your browser menu (⋮), then choose "Install app" or "Add to Home Screen".');
      return;
    }
    promptEvent
      .prompt()
      .then(() => promptEvent.userChoice)
      .then(({ outcome }) => {
        if (outcome === 'accepted') setInstalled(true);
        setPromptEvent(null);
      });
  }

  if (variant === 'login') {
    return (
      <button
        onClick={handleInstall}
        className="mt-1 inline-flex w-full items-center justify-center gap-2 rounded-lg border border-brand-200 bg-white px-4 py-2.5 text-sm font-semibold text-brand-700 shadow-sm transition hover:bg-brand-50 hover:text-brand-800"
      >
        <MonitorDown className="h-4 w-4" />
        Install App
      </button>
    );
  }

  return (
    <button
      onClick={handleInstall}
      className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-gray-600 transition-colors hover:bg-brand-50 hover:text-brand-700"
    >
      <MonitorDown className="h-5 w-5 shrink-0" />
      <span>Install App</span>
    </button>
  );
}