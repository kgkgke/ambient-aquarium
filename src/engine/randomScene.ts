import {
  alignThemeToSeason,
  isSeasonalAquascapeTheme,
  SEASONAL_SPECIES_BY_SEASON,
  SEASONAL_THEMES_BY_SEASON,
  type SeasonalFishSpecies,
} from '../services/seasonalSpecial';
import type {
  AquascapeTheme,
  CleanerCounts,
  FishCounts,
  FishSpecies,
  ResolvedSeason,
} from '../types/aquarium';

export interface RandomSceneOptions {
  currentTheme: AquascapeTheme;
  excludedThemes?: readonly AquascapeTheme[];
  shuffleTheme: boolean;
  shuffleCreatures: boolean;
  currentFishCounts: FishCounts;
  currentCleanerCounts: CleanerCounts;
  seasonalEventEnabled?: boolean;
  resolvedSeason?: ResolvedSeason;
}

export interface GeneratedRandomScene {
  aquascapeTheme: AquascapeTheme;
  fishCounts: FishCounts;
  cleanerCounts: CleanerCounts;
}

const REGULAR_THEMES: AquascapeTheme[] = [
  'coral',
  'wood',
  'rock',
  'planted',
  'classic',
  'dutch',
  'moonStone',
  'forest',
  'meadow',
  'neonCoral',
  'deepReef',
  'neonRock',
  'iwagumi',
  'reedStream',
  'paludarium',
];

const SEASONAL_RANDOM_RANGES: Record<
  SeasonalFishSpecies,
  { themeMin: number; themeMax: number; regularMax: number }
> = {
  springButterfly: { themeMin: 0, themeMax: 6, regularMax: 4 },
  blossomSprite: { themeMin: 0, themeMax: 6, regularMax: 5 },
  honeyBee: { themeMin: 0, themeMax: 5, regularMax: 3 },
  springLadybug: { themeMin: 0, themeMax: 5, regularMax: 3 },
  tulipFairy: { themeMin: 0, themeMax: 4, regularMax: 3 },
  summerDuck: { themeMin: 0, themeMax: 4, regularMax: 3 },
  vacationDolphin: { themeMin: 0, themeMax: 4, regularMax: 2 },
  tropicalRay: { themeMin: 0, themeMax: 3, regularMax: 2 },
  beachStarfish: { themeMin: 0, themeMax: 4, regularMax: 3 },
  snorkelWhale: { themeMin: 0, themeMax: 3, regularMax: 2 },
  mapleFish: { themeMin: 0, themeMax: 6, regularMax: 5 },
  halloweenGhost: { themeMin: 0, themeMax: 4, regularMax: 3 },
  pumpkinLantern: { themeMin: 0, themeMax: 4, regularMax: 3 },
  halloweenBat: { themeMin: 0, themeMax: 5, regularMax: 4 },
  autumnSquirrel: { themeMin: 0, themeMax: 4, regularMax: 3 },
  santaSleigh: { themeMin: 0, themeMax: 2, regularMax: 2 },
  reindeer: { themeMin: 0, themeMax: 5, regularMax: 3 },
  snowmanBuddy: { themeMin: 0, themeMax: 4, regularMax: 3 },
  gingerbreadMan: { themeMin: 0, themeMax: 4, regularMax: 3 },
  christmasPenguin: { themeMin: 0, themeMax: 4, regularMax: 3 },
};

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pickRandom<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function zeroFishCounts(): FishCounts {
  return {
    neonTetra: 0,
    guppy: 0,
    angelfish: 0,
    betta: 0,
    hastatus: 0,
    glowTetra: 0,
    discus: 0,
    rasbora: 0,
    rummyNose: 0,
    rainbowfish: 0,
    goldfish: 0,
    koi: 0,
    pearlGourami: 0,
    ramirezi: 0,
    clownfish: 0,
    blueTang: 0,
    yellowTang: 0,
    butterflyfish: 0,
    moorishIdol: 0,
    miniTurtle: 0,
    jellyfishLong: 0,
    jellyfishChubby: 0,
    jellyfishMoon: 0,
    seahorse: 0,
    springButterfly: 0,
    blossomSprite: 0,
    honeyBee: 0,
    springLadybug: 0,
    tulipFairy: 0,
    summerDuck: 0,
    vacationDolphin: 0,
    tropicalRay: 0,
    beachStarfish: 0,
    snorkelWhale: 0,
    mapleFish: 0,
    halloweenGhost: 0,
    pumpkinLantern: 0,
    halloweenBat: 0,
    autumnSquirrel: 0,
    santaSleigh: 0,
    reindeer: 0,
    snowmanBuddy: 0,
    gingerbreadMan: 0,
    christmasPenguin: 0,
  };
}

