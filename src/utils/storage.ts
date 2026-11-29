import {
  CalculatedDailyReward,
  DailyMissionDefinition,
  DailyMissionProgress,
  DailyRewardTier,
  FriendEntry,
  GameSettings,
  PlayerProgress,
  SocialAchievementDefinition,
  SocialStats,
  SpinWheelRecord,
  SpinWheelSegment,
} from '../types/game';
import { ACHIEVEMENTS, GARDEN_PLANTS } from './levelGenerator';
import { normalizeThemeId } from './themes';

// Preserve exact RSS LIQUID FLOW localStorage keys so existing progress is NEVER lost or wiped
export const KEY_PROGRESS_V3 = 'liquid-flow-progress-v3';
export const KEY_LEGACY_STATE = 'liquid-flow-progress';
export const KEY_DAILY_LOGIN = 'liquid-flow-login';
export const KEY_SETTINGS = 'liquid-flow-settings';
export const KEY_AUTH_EMAIL = 'rss-liquid-flow-auth';

export function getAccountProgressKey(email: string): string {
  return `rss-liquid-flow-progress-user:${email.trim().toLowerCase()}`;
}

export const MAX_STANDARD_LIVES = 5;
export const LIFE_REFILL_MS = 30 * 60 * 1000; // 30 minutes per life
export const MAX_DAILY_LIFE_REFILLS = 20; // Daily life refill limit = 20
export const ADS_REQUIRED_FOR_EXTRA_LIFE = 3; // 3 ads watched = +1 life
export const MAX_FRIEND_LIVES_PER_DAY = 2;

const FRIEND_AVATAR_COLORS = [
  '#E01E37',
  '#1FA84F',
  '#7B2CBF',
  '#E59B14',
  '#0E9AA7',
  '#D94929',
];

export const DEFAULT_STARTER_FRIENDS: FriendEntry[] = [];

/**
 * 7-Day Daily Login Reward Schedule granting escalating coins and bonus lives.
 */
export const DAILY_REWARD_SCHEDULE: DailyRewardTier[] = [
  { day: 1, label: 'Day 1', rewardType: 'coins', coins: 50, lives: 0 },
  { day: 2, label: 'Day 2', rewardType: 'lives', coins: 0, lives: 1 },
  { day: 3, label: 'Day 3', rewardType: 'coins', coins: 100, lives: 0 },
  { day: 4, label: 'Day 4', rewardType: 'lives', coins: 0, lives: 2 },
  { day: 5, label: 'Day 5', rewardType: 'coins', coins: 150, lives: 0 },
  { day: 6, label: 'Day 6', rewardType: 'bundle', coins: 75, lives: 2 },
  { day: 7, label: 'Day 7', rewardType: 'bundle', coins: 300, lives: 3, highlight: true },
];

export const DAILY_MISSIONS_DEFINITIONS: DailyMissionDefinition[] = [
  {
    id: 'solve_levels',
    title: 'Solve 3 levels',
    description: 'Complete any 3 liquid sorting levels today.',
    metric: 'levelsSolved',
    target: 3,
    rewardCoins: 120,
    rewardXp: 150,
  },
  {
    id: 'earn_coins',
    title: 'Earn 500 coins',
    description: 'Collect 500 coins from puzzles or daily bonuses today.',
    metric: 'coinsEarned',
    target: 500,
    rewardCoins: 150,
    rewardXp: 200,
  },
  {
    id: 'gift_lives',
    title: 'Gift 2 lives',
    description: 'Send 2 lives to your friends today.',
    metric: 'livesGifted',
    target: 2,
    rewardCoins: 100,
    rewardXp: 125,
  },
];

export const SOCIAL_ACHIEVEMENTS: SocialAchievementDefinition[] = [
  {
    id: 'social_friends_1',
    title: 'First Companion',
    milestoneLabel: '1 Friend Added',
    description: 'Add your first friend to the leaderboard.',
    metric: 'totalFriendsAdded',
    target: 1,
    rewardCoins: 50,
    rewardXp: 60,
    tier: 'bronze',
    icon: 'user-plus',
  },
  {
    id: 'social_friends_5',
    title: 'Social Circle',
    milestoneLabel: '5 Friends Added',
    description: 'Grow your community roster to 5 friends.',
    metric: 'totalFriendsAdded',
    target: 5,
    rewardCoins: 150,
    rewardXp: 180,
    tier: 'silver',
    icon: 'users',
  },
  {
    id: 'social_friends_10',
    title: 'Guild Captain',
    milestoneLabel: '10 Friends Added',
    description: 'Build an active squad of 10 friends.',
    metric: 'totalFriendsAdded',
    target: 10,
    rewardCoins: 300,
    rewardXp: 350,
    tier: 'gold',
    icon: 'crown',
  },
  {
    id: 'social_lives_sent_5',
    title: 'Kind Gifter',
    milestoneLabel: '5 Lives Sent',
    description: 'Send 5 bonus lives to help friends keep playing.',
    metric: 'totalLivesSent',
    target: 5,
    rewardCoins: 75,
    rewardXp: 90,
    tier: 'bronze',
    icon: 'heart',
  },
  {
    id: 'social_lives_sent_25',
    title: 'Heart Guardian',
    milestoneLabel: '25 Lives Sent',
    description: 'Share 25 lives across your friend list.',
    metric: 'totalLivesSent',
    target: 25,
    rewardCoins: 200,
    rewardXp: 240,
    tier: 'silver',
    icon: 'send',
  },
  {
    id: 'social_lives_sent_100',
    title: 'Life Benefactor',
    milestoneLabel: '100 Lives Sent',
    description: 'Reach 100 total lives sent to the community.',
    metric: 'totalLivesSent',
    target: 100,
    rewardCoins: 500,
    rewardXp: 600,
    tier: 'platinum',
    icon: 'handshake',
  },
  {
    id: 'social_lives_claimed_10',
    title: 'Team Spirit',
    milestoneLabel: '10 Lives Claimed',
    description: 'Claim 10 bonus lives gifted by your friends.',
    metric: 'totalLivesClaimed',
    target: 10,
    rewardCoins: 120,
    rewardXp: 150,
    tier: 'silver',
    icon: 'gift',
  },
  {
    id: 'social_shares_3',
    title: 'Community Herald',
    milestoneLabel: '3 Invites Shared',
    description: 'Invite others by sharing RSS Liquid Flow 3 times.',
    metric: 'totalShares',
    target: 3,
    rewardCoins: 150,
    rewardXp: 175,
    tier: 'gold',
    icon: 'share',
  },
];

function sumFriendDateCounts(friends: FriendEntry[], field: 'sentDates' | 'receivedDates'): number {
  return friends.reduce((sum, friend) => {
    const map = friend[field] || {};
    const friendTotal = Object.values(map).reduce((s, n) => s + Math.max(0, Number(n) || 0), 0);
    return sum + friendTotal;
  }, 0);
}

