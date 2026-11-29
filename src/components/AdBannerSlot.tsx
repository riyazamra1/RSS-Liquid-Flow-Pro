import React, { useEffect, useMemo } from 'react';
import { AdBannerPlacement, getAdNetworkConfig, initAdNetworks } from '../utils/adManager';

export interface AdBannerSlotProps {
  placement: AdBannerPlacement;
  className?: string;
}

/**
 * AdBannerSlot
 * Strictly drives Native Android Google AdMob banners via `window.rssBannerAds`
 * when running inside the Android AdMob host. Renders zero AdSense or web placeholder boxes.
 */
export const AdBannerSlot: React.FC<AdBannerSlotProps> = ({ placement }) => {
  const config = useMemo(() => getAdNetworkConfig(), []);

  useEffect(() => {
    initAdNetworks();
    if (
      typeof window !== 'undefined' &&
      window.rssBannerAds &&
      typeof window.rssBannerAds.showBannerAd === 'function' &&
      config.googleAdmobBannerUnitId
    ) {
      void window.rssBannerAds.showBannerAd({
        placement,
        adUnitId: config.googleAdmobBannerUnitId,
        position: 'bottom',
      });
      return () => {
        if (window.rssBannerAds && typeof window.rssBannerAds.hideBannerAd === 'function') {
          void window.rssBannerAds.hideBannerAd();
        }
      };
    }
  }, [config.googleAdmobBannerUnitId, placement]);

  return null;
};
