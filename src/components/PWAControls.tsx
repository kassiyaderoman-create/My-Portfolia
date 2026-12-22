import { useEffect, useState } from 'react';
import { Download, RefreshCw, WifiOff, X } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsInstalled(isStandalone);
    setIsIOS(/iphone|ipad|ipod/.test(window.navigator.userAgent.toLowerCase()));

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const install = async () => {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstalled(true);
      setDeferredPrompt(null);
      return true;
    }
    return false;
  };

  return { isInstallable: Boolean(deferredPrompt), isInstalled, isIOS, install };
}

export function PWAInstallButton({ compact = false }: { compact?: boolean }) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className={`lima-btn-primary inline-flex items-center gap-1.5 rounded-[3px] font-medium ${
          compact ? 'px-2.5 py-1 text-[11px]' : 'px-3 py-1.5 text-xs'
        }`}
      >
        <Download className="h-3.5 w-3.5" />
        <span>Install LIMA OS</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={`lima-btn inline-flex items-center gap-1.5 rounded-[3px] font-medium ${
            compact ? 'px-2.5 py-1 text-[11px]' : 'px-3 py-1.5 text-xs'
          }`}
        >
          <Download className="h-3.5 w-3.5" />
          <span>Install on iOS</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-[9600] flex items-center justify-center bg-black/50 p-4">
            <div className="w-full max-w-sm rounded-[6px] border-2 border-[var(--lima-window-border-outer)] bg-[var(--lima-window-surface)] p-5 text-xs text-[var(--lima-text)] shadow-2xl">
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-display text-sm font-bold">Install LIMA OS on iPhone / iPad</h3>
                <button type="button" onClick={() => setShowIOSGuide(false)} aria-label="Close">
                  <X className="h-4 w-4" />
                </button>
              </div>
              <p className="leading-relaxed text-[var(--lima-text-muted)]">
                1. Tap the <strong>Share</strong> button in Safari.<br />
                2. Scroll down and tap <strong>Add to Home Screen</strong>.
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="lima-btn-primary mt-4 w-full rounded-[3px] py-1.5 text-xs font-medium"
              >
                Got it
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}

export function useOnlineStatus(): boolean {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );

  useEffect(() => {
    const on = () => setIsOnline(true);
    const off = () => setIsOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);

  return isOnline;
}

export function OfflineBanner({ bottomOffset }: { bottomOffset: number }) {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      style={{ bottom: `${bottomOffset + 8}px` }}
      role="status"
      className="fixed left-3 z-[8900] flex items-center gap-2 rounded-[4px] border border-amber-700 bg-amber-500 px-3 py-1.5 text-[11px] font-medium text-white shadow-lg"
    >
      <WifiOff className="h-3.5 w-3.5 shrink-0" />
      <span>Offline Mode — Serving cached desktop shell &amp; public projects</span>
    </div>
  );
}

export function UpdateReadyToast({
  visible,
  bottomOffset,
  onReload,
  onDismiss,
}: {
  visible: boolean;
  bottomOffset: number;
  onReload: () => void;
  onDismiss: () => void;
}) {
  if (!visible) return null;
  return (
    <div
      style={{ bottom: `${bottomOffset + 8}px` }}
      role="status"
      className="fixed right-3 z-[8950] flex items-center gap-2.5 rounded-[5px] border border-[var(--lima-window-border-outer)] bg-[var(--lima-window-surface)] px-3 py-2 text-xs text-[var(--lima-text)] shadow-xl"
    >
      <RefreshCw className="h-3.5 w-3.5 text-[var(--lima-accent)]" />
      <span>A new version of LIMA OS is ready.</span>
      <button
        type="button"
        onClick={onReload}
        className="lima-btn-primary rounded-[3px] px-2 py-0.5 text-[11px]"
      >
        Reload
      </button>
      <button type="button" onClick={onDismiss} aria-label="Dismiss update notice">
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
