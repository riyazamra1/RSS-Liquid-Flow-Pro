import React, { useEffect, useId, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Coins, RotateCcw, X } from 'lucide-react';
import { AppThemeId } from '../types/game';
import { MasteryEmblemVariant, MasteryMilestone } from '../utils/masteryLevels';
import { soundFx } from '../utils/sound';
import { VictoryConfetti } from './VictoryConfetti';

export interface MasteryCelebrationModalProps {
  open: boolean;
  milestone: MasteryMilestone | null;
  isPreview?: boolean;
  sfxEnabled: boolean;
  reduceMotion: boolean;
  themeId: AppThemeId;
  onClose: () => void;
}

const CrestEmblemArtwork: React.FC<{ variant: MasteryEmblemVariant; color: string }> = ({
  variant,
  color,
}) => {
  switch (variant) {
    case 'droplet':
      return (
        <g>
          <path
            d="M100 56 C118 82, 128 101, 128 116 C128 132, 115.5 144, 100 144 C84.5 144, 72 132, 72 116 C72 101, 82 82, 100 56 Z"
            fill={color}
          />
          <path
            d="M89 114 C89 104, 94 94, 100 84 C97 96, 96 108, 99 118 C100.5 123, 96 127, 92 124 C90 122, 89 118, 89 114 Z"
            fill="#FFFFFF"
            opacity="0.72"
          />
        </g>
      );
    case 'flask':
      return (
        <g>
          <path
            d="M89 60 H111 V68 H107 V86 L127 124 C131 132, 125 142, 116 142 H84 C75 142, 69 132, 73 124 L93 86 V68 H89 Z"
            fill={color}
          />
          <path
            d="M81 124 L91 106 H109 L119 124 C121 128, 118 133, 113 133 H87 C82 133, 79 128, 81 124 Z"
            fill="#FFFFFF"
            opacity="0.38"
          />
          <circle cx="95" cy="121" r="4" fill="#FFFFFF" opacity="0.82" />
          <circle cx="107" cy="116" r="2.8" fill="#FFFFFF" opacity="0.72" />
        </g>
      );
    case 'sunburst':
      return (
        <g>
          {Array.from({ length: 8 }, (_, idx) => (
            <rect
              key={idx}
              x="96"
              y="55"
              width="8"
              height="18"
              rx="4"
              fill={color}
              transform={`rotate(${idx * 45} 100 100)`}
            />
          ))}
          <circle cx="100" cy="100" r="24" fill={color} />
          <circle cx="94" cy="93" r="7" fill="#FFFFFF" opacity="0.65" />
        </g>
      );
    case 'prism':
      return (
        <g>
          <polygon points="100,54 134,100 100,146 66,100" fill={color} />
          <polygon points="100,54 134,100 100,100" fill="#FFFFFF" opacity="0.4" />
          <polygon points="100,100 134,100 100,146" fill="#000000" opacity="0.16" />
          <polygon points="100,72 117,100 100,128 83,100" fill="#FFFFFF" opacity="0.28" />
        </g>
      );
    case 'laurel':
      return (
        <g>
          <polygon
            points="100,58 111,83 138,86 117,104 123,131 100,117 77,131 83,104 62,86 89,83"
            fill={color}
          />
          <polygon
            points="100,71 106,87 123,89 110,99 114,116 100,107 86,116 90,99 77,89 94,87"
            fill="#FFFFFF"
            opacity="0.42"
          />
        </g>
      );
    case 'crown':
    default:
      return (
        <g>
          <path
            d="M64 126 L70 80 L90 100 L100 66 L110 100 L130 80 L136 126 Z"
            fill={color}
          />
          <rect x="64" y="130" width="72" height="10" rx="5" fill={color} />
          <circle cx="100" cy="64" r="5" fill="#FFFFFF" opacity="0.9" />
          <circle cx="70" cy="78" r="4" fill="#FFFFFF" opacity="0.82" />
          <circle cx="130" cy="78" r="4" fill="#FFFFFF" opacity="0.82" />
          <path
            d="M78 122 L82 96 L94 108 L100 84 L106 108 L118 96 L122 122 Z"
            fill="#FFFFFF"
            opacity="0.3"
          />
        </g>
      );
  }
};

