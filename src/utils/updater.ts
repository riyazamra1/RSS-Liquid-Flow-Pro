import { Capacitor, registerPlugin } from '@capacitor/core';

// Android releases are published by the existing GitHub Actions workflow as
// update.json + a signed APK on the stable rss-liquid-flow-pro-latest release.
const ANDROID_UPDATE_RELEASE_API =
  'https://api.github.com/repos/riyazamra1/RSS-Liquid-Flow-Pro/releases/tags/rss-liquid-flow-pro-latest';
const VERSION_STORAGE_KEY = 'rss-liquid-flow-app-version';
const PENDING_UPDATE_KEY = 'rss-liquid-flow-pending-update';
const LAST_CHECK_KEY = 'rss-liquid-flow-last-update-check';

export const CURRENT_APP_VERSION = '2.5.5';
export const APP_BUILD_DATE = '2026-11-29';

interface NativeUpdateInfo {
  available: boolean;
  versionCode: number;
  versionName: string;
  apkUrl: string;
  sha256: string;
}

interface NativeUpdater {
  checkForUpdate(): Promise<NativeUpdateInfo>;
  downloadAndInstall(options: { apkUrl: string; sha256: string }): Promise<{ started: boolean }>;
}

const NativeUpdater = registerPlugin<NativeUpdater>('RssAppUpdater');

export interface UpdateCheckResult {
  hasUpdate: boolean;
  currentVersion: string;
  latestVersion: string;
  releaseNotes?: string;
  releaseDate?: string;
  requiresReinstall: boolean;
  error?: string;
}

interface PendingAndroidUpdate {
  platform: 'android';
  versionCode: number;
  versionName: string;
  apkUrl: string;
  sha256: string;
}

function isAndroidNative(): boolean {
  return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
}

export function getCurrentAppVersion(): string {
  return CURRENT_APP_VERSION;
}

export function getStoredAppVersion(): string {
  if (typeof window === 'undefined') return CURRENT_APP_VERSION;
  return localStorage.getItem(VERSION_STORAGE_KEY) || CURRENT_APP_VERSION;
}

export function getLastUpdateCheckTime(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(LAST_CHECK_KEY);
}

function savePendingAndroidUpdate(update: PendingAndroidUpdate): void {
  localStorage.setItem(PENDING_UPDATE_KEY, JSON.stringify(update));
}

function readPendingAndroidUpdate(): PendingAndroidUpdate | null {
  try {
    const raw = localStorage.getItem(PENDING_UPDATE_KEY);
    if (!raw) return null;
    const value = JSON.parse(raw) as Partial<PendingAndroidUpdate>;
    if (
      value.platform !== 'android' ||
      !Number.isFinite(value.versionCode) ||
      typeof value.versionName !== 'string' ||
      typeof value.apkUrl !== 'string' ||
      typeof value.sha256 !== 'string'
    ) return null;
    return value as PendingAndroidUpdate;
  } catch {
    return null;
  }
}

/** Checks the signed Android release through the native updater (not WebView fetch). */
export async function checkForAppUpdates(): Promise<UpdateCheckResult> {
  if (typeof window === 'undefined') {
    return {
      hasUpdate: false,
      currentVersion: CURRENT_APP_VERSION,
      latestVersion: CURRENT_APP_VERSION,
      requiresReinstall: false,
    };
  }

  localStorage.setItem(
    LAST_CHECK_KEY,
    new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  );

  try {
    if (isAndroidNative()) {
      const remote = await NativeUpdater.checkForUpdate();
      const hasUpdate = Boolean(remote.available && remote.apkUrl && remote.sha256);
      if (hasUpdate) {
        savePendingAndroidUpdate({
          platform: 'android',
          versionCode: remote.versionCode,
          versionName: remote.versionName,
          apkUrl: remote.apkUrl,
          sha256: remote.sha256,
        });
      }
      return {
        hasUpdate,
        currentVersion: CURRENT_APP_VERSION,
        latestVersion: remote.versionName || CURRENT_APP_VERSION,
        releaseNotes: 'A signed RSS Liquid Flow Pro Android update is available.',
        releaseDate: 'Latest release',
        requiresReinstall: true,
      };
    }

    // Web/PWA fallback. This endpoint is absolute and does not resolve against
    // Capacitor's local WebView origin.
    const response = await fetch(ANDROID_UPDATE_RELEASE_API, {
      headers: { Accept: 'application/vnd.github+json', 'Cache-Control': 'no-cache' },
      cache: 'no-store',
    });
    if (!response.ok) throw new Error(`Release service returned HTTP ${response.status}`);
    const release = await response.json();
    const metadataAsset = Array.isArray(release.assets)
      ? release.assets.find((asset: { name?: string }) => asset.name === 'update.json')
      : null;
    if (!metadataAsset?.browser_download_url) {
      throw new Error('Latest release has no update metadata yet');
    }
    const metadataResponse = await fetch(metadataAsset.browser_download_url, { cache: 'no-store' });
    if (!metadataResponse.ok) throw new Error(`Update metadata returned HTTP ${metadataResponse.status}`);
    const metadata = await metadataResponse.json();
    const pending: PendingAndroidUpdate = {
      platform: 'android',
      versionCode: Number(metadata.versionCode || 0),
      versionName: String(metadata.versionName || ''),
      apkUrl: String(metadata.apkUrl || ''),
      sha256: String(metadata.sha256 || ''),
    };
    const hasUpdate = pending.versionCode > 0 && Boolean(pending.apkUrl && pending.sha256);
    if (hasUpdate) savePendingAndroidUpdate(pending);
    return {
      hasUpdate,
      currentVersion: CURRENT_APP_VERSION,
      latestVersion: pending.versionName || CURRENT_APP_VERSION,
      releaseNotes: 'A signed RSS Liquid Flow Pro Android update is available.',
      requiresReinstall: true,
    };
  } catch (error) {
    return {
      hasUpdate: false,
      currentVersion: CURRENT_APP_VERSION,
      latestVersion: CURRENT_APP_VERSION,
      requiresReinstall: false,
      error: error instanceof Error ? error.message : 'Unknown update-check error',
    };
  }
}

/**
 * Downloads the signed APK, verifies its SHA-256 digest in native Android code,
 * then opens Android's package installer. Android always asks the user to
 * approve installation; silent APK installation is not permitted for this app.
 */
export async function applyAppUpdate(_targetVersion?: string): Promise<void> {
  if (typeof window === 'undefined') return;

  if (isAndroidNative()) {
    const pending = readPendingAndroidUpdate();
    if (!pending) throw new Error('No verified Android update is pending. Check for updates again.');
    if (!pending.apkUrl.startsWith('https://github.com/')) {
      throw new Error('The update download URL is not an approved RSS GitHub release URL.');
    }
    if (!/^[a-f0-9]{64}$/i.test(pending.sha256)) {
      throw new Error('The update metadata contains an invalid SHA-256 checksum.');
    }
    await NativeUpdater.downloadAndInstall({ apkUrl: pending.apkUrl, sha256: pending.sha256 });
    return;
  }

  // A web build cannot install an Android package. Keep the app open rather
  // than pretending that changing a local version string performs an update.
  throw new Error('Android APK installation is available only in the RSS Liquid Flow Android app.');
}

/** Retained for compatibility with older UI/tests; it no longer creates fake updates. */
export function simulateNewVersion(version = CURRENT_APP_VERSION): string {
  return version;
}

export function clearPendingSimulatedUpdate(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(PENDING_UPDATE_KEY);
}