export function normalizeSocialStats(raw: unknown, friends: FriendEntry[]): SocialStats {
  const obj = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const derivedLivesSent = sumFriendDateCounts(friends, 'sentDates');
  const derivedLivesClaimed = sumFriendDateCounts(friends, 'receivedDates');
  const derivedFriendsAdded = friends.length;

  return {
    totalLivesSent: Math.max(
      derivedLivesSent,
      Math.max(0, Math.floor(Number(obj.totalLivesSent) || 0))
    ),
    totalLivesClaimed: Math.max(
      derivedLivesClaimed,
      Math.max(0, Math.floor(Number(obj.totalLivesClaimed) || 0))
    ),
    totalFriendsAdded: Math.max(
      derivedFriendsAdded,
      Math.max(0, Math.floor(Number(obj.totalFriendsAdded) || 0))
    ),
    totalShares: Math.max(0, Math.floor(Number(obj.totalShares) || 0)),
    claimedBadgeIds: Array.isArray(obj.claimedBadgeIds)
      ? Array.from(
          new Set(obj.claimedBadgeIds.filter((id): id is string => typeof id === 'string'))
        )
      : [],
  };
}

export const XP_PER_LEVEL = 250;

export function getXpLevelInfo(xp: number) {
  const safeXp = Math.max(0, Math.floor(Number(xp) || 0));
  const level = Math.floor(safeXp / XP_PER_LEVEL) + 1;
  const currentLevelXp = safeXp % XP_PER_LEVEL;
  const progressPct = Math.round((currentLevelXp / XP_PER_LEVEL) * 100);
  return {
    totalXp: safeXp,
    level,
    currentLevelXp,
    nextLevelXp: XP_PER_LEVEL,
    xpToNext: XP_PER_LEVEL - currentLevelXp,
    progressPct,
  };
}

export function normalizeDailyMissions(
  raw: unknown,
  dateKey: string = formatDateKey()
): DailyMissionProgress {
  if (!raw || typeof raw !== 'object') {
    return {
      dateKey,
      levelsSolved: 0,
      coinsEarned: 0,
      livesGifted: 0,
      claimedMissionIds: [],
    };
  }
  const obj = raw as Record<string, unknown>;
  if (obj.dateKey !== dateKey) {
    return {
      dateKey,
      levelsSolved: 0,
      coinsEarned: 0,
      livesGifted: 0,
      claimedMissionIds: [],
    };
  }
  return {
    dateKey,
    levelsSolved: Math.max(0, Math.floor(Number(obj.levelsSolved) || 0)),
    coinsEarned: Math.max(0, Math.floor(Number(obj.coinsEarned) || 0)),
    livesGifted: Math.max(0, Math.floor(Number(obj.livesGifted) || 0)),
    claimedMissionIds: Array.isArray(obj.claimedMissionIds)
      ? obj.claimedMissionIds.filter((id): id is string => typeof id === 'string')
      : [],
  };
}

export function formatDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getOffsetDateKey(baseDateKey: string, dayDelta: number): string {
  const [y, m, d] = baseDateKey.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, (d || 1) + dayDelta);
  return formatDateKey(dt);
}