export const MasteryCrestSvg: React.FC<{
  milestone: MasteryMilestone;
  size?: number;
  shimmerActive?: boolean;
}> = ({ milestone, size = 188, shimmerActive = false }) => {
  const uid = useId().replace(/:/g, '');
  const shieldGradId = `mc-shield-${uid}`;
  const rimGradId = `mc-rim-${uid}`;
  const coreGradId = `mc-core-${uid}`;
  const clipId = `mc-clip-${uid}`;

  // 12-point scalloped medallion outer perimeter
  const scallopPath = useMemo(() => {
    const points = 12;
    const outerR = 92;
    const innerR = 82;
    const cx = 100;
    const cy = 100;
    let d = '';
    for (let i = 0; i < points; i++) {
      const a0 = ((i * 360) / points - 90) * (Math.PI / 180);
      const aMid = (((i + 0.5) * 360) / points - 90) * (Math.PI / 180);
      const a1 = (((i + 1) * 360) / points - 90) * (Math.PI / 180);
      const x0 = cx + Math.cos(a0) * innerR;
      const y0 = cy + Math.sin(a0) * innerR;
      const xC = cx + Math.cos(aMid) * outerR;
      const yC = cy + Math.sin(aMid) * outerR;
      const x1 = cx + Math.cos(a1) * innerR;
      const y1 = cy + Math.sin(a1) * innerR;
      d += i === 0 ? `M ${x0.toFixed(1)} ${y0.toFixed(1)}` : '';
      d += ` Q ${xC.toFixed(1)} ${yC.toFixed(1)} ${x1.toFixed(1)} ${y1.toFixed(1)}`;
    }
    return `${d} Z`;
  }, []);

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 200 220"
      className="overflow-visible select-none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={rimGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFFBEB" />
          <stop offset="35%" stopColor={milestone.rimColor} />
          <stop offset="70%" stopColor={milestone.primaryColor} />
          <stop offset="100%" stopColor={milestone.secondaryColor} />
        </linearGradient>
        <linearGradient id={shieldGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={milestone.primaryColor} />
          <stop offset="100%" stopColor={milestone.secondaryColor} />
        </linearGradient>
        <radialGradient id={coreGradId} cx="35%" cy="28%" r="72%">
          <stop offset="0%" stopColor="#1D3D5C" />
          <stop offset="55%" stopColor="#0E2439" />
          <stop offset="100%" stopColor="#071320" />
        </radialGradient>
        <clipPath id={clipId}>
          <circle cx="100" cy="100" r="68" />
        </clipPath>
      </defs>

      {/* Subtle Twin Banner Tails Behind Bottom Ribbon */}
      <path
        d="M52 162 L38 206 L62 195 L74 210 L82 168 Z"
        fill={milestone.secondaryColor}
        stroke={milestone.rimColor}
        strokeWidth="2"
      />
      <path
        d="M148 162 L162 206 L138 195 L126 210 L118 168 Z"
        fill={milestone.secondaryColor}
        stroke={milestone.rimColor}
        strokeWidth="2"
      />

      {/* Scalloped Metallic Outer Medallion */}
      <path
        d={scallopPath}
        fill={`url(#${rimGradId})`}
        stroke="#FFFFFF"
        strokeOpacity="0.65"
        strokeWidth="2"
      />

      {/* Inner Engraved Ring */}
      <circle
        cx="100"
        cy="100"
        r="74"
        fill={`url(#${shieldGradId})`}
        stroke={milestone.rimColor}
        strokeWidth="2.5"
      />

      {/* Deep Jewel Core */}
      <circle
        cx="100"
        cy="100"
        r="65"
        fill={`url(#${coreGradId})`}
        stroke="#FFFFFF"
        strokeOpacity="0.35"
        strokeWidth="1.5"
      />

      {/* Fine Engraved Star Ticks Inside Bevel */}
      {Array.from({ length: 12 }, (_, idx) => {
        const angle = (idx * 30 * Math.PI) / 180;
        const x = 100 + Math.cos(angle) * 57;
        const y = 100 + Math.sin(angle) * 57;
        return (
          <circle
            key={idx}
            cx={x.toFixed(1)}
            cy={y.toFixed(1)}
            r={idx % 3 === 0 ? 2.4 : 1.3}
            fill={milestone.rimColor}
            opacity={idx % 3 === 0 ? 0.92 : 0.45}
          />
        );
      })}

      {/* Center Tier Emblem */}
      <CrestEmblemArtwork variant={milestone.emblemVariant} color={milestone.rimColor} />

      {/* Animated Specular Glass Sweep */}
      {shimmerActive && (
        <g clipPath={`url(#${clipId})`}>
          <motion.rect
            x="-90"
            y="10"
            width="52"
            height="190"
            fill="#FFFFFF"
            fillOpacity={0.28}
            transform="skewX(-24)"
            initial={{ x: -80 }}
            animate={{ x: 260 }}
            transition={{
              duration: 1.05,
              delay: 0.45,
              repeat: Infinity,
              repeatDelay: 2.6,
              ease: [0.16, 1, 0.3, 1],
            }}
          />
        </g>
      )}

      {/* Bottom Embossed Roman Numeral Ribbon */}
      <g>
        <rect
          x="56"
          y="156"
          width="88"
          height="32"
          rx="16"
          fill={`url(#${shieldGradId})`}
          stroke={milestone.rimColor}
          strokeWidth="2.5"
        />
        <text
          x="100"
          y="177"
          textAnchor="middle"
          fill="#FFFFFF"
          fontSize="15"
          fontWeight="800"
          letterSpacing="2.4"
          fontFamily="Fredoka, system-ui, sans-serif"
        >
          TIER {milestone.romanNumeral}
        </text>
      </g>
    </svg>
  );
};

