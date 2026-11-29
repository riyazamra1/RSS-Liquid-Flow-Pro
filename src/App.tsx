import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
  Clock,
  Coins,
  Gift,
  Heart,
  Settings,
  User,
} from 'lucide-react';
import { AnimatedDashboardBackdrop } from './components/AnimatedDashboardBackdrop';
import { BottomNavBar } from './components/BottomNavBar';
import { DailyRewardModal } from './components/DailyRewardModal';
import { DashboardScreen } from './components/DashboardScreen';
import { LevelDetailsModal } from './components/LevelDetailsModal';
import { LivesModal } from './components/LivesModal';
import { MasteryCelebrationModal } from './components/MasteryCelebrationModal';
import { MasteryShowcaseModal } from './components/MasteryShowcaseModal';
import {
  OnboardingAuthResult,
  OnboardingFlow,
  setAuthSessionToken,
  syncAccountLevel,
} from './components/OnboardingFlow';
import { OfflineIndicator } from './components/PWAInstallButton';
import { PuzzleScreen } from './components/PuzzleScreen';
import {
  GardenScreen,
  ProfileScreen,
  RewardsScreen,
  SettingsModal,
} from './components/SecondaryScreens';
import { SpinWheelModal } from './components/SpinWheelModal';
import { StreakFlameIcon } from './components/StreakFlameIcon';
import { UpdateConfirmModal } from './components/UpdateConfirmModal';
import {
  AppScreen,
  CalculatedDailyReward,
  DailyMissionDefinition,
  GameSettings,
  PlayerProgress,
  SpinWheelSegment,
} from './types/game';
import { ACHIEVEMENTS, GARDEN_PLANTS } from './utils/levelGenerator';
import { initTelegramMiniApp, shareGameOrLifeRequest } from './utils/platform';
import { soundFx } from './utils/sound';
import {
  addFriendEntry,
  addOneLife,
  applyDailyLoginClaim,
  applyDailyMissionDelta,
  applySpinWheelOutcome,
  grantAdBonusSpin,
  canSpinFreeToday,
  claimDailyMissionReward,
  claimLifeFromFriend,
  claimSocialAchievementReward,
  createDefaultProgress,
  deductOneLife,
  formatDateKey,
  getDailyLoginStatus,
  getDailySpinStatus,
  getMaxUnlockedLevel,
  getOffsetDateKey,
  loadSettings,
  MAX_FRIEND_LIVES_PER_DAY,
  MAX_STANDARD_LIVES,
  recomputeLives,
  recordAdWatchedForLife,
  recordSocialShare,
  saveProgress,
  saveSettings,
  sendLifeToFriend,
} from './utils/storage';
import { applyThemeToDocument } from './utils/themes';
import { requestRewardedAd } from './utils/rewardedAds';
import { applyAppUpdate, checkForAppUpdates } from './utils/updater';
import { checkNativeUpdate, downloadNativeUpdate, type AvailableUpdate } from './utils/appUpdater';
import {
  getMasteryLevelNumber,
  getMasteryMilestone,
  MasteryMilestone,
} from './utils/masteryLevels';
import {
  loadReconciledProgress,
  subscribeToRealtimeProgressSync,
  syncProgressToLocalStorage,
} from './utils/progressSync';
import {
  initAdNetworks,
  maybeShowInterstitialAd,
  recordLevelCompletionForInterstitial,
  updateAdSoundSetting,
} from './utils/adManager';

