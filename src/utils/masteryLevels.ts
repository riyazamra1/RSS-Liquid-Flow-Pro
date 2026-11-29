export const LEVELS_PER_MASTERY = 10;

export type MasteryEmblemVariant =
  | 'droplet'
  | 'flask'
  | 'sunburst'
  | 'prism'
  | 'crown'
  | 'laurel';

export interface MasteryMilestone {
  masteryLevel: number;
  levelsRequired: number;
  romanNumeral: string;
  title: string;
  subtitle: string;
  bonusCoins: number;
  primaryColor: string;
  secondaryColor: string;
  rimColor: string;
  glowColor: string;
  accentText: string;
  emblemVariant: MasteryEmblemVariant;
}

interface MasteryTierTemplate {
  title: string;
  subtitle: string;
  primaryColor: string;
  secondaryColor: string;
  rimColor: string;
  glowColor: string;
  accentText: string;
  emblemVariant: MasteryEmblemVariant;
}

const MASTERY_TIER_TEMPLATES: MasteryTierTemplate[] = [
  {
    title: 'Crystal Apprentice',
    subtitle: 'First ten elixirs poured with poise and precision.',
    primaryColor: '#14B8A6',
    secondaryColor: '#0284C7',
    rimColor: '#99F6E4',
    glowColor: 'rgba(43, 212, 197, 0.55)',
    accentText: '#5EEAD4',
    emblemVariant: 'droplet',
  },
  {
    title: 'Jade Alchemist',
    subtitle: 'Steady hand across twenty crystal sorting trials.',
    primaryColor: '#10B981',
    secondaryColor: '#047857',
    rimColor: '#A7F3D0',
    glowColor: 'rgba(16, 185, 129, 0.55)',
    accentText: '#6EE7B7',
    emblemVariant: 'flask',
  },
  {
    title: 'Aurelia Pourer',
    subtitle: 'Golden harmony achieved across thirty puzzle stages.',
    primaryColor: '#F59E0B',
    secondaryColor: '#B45309',
    rimColor: '#FEF08A',
    glowColor: 'rgba(245, 188, 56, 0.58)',
    accentText: '#FDE047',
    emblemVariant: 'sunburst',
  },
  {
    title: 'Coral Artisan',
    subtitle: 'Vibrant command over forty layered liquid chambers.',
    primaryColor: '#F43F5E',
    secondaryColor: '#EA580C',
    rimColor: '#FECDD3',
    glowColor: 'rgba(244, 63, 94, 0.52)',
    accentText: '#FDA4AF',
    emblemVariant: 'prism',
  },
  {
    title: 'Sapphire Savant',
    subtitle: 'Deep strategic clarity forged through fifty victories.',
    primaryColor: '#2563EB',
    secondaryColor: '#0EA5E9',
    rimColor: '#BAE6FD',
    glowColor: 'rgba(56, 189, 248, 0.55)',
    accentText: '#7DD3FC',
    emblemVariant: 'laurel',
  },
  {
    title: 'Prismatic Sovereign',
    subtitle: 'Legendary command of crystal flow and pure color.',
    primaryColor: '#F5BC38',
    secondaryColor: '#D97706',
    rimColor: '#FFF3B0',
    glowColor: 'rgba(255, 224, 130, 0.62)',
    accentText: '#FFE680',
    emblemVariant: 'crown',
  },
];

export function toRomanNumeral(num: number): string {
  const safe = Math.max(1, Math.floor(num));
  const pairs: Array<[number, string]> = [
    [1000, 'M'],
    [900, 'CM'],
    [500, 'D'],
    [400, 'CD'],
    [100, 'C'],
    [90, 'XC'],
    [50, 'L'],
    [40, 'XL'],
    [10, 'X'],
    [9, 'IX'],
    [5, 'V'],
    [4, 'IV'],
    [1, 'I'],
  ];
  let remaining = safe;
  let result = '';
  for (const [value, symbol] of pairs) {
    while (remaining >= value) {
      result += symbol;
      remaining -= value;
    }
  }
  return result;
}

export function getMasteryLevelNumber(levelsCleared: number): number {
  return Math.max(0, Math.floor(Math.max(0, levelsCleared) / LEVELS_PER_MASTERY));
}

export function getMasteryMilestone(masteryLevel: number): MasteryMilestone {
  const safeLevel = Math.max(1, Math.floor(masteryLevel));
  const templateIndex = Math.min(safeLevel - 1, MASTERY_TIER_TEMPLATES.length - 1);
  const template = MASTERY_TIER_TEMPLATES[templateIndex];
  const romanNumeral = toRomanNumeral(safeLevel);
  const levelsRequired = safeLevel * LEVELS_PER_MASTERY;
  const bonusCoins = Math.min(1000, 100 + safeLevel * 50);

  const title =
    safeLevel <= MASTERY_TIER_TEMPLATES.length
      ? template.title
      : `${template.title} ${romanNumeral}`;

  const subtitle =
    safeLevel <= MASTERY_TIER_TEMPLATES.length
      ? template.subtitle
      : `Grand mastery milestone reached with ${levelsRequired} levels cleared.`;

  return {
    masteryLevel: safeLevel,
    levelsRequired,
    romanNumeral,
    title,
    subtitle,
    bonusCoins,
    primaryColor: template.primaryColor,
    secondaryColor: template.secondaryColor,
    rimColor: template.rimColor,
    glowColor: template.glowColor,
    accentText: template.accentText,
    emblemVariant: template.emblemVariant,
  };
}

export function getMasteryProgressSummary(levelsCleared: number) {
  const safeCleared = Math.max(0, Math.floor(levelsCleared));
  const currentMasteryLevel = getMasteryLevelNumber(safeCleared);
  const currentMilestone =
    currentMasteryLevel > 0 ? getMasteryMilestone(currentMasteryLevel) : null;
  const nextMilestone = getMasteryMilestone(currentMasteryLevel + 1);
  const levelsIntoTier = safeCleared % LEVELS_PER_MASTERY;
  const levelsRemaining = LEVELS_PER_MASTERY - levelsIntoTier;
  const progressPct = Math.round((levelsIntoTier / LEVELS_PER_MASTERY) * 100);

  return {
    currentMasteryLevel,
    currentMilestone,
    nextMilestone,
    levelsIntoTier,
    levelsRemaining,
    progressPct,
  };
}
