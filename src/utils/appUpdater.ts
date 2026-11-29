import { Capacitor, registerPlugin } from '@capacitor/core';

export interface AvailableUpdate {
  available: boolean;
  versionCode: number;
  versionName: string;
  apkUrl: string;
  sha256: string;
  releaseNotes?: string;
}

interface InstalledVersion {
  versionCode: number;
  versionName: string;
}

interface NativeUpdatePlugin {
  getInstalledVersion(): Promise<InstalledVersion>;
  downloadAndInstall(options: { url: string; sha256: string }): Promise<{
    status: 'permission-required' | 'installer-opened';
  }>;
}

const RssApkUpdater = registerPlugin<NativeUpdatePlugin>('RssApkUpdater');
const UPDATE_MANIFEST_URL =
  'https://github.com/riyazamra1/RSS-Liquid-Flow-Pro/releases/latest/download/update.json';
const CHECK_CACHE_MS = 15 * 60 * 1000;
let lastCheckAt = 0;
let cachedUpdate: AvailableUpdate | null = null;

export async function checkNativeUpdate(force = false): Promise<AvailableUpdate | null> {
  if (!Capacitor.isNativePlatform() || Capacitor.getPlatform() !== 'android') return null;
  if (!force && Date.now() - lastCheckAt < CHECK_CACHE_MS) return cachedUpdate;
  lastCheckAt = Date.now();

  try {
    const [installed, response] = await Promise.all([
      RssApkUpdater.getInstalledVersion(),
      fetch(UPDATE_MANIFEST_URL, { cache: 'no-store', headers: { Accept: 'application/json' } }),
    ]);
    if (!response.ok) throw new Error(`Update manifest request failed (${response.status})`);
    const manifest = await response.json() as Partial<AvailableUpdate> & { packageId?: string };
    if (
      manifest.packageId !== 'com.riyaz.rssliquidflowpro' ||
      !Number.isSafeInteger(manifest.versionCode) ||
      !manifest.versionName ||
      typeof manifest.apkUrl !== 'string' ||
      !manifest.apkUrl.startsWith('https://github.com/riyazamra1/RSS-Liquid-Flow-Pro/releases/download/') ||
      typeof manifest.sha256 !== 'string' ||
      !/^[a-f0-9]{64}$/i.test(manifest.sha256)
    ) {
      throw new Error('The RSS update manifest is invalid or does not match this app.');
    }
    if (Number(manifest.versionCode) <= installed.versionCode) {
      cachedUpdate = null;
      return null;
    }
    cachedUpdate = {
      available: true,
      versionCode: Number(manifest.versionCode),
      versionName: manifest.versionName,
      apkUrl: manifest.apkUrl,
      sha256: manifest.sha256,
      releaseNotes: typeof manifest.releaseNotes === 'string' ? manifest.releaseNotes : '',
    };
    return cachedUpdate;
  } catch (error) {
    lastCheckAt = 0;
    throw error;
  }
}

export async function downloadNativeUpdate(update: AvailableUpdate): Promise<void> {
  if (!update.available) return;
  const result = await RssApkUpdater.downloadAndInstall({ url: update.apkUrl, sha256: update.sha256 });
  if (result.status === 'permission-required') {
    throw new Error('Allow RSS Liquid Flow Pro to install updates on the Android screen, then return to the game and tap Update Now again.');
  }
}
