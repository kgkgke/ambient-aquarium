import type {
  AquascapeTheme,
  CleanerCounts,
  FishCounts,
  FishSpecies,
} from '../types/aquarium';

export interface RandomSceneOptions {
  currentTheme: AquascapeTheme;
  excludedThemes?: readonly AquascapeTheme[];
  shuffleTheme: boolean;
  shuffleCreatures: boolean;
  currentFishCounts: FishCounts;
  currentCleanerCounts: CleanerCounts;
}

export interface GeneratedRandomScene {
  aquascapeTheme: AquascapeTheme;
  fishCounts: FishCounts;
  cleanerCounts: CleanerCounts;
}

const ALL_THEMES: AquascapeTheme[] = [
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

function buildRandomCountsForTheme(
  theme: AquascapeTheme
): { fishCounts: FishCounts; cleanerCounts: CleanerCounts } {
  const fish = zeroFishCounts();

  if (theme === 'coral' || theme === 'neonCoral' || theme === 'deepReef') {
    // 산호초·심해 어항 테마: 해수 리프 어종 + 해파리 + 해마 + 거북이
    fish.clownfish = randInt(2, 6);
    fish.blueTang = randInt(1, 3);
    fish.yellowTang = randInt(1, 4);
    fish.butterflyfish = randInt(1, 4);
    if (Math.random() < 0.72) fish.moorishIdol = randInt(1, 3);
    if (Math.random() < 0.35) fish.rainbowfish = randInt(2, 5);
    if (Math.random() < 0.65) fish.miniTurtle = randInt(1, 2);
    if (Math.random() < 0.8) addRandomJellyfish(fish, 3);
    if (Math.random() < 0.8) fish.seahorse = randInt(2, 4);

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

  // 담수·신규 조경 테마별 어울리는 군영/포인트 조합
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
 */
export function generateRandomAquascapeScene(
  options: RandomSceneOptions
): GeneratedRandomScene {
  let aquascapeTheme = options.currentTheme;

  if (options.shuffleTheme) {
    const excluded = new Set<AquascapeTheme>(options.excludedThemes ?? []);
    const enabled = ALL_THEMES.filter((t) => !excluded.has(t));
    if (enabled.length === 0) {
      aquascapeTheme = options.currentTheme;
    } else if (enabled.length === 1) {
      aquascapeTheme = enabled[0];
    } else {
      const candidates = enabled.filter((t) => t !== options.currentTheme);
      aquascapeTheme = pickRandom(candidates.length > 0 ? candidates : enabled);
    }
  }

  if (options.shuffleCreatures) {
    const { fishCounts, cleanerCounts } = buildRandomCountsForTheme(aquascapeTheme);
    return { aquascapeTheme, fishCounts, cleanerCounts };
  }

  return {
    aquascapeTheme,
    fishCounts: { ...options.currentFishCounts },
    cleanerCounts: { ...options.currentCleanerCounts },
  };
}