function safeParse<T>(raw: string | null): Partial<T> {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function recomputeLives(
  lifeState: {
    count: number;
    lastRefillAt: number;
    dailyRefillDate?: string;
    dailyRefillsUsed?: number;
    adWatchProgress?: number;
  },
  dateKey: string = formatDateKey()
): {
  count: number;
  lastRefillAt: number;
  nextRefillAt: number;
  dailyRefillDate: string;
  dailyRefillsUsed: number;
  dailyRefillsRemaining: number;
  adWatchProgress: number;
} {
  const now = Date.now();
  let count = Number.isFinite(lifeState?.count)
    ? Math.max(0, Math.floor(lifeState.count))
    : MAX_STANDARD_LIVES;
  let lastRefillAt = Number(lifeState?.lastRefillAt) || 0;
  const storedDate =
    typeof lifeState?.dailyRefillDate === 'string' && lifeState.dailyRefillDate
      ? lifeState.dailyRefillDate
      : dateKey;
  let dailyRefillsUsed =
    storedDate === dateKey
      ? Math.max(0, Math.min(MAX_DAILY_LIFE_REFILLS, Math.floor(Number(lifeState?.dailyRefillsUsed) || 0)))
      : 0;
  const adWatchProgress = Math.max(
    0,
    Math.min(ADS_REQUIRED_FOR_EXTRA_LIFE - 1, Math.floor(Number(lifeState?.adWatchProgress) || 0))
  );

  if (count < MAX_STANDARD_LIVES) {
    const remainingQuota = Math.max(0, MAX_DAILY_LIFE_REFILLS - dailyRefillsUsed);
    if (remainingQuota > 0) {
      if (!lastRefillAt) lastRefillAt = now;
      const elapsed = Math.max(0, now - lastRefillAt);
      const rawGained = Math.floor(elapsed / LIFE_REFILL_MS);
      const neededToMax = MAX_STANDARD_LIVES - count;
      const actualGained = Math.min(rawGained, neededToMax, remainingQuota);
      if (actualGained > 0) {
        count += actualGained;
        dailyRefillsUsed += actualGained;
        if (count >= MAX_STANDARD_LIVES || dailyRefillsUsed >= MAX_DAILY_LIFE_REFILLS) {
          lastRefillAt = 0;
        } else {
          lastRefillAt = lastRefillAt + actualGained * LIFE_REFILL_MS;
        }
      }
    } else {
      // Daily refill limit (20/day) reached — timer pauses until next day
      lastRefillAt = 0;
    }
  } else {
    lastRefillAt = 0;
  }

  const dailyRefillsRemaining = Math.max(0, MAX_DAILY_LIFE_REFILLS - dailyRefillsUsed);
  const canTimerRefill = count < MAX_STANDARD_LIVES && dailyRefillsRemaining > 0;

  return {
    count,
    lastRefillAt: canTimerRefill ? lastRefillAt || now : 0,
    nextRefillAt: canTimerRefill ? (lastRefillAt || now) + LIFE_REFILL_MS : 0,
    dailyRefillDate: dateKey,
    dailyRefillsUsed,
    dailyRefillsRemaining,
    adWatchProgress,
  };
}

function normalizeFriends(raw: unknown): FriendEntry[] {
  if (!Array.isArray(raw)) return [];
  const DEMO_NAMES = ['maya', 'arjun', 'lina', 'omar'];
  const DEMO_IDS = ['f-maya', 'f-arjun', 'f-lina', 'f-omar'];
  return raw
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .filter((item) => {
      const name = String(item.name || '').toLowerCase();
      const id = String(item.id || '');
      return !DEMO_NAMES.includes(name) && !DEMO_IDS.includes(id);
    })
    .map((item, idx) => ({
      id: typeof item.id === 'string' && item.id ? item.id : `friend-${idx + 1}`,
      name: typeof item.name === 'string' && item.name.trim() ? item.name.trim().slice(0, 20) : `Friend ${idx + 1}`,
      level: Math.max(1, Math.min(999, Math.floor(Number(item.level) || 1))),
      avatarColor:
        typeof item.avatarColor === 'string' && item.avatarColor
          ? item.avatarColor
          : FRIEND_AVATAR_COLORS[idx % FRIEND_AVATAR_COLORS.length],
      sentDates:
        item.sentDates && typeof item.sentDates === 'object'
          ? { ...(item.sentDates as Record<string, number>) }
          : {},
      receivedDates:
        item.receivedDates && typeof item.receivedDates === 'object'
          ? { ...(item.receivedDates as Record<string, number>) }
          : {},
    }));
}

/**
 * Loads existing player progress from RSS LIQUID FLOW localStorage keys without overwriting or resetting.
 */
export function loadProgress(): PlayerProgress {
  if (typeof window === 'undefined') {
    return createDefaultProgress();
  }

  const v3 = safeParse<Record<string, unknown>>(localStorage.getItem(KEY_PROGRESS_V3));
  const legacy = safeParse<Record<string, unknown>>(localStorage.getItem(KEY_LEGACY_STATE));
  const loginRaw = safeParse<Record<string, unknown>>(localStorage.getItem(KEY_DAILY_LOGIN));

  const completedLevels: Record<string, boolean> =
    v3.completedLevels && typeof v3.completedLevels === 'object'
      ? { ...(v3.completedLevels as Record<string, boolean>) }
      : {};

  const levelStars: Record<string, number> =
    v3.levelStars && typeof v3.levelStars === 'object'
      ? { ...(v3.levelStars as Record<string, number>) }
      : {};

  const levelScores: Record<string, number> =
    v3.levelScores && typeof v3.levelScores === 'object'
      ? { ...(v3.levelScores as Record<string, number>) }
      : {};

  const levelBestTimes: Record<string, number> =
    v3.levelBestTimes && typeof v3.levelBestTimes === 'object'
      ? { ...(v3.levelBestTimes as Record<string, number>) }
      : {};

  const levelBestMoves: Record<string, number> =
    v3.levelBestMoves && typeof v3.levelBestMoves === 'object'
      ? { ...(v3.levelBestMoves as Record<string, number>) }
      : {};

  const perfectLevels: Record<string, boolean> =
    v3.perfectLevels && typeof v3.perfectLevels === 'object'
      ? { ...(v3.perfectLevels as Record<string, boolean>) }
      : {};

  const legacyLevel = Math.max(1, Number(legacy.level) || 1);
  const storedBestLevel = Math.max(1, Number(v3.bestLevel) || legacyLevel);

  if (Object.keys(completedLevels).length === 0 && storedBestLevel > 1) {
    for (let i = 1; i < storedBestLevel; i++) {
      completedLevels[String(i)] = true;
      if (!levelStars[String(i)]) levelStars[String(i)] = 1;
    }
  }

  const levelsCleared = Math.max(
    Number(v3.levelsCleared) || 0,
    Object.values(completedLevels).filter(Boolean).length
  );

  const highestCompleted = Object.keys(completedLevels)
    .filter((k) => completedLevels[k])
    .reduce((acc, k) => Math.max(acc, Number(k) || 0), 0);

  const v3CurrentLevel = Math.max(0, Number(v3.currentLevel) || 0);
  const currentLevel = Math.max(
    1,
    v3CurrentLevel || Number(legacy.level) || highestCompleted + 1,
    highestCompleted + 1
  );
  const bestLevel = Math.max(storedBestLevel, highestCompleted + 1, currentLevel);

  const rawLife = (v3.lifeState as Partial<PlayerProgress['lifeState']> | undefined) || {
    count: MAX_STANDARD_LIVES,
    lastRefillAt: 0,
  };
  const syncedLife = recomputeLives({
    count: rawLife.count === 0 ? 0 : Number(rawLife.count) || MAX_STANDARD_LIVES,
    lastRefillAt: Number(rawLife.lastRefillAt) || 0,
    dailyRefillDate: typeof rawLife.dailyRefillDate === 'string' ? rawLife.dailyRefillDate : undefined,
    dailyRefillsUsed: Number(rawLife.dailyRefillsUsed) || 0,
    adWatchProgress: Number(rawLife.adWatchProgress) || 0,
  });

  const achievements: Record<string, boolean> = {
    ...((v3.achievements as Record<string, boolean>) || {}),
  };
  ACHIEVEMENTS.forEach((a) => {
    if (levelsCleared >= a.target) achievements[a.id] = true;
  });

  const collections: Record<string, boolean> = {
    ...((v3.collections as Record<string, boolean>) || {}),
  };
  GARDEN_PLANTS.forEach((p) => {
    if (levelsCleared >= p.unlockAt) collections[p.id] = true;
  });

  const lastClaimDate =
    (typeof loginRaw.lastClaimDate === 'string' ? loginRaw.lastClaimDate : null) ||
    (typeof loginRaw.last === 'string' ? loginRaw.last : null) ||
    (typeof v3.loginDate === 'string' ? v3.loginDate : null);

  const loginStreak = Math.max(0, Number(loginRaw.streak) || Number(v3.streak) || 0);

  const totalClaims = Math.max(
    0,
    Number(loginRaw.totalClaims) || Number(v3.loginClaims) || (lastClaimDate ? 1 : 0)
  );

  const claimedDates = Array.isArray(loginRaw.claimedDates)
    ? (loginRaw.claimedDates as string[])
    : lastClaimDate
    ? [lastClaimDate]
    : [];

  const rawSpinWheel =
    v3.spinWheel && typeof v3.spinWheel === 'object'
      ? (v3.spinWheel as Record<string, unknown>)
      : {};
  const lastFreeSpinDate =
    typeof rawSpinWheel.lastFreeSpinDate === 'string' ? rawSpinWheel.lastFreeSpinDate : null;
  const lastSpinDate =
    typeof rawSpinWheel.lastSpinDate === 'string'
      ? rawSpinWheel.lastSpinDate
      : lastFreeSpinDate;
  const rawSpinsToday = Number(rawSpinWheel.spinsToday);
  const spinsToday = Number.isFinite(rawSpinsToday)
    ? Math.max(0, Math.min(MAX_DAILY_SPINS + 1, Math.floor(rawSpinsToday)))
    : lastSpinDate
    ? 1
    : 0;
  const bonusSpinsDate =
    typeof rawSpinWheel.bonusSpinsDate === 'string' ? rawSpinWheel.bonusSpinsDate : null;
  const bonusSpinsToday = Math.max(0, Math.min(1, Math.floor(Number(rawSpinWheel.bonusSpinsToday) || 0)));
  const spinWheel: SpinWheelRecord = {
    lastFreeSpinDate,
    lastSpinDate,
    spinsToday,
    bonusSpinsDate,
    bonusSpinsToday,
    totalSpins: Math.max(0, Math.floor(Number(rawSpinWheel.totalSpins) || 0)),
    lastOutcomeLabel:
      typeof rawSpinWheel.lastOutcomeLabel === 'string'
        ? rawSpinWheel.lastOutcomeLabel
        : undefined,
  };

  const friends = normalizeFriends(v3.friends);
  const socialStats = normalizeSocialStats(v3.socialStats, friends);

  return {
    playerName: typeof v3.playerName === 'string' && v3.playerName.trim() ? v3.playerName : 'Guest',
    currentLevel,
    bestLevel,
    levelsCleared,
    completedLevels,
    levelStars,
    levelScores,
    levelBestTimes,
    levelBestMoves,
    coins: Math.max(0, Number(v3.coins ?? legacy.coins) || 0),
    xp: Math.max(0, Number(v3.xp) || 0),
    bestScore: Math.max(0, Number(v3.bestScore ?? legacy.bestScore ?? legacy.score) || 0),
    score: Math.max(0, Number(v3.score ?? legacy.score) || 0),
    totalMoves: Math.max(0, Number(v3.totalMoves ?? legacy.moves) || 0),
    lifeState: {
      count: syncedLife.count,
      lastRefillAt: syncedLife.lastRefillAt,
      dailyRefillDate: syncedLife.dailyRefillDate,
      dailyRefillsUsed: syncedLife.dailyRefillsUsed,
      adWatchProgress: syncedLife.adWatchProgress,
    },
    achievements,
    collections,
    dailyClears: (v3.dailyClears as Record<string, boolean>) || {},
    dailyChallengeStreak: Math.max(0, Number(v3.dailyChallengeStreak) || 0),
    perfectLevels,
    lastMode: (v3.lastMode as PlayerProgress['lastMode']) || 'relaxed',
    dailyLogin: {
      lastClaimDate,
      streak: loginStreak,
      totalClaims,
      claimedDates,
      lastRewardSummary:
        typeof loginRaw.lastRewardSummary === 'string' ? loginRaw.lastRewardSummary : undefined,
    },
    dailyMissions: normalizeDailyMissions(v3.dailyMissions, formatDateKey()),
    spinWheel,
    friends,
    socialStats,
  };
}

export function createDefaultProgress(): PlayerProgress {
  return {
    playerName: 'Guest',
    currentLevel: 1,
    bestLevel: 1,
    levelsCleared: 0,
    completedLevels: {},
    levelStars: {},
    levelScores: {},
    levelBestTimes: {},
    levelBestMoves: {},
    coins: 0,
    xp: 0,
    bestScore: 0,
    score: 0,
    totalMoves: 0,
    lifeState: {
      count: MAX_STANDARD_LIVES,
      lastRefillAt: 0,
      dailyRefillDate: formatDateKey(),
      dailyRefillsUsed: 0,
      adWatchProgress: 0,
    },
    achievements: {},
    collections: { sprout: true },
    dailyClears: {},
    dailyChallengeStreak: 0,
    perfectLevels: {},
    lastMode: 'relaxed',
    dailyLogin: {
      lastClaimDate: null,
      streak: 0,
      totalClaims: 0,
      claimedDates: [],
    },
    dailyMissions: normalizeDailyMissions(null, formatDateKey()),
    spinWheel: {
      lastFreeSpinDate: null,
      lastSpinDate: null,
      spinsToday: 0,
      bonusSpinsDate: null,
      bonusSpinsToday: 0,
      totalSpins: 0,
    },
    friends: DEFAULT_STARTER_FRIENDS.map((f) => ({
      ...f,
      sentDates: {},
      receivedDates: {},
    })),
    socialStats: {
      totalLivesSent: 0,
      totalLivesClaimed: 0,
      totalFriendsAdded: DEFAULT_STARTER_FRIENDS.length,
      totalShares: 0,
      claimedBadgeIds: [],
    },
  };
}

/**
 * Merges updated fields into existing RSS LIQUID FLOW storage keys safely.
 */
export function saveProgress(progress: PlayerProgress): void {
  if (typeof window === 'undefined') return;
  try {
    const now = Date.now();
    const existingV3 = safeParse<Record<string, unknown>>(localStorage.getItem(KEY_PROGRESS_V3));
    const mergedV3 = {
      ...existingV3,
      playerName: progress.playerName,
      currentLevel: progress.currentLevel,
      bestLevel: progress.bestLevel,
      levelsCleared: progress.levelsCleared,
      completedLevels: progress.completedLevels,
      levelStars: progress.levelStars,
      levelScores: progress.levelScores,
      levelBestTimes: progress.levelBestTimes,
      levelBestMoves: progress.levelBestMoves,
      coins: progress.coins,
      xp: progress.xp,
      score: progress.score,
      bestScore: progress.bestScore,
      totalMoves: progress.totalMoves,
      lifeState: progress.lifeState,
      achievements: progress.achievements,
      collections: progress.collections,
      dailyClears: progress.dailyClears,
      dailyChallengeStreak: progress.dailyChallengeStreak,
      perfectLevels: progress.perfectLevels,
      lastMode: progress.lastMode,
      loginDate: progress.dailyLogin.lastClaimDate,
      streak: progress.dailyLogin.streak,
      loginClaims: progress.dailyLogin.totalClaims,
      dailyMissions: progress.dailyMissions,
      spinWheel: progress.spinWheel,
      friends: progress.friends,
      socialStats: progress.socialStats,
      updatedAt: now,
    };
    localStorage.setItem(KEY_PROGRESS_V3, JSON.stringify(mergedV3));

    const existingLegacy = safeParse<Record<string, unknown>>(localStorage.getItem(KEY_LEGACY_STATE));
    const mergedLegacy = {
      ...existingLegacy,
      level: progress.currentLevel,
      coins: progress.coins,
      score: progress.score,
      bestScore: progress.bestScore,
      moves: progress.totalMoves,
    };
    localStorage.setItem(KEY_LEGACY_STATE, JSON.stringify(mergedLegacy));

    const existingLogin = safeParse<Record<string, unknown>>(localStorage.getItem(KEY_DAILY_LOGIN));
    const mergedLogin = {
      ...existingLogin,
      last: progress.dailyLogin.lastClaimDate,
      lastClaimDate: progress.dailyLogin.lastClaimDate,
      streak: progress.dailyLogin.streak,
      totalClaims: progress.dailyLogin.totalClaims,
      claimedDates: progress.dailyLogin.claimedDates,
      lastRewardSummary: progress.dailyLogin.lastRewardSummary,
    };
    localStorage.setItem(KEY_DAILY_LOGIN, JSON.stringify(mergedLogin));

    const activeAuthEmail = localStorage.getItem(KEY_AUTH_EMAIL)?.trim().toLowerCase();
    if (activeAuthEmail) {
      localStorage.setItem(getAccountProgressKey(activeAuthEmail), JSON.stringify(progress));
    }
  } catch {
    // Ignore storage quota errors
  }
}

export function loadSettings(): GameSettings {
  const defaults: GameSettings = {
    sfx: true,
    vibration: true,
    vibrationIntensity: 70,
    reduceMotion: false,
    showHints: true,
    autoAdvance: true,
    autoUpdate: true,
    mode: 'relaxed',
    theme: 'botanical',
  };
  if (typeof window === 'undefined') return defaults;
  const parsed = safeParse<GameSettings>(localStorage.getItem(KEY_SETTINGS));
  const merged = { ...defaults, ...parsed };
  const rawIntensity = Number(merged.vibrationIntensity);
  merged.vibrationIntensity = Number.isFinite(rawIntensity)
    ? Math.max(10, Math.min(100, Math.round(rawIntensity)))
    : defaults.vibrationIntensity;
  merged.theme = normalizeThemeId(merged.theme);
  return merged;
}

export function saveSettings(settings: GameSettings): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(KEY_SETTINGS, JSON.stringify(settings));
  } catch {
    // Ignore
  }
}

