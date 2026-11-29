import { Capacitor } from '@capacitor/core';
import {
  AppUpdate,
  AppUpdateAvailability,
  FlexibleUpdateInstallStatus,
  type PluginListenerHandle,
} from '@capawesome/capacitor-app-update';

export interface AvailableUpdate {
  available: boolean;
  versionCode?: number;
  versionName?: string;
  immediateUpdateAllowed: boolean;
  flexibleUpdateAllowed: boolean;
  installStatus?: FlexibleUpdateInstallStatus;
}

/**
 * Google Play is the source of truth for Android binary updates.
 * This works for Play Store and Play internal-app-sharing installations.
 * Sideloaded APKs are not updated by this API.
 */
export async function checkNativeUpdate(): Promise<AvailableUpdate | null> {
  if (!Capacitor.isNativePlatform() || Capacitor.getPlatform() !== 'android') return null;

  try {
    const info = await AppUpdate.getAppUpdateInfo();
    const available =
      info.updateAvailability === AppUpdateAvailability.UPDATE_AVAILABLE ||
      info.updateAvailability === AppUpdateAvailability.UPDATE_IN_PROGRESS;

    return {
      available,
      versionCode: info.availableVersionCode ? Number(info.availableVersionCode) : undefined,
      versionName: info.availableVersionName || undefined,
      immediateUpdateAllowed: Boolean(info.immediateUpdateAllowed),
      flexibleUpdateAllowed: Boolean(info.flexibleUpdateAllowed),
      installStatus: info.installStatus,
    };
  } catch {
    // An APK installed outside Play cannot query Play's update service.
    // Do not block gameplay or try to self-install APKs outside Google Play.
    return null;
  }
}

/**
 * Start a Google Play-managed update. Play handles package download, signature
 * verification and installation; no REQUEST_INSTALL_PACKAGES permission is used.
 */
export async function downloadNativeUpdate(update: AvailableUpdate): Promise<void> {
  if (!update.available) return;

  if (update.immediateUpdateAllowed) {
    await AppUpdate.performImmediateUpdate();
    return;
  }

  if (update.flexibleUpdateAllowed) {
    if (update.installStatus === FlexibleUpdateInstallStatus.DOWNLOADED) {
      await AppUpdate.completeFlexibleUpdate();
      return;
    }

    let listener: PluginListenerHandle | null = null;
    let completing = false;
    listener = await AppUpdate.addListener('onFlexibleUpdateStateChange', async (state) => {
      if (state.installStatus !== FlexibleUpdateInstallStatus.DOWNLOADED || completing) return;
      completing = true;
      try {
        await listener?.remove();
        await AppUpdate.completeFlexibleUpdate();
      } catch {
        completing = false;
      }
    });

    try {
      await AppUpdate.startFlexibleUpdate();
    } catch (error) {
      await listener?.remove();
      throw error;
    }
    return;
  }

  await AppUpdate.openAppStore({ androidPackageName: 'com.riyaz.rssliquidflowpro' });
}
