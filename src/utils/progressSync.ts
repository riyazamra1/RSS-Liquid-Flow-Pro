import { PlayerProgress } from '../types/game';
import {
  getAccountProgressKey,
  KEY_AUTH_EMAIL,
  KEY_DAILY_LOGIN,
  KEY_LEGACY_STATE,
  KEY_PROGRESS_V3,
  loadProgress,
  saveProgress,
} from './storage';

export const PROGRESS_SYNC_META_KEY = 'rss-liquid-flow-sync-meta';
const PROGRESS_SYNC_CHANNEL_NAME = 'rss-liquid-flow-progress-sync';

export interface ProgressSyncMeta {
  revision: number;
  updatedAt: number;
  currentLevel: number;
  bestLevel: number;
  levelsCleared: number;
  lastCompletedLevel?: number;
  reason: string;
  sourceTabId: string;
  authEmail: string | null;
}

interface BroadcastSyncMessage {
  type: 'PROGRESS_SYNC';
  meta: ProgressSyncMeta;
  progress: PlayerProgress;
}

const TAB_INSTANCE_ID =
  typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `tab-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

let lastObservedRevision = 0;

function getActiveAuthEmail(): string | null {
  if (typeof window === 'undefined') return null;
  const raw = localStorage.getItem(KEY_AUTH_EMAIL)?.trim().toLowerCase();
  return raw || null;
}

export function readProgressSyncMeta(): ProgressSyncMeta | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(PROGRESS_SYNC_META_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ProgressSyncMeta>;
    if (typeof parsed.revision !== 'number' || typeof parsed.updatedAt !== 'number') {
      return null;
    }
    return {
      revision: parsed.revision,
      updatedAt: parsed.updatedAt,
      currentLevel: Math.max(1, Number(parsed.currentLevel) || 1),
      bestLevel: Math.max(1, Number(parsed.bestLevel) || 1),
      levelsCleared: Math.max(0, Number(parsed.levelsCleared) || 0),
      lastCompletedLevel:
        typeof parsed.lastCompletedLevel === 'number' ? parsed.lastCompletedLevel : undefined,
      reason: typeof parsed.reason === 'string' ? parsed.reason : 'sync',
      sourceTabId: typeof parsed.sourceTabId === 'string' ? parsed.sourceTabId : '',
      authEmail: typeof parsed.authEmail === 'string' ? parsed.authEmail : null,
    };
  } catch {
    return null;
  }
}

/**
 * Conflict-free monotonic merge of two PlayerProgress snapshots for the same account.
 * Guarantees completed levels, stars, best scores, speed records, move records, and unlocks
 * are never overwritten or regressed across reloads or concurrent tabs.
 */
export function mergeProgressSnapshots(
  local: PlayerProgress,
  incoming: PlayerProgress
): PlayerProgress {
  const completedLevels: Record<string, boolean> = { ...local.completedLevels };
  for (const [k, v] of Object.entries(incoming.completedLevels || {})) {
    if (v) completedLevels[k] = true;
  }

  const levelStars: Record<string, number> = { ...local.levelStars };
  for (const [k, v] of Object.entries(incoming.levelStars || {})) {
    levelStars[k] = Math.max(Number(levelStars[k]) || 0, Number(v) || 0);
  }

  const levelScores: Record<string, number> = { ...local.levelScores };
  for (const [k, v] of Object.entries(incoming.levelScores || {})) {
    levelScores[k] = Math.max(Number(levelScores[k]) || 0, Number(v) || 0);
  }

  const levelBestTimes: Record<string, number> = { ...(local.levelBestTimes || {}) };
  for (const [k, v] of Object.entries(incoming.levelBestTimes || {})) {
    const incomingVal = Number(v) || 0;
    const localVal = Number(levelBestTimes[k]) || 0;
    if (incomingVal > 0) {
      levelBestTimes[k] = localVal > 0 ? Math.min(localVal, incomingVal) : incomingVal;
    }
  }

  const levelBestMoves: Record<string, number> = { ...(local.levelBestMoves || {}) };
  for (const [k, v] of Object.entries(incoming.levelBestMoves || {})) {
    const incomingVal = Number(v) || 0;
    const localVal = Number(levelBestMoves[k]) || 0;
    if (incomingVal > 0) {
      levelBestMoves[k] = localVal > 0 ? Math.min(localVal, incomingVal) : incomingVal;
    }
  }

  const perfectLevels: Record<string, boolean> = { ...local.perfectLevels };
  for (const [k, v] of Object.entries(incoming.perfectLevels || {})) {
    if (v) perfectLevels[k] = true;
  }

  const achievements: Record<string, boolean> = { ...local.achievements };
  for (const [k, v] of Object.entries(incoming.achievements || {})) {
    if (v) achievements[k] = true;
  }

  const collections: Record<string, boolean> = { ...local.collections };
  for (const [k, v] of Object.entries(incoming.collections || {})) {
    if (v) collections[k] = true;
  }

  const dailyClears: Record<string, boolean> = { ...local.dailyClears };
  for (const [k, v] of Object.entries(incoming.dailyClears || {})) {
    if (v) dailyClears[k] = true;
  }

  const highestCompleted = Object.keys(completedLevels)
    .filter((k) => completedLevels[k])
    .reduce((acc, k) => Math.max(acc, Number(k) || 0), 0);

  const levelsCleared = Math.max(
    local.levelsCleared,
    incoming.levelsCleared,
    Object.values(completedLevels).filter(Boolean).length
  );
  const currentLevel = Math.max(
    1,
    local.currentLevel,
    incoming.currentLevel,
    highestCompleted + 1
  );
  const bestLevel = Math.max(local.bestLevel, incoming.bestLevel, currentLevel);

  return {
    ...incoming,
    playerName:
      incoming.playerName && incoming.playerName !== 'Guest'
        ? incoming.playerName
        : local.playerName,
    currentLevel,
    bestLevel,
    levelsCleared,
    completedLevels,
    levelStars,
    levelScores,
    levelBestTimes,
    levelBestMoves,
    perfectLevels,
    achievements,
    collections,
    dailyClears,
    dailyChallengeStreak: Math.max(local.dailyChallengeStreak, incoming.dailyChallengeStreak),
    xp: Math.max(local.xp, incoming.xp),
    score: Math.max(local.score, incoming.score),
    bestScore: Math.max(local.bestScore, incoming.bestScore),
    totalMoves: Math.max(local.totalMoves, incoming.totalMoves),
  };
}

/**
 * Loads progress on boot and reconciles against the active signed-in account backup
 * so a page reload always restores the highest verified local progress.
 */
export function loadReconciledProgress(): PlayerProgress {
  const primary = loadProgress();
  if (typeof window === 'undefined') return primary;

  const meta = readProgressSyncMeta();
  if (meta) {
    lastObservedRevision = Math.max(lastObservedRevision, meta.revision);
  }

  const activeEmail = getActiveAuthEmail();
  if (!activeEmail) return primary;

  try {
    const rawBackup = localStorage.getItem(getAccountProgressKey(activeEmail));
    if (!rawBackup) return primary;
    const backup = JSON.parse(rawBackup) as PlayerProgress;
    if (!backup || typeof backup !== 'object') return primary;

    const merged = mergeProgressSnapshots(primary, backup);
    // Keep primary keys in sync if backup had newer level completions
    if (
      merged.currentLevel !== primary.currentLevel ||
      merged.levelsCleared !== primary.levelsCleared
    ) {
      saveProgress(merged);
    }
    return merged;
  } catch {
    return primary;
  }
}

let sharedBroadcastChannel: BroadcastChannel | null = null;

function getBroadcastChannel(): BroadcastChannel | null {
  if (typeof window === 'undefined' || typeof BroadcastChannel === 'undefined') {
    return null;
  }
  if (!sharedBroadcastChannel) {
    try {
      sharedBroadcastChannel = new BroadcastChannel(PROGRESS_SYNC_CHANNEL_NAME);
    } catch {
      return null;
    }
  }
  return sharedBroadcastChannel;
}

/**
 * Synchronously persists PlayerProgress to localStorage (all primary + per-account keys),
 * stamps an atomic sync revision, and broadcasts the update in real time to other open tabs.
 */
export function syncProgressToLocalStorage(
  progress: PlayerProgress,
  options?: {
    reason?: string;
    completedLevelId?: number;
    broadcast?: boolean;
  }
): ProgressSyncMeta | null {
  if (typeof window === 'undefined') return null;

  saveProgress(progress);

  const prevMeta = readProgressSyncMeta();
  const nextRevision = Math.max(lastObservedRevision, prevMeta?.revision ?? 0) + 1;
  lastObservedRevision = nextRevision;

  const meta: ProgressSyncMeta = {
    revision: nextRevision,
    updatedAt: Date.now(),
    currentLevel: progress.currentLevel,
    bestLevel: progress.bestLevel,
    levelsCleared: progress.levelsCleared,
    lastCompletedLevel: options?.completedLevelId,
    reason: options?.reason ?? 'progress_update',
    sourceTabId: TAB_INSTANCE_ID,
    authEmail: getActiveAuthEmail(),
  };

  try {
    localStorage.setItem(PROGRESS_SYNC_META_KEY, JSON.stringify(meta));
  } catch {
    // Ignore storage quota errors
  }

  if (options?.broadcast !== false) {
    const channel = getBroadcastChannel();
    if (channel) {
      try {
        const message: BroadcastSyncMessage = {
          type: 'PROGRESS_SYNC',
          meta,
          progress,
        };
        channel.postMessage(message);
      } catch {
        // Ignore broadcast errors on restricted contexts
      }
    }
  }

  return meta;
}

/**
 * Subscribes the active React tree to real-time progress synchronization across:
 * 1. Other open tabs/windows via BroadcastChannel and window 'storage' events
 * 2. Tab resume via 'visibilitychange' (re-hydrates newer revisions, flushes on hide)
 * 3. Instant reload/close safety via 'pagehide' and 'beforeunload'
 */
export function subscribeToRealtimeProgressSync(options: {
  getLatestProgress: () => PlayerProgress;
  onExternalProgress: (merged: PlayerProgress, meta: ProgressSyncMeta | null) => void;
}): () => void {
  if (typeof window === 'undefined') return () => {};

  const applyExternalSnapshot = (
    incoming: PlayerProgress,
    meta: ProgressSyncMeta | null
  ) => {
    const activeEmail = getActiveAuthEmail();
    if (meta?.authEmail && activeEmail && meta.authEmail !== activeEmail) {
      return;
    }
    if (meta && meta.revision <= lastObservedRevision) {
      return;
    }
    if (meta) {
      lastObservedRevision = meta.revision;
    }
    const merged = mergeProgressSnapshots(options.getLatestProgress(), incoming);
    options.onExternalProgress(merged, meta);
  };

  // 1. BroadcastChannel for instant real-time cross-tab sync
  let listenerChannel: BroadcastChannel | null = null;
  if (typeof BroadcastChannel !== 'undefined') {
    try {
      listenerChannel = new BroadcastChannel(PROGRESS_SYNC_CHANNEL_NAME);
      listenerChannel.onmessage = (event: MessageEvent<BroadcastSyncMessage>) => {
        const msg = event.data;
        if (!msg || msg.type !== 'PROGRESS_SYNC' || !msg.meta || !msg.progress) return;
        if (msg.meta.sourceTabId === TAB_INSTANCE_ID) return;
        applyExternalSnapshot(msg.progress, msg.meta);
      };
    } catch {
      listenerChannel = null;
    }
  }

  // 2. Native window 'storage' event fallback & direct localStorage edit listener
  const onStorage = (event: StorageEvent) => {
    if (!event.key) return;
    const activeEmail = getActiveAuthEmail();
    const accountKey = activeEmail ? getAccountProgressKey(activeEmail) : null;
    const watched =
      event.key === KEY_PROGRESS_V3 ||
      event.key === KEY_LEGACY_STATE ||
      event.key === KEY_DAILY_LOGIN ||
      event.key === PROGRESS_SYNC_META_KEY ||
      (accountKey !== null && event.key === accountKey);

    if (!watched) return;

    const meta = readProgressSyncMeta();
    if (meta && meta.sourceTabId === TAB_INSTANCE_ID) return;

    const hydrated = loadReconciledProgress();
    applyExternalSnapshot(hydrated, meta);
  };

  // 3. Flush immediately on tab hide / page unload and re-check on resume
  const flushSnapshot = () => {
    saveProgress(options.getLatestProgress());
  };

  const onVisibilityChange = () => {
    if (document.visibilityState === 'hidden') {
      flushSnapshot();
      return;
    }
    const meta = readProgressSyncMeta();
    if (meta && meta.revision > lastObservedRevision && meta.sourceTabId !== TAB_INSTANCE_ID) {
      const hydrated = loadReconciledProgress();
      applyExternalSnapshot(hydrated, meta);
    }
  };

  window.addEventListener('storage', onStorage);
  window.addEventListener('pagehide', flushSnapshot);
  window.addEventListener('beforeunload', flushSnapshot);
  document.addEventListener('visibilitychange', onVisibilityChange);

  return () => {
    window.removeEventListener('storage', onStorage);
    window.removeEventListener('pagehide', flushSnapshot);
    window.removeEventListener('beforeunload', flushSnapshot);
    document.removeEventListener('visibilitychange', onVisibilityChange);
    if (listenerChannel) {
      try {
        listenerChannel.close();
      } catch {
        // Ignore close errors
      }
    }
  };
}
