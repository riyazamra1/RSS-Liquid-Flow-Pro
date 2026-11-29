import React from 'react';
import { Flame } from 'lucide-react';

export interface StreakFlameIconProps {
  streak: number;
  reduceMotion?: boolean;
  /** 'inline' fits compact header chips; 'badge' renders the rounded square streak emblem */
  variant?: 'inline' | 'badge';
  className?: string;
}

const EMBER_PARTICLES = [
  { id: 1, left: '34%', delay: '0s', duration: '1.35s', size: 3.5, color: '#FDE047', animClass: 'animate-streak-ember-1' },
  { id: 2, left: '54%', delay: '0.32s', duration: '1.55s', size: 3, color: '#FB923C', animClass: 'animate-streak-ember-2' },
  { id: 3, left: '66%', delay: '0.68s', duration: '1.45s', size: 2.5, color: '#FACC15', animClass: 'animate-streak-ember-3' },
  { id: 4, left: '42%', delay: '0.98s', duration: '1.7s', size: 2.5, color: '#F97316', animClass: 'animate-streak-ember-4' },
  { id: 5, left: '58%', delay: '1.22s', duration: '1.4s', size: 3, color: '#FEF08A', animClass: 'animate-streak-ember-5' },
];

/**
 * StreakFlameIcon
 * Displays the header streak flame icon and activates a subtle, organic rising
 * flame & ember particle effect once the player reaches a 5+ day streak.
 */
export const StreakFlameIcon: React.FC<StreakFlameIconProps> = ({
  streak,
  reduceMotion = false,
  variant = 'inline',
  className = '',
}) => {
  const isHotStreak = streak >= 5;
  const isBlazing = streak >= 10;
  const animateParticles = isHotStreak && !reduceMotion;

  if (variant === 'badge') {
    return (
      <span
        className={`relative w-6 h-6 rounded-lg flex items-center justify-center shrink-0 overflow-visible ${
          isHotStreak
            ? 'bg-gradient-to-br from-[#FBBF24] via-[#F97316] to-[#DC2626] text-white shadow-[0_0_12px_rgba(249,115,22,0.55)]'
            : 'bg-gradient-to-br from-[#F59E0B] to-[#E55A3C] text-white shadow-xs'
        } ${animateParticles ? 'animate-streak-pulse' : ''} ${className}`}
      >
        {isHotStreak && (
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute -inset-1 rounded-xl bg-gradient-to-t from-[#EA580C]/45 via-[#F59E0B]/30 to-transparent blur-[5px] ${
              animateParticles ? 'animate-streak-glow' : 'opacity-70'
            }`}
          />
        )}

        {animateParticles && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-[-4px] -top-3.5 bottom-1 overflow-visible"
          >
            {EMBER_PARTICLES.map((p) => (
              <span
                key={p.id}
                className={`absolute bottom-1 rounded-full ${p.animClass}`}
                style={{
                  left: p.left,
                  width: p.size,
                  height: p.size,
                  backgroundColor: isBlazing && p.id % 2 === 0 ? '#FFFBEB' : p.color,
                  boxShadow: `0 0 5px ${p.color}`,
                  animationDelay: p.delay,
                  animationDuration: p.duration,
                }}
              />
            ))}
          </span>
        )}

        <Flame
          aria-hidden="true"
          className={`relative z-10 w-3.5 h-3.5 fill-current ${
            animateParticles ? 'animate-streak-flicker' : ''
          }`}
        />
      </span>
    );
  }

  return (
    <span
      className={`relative inline-flex items-center justify-center w-4 h-4 shrink-0 overflow-visible ${
        animateParticles ? 'animate-streak-pulse' : ''
      } ${className}`}
    >
      {isHotStreak && (
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute -inset-1.5 rounded-full bg-radial from-[#F59E0B]/55 via-[#EA580C]/25 to-transparent blur-[3px] ${
            animateParticles ? 'animate-streak-glow' : 'opacity-75'
          }`}
        />
      )}

      {animateParticles && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-[-5px] -top-3.5 bottom-0.5 overflow-visible"
        >
          {EMBER_PARTICLES.map((p) => (
            <span
              key={p.id}
              className={`absolute bottom-0.5 rounded-full ${p.animClass}`}
              style={{
                left: p.left,
                width: p.size,
                height: p.size,
                backgroundColor: isBlazing && p.id % 2 === 0 ? '#FFFBEB' : p.color,
                boxShadow: `0 0 5px ${p.color}`,
                animationDelay: p.delay,
                animationDuration: p.duration,
              }}
            />
          ))}
        </span>
      )}

      <Flame
        aria-hidden="true"
        className={`relative z-10 w-4 h-4 ${
          isHotStreak
            ? 'fill-[#F97316] text-[#EA580C] dark:fill-[#FBBF24] dark:text-[#F97316] drop-shadow-[0_0_4px_rgba(249,115,22,0.55)]'
            : 'fill-current'
        } ${animateParticles ? 'animate-streak-flicker' : ''}`}
      />
    </span>
  );
};
