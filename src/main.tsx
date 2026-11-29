import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Remove any older service worker registered for this game path. A stale
// navigation cache can otherwise keep serving an outdated page in Chrome
// or Telegram's embedded browser after the app has been updated.
const GAME_SERVICE_WORKER_PATHS = [
  '/games/liquid_flow',
  '/games/liquid-flow',
  '/games/liquid-flow-pro',
];
if (
  'serviceWorker' in navigator &&
  GAME_SERVICE_WORKER_PATHS.some((p) => window.location.pathname.startsWith(p))
) {
  void navigator.serviceWorker.getRegistrations().then(async (registrations) => {
    const gameRegistrations = registrations.filter((registration) => {
      const scope = new URL(registration.scope);
      return (
        scope.origin === window.location.origin &&
        GAME_SERVICE_WORKER_PATHS.some((p) => scope.pathname.startsWith(p))
      );
    });

    if (gameRegistrations.length === 0) return;

    const controllerScript = navigator.serviceWorker.controller?.scriptURL;
    const currentPageControlledByGameWorker = gameRegistrations.some(
      (registration) => registration.active?.scriptURL === controllerScript,
    );

    await Promise.all(gameRegistrations.map((registration) => registration.unregister()));

    if (currentPageControlledByGameWorker) {
      const reloadKey = 'rss-liquid-flow-pro-sw-cleanup-reload';
      if (!sessionStorage.getItem(reloadKey)) {
        sessionStorage.setItem(reloadKey, '1');
        window.location.reload();
      }
    }
  }).catch((error) => {
    console.warn('RSS Liquid Flow service-worker cleanup failed:', error);
  });
}

createRoot(document.getElementById('root')!).render(<App />);

// Dismiss the initial HTML boot splash cleanly once React has mounted.
const dismissBootSplash = () => {
  const dismissFn = (window as Window & { __dismissRssBootSplash?: (immediate?: boolean) => void })
    .__dismissRssBootSplash;
  const hasCompletedOnboarding = Boolean(
    localStorage.getItem('rss-liquid-flow-onboarding-done') &&
      localStorage.getItem('rss-liquid-flow-auth')
  );

  if (!hasCompletedOnboarding) {
    // OnboardingFlow renders its own animated splash screen; hand off immediately.
    requestAnimationFrame(() => {
      if (dismissFn) {
        dismissFn(true);
      } else {
        document.getElementById('rss-boot-splash')?.remove();
      }
    });
    return;
  }

  // Returning signed-in player: fade cleanly into the game with minimal delay.
  const startedAt = Number(document.documentElement.dataset.rssSplashStartedAt || Date.now());
  const elapsed = Date.now() - startedAt;
  const remaining = Math.max(0, 180 - elapsed);
  window.setTimeout(() => {
    if (dismissFn) {
      dismissFn(false);
    } else {
      document.getElementById('rss-boot-splash')?.remove();
    }
  }, remaining);
};

dismissBootSplash();