const JELLY_POOL: FishSpecies[] = ['jellyfishLong', 'jellyfishChubby', 'jellyfishMoon'];

function addRandomJellyfish(fish: FishCounts, maxPerType: number): void {
  const countTypes = randInt(1, 2);
  const picked = [...JELLY_POOL].sort(() => Math.random() - 0.5).slice(0, countTypes);
  for (const sp of picked) {
    fish[sp] = randInt(1, maxPerType);
  }
}

function addRandomSeasonalCreatures(
  fish: FishCounts,
  season: ResolvedSeason,
  isSeasonalTheme: boolean
): void {
  const seasonSpecies = SEASONAL_SPECIES_BY_SEASON[season];
  if (isSeasonalTheme) {
    for (const sp of seasonSpecies) {
      const range = SEASONAL_RANDOM_RANGES[sp];
      fish[sp] = randInt(range.themeMin, range.themeMax);
    }
    const populated = seasonSpecies.filter((sp) => fish[sp] > 0);
    if (populated.length < 3) {
      const missing = seasonSpecies
        .filter((sp) => fish[sp] === 0)
        .sort(() => Math.random() - 0.5);
      const needed = Math.min(missing.length, 3 - populated.length);
      for (let i = 0; i < needed; i++) {
        const sp = missing[i];
        const range = SEASONAL_RANDOM_RANGES[sp];
        fish[sp] = randInt(1, Math.max(1, range.themeMax));
      }
    }
    return;
  }

  const pickCount = randInt(2, 4);
  const picked = [...seasonSpecies].sort(() => Math.random() - 0.5).slice(0, pickCount);
  for (const sp of picked) {
    const range = SEASONAL_RANDOM_RANGES[sp];
    fish[sp] = randInt(1, Math.max(1, range.regularMax));
  }
}