/* ============================================================================
 * LIFE MANAGEMENT & FRIEND LIFE SHARING (2 LIVES / DAY PER FRIEND)
 * ========================================================================== */

export function deductOneLife(progress: PlayerProgress): {
  updated: PlayerProgress;
  remaining: number;
} {
  const livesNow = recomputeLives(progress.lifeState);
  const nextCount = Math.max(0, livesNow.count - 1);
  const canTimerRefill =
    nextCount < MAX_STANDARD_LIVES && livesNow.dailyRefillsRemaining > 0;
  const nextRefillAt = canTimerRefill ? livesNow.lastRefillAt || Date.now() : 0;
  const updated: PlayerProgress = {
    ...progress,
    lifeState: {
      count: nextCount,
      lastRefillAt: nextRefillAt,
      dailyRefillDate: livesNow.dailyRefillDate,
      dailyRefillsUsed: livesNow.dailyRefillsUsed,
      adWatchProgress: livesNow.adWatchProgress,
    },
  };
  saveProgress(updated);
  return { updated, remaining: nextCount };
}

export function addOneLife(progress: PlayerProgress): {
  updated: PlayerProgress;
  count: number;
} {
  const livesNow = recomputeLives(progress.lifeState);
  const nextCount = livesNow.count + 1;
  const updated: PlayerProgress = {
    ...progress,
    lifeState: {
      count: nextCount,
      lastRefillAt: nextCount >= MAX_STANDARD_LIVES ? 0 : livesNow.lastRefillAt,
      dailyRefillDate: livesNow.dailyRefillDate,
      dailyRefillsUsed: livesNow.dailyRefillsUsed,
      adWatchProgress: livesNow.adWatchProgress,
    },
  };
  saveProgress(updated);
  return { updated, count: nextCount };
}

