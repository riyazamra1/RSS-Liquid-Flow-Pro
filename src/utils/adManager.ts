import { Capacitor } from '@capacitor/core';
import { AdMob, AdmobConsentStatus } from '@capacitor-community/admob';

export type AdBannerPlacement = 'dashboard' | 'rewards' | 'puzzle';
export type InterstitialPlacement = 'level_complete' | 'screen_transition';

export interface InterstitialAdResult {
  status: 'shown' | 'skipped' | 'unavailable';
  provider?: 'google-admob-native';
}

declare global {
  interface Window {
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

export interface AdNetworkConfig {
  googleAdmobAppId: string | null;
  googleAdmobBannerUnitId: string | null;
  googleAdmobInterstitialUnitId: string | null;
  googleAdmobRewardedUnitId: string | null;
  googleTestMode: boolean;
}

const ADMOB_APP_ID_RE = /^ca-app-pub-\d{10,20}~\d{6,20}$/;
const ADMOB_UNIT_ID_RE = /^ca-app-pub-\d{10,20}\/\d{6,20}$/;
const GOOGLE_TEST_PUBLISHER_PREFIX = 'ca-app-pub-3940256099942544';
const GOOGLE_ADMOB_TEST_APP_ID = 'ca-app-pub-3940256099942544~3347511713';
const GOOGLE_ADMOB_TEST_BANNER_UNIT = 'ca-app-pub-3940256099942544/6300978111';
const GOOGLE_ADMOB_TEST_INTERSTITIAL_UNIT = 'ca-app-pub-3940256099942544/1033173712';
const GOOGLE_ADMOB_TEST_REWARDED_UNIT = 'ca-app-pub-3940256099942544/5224354917';

// Interstitials are intentionally sparse: first after 20 completed levels, then every 20.
const INTERSTITIAL_LEVEL_CADENCE = 20;
const INTERSTITIAL_COOLDOWN_MS = 90 * 1000;

const INTERSTITIAL_PENDING_KEY = 'rss-liquid-flow-pro-interstitial-pending-milestone';
const INTERSTITIAL_ATTEMPTED_KEY = 'rss-liquid-flow-pro-interstitial-attempted-milestone';
let pendingInterstitialMilestone = 0;
let lastInterstitialShownAt = 0;
let adMobInitialized = false;
let adMobInitialization: Promise<boolean> | null = null;

function readMilestone(key: string): number {
  if (typeof window === 'undefined') return 0;
  try {
    return Math.max(0, Math.floor(Number(window.localStorage.getItem(key)) || 0));
  } catch {
    return 0;
  }
}

function writeMilestone(key: string, value: number): void {
  if (typeof window === 'undefined') return;
  try { window.localStorage.setItem(key, String(value)); } catch { /* storage may be unavailable */ }
}

function readProductionAdmobId(key: string, pattern: RegExp): string | null {
  const raw = (import.meta.env as unknown as Record<string, unknown> | undefined)?.[key];
  if (typeof raw !== 'string') return null;
  const value = raw.trim();
  if (!pattern.test(value) || value.startsWith(GOOGLE_TEST_PUBLISHER_PREFIX)) return null;
  return value;
}

function resolveGoogleTestMode(): boolean {
  if (import.meta.env.PROD) return false;
  const raw = import.meta.env?.VITE_GOOGLE_ADS_TEST_MODE;
  if (typeof raw !== 'string' || !raw.trim()) return true;
  return !['false', '0', 'off'].includes(raw.trim().toLowerCase());
}

export function getAdNetworkConfig(): AdNetworkConfig {
  if (resolveGoogleTestMode()) {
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
    googleAdmobInterstitialUnitId: readProductionAdmobId('VITE_GOOGLE_ADMOB_INTERSTITIAL_ID', ADMOB_UNIT_ID_RE),
    googleAdmobRewardedUnitId: readProductionAdmobId('VITE_GOOGLE_ADMOB_REWARDED_ID', ADMOB_UNIT_ID_RE),
    googleTestMode: false,
  };
}

/** Collect UMP consent before initializing AdMob. Never blocks gameplay if consent/SDK fails. */
export async function ensureAdMobReady(): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) return false;
  const config = getAdNetworkConfig();
  if (!config.googleAdmobAppId) return false;
  if (adMobInitialized) return true;
  if (adMobInitialization) return adMobInitialization;

  adMobInitialization = (async () => {
    try {
      let consent = await AdMob.requestConsentInfo();
      if (
        consent.isConsentFormAvailable &&
        consent.status === AdmobConsentStatus.REQUIRED
      ) {
        consent = await AdMob.showConsentForm();
      }
      if (!consent.canRequestAds) return false;
      await AdMob.initialize();
      adMobInitialized = true;
      return true;
    } catch {
      return false;
    } finally {
      adMobInitialization = null;
    }
  })();

  return adMobInitialization;
}