export default function App() {
  const [progress, setProgress] = useState<PlayerProgress>(() => loadReconciledProgress());
  const latestProgressRef = useRef<PlayerProgress>(progress);
  latestProgressRef.current = progress;
  const [settings, setSettings] = useState<GameSettings>(() => loadSettings());
  const [screen, setScreen] = useState<AppScreen>('home');
  const [activePlayLevel, setActivePlayLevel] = useState<number>(() => progress.currentLevel);
  const [activeIsDaily, setActiveIsDaily] = useState(false);
  const [visibleMapLimit, setVisibleMapLimit] = useState<number>(() =>
    Math.max(140, Math.ceil((getMaxUnlockedLevel(progress) + 40) / 20) * 20)
  );
  const [selectedDetailLevel, setSelectedDetailLevel] = useState<number | null>(null);
  const [masteryShowcaseLevel, setMasteryShowcaseLevel] = useState<number | null>(null);
  const [masteryCelebration, setMasteryCelebration] = useState<{
    milestone: MasteryMilestone;
    isPreview: boolean;
  } | null>(null);
  const masteryDelayTimerRef = useRef<number | null>(null);
  const [dailyModalOpen, setDailyModalOpen] = useState(false);
  const [wheelModalOpen, setWheelModalOpen] = useState(false);
  const [justClaimedTier, setJustClaimedTier] = useState<CalculatedDailyReward | null>(null);
  const [livesModalOpen, setLivesModalOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return !localStorage.getItem('rss-liquid-flow-onboarding-done') || !localStorage.getItem('rss-liquid-flow-auth');
  });
  const [onboardingInitialStep, setOnboardingInitialStep] = useState<'splash' | 'features' | 'auth'>('splash');
  const [signedInEmail, setSignedInEmail] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem('rss-liquid-flow-auth');
  });
  const [updateModalOpen, setUpdateModalOpen] = useState(false);
  const [pendingVersion, setPendingVersion] = useState('2.5.6');
  const [pendingNativeUpdate, setPendingNativeUpdate] = useState<AvailableUpdate | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [lifeClockNow, setLifeClockNow] = useState(() => Date.now());

  const todayKey = formatDateKey();

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    applyThemeToDocument(settings.theme);
  }, [settings.theme]);

  // Initialize configured ad networks (Google AdSense / H5 Games Ads, Adsgram, Monetag)
  useEffect(() => {
    initAdNetworks({ soundEnabled: settings.sfx });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    updateAdSoundSetting(settings.sfx);
  }, [settings.sfx]);

  // Startup update check: native Android receives a Google Play in-app update;
  // browser/PWA receives the web asset update.
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const nativeUpdate = await checkNativeUpdate();
        if (cancelled) return;
        if (nativeUpdate) {
          if (!nativeUpdate.available) return;
          const version = nativeUpdate.versionName || `build ${nativeUpdate.versionCode ?? ''}`;
          setPendingNativeUpdate(nativeUpdate);
          setPendingVersion(version);
          if (settings.autoUpdate) {
            showToast(`Starting Google Play update ${version}…`);
            await downloadNativeUpdate(nativeUpdate);
          } else {
            setUpdateModalOpen(true);
          }
          return;
        }

        const res = await checkForAppUpdates();
        if (cancelled || !res.hasUpdate) return;
        setPendingNativeUpdate(null);
        if (settings.autoUpdate) {
          showToast(`Updating web app to v${res.latestVersion}…`);
          await applyAppUpdate(res.latestVersion);
        } else {
          setPendingVersion(res.latestVersion);
          setUpdateModalOpen(true);
        }
      } catch (error) {
        if (!cancelled) {
          showToast(error instanceof Error ? `Update check failed: ${error.message}` : 'Update check failed.');
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [settings.autoUpdate, showToast]);

  // RSS-managed Android update polling: startup check above, then check on resume and every six hours.
  useEffect(() => {
    let disposed = false;
    const pollNativeRelease = async () => {
      try {
        const update = await checkNativeUpdate();
        if (disposed || !update?.available) return;
        setPendingNativeUpdate(update);
        setPendingVersion(update.versionName);
        if (settings.autoUpdate) {
          showToast(`Downloading RSS update ${update.versionName}…`);
          await downloadNativeUpdate(update);
        } else {
          setUpdateModalOpen(true);
        }
      } catch (error) {
        if (!disposed) {
          showToast(error instanceof Error ? error.message : 'RSS update check failed.');
        }
      }
    };
    const onVisibility = () => {
      if (document.visibilityState === 'visible') void pollNativeRelease();
    };
    const interval = window.setInterval(() => void pollNativeRelease(), 6 * 60 * 60 * 1000);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      disposed = true;
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [settings.autoUpdate, showToast]);

  useEffect(() => {
    const { userName } = initTelegramMiniApp();
    if (userName) {
      setProgress((prev) => {
        if (prev.playerName !== 'Guest') return prev;
        const updated = { ...prev, playerName: userName };
        saveProgress(updated);
        return updated;
      });
    }
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const t = window.setTimeout(() => setToastMessage(null), 3200);
    return () => window.clearTimeout(t);
  }, [toastMessage]);

  useEffect(() => {
    return () => {
      if (masteryDelayTimerRef.current !== null) {
        window.clearTimeout(masteryDelayTimerRef.current);
      }
    };
  }, []);

  // Real-time localStorage & cross-tab progress synchronization
  useEffect(() => {
    return subscribeToRealtimeProgressSync({
      getLatestProgress: () => latestProgressRef.current,
      onExternalProgress: (merged) => {
        latestProgressRef.current = merged;
        setProgress(merged);
        setVisibleMapLimit((prevLimit) =>
          Math.max(prevLimit, Math.ceil((getMaxUnlockedLevel(merged) + 40) / 20) * 20)
        );
        setActivePlayLevel((prevLevel) =>
          screen === 'play' ? prevLevel : Math.max(prevLevel, merged.currentLevel)
        );
      },
    });
  }, [screen]);

  const maxUnlocked = getMaxUnlockedLevel(progress);
  const lifeInfo = recomputeLives(progress.lifeState, todayKey);
  const needsHeaderLifeCountdown =
    lifeInfo.count < MAX_STANDARD_LIVES && lifeInfo.nextRefillAt > 0;
  const headerLifeRemainingMs = needsHeaderLifeCountdown
    ? Math.max(0, lifeInfo.nextRefillAt - lifeClockNow)
    : 0;
  const headerLifeTimerText = (() => {
    const totalSec = Math.max(0, Math.ceil(headerLifeRemainingMs / 1000));
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  })();

  useEffect(() => {
    if (!needsHeaderLifeCountdown) return;
    setLifeClockNow(Date.now());
    const id = window.setInterval(() => {
      const nowMs = Date.now();
      setLifeClockNow(nowMs);
      const currentSnap = latestProgressRef.current;
      const recomputed = recomputeLives(currentSnap.lifeState, todayKey);
      if (
        recomputed.count !== currentSnap.lifeState.count ||
        recomputed.dailyRefillsUsed !== (currentSnap.lifeState.dailyRefillsUsed ?? 0)
      ) {
        const updated: PlayerProgress = {
          ...currentSnap,
          lifeState: {
            count: recomputed.count,
            lastRefillAt: recomputed.lastRefillAt,
            dailyRefillDate: recomputed.dailyRefillDate,
            dailyRefillsUsed: recomputed.dailyRefillsUsed,
            adWatchProgress: recomputed.adWatchProgress,
          },
        };
        latestProgressRef.current = updated;
        setProgress(updated);
        saveProgress(updated);
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [needsHeaderLifeCountdown, todayKey]);
  const dailyLoginStatus = getDailyLoginStatus(progress, todayKey);
  const yesterdayKey = getOffsetDateKey(todayKey, -1);
  const consecutiveLoginDays =
    progress.dailyLogin.lastClaimDate === todayKey ||
    progress.dailyLogin.lastClaimDate === yesterdayKey
      ? Math.max(0, progress.dailyLogin.streak)
      : 0;
  const streakCycleDays =
    consecutiveLoginDays === 0 ? 0 : ((consecutiveLoginDays - 1) % 7) + 1;
  const streakCyclePct = Math.round((streakCycleDays / 7) * 100);

  const updateSettings = (next: GameSettings) => {
    setSettings(next);
    saveSettings(next);
  };

  const handleCheckForUpdates = useCallback(async () => {
    try {
      const nativeUpdate = await checkNativeUpdate();
      if (nativeUpdate) {
        if (!nativeUpdate.available) {
          showToast('RSS Liquid Flow Android is up to date.');
          return;
        }
        const version = nativeUpdate.versionName || `build ${nativeUpdate.versionCode ?? ''}`;
        setPendingNativeUpdate(nativeUpdate);
        setPendingVersion(version);
        if (settings.autoUpdate) {
          showToast(`Downloading Android update ${version}. Android will ask you to confirm installation.`);
          await downloadNativeUpdate(nativeUpdate);
        } else {
          setUpdateModalOpen(true);
        }
        return;
      }

      const res = await checkForAppUpdates();
      if (!res.hasUpdate) {
        showToast(`RSS Liquid Flow v${res.currentVersion} is up to date.`);
        return;
      }
      setPendingNativeUpdate(null);
      if (settings.autoUpdate) {
        showToast(`Applying web update v${res.latestVersion}…`);
        await applyAppUpdate(res.latestVersion);
      } else {
        setPendingVersion(res.latestVersion);
        setUpdateModalOpen(true);
      }
    } catch (error) {
      showToast(error instanceof Error ? `Update check failed: ${error.message}` : 'Update check failed.');
    }
  }, [settings.autoUpdate, showToast]);

  const getAccountProgressKey = (email: string) =>
    `rss-liquid-flow-progress-user:${email.trim().toLowerCase()}`;

  const saveAccountProgressBackup = useCallback((email: string | null, data: PlayerProgress) => {
    if (typeof window === 'undefined' || !email) return;
    try {
      localStorage.setItem(getAccountProgressKey(email), JSON.stringify(data));
    } catch {
      // Ignore quota errors
    }
  }, []);

  const loadAccountProgressBackup = useCallback((email: string): PlayerProgress | null => {
    if (typeof window === 'undefined' || !email) return null;
    try {
      const raw = localStorage.getItem(getAccountProgressKey(email));
      if (!raw) return null;
      const parsed = JSON.parse(raw) as PlayerProgress;
      return parsed && typeof parsed === 'object' ? parsed : null;
    } catch {
      return null;
    }
  }, []);

  const handleOnboardingComplete = useCallback(
    (result: OnboardingAuthResult) => {
      const normalizedEmail = result.email.trim().toLowerCase();
      if (typeof window !== 'undefined') {
        localStorage.setItem('rss-liquid-flow-auth', normalizedEmail);
        localStorage.setItem('rss-liquid-flow-onboarding-done', '1');
      }

      if (result.mode === 'register') {
        // Brand-new registered user always starts fresh at Level 1
        const freshProgress: PlayerProgress = {
          ...createDefaultProgress(),
          playerName: result.displayName,
          currentLevel: 1,
          bestLevel: 1,
          levelsCleared: 0,
        };
        syncProgressToLocalStorage(freshProgress, { reason: 'account_register' });
        saveAccountProgressBackup(normalizedEmail, freshProgress);
        latestProgressRef.current = freshProgress;
        setProgress(freshProgress);
        setActivePlayLevel(1);
        setVisibleMapLimit(140);
      } else {
        // Existing user resumes their own saved progress and server-verified level
        const accountBackup = loadAccountProgressBackup(normalizedEmail);
        const base = accountBackup ?? createDefaultProgress();
        const targetLevel = Math.max(1, base.currentLevel || 1, result.continueLevel || 1);
        const completedLevels = { ...base.completedLevels };
        const levelStars = { ...base.levelStars };
        let levelsCleared = base.levelsCleared;

        if (targetLevel > 1) {
          levelsCleared = Math.max(levelsCleared, targetLevel - 1);
          for (let i = 1; i < targetLevel; i++) {
            completedLevels[String(i)] = true;
            levelStars[String(i)] = Math.max(Number(levelStars[String(i)]) || 0, 3);
          }
        }

        const restored: PlayerProgress = {
          ...base,
          playerName: result.displayName,
          currentLevel: targetLevel,
          bestLevel: Math.max(base.bestLevel || 1, targetLevel),
          levelsCleared,
          completedLevels,
          levelStars,
        };
        syncProgressToLocalStorage(restored, { reason: 'account_login' });
        saveAccountProgressBackup(normalizedEmail, restored);
        latestProgressRef.current = restored;
        setProgress(restored);
        setActivePlayLevel(targetLevel);
        setVisibleMapLimit(Math.max(140, Math.ceil((targetLevel + 40) / 20) * 20));
      }

      if (typeof window !== 'undefined') {
        localStorage.setItem('rss-liquid-flow-auth', normalizedEmail);
        localStorage.setItem('rss-liquid-flow-onboarding-done', '1');
      }
      setSignedInEmail(normalizedEmail);
      setShowOnboarding(false);
      setScreen('home');
      soundFx.reward(settings.sfx);
      showToast(
        result.mode === 'register'
          ? `Welcome, ${result.displayName}! Congrats 🎉`
          : `Welcome back, ${result.displayName}! Continuing at Level ${result.continueLevel}.`
      );
    },
    [loadAccountProgressBackup, saveAccountProgressBackup, settings.sfx, showToast]
  );

  const handleSignOut = useCallback(() => {
    if (signedInEmail) {
      saveAccountProgressBackup(signedInEmail, progress);
    }
    if (typeof window !== 'undefined') {
      localStorage.removeItem('rss-liquid-flow-auth');
      localStorage.removeItem('rss-liquid-flow-onboarding-done');
    }
    setAuthSessionToken(null);
    setSignedInEmail(null);
    setSettingsOpen(false);
    setOnboardingInitialStep('auth');
    setShowOnboarding(true);
    soundFx.tap(settings.sfx);
  }, [progress, saveAccountProgressBackup, settings.sfx, signedInEmail]);

  const handleReplayIntro = useCallback(() => {
    setSettingsOpen(false);
    setOnboardingInitialStep('splash');
    setShowOnboarding(true);
    soundFx.tap(settings.sfx);
  }, [settings.sfx]);

  const handleClaimDailyReward = useCallback(() => {
    const result = applyDailyLoginClaim(progress, todayKey);
    if (!result) {
      showToast('Today’s daily login reward has already been claimed.');
      return;
    }
    setProgress(result.updated);
    setJustClaimedTier(result.granted);
    soundFx.reward(settings.sfx);

    const parts: string[] = [];
    if (result.granted.totalCoins > 0) {
      parts.push(
        result.granted.bonusCoins > 0
          ? `+${result.granted.totalCoins} coins (${result.granted.multiplier}×)`
          : `+${result.granted.totalCoins} coins`
      );
    }
    if (result.granted.lives > 0) {
      parts.push(`+${result.granted.lives} bonus ${result.granted.lives === 1 ? 'life' : 'lives'}`);
    }
    showToast(`Day ${result.newStreak} login bonus claimed: ${parts.join(' & ')}!`);
  }, [progress, todayKey, settings.sfx, showToast]);

  const handleSpinOutcome = useCallback(
    (segment: SpinWheelSegment, usedFreeSpin: boolean) => {
      const updated = applySpinWheelOutcome(progress, segment, usedFreeSpin, todayKey);
      if (!updated) {
        const limit = getDailySpinStatus(progress, todayKey).maxDailySpins;
        showToast(`Daily spin limit reached (${limit}/${limit}). Come back tomorrow!`);
        return;
      }
      setProgress(updated);
      const nextStatus = getDailySpinStatus(updated, todayKey);
      if (segment.category === 'luck') {
        showToast(
          nextStatus.remainingToday > 0
            ? `Better luck next time! ${nextStatus.remainingToday} ${nextStatus.remainingToday === 1 ? 'spin' : 'spins'} left today.`
            : `Better luck next time! Daily spin limit reached (${nextStatus.usedToday}/${nextStatus.maxDailySpins}).`
        );
      } else {
        showToast(
          `Prize Wheel: ${segment.label}! (${nextStatus.remainingToday}/${nextStatus.maxDailySpins} spins left today)`
        );
      }
    },
    [progress, todayKey, showToast]
  );

  const handleWatchExtraSpin = useCallback(async (): Promise<boolean> => {
    if (!getDailySpinStatus(latestProgressRef.current, todayKey).canEarnBonusSpin) {
      showToast('The daily bonus spin has already been claimed.');
      return false;
    }
    const ad = await requestRewardedAd('extra-spin');
    if (ad.status !== 'rewarded') {
      showToast(ad.message);
      return false;
    }
    const updated = grantAdBonusSpin(latestProgressRef.current, todayKey);
    if (!updated) {
      showToast('The daily bonus spin is already used.');
      return false;
    }
    latestProgressRef.current = updated;
    setProgress(updated);
    soundFx.reward(settings.sfx);
    showToast('Rewarded ad complete · +1 extra Prize Wheel spin unlocked!');
    return true;
  }, [todayKey, settings.sfx, showToast]);

  const openLevel = useCallback(
    (level: number, isDaily = false) => {
      if (isDaily && progress.dailyClears[todayKey]) {
        soundFx.locked(settings.sfx);
        showToast('Today’s Daily Challenge is already complete! Come back tomorrow.');
        return;
      }

      if (!isDaily && level > maxUnlocked) {
        soundFx.locked(settings.sfx);
        showToast(`Complete Level ${maxUnlocked} to unlock Level ${level}.`);
        return;
      }

      const isCompleted = Boolean(progress.completedLevels[String(level)]);
      const livesNow = recomputeLives(progress.lifeState);
      if (!isDaily && !isCompleted && livesNow.count <= 0) {
        soundFx.locked(settings.sfx);
        setLivesModalOpen(true);
        showToast('No lives left. Wait for refill, watch an ad, or claim from friends.');
        return;
      }

      soundFx.tap(settings.sfx);
      setActiveIsDaily(isDaily);
      setActivePlayLevel(level);
      setScreen('play');
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    [
      maxUnlocked,
      progress.completedLevels,
      progress.dailyClears,
      progress.lifeState,
      settings.sfx,
      showToast,
      todayKey,
    ]
  );

  const handleLockedTap = useCallback(
    (level: number) => {
      soundFx.locked(settings.sfx);
      showToast(`Level ${level} is locked. Complete Level ${maxUnlocked} first.`);
    },
    [maxUnlocked, settings.sfx, showToast]
  );

  const handleSpendLifeForRetry = useCallback(
    (levelId: number): boolean => {
      if (progress.completedLevels[String(levelId)]) return true;
      const livesNow = recomputeLives(progress.lifeState);
      if (livesNow.count <= 0) return false;
      const { updated } = deductOneLife(progress);
      setProgress(updated);
      return true;
    },
    [progress]
  );

  const handleLoseLifeOnFailure = useCallback(
    (levelId: number): number => {
      if (progress.completedLevels[String(levelId)]) {
        return recomputeLives(progress.lifeState).count;
      }
      const { updated, remaining } = deductOneLife(progress);
      setProgress(updated);
      return remaining;
    },
    [progress]
  );

  const handleCompleteLevel = useCallback(
    (payload: {
      levelId: number;
      isDaily: boolean;
      dailyDate?: string;
      moves: number;
      remainingMoves?: number;
      remainingTimeSec?: number;
      stars: number;
      scoreEarned: number;
      coinsEarned: number;
      xpEarned: number;
      timeTakenSec?: number;
      isPerfect?: boolean;
    }) => {
      const prev = latestProgressRef.current;
      const nextCompleted = { ...prev.completedLevels };
      const nextStars = { ...prev.levelStars };
      const nextScores = { ...prev.levelScores };
      const nextBestTimes = { ...(prev.levelBestTimes ?? {}) };
      const nextBestMoves = { ...(prev.levelBestMoves ?? {}) };
      const nextPerfect = { ...prev.perfectLevels };
      const nextDailyClears = { ...prev.dailyClears };

      // Calculate score bonus from remaining moves and remaining time, converted to a 5-digit score increment (10000–99999)
      const safeRemainingMoves = Math.max(0, Math.floor(payload.remainingMoves ?? 0));
      const safeRemainingTimeSec = Math.max(0, Math.floor(payload.remainingTimeSec ?? 0));
      const hasRemainingInputs =
        payload.remainingMoves !== undefined || payload.remainingTimeSec !== undefined;
      const baseCompletionScore = 10000;
      const remainingTimeBonus = safeRemainingTimeSec * 150;
      const remainingMovesBonus = safeRemainingMoves * 450;
      const bonusScoreTotal = remainingTimeBonus + remainingMovesBonus;
      const rawScoreIncrement = hasRemainingInputs
        ? baseCompletionScore + bonusScoreTotal
        : Math.floor(Number(payload.scoreEarned) || baseCompletionScore);
      const fiveDigitScoreIncrement = Math.min(99999, Math.max(10000, rawScoreIncrement));
      const earnedStars = hasRemainingInputs
        ? 1 + (safeRemainingTimeSec > 0 ? 1 : 0) + (safeRemainingMoves > 0 ? 1 : 0)
        : payload.stars;

      let levelsCleared = prev.levelsCleared;
      let currentLevel = prev.currentLevel;
      let bestLevel = prev.bestLevel;
      let dailyChallengeStreak = prev.dailyChallengeStreak;

      if (payload.isDaily && payload.dailyDate) {
        if (!nextDailyClears[payload.dailyDate]) {
          nextDailyClears[payload.dailyDate] = true;
          dailyChallengeStreak += 1;
        }
      } else {
        const key = String(payload.levelId);
        const firstClear = !nextCompleted[key];
        nextCompleted[key] = true;
        if (firstClear) {
          levelsCleared += 1;
          recordLevelCompletionForInterstitial(levelsCleared);
        }
        nextStars[key] = Math.max(Number(nextStars[key]) || 0, earnedStars);
        nextScores[key] = Math.max(Number(nextScores[key]) || 0, fiveDigitScoreIncrement);
        if (payload.timeTakenSec && payload.timeTakenSec > 0) {
          const prevBest = Number(nextBestTimes[key]) || 0;
          nextBestTimes[key] =
            prevBest > 0 ? Math.min(prevBest, payload.timeTakenSec) : payload.timeTakenSec;
        }
        if (payload.moves && payload.moves > 0) {
          const prevBestMoves = Number(nextBestMoves[key]) || 0;
          nextBestMoves[key] =
            prevBestMoves > 0 ? Math.min(prevBestMoves, payload.moves) : payload.moves;
        }
        if (payload.isPerfect) {
          nextPerfect[key] = true;
        }
        const unlockedNext = payload.levelId + 1;
        bestLevel = Math.max(bestLevel, unlockedNext);
        if (payload.levelId >= currentLevel) {
          currentLevel = unlockedNext;
        }
      }

      const nextAchievements = { ...prev.achievements };
      ACHIEVEMENTS.forEach((a) => {
        if (levelsCleared >= a.target) nextAchievements[a.id] = true;
      });

      const nextCollections = { ...prev.collections };
      GARDEN_PLANTS.forEach((p) => {
        if (levelsCleared >= p.unlockAt) nextCollections[p.id] = true;
      });

      const prevMasteryLevel = getMasteryLevelNumber(prev.levelsCleared);
      const nextMasteryLevel = getMasteryLevelNumber(levelsCleared);
      const newlyReachedMastery =
        !payload.isDaily && nextMasteryLevel > prevMasteryLevel
          ? getMasteryMilestone(nextMasteryLevel)
          : null;
      const masteryBonusCoins = newlyReachedMastery ? newlyReachedMastery.bonusCoins : 0;

      const newScore = prev.score + fiveDigitScoreIncrement;
      const nextDailyMissions = applyDailyMissionDelta(
        prev,
        { levelsSolved: 1, coinsEarned: payload.coinsEarned + masteryBonusCoins },
        todayKey
      );

      const updated: PlayerProgress = {
        ...prev,
        currentLevel,
        bestLevel,
        levelsCleared,
        completedLevels: nextCompleted,
        levelStars: nextStars,
        levelScores: nextScores,
        levelBestTimes: nextBestTimes,
        levelBestMoves: nextBestMoves,
        coins: prev.coins + payload.coinsEarned + masteryBonusCoins,
        xp: (Number(prev.xp) || 0) + payload.xpEarned,
        score: newScore,
        bestScore: Math.max(prev.bestScore, newScore),
        totalMoves: prev.totalMoves + payload.moves,
        achievements: nextAchievements,
        collections: nextCollections,
        dailyClears: nextDailyClears,
        dailyChallengeStreak,
        perfectLevels: nextPerfect,
        dailyMissions: nextDailyMissions,
      };

      // Synchronous, immediate real-time localStorage write & cross-tab broadcast
      latestProgressRef.current = updated;
      syncProgressToLocalStorage(updated, {
        reason: payload.isDaily ? 'daily_level_complete' : 'level_complete',
        completedLevelId: payload.levelId,
      });

      if (typeof window !== 'undefined') {
        const authEmail = localStorage.getItem('rss-liquid-flow-auth');
        if (authEmail) {
          saveAccountProgressBackup(authEmail, updated);
          syncAccountLevel(authEmail, updated.currentLevel);
        }
      }

      setProgress(updated);
      setVisibleMapLimit((prevLimit) =>
        Math.max(prevLimit, Math.ceil((getMaxUnlockedLevel(updated) + 40) / 20) * 20)
      );

      if (newlyReachedMastery && typeof window !== 'undefined') {
        if (masteryDelayTimerRef.current !== null) {
          window.clearTimeout(masteryDelayTimerRef.current);
        }
        masteryDelayTimerRef.current = window.setTimeout(() => {
          masteryDelayTimerRef.current = null;
          setMasteryCelebration({
            milestone: newlyReachedMastery,
            isPreview: false,
          });
        }, 700);
      }
    },
    [saveAccountProgressBackup, todayKey]
  );

  const handleClaimDailyMission = useCallback(
    (missionId: DailyMissionDefinition['id']) => {
      const result = claimDailyMissionReward(progress, missionId, todayKey);
      if (!result) {
        soundFx.locked(settings.sfx);
        showToast('Mission reward is not ready or already claimed.');
        return;
      }
      setProgress(result.updated);
      soundFx.reward(settings.sfx);
      showToast(
        `Mission complete: +${result.mission.rewardCoins} coins & +${result.mission.rewardXp} XP!`
      );
    },
    [progress, settings.sfx, showToast, todayKey]
  );

  const handleRefillLifeWithCoins = useCallback(() => {
    const livesNow = recomputeLives(progress.lifeState);
    if (livesNow.count >= MAX_STANDARD_LIVES) {
      showToast('Lives are already full.');
      return;
    }
    if (progress.coins < 50) {
      showToast('You need 50 coins to refill a life.');
      return;
    }
    const nextCount = livesNow.count + 1;
    const updated: PlayerProgress = {
      ...progress,
      coins: progress.coins - 50,
      lifeState: {
        ...livesNow,
        count: nextCount,
        lastRefillAt: nextCount >= MAX_STANDARD_LIVES ? 0 : livesNow.lastRefillAt,
      },
    };
    setProgress(updated);
    saveProgress(updated);
    soundFx.reward(settings.sfx);
    showToast('+1 Life restored for 50 coins.');
  }, [progress, settings.sfx, showToast]);

  const handleGrantAdLife = useCallback((): boolean => {
    const res = recordAdWatchedForLife(latestProgressRef.current);
    latestProgressRef.current = res.updated;
    setProgress(res.updated);
    soundFx.reward(settings.sfx);
    if (res.lifeGranted) {
      showToast(`3/3 Ads complete · +1 Life unlocked!`);
    } else {
      showToast(
        `Ad ${res.adsWatched}/${res.adsRequired} complete · Watch ${
          res.adsRequired - res.adsWatched
        } more ${res.adsRequired - res.adsWatched === 1 ? 'ad' : 'ads'} for +1 Life!`
      );
    }
    return res.lifeGranted;
  }, [settings.sfx, showToast]);

  const handleSendFriendLife = useCallback(
    (friendId: string) => {
      const res = sendLifeToFriend(progress, friendId, todayKey);
      if (!res) {
        soundFx.locked(settings.sfx);
        showToast(`Daily limit reached (${MAX_FRIEND_LIVES_PER_DAY} lives/day per friend).`);
        return;
      }
      setProgress(res.updated);
      soundFx.reward(settings.sfx);
      showToast(
        `Sent +1 life to ${res.friendName} (${res.sentToday}/${MAX_FRIEND_LIVES_PER_DAY} today).`
      );
    },
    [progress, settings.sfx, showToast, todayKey]
  );

  const handleClaimFriendLife = useCallback(
    (friendId: string) => {
      const res = claimLifeFromFriend(progress, friendId, todayKey);
      if (!res) {
        soundFx.locked(settings.sfx);
        showToast(`Already claimed ${MAX_FRIEND_LIVES_PER_DAY} lives from this friend today.`);
        return;
      }
      setProgress(res.updated);
      soundFx.reward(settings.sfx);
      showToast(
        `Claimed +1 life from ${res.friendName} (${res.receivedToday}/${MAX_FRIEND_LIVES_PER_DAY} today).`
      );
    },
    [progress, settings.sfx, showToast, todayKey]
  );

  const handleAddFriend = useCallback(
    (name: string, level: number) => {
      const updated = addFriendEntry(progress, name, level);
      setProgress(updated);
      soundFx.tap(settings.sfx);
      showToast(`Added ${name} (Level ${level}) to Friends Leaderboard!`);
    },
    [progress, settings.sfx, showToast]
  );

  const handleShare = useCallback(async () => {
    const url = 'https://rssapps.net/games/liquid_flow';
    const text = `I'm on Level ${progress.currentLevel} in RSS Liquid Flow! Join me and share lives:`;
    const ok = await shareGameOrLifeRequest(text, url);
    setProgress((prev) => recordSocialShare(prev));
    showToast(
      ok ? 'RSS Liquid Flow invite shared!' : 'Copy link: https://rssapps.net/games/liquid_flow'
    );
  }, [progress.currentLevel, showToast]);

  const handleClaimSocialBadge = useCallback(
    (badgeId: string) => {
      const result = claimSocialAchievementReward(progress, badgeId, todayKey);
      if (!result) {
        soundFx.locked(settings.sfx);
        showToast('Badge reward is not ready or already claimed.');
        return;
      }
      setProgress(result.updated);
      soundFx.reward(settings.sfx);
      showToast(
        `Badge unlocked: ${result.badge.title} (+${result.badge.rewardCoins} coins & +${result.badge.rewardXp} XP)!`
      );
    },
    [progress, settings.sfx, showToast, todayKey]
  );

  const handleNavClick = (target: AppScreen) => {
    if (target === 'play') {
      openLevel(progress.currentLevel, false);
      return;
    }
    soundFx.tap(settings.sfx);
    setScreen(target);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const isPlaying = screen === 'play';

  if (showOnboarding) {
    return (
      <OnboardingFlow
        currentSavedLevel={progress.currentLevel}
        reduceMotion={settings.reduceMotion}
        initialStep={onboardingInitialStep}
        onComplete={handleOnboardingComplete}
      />
    );
  }

  return (
    <div
      className={`relative bg-transparent theme-ink flex flex-col ${
        isPlaying ? 'h-[100dvh] overflow-hidden' : 'min-h-[100dvh]'
      }`}
    >
      <AnimatedDashboardBackdrop themeId={settings.theme} reduceMotion={settings.reduceMotion} />

      <header className="sticky top-0 z-30 theme-surface-strong backdrop-blur-md border-b">
        <div className="max-w-7xl mx-auto h-14 sm:h-16 px-3 sm:px-6 flex items-center justify-between gap-3 sm:gap-6">
          <button
            type="button"
            onClick={() => handleNavClick('home')}
            className="flex items-center gap-2 text-left whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E55A3C] rounded-xl"
          >
            <img
              src="./logo.png"
              alt="RSS Liquid Flow"
              className="w-9 h-9 sm:w-10 sm:h-10 object-contain shrink-0 drop-shadow-xs"
            />
            <span className="font-display text-base sm:text-xl font-bold tracking-tight theme-ink">
              RSS Liquid Flow
            </span>
          </button>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleNavClick('profile')}
              aria-label="Open player profile and account"
              className="min-h-[38px] px-2.5 py-1 rounded-xl theme-surface-muted border text-xs font-bold theme-ink inline-flex items-center gap-1 cursor-pointer hover:opacity-90"
            >
              <User className="w-3.5 h-3.5 text-[#E55A3C]" />
              <span className="max-w-[100px] truncate">{progress.playerName}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                soundFx.tap(settings.sfx);
                setDailyModalOpen(true);
              }}
              aria-label={`Daily login streak: ${consecutiveLoginDays} ${
                consecutiveLoginDays === 1 ? 'day' : 'days'
              }${consecutiveLoginDays >= 5 ? ' — hot streak active' : ''}. Open daily rewards`}
              title={
                consecutiveLoginDays >= 5
                  ? `${consecutiveLoginDays}-day hot streak! Click to view daily rewards`
                  : `${consecutiveLoginDays}-day login streak · Reach 5 days to ignite streak flames`
              }
              className={`min-h-[38px] px-2.5 sm:px-3 py-1 rounded-xl border inline-flex items-center gap-1.5 text-xs sm:text-sm font-display font-bold tabular-nums cursor-pointer hover:opacity-95 transition-colors overflow-visible ${
                consecutiveLoginDays >= 5
                  ? 'bg-[#FFF1E6] dark:bg-[#3B2114] border-[#FDBA74] dark:border-[#9A4A1C] text-[#C2410C] dark:text-[#FDBA74] shadow-[0_0_12px_-3px_rgba(249,115,22,0.45)]'
                  : 'bg-[#FFF4EA] dark:bg-[#2F1E18] border-[#F3C5A2] dark:border-[#6A3B24] text-[#B45309] dark:text-[#FBBF24]'
              }`}
            >
              <StreakFlameIcon
                streak={consecutiveLoginDays}
                reduceMotion={settings.reduceMotion}
                variant="inline"
              />
              <span>{consecutiveLoginDays}</span>
            </button>

            <button
              type="button"
              onClick={() => setLivesModalOpen(true)}
              aria-label={`Lives: ${lifeInfo.count} of ${MAX_STANDARD_LIVES}${
                needsHeaderLifeCountdown ? `, next life in ${headerLifeTimerText}` : ''
              }. Open lives and refill options`}
              title={
                needsHeaderLifeCountdown
                  ? `${lifeInfo.count}/${MAX_STANDARD_LIVES} Lives · Next free life in ${headerLifeTimerText} (30m refill · ${lifeInfo.dailyRefillsRemaining}/20 left today)`
                  : `${lifeInfo.count}/${MAX_STANDARD_LIVES} Lives · Daily refills left: ${lifeInfo.dailyRefillsRemaining}/20`
              }
              className="min-h-[38px] px-2.5 sm:px-3 py-1 rounded-xl bg-[#FFE7EC] dark:bg-[#3A1E33] border border-[#F3BCC8] dark:border-[#6A3256] inline-flex items-center gap-1.5 text-xs sm:text-sm font-display font-bold text-[#B82843] dark:text-[#FF8AA1] tabular-nums cursor-pointer hover:opacity-95"
            >
              <Heart className="w-4 h-4 fill-current shrink-0" />
              <span>{lifeInfo.count}</span>
              {needsHeaderLifeCountdown && (
                <span className="inline-flex items-center gap-0.5 pl-1 border-l border-[#F3BCC8] dark:border-[#6A3256] text-[10px] sm:text-xs font-extrabold opacity-95">
                  <Clock className="w-3 h-3 shrink-0" />
                  <span>{headerLifeTimerText}</span>
                </span>
              )}
            </button>

            <div
              aria-label="Coins"
              className="min-h-[38px] px-2.5 sm:px-3 py-1 rounded-xl bg-[#FFF6DC] dark:bg-[#332B14] border border-[#ECCB82] dark:border-[#6A5624] inline-flex items-center gap-1.5 text-xs sm:text-sm font-display font-bold text-[#9A5F0A] dark:text-[#F5BC38] tabular-nums"
            >
              <Coins className="w-4 h-4 text-[#E59B14]" />
              <span>{progress.coins.toLocaleString()}</span>
            </div>

            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              aria-label="Open settings and themes"
              className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-xl theme-surface-muted border theme-ink cursor-pointer hover:opacity-90"
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Visual Login Streak Progress Bar — visible in header on Rewards screen */}
        {screen === 'rewards' && (
          <div className="border-t theme-border bg-gradient-to-r from-[#FFF7E2]/90 via-[#FFF2D6]/90 to-[#FDEBD2]/90 dark:from-[#12263A]/95 dark:via-[#172C42]/95 dark:to-[#1B2A3E]/95">
            <div className="max-w-7xl mx-auto px-3 sm:px-6 h-10 sm:h-11 flex items-center justify-between gap-3 sm:gap-5">
              {/* Left: Consecutive Login Days Readout */}
              <div className="flex items-center gap-2 shrink-0">
                <StreakFlameIcon
                  streak={consecutiveLoginDays}
                  reduceMotion={settings.reduceMotion}
                  variant="badge"
                />
                <div className="flex items-baseline gap-1.5 whitespace-nowrap tabular-nums">
                  <span className="font-display text-xs sm:text-sm font-bold theme-ink">
                    {consecutiveLoginDays}{' '}
                    {consecutiveLoginDays === 1 ? 'Day' : 'Days'}
                  </span>
                  <span className="hidden sm:inline text-xs font-medium theme-ink-secondary">
                    · Login Streak
                    {consecutiveLoginDays > 0
                      ? ` · ${dailyLoginStatus.streakMultiplier}× Coins`
                      : ' · Claim Day 1'}
                  </span>
                </div>
              </div>

              {/* Center: Visual 7-Day Streak Progress Bar */}
              <div className="flex-1 max-w-md flex items-center gap-2.5 min-w-[90px]">
                <div
                  role="progressbar"
                  aria-label={`Consecutive login streak progress: ${consecutiveLoginDays} consecutive ${
                    consecutiveLoginDays === 1 ? 'day' : 'days'
                  }, ${streakCycleDays} of 7 days in current reward cycle`}
                  aria-valuemin={0}
                  aria-valuemax={7}
                  aria-valuenow={streakCycleDays}
                  className="relative flex-1 h-2.5 rounded-full bg-black/10 dark:bg-white/12 overflow-hidden shadow-inner"
                >
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#F59E0B] via-[#F07136] to-[#E55A3C] dark:from-[#F5BC38] dark:via-[#2BD4C5] dark:to-[#34D399] transition-all duration-300"
                    style={{ width: `${streakCyclePct}%` }}
                  />
                  {/* Subtle 7-day cycle segment dividers */}
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 grid grid-cols-7 pointer-events-none"
                  >
                    {Array.from({ length: 7 }, (_, i) => (
                      <span
                        key={i}
                        className={i > 0 ? 'border-l border-white/45 dark:border-black/35' : ''}
                      />
                    ))}
                  </div>
                </div>
                <span className="text-[11px] sm:text-xs font-display font-bold theme-ink-secondary tabular-nums whitespace-nowrap shrink-0">
                  {streakCycleDays}/7
                </span>
              </div>

              {/* Right: Quick Action to Inspect or Claim Today's Streak Bonus */}
              <button
                type="button"
                onClick={() => {
                  soundFx.tap(settings.sfx);
                  setDailyModalOpen(true);
                }}
                className={`min-h-[30px] px-2.5 py-1 rounded-lg text-[11px] sm:text-xs font-display font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer transition-opacity hover:opacity-90 ${
                  dailyLoginStatus.canClaim
                    ? 'bg-[#E55A3C] text-white shadow-xs'
                    : 'bg-[#E6F4EC] dark:bg-[#143D38] text-[#1F683D] dark:text-[#5EEAD4] border border-[#BFE2CB] dark:border-[#246A60]'
                }`}
              >
                {dailyLoginStatus.canClaim ? (
                  <>
                    <Gift className="w-3.5 h-3.5" />
                    <span>Claim Day {dailyLoginStatus.activeDayNumber}</span>
                  </>
                ) : (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>Checked In</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </header>

      <main className={`relative z-10 flex-1 ${isPlaying ? 'min-h-0 overflow-hidden' : ''}`}>
        {screen === 'home' && (
          <>
            <DashboardScreen
              progress={progress}
              maxUnlocked={maxUnlocked}
              visibleLimit={visibleMapLimit}
              referenceDateKey={todayKey}
              reduceMotion={settings.reduceMotion}
              sfxEnabled={settings.sfx}
              canClaimDaily={dailyLoginStatus.canClaim}
              canFreeSpin={canSpinFreeToday(progress, todayKey)}
              onPlayCurrent={() => openLevel(progress.currentLevel, false)}
              onSelectLevel={(lv) => setSelectedDetailLevel(lv)}
              onLockedTap={handleLockedTap}
              onLoadMore={() => setVisibleMapLimit((prev) => prev + 100)}
              onEnsureVisibleLevel={(lv) =>
                setVisibleMapLimit((prev) => Math.max(prev, Math.ceil((lv + 20) / 20) * 20))
              }
              onSendFriendLife={handleSendFriendLife}
              onAddFriend={handleAddFriend}
              onToggleSfx={() => updateSettings({ ...settings, sfx: !settings.sfx })}
              onOpenSettings={() => setSettingsOpen(true)}
              onOpenDailyModal={() => setDailyModalOpen(true)}
              onOpenWheel={() => setWheelModalOpen(true)}
              onOpenMasteryShowcase={(lv) => setMasteryShowcaseLevel(lv)}
            />
          </>
        )}

        {screen === 'play' && (
          <div className="animate-screen-transition w-full h-full flex flex-col">
            <PuzzleScreen
              levelId={activePlayLevel}
              isDaily={activeIsDaily}
              dailyDate={activeIsDaily ? todayKey : undefined}
              progress={progress}
              sfxEnabled={settings.sfx}
              vibrationEnabled={settings.vibration}
              vibrationIntensity={settings.vibrationIntensity}
              showHints={settings.showHints}
              reduceMotion={settings.reduceMotion}
              themeId={settings.theme}
              availableLives={lifeInfo.count}
              onExit={() => setScreen('home')}
              onCompleteLevel={handleCompleteLevel}
              onSpendLifeForRetry={handleSpendLifeForRetry}
              onLoseLifeOnFailure={handleLoseLifeOnFailure}
              onGrantAdLife={handleGrantAdLife}
              onOpenLivesModal={() => setLivesModalOpen(true)}
              onNextLevel={(nextLv) => {
                if (masteryCelebration !== null) {
                  openLevel(nextLv, false);
                  return;
                }
                void maybeShowInterstitialAd('level_complete').finally(() => {
                  openLevel(nextLv, false);
                });
              }}
              onToast={showToast}
            />
          </div>
        )}

        {screen === 'garden' && <GardenScreen progress={progress} />}

        {screen === 'rewards' && (
          <>
            <RewardsScreen
              progress={progress}
              referenceDateKey={todayKey}
              onClaimDailyLogin={() => {
                handleClaimDailyReward();
                setDailyModalOpen(true);
              }}
              onClaimMission={handleClaimDailyMission}
              onPlayDaily={() => openLevel(progress.currentLevel, true)}
              onPlayCurrent={() => openLevel(progress.currentLevel, false)}
              onShare={handleShare}
              onOpenWheel={() => setWheelModalOpen(true)}
              onSendFriendLife={handleSendFriendLife}
              onClaimFriendLife={handleClaimFriendLife}
              onAddFriend={handleAddFriend}
            />
          </>
        )}

        {screen === 'profile' && (
          <ProfileScreen
            progress={progress}
            signedInEmail={signedInEmail}
            onUpdateName={(name) => {
              const updated = { ...progress, playerName: name };
              setProgress(updated);
              saveProgress(updated);
              showToast(`Profile name updated to ${name}.`);
            }}
            onOpenSettings={() => setSettingsOpen(true)}
            onOpenAuth={handleSignOut}
            onSignOut={handleSignOut}
            onClaimSocialBadge={handleClaimSocialBadge}
            onOpenFriends={() => {
              soundFx.tap(settings.sfx);
              setScreen('rewards');
              window.scrollTo({ top: 0, behavior: 'auto' });
            }}
            onShare={handleShare}
            onPreviewMastery={(milestone) => {
              setMasteryCelebration({ milestone, isPreview: true });
            }}
          />
        )}
      </main>

      {!isPlaying && <BottomNavBar activeScreen={screen} onSelect={handleNavClick} />}

      {/* Level Details Modal when clicking a map node */}
      <LevelDetailsModal
        open={selectedDetailLevel !== null}
        levelId={selectedDetailLevel}
        progress={progress}
        onClose={() => setSelectedDetailLevel(null)}
        onPlay={(lv) => openLevel(lv, false)}
        onOpenMasteryShowcase={(lv) => {
          setSelectedDetailLevel(null);
          setMasteryShowcaseLevel(lv);
        }}
      />

      {/* Mastery Showcase Modal when clicking a level with a Perfect score */}
      <MasteryShowcaseModal
        open={masteryShowcaseLevel !== null}
        levelId={masteryShowcaseLevel}
        progress={progress}
        onClose={() => setMasteryShowcaseLevel(null)}
        onPlay={(lv) => {
          setMasteryShowcaseLevel(null);
          openLevel(lv, false);
        }}
        onOpenDetails={(lv) => {
          setMasteryShowcaseLevel(null);
          setSelectedDetailLevel(lv);
        }}
      />

      <LivesModal
        open={livesModalOpen}
        progress={progress}
        referenceDateKey={todayKey}
        onClose={() => setLivesModalOpen(false)}
        onGrantAdLife={handleGrantAdLife}
        onClaimFriendLife={handleClaimFriendLife}
        onRefillWithCoins={handleRefillLifeWithCoins}
        onToast={showToast}
      />

      <DailyRewardModal
        open={dailyModalOpen}
        progress={progress}
        referenceDateKey={todayKey}
        justClaimedTier={justClaimedTier}
        onClaim={handleClaimDailyReward}
        onClose={() => setDailyModalOpen(false)}
      />

      <SpinWheelModal
        open={wheelModalOpen}
        progress={progress}
        referenceDateKey={todayKey}
        sfxEnabled={settings.sfx}
        reduceMotion={settings.reduceMotion}
        onSpinOutcome={handleSpinOutcome}
        onWatchExtraSpin={handleWatchExtraSpin}
        onClose={() => setWheelModalOpen(false)}
      />

      <SettingsModal
        open={settingsOpen}
        settings={settings}
        signedInEmail={signedInEmail}
        onUpdate={updateSettings}
        onCheckForUpdates={handleCheckForUpdates}
        onSignOut={handleSignOut}
        onReplayIntro={handleReplayIntro}
        onClose={() => setSettingsOpen(false)}
      />

      {/* Update confirmation: Android installs a signed APK; web applies refreshed assets. */}
      <UpdateConfirmModal
        open={updateModalOpen}
        version={pendingVersion}
        nativeInstall={Boolean(pendingNativeUpdate)}
        onConfirm={() => {
          setUpdateModalOpen(false);
          if (pendingNativeUpdate) {
            void downloadNativeUpdate(pendingNativeUpdate).catch((error) => {
              showToast(error instanceof Error ? error.message : 'Could not download Android update.');
            });
          } else {
            void applyAppUpdate(pendingVersion).catch((error) => {
              showToast(error instanceof Error ? error.message : 'Could not apply web update.');
            });
          }
        }}
        onDismiss={() => {
          setUpdateModalOpen(false);
          setPendingNativeUpdate(null);
        }}
      />

      {/* Celebratory Mastery Level Badge Reveal (every 10 levels cleared) */}
      <MasteryCelebrationModal
        open={masteryCelebration !== null}
        milestone={masteryCelebration?.milestone ?? null}
        isPreview={Boolean(masteryCelebration?.isPreview)}
        sfxEnabled={settings.sfx}
        reduceMotion={settings.reduceMotion}
        themeId={settings.theme}
        onClose={() => setMasteryCelebration(null)}
      />

      <OfflineIndicator />

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-2xl bg-[#1E1712] dark:bg-[#0D2B42] text-[#FFFDF8] border border-white/10 text-xs sm:text-sm font-medium shadow-xl max-w-[90vw] text-center"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
