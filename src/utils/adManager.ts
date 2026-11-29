/**
 * Google AdMob Manager for RSS Liquid Flow
 * Strictly enables ONLY Google AdMob (Native Android Capacitor/WebView bridge).
 *
 * Build-Mode Isolation Policy:
 * - Development builds (`VITE_GOOGLE_ADS_TEST_MODE === "true"`, non-PROD):
 *   Uses ONLY official Google AdMob test App & Ad Unit IDs (`ca-app-pub-3940256099942544/...`).
 *   Never uses production ad unit IDs during development.
 * - Production/release builds (`import.meta.env.PROD === true`, `VITE_GOOGLE_ADS_TEST_MODE === "false"`):
 *   Uses ONLY approved production AdMob App & Ad Unit IDs (`VITE_GOOGLE_ADMOB_*`).
 *   Explicitly rejects Google's test publisher ID (`ca-app-pub-3940256099942544`) so
 *   production builds can never accidentally serve test advertisements or mix configurations.
 */

export type AdBannerPlacement = 'dashboard' | 'rewards' | 'puzzle';
export type InterstitialPlacement = 'level_complete' | 'screen_transition';

export interface InterstitialAdResult {
  status: 'shown' | 'skipped' | 'unavailable';
  provider?: 'google-admob-native';
}

export interface AdNetworkConfig {
  googleAdmobAppId: string | null;
  googleAdmobBannerUnitId: string | null;
  googleAdmobInterstitialUnitId: string | null;
  googleAdmobRewardedUnitId: string | null;
  googleTestMode: boolean;
}

interface CustomInterstitialAdsBridge {
  isInterstitialReady?: () => boolean;
  showInterstitialAd: (
    placement: InterstitialPlacement,
    adUnitId?: string
  ) => Promise<boolean>;
}

interface CustomBannerAdsBridge {
  showBannerAd?: (options: {
    placement: AdBannerPlacement;
    adUnitId?: string;
    position?: 'top' | 'bottom';
  }) => Promise<boolean> | boolean;
  hideBannerAd?: () => Promise<void> | void;
}

declare global {
  interface Window {
    rssInterstitialAds?: CustomInterstitialAdsBridge;
    rssBannerAds?: CustomBannerAdsBridge;
    rssAdmobConfig?: {
      appId: string | null;
      bannerUnitId: string | null;
      interstitialUnitId: string | null;
      rewardedUnitId: string | null;
      testMode: boolean;
      soundEnabled?: boolean;
    };
  }
}

const ADMOB_APP_ID_RE = /^ca-app-pub-\d{10,20}~\d{6,20}$/;
const ADMOB_UNIT_ID_RE = /^ca-app-pub-\d{10,20}\/\d{6,20}$/;

// Official Google AdMob Android Test Publisher Prefix & Test IDs (used ONLY in development)
const GOOGLE_TEST_PUBLISHER_PREFIX = 'ca-app-pub-3940256099942544';
const GOOGLE_ADMOB_TEST_APP_ID = 'ca-app-pub-3940256099942544~3347511713';
const GOOGLE_ADMOB_TEST_BANNER_UNIT = 'ca-app-pub-3940256099942544/6300978111';
const GOOGLE_ADMOB_TEST_INTERSTITIAL_UNIT = 'ca-app-pub-3940256099942544/1033173712';
const GOOGLE_ADMOB_TEST_REWARDED_UNIT = 'ca-app-pub-3940256099942544/5224354917';

const INTERSTITIAL_LEVEL_CADENCE = 3;
const INTERSTITIAL_COOLDOWN_MS = 90 * 1000;

let adNetworksInitialized = false;
let completedLevelsSinceLastInterstitial = 0;
let lastInterstitialShownAt = 0;

/**
 * Reads and validates an approved production AdMob ID.
 * Strictly rejects any Google test publisher ID (`ca-app-pub-3940256099942544`)
 * so production builds can never use test advertisements.
 */
function readProductionAdmobId(
  key: keyof ImportMetaEnv,
  pattern: RegExp
): string | null {
  const raw = import.meta.env?.[key];
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!pattern.test(trimmed)) return null;
  if (trimmed.startsWith(GOOGLE_TEST_PUBLISHER_PREFIX)) {
    return null;
  }
  return trimmed;
}

/**
 * Resolves whether test mode is active.
 * - Production/release builds (`import.meta.env.PROD === true`) ALWAYS return `false`.
 * - Development builds default to `true` (or read `VITE_GOOGLE_ADS_TEST_MODE`).
 */