function buildRandomCountsForTheme(
  theme: AquascapeTheme,
  seasonalEventEnabled: boolean,
  activeSeason: ResolvedSeason
): { fishCounts: FishCounts; cleanerCounts: CleanerCounts } {
  const fish = zeroFishCounts();

  if (seasonalEventEnabled && isSeasonalAquascapeTheme(theme)) {
    if (activeSeason === 'spring') {
      fish.rasbora = randInt(6, 12);
      fish.guppy = randInt(4, 8);
      fish.neonTetra = randInt(4, 10);
    } else if (activeSeason === 'summer') {
      fish.clownfish = randInt(2, 5);
      fish.blueTang = randInt(1, 3);
      fish.yellowTang = randInt(1, 3);
    } else if (activeSeason === 'autumn') {
      fish.goldfish = randInt(2, 4);
      fish.koi = randInt(1, 2);
      fish.rasbora = randInt(5, 10);
      if (theme === 'autumnHalloween' && Math.random() < 0.7) {
        fish.glowTetra = randInt(4, 8);
      }
    } else {
      fish.neonTetra = randInt(6, 12);
      fish.rummyNose = randInt(4, 8);
      if (Math.random() < 0.6) fish.angelfish = randInt(1, 3);
    }

    if (Math.random() < 0.55) {
      fish.miniTurtle = randInt(1, 2);
    }
    if (Math.random() < (activeSeason === 'summer' ? 0.65 : 0.45)) {
      addRandomJellyfish(fish, 2);
    }
    if (Math.random() < (activeSeason === 'summer' ? 0.5 : 0.35)) {
      fish.seahorse = randInt(1, 2);
    }
    addRandomSeasonalCreatures(fish, activeSeason, true);

    return {
      fishCounts: fish,
      cleanerCounts: {
        pleco: activeSeason === 'summer' ? 0 : randInt(1, 2),
        corydoras: activeSeason === 'summer' ? 0 : randInt(2, 4),
        shrimp: randInt(3, 8),
        snail: randInt(1, 3),
      },
    };
  }

  if (theme === 'coral' || theme === 'neonCoral' || theme === 'deepReef') {
    fish.clownfish = randInt(2, 6);
    fish.blueTang = randInt(1, 3);
    fish.yellowTang = randInt(1, 4);
    fish.butterflyfish = randInt(1, 4);
    if (Math.random() < 0.72) fish.moorishIdol = randInt(1, 3);
    if (Math.random() < 0.35) fish.rainbowfish = randInt(2, 5);
    if (Math.random() < 0.65) fish.miniTurtle = randInt(1, 2);
    if (Math.random() < 0.8) addRandomJellyfish(fish, 3);
    if (Math.random() < 0.8) fish.seahorse = randInt(2, 4);
    if (seasonalEventEnabled) {
      addRandomSeasonalCreatures(fish, activeSeason, false);
    }

    return {
      fishCounts: fish,
      cleanerCounts: {
        pleco: 0,
        corydoras: 0,
        shrimp: randInt(4, 10),
        snail: randInt(2, 5),
      },
    };
  }

  const schoolingPool: FishSpecies[] =
    theme === 'wood' || theme === 'forest'
      ? ['neonTetra', 'rummyNose', 'rasbora', 'hastatus']
      : theme === 'rock' || theme === 'moonStone' || theme === 'neonRock'
        ? ['neonTetra', 'rasbora', 'rummyNose', 'glowTetra']
        : theme === 'meadow' || theme === 'iwagumi' || theme === 'reedStream'
          ? ['rasbora', 'rummyNose', 'neonTetra', 'hastatus']
          : theme === 'classic'
            ? ['neonTetra', 'guppy', 'rummyNose']
            : ['neonTetra', 'rummyNose', 'rasbora', 'hastatus', 'glowTetra'];

  const pickedSchoolers = [...schoolingPool].sort(() => Math.random() - 0.5).slice(0, randInt(2, 3));
  for (const sp of pickedSchoolers) {
    fish[sp] = theme === 'classic' ? randInt(6, 16) : randInt(8, 20);
  }

  if (theme === 'neonRock') {
    fish.glowTetra = Math.max(fish.glowTetra, randInt(6, 12));
  }

  if (theme === 'planted' || theme === 'wood' || theme === 'dutch' || theme === 'paludarium') {
    if (Math.random() < 0.65) fish.discus = randInt(2, 4);
    if (Math.random() < 0.65) fish.angelfish = randInt(2, 6);
    if (Math.random() < 0.7) fish.rainbowfish = randInt(3, 6);
    if (Math.random() < 0.65) fish.guppy = randInt(4, 10);
    if (Math.random() < 0.65) fish.pearlGourami = randInt(1, 3);
    if (Math.random() < 0.65) fish.ramirezi = randInt(2, 4);
    if (Math.random() < 0.35) fish.betta = randInt(1, 3);
    if (Math.random() < 0.35) fish.goldfish = randInt(1, 2);
  } else if (theme === 'rock' || theme === 'moonStone' || theme === 'forest' || theme === 'neonRock') {
    fish.rainbowfish = randInt(3, 6);
    if (Math.random() < 0.65) fish.guppy = randInt(4, 10);
    if (Math.random() < 0.6) fish.ramirezi = randInt(2, 4);
    if (Math.random() < 0.45) fish.pearlGourami = randInt(1, 3);
    if (Math.random() < 0.45) fish.angelfish = randInt(2, 5);
    if (Math.random() < 0.4) fish.koi = randInt(1, 2);
  } else if (theme === 'meadow' || theme === 'iwagumi' || theme === 'reedStream') {
    if (Math.random() < 0.6) fish.guppy = randInt(4, 8);
    if (Math.random() < 0.6) fish.koi = randInt(1, 3);
    if (Math.random() < 0.5) fish.goldfish = randInt(2, 3);
    if (Math.random() < 0.55) fish.ramirezi = randInt(2, 4);
    if (Math.random() < 0.4) fish.pearlGourami = randInt(1, 2);
    if (Math.random() < 0.4) fish.angelfish = randInt(2, 4);
    if (theme === 'reedStream' && Math.random() < 0.6) fish.discus = randInt(2, 4);
  } else {
    fish.guppy = fish.guppy || randInt(6, 12);
    fish.goldfish = randInt(2, 4);
    if (Math.random() < 0.5) fish.koi = randInt(1, 2);
    if (Math.random() < 0.55) fish.pearlGourami = randInt(1, 2);
    if (Math.random() < 0.5) fish.ramirezi = randInt(2, 3);
    if (Math.random() < 0.55) fish.angelfish = randInt(2, 5);
    if (Math.random() < 0.35) fish.betta = randInt(1, 2);
  }

  if (Math.random() < 0.68) {
    fish.miniTurtle = randInt(1, 2);
  }
  if (Math.random() < (theme === 'moonStone' || theme === 'neonRock' ? 0.8 : 0.55)) {
    addRandomJellyfish(fish, 2);
  }
  if (Math.random() < (theme === 'moonStone' ? 0.7 : 0.55)) {
    fish.seahorse = randInt(1, 3);
  }
  if (seasonalEventEnabled) {
    addRandomSeasonalCreatures(fish, activeSeason, false);
  }

  const cleanerCounts: CleanerCounts =
    theme === 'classic'
      ? {
          pleco: randInt(1, 2),
          corydoras: randInt(2, 4),
          shrimp: randInt(3, 6),
          snail: randInt(1, 3),
        }
      : theme === 'meadow'
        ? {
            pleco: randInt(1, 3),
            corydoras: randInt(3, 6),
            shrimp: randInt(8, 16),
            snail: randInt(2, 4),
          }
        : {
            pleco: randInt(2, 4),
            corydoras: randInt(2, 5),
            shrimp: randInt(4, 10),
            snail: randInt(2, 4),
          };

  return { fishCounts: fish, cleanerCounts };
}

