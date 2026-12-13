import type {
  AquascapeTheme,
  FishCounts,
  FishSpecies,
  ResolvedSeason,
} from '../types/aquarium';

export type SeasonalAquascapeTheme =
  | 'springBlossom'
  | 'springButterfly'
  | 'summerBeach'
  | 'summerResort'
  | 'autumnMaple'
  | 'autumnHalloween'
  | 'winterTree'
  | 'winterVillage';

export type SeasonalFishSpecies =
  | 'springButterfly'
  | 'blossomSprite'
  | 'honeyBee'
  | 'summerDuck'
  | 'vacationDolphin'
  | 'tropicalRay'
  | 'mapleFish'
  | 'halloweenGhost'
  | 'pumpkinLantern'
  | 'santaSleigh'
  | 'reindeer'
  | 'snowmanBuddy';

export const SEASONAL_THEMES_BY_SEASON: Record<
  ResolvedSeason,
  readonly SeasonalAquascapeTheme[]
> = {
  spring: ['springBlossom', 'springButterfly'],
  summer: ['summerBeach', 'summerResort'],
  autumn: ['autumnMaple', 'autumnHalloween'],
  winter: ['winterTree', 'winterVillage'],
};

export const SEASONAL_SPECIES_BY_SEASON: Record<
  ResolvedSeason,
  readonly SeasonalFishSpecies[]
> = {
  spring: ['springButterfly', 'blossomSprite', 'honeyBee'],
  summer: ['summerDuck', 'vacationDolphin', 'tropicalRay'],
  autumn: ['mapleFish', 'halloweenGhost', 'pumpkinLantern'],
  winter: ['santaSleigh', 'reindeer', 'snowmanBuddy'],
};

export const ALL_SEASONAL_THEMES: readonly SeasonalAquascapeTheme[] = [
  'springBlossom',
  'springButterfly',
  'summerBeach',
  'summerResort',
  'autumnMaple',
  'autumnHalloween',
  'winterTree',
  'winterVillage',
];

export const ALL_SEASONAL_SPECIES: readonly SeasonalFishSpecies[] = [
  'springButterfly',
  'blossomSprite',
  'honeyBee',
  'summerDuck',
  'vacationDolphin',
  'tropicalRay',
  'mapleFish',
  'halloweenGhost',
  'pumpkinLantern',
  'santaSleigh',
  'reindeer',
  'snowmanBuddy',
];

export const SEASON_EVENT_LABELS: Record<ResolvedSeason, string> = {
  spring: '봄 · 꽃과 나비',
  summer: '여름 · 바다 바캉스',
  autumn: '가을 · 낙엽과 할로윈',
  winter: '겨울 · 크리스마스',
};

const SEASONAL_THEME_SET = new Set<string>(ALL_SEASONAL_THEMES);
const SEASONAL_SPECIES_SET = new Set<string>(ALL_SEASONAL_SPECIES);

export function isSeasonalAquascapeTheme(
  theme: AquascapeTheme
): theme is SeasonalAquascapeTheme {
  return SEASONAL_THEME_SET.has(theme);
}

export function isSeasonalFishSpecies(
  species: FishSpecies
): species is SeasonalFishSpecies {
  return SEASONAL_SPECIES_SET.has(species);
}

export function getSeasonForTheme(
  theme: SeasonalAquascapeTheme
): ResolvedSeason {
  if (theme === 'springBlossom' || theme === 'springButterfly') return 'spring';
  if (theme === 'summerBeach' || theme === 'summerResort') return 'summer';
  if (theme === 'autumnMaple' || theme === 'autumnHalloween') return 'autumn';
  return 'winter';
}

const SEASONAL_PRESET_COUNTS: Record<
  ResolvedSeason,
  Partial<Record<SeasonalFishSpecies, number>>
> = {
  spring: {
    springButterfly: 4,
    blossomSprite: 5,
    honeyBee: 3,
  },
  summer: {
    summerDuck: 2,
    vacationDolphin: 2,
    tropicalRay: 2,
  },
  autumn: {
    mapleFish: 5,
    halloweenGhost: 3,
    pumpkinLantern: 2,
  },
  winter: {
    santaSleigh: 1,
    reindeer: 3,
    snowmanBuddy: 2,
  },
};

/**
 * 사계절 특별 이벤트가 꺼져 있을 때 모든 계절 특별 생물 수량을 0으로 마스킹하고,
 * 켜져 있고 activeSeason이 주어지면 해당 계절 특별 생물 3종만 남기고 타 계절 특별 생물은 0으로 마스킹한다.
 */
export function maskFishCountsForSeasonalMode(
  counts: FishCounts,
  enabled: boolean,
  activeSeason?: ResolvedSeason
): FishCounts {
  const next = { ...counts };
  if (!enabled) {
    for (const sp of ALL_SEASONAL_SPECIES) {
      next[sp] = 0;
    }
    return next;
  }
  if (activeSeason) {
    const allowed = new Set<FishSpecies>(SEASONAL_SPECIES_BY_SEASON[activeSeason]);
    for (const sp of ALL_SEASONAL_SPECIES) {
      if (!allowed.has(sp)) {
        next[sp] = 0;
      }
    }
  }
  return next;
}

/**
 * 기존 일반 어종 구성은 유지하되 타 계절 특별 생물은 정리하고,
 * 지정된 계절의 특별 생물 3종을 조화로운 기본 마릿수로 채운 사본을 반환한다.
 */
export function buildSeasonalPresetCounts(
  season: ResolvedSeason,
  baseCounts: FishCounts
): FishCounts {
  const next = { ...baseCounts };
  for (const sp of ALL_SEASONAL_SPECIES) {
    next[sp] = 0;
  }
  const preset = SEASONAL_PRESET_COUNTS[season];
  for (const sp of SEASONAL_SPECIES_BY_SEASON[season]) {
    next[sp] = preset[sp] ?? 2;
  }
  return next;
}