export const MasteryCelebrationModal: React.FC<MasteryCelebrationModalProps> = ({
  open,
  milestone,
  isPreview = false,
  sfxEnabled,
  reduceMotion,
  themeId,
  onClose,
}) => {
  const [sequenceKey, setSequenceKey] = useState(0);
  const [phase, setPhase] = useState<'charge' | 'reveal' | 'details' | 'ready'>('charge');

  const prefersReduced =
    reduceMotion ||
    (typeof window !== 'undefined' &&
      Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches));

  useEffect(() => {
    if (!open || !milestone) {
      setPhase('charge');
      return;
    }

    soundFx.masteryFanfare(sfxEnabled);

    if (prefersReduced) {
      setPhase('ready');
      return;
    }

    setPhase('charge');
    const t1 = window.setTimeout(() => setPhase('reveal'), 340);
    const t2 = window.setTimeout(() => setPhase('details'), 780);
    const t3 = window.setTimeout(() => setPhase('ready'), 1080);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, [open, milestone, sequenceKey, sfxEnabled, prefersReduced]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'Enter' && phase === 'ready') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, phase, onClose]);

  const orbitSparkles = useMemo(
    () => [
      { angle: -145, dist: 118, size: 10, delay: 0.05 },
      { angle: -35, dist: 122, size: 12, delay: 0.14 },
      { angle: 18, dist: 126, size: 9, delay: 0.22 },
      { angle: 155, dist: 120, size: 11, delay: 0.1 },
      { angle: -90, dist: 128, size: 13, delay: 0.18 },
      { angle: 125, dist: 114, size: 8, delay: 0.28 },
    ],
    []
  );

  if (!open || !milestone) return null;

  const isRevealed = phase === 'reveal' || phase === 'details' || phase === 'ready';
  const showDetails = phase === 'details' || phase === 'ready';
  const showActions = phase === 'ready';

  return (
    <AnimatePresence>
      <div
        className="fixed inset-0 z-[70] flex items-center justify-center p-4 overflow-hidden"
        role="dialog"
        aria-modal="true"
        aria-labelledby="mastery-celebration-title"
      >
        {/* Atmospheric Vignette Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: prefersReduced ? 0.12 : 0.3 }}
          onClick={showActions ? onClose : undefined}
          className="absolute inset-0 bg-[#05101D]/90 backdrop-blur-md"
        />

        {/* Celebratory Confetti Explosion on Crest Reveal */}
        <VictoryConfetti
          key={`mastery-confetti-${milestone.masteryLevel}-${sequenceKey}`}
          active={isRevealed}
          stars={3}
          themeId={themeId}
          reduceMotion={prefersReduced}
        />

        {/* Center Stage Container */}
        <motion.div
          key={`mastery-stage-${milestone.masteryLevel}-${sequenceKey}`}
          initial={prefersReduced ? { opacity: 1 } : { opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.96 }}
          transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
          className="relative z-[72] w-full max-w-md rounded-3xl border border-white/15 bg-gradient-to-b from-[#0D2339]/95 via-[#09192A]/98 to-[#06111E]/98 px-6 pt-7 pb-6 text-center text-white shadow-[0_32px_80px_-16px_rgba(0,0,0,0.8)] overflow-hidden"
        >
          {/* Top-right Close Control */}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close mastery celebration"
            className="absolute top-4 right-4 z-20 min-w-[40px] min-h-[40px] rounded-xl bg-white/8 hover:bg-white/15 border border-white/12 text-white/85 flex items-center justify-center cursor-pointer transition-colors"
          >
            <X className="w-5 h-5" />
          </button>

          {/* Radial Ambient Glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-36 -translate-x-1/2 -translate-y-1/2 w-80 h-80 rounded-full blur-3xl opacity-75"
            style={{
              background: `radial-gradient(circle, ${milestone.glowColor} 0%, transparent 70%)`,
            }}
          />

          {/* Stage Area: Charge Ring + Rotating Sunburst + 3D Crest Reveal */}
          <div className="relative mx-auto flex h-56 w-56 items-center justify-center">
            {/* Rotating Sunburst Rays behind Badge */}
            {!prefersReduced && isRevealed && (
              <motion.svg
                viewBox="0 0 260 260"
                className="pointer-events-none absolute inset-[-24px] w-[272px] h-[272px]"
                initial={{ opacity: 0, scale: 0.6, rotate: 0 }}
                animate={{ opacity: 0.52, scale: 1, rotate: 360 }}
                transition={{
                  opacity: { duration: 0.45 },
                  scale: { duration: 0.55, ease: [0.16, 1, 0.3, 1] },
                  rotate: { duration: 26, repeat: Infinity, ease: 'linear' },
                }}
                aria-hidden="true"
              >
                {Array.from({ length: 12 }, (_, idx) => (
                  <polygon
                    key={idx}
                    points="130,130 120,6 140,6"
                    fill={milestone.rimColor}
                    opacity={idx % 2 === 0 ? 0.38 : 0.18}
                    transform={`rotate(${idx * 30} 130 130)`}
                  />
                ))}
              </motion.svg>
            )}

            {/* Phase 0: Energy Charge-In Ring */}
            {!prefersReduced && phase === 'charge' && (
              <motion.div
                aria-hidden="true"
                initial={{ scale: 1.8, opacity: 0 }}
                animate={{ scale: 0.25, opacity: 0.95 }}
                transition={{ duration: 0.34, ease: [0.4, 0, 1, 1] }}
                className="pointer-events-none absolute w-40 h-40 rounded-full border-[3px]"
                style={{
                  borderColor: milestone.rimColor,
                  boxShadow: `0 0 32px ${milestone.glowColor}`,
                }}
              />
            )}

            {/* Phase 1: Expanding Shockwave Ring on Reveal */}
            {!prefersReduced && isRevealed && (
              <>
                <motion.div
                  aria-hidden="true"
                  initial={{ scale: 0.45, opacity: 0.95 }}
                  animate={{ scale: 2.05, opacity: 0 }}
                  transition={{ duration: 0.72, ease: [0.16, 1, 0.3, 1] }}
                  className="pointer-events-none absolute w-40 h-40 rounded-full border-[4px]"
                  style={{ borderColor: milestone.rimColor }}
                />
                <motion.div
                  aria-hidden="true"
                  initial={{ scale: 0.35, opacity: 0.85 }}
                  animate={{ scale: 1.7, opacity: 0 }}
                  transition={{ duration: 0.64, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
                  className="pointer-events-none absolute w-36 h-36 rounded-full border-2 border-dashed"
                  style={{ borderColor: milestone.primaryColor }}
                />
              </>
            )}

            {/* Floating Star Sparkles Orbiting the Crest */}
            {!prefersReduced &&
              isRevealed &&
              orbitSparkles.map((sp, i) => {
                const rad = (sp.angle * Math.PI) / 180;
                const tx = Math.cos(rad) * sp.dist;
                const ty = Math.sin(rad) * sp.dist;
                return (
                  <motion.svg
                    key={i}
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                    className="pointer-events-none absolute"
                    style={{ width: sp.size, height: sp.size }}
                    initial={{ x: 0, y: 0, scale: 0, opacity: 0 }}
                    animate={{
                      x: tx,
                      y: [ty, ty - 5, ty],
                      scale: [0, 1.2, 0.92, 1.1],
                      opacity: [0, 1, 0.65, 1],
                    }}
                    transition={{
                      x: { duration: 0.55, delay: sp.delay, ease: [0.16, 1, 0.3, 1] },
                      y: { duration: 2.4, delay: sp.delay + 0.5, repeat: Infinity, ease: 'easeInOut' },
                      scale: { duration: 2.2, delay: sp.delay, repeat: Infinity, ease: 'easeInOut' },
                      opacity: { duration: 2.2, delay: sp.delay, repeat: Infinity, ease: 'easeInOut' },
                    }}
                  >
                    <path
                      d="M12 1 L14.5 9.5 L23 12 L14.5 14.5 L12 23 L9.5 14.5 L1 12 L9.5 9.5 Z"
                      fill={milestone.rimColor}
                    />
                  </motion.svg>
                );
              })}

            {/* The Unveiled Mastery Badge Medallion */}
            <motion.div
              initial={
                prefersReduced
                  ? { opacity: 1, scale: 1 }
                  : { opacity: 0, scale: 0.25, rotate: -18 }
              }
              animate={
                isRevealed
                  ? { opacity: 1, scale: 1, rotate: 0 }
                  : { opacity: 0, scale: 0.25, rotate: -18 }
              }
              transition={
                prefersReduced
                  ? { duration: 0.01 }
                  : {
                      type: 'spring',
                      stiffness: 220,
                      damping: 15,
                      mass: 0.9,
                    }
              }
              style={{
                filter: `drop-shadow(0 18px 34px ${milestone.glowColor})`,
                willChange: 'transform, opacity',
              }}
              className="relative z-10"
            >
              <MasteryCrestSvg
                milestone={milestone}
                size={196}
                shimmerActive={!prefersReduced && isRevealed}
              />
            </motion.div>
          </div>

          {/* Stage 2: Mastery Title, Unboxed Metadata & Bonus Coins */}
          <motion.div
            initial={prefersReduced ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 }}
            animate={showDetails ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 }}
            transition={{ duration: 0.38, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 mt-2"
          >
            <p
              className="text-xs font-bold uppercase tracking-[0.22em] tabular-nums"
              style={{ color: milestone.accentText }}
            >
              Mastery Level {milestone.masteryLevel} {isPreview ? 'Showcase' : 'Unlocked'}
            </p>

            <h2
              id="mastery-celebration-title"
              className="mt-1.5 font-display text-3xl sm:text-4xl font-bold text-white tracking-tight text-balance"
            >
              {milestone.title}
            </h2>

            <p className="mt-2 text-sm text-[#B7D4E8] max-w-xs mx-auto leading-relaxed">
              {milestone.subtitle}
            </p>

            {/* Clean Unboxed Metadata Row */}
            <div className="mt-4 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-xs font-semibold text-[#D6EAF7] tabular-nums">
              <span>{milestone.levelsRequired} Levels Cleared</span>
              <span aria-hidden="true" className="text-white/35">·</span>
              <span>Mastery Rank {milestone.romanNumeral}</span>
              <span aria-hidden="true" className="text-white/35">·</span>
              <span className="inline-flex items-center gap-1" style={{ color: milestone.accentText }}>
                <Coins className="w-3.5 h-3.5" />
                <span>+{milestone.bonusCoins} Bonus Coins</span>
              </span>
            </div>

            {!isPreview && (
              <p className="mt-2.5 text-xs text-[#8AB4CE]">
                +{milestone.bonusCoins} milestone bonus coins have been added to your vault.
              </p>
            )}
          </motion.div>

          {/* Stage 3: Tactile Actions */}
          <motion.div
            initial={prefersReduced ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
            animate={showActions ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 mt-6 flex items-center gap-2.5"
          >
            <button
              type="button"
              onClick={onClose}
              className="flex-1 min-h-[48px] px-5 py-2.5 rounded-2xl btn-tactile-emerald text-white font-display text-base font-bold cursor-pointer whitespace-nowrap"
            >
              {isPreview ? 'Close Badge' : 'Continue Playing'}
            </button>

            <button
              type="button"
              onClick={() => setSequenceKey((k) => k + 1)}
              aria-label="Replay badge reveal animation"
              title="Replay reveal animation"
              className="min-w-[48px] min-h-[48px] rounded-2xl bg-white/10 hover:bg-white/18 border border-white/15 text-white flex items-center justify-center cursor-pointer transition-colors shrink-0"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </motion.div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
