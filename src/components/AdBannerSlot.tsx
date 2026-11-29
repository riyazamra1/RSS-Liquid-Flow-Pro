import React from 'react';

export interface AdBannerSlotProps {
  placement: 'dashboard' | 'rewards' | 'puzzle';
  className?: string;
}

/**
 * RSS Liquid Flow Pro intentionally has no persistent banner advertisements.
 * Ads are limited to the 20-level interstitial milestone and player-requested
 * rewarded actions (extra jar, time, moves, life progress, and bonus spin).
 */
export const AdBannerSlot: React.FC<AdBannerSlotProps> = () => null;
