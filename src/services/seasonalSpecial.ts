import type {
  AquascapeTheme,
  FishCounts,
  FishDensity,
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
  | 'springLadybug'
  | 'tulipFairy'
  | 'summerDuck'
  | 'vacationDolphin'
  | 'tropicalRay'
  | 'beachStarfish'
  | 'snorkelWhale'
  | 'mapleFish'
  | 'halloweenGhost'
  | 'pumpkinLantern'
  | 'halloweenBat'
  | 'autumnSquirrel'
  | 'santaSleigh'
  | 'reindeer'
  | 'snowmanBuddy'
  | 'gingerbreadMan'
  | 'christmasPenguin';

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
  spring: [
    'springButterfly',
    'blossomSprite',
    'honeyBee',
    'springLadybug',
    'tulipFairy',
  ],
  summer: [
    'summerDuck',
    'vacationDolphin',
    'tropicalRay',
    'beachStarfish',
    'snorkelWhale',
  ],
  autumn: [
    'mapleFish',
    'halloweenGhost',
    'pumpkinLantern',
    'halloweenBat',
    'autumnSquirrel',
  ],
  winter: [
    'santaSleigh',
    'reindeer',
    'snowmanBuddy',
    'gingerbreadMan',
    'christmasPenguin',
  ],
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
  'springLadybug',
  'tulipFairy',
  'summerDuck',
  'vacationDolphin',
  'tropicalRay',
  'beachStarfish',
  'snorkelWhale',
  'mapleFish',
  'halloweenGhost',
  'pumpkinLantern',
  'halloweenBat',
  'autumnSquirrel',
  'santaSleigh',
  'reindeer',
  'snowmanBuddy',
  'gingerbreadMan',
  'christmasPenguin',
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

const SEASONAL_PRESET_COUNTS_BY_DENSITY: Record<
  FishDensity,
  Record<ResolvedSeason, Partial<Record<SeasonalFishSpecies, number>>>
> = {
  low: {
    spring: {
      springButterfly: 1,
      blossomSprite: 2,
      honeyBee: 1,
      springLadybug: 1,
      tulipFairy: 1,
    },
    summer: {
      summerDuck: 1,
      vacationDolphin: 1,
      tropicalRay: 1,
      beachStarfish: 1,
      snorkelWhale: 1,
    },
    autumn: {
      mapleFish: 2,
      halloweenGhost: 1,
      pumpkinLantern: 1,
      halloweenBat: 1,
      autumnSquirrel: 1,
    },
    winter: {
      santaSleigh: 1,
      reindeer: 2,
      snowmanBuddy: 1,
      gingerbreadMan: 1,
      christmasPenguin: 1,
    },
  },
  normal: {
    spring: {
      springButterfly: 3,
      blossomSprite: 4,
      honeyBee: 2,
      springLadybug: 2,
      tulipFairy: 2,
    },
    summer: {
      summerDuck: 2,
      vacationDolphin: 2,
      tropicalRay: 1,
      beachStarfish: 2,
      snorkelWhale: 1,
    },
    autumn: {
      mapleFish: 4,
      halloweenGhost: 2,
      pumpkinLantern: 2,
      halloweenBat: 3,
      autumnSquirrel: 2,
    },
    winter: {
      santaSleigh: 1,
      reindeer: 3,
      snowmanBuddy: 2,
      gingerbreadMan: 2,
      christmasPenguin: 2,
    },
  },
  high: {
    spring: {
      springButterfly: 5,
      blossomSprite: 6,
      honeyBee: 4,
      springLadybug: 4,
      tulipFairy: 4,
    },
    summer: {
      summerDuck: 4,
      vacationDolphin: 3,
      tropicalRay: 3,
      beachStarfish: 4,
      snorkelWhale: 3,
    },
    autumn: {
      mapleFish: 6,
      halloweenGhost: 4,
      pumpkinLantern: 4,
      halloweenBat: 5,
      autumnSquirrel: 4,
    },
    winter: {
      santaSleigh: 2,
      reindeer: 5,
      snowmanBuddy: 4,
      gingerbreadMan: 4,
      christmasPenguin: 4,
    },
  },
};

/**
 * 사계절 특별 이벤트가 꺼져 있을 때 모든 계절 특별 생물 수량을 0으로 마스킹하고,
 * 켜져 있고 activeSeason이 주어지면 해당 계절 특별 생물 5종만 남기고 타 계절 특별 생물은 0으로 마스킹한다.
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
 * 지정된 계절의 특별 생물 5종을 밀도(적음/보통/많음)에 맞는 기본 마릿수로 채운 사본을 반환한다.
 */
export function buildSeasonalPresetCounts(
  season: ResolvedSeason,
  baseCounts: FishCounts,
  density: FishDensity = 'normal'
): FishCounts {
  const next = { ...baseCounts };
  for (const sp of ALL_SEASONAL_SPECIES) {
    next[sp] = 0;
  }
  const preset = SEASONAL_PRESET_COUNTS_BY_DENSITY[density][season];
  for (const sp of SEASONAL_SPECIES_BY_SEASON[season]) {
    next[sp] = preset[sp] ?? 2;
  }
  return next;
}

/**
 * 현재 계절과 사계절 특별 이벤트 상태에 맞춰 테마를 정합화한다.
 * - 일반 테마는 그대로 유지한다.
 * - 특별 이벤트가 꺼져 있으면 fallbackRegularTheme으로 복귀한다.
 * - 특별 이벤트가 켜져 있고 다른 계절의 특별 테마가 선택되어 있으면
 *   동일 슬롯(0 또는 1)에 해당하는 현재 계절의 특별 테마로 자동 매핑한다.
 */
export function alignThemeToSeason(
  theme: AquascapeTheme,
  seasonalEventEnabled: boolean,
  activeSeason: ResolvedSeason,
  fallbackRegularTheme: AquascapeTheme = 'planted'
): AquascapeTheme {
  if (!isSeasonalAquascapeTheme(theme)) return theme;
  if (!seasonalEventEnabled) return fallbackRegularTheme;
  const themeSeason = getSeasonForTheme(theme);
  if (themeSeason === activeSeason) return theme;
  const prevSlot = SEASONAL_THEMES_BY_SEASON[themeSeason].indexOf(theme);
  const candidates = SEASONAL_THEMES_BY_SEASON[activeSeason];
  return candidates[prevSlot >= 0 ? prevSlot : 0] ?? candidates[0];
}
