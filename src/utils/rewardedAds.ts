import { Capacitor } from '@capacitor/core';
import { AdMob } from '@capacitor-community/admob';
import { ensureAdMobReady, getAdNetworkConfig } from './adManager';

export type RewardedAdPlacement =
  | 'extra-jar'
  | 'extra-time'
  | 'extra-moves'
  | 'extra-life'
  | 'extra-spin';

export interface RewardedAdResult {
  status: 'rewarded' | 'dismissed' | 'unavailable';
  message: string;
}

function getUnavailableMessage(placement: RewardedAdPlacement): string {
  switch (placement) {
    case 'extra-jar': return 'No rewarded ad is available right now. The extra jar remains locked.';
    case 'extra-life': return 'No rewarded ad is available right now. Your life progress is unchanged.';
    case 'extra-time': return 'No rewarded ad is available right now to add extra time.';
    case 'extra-moves': return 'No rewarded ad is available right now to add extra moves.';
    case 'extra-spin': return 'No rewarded ad is available right now to unlock an extra spin.';
  }
}

export function isRewardedAdSdkAvailable(_placement: RewardedAdPlacement = 'extra-jar'): boolean {
  return (
    typeof window !== 'undefined' &&
    Capacitor.isNativePlatform() &&
    Boolean(getAdNetworkConfig().googleAdmobRewardedUnitId)
  );
}

/** A reward is granted only when Google's native rewarded-ad promise returns its reward item. */
export async function requestRewardedAd(
  placement: RewardedAdPlacement
): Promise<RewardedAdResult> {
  const unavailable = getUnavailableMessage(placement);
  if (!Capacitor.isNativePlatform()) {
    return { status: 'unavailable', message: 'Rewarded ads are available in the Android app only.' };
  }

  const config = getAdNetworkConfig();
  if (!config.googleAdmobRewardedUnitId || !(await ensureAdMobReady())) {
    return { status: 'unavailable', message: unavailable };
  }

  try {
    const prepared = await AdMob.prepareRewardVideoAd({
      adId: config.googleAdmobRewardedUnitId,
      immersiveMode: true,
    });
    const reward = await AdMob.showRewardVideoAd({ adId: prepared.adUnitId });
    if (reward && Number(reward.amount) >= 0) {
      return { status: 'rewarded', message: 'Reward unlocked!' };
    }
    return { status: 'unavailable', message: unavailable };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (message.includes('REWARDED_AD_CANCELLED')) {
      return { status: 'dismissed', message: 'Watch the full ad to receive the reward.' };
    }
    return { status: 'unavailable', message: unavailable };
  }
}