/**
 * Records 1 completed rewarded ad toward the 3-ads-for-1-life requirement.
 * When the player completes 3 ads, grants +1 life and resets adWatchProgress to 0.
 */
export function recordAdWatchedForLife(progress: PlayerProgress): {
  updated: PlayerProgress;
  lifeGranted: boolean;
  adsWatched: number;
  adsRequired: number;
  count: number;
} {
  const livesNow = recomputeLives(progress.lifeState);
  const nextAdCount = livesNow.adWatchProgress + 1;
  const lifeGranted = nextAdCount >= ADS_REQUIRED_FOR_EXTRA_LIFE;
  const nextCount = lifeGranted ? livesNow.count + 1 : livesNow.count;
  const nextAdWatchProgress = lifeGranted ? 0 : nextAdCount;

  const updated: PlayerProgress = {
    ...progress,
    lifeState: {
      count: nextCount,
      lastRefillAt: nextCount >= MAX_STANDARD_LIVES ? 0 : livesNow.lastRefillAt,
      dailyRefillDate: livesNow.dailyRefillDate,
      dailyRefillsUsed: livesNow.dailyRefillsUsed,
      adWatchProgress: nextAdWatchProgress,
    },
  };
  saveProgress(updated);
  return {
    updated,
    lifeGranted,
    adsWatched: lifeGranted ? ADS_REQUIRED_FOR_EXTRA_LIFE : nextAdWatchProgress,
    adsRequired: ADS_REQUIRED_FOR_EXTRA_LIFE,
    count: nextCount,
  };
}

export function getFriendDailyQuota(friend: FriendEntry, dateKey: string) {
  const sentToday = Math.max(0, Number(friend.sentDates[dateKey]) || 0);
  const receivedToday = Math.max(0, Number(friend.receivedDates[dateKey]) || 0);
  return {
    sentToday,
    receivedToday,
    canSend: sentToday < MAX_FRIEND_LIVES_PER_DAY,
    canReceive: receivedToday < MAX_FRIEND_LIVES_PER_DAY,
    remainingSend: Math.max(0, MAX_FRIEND_LIVES_PER_DAY - sentToday),
    remainingReceive: Math.max(0, MAX_FRIEND_LIVES_PER_DAY - receivedToday),
  };
}

export function sendLifeToFriend(
  progress: PlayerProgress,
  friendId: string,
  dateKey: string = formatDateKey()
): { updated: PlayerProgress; friendName: string; sentToday: number } | null {
  const target = progress.friends.find((f) => f.id === friendId);
  if (!target) return null;
  const quota = getFriendDailyQuota(target, dateKey);
  if (!quota.canSend) return null;

  const nextSent = quota.sentToday + 1;
  const nextFriends = progress.friends.map((f) =>
    f.id === friendId
      ? { ...f, sentDates: { ...f.sentDates, [dateKey]: nextSent } }
      : f
  );
  const currentMissions = normalizeDailyMissions(progress.dailyMissions, dateKey);
  const currentSocial = normalizeSocialStats(progress.socialStats, progress.friends);
  const updated: PlayerProgress = {
    ...progress,
    friends: nextFriends,
    dailyMissions: {
      ...currentMissions,
      livesGifted: currentMissions.livesGifted + 1,
    },
    socialStats: {
      ...currentSocial,
      totalLivesSent: currentSocial.totalLivesSent + 1,
    },
  };
  saveProgress(updated);
  return { updated, friendName: target.name, sentToday: nextSent };
}

export function claimLifeFromFriend(
  progress: PlayerProgress,
  friendId: string,
  dateKey: string = formatDateKey()
): { updated: PlayerProgress; friendName: string; receivedToday: number } | null {
  const target = progress.friends.find((f) => f.id === friendId);
  if (!target) return null;
  const quota = getFriendDailyQuota(target, dateKey);
  if (!quota.canReceive) return null;

  const nextReceived = quota.receivedToday + 1;
  const livesNow = recomputeLives(progress.lifeState);
  const nextLifeCount = livesNow.count + 1;
  const nextFriends = progress.friends.map((f) =>
    f.id === friendId
      ? { ...f, receivedDates: { ...f.receivedDates, [dateKey]: nextReceived } }
      : f
  );
  const currentSocial = normalizeSocialStats(progress.socialStats, progress.friends);

  const updated: PlayerProgress = {
    ...progress,
    lifeState: {
      ...livesNow,
      count: nextLifeCount,
      lastRefillAt: nextLifeCount >= MAX_STANDARD_LIVES ? 0 : livesNow.lastRefillAt,
    },
    friends: nextFriends,
    socialStats: {
      ...currentSocial,
      totalLivesClaimed: currentSocial.totalLivesClaimed + 1,
    },
  };
  saveProgress(updated);
  return { updated, friendName: target.name, receivedToday: nextReceived };
}