/** Retained for settings compatibility; this only publishes validated IDs to the web layer. */
export function initAdNetworks(options?: { soundEnabled?: boolean }): AdNetworkConfig {
  const cfg = getAdNetworkConfig();
  if (typeof window !== 'undefined') {
    window.rssAdmobConfig = {
      appId: cfg.googleAdmobAppId,
      bannerUnitId: null, // RSS Liquid Flow Pro never displays persistent banner ads.
      interstitialUnitId: cfg.googleAdmobInterstitialUnitId,
      rewardedUnitId: cfg.googleAdmobRewardedUnitId,
      testMode: cfg.googleTestMode,
      soundEnabled: options?.soundEnabled ?? true,
    };
  }
  return cfg;
}

export function updateAdSoundSetting(soundEnabled: boolean): void {
  if (typeof window !== 'undefined' && window.rssAdmobConfig) {
    window.rssAdmobConfig.soundEnabled = soundEnabled;
  }
}

export function recordLevelCompletionForInterstitial(totalLevelsCleared: number): void {
  if (totalLevelsCleared < 1 || totalLevelsCleared % INTERSTITIAL_LEVEL_CADENCE !== 0) return;
  pendingInterstitialMilestone = totalLevelsCleared;
  writeMilestone(INTERSTITIAL_PENDING_KEY, totalLevelsCleared);
}

export function isInterstitialDue(): boolean {
  const pending = Math.max(pendingInterstitialMilestone, readMilestone(INTERSTITIAL_PENDING_KEY));
  const attempted = readMilestone(INTERSTITIAL_ATTEMPTED_KEY);
  return pending > attempted && Date.now() - lastInterstitialShownAt >= INTERSTITIAL_COOLDOWN_MS;
}

/** A single non-rewarded interstitial may be attempted at each 20-level milestone. */
export async function maybeShowInterstitialAd(
  _placement: InterstitialPlacement = 'level_complete',
  force = false
): Promise<InterstitialAdResult> {
  if (!Capacitor.isNativePlatform()) return { status: 'unavailable' };
  if (!force && !isInterstitialDue()) return { status: 'skipped' };

  // Consume this milestone even if inventory is empty, so players are not asked again at level 21.
  const milestone = Math.max(pendingInterstitialMilestone, readMilestone(INTERSTITIAL_PENDING_KEY));
  writeMilestone(INTERSTITIAL_ATTEMPTED_KEY, milestone);
  pendingInterstitialMilestone = 0;

  const config = getAdNetworkConfig();
  if (!config.googleAdmobInterstitialUnitId || !(await ensureAdMobReady())) {
    return { status: 'unavailable' };
  }

  try {
    const prepared = await AdMob.prepareInterstitial({
      adId: config.googleAdmobInterstitialUnitId,
      immersiveMode: true,
    });
    await AdMob.showInterstitial({ adId: prepared.adUnitId });
    lastInterstitialShownAt = Date.now();
    return { status: 'shown', provider: 'google-admob-native' };
  } catch {
    return { status: 'unavailable' };
  }
}