/**
 * 배경화면 화면 켜짐 또는 일정 주기마다 수조 테마 및 어종·개체수를 조화롭게 랜덤 전환한다.
 * 사계절 특별 이벤트가 켜져 있으면 현재 계절의 특별 테마 2종과 특별 생물 5종(개체수 랜덤)도 자연스럽게 포함한다.
 */
export function generateRandomAquascapeScene(
  options: RandomSceneOptions
): GeneratedRandomScene {
  const seasonalEnabled = options.seasonalEventEnabled ?? true;
  const activeSeason = options.resolvedSeason ?? 'winter';
  let aquascapeTheme = alignThemeToSeason(
    options.currentTheme,
    seasonalEnabled,
    activeSeason,
    'planted'
  );

  if (options.shuffleTheme) {
    const excluded = new Set<AquascapeTheme>(options.excludedThemes ?? []);
    const seasonPool = seasonalEnabled
      ? SEASONAL_THEMES_BY_SEASON[activeSeason].filter((t) => !excluded.has(t))
      : [];
    const regularPool = REGULAR_THEMES.filter((t) => !excluded.has(t));
    const combinedPool: AquascapeTheme[] = [...regularPool, ...seasonPool];

    if (combinedPool.length === 0) {
      aquascapeTheme = alignThemeToSeason(
        options.currentTheme,
        seasonalEnabled,
        activeSeason,
        'planted'
      );
    } else if (combinedPool.length === 1) {
      aquascapeTheme = combinedPool[0];
    } else {
      const seasonCandidates = seasonPool.filter((t) => t !== options.currentTheme);
      const regularCandidates = regularPool.filter((t) => t !== options.currentTheme);
      if (
        seasonalEnabled &&
        seasonCandidates.length > 0 &&
        (regularCandidates.length === 0 || Math.random() < 0.45)
      ) {
        aquascapeTheme = pickRandom(seasonCandidates);
      } else {
        const fallback = combinedPool.filter((t) => t !== options.currentTheme);
        aquascapeTheme = pickRandom(fallback.length > 0 ? fallback : combinedPool);
      }
    }
  }

  if (options.shuffleCreatures) {
    const { fishCounts, cleanerCounts } = buildRandomCountsForTheme(
      aquascapeTheme,
      seasonalEnabled,
      activeSeason
    );
    return { aquascapeTheme, fishCounts, cleanerCounts };
  }

  return {
    aquascapeTheme,
    fishCounts: { ...options.currentFishCounts },
    cleanerCounts: { ...options.currentCleanerCounts },
  };
}