export function addFriendEntry(
  progress: PlayerProgress,
  name: string,
  level: number
): PlayerProgress {
  const trimmed = name.trim().slice(0, 20);
  if (!trimmed) return progress;
  const safeLevel = Math.max(1, Math.min(999, Math.floor(level) || 1));
  const color = FRIEND_AVATAR_COLORS[progress.friends.length % FRIEND_AVATAR_COLORS.length];
  const entry: FriendEntry = {
    id: `f-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: trimmed,
    level: safeLevel,
    avatarColor: color,
    sentDates: {},
    receivedDates: {},
  };
  const nextFriends = [...progress.friends, entry];
  const currentSocial = normalizeSocialStats(progress.socialStats, progress.friends);
  const updated: PlayerProgress = {
    ...progress,
    friends: nextFriends,
    socialStats: {
      ...currentSocial,
      totalFriendsAdded: Math.max(currentSocial.totalFriendsAdded + 1, nextFriends.length),
    },
  };
  saveProgress(updated);
  return updated;
}

export function removeFriendEntry(progress: PlayerProgress, friendId: string): PlayerProgress {
  const updated: PlayerProgress = {
    ...progress,
    friends: progress.friends.filter((f) => f.id !== friendId),
  };
  saveProgress(updated);
  return updated;
}

export function recordSocialShare(progress: PlayerProgress): PlayerProgress {
  const currentSocial = normalizeSocialStats(progress.socialStats, progress.friends);
  const updated: PlayerProgress = {
    ...progress,
    socialStats: {
      ...currentSocial,
      totalShares: currentSocial.totalShares + 1,
    },
  };
  saveProgress(updated);
  return updated;
}

export function getSocialAchievementProgress(progress: PlayerProgress) {
  const stats = normalizeSocialStats(progress.socialStats, progress.friends);
  const claimedSet = new Set(stats.claimedBadgeIds);

  const items = SOCIAL_ACHIEVEMENTS.map((badge) => {
    const current = stats[badge.metric];
    const unlocked = current >= badge.target;
    const claimed = claimedSet.has(badge.id);
    const pct = Math.min(100, Math.round((Math.min(current, badge.target) / badge.target) * 100));
    return {
      badge,
      current,
      unlocked,
      claimed,
      canClaim: unlocked && !claimed,
      pct,
    };
  });

  const unlockedCount = items.filter((item) => item.unlocked).length;
  const unclaimedCount = items.filter((item) => item.canClaim).length;

  return {
    stats,
    items,
    unlockedCount,
    unclaimedCount,
    totalCount: items.length,
  };
}

export function claimSocialAchievementReward(
  progress: PlayerProgress,
  badgeId: string,
  dateKey: string = formatDateKey()
): { updated: PlayerProgress; badge: SocialAchievementDefinition } | null {
  const badge = SOCIAL_ACHIEVEMENTS.find((b) => b.id === badgeId);
  if (!badge) return null;

  const stats = normalizeSocialStats(progress.socialStats, progress.friends);
  if (stats.claimedBadgeIds.includes(badgeId)) return null;
  if (stats[badge.metric] < badge.target) return null;

  const currentMissions = normalizeDailyMissions(progress.dailyMissions, dateKey);
  const updated: PlayerProgress = {
    ...progress,
    coins: progress.coins + badge.rewardCoins,
    xp: (Number(progress.xp) || 0) + badge.rewardXp,
    dailyMissions: {
      ...currentMissions,
      coinsEarned: currentMissions.coinsEarned + badge.rewardCoins,
    },
    socialStats: {
      ...stats,
      claimedBadgeIds: [...stats.claimedBadgeIds, badgeId],
    },
  };
  saveProgress(updated);
  return { updated, badge };
}

/* ============================================================================
 * DAILY LOGIN STREAK MULTIPLIER & STAR RANKS
 * ========================================================================== */

export const STREAK_MULTIPLIER_LADDER = [1.0, 1.1, 1.25, 1.4, 1.5, 1.75, 2.0] as const;

export function getDailyStreakMultiplier(streakDay: number): number {
  const safeDay = Math.max(1, Math.floor(streakDay));
  if (safeDay >= 14) return 2.5;
  if (safeDay >= 10) return 2.25;
  if (safeDay >= 7) return 2.0;
  return STREAK_MULTIPLIER_LADDER[safeDay - 1] ?? 1.0;
}

export function calculateStreakReward(
  tier: DailyRewardTier,
  streakDay: number
): CalculatedDailyReward {
  const safeDay = Math.max(1, Math.floor(streakDay));
  const multiplier = getDailyStreakMultiplier(safeDay);
  const baseCoins = tier.coins;

  let bonusCoins = 0;
  if (multiplier > 1) {
    if (baseCoins > 0) {
      bonusCoins = Math.max(5, Math.round((baseCoins * (multiplier - 1)) / 5) * 5);
    } else {
      bonusCoins = Math.max(15, Math.round((50 * (multiplier - 1) * 2) / 5) * 5);
    }
  }

  return {
    day: tier.day,
    label: tier.label,
    baseCoins,
    bonusCoins,
    totalCoins: baseCoins + bonusCoins,
    lives: tier.lives,
    multiplier,
  };
}

export function getDailyLoginStatus(
  progress: PlayerProgress,
  referenceDateKey: string = formatDateKey()
) {
  const { lastClaimDate, streak } = progress.dailyLogin;
  const alreadyClaimedToday = lastClaimDate === referenceDateKey;
  const yesterdayKey = getOffsetDateKey(referenceDateKey, -1);

  const projectedStreak = alreadyClaimedToday
    ? Math.max(1, streak)
    : lastClaimDate === yesterdayKey
    ? streak + 1
    : 1;

  const activeDayIndex = (projectedStreak - 1) % 7;
  const todayTier = DAILY_REWARD_SCHEDULE[activeDayIndex];
  const streakMultiplier = getDailyStreakMultiplier(projectedStreak);
  const nextMultiplier = getDailyStreakMultiplier(projectedStreak + 1);
  const todayReward = calculateStreakReward(todayTier, projectedStreak);
  const cycleStartStreak = projectedStreak - activeDayIndex;

  return {
    canClaim: !alreadyClaimedToday,
    alreadyClaimedToday,
    projectedStreak,
    activeDayNumber: activeDayIndex + 1,
    cycleStartStreak,
    todayTier,
    streakMultiplier,
    nextMultiplier,
    todayReward,
    referenceDateKey,
  };
}

export function applyDailyLoginClaim(
  progress: PlayerProgress,
  referenceDateKey: string = formatDateKey()
): { updated: PlayerProgress; granted: CalculatedDailyReward; newStreak: number } | null {
  const realToday = formatDateKey();
  // Strictly prevent claiming any future calendar date
  if (referenceDateKey > realToday) return null;
  const status = getDailyLoginStatus(progress, realToday);
  if (!status.canClaim) return null;

  const reward = status.todayReward;
  const syncedLives = recomputeLives(progress.lifeState);
  const newLifeCount = syncedLives.count + reward.lives;
  const newLastRefillAt = newLifeCount >= MAX_STANDARD_LIVES ? 0 : syncedLives.lastRefillAt;

  const parts: string[] = [];
  if (reward.totalCoins > 0) {
    parts.push(
      reward.bonusCoins > 0
        ? `+${reward.totalCoins} Coins (${reward.multiplier}×)`
        : `+${reward.totalCoins} Coins`
    );
  }
  if (reward.lives > 0) {
    parts.push(`+${reward.lives} Bonus ${reward.lives === 1 ? 'Life' : 'Lives'}`);
  }
  const summary = parts.join(' & ');

  const claimedDates = Array.from(
    new Set([...progress.dailyLogin.claimedDates, referenceDateKey])
  ).slice(-30);

  const currentMissions = normalizeDailyMissions(progress.dailyMissions, referenceDateKey);

  const updated: PlayerProgress = {
    ...progress,
    coins: progress.coins + reward.totalCoins,
    lifeState: {
      ...syncedLives,
      count: newLifeCount,
      lastRefillAt: newLastRefillAt,
    },
    dailyLogin: {
      lastClaimDate: referenceDateKey,
      streak: status.projectedStreak,
      totalClaims: progress.dailyLogin.totalClaims + 1,
      claimedDates,
      lastRewardSummary: summary,
    },
    dailyMissions: {
      ...currentMissions,
      coinsEarned: currentMissions.coinsEarned + reward.totalCoins,
    },
  };

  saveProgress(updated);
  return { updated, granted: reward, newStreak: status.projectedStreak };
}

export function applyDailyMissionDelta(
  progress: PlayerProgress,
  delta: { levelsSolved?: number; coinsEarned?: number; livesGifted?: number },
  dateKey: string = formatDateKey()
): DailyMissionProgress {
  const current = normalizeDailyMissions(progress.dailyMissions, dateKey);
  return {
    ...current,
    levelsSolved: current.levelsSolved + (delta.levelsSolved || 0),
    coinsEarned: current.coinsEarned + (delta.coinsEarned || 0),
    livesGifted: current.livesGifted + (delta.livesGifted || 0),
  };
}

export function claimDailyMissionReward(
  progress: PlayerProgress,
  missionId: DailyMissionDefinition['id'],
  dateKey: string = formatDateKey()
): { updated: PlayerProgress; mission: DailyMissionDefinition } | null {
  const mission = DAILY_MISSIONS_DEFINITIONS.find((m) => m.id === missionId);
  if (!mission) return null;

  const currentMissions = normalizeDailyMissions(progress.dailyMissions, dateKey);
  if (currentMissions.claimedMissionIds.includes(missionId)) return null;

  const currentMetricVal = currentMissions[mission.metric];
  if (currentMetricVal < mission.target) return null;

  const updated: PlayerProgress = {
    ...progress,
    coins: progress.coins + mission.rewardCoins,
    xp: (Number(progress.xp) || 0) + mission.rewardXp,
    dailyMissions: {
      ...currentMissions,
      claimedMissionIds: [...currentMissions.claimedMissionIds, missionId],
    },
  };

  saveProgress(updated);
  return { updated, mission };
}

export function getMaxUnlockedLevel(progress: PlayerProgress): number {
  const highestCompleted = Object.keys(progress.completedLevels)
    .filter((k) => progress.completedLevels[k])
    .reduce((acc, k) => Math.max(acc, Number(k) || 0), 0);
  return Math.max(1, progress.bestLevel, progress.currentLevel, highestCompleted + 1);
}

export function getTotalStars(progress: PlayerProgress): number {
  return Object.values(progress.levelStars).reduce((sum, s) => sum + (Number(s) || 0), 0);
}

export interface StarRankTier {
  id: 'novice' | 'apprentice' | 'adept' | 'master' | 'grandmaster';
  title: string;
  minStars: number;
  subtitle: string;
  badgeBg: string;
  badgeBorder: string;
  badgeText: string;
  barColor: string;
}

export const STAR_RANK_TIERS: StarRankTier[] = [
  {
    id: 'novice',
    title: 'Novice',
    minStars: 0,
    subtitle: 'Just beginning your liquid sorting journey',
    badgeBg: '#F6EEDB',
    badgeBorder: '#DFCCA4',
    badgeText: '#6B5233',
    barColor: '#8B7355',
  },
  {
    id: 'apprentice',
    title: 'Apprentice',
    minStars: 15,
    subtitle: 'Steady hand across crystal glass jars',
    badgeBg: '#E6F5EC',
    badgeBorder: '#9ED6B3',
    badgeText: '#1D633B',
    barColor: '#2E8555',
  },
  {
    id: 'adept',
    title: 'Adept',
    minStars: 40,
    subtitle: 'Skilled tactician of color & flow',
    badgeBg: '#FFF2CC',
    badgeBorder: '#E5B043',
    badgeText: '#8C5306',
    barColor: '#E59B14',
  },
  {
    id: 'master',
    title: 'Master',
    minStars: 90,
    subtitle: 'Elite puzzle solver with precision pours',
    badgeBg: '#FFE7DF',
    badgeBorder: '#E68A6E',
    badgeText: '#A83219',
    barColor: '#E55A3C',
  },
  {
    id: 'grandmaster',
    title: 'Grandmaster',
    minStars: 180,
    subtitle: 'Legendary artisan of RSS Liquid Flow',
    badgeBg: '#FDE8B4',
    badgeBorder: '#D48F0C',
    badgeText: '#6E3E02',
    barColor: '#C97B0C',
  },
];

export function getStarRankInfo(totalStars: number) {
  let currentIdx = 0;
  for (let i = STAR_RANK_TIERS.length - 1; i >= 0; i--) {
    if (totalStars >= STAR_RANK_TIERS[i].minStars) {
      currentIdx = i;
      break;
    }
  }
  const current = STAR_RANK_TIERS[currentIdx];
  const next = STAR_RANK_TIERS[currentIdx + 1] ?? null;

  const progressPct = next
    ? Math.min(
        100,
        Math.max(
          0,
          Math.round(
            ((totalStars - current.minStars) / Math.max(1, next.minStars - current.minStars)) * 100
          )
        )
      )
    : 100;

  return {
    current,
    next,
    starsToNext: next ? Math.max(0, next.minStars - totalStars) : 0,
    progressPct,
  };
}

/* ============================================================================
 * LUCKY PRIZE WHEEL (GIFT, COINS, BETTER LUCK — DAILY LIMIT 3 SPINS ONLY)
 * ========================================================================== */

export const MAX_DAILY_SPINS = 3;
export const SPIN_COST_COINS = 0;

export const SPIN_WHEEL_SEGMENTS: SpinWheelSegment[] = [
  {
    id: 'coins-50',
    label: '+50 Coins',
    shortLabel: '+50',
    category: 'coins',
    coins: 50,
    lives: 0,
    weight: 22,
    color: '#F59E0B',
    textColor: '#FFFDF7',
  },
  {
    id: 'gift-life',
    label: 'Gift · +1 Bonus Life',
    shortLabel: '+1 ♥',
    category: 'gift',
    coins: 0,
    lives: 1,
    weight: 14,
    color: '#EC4899',
    textColor: '#FFFDF7',
  },
  {
    id: 'luck-1',
    label: 'Better Luck Next Time',
    shortLabel: 'Better',
    category: 'luck',
    coins: 0,
    lives: 0,
    weight: 16,
    color: '#64748B',
    textColor: '#FFFDF7',
  },
  {
    id: 'coins-120',
    label: '+120 Coins',
    shortLabel: '+120',
    category: 'coins',
    coins: 120,
    lives: 0,
    weight: 14,
    color: '#10B981',
    textColor: '#FFFDF7',
  },
  {
    id: 'gift-mega',
    label: 'Mega Gift · +75 Coins & +1 Life',
    shortLabel: 'Mega',
    category: 'gift',
    coins: 75,
    lives: 1,
    weight: 8,
    color: '#0EA5E9',
    textColor: '#FFFDF7',
  },
  {
    id: 'coins-250',
    label: '+250 Coins Jackpot!',
    shortLabel: '+250',
    category: 'coins',
    coins: 250,
    lives: 0,
    weight: 6,
    color: '#8B5CF6',
    textColor: '#FFFDF7',
  },
  {
    id: 'luck-2',
    label: 'Better Luck Next Time',
    shortLabel: 'Better',
    category: 'luck',
    coins: 0,
    lives: 0,
    weight: 14,
    color: '#475569',
    textColor: '#FFFDF7',
  },
  {
    id: 'coins-80',
    label: '+80 Coins',
    shortLabel: '+80',
    category: 'coins',
    coins: 80,
    lives: 0,
    weight: 16,
    color: '#E55A3C',
    textColor: '#FFFDF7',
  },
];

export function getDailySpinStatus(
  progress: PlayerProgress,
  referenceDateKey: string = formatDateKey()
) {
  const record = progress.spinWheel;
  const lastDate = record?.lastSpinDate ?? record?.lastFreeSpinDate ?? null;
  const usedToday =
    lastDate === referenceDateKey
      ? Math.max(
          0,
          Math.min(
            MAX_DAILY_SPINS + 1,
            typeof record?.spinsToday === 'number' ? Math.floor(record.spinsToday) : 1
          )
        )
      : 0;
  const bonusSpinsToday = record?.bonusSpinsDate === referenceDateKey
    ? Math.max(0, Math.min(1, Math.floor(record.bonusSpinsToday || 0)))
    : 0;
  const maxDailySpins = MAX_DAILY_SPINS + bonusSpinsToday;
  const remainingToday = Math.max(0, maxDailySpins - usedToday);

  return {
    usedToday,
    remainingToday,
    maxDailySpins,
    canSpinToday: remainingToday > 0,
    canEarnBonusSpin: usedToday >= MAX_DAILY_SPINS && bonusSpinsToday === 0,
  };
}


/** Grants at most one additional prize-wheel spin per day after a genuine rewarded ad. */
export function grantAdBonusSpin(
  progress: PlayerProgress,
  referenceDateKey: string = formatDateKey()
): PlayerProgress | null {
  const status = getDailySpinStatus(progress, referenceDateKey);
  if (!status.canEarnBonusSpin) return null;

  const updated: PlayerProgress = {
    ...progress,
    spinWheel: {
      ...progress.spinWheel,
      bonusSpinsDate: referenceDateKey,
      bonusSpinsToday: 1,
    },
  };
  saveProgress(updated);
  return updated;
}

export function getMsUntilNextDailySpinReset(nowMs: number = Date.now()): number {
  const now = new Date(nowMs);
  const nextMidnight = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 1,
    0,
    0,
    0,
    0
  );
  return Math.max(0, nextMidnight.getTime() - nowMs);
}

export function formatCountdownHMS(ms: number): string {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return [hours, minutes, seconds]
    .map((unit) => String(unit).padStart(2, '0'))
    .join(':');
}

export function canSpinFreeToday(
  progress: PlayerProgress,
  referenceDateKey: string = formatDateKey()
): boolean {
  return getDailySpinStatus(progress, referenceDateKey).canSpinToday;
}

export function pickWeightedSpinSegment(): { segment: SpinWheelSegment; index: number } {
  const totalWeight = SPIN_WHEEL_SEGMENTS.reduce((sum, s) => sum + s.weight, 0);
  let roll = Math.random() * totalWeight;
  for (let i = 0; i < SPIN_WHEEL_SEGMENTS.length; i++) {
    roll -= SPIN_WHEEL_SEGMENTS[i].weight;
    if (roll <= 0) {
      return { segment: SPIN_WHEEL_SEGMENTS[i], index: i };
    }
  }
  return { segment: SPIN_WHEEL_SEGMENTS[0], index: 0 };
}

export function applySpinWheelOutcome(
  progress: PlayerProgress,
  segment: SpinWheelSegment,
  _usedFreeSpin: boolean,
  referenceDateKey: string = formatDateKey()
): PlayerProgress | null {
  const status = getDailySpinStatus(progress, referenceDateKey);
  // Strictly enforce 3 spins per day — no extra or paid spins allowed
  if (!status.canSpinToday) {
    return null;
  }

  const syncedLives = recomputeLives(progress.lifeState);
  const nextLifeCount = syncedLives.count + segment.lives;
  const nextLastRefillAt =
    nextLifeCount >= MAX_STANDARD_LIVES ? 0 : syncedLives.lastRefillAt;

  const currentMissions = normalizeDailyMissions(progress.dailyMissions, referenceDateKey);
  const nextSpinsToday = Math.min(status.maxDailySpins, status.usedToday + 1);
  const updated: PlayerProgress = {
    ...progress,
    coins: Math.max(0, progress.coins + segment.coins),
    lifeState: {
      ...syncedLives,
      count: nextLifeCount,
      lastRefillAt: nextLastRefillAt,
    },
    dailyMissions: {
      ...currentMissions,
      coinsEarned: currentMissions.coinsEarned + segment.coins,
    },
    spinWheel: {
      lastFreeSpinDate: referenceDateKey,
      lastSpinDate: referenceDateKey,
      spinsToday: nextSpinsToday,
      bonusSpinsDate: progress.spinWheel?.bonusSpinsDate ?? null,
      bonusSpinsToday: progress.spinWheel?.bonusSpinsToday ?? 0,
      totalSpins: (progress.spinWheel?.totalSpins || 0) + 1,
      lastOutcomeLabel: segment.label,
    },
  };

  saveProgress(updated);
  return updated;
}