function resolveGoogleTestMode(): boolean {
  if (import.meta.env.PROD) {
    return false;
  }
  const raw = import.meta.env?.VITE_GOOGLE_ADS_TEST_MODE;
  if (typeof raw !== 'string' || !raw.trim()) {
    return true;
  }
  const lower = raw.trim().toLowerCase();
  if (lower === 'false' || lower === '0' || lower === 'off') return false;
  return true;
}

export function getAdNetworkConfig(): AdNetworkConfig {
  const googleTestMode = resolveGoogleTestMode();

  // Strictly isolate development test ads from production ads — never mix them
  if (googleTestMode) {
    return {
      googleAdmobAppId: GOOGLE_ADMOB_TEST_APP_ID,
      googleAdmobBannerUnitId: GOOGLE_ADMOB_TEST_BANNER_UNIT,
      googleAdmobInterstitialUnitId: GOOGLE_ADMOB_TEST_INTERSTITIAL_UNIT,
      googleAdmobRewardedUnitId: GOOGLE_ADMOB_TEST_REWARDED_UNIT,
      googleTestMode: true,
    };
  }

  return {
    googleAdmobAppId: readProductionAdmobId('VITE_GOOGLE_ADMOB_APP_ID', ADMOB_APP_ID_RE),
    googleAdmobBannerUnitId: readProductionAdmobId('VITE_GOOGLE_ADMOB_BANNER_ID', ADMOB_UNIT_ID_RE),
    googleAdmobInterstitialUnitId: readProductionAdmobId(
      'VITE_GOOGLE_ADMOB_INTERSTITIAL_ID',
      ADMOB_UNIT_ID_RE
    ),
    googleAdmobRewardedUnitId: readProductionAdmobId(
      'VITE_GOOGLE_ADMOB_REWARDED_ID',
      ADMOB_UNIT_ID_RE
    ),
    googleTestMode: false,
  };
}

/**
 * Bootstraps Google AdMob configuration for the Native Android WebView / Capacitor bridge.
 */
export function initAdNetworks(options?: { soundEnabled?: boolean }): AdNetworkConfig {
  const cfg = getAdNetworkConfig();
  if (typeof window === 'undefined' || adNetworksInitialized) {
    return cfg;
  }
  adNetworksInitialized = true;

  window.rssAdmobConfig = {
    appId: cfg.googleAdmobAppId,
    bannerUnitId: cfg.googleAdmobBannerUnitId,
    interstitialUnitId: cfg.googleAdmobInterstitialUnitId,
    rewardedUnitId: cfg.googleAdmobRewardedUnitId,
    testMode: cfg.googleTestMode,
    soundEnabled: options?.soundEnabled ?? true,
  };

  return cfg;
}

export function updateAdSoundSetting(soundEnabled: boolean): void {
  if (typeof window === 'undefined') return;
  if (window.rssAdmobConfig) {
    window.rssAdmobConfig.soundEnabled = soundEnabled;
  }
}

export function recordLevelCompletionForInterstitial(): void {
  completedLevelsSinceLastInterstitial += 1;
}

export function isInterstitialDue(): boolean {
  if (completedLevelsSinceLastInterstitial < INTERSTITIAL_LEVEL_CADENCE) {
    return false;
  }
  return Date.now() - lastInterstitialShownAt >= INTERSTITIAL_COOLDOWN_MS;
}

/**
 * Triggers a frequency-capped Google AdMob interstitial ad via the Native Android AdMob bridge.
 */
export async function maybeShowInterstitialAd(
  placement: InterstitialPlacement = 'level_complete',
  force = false
): Promise<InterstitialAdResult> {
  if (typeof window === 'undefined') {
    return { status: 'unavailable' };
  }
  if (!force && !isInterstitialDue()) {
    return { status: 'skipped' };
  }

  const cfg = initAdNetworks();
  if (!cfg.googleAdmobInterstitialUnitId) {
    return { status: 'unavailable' };
  }

  if (
    window.rssInterstitialAds &&
    typeof window.rssInterstitialAds.showInterstitialAd === 'function'
  ) {
    const ready =
      typeof window.rssInterstitialAds.isInterstitialReady === 'function'
        ? window.rssInterstitialAds.isInterstitialReady()
        : true;
    if (ready) {
      try {
        const shown = await window.rssInterstitialAds.showInterstitialAd(
          placement,
          cfg.googleAdmobInterstitialUnitId
        );
        if (shown) {
          completedLevelsSinceLastInterstitial = 0;
          lastInterstitialShownAt = Date.now();
          return { status: 'shown', provider: 'google-admob-native' };
        }
      } catch {
        // Ignore bridge errors
      }
    }
  }

  return { status: 'unavailable' };
}
