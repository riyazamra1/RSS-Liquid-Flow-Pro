import { getAdNetworkConfig, initAdNetworks } from './adManager';

export type RewardedAdPlacement = 'extra-jar' | 'extra-time' | 'extra-moves' | 'extra-life';

export interface RewardedAdResult {
  status: 'rewarded' | 'dismissed' | 'unavailable';
  message: string;
}

interface CustomRewardedAdsBridge {
  isAdReady?: (placement: RewardedAdPlacement) => boolean;
  showRewardedAd: (
    placement: RewardedAdPlacement,
    adUnitId?: string
  ) => Promise<boolean | { rewarded: boolean; dismissed?: boolean }>;
}

declare global {
  interface Window {
    rssRewardedAds?: CustomRewardedAdsBridge;
  }
}

function getUnavailableMessage(placement: RewardedAdPlacement): string {
  switch (placement) {
    case 'extra-jar':
      return 'No Google AdMob ad available right now. Extra jar stays locked.';
    case 'extra-life':
      return 'No Google AdMob ad available right now. Wait for refill or claim a life from friends.';
    case 'extra-time':
      return 'No Google AdMob ad available right now to add extra time.';
    case 'extra-moves':
      return 'No Google AdMob ad available right now to add extra moves.';
  }
}

/**
 * Checks whether the native Google AdMob rewarded bridge (`window.rssRewardedAds`) is available
 * and a valid AdMob rewarded unit ID is configured for the active build environment.
 */
export function isRewardedAdSdkAvailable(placement: RewardedAdPlacement = 'extra-jar'): boolean {
  if (typeof window === 'undefined') return false;
  if (!getAdNetworkConfig().googleAdmobRewardedUnitId) return false;
  if (window.rssRewardedAds && typeof window.rssRewardedAds.showRewardedAd === 'function') {
    if (typeof window.rssRewardedAds.isAdReady === 'function') {
      return Boolean(window.rssRewardedAds.isAdReady(placement));
    }
    return true;
  }
  return false;
}

/**
 * Requests a genuine rewarded ad strictly from Google AdMob (`window.rssRewardedAds`).
 * Strictly NEVER simulates a fake countdown or grants a reward when no AdMob ad fill is available.
 */
export async function requestRewardedAd(
  placement: RewardedAdPlacement
): Promise<RewardedAdResult> {
  const unavailableMsg = getUnavailableMessage(placement);

  if (typeof window === 'undefined') {
    return { status: 'unavailable', message: unavailableMsg };
  }

  const cfg = initAdNetworks();
  if (!cfg.googleAdmobRewardedUnitId) {
    return { status: 'unavailable', message: unavailableMsg };
  }

  if (window.rssRewardedAds && typeof window.rssRewardedAds.showRewardedAd === 'function') {
    const nativeReady =
      typeof window.rssRewardedAds.isAdReady === 'function'
        ? window.rssRewardedAds.isAdReady(placement)
        : true;

    if (!nativeReady) {
      return { status: 'unavailable', message: unavailableMsg };
    }

    try {
      const outcome = await window.rssRewardedAds.showRewardedAd(
        placement,
        cfg.googleAdmobRewardedUnitId
      );
      const rewarded = typeof outcome === 'boolean' ? outcome : Boolean(outcome?.rewarded);
      const dismissed = typeof outcome === 'object' && Boolean(outcome?.dismissed);
      if (rewarded) {
        return { status: 'rewarded', message: 'Reward unlocked!' };
      }
      if (dismissed) {
        return {
          status: 'dismissed',
          message: 'Ad closed early. Watch the full ad to receive the reward.',
        };
      }
    } catch {
      return { status: 'unavailable', message: unavailableMsg };
    }
  }

  return { status: 'unavailable', message: unavailableMsg };
}
