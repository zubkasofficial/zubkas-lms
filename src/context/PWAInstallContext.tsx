import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { MonitorDown, Share, SquarePlus as PlusSquare, X } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface PWAInstallState {
  /** Native prompt captured from beforeinstallprompt, if the browser supports it. */
  deferredPrompt: BeforeInstallPromptEvent | null;
  /** True when running inside the installed app window. */
  isInstalled: boolean;
  /** True when the deferred prompt fired and was accepted by the user. */
  accepted: boolean;
  openIosModal: () => void;
  promptInstall: () => void;
}

const PWAInstallContext = createContext<PWAInstallState | null>(null);

export function PWAInstallProvider({ children }: { children: ReactNode }) {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const [iosModalOpen, setIosModalOpen] = useState(false);

  useEffect(() => {
    const checkStandalone = () =>
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as { standalone?: boolean }).standalone === true;

    setIsInstalled(checkStandalone());

    const media = window.matchMedia('(display-mode: standalone)');
    const onDisplayModeChange = (e: MediaQueryListEvent) => {
      if (e.matches) {
        setIsInstalled(true);
        setDeferredPrompt(null);
      }
    };
    media.addEventListener('change', onDisplayModeChange);

    const onBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const onAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
      setIosModalOpen(false);
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt);
    window.addEventListener('appinstalled', onAppInstalled);
    return () => {
      media.removeEventListener('change', onDisplayModeChange);
      window.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt);
      window.removeEventListener('appinstalled', onAppInstalled);
    };
  }, []);

  const openIosModal = useCallback(() => setIosModalOpen(true), []);

  const promptInstall = useCallback(() => {
    if (!deferredPrompt) {
      openIosModal();
      return;
    }
    deferredPrompt
      .prompt()
      .then(() => deferredPrompt.userChoice)
      .then(({ outcome }) => {
        if (outcome === 'accepted') setAccepted(true);
        setDeferredPrompt(null);
      })
      .catch(() => setDeferredPrompt(null));
  }, [deferredPrompt, openIosModal]);

  const value = useMemo<PWAInstallState>(
    () => ({
      deferredPrompt,
      isInstalled,
      accepted,
      openIosModal,
      promptInstall,
    }),
    [deferredPrompt, isInstalled, accepted, openIosModal, promptInstall],
  );

  return (
    <PWAInstallContext.Provider value={value}>
      {children}
      {iosModalOpen && <IosInstallModal onClose={() => setIosModalOpen(false)} />}
    </PWAInstallContext.Provider>
  );
}

function IosInstallModal({ onClose }: { onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-gray-900/50 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Install app on iPhone or iPad"
        className="relative z-10 w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl"
      >
        <button
          onClick={onClose}
          className="absolute right-3 top-3 rounded-lg p-1.5 text-gray-400 transition hover:bg-gray-100 hover:text-gray-600"
          aria-label="Close"
        >
          <X className="h-5 w-5" />
        </button>
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-brand-50 text-brand-600 ring-1 ring-brand-100">
          <MonitorDown className="h-6 w-6" />
        </span>
        <h2 className="mt-4 text-center text-base font-bold text-gray-900">
          Install ZUBKAS LMS on your iPhone or iPad
        </h2>
        <p className="mt-1 text-center text-sm text-gray-500">
          Safari uses the Share menu to install apps. Two quick taps:
        </p>
        <ol className="mt-5 space-y-3">
          <li className="flex items-center gap-3 rounded-xl bg-gray-50 px-4 py-3 ring-1 ring-gray-200">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-600 text-white">
              <Share className="h-4 w-4" />
            </span>
            <p className="text-sm font-medium text-gray-800">
              Tap the <span className="font-bold">Share</span> button in Safari&apos;s toolbar
            </p>
          </li>
          <li className="flex items-center gap-3 rounded-xl bg-gray-50 px-4 py-3 ring-1 ring-gray-200">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-600 text-white">
              <PlusSquare className="h-4 w-4" />
            </span>
            <p className="text-sm font-medium text-gray-800">
              Scroll down and tap <span className="font-bold">Add to Home Screen</span>
            </p>
          </li>
        </ol>
        <button
          onClick={onClose}
          className="mt-5 w-full rounded-lg bg-brand-600 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700"
        >
          Got it
        </button>
      </div>
    </div>
  );
}

export function usePWAInstall(): PWAInstallState {
  const ctx = useContext(PWAInstallContext);
  if (!ctx) throw new Error('usePWAInstall must be used within PWAInstallProvider');
  return ctx;
}
