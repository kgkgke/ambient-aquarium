import {
  angleDiff,
  clamp,
  createSeededRng,
  distance,
  lerp,
  normalizeAngle,
} from './math';
import {
  getSubstrateY,
  remapCoordinateX,
  remapWaterCoordinateY,
} from './layoutSystem';
import {
  AIR_BREATHERS,
  findHomePlant,
  findPerchPlant,
  GAITS,
  getHomePoint,
  getPerchPoint,
  HOME_RADIUS,
  HOVER_DART,
  initialBreathTimer,
  isSurfaceFloater,
  TERRITORY_RADIUS,
} from './speciesHabits';
import type { FluidSystem } from './fluidSystem';
import type { FoodSystem } from './foodSystem';
import type {
  FishCounts,
  FishDensity,
  FishEntity,
  FishPersonality,
  FishSpecies,
  RootedPlant,
  SpineSegment,
  WorldBounds,
} from '../types/aquarium';

export function isJellyfishSpecies(species: FishSpecies): boolean {
  return (
    species === 'jellyfishLong' ||
    species === 'jellyfishChubby' ||
    species === 'jellyfishMoon'
  );
}

interface SpeciesSpec {
  segmentCount: number;
  length: number;
  bodyHeight: number;
  baseSpeed: number;
  minSpeed: number;
  maxSpeed: number;
  turnSpeed: number;
  depthMin: number;
  depthMax: number;
  curiousChance: number;
  schoolRadius: number;
  separationRadius: number;
  alignWeight: number;
  cohesionWeight: number;
  separationWeight: number;
}

const SPECIES_SPECS: Record<FishSpecies, SpeciesSpec> = {
  neonTetra: {
    segmentCount: 5,
    length: 29,
    bodyHeight: 7.5,
    baseSpeed: 54,
    minSpeed: 34,
    maxSpeed: 105,
    turnSpeed: 3.4,
    depthMin: 0.3,
    depthMax: 0.72,
    curiousChance: 0.28,
    schoolRadius: 125,
    separationRadius: 28,
    alignWeight: 1.5,
    cohesionWeight: 1.15,
    separationWeight: 1.9,
  },
  guppy: {
    segmentCount: 6,
    length: 39,
    bodyHeight: 9.5,
    baseSpeed: 45,
    minSpeed: 26,
    maxSpeed: 88,
    turnSpeed: 2.9,
    depthMin: 0.14,
    depthMax: 0.56,
    curiousChance: 0.76,
    schoolRadius: 110,
    separationRadius: 34,
    alignWeight: 0.75,
    cohesionWeight: 0.65,
    separationWeight: 1.6,
  },
  angelfish: {
    segmentCount: 6,
    length: 62,
    bodyHeight: 26,
    baseSpeed: 30,
    minSpeed: 16,
    maxSpeed: 64,
    turnSpeed: 2.0,
    depthMin: 0.22,
    depthMax: 0.72,
    curiousChance: 0.52,
    schoolRadius: 150,
    separationRadius: 56,
    alignWeight: 0.45,
    cohesionWeight: 0.38,
    separationWeight: 1.75,
  },
  betta: {
    segmentCount: 8,
    length: 56,
    bodyHeight: 14,
    baseSpeed: 26,
    minSpeed: 13,
    maxSpeed: 56,
    turnSpeed: 2.2,
    depthMin: 0.15,
    depthMax: 0.64,
    curiousChance: 0.82,
    schoolRadius: 140,
    separationRadius: 110,
    alignWeight: 0.0,
    cohesionWeight: 0.0,
    separationWeight: 2.4,
  },
  hastatus: {
    segmentCount: 5,
    length: 25,
    bodyHeight: 9,
    baseSpeed: 40,
    minSpeed: 18,
    maxSpeed: 82,
    turnSpeed: 3.3,
    depthMin: 0.44,
    depthMax: 0.85,
    curiousChance: 0.68,
    schoolRadius: 120,
    separationRadius: 26,
    alignWeight: 1.55,
    cohesionWeight: 1.25,
    separationWeight: 1.85,
  },
  zebraDanio: {
    segmentCount: 5,
    length: 30,
    bodyHeight: 8.5,
    baseSpeed: 60,
    minSpeed: 36,
    maxSpeed: 116,
    turnSpeed: 3.6,
    depthMin: 0.12,
    depthMax: 0.48,
    curiousChance: 0.45,
    schoolRadius: 130,
    separationRadius: 26,
    alignWeight: 1.7,
    cohesionWeight: 1.3,
    separationWeight: 1.9,
  },
  redPlaty: {
    segmentCount: 5,
    length: 34,
    bodyHeight: 14,
    baseSpeed: 38,
    minSpeed: 20,
    maxSpeed: 76,
    turnSpeed: 2.9,
    depthMin: 0.22,
    depthMax: 0.68,
    curiousChance: 0.8,
    schoolRadius: 120,
    separationRadius: 34,
    alignWeight: 0.85,
    cohesionWeight: 0.7,
    separationWeight: 1.75,
  },
  rasbora: {
    segmentCount: 5,
    length: 28,
    bodyHeight: 8.5,
    baseSpeed: 52,
    minSpeed: 32,
    maxSpeed: 100,
    turnSpeed: 3.4,
    depthMin: 0.24,
    depthMax: 0.64,
    curiousChance: 0.35,
    schoolRadius: 125,
    separationRadius: 27,
    alignWeight: 1.55,
    cohesionWeight: 1.2,
    separationWeight: 1.9,
  },
  rummyNose: {
    segmentCount: 5,
    length: 32,
    bodyHeight: 8.5,
    baseSpeed: 58,
    minSpeed: 36,
    maxSpeed: 112,
    turnSpeed: 3.5,
    depthMin: 0.32,
    depthMax: 0.74,
    curiousChance: 0.3,
    schoolRadius: 130,
    separationRadius: 26,
    alignWeight: 1.75,
    cohesionWeight: 1.35,
    separationWeight: 1.95,
  },
  rainbowfish: {
    segmentCount: 6,
    length: 44,
    bodyHeight: 13.5,
    baseSpeed: 48,
    minSpeed: 28,
    maxSpeed: 94,
    turnSpeed: 2.8,
    depthMin: 0.18,
    depthMax: 0.62,
    curiousChance: 0.58,
    schoolRadius: 125,
    separationRadius: 38,
    alignWeight: 1.1,
    cohesionWeight: 0.85,
    separationWeight: 1.75,
  },
  goldfish: {
    segmentCount: 6,
    length: 52,
    bodyHeight: 24,
    baseSpeed: 30,
    minSpeed: 16,
    maxSpeed: 62,
    turnSpeed: 2.2,
    depthMin: 0.18,
    depthMax: 0.68,
    curiousChance: 0.85,
    schoolRadius: 120,
    separationRadius: 44,
    alignWeight: 0.55,
    cohesionWeight: 0.5,
    separationWeight: 1.75,
  },
  koi: {
    segmentCount: 7,
    length: 72,
    bodyHeight: 19,
    baseSpeed: 28,
    minSpeed: 14,
    maxSpeed: 58,
    turnSpeed: 1.75,
    depthMin: 0.16,
    depthMax: 0.66,
    curiousChance: 0.78,
    schoolRadius: 145,
    separationRadius: 56,
    alignWeight: 0.5,
    cohesionWeight: 0.45,
    separationWeight: 1.9,
  },
  pearlGourami: {
    segmentCount: 6,
    length: 48,
    bodyHeight: 17,
    baseSpeed: 34,
    minSpeed: 18,
    maxSpeed: 72,
    turnSpeed: 2.4,
    depthMin: 0.16,
    depthMax: 0.58,
    curiousChance: 0.68,
    schoolRadius: 125,
    separationRadius: 42,
    alignWeight: 0.6,
    cohesionWeight: 0.55,
    separationWeight: 1.75,
  },
  ramirezi: {
    segmentCount: 6,
    length: 36,
    bodyHeight: 16,
    baseSpeed: 40,
    minSpeed: 20,
    maxSpeed: 82,
    turnSpeed: 2.9,
    depthMin: 0.34,
    depthMax: 0.78,
    curiousChance: 0.74,
    schoolRadius: 115,
    separationRadius: 36,
    alignWeight: 0.2,
    cohesionWeight: 0.1,
    separationWeight: 1.75,
  },
  clownfish: {
    segmentCount: 6,
    length: 40,
    bodyHeight: 15,
    baseSpeed: 38,
    minSpeed: 20,
    maxSpeed: 76,
    turnSpeed: 2.8,
    depthMin: 0.38,
    depthMax: 0.82,
    curiousChance: 0.82,
    schoolRadius: 105,
    separationRadius: 36,
    alignWeight: 0.8,
    cohesionWeight: 0.9,
    separationWeight: 1.7,
  },
  blueTang: {
    segmentCount: 6,
    length: 56,
    bodyHeight: 24,
    baseSpeed: 46,
    minSpeed: 24,
    maxSpeed: 92,
    turnSpeed: 2.5,
    depthMin: 0.2,
    depthMax: 0.7,
    curiousChance: 0.66,
    schoolRadius: 130,
    separationRadius: 48,
    alignWeight: 0.2,
    cohesionWeight: 0.1,
    separationWeight: 1.8,
  },
  yellowTang: {
    segmentCount: 6,
    length: 50,
    bodyHeight: 26,
    baseSpeed: 42,
    minSpeed: 22,
    maxSpeed: 84,
    turnSpeed: 2.6,
    depthMin: 0.22,
    depthMax: 0.72,
    curiousChance: 0.62,
    schoolRadius: 125,
    separationRadius: 46,
    alignWeight: 0.15,
    cohesionWeight: 0.05,
    separationWeight: 1.8,
  },
  butterflyfish: {
    segmentCount: 6,
    length: 48,
    bodyHeight: 24,
    baseSpeed: 36,
    minSpeed: 18,
    maxSpeed: 74,
    turnSpeed: 2.4,
    depthMin: 0.24,
    depthMax: 0.72,
    curiousChance: 0.54,
    schoolRadius: 120,
    separationRadius: 44,
    alignWeight: 0.65,
    cohesionWeight: 0.55,
    separationWeight: 1.75,
  },
  moorishIdol: {
    segmentCount: 6,
    length: 54,
    bodyHeight: 30,
    baseSpeed: 36,
    minSpeed: 18,
    maxSpeed: 74,
    turnSpeed: 2.2,
    depthMin: 0.2,
    depthMax: 0.7,
    curiousChance: 0.6,
    schoolRadius: 135,
    separationRadius: 50,
    alignWeight: 0.6,
    cohesionWeight: 0.5,
    separationWeight: 1.8,
  },
  mandarinFish: {
    segmentCount: 6,
    length: 42,
    bodyHeight: 13,
    baseSpeed: 24,
    minSpeed: 10,
    maxSpeed: 54,
    turnSpeed: 2.3,
    depthMin: 0.46,
    depthMax: 0.86,
    curiousChance: 0.64,
    schoolRadius: 115,
    separationRadius: 42,
    alignWeight: 0.2,
    cohesionWeight: 0.1,
    separationWeight: 1.8,
  },
  miniTurtle: {
    segmentCount: 5,
    length: 46,
    bodyHeight: 24,
    baseSpeed: 24,
    minSpeed: 12,
    maxSpeed: 48,
    turnSpeed: 1.65,
    depthMin: 0.22,
    depthMax: 0.78,
    curiousChance: 0.78,
    schoolRadius: 110,
    separationRadius: 56,
    alignWeight: 0.2,
    cohesionWeight: 0.15,
    separationWeight: 2.0,
  },
  jellyfishLong: {
    segmentCount: 8,
    length: 34,
    bodyHeight: 28,
    baseSpeed: 18,
    minSpeed: 6,
    maxSpeed: 34,
    turnSpeed: 1.05,
    depthMin: 0.14,
    depthMax: 0.64,
    curiousChance: 0.15,
    schoolRadius: 0,
    separationRadius: 68,
    alignWeight: 0,
    cohesionWeight: 0,
    separationWeight: 1.5,
  },
  jellyfishChubby: {
    segmentCount: 5,
    length: 30,
    bodyHeight: 26,
    baseSpeed: 21,
    minSpeed: 7,
    maxSpeed: 38,
    turnSpeed: 1.35,
    depthMin: 0.16,
    depthMax: 0.7,
    curiousChance: 0.2,
    schoolRadius: 0,
    separationRadius: 56,
    alignWeight: 0,
    cohesionWeight: 0,
    separationWeight: 1.45,
  },
  jellyfishMoon: {
    segmentCount: 5,
    length: 36,
    bodyHeight: 24,
    baseSpeed: 16,
    minSpeed: 5,
    maxSpeed: 30,
    turnSpeed: 1.15,
    depthMin: 0.12,
    depthMax: 0.68,
    curiousChance: 0.15,
    schoolRadius: 0,
    separationRadius: 62,
    alignWeight: 0,
    cohesionWeight: 0,
    separationWeight: 1.45,
  },
  seahorse: {
    segmentCount: 5,
    length: 34,
    bodyHeight: 15,
    baseSpeed: 19,
    minSpeed: 8,
    maxSpeed: 36,
    turnSpeed: 1.7,
    depthMin: 0.3,
    depthMax: 0.8,
    curiousChance: 0.72,
    schoolRadius: 110,
    separationRadius: 42,
    alignWeight: 0.2,
    cohesionWeight: 0.35,
    separationWeight: 1.7,
  },
  springButterfly: {
    segmentCount: 5,
    length: 34,
    bodyHeight: 24,
    baseSpeed: 32,
    minSpeed: 14,
    maxSpeed: 64,
    turnSpeed: 2.3,
    depthMin: 0.14,
    depthMax: 0.62,
    curiousChance: 0.72,
    schoolRadius: 120,
    separationRadius: 44,
    alignWeight: 0.35,
    cohesionWeight: 0.35,
    separationWeight: 1.75,
  },
  blossomSprite: {
    segmentCount: 6,
    length: 38,
    bodyHeight: 17,
    baseSpeed: 40,
    minSpeed: 20,
    maxSpeed: 80,
    turnSpeed: 2.8,
    depthMin: 0.2,
    depthMax: 0.7,
    curiousChance: 0.65,
    schoolRadius: 130,
    separationRadius: 36,
    alignWeight: 1.15,
    cohesionWeight: 0.9,
    separationWeight: 1.8,
  },
  honeyBee: {
    segmentCount: 5,
    length: 26,
    bodyHeight: 16,
    baseSpeed: 42,
    minSpeed: 20,
    maxSpeed: 82,
    turnSpeed: 3.1,
    depthMin: 0.14,
    depthMax: 0.58,
    curiousChance: 0.8,
    schoolRadius: 115,
    separationRadius: 36,
    alignWeight: 0.65,
    cohesionWeight: 0.6,
    separationWeight: 1.8,
  },
  summerDuck: {
    segmentCount: 5,
    length: 44,
    bodyHeight: 32,
    baseSpeed: 22,
    minSpeed: 10,
    maxSpeed: 48,
    turnSpeed: 1.8,
    depthMin: 0,
    depthMax: 0.04,
    curiousChance: 0.78,
    schoolRadius: 130,
    separationRadius: 56,
    alignWeight: 0.45,
    cohesionWeight: 0.4,
    separationWeight: 1.9,
  },
  vacationDolphin: {
    segmentCount: 7,
    length: 76,
    bodyHeight: 26,
    baseSpeed: 48,
    minSpeed: 24,
    maxSpeed: 96,
    turnSpeed: 2.1,
    depthMin: 0.18,
    depthMax: 0.68,
    curiousChance: 0.88,
    schoolRadius: 165,
    separationRadius: 72,
    alignWeight: 0.9,
    cohesionWeight: 0.7,
    separationWeight: 1.95,
  },
  tropicalRay: {
    segmentCount: 6,
    length: 72,
    bodyHeight: 34,
    baseSpeed: 34,
    minSpeed: 16,
    maxSpeed: 68,
    turnSpeed: 1.6,
    depthMin: 0.34,
    depthMax: 0.82,
    curiousChance: 0.48,
    schoolRadius: 160,
    separationRadius: 76,
    alignWeight: 0.5,
    cohesionWeight: 0.35,
    separationWeight: 2.0,
  },
  mapleFish: {
    segmentCount: 6,
    length: 42,
    bodyHeight: 20,
    baseSpeed: 36,
    minSpeed: 18,
    maxSpeed: 74,
    turnSpeed: 2.6,
    depthMin: 0.22,
    depthMax: 0.74,
    curiousChance: 0.58,
    schoolRadius: 130,
    separationRadius: 42,
    alignWeight: 0.95,
    cohesionWeight: 0.75,
    separationWeight: 1.8,
  },
  halloweenGhost: {
    segmentCount: 5,
    length: 42,
    bodyHeight: 32,
    baseSpeed: 24,
    minSpeed: 10,
    maxSpeed: 54,
    turnSpeed: 2.0,
    depthMin: 0.16,
    depthMax: 0.72,
    curiousChance: 0.7,
    schoolRadius: 140,
    separationRadius: 56,
    alignWeight: 0.4,
    cohesionWeight: 0.45,
    separationWeight: 1.9,
  },
  pumpkinLantern: {
    segmentCount: 5,
    length: 40,
    bodyHeight: 34,
    baseSpeed: 20,
    minSpeed: 9,
    maxSpeed: 44,
    turnSpeed: 1.75,
    depthMin: 0.28,
    depthMax: 0.78,
    curiousChance: 0.6,
    schoolRadius: 135,
    separationRadius: 58,
    alignWeight: 0.3,
    cohesionWeight: 0.3,
    separationWeight: 1.9,
  },
  santaSleigh: {
    segmentCount: 6,
    length: 84,
    bodyHeight: 42,
    baseSpeed: 30,
    minSpeed: 16,
    maxSpeed: 62,
    turnSpeed: 1.45,
    depthMin: 0.14,
    depthMax: 0.48,
    curiousChance: 0.85,
    schoolRadius: 180,
    separationRadius: 96,
    alignWeight: 0.25,
    cohesionWeight: 0.2,
    separationWeight: 2.1,
  },
  reindeer: {
    segmentCount: 6,
    length: 54,
    bodyHeight: 32,
    baseSpeed: 38,
    minSpeed: 18,
    maxSpeed: 76,
    turnSpeed: 2.0,
    depthMin: 0.16,
    depthMax: 0.62,
    curiousChance: 0.74,
    schoolRadius: 145,
    separationRadius: 62,
    alignWeight: 1.1,
    cohesionWeight: 0.85,
    separationWeight: 1.95,
  },
  snowmanBuddy: {
    segmentCount: 5,
    length: 38,
    bodyHeight: 38,
    baseSpeed: 18,
    minSpeed: 8,
    maxSpeed: 40,
    turnSpeed: 1.6,
    depthMin: 0.42,
    depthMax: 0.84,
    curiousChance: 0.82,
    schoolRadius: 130,
    separationRadius: 56,
    alignWeight: 0.3,
    cohesionWeight: 0.35,
    separationWeight: 1.95,
  },
  springLadybug: {
    segmentCount: 5,
    length: 26,
    bodyHeight: 20,
    baseSpeed: 32,
    minSpeed: 16,
    maxSpeed: 64,
    turnSpeed: 3.0,
    depthMin: 0.12,
    depthMax: 0.52,
    curiousChance: 0.78,
    schoolRadius: 120,
    separationRadius: 42,
    alignWeight: 0.45,
    cohesionWeight: 0.4,
    separationWeight: 1.85,
  },
  tulipFairy: {
    segmentCount: 5,
    length: 34,
    bodyHeight: 34,
    baseSpeed: 22,
    minSpeed: 10,
    maxSpeed: 46,
    turnSpeed: 2.0,
    depthMin: 0.16,
    depthMax: 0.62,
    curiousChance: 0.8,
    schoolRadius: 130,
    separationRadius: 48,
    alignWeight: 0.45,
    cohesionWeight: 0.45,
    separationWeight: 1.9,
  },
  beachStarfish: {
    segmentCount: 5,
    length: 36,
    bodyHeight: 36,
    baseSpeed: 18,
    minSpeed: 8,
    maxSpeed: 38,
    turnSpeed: 1.7,
    depthMin: 0.62,
    depthMax: 0.88,
    curiousChance: 0.84,
    schoolRadius: 120,
    separationRadius: 50,
    alignWeight: 0.35,
    cohesionWeight: 0.35,
    separationWeight: 1.95,
  },
  snorkelWhale: {
    segmentCount: 7,
    length: 56,
    bodyHeight: 34,
    baseSpeed: 30,
    minSpeed: 14,
    maxSpeed: 62,
    turnSpeed: 1.7,
    depthMin: 0.16,
    depthMax: 0.56,
    curiousChance: 0.85,
    schoolRadius: 155,
    separationRadius: 68,
    alignWeight: 0.75,
    cohesionWeight: 0.65,
    separationWeight: 2.1,
  },
  halloweenBat: {
    segmentCount: 5,
    length: 40,
    bodyHeight: 24,
    baseSpeed: 40,
    minSpeed: 20,
    maxSpeed: 80,
    turnSpeed: 3.1,
    depthMin: 0.12,
    depthMax: 0.54,
    curiousChance: 0.72,
    schoolRadius: 135,
    separationRadius: 46,
    alignWeight: 0.9,
    cohesionWeight: 0.7,
    separationWeight: 1.85,
  },
  autumnSquirrel: {
    segmentCount: 5,
    length: 42,
    bodyHeight: 30,
    baseSpeed: 28,
    minSpeed: 13,
    maxSpeed: 58,
    turnSpeed: 2.3,
    depthMin: 0.3,
    depthMax: 0.78,
    curiousChance: 0.84,
    schoolRadius: 125,
    separationRadius: 50,
    alignWeight: 0.55,
    cohesionWeight: 0.5,
    separationWeight: 1.9,
  },
  gingerbreadMan: {
    segmentCount: 5,
    length: 34,
    bodyHeight: 36,
    baseSpeed: 22,
    minSpeed: 10,
    maxSpeed: 46,
    turnSpeed: 1.9,
    depthMin: 0.24,
    depthMax: 0.74,
    curiousChance: 0.85,
    schoolRadius: 125,
    separationRadius: 48,
    alignWeight: 0.4,
    cohesionWeight: 0.4,
    separationWeight: 1.9,
  },
  christmasPenguin: {
    segmentCount: 5,
    length: 38,
    bodyHeight: 32,
    baseSpeed: 30,
    minSpeed: 14,
    maxSpeed: 64,
    turnSpeed: 2.2,
    depthMin: 0.2,
    depthMax: 0.72,
    curiousChance: 0.86,
    schoolRadius: 140,
    separationRadius: 50,
    alignWeight: 0.85,
    cohesionWeight: 0.75,
    separationWeight: 1.85,
  },
};

export const DEFAULT_FISH_COUNTS: FishCounts = {
  neonTetra: 10,
  guppy: 5,
  angelfish: 3,
  betta: 2,
  hastatus: 5,
  zebraDanio: 6,
  redPlaty: 4,
  rasbora: 5,
  rummyNose: 5,
  rainbowfish: 3,
  goldfish: 2,
  koi: 2,
  pearlGourami: 2,
  ramirezi: 2,
  clownfish: 3,
  blueTang: 2,
  yellowTang: 2,
  butterflyfish: 2,
  moorishIdol: 2,
  mandarinFish: 2,
  miniTurtle: 2,
  jellyfishLong: 2,
  jellyfishChubby: 2,
  jellyfishMoon: 2,
  seahorse: 2,
  springButterfly: 3,
  blossomSprite: 4,
  honeyBee: 2,
  springLadybug: 2,
  tulipFairy: 2,
  summerDuck: 2,
  vacationDolphin: 2,
  tropicalRay: 1,
  beachStarfish: 2,
  snorkelWhale: 1,
  mapleFish: 4,
  halloweenGhost: 2,
  pumpkinLantern: 2,
  halloweenBat: 3,
  autumnSquirrel: 2,
  santaSleigh: 1,
  reindeer: 3,
  snowmanBuddy: 2,
  gingerbreadMan: 2,
  christmasPenguin: 2,
};

export const FISH_MAX_COUNTS: FishCounts = {
  neonTetra: 63,
  guppy: 36,
  angelfish: 27,
  betta: 18,
  hastatus: 36,
  zebraDanio: 30,
  redPlaty: 24,
  rasbora: 24,
  rummyNose: 24,
  rainbowfish: 12,
  goldfish: 12,
  koi: 9,
  pearlGourami: 12,
  ramirezi: 15,
  clownfish: 12,
  blueTang: 9,
  yellowTang: 9,
  butterflyfish: 9,
  moorishIdol: 9,
  mandarinFish: 10,
  miniTurtle: 6,
  jellyfishLong: 10,
  jellyfishChubby: 12,
  jellyfishMoon: 12,
  seahorse: 12,
  springButterfly: 12,
  blossomSprite: 12,
  honeyBee: 10,
  springLadybug: 10,
  tulipFairy: 8,
  summerDuck: 8,
  vacationDolphin: 6,
  tropicalRay: 6,
  beachStarfish: 8,
  snorkelWhale: 6,
  mapleFish: 12,
  halloweenGhost: 8,
  pumpkinLantern: 8,
  halloweenBat: 10,
  autumnSquirrel: 8,
  santaSleigh: 4,
  reindeer: 8,
  snowmanBuddy: 8,
  gingerbreadMan: 8,
  christmasPenguin: 8,
};

export const DENSITY_FISH_PRESETS: Record<FishDensity, FishCounts> = {
  low: {
    neonTetra: 5,
    guppy: 3,
    angelfish: 2,
    betta: 1,
    hastatus: 2,
    zebraDanio: 3,
    redPlaty: 2,
    rasbora: 2,
    rummyNose: 2,
    rainbowfish: 2,
    goldfish: 1,
    koi: 1,
    pearlGourami: 1,
    ramirezi: 1,
    clownfish: 2,
    blueTang: 1,
    yellowTang: 1,
    butterflyfish: 1,
    moorishIdol: 1,
    mandarinFish: 1,
    miniTurtle: 1,
    jellyfishLong: 1,
    jellyfishChubby: 1,
    jellyfishMoon: 1,
    seahorse: 1,
    springButterfly: 1,
    blossomSprite: 2,
    honeyBee: 1,
    springLadybug: 1,
    tulipFairy: 1,
    summerDuck: 1,
    vacationDolphin: 1,
    tropicalRay: 1,
    beachStarfish: 1,
    snorkelWhale: 1,
    mapleFish: 2,
    halloweenGhost: 1,
    pumpkinLantern: 1,
    halloweenBat: 1,
    autumnSquirrel: 1,
    santaSleigh: 1,
    reindeer: 2,
    snowmanBuddy: 1,
    gingerbreadMan: 1,
    christmasPenguin: 1,
  },
  normal: { ...DEFAULT_FISH_COUNTS },
  high: {
    neonTetra: 16,
    guppy: 8,
    angelfish: 6,
    betta: 4,
    hastatus: 8,
    zebraDanio: 10,
    redPlaty: 7,
    rasbora: 8,
    rummyNose: 8,
    rainbowfish: 5,
    goldfish: 4,
    koi: 3,
    pearlGourami: 4,
    ramirezi: 4,
    clownfish: 5,
    blueTang: 4,
    yellowTang: 4,
    butterflyfish: 4,
    moorishIdol: 4,
    mandarinFish: 4,
    miniTurtle: 3,
    jellyfishLong: 3,
    jellyfishChubby: 3,
    jellyfishMoon: 3,
    seahorse: 4,
    springButterfly: 5,
    blossomSprite: 6,
    honeyBee: 4,
    springLadybug: 4,
    tulipFairy: 4,
    summerDuck: 4,
    vacationDolphin: 3,
    tropicalRay: 3,
    beachStarfish: 4,
    snorkelWhale: 3,
    mapleFish: 6,
    halloweenGhost: 4,
    pumpkinLantern: 4,
    halloweenBat: 5,
    autumnSquirrel: 4,
    santaSleigh: 2,
    reindeer: 5,
    snowmanBuddy: 4,
    gingerbreadMan: 4,
    christmasPenguin: 4,
  },
};

const GUPPY_PALETTES = [
  { primary: '#e99660', secondary: '#2f6f83', fin: '#f5b064' },
  { primary: '#56c4cc', secondary: '#1c4f6e', fin: '#7be0d6' },
  { primary: '#ea757f', secondary: '#345874', fin: '#f7a59e' },
];

const ANGEL_PALETTES = [
  { primary: '#d9e3e6', secondary: '#26343e', fin: '#b4c5cc' },
  { primary: '#e6d3a7', secondary: '#4d4132', fin: '#ccb684' },
];

const BETTA_PALETTES = [
  { primary: '#2d7298', secondary: '#16354d', fin: '#4fa9c9' },
  { primary: '#c85a62', secondary: '#4e1f2d', fin: '#e87e7a' },
];

const ZEBRA_DANIO_PALETTES = [
  { primary: '#d8dfe6', secondary: '#1c3b6e', fin: '#e8d898' },
  { primary: '#e4d6a8', secondary: '#243c64', fin: '#f2c872' },
];

const RED_PLATY_PALETTES = [
  { primary: '#ef442c', secondary: '#ffb038', fin: '#ff7648' },
  { primary: '#f67828', secondary: '#1a1e26', fin: '#ffaa48' },
  { primary: '#d82848', secondary: '#ff96a8', fin: '#f45c72' },
];

const MANDARIN_PALETTES = [
  { primary: '#1e68f0', secondary: '#ff7820', fin: '#32e6d8' },
  { primary: '#2458d8', secondary: '#ff4838', fin: '#52f0c8' },
];

const RAINBOW_PALETTES = [
  { primary: '#3b83c6', secondary: '#f08f3c', fin: '#f6b352' },
  { primary: '#e85d4c', secondary: '#76c5d4', fin: '#f2826e' },
];

const BUTTERFLY_PALETTES = [
  { primary: '#f8f0df', secondary: '#eab338', fin: '#f2c54a' },
  { primary: '#f5db56', secondary: '#26303c', fin: '#fae678' },
];

const GOLDFISH_PALETTES = [
  { primary: '#f25c24', secondary: '#ffaa3b', fin: '#ffb86c' },
  { primary: '#f6f2eb', secondary: '#e63928', fin: '#f8d8cc' },
  { primary: '#f6b828', secondary: '#ffe478', fin: '#ffd978' },
];

const KOI_PALETTES = [
  { primary: '#f7f4ec', secondary: '#e33b24', fin: '#eef2f5' },
  { primary: '#f6f4ee', secondary: '#e33b24', fin: '#dde6ec' },
  { primary: '#f4bd2a', secondary: '#fff096', fin: '#ffe484' },
];

const PEARL_GOURAMI_PALETTES = [
  { primary: '#b8ccd8', secondary: '#ee7838', fin: '#cadde8' },
  { primary: '#b7b9d6', secondary: '#e86e4c', fin: '#d0d2eb' },
];

const RAMIREZI_PALETTES = [
  { primary: '#f2c64b', secondary: '#38c8f2', fin: '#f48f78' },
  { primary: '#42ccf5', secondary: '#f0c44a', fin: '#78e2ff' },
];

const JELLY_LONG_PALETTES = [
  { primary: '#f4eee6', secondary: '#b87a38', fin: '#ffe8d6' },
  { primary: '#f7e6f5', secondary: '#d86ca8', fin: '#ffd9f2' },
  { primary: '#e4f7ff', secondary: '#5aa8e8', fin: '#c9f0ff' },
];

const JELLY_CHUBBY_PALETTES = [
  { primary: '#1e8cff', secondary: '#a8f0ff', fin: '#5ec8ff' },
  { primary: '#22cbbd', secondary: '#d2fff8', fin: '#6cebe0' },
  { primary: '#8a7aff', secondary: '#f0dcff', fin: '#b6a8ff' },
];

const JELLY_MOON_PALETTES = [
  { primary: '#c8e4ff', secondary: '#e288f5', fin: '#f2d9ff' },
  { primary: '#dceeff', secondary: '#ff94c4', fin: '#ffe0f0' },
  { primary: '#ccf6ff', secondary: '#96ccff', fin: '#e6f9ff' },
];

const SEAHORSE_PALETTES = [
  { primary: '#efae3c', secondary: '#ffe69e', fin: '#ffd166' },
  { primary: '#ee7868', secondary: '#ffd5c9', fin: '#ffa593' },
  { primary: '#66c0b2', secondary: '#d8faf2', fin: '#9be4d7' },
];

const BUTTERFLY_SEASONAL_PALETTES = [
  { primary: '#ff8a28', secondary: '#fff2d8', fin: '#f45e1c' },
  { primary: '#ffe048', secondary: '#2c221c', fin: '#ffc028' },
  { primary: '#58b8ff', secondary: '#ff8ac8', fin: '#92d8ff' },
];

const BLOSSOM_SPRITE_PALETTES = [
  { primary: '#ffb8d2', secondary: '#fff2f7', fin: '#ff88b4' },
  { primary: '#ffd2e4', secondary: '#ffffff', fin: '#ffa4c8' },
];

const SUMMER_DUCK_PALETTES = [
  { primary: '#ffdc32', secondary: '#ff5e8a', fin: '#ffffff' },
  { primary: '#fff6e4', secondary: '#28c2ea', fin: '#ffe254' },
];

const DOLPHIN_PALETTES = [
  { primary: '#64b8ec', secondary: '#e4f4fc', fin: '#ff6e98' },
  { primary: '#4ec6cc', secondary: '#e8fcfc', fin: '#ffd64c' },
];

const RAY_PALETTES = [
  { primary: '#1e5078', secondary: '#d8eef8', fin: '#64e6e0' },
  { primary: '#2d3a68', secondary: '#e4e8f8', fin: '#ffd248' },
];

const MAPLE_FISH_PALETTES = [
  { primary: '#e24c28', secondary: '#ffc454', fin: '#ff7b28' },
  { primary: '#cc2e24', secondary: '#f88c38', fin: '#ffb638' },
];

const GHOST_PALETTES = [
  { primary: '#eef4ff', secondary: '#ffffff', fin: 'rgba(196, 178, 255, 0.72)' },
  { primary: '#f4ebff', secondary: '#ffffff', fin: 'rgba(176, 224, 255, 0.72)' },
];

const LADYBUG_PALETTES = [
  { primary: '#eb2f38', secondary: '#1e1a22', fin: '#fff5f7' },
  { primary: '#f69a24', secondary: '#221a18', fin: '#fff8e8' },
];

const TULIP_FAIRY_PALETTES = [
  { primary: '#ff6e9c', secondary: '#ffd6e6', fin: '#78d67c' },
  { primary: '#ffd64a', secondary: '#fff4b8', fin: '#6ed072' },
  { primary: '#b888ff', secondary: '#ece0ff', fin: '#74d482' },
];

const STARFISH_PALETTES = [
  { primary: '#ff6e48', secondary: '#ffd278', fin: '#1e2a3a' },
  { primary: '#ff68a8', secondary: '#ffe48c', fin: '#222438' },
  { primary: '#ffb830', secondary: '#fff098', fin: '#1c2d42' },
];

const WHALE_PALETTES = [
  { primary: '#3e9ae8', secondary: '#e6f5ff', fin: '#ff6e88' },
  { primary: '#547ee8', secondary: '#ecf2ff', fin: '#ffd248' },
];

const BAT_PALETTES = [
  { primary: '#3c2254', secondary: '#7c46a8', fin: '#ffb838' },
  { primary: '#282438', secondary: '#5a4288', fin: '#ff9632' },
];

const SQUIRREL_PALETTES = [
  { primary: '#c86428', secondary: '#f6dfc0', fin: '#8b4c1e' },
  { primary: '#a84e24', secondary: '#f2d4b0', fin: '#6e3a16' },
];

const GINGERBREAD_PALETTES = [
  { primary: '#c47434', secondary: '#ffffff', fin: '#e83444' },
  { primary: '#d28642', secondary: '#fff8ee', fin: '#28a86a' },
];

const PENGUIN_PALETTES = [
  { primary: '#202c3c', secondary: '#f6fbff', fin: '#e63444' },
  { primary: '#2d445c', secondary: '#f6fbff', fin: '#26a468' },
];

const SPATIAL_CELL_SIZE = 155;
const MEAL_WINDOW_SEC = 120;
const MAX_MEALS_PER_WINDOW = 3;

/**
 * 관상어 19종, 해파리 3종, 해마 및 미니 거북이의 물리·군영·유영 패턴을 담당한다.
 */
export class FishSystem {
  public readonly fishes: FishEntity[] = [];
  public creatureScale = 1.0;

  private nextId = 1;
  private variantCursor = 0;
  private readonly spatialCells: FishEntity[][] = [];
  private readonly rng = createSeededRng(
    (((Date.now() & 0x7fffffff) ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0) || 73319
  );

  public init(
    bounds: WorldBounds,
    countsOrDensity: FishCounts | FishDensity = DEFAULT_FISH_COUNTS
  ): void {
    this.fishes.length = 0;
    const targets =
      typeof countsOrDensity === 'string'
        ? DENSITY_FISH_PRESETS[countsOrDensity]
        : countsOrDensity;

    (Object.keys(DEFAULT_FISH_COUNTS) as FishSpecies[]).forEach((species) => {
      const count = clamp(
        Math.round(targets[species] ?? 0),
        0,
        FISH_MAX_COUNTS[species]
      );
      for (let i = 0; i < count; i++) {
        this.fishes.push(this.createFish(species, bounds, false));
      }
    });
  }

  /**
   * 물고기 밀도 프리셋 변경 시 기존 물고기를 리셋하지 않고 자연스럽게 추가/퇴장시킨다.
   */
  public applyDensity(density: FishDensity, bounds: WorldBounds): void {
    this.applyCounts(DENSITY_FISH_PRESETS[density], bounds);
  }

  /**
   * 생물 크기 배율 슬라이더 변경 시 기존 개체 크기를 즉시 비례 조정한다.
   */
  public setCreatureScale(scale: number): void {
    const clamped = clamp(scale, 0.4, 2.5);
    this.creatureScale = clamped;
    for (const fish of this.fishes) {
      fish.length = fish.baseLength * clamped;
      fish.bodyHeight = fish.baseBodyHeight * clamped;
      fish.segmentSpacing = fish.baseSegmentSpacing * clamped;
    }
  }

  private pruneExpiredMeals(mealTimes: number[], time: number): void {
    while (mealTimes.length > 0 && time - mealTimes[0] >= MEAL_WINDOW_SEC) {
      mealTimes.shift();
    }
  }

  private canEatNow(mealTimes: number[], time: number): boolean {
    this.pruneExpiredMeals(mealTimes, time);
    return mealTimes.length < MAX_MEALS_PER_WINDOW;
  }

  private recordMeal(mealTimes: number[], time: number): void {
    this.pruneExpiredMeals(mealTimes, time);
    mealTimes.push(time);
  }

  /**
   * 어종별 목표 개체 수 변경 시 기존 물고기를 유지한 채 자연스럽게 추가/퇴장시킨다.
   */
  public applyCounts(
    counts: FishCounts,
    bounds: WorldBounds,
    spawnAtEdge = false
  ): void {
    (Object.keys(DEFAULT_FISH_COUNTS) as FishSpecies[]).forEach((species) => {
      const targetCount = clamp(
        Math.round(counts[species] ?? 0),
        0,
        FISH_MAX_COUNTS[species]
      );
      const sameSpecies = this.fishes.filter((f) => f.species === species);
      const active = sameSpecies.filter((f) => !f.leaving);
      const leaving = sameSpecies.filter((f) => f.leaving);

      if (active.length < targetCount) {
        let needed = targetCount - active.length;
        while (needed > 0 && leaving.length > 0) {
          const revived = leaving.pop()!;
          revived.leaving = false;
          needed--;
        }
        for (let i = 0; i < needed; i++) {
          this.fishes.push(this.createFish(species, bounds, spawnAtEdge, true));
        }
      } else if (active.length > targetCount) {
        const excess = active.length - targetCount;
        for (let i = 0; i < excess; i++) {
          const fish = active[active.length - 1 - i];
          fish.leaving = true;
          fish.reactionMode = 'none';
          fish.leaveTargetX =
            fish.x < bounds.width * 0.5 ? -50 : bounds.width + 50;
        }
      }
    });
  }

  /**
   * 초기 WebView 콜드 스타트 리사이즈 직후 생물들이 화면 중앙 전역에 고르게 흩어지도록 재배치한다.
   */
  public scatterRandomly(bounds: WorldBounds): void {
    const marginX = Math.min(28, bounds.width * 0.08);
    const minX = Math.min(marginX, bounds.width * 0.35);
    const maxX = Math.max(minX + 8, bounds.width - minX);
    const waterTop = bounds.waterSurfaceY + 24;
    const waterDepth = Math.max(100, bounds.substrateBaseY - bounds.waterSurfaceY);

    for (const fish of this.fishes) {
      if (fish.leaving) continue;
      const spec = SPECIES_SPECS[fish.species];
      const x = lerp(minX, maxX, this.rng());
      const bottomPad = fish.species === 'jellyfishLong' ? 56 : 26;
      const minY = waterTop + waterDepth * spec.depthMin;
      const maxY = Math.min(
        getSubstrateY(x, bounds) - bottomPad,
        waterTop + waterDepth * spec.depthMax
      );
      const y = lerp(minY, Math.max(minY + 10, maxY), this.rng());

      const heading = isJellyfishSpecies(fish.species)
        ? -Math.PI / 2 + (this.rng() - 0.5) * 0.72
        : this.rng() < 0.5
          ? (this.rng() - 0.5) * 0.7
          : Math.PI + (this.rng() - 0.5) * 0.7;

      fish.x = x;
      fish.y = y;
      fish.heading = normalizeAngle(heading);
      fish.wanderHeading = fish.heading;
      fish.vx = Math.cos(fish.heading) * fish.speed * (isJellyfishSpecies(fish.species) ? 0.5 : 1);
      fish.vy = Math.sin(fish.heading) * fish.speed * (isJellyfishSpecies(fish.species) ? 0.5 : 1);
      for (let i = 0; i < fish.segments.length; i++) {
        fish.segments[i].x = x - Math.cos(fish.heading) * fish.segmentSpacing * i;
        fish.segments[i].y = y - Math.sin(fish.heading) * fish.segmentSpacing * i;
        fish.segments[i].angle = fish.heading;
      }
    }
  }

  public reactToGlassTap(x: number, y: number, bounds: WorldBounds): void {
    const reactionRadius = clamp(
      Math.min(bounds.width, bounds.height) * 0.42,
      210,
      340
    );

    for (const fish of this.fishes) {
      if (fish.leaving) continue;
      const dist = distance(fish.x, fish.y, x, y);
      if (dist > reactionRadius) continue;

      if (fish.personality === 'curious') {
        fish.reactionMode = 'curiousApproach';
        fish.reactionTimer = 3.2 + this.rng() * 1.4;
        fish.reactionTargetX = clamp(
          x + (this.rng() - 0.5) * 44,
          34,
          bounds.width - 34
        );
        fish.reactionTargetY = clamp(
          y + (this.rng() - 0.5) * 36,
          bounds.waterSurfaceY + 28,
          getSubstrateY(fish.x, bounds) - 28
        );
      } else {
        fish.reactionMode = 'shyFlee';
        fish.reactionTimer = 1.6 + this.rng() * 0.9;
        fish.reactionTargetX = x;
        fish.reactionTargetY = y;
      }
    }
  }

  public update(
    dt: number,
    time: number,
    bounds: WorldBounds,
    fluid: FluidSystem,
    food: FoodSystem,
    plants: RootedPlant[] = []
  ): void {
    const waterTop = bounds.waterSurfaceY + 20;
    const waterHeight = Math.max(
      120,
      bounds.substrateBaseY - bounds.waterSurfaceY
    );

    // O(N) Boids 이웃 탐색용 균일 공간 격자 갱신
    const gridCols = Math.max(1, Math.ceil(bounds.width / SPATIAL_CELL_SIZE));
    const gridRows = Math.max(1, Math.ceil(bounds.height / SPATIAL_CELL_SIZE));
    const totalCells = gridCols * gridRows;
    while (this.spatialCells.length < totalCells) {
      this.spatialCells.push([]);
    }
    for (let i = 0; i < totalCells; i++) {
      this.spatialCells[i].length = 0;
    }
    for (const fish of this.fishes) {
      if (fish.leaving) continue;
      const cx = clamp(
        Math.floor(fish.x / SPATIAL_CELL_SIZE),
        0,
        gridCols - 1
      );
      const cy = clamp(
        Math.floor(fish.y / SPATIAL_CELL_SIZE),
        0,
        gridRows - 1
      );
      this.spatialCells[cy * gridCols + cx].push(fish);
    }

    for (let idx = this.fishes.length - 1; idx >= 0; idx--) {
      const fish = this.fishes[idx];
      const spec = SPECIES_SPECS[fish.species];

      // 퇴장 및 등장 투명도 보간
      if (fish.leaving) {
        fish.opacity = Math.max(0, fish.opacity - dt * 0.45);
        if (
          fish.opacity <= 0.01 ||
          fish.x < -36 ||
          fish.x > bounds.width + 36
        ) {
          this.fishes.splice(idx, 1);
          continue;
        }
      } else {
        fish.opacity = Math.min(1, fish.opacity + dt * 0.75);
      }

      let steerX = 0;
      let steerY = 0;
      let targetSpeed =
        fish.baseSpeed * (0.9 + 0.16 * Math.sin(time * 0.8 + fish.id * 1.7));

      // 1. 자유 배회(wander) 조향
      fish.wanderTimer -= dt;
      if (fish.wanderTimer <= 0) {
        fish.wanderTimer = 1.4 + this.rng() * 2.4;
        fish.wanderAngle = clamp(
          fish.wanderAngle + (this.rng() - 0.5) * 1.2,
          -0.75,
          0.75
        );
        // 목표 방향은 이 시점에만 갱신한다. 매 프레임 heading 기준으로 잡으면
        // 목표가 영원히 앞서 달아나 최대 회전 속도로 제자리를 맴돌게 된다.
        fish.wanderHeading = normalizeAngle(
          fish.heading + fish.wanderAngle * 0.45
        );
      }
      steerX += Math.cos(fish.wanderHeading) * 28;
      steerY += Math.sin(fish.wanderHeading) * 16;

      const breather = AIR_BREATHERS[fish.species];
      if (breather && !fish.leaving) {
        fish.breathTimer -= dt;
        if (fish.breathTimer <= 0 && !fish.surfacingForAir) {
          fish.surfacingForAir = true;
        }
      }

      // 2. 선호 수심 유지 (수면 호흡 중일 때는 하강 유도 생략)
      const airSurfacing = breather !== undefined && fish.surfacingForAir;
      const floating = isSurfaceFloater(fish.species);
      const minPrefY = floating
        ? bounds.waterSurfaceY + 10
        : waterTop + waterHeight * fish.preferredDepthMin;
      const maxPrefY = floating
        ? bounds.waterSurfaceY + 14
        : Math.min(
            getSubstrateY(fish.x, bounds) - 24,
            waterTop + waterHeight * fish.preferredDepthMax
          );
      if (!airSurfacing && fish.y < minPrefY) {
        steerY += (minPrefY - fish.y) * 0.75;
      } else if (fish.y > maxPrefY) {
        steerY -= (fish.y - maxPrefY) * (floating ? 3 : 0.75);
      }

      // 3. 공간 격자 기반 종별 군영(Boids) 또는 영역 분리
      let sepX = 0;
      let sepY = 0;
      let alignX = 0;
      let alignY = 0;
      let cohX = 0;
      let cohY = 0;
      let neighborCount = 0;
      let rival: FishEntity | null = null;
      let rivalDist = TERRITORY_RADIUS[fish.species] ?? 0;
      const maxCheckRadius = Math.max(spec.schoolRadius, spec.separationRadius);
      const maxCheckRadiusSq = maxCheckRadius * maxCheckRadius;

      const fcx = clamp(
        Math.floor(fish.x / SPATIAL_CELL_SIZE),
        0,
        gridCols - 1
      );
      const fcy = clamp(
        Math.floor(fish.y / SPATIAL_CELL_SIZE),
        0,
        gridRows - 1
      );
      const minRow = Math.max(0, fcy - 1);
      const maxRow = Math.min(gridRows - 1, fcy + 1);
      const minCol = Math.max(0, fcx - 1);
      const maxCol = Math.min(gridCols - 1, fcx + 1);

      for (let r = minRow; r <= maxRow; r++) {
        const rowOffset = r * gridCols;
        for (let c = minCol; c <= maxCol; c++) {
          const cell = this.spatialCells[rowOffset + c];
          for (let j = 0; j < cell.length; j++) {
            const other = cell[j];
            if (other.id === fish.id) continue;
            const dx = other.x - fish.x;
            const dy = other.y - fish.y;
            const dSq = dx * dx + dy * dy;
            if (dSq <= 0.0001 || dSq > maxCheckRadiusSq) continue;
            const d = Math.sqrt(dSq);

            const sameKind = other.species === fish.species;
            if (sameKind && d < rivalDist) {
              rival = other;
              rivalDist = d;
            }
            const minGap = sameKind
              ? spec.separationRadius
              : Math.min(spec.separationRadius * 0.78, 48);
            if (d < minGap) {
              const push = (minGap - d) / minGap;
              sepX -= (dx / d) * push * 85;
              sepY -= (dy / d) * push * 65;
            }

            if (sameKind && spec.schoolRadius > 0 && d < spec.schoolRadius) {
              alignX += Math.cos(other.heading);
              alignY += Math.sin(other.heading);
              cohX += other.x;
              cohY += other.y;
              neighborCount++;
            }
          }
        }
      }

      const sepMag = Math.hypot(sepX, sepY);
      if (sepMag > 165) {
        const scale = 165 / sepMag;
        sepX *= scale;
        sepY *= scale;
      }

      if (isJellyfishSpecies(fish.species)) {
        this.updateJellyfish(fish, spec, dt, time, bounds, fluid, sepX, sepY);
        continue;
      }

      steerX += sepX * spec.separationWeight;
      steerY += sepY * spec.separationWeight;

      if (neighborCount > 0) {
        const inv = 1 / neighborCount;
        steerX += alignX * inv * 44 * spec.alignWeight;
        steerY += alignY * inv * 32 * spec.alignWeight;

        const cx = cohX * inv - fish.x;
        const cy = cohY * inv - fish.y;
        steerX += cx * 0.42 * spec.cohesionWeight;
        steerY += cy * 0.35 * spec.cohesionWeight;
      }

      // 4. 유리 두드리기 성격별 반응 / 수면 호흡 / 먹이 탐색 / 퇴장 조향
      let busy = true;
      if (fish.leaving) {
        const dirX = fish.leaveTargetX - fish.x;
        steerX = Math.sign(dirX || 1) * 140;
        steerY = 0;
        targetSpeed = fish.baseSpeed * 1.35;
      } else if (fish.reactionMode === 'shyFlee') {
        fish.reactionTimer -= dt;
        const awayX = fish.x - fish.reactionTargetX;
        const awayY = fish.y - fish.reactionTargetY;
        const d = Math.max(1, Math.hypot(awayX, awayY));
        steerX += (awayX / d) * 240;
        steerY += (awayY / d) * 165;
        targetSpeed =
          spec.maxSpeed *
          (0.75 + 0.25 * clamp(fish.reactionTimer / 1.8, 0, 1));
        if (fish.reactionTimer <= 0) {
          fish.reactionMode = 'none';
        }
      } else if (airSurfacing) {
        const targetAirY = bounds.waterSurfaceY + 12;
        const dy = targetAirY - fish.y;
        steerX += Math.cos(fish.heading) * 26;
        steerY += clamp(dy * 2.6, -180, 60);
        targetSpeed = fish.baseSpeed * 1.25;
        if (fish.y <= bounds.waterSurfaceY + 18) {
          fish.surfacingForAir = false;
          fish.breathTimer = breather.minSec + this.rng() * breather.rangeSec;
          fluid.addSurfaceImpulse(fish.x, bounds.width, breather.impulse, 1);
        }
      } else if (
        fish.reactionMode === 'curiousApproach' ||
        fish.reactionMode === 'curiousLinger'
      ) {
        fish.reactionTimer -= dt;
        const dx = fish.reactionTargetX - fish.x;
        const dy = fish.reactionTargetY - fish.y;
        const d = Math.hypot(dx, dy);

        if (fish.reactionMode === 'curiousApproach') {
          steerX += dx * 2.1;
          steerY += dy * 2.1;
          targetSpeed = fish.baseSpeed * 1.28;
          if (d < 54) {
            fish.reactionMode = 'curiousLinger';
            fish.reactionTimer = Math.min(fish.reactionTimer, 2.4);
          }
        } else {
          const orbitAngle = Math.atan2(dy, dx) + 1.15;
          steerX += Math.cos(orbitAngle) * 58 + dx * 0.55;
          steerY += Math.sin(orbitAngle) * 44 + dy * 0.55;
          targetSpeed = spec.minSpeed * 1.15;
        }

        if (fish.reactionTimer <= 0) {
          fish.reactionMode = 'none';
        }
      } else {
        const foodTarget = this.canEatNow(fish.mealTimes, time)
          ? this.findNearestFoodTarget(fish, food)
          : null;
        busy = foodTarget !== null;
        if (foodTarget) {
          const dx = foodTarget.x - fish.x;
          const dy = foodTarget.y - fish.y;
          const d = Math.hypot(dx, dy);

          if (foodTarget.kind === 'pellet') {
            steerX += dx * 2.6;
            steerY += dy * 2.6;
            targetSpeed = clamp(
              fish.baseSpeed * 1.45,
              spec.minSpeed,
              spec.maxSpeed * 0.92
            );
            if (d < fish.length * 0.34 + 6) {
              if (food.eatPelletBite(foodTarget.id)) {
                this.recordMeal(fish.mealTimes, time);
              }
            }
          } else {
            const stopDist = 26 + fish.length * 0.42;
            const orbitDir = fish.id % 2 === 0 ? 1 : -1;
            if (d > stopDist) {
              steerX += dx * 1.9;
              steerY += dy * 1.9;
              targetSpeed = fish.baseSpeed * 1.18;
            } else {
              const orbit = Math.atan2(dy, dx) + orbitDir * 1.08;
              steerX += Math.cos(orbit) * 44;
              steerY += Math.sin(orbit) * 44;
              targetSpeed = spec.minSpeed * 0.95;
              food.nibbleWafer(foodTarget.id, 0.085 * dt);
              fish.waferNibbleAccum += dt;
              if (fish.waferNibbleAccum >= 4.0) {
                fish.waferNibbleAccum = 0;
                this.recordMeal(fish.mealTimes, time);
              }
            }
          }
        }
      }

      // 4-1. 다른 할 일이 없을 때만 종별 고유 행동을 적용한다.
      let habitSpeed: number | null = null;
      let perchPoint: { x: number; y: number } | null = null;
      if (busy) {
        this.interruptHabit(fish);
      } else {
        const habit = this.updateHabit(
          fish,
          dt,
          bounds,
          plants,
          minPrefY,
          maxPrefY,
          rival
        );
        steerX += habit.steerX;
        steerY += habit.steerY;
        targetSpeed *= habit.speedScale;
        habitSpeed = habit.fixedSpeed;
        perchPoint = habit.perchPoint;
      }
      const gait = GAITS[fish.species];
      if (gait && gait.surge > 0) {
        targetSpeed *=
          1 + gait.surge * Math.sin(time * gait.surgeFreq + fish.id * 2.3);
      }

      // 5. 수조 유리벽 및 수면/바닥 부드러운 회피
      const marginX = clamp(
        bounds.width * 0.075,
        Math.min(36, bounds.width * 0.16),
        76
      );
      const localBottom = getSubstrateY(fish.x, bounds) - 24;
      const surfaceGuardY = airSurfacing
        ? bounds.waterSurfaceY + 11
        : floating
          ? bounds.waterSurfaceY + 8
          : waterTop + 8;
      if (!fish.leaving) {
        // 벽 쪽을 향한 배회 방향은 안쪽으로 반사해 벽 앞에서 왕복하며 맴도는 것을 막는다.
        const wanderCos = Math.cos(fish.wanderHeading);
        if (fish.x < marginX) {
          steerX += ((marginX - fish.x) / marginX) * 190;
          if (wanderCos < 0) {
            fish.wanderHeading = normalizeAngle(Math.PI - fish.wanderHeading);
          }
        } else if (fish.x > bounds.width - marginX) {
          steerX -= ((fish.x - (bounds.width - marginX)) / marginX) * 190;
          if (wanderCos > 0) {
            fish.wanderHeading = normalizeAngle(Math.PI - fish.wanderHeading);
          }
        }
      }
      if (fish.y < surfaceGuardY) {
        steerY += (surfaceGuardY - fish.y) * 5.2;
      } else if (fish.y > localBottom) {
        steerY -= (fish.y - localBottom) * 5.2;
      }

      // 6. 방향 및 속도 보간
      const desiredHeading = Math.atan2(steerY, steerX);
      const diff = angleDiff(fish.heading, desiredHeading);
      // 멈춰 있을 때 제자리에서 방향만 돌지 않도록 회전을 억제한다.
      const maxTurn =
        spec.turnSpeed * dt * (perchPoint ? 0 : habitSpeed !== null ? 0.15 : 1);
      const appliedTurn = clamp(diff, -maxTurn, maxTurn);
      fish.turnRate = appliedTurn / Math.max(dt, 0.001);
      fish.heading = normalizeAngle(fish.heading + appliedTurn);

      const turnPenalty = 1 - clamp(Math.abs(diff) / Math.PI, 0, 0.45);
      const smoothedTargetSpeed =
        habitSpeed ??
        clamp(targetSpeed * turnPenalty, spec.minSpeed, spec.maxSpeed);
      fish.speed = lerp(
        fish.speed,
        smoothedTargetSpeed,
        clamp(dt * 2.8, 0, 1)
      );

      const current = fluid.getCurrentAt(fish.x, fish.y, time, bounds);
      fish.vx = Math.cos(fish.heading) * fish.speed + current.vx * 0.18;
      fish.vy = Math.sin(fish.heading) * fish.speed + current.vy * 0.14;
      if (perchPoint) {
        // 꼬리로 붙잡은 상태: 줄기 흔들림을 따라 천천히 붙는다.
        fish.vx = clamp((perchPoint.x - fish.x) * 1.4, -14, 14);
        fish.vy = clamp((perchPoint.y - fish.y) * 1.4, -14, 14);
      } else if (gait && !airSurfacing) {
        fish.vy += Math.sin(time * gait.bobFreq + fish.id * 1.9) * gait.bob;
      }

      fish.x += fish.vx * dt;
      fish.y += fish.vy * dt;

      if (!fish.leaving) {
        fish.x = clamp(fish.x, 12, Math.max(20, bounds.width - 12));
      }
      const clampedBottom =
        getSubstrateY(clamp(fish.x, 0, bounds.width), bounds) - 18;
      fish.y = clamp(
        fish.y,
        airSurfacing || floating
          ? bounds.waterSurfaceY + 10
          : bounds.waterSurfaceY + 14,
        Math.max(bounds.waterSurfaceY + 24, clampedBottom)
      );

      // 7. 척추 체인 추적 및 유영 파동 업데이트
      this.updateSpine(fish, dt);
    }
  }

  /** 유리 두드리기·먹이·퇴장 등이 끼어들면 고유 행동을 중단하고 잠시 뒤 다시 시작한다. */
  private interruptHabit(fish: FishEntity): void {
    if (fish.habitMode === 'none') return;
    if (fish.habitMode !== 'chase') fish.habitPlantId = null;
    fish.habitMode = 'none';
    fish.chaseTargetId = null;
    fish.habitTimer = 4 + this.rng() * 6;
  }

  /** 어항 테마가 바뀌면 수초 id가 새로 매겨지므로 보금자리를 다시 찾게 한다. */
  public resetHabitat(): void {
    for (const fish of this.fishes) {
      fish.habitPlantId = null;
      if (fish.habitMode === 'approachPerch' || fish.habitMode === 'perch') {
        fish.habitMode = 'none';
        fish.habitTimer = 2 + this.rng() * 4;
      }
    }
  }

  /**
   * 종별 고유 행동(보금자리, 영역 추격, 수초 붙잡기, 정지 비행)의 상태를 진행하고 조향 보정을 돌려준다.
   */
  private updateHabit(
    fish: FishEntity,
    dt: number,
    bounds: WorldBounds,
    plants: RootedPlant[],
    minPrefY: number,
    maxPrefY: number,
    rival: FishEntity | null
  ): {
    steerX: number;
    steerY: number;
    speedScale: number;
    fixedSpeed: number | null;
    perchPoint: { x: number; y: number } | null;
  } {
    const out = {
      steerX: 0,
      steerY: 0,
      speedScale: 1,
      fixedSpeed: null as number | null,
      perchPoint: null as { x: number; y: number } | null,
    };
    fish.habitTimer -= dt;

    // 보금자리 (크라운피시·라미레지)
    const homeRadius = HOME_RADIUS[fish.species];
    if (homeRadius !== undefined) {
      let home = plants.find((p) => p.id === fish.habitPlantId) ?? null;
      if (!home || home.x < 40 || home.x > bounds.width - 40) {
        // 크라운피시는 이미 정해진 이웃의 집을 함께 쓴다 (한 집에 최대 4마리).
        const shared = new Map<number, number>();
        if (fish.species === 'clownfish') {
          for (const f of this.fishes) {
            if (f !== fish && f.species === 'clownfish' && f.habitPlantId !== null) {
              shared.set(f.habitPlantId, (shared.get(f.habitPlantId) ?? 0) + 1);
            }
          }
        }
        home =
          plants.find(
            (p) =>
              p.x >= 40 &&
              p.x <= bounds.width - 40 &&
              (shared.get(p.id) ?? 4) < 4
          ) ?? findHomePlant(fish, plants, bounds);
        fish.habitPlantId = home?.id ?? null;
      }
      if (home) {
        const p = getHomePoint(home, bounds);
        const dx = p.x - fish.x;
        const dy = clamp(p.y, minPrefY, Math.max(minPrefY, maxPrefY)) - fish.y;
        const d = Math.hypot(dx, dy);
        if (d > homeRadius) {
          const pull = clamp((d - homeRadius) / homeRadius, 0.25, 1) * 110;
          out.steerX += (dx / d) * pull;
          out.steerY += (dy / d) * pull;
          fish.wanderHeading = Math.atan2(dy, dx);
        }
      }
    }

    // 영역 추격 (라미레지·블루탱·옐로우탱)
    if (TERRITORY_RADIUS[fish.species] !== undefined) {
      if (fish.habitMode === 'chase') {
        const target = this.fishes.find(
          (f) => f.id === fish.chaseTargetId && !f.leaving
        );
        if (target && fish.habitTimer > 0) {
          out.steerX += clamp((target.x - fish.x) * 2, -160, 160);
          out.steerY += clamp((target.y - fish.y) * 2, -120, 120);
          out.speedScale = 1.45;
        } else {
          fish.habitMode = 'none';
          fish.chaseTargetId = null;
          fish.habitTimer = 14 + this.rng() * 18;
        }
      } else if (
        rival &&
        fish.habitTimer <= 0 &&
        rival.reactionMode === 'none' &&
        rival.habitMode !== 'chase'
      ) {
        fish.habitMode = 'chase';
        fish.habitTimer = 1.1 + this.rng() * 0.6;
        fish.chaseTargetId = rival.id;
        rival.reactionMode = 'shyFlee';
        rival.reactionTimer = 1.0 + this.rng() * 0.5;
        rival.reactionTargetX = fish.x;
        rival.reactionTargetY = fish.y;
        // 쫓긴 쪽이 곧바로 되받아 쫓지 않도록 한다.
        rival.habitTimer = Math.max(rival.habitTimer, 10);
      }
    }

    // 정지 비행과 빠른 이동 반복 (꿀벌·무당벌레)
    const hoverDart = HOVER_DART[fish.species];
    if (hoverDart) {
      if (fish.habitTimer <= 0) {
        const nextHover = fish.habitMode !== 'hover';
        fish.habitMode = nextHover ? 'hover' : 'none';
        fish.habitTimer =
          (nextHover ? hoverDart.hoverSec : hoverDart.dartSec) *
          (0.7 + this.rng() * 0.6);
      }
      if (fish.habitMode === 'hover') out.fixedSpeed = 2;
      else out.speedScale = hoverDart.dartSpeed;
    }

    // 수초 붙잡고 쉬기 (해마)
    if (fish.species === 'seahorse') {
      const plant = plants.find((p) => p.id === fish.habitPlantId);
      if (fish.habitMode === 'none') {
        if (fish.habitTimer <= 0) {
          const occupied = new Set<number>();
          for (const f of this.fishes) {
            if (f !== fish && f.species === 'seahorse' && f.habitPlantId !== null) {
              occupied.add(f.habitPlantId);
            }
          }
          const picked = findPerchPlant(
            fish,
            plants,
            bounds,
            minPrefY,
            maxPrefY,
            occupied,
            this.rng
          );
          fish.habitTimer = picked ? 40 : 8;
          if (picked) {
            fish.habitMode = 'approachPerch';
            fish.habitPlantId = picked.plant.id;
            fish.habitRatio = picked.ratio;
          }
        }
      } else if (
        !plant ||
        plant.x < 40 ||
        plant.x > bounds.width - 40 ||
        fish.habitTimer <= 0
      ) {
        fish.habitMode = 'none';
        fish.habitPlantId = null;
        fish.habitTimer = 10 + this.rng() * 14;
      } else {
        const p = getPerchPoint(plant, fish.habitRatio, bounds);
        const dx = p.x - fish.x;
        const dy = p.y - fish.y;
        if (fish.habitMode === 'approachPerch') {
          out.steerX += clamp(dx * 2, -120, 120);
          out.steerY += clamp(dy * 2, -120, 120);
          if (Math.hypot(dx, dy) < 26) {
            fish.habitMode = 'perch';
            fish.habitTimer = 14 + this.rng() * 20;
          }
        } else if (Math.hypot(dx, dy) > 80) {
          fish.habitMode = 'none';
          fish.habitPlantId = null;
          fish.habitTimer = 4 + this.rng() * 6;
        } else {
          out.perchPoint = p;
          out.fixedSpeed = 0;
        }
      }
    }

    return out;
  }

  private updateJellyfish(
    fish: FishEntity,
    spec: SpeciesSpec,
    dt: number,
    time: number,
    bounds: WorldBounds,
    fluid: FluidSystem,
    sepX: number,
    sepY: number
  ): void {
    const pulseFreq =
      fish.species === 'jellyfishLong'
        ? 1.45
        : fish.species === 'jellyfishChubby'
          ? 2.15
          : 1.65;
    fish.swimPhase += dt * pulseFreq;
    const pulse = Math.pow(Math.max(0, Math.sin(fish.swimPhase)), 2.2);

    fish.wanderTimer -= dt;
    if (fish.wanderTimer <= 0) {
      fish.wanderTimer = 2.6 + this.rng() * 2.6;
      fish.wanderAngle = clamp(
        fish.wanderAngle + (this.rng() - 0.5) * 0.9,
        -0.82,
        0.82
      );
    }

    const waterTop = bounds.waterSurfaceY + 20;
    const waterHeight = Math.max(
      120,
      bounds.substrateBaseY - bounds.waterSurfaceY
    );
    const minPrefY = waterTop + waterHeight * fish.preferredDepthMin;
    const bottomMargin = fish.species === 'jellyfishLong' ? 58 : 34;
    const maxPrefY = Math.min(
      getSubstrateY(fish.x, bounds) - bottomMargin,
      waterTop + waterHeight * fish.preferredDepthMax
    );
    const marginX = clamp(
      bounds.width * 0.1,
      Math.min(40, bounds.width * 0.18),
      84
    );

    let tilt = fish.wanderAngle;
    if (!fish.leaving) {
      if (fish.x < marginX) {
        tilt += ((marginX - fish.x) / marginX) * 0.65;
      } else if (fish.x > bounds.width - marginX) {
        tilt -= ((fish.x - (bounds.width - marginX)) / marginX) * 0.65;
      }
    }

    let desiredHeading = clamp(
      -Math.PI / 2 + tilt,
      -Math.PI * 0.88,
      -Math.PI * 0.12
    );
    let fleeMult = 1;
    if (fish.leaving) {
      const dirSign = Math.sign(fish.leaveTargetX - fish.x) || 1;
      desiredHeading = Math.atan2(-0.15, dirSign);
    } else if (fish.reactionMode === 'shyFlee') {
      fish.reactionTimer -= dt;
      const awayAngle = Math.atan2(
        fish.y - fish.reactionTargetY - 24,
        fish.x - fish.reactionTargetX
      );
      desiredHeading = clamp(awayAngle, -Math.PI * 0.9, -Math.PI * 0.1);
      fleeMult = 1.35;
      if (fish.reactionTimer <= 0) {
        fish.reactionMode = 'none';
      }
    } else if (fish.reactionMode !== 'none') {
      fish.reactionMode = 'none';
    }

    // 떠오르기와 가라앉기를 번갈아 하며 선호 수심 전체를 오르내린다.
    const depthBand = Math.max(40, maxPrefY - minPrefY);
    fish.habitTimer -= dt;
    if (fish.habitMode === 'sink') {
      if (
        fish.y > minPrefY + depthBand * fish.habitRatio ||
        fish.habitTimer <= 0
      ) {
        fish.habitMode = 'none';
        fish.habitTimer = 60;
      }
    } else if (fish.y < minPrefY + depthBand * 0.08 || fish.habitTimer <= 0) {
      fish.habitMode = 'sink';
      fish.habitRatio = 0.5 + this.rng() * 0.42;
      fish.habitTimer = 60;
    }
    const sinking = fish.habitMode === 'sink' && fish.reactionMode === 'none';

    const diff = angleDiff(fish.heading, desiredHeading);
    const maxTurn = spec.turnSpeed * dt;
    const appliedTurn = clamp(diff, -maxTurn, maxTurn);
    fish.turnRate = appliedTurn / Math.max(dt, 0.001);
    fish.heading = normalizeAngle(fish.heading + appliedTurn);

    const nearTopDamp =
      fish.y < minPrefY ? clamp(1 - (minPrefY - fish.y) / 36, 0.15, 1) : 1;
    const nearBottomLift =
      fish.y > maxPrefY ? clamp((fish.y - maxPrefY) / 36, 0, 1) * 18 : 0;
    const thrustSpeed =
      fish.baseSpeed *
      (0.28 + pulse * 1.42) *
      nearTopDamp *
      (fish.leaving ? 1.5 : sinking ? 0.45 : fleeMult);
    const settleY = fish.leaving
      ? 0
      : (1 - pulse) * (sinking ? 15 : 7.8) - nearBottomLift;
    const current = fluid.getCurrentAt(fish.x, fish.y, time, bounds);
    const targetVx =
      Math.cos(fish.heading) * thrustSpeed + sepX * 0.18 + current.vx * 0.28;
    const targetVy =
      Math.sin(fish.heading) * thrustSpeed +
      settleY +
      sepY * 0.14 +
      current.vy * 0.22;
    const blend = clamp(dt * 3.0, 0, 1);

    fish.vx = lerp(fish.vx, targetVx, blend);
    fish.vy = lerp(fish.vy, targetVy, blend);
    fish.speed = Math.hypot(fish.vx, fish.vy);
    fish.x += fish.vx * dt;
    fish.y += fish.vy * dt;

    if (!fish.leaving) {
      fish.x = clamp(fish.x, 16, Math.max(24, bounds.width - 16));
    }
    const minBoundY = bounds.waterSurfaceY + 20;
    const maxBoundY = Math.max(
      minBoundY + 12,
      getSubstrateY(clamp(fish.x, 0, bounds.width), bounds) -
        (fish.species === 'jellyfishLong' ? 38 : 24)
    );
    fish.y = clamp(fish.y, minBoundY, maxBoundY);

    this.updateJellyfishSpine(fish, dt, time);
  }

  private updateJellyfishSpine(
    fish: FishEntity,
    dt: number,
    time: number
  ): void {
    const head = fish.segments[0];
    head.x = fish.x;
    head.y = fish.y;
    head.angle = fish.heading;

    const waveAmp = fish.species === 'jellyfishLong' ? 0.22 : 0.12;
    for (let i = 1; i < fish.segments.length; i++) {
      const prev = fish.segments[i - 1];
      const seg = fish.segments[i];
      let linkAngle = Math.atan2(seg.y - prev.y, seg.x - prev.x);

      const wave =
        Math.sin(time * 1.35 - i * 0.62 + fish.id * 1.1) * waveAmp;
      const trailAngle = prev.angle + Math.PI;
      const gravityPull = angleDiff(trailAngle, Math.PI / 2) * 0.35;
      const desiredLinkAngle = normalizeAngle(trailAngle + gravityPull + wave);
      const diff = angleDiff(linkAngle, desiredLinkAngle);
      linkAngle = normalizeAngle(
        linkAngle + diff * clamp(dt * 9, 0.12, 0.55)
      );

      seg.x = prev.x + Math.cos(linkAngle) * fish.segmentSpacing;
      seg.y = prev.y + Math.sin(linkAngle) * fish.segmentSpacing;
      seg.angle = normalizeAngle(linkAngle + Math.PI);
    }
  }

  public clampToBounds(bounds: WorldBounds): void {
    for (const fish of this.fishes) {
      if (fish.leaving) continue;
      const oldX = fish.x;
      const oldY = fish.y;
      const newX = clamp(fish.x, 16, Math.max(24, bounds.width - 16));
      const bottom = getSubstrateY(newX, bounds) - 20;
      const newY = clamp(
        fish.y,
        bounds.waterSurfaceY + 16,
        Math.max(bounds.waterSurfaceY + 26, bottom)
      );

      const dx = newX - oldX;
      const dy = newY - oldY;
      fish.x = newX;
      fish.y = newY;
      for (const seg of fish.segments) {
        seg.x += dx;
        seg.y += dy;
      }
    }
  }

  public rescaleToBounds(prevBounds: WorldBounds, nextBounds: WorldBounds): void {
    for (const fish of this.fishes) {
      if (fish.leaving) {
        fish.leaveTargetX =
          fish.leaveTargetX < prevBounds.width * 0.5 ? -80 : nextBounds.width + 80;
        continue;
      }

      const bottomMargin = fish.species === 'jellyfishLong' ? 38 : 20;
      const newX = remapCoordinateX(fish.x, prevBounds, nextBounds, 16);
      const newY = remapWaterCoordinateY(
        fish.y,
        newX,
        prevBounds,
        nextBounds,
        16,
        bottomMargin
      );

      const dx = newX - fish.x;
      const dy = newY - fish.y;
      fish.x = newX;
      fish.y = newY;
      for (const seg of fish.segments) {
        seg.x += dx;
        seg.y += dy;
      }

      if (fish.reactionMode !== 'none') {
        fish.reactionTargetX = remapCoordinateX(
          fish.reactionTargetX,
          prevBounds,
          nextBounds,
          24
        );
        fish.reactionTargetY = remapWaterCoordinateY(
          fish.reactionTargetY,
          fish.reactionTargetX,
          prevBounds,
          nextBounds,
          24,
          24
        );
      }
    }
  }

  private updateSpine(fish: FishEntity, dt: number): void {
    const speedRatio = clamp(fish.speed / Math.max(1, fish.baseSpeed), 0.35, 2.2);
    const turnEffort = clamp(Math.abs(fish.turnRate) * 0.35, 0, 1.4);
    fish.swimPhase +=
      fish.species === 'seahorse'
        ? dt * (2.2 + speedRatio * 1.6)
        : dt * (2.6 + speedRatio * 3.8 + turnEffort * 2.2);

    const head = fish.segments[0];
    head.x = fish.x;
    head.y = fish.y;
    head.angle = fish.heading;

    const baseAmp =
      fish.species === 'miniTurtle'
        ? 0.018
        : fish.species === 'seahorse'
          ? 0.025
          : fish.species === 'angelfish'
            ? 0.055
            : fish.species === 'moorishIdol'
              ? 0.062
              : fish.species === 'yellowTang' || fish.species === 'butterflyfish'
                ? 0.068
                : fish.species === 'mandarinFish'
                  ? 0.075
                  : fish.species === 'pearlGourami'
                    ? 0.08
                    : fish.species === 'betta'
                      ? 0.12
                      : fish.species === 'guppy'
                        ? 0.11
                        : fish.species === 'goldfish'
                          ? 0.105
                          : fish.species === 'rainbowfish'
                            ? 0.092
                            : fish.species === 'hastatus' || fish.species === 'redPlaty'
                              ? 0.09
                              : fish.species === 'koi'
                                ? 0.088
                                : fish.species === 'ramirezi' ||
                                    fish.species === 'blueTang' ||
                                    fish.species === 'clownfish'
                                  ? 0.085
                                  : fish.species === 'zebraDanio'
                                    ? 0.095
                                    : 0.095;

    for (let i = 1; i < fish.segments.length; i++) {
      const prev = fish.segments[i - 1];
      const seg = fish.segments[i];

      const dx = seg.x - prev.x;
      const dy = seg.y - prev.y;
      let linkAngle = Math.atan2(dy, dx);

      const tailFactor = i / (fish.segments.length - 1);
      const wave =
        Math.sin(fish.swimPhase - i * 0.72) *
        baseAmp *
        (0.35 + tailFactor * 0.95) *
        (0.55 + speedRatio * 0.55);

      const targetBackAngle = normalizeAngle(prev.angle + Math.PI + wave);
      const diff = angleDiff(linkAngle, targetBackAngle);
      linkAngle = normalizeAngle(
        linkAngle + diff * clamp(dt * 18, 0.25, 0.85)
      );

      seg.x = prev.x + Math.cos(linkAngle) * fish.segmentSpacing;
      seg.y = prev.y + Math.sin(linkAngle) * fish.segmentSpacing;
      seg.angle = normalizeAngle(linkAngle + Math.PI);
    }
  }

  private findNearestFoodTarget(
    fish: FishEntity,
    food: FoodSystem
  ): { kind: 'pellet' | 'wafer'; id: number; x: number; y: number } | null {
    let bestDist = 330;
    let target: {
      kind: 'pellet' | 'wafer';
      id: number;
      x: number;
      y: number;
    } | null = null;

    for (const p of food.pellets) {
      const d = distance(fish.x, fish.y, p.x, p.y) + (p.settled ? 65 : 0);
      if (d < bestDist) {
        bestDist = d;
        target = { kind: 'pellet', id: p.id, x: p.x, y: p.y };
      }
    }

    let bestWaferDist = 250;
    for (const w of food.wafers) {
      const d = distance(fish.x, fish.y, w.x, w.y);
      if (d < bestWaferDist && d < bestDist) {
        bestWaferDist = d;
        bestDist = d;
        target = { kind: 'wafer', id: w.id, x: w.x, y: w.y };
      }
    }

    return target;
  }

  private createFish(
    species: FishSpecies,
    bounds: WorldBounds,
    spawnAtEdge: boolean,
    fadeIn = spawnAtEdge
  ): FishEntity {
    const spec = SPECIES_SPECS[species];
    const fromLeft = this.rng() < 0.5;
    const marginX = Math.min(28, bounds.width * 0.08);
    const minX = Math.min(marginX, bounds.width * 0.35);
    const maxX = Math.max(minX + 8, bounds.width - minX);
    const x = spawnAtEdge
      ? fromLeft
        ? 18
        : bounds.width - 18
      : lerp(minX, maxX, this.rng());

    const waterTop = bounds.waterSurfaceY + 24;
    const waterDepth = Math.max(
      100,
      bounds.substrateBaseY - bounds.waterSurfaceY
    );
    const bottomPad = species === 'jellyfishLong' ? 56 : 26;
    const minY = waterTop + waterDepth * spec.depthMin;
    const maxY = Math.min(
      getSubstrateY(x, bounds) - bottomPad,
      waterTop + waterDepth * spec.depthMax
    );
    const y = lerp(minY, Math.max(minY + 10, maxY), this.rng());

    const isJelly = isJellyfishSpecies(species);
    const heading = isJelly
      ? -Math.PI / 2 + (this.rng() - 0.5) * 0.72
      : spawnAtEdge
        ? fromLeft
          ? (this.rng() - 0.5) * 0.35
          : Math.PI + (this.rng() - 0.5) * 0.35
        : fromLeft
          ? (this.rng() - 0.5) * 0.7
          : Math.PI + (this.rng() - 0.5) * 0.7;

    const sizeScale = 0.92 + this.rng() * 0.16;
    const baseSegmentSpacing =
      (spec.length / Math.max(1, spec.segmentCount - 1)) * sizeScale;
    const baseLength = spec.length * sizeScale;
    const baseBodyHeight = spec.bodyHeight * sizeScale;
    const scale = this.creatureScale;

    const segments: SpineSegment[] = [];
    for (let i = 0; i < spec.segmentCount; i++) {
      segments.push({
        x: x - Math.cos(heading) * baseSegmentSpacing * scale * i,
        y: y - Math.sin(heading) * baseSegmentSpacing * scale * i,
        angle: heading,
      });
    }

    let variant = Math.floor(this.rng() * 3);
    let primaryColor = '#2e9ee6';
    let secondaryColor = '#e63a35';
    let finColor = '#93d8f2';

    if (species === 'guppy') {
      const p = GUPPY_PALETTES[variant % GUPPY_PALETTES.length];
      primaryColor = p.primary;
      secondaryColor = p.secondary;
      finColor = p.fin;
    } else if (species === 'angelfish') {
      const p = ANGEL_PALETTES[variant % ANGEL_PALETTES.length];
      primaryColor = p.primary;
      secondaryColor = p.secondary;
      finColor = p.fin;
    } else if (species === 'betta') {
      const p = BETTA_PALETTES[variant % BETTA_PALETTES.length];
      primaryColor = p.primary;
      secondaryColor = p.secondary;
      finColor = p.fin;
    } else if (species === 'hastatus') {
      primaryColor = '#cfd8d2';
      secondaryColor = '#182026';
      finColor = '#dfe8e2';
    } else if (species === 'zebraDanio') {
      const p = ZEBRA_DANIO_PALETTES[variant % ZEBRA_DANIO_PALETTES.length];
      primaryColor = p.primary;
      secondaryColor = p.secondary;
      finColor = p.fin;
    } else if (species === 'redPlaty') {
      const p = RED_PLATY_PALETTES[variant % RED_PLATY_PALETTES.length];
      primaryColor = p.primary;
      secondaryColor = p.secondary;
      finColor = p.fin;
    } else if (species === 'rasbora') {
      primaryColor = '#e2885c';
      secondaryColor = '#1c2430';
      finColor = '#f4b078';
    } else if (species === 'rummyNose') {
      primaryColor = '#dce6e8';
      secondaryColor = '#e83d38';
      finColor = '#cddae0';
    } else if (species === 'rainbowfish') {
      const p = RAINBOW_PALETTES[variant % RAINBOW_PALETTES.length];
      primaryColor = p.primary;
      secondaryColor = p.secondary;
      finColor = p.fin;
    } else if (species === 'goldfish') {
      const p = GOLDFISH_PALETTES[variant % GOLDFISH_PALETTES.length];
      primaryColor = p.primary;
      secondaryColor = p.secondary;
      finColor = p.fin;
    } else if (species === 'koi') {
      const p = KOI_PALETTES[variant % KOI_PALETTES.length];
      primaryColor = p.primary;
      secondaryColor = p.secondary;
      finColor = p.fin;
    } else if (species === 'pearlGourami') {
      const p = PEARL_GOURAMI_PALETTES[variant % PEARL_GOURAMI_PALETTES.length];
      primaryColor = p.primary;
      secondaryColor = p.secondary;
      finColor = p.fin;
    } else if (species === 'ramirezi') {
      const p = RAMIREZI_PALETTES[variant % RAMIREZI_PALETTES.length];
      primaryColor = p.primary;
      secondaryColor = p.secondary;
      finColor = p.fin;
    } else if (species === 'clownfish') {
      primaryColor = '#f56e28';
      secondaryColor = '#f8fafc';
      finColor = '#ff9648';
    } else if (species === 'blueTang') {
      primaryColor = '#2062d8';
      secondaryColor = '#161c28';
      finColor = '#f6d232';
    } else if (species === 'yellowTang') {
      primaryColor = '#f6d42e';
      secondaryColor = '#f0b818';
      finColor = '#ffe868';
    } else if (species === 'butterflyfish') {
      const p = BUTTERFLY_PALETTES[variant % BUTTERFLY_PALETTES.length];
      primaryColor = p.primary;
      secondaryColor = p.secondary;
      finColor = p.fin;
    } else if (species === 'moorishIdol') {
      primaryColor = '#f8f7f0';
      secondaryColor = '#141920';
      finColor = '#f6d64a';
    } else if (species === 'mandarinFish') {
      const p = MANDARIN_PALETTES[variant % MANDARIN_PALETTES.length];
      primaryColor = p.primary;
      secondaryColor = p.secondary;
      finColor = p.fin;
    } else if (species === 'miniTurtle') {
      primaryColor = '#567844';
      secondaryColor = '#c8b878';
      finColor = '#6f9256';
    } else if (species === 'jellyfishLong') {
      variant = this.variantCursor++ % JELLY_LONG_PALETTES.length;
      const p = JELLY_LONG_PALETTES[variant];
      primaryColor = p.primary;
      secondaryColor = p.secondary;
      finColor = p.fin;
    } else if (species === 'jellyfishChubby') {
      variant = this.variantCursor++ % JELLY_CHUBBY_PALETTES.length;
      const p = JELLY_CHUBBY_PALETTES[variant];
      primaryColor = p.primary;
      secondaryColor = p.secondary;
      finColor = p.fin;
    } else if (species === 'jellyfishMoon') {
      variant = this.variantCursor++ % JELLY_MOON_PALETTES.length;
      const p = JELLY_MOON_PALETTES[variant];
      primaryColor = p.primary;
      secondaryColor = p.secondary;
      finColor = p.fin;
    } else if (species === 'seahorse') {
      variant = this.variantCursor++ % SEAHORSE_PALETTES.length;
      const p = SEAHORSE_PALETTES[variant];
      primaryColor = p.primary;
      secondaryColor = p.secondary;
      finColor = p.fin;
    } else if (species === 'springButterfly') {
      variant = this.variantCursor++ % BUTTERFLY_SEASONAL_PALETTES.length;
      const p = BUTTERFLY_SEASONAL_PALETTES[variant];
      primaryColor = p.primary;
      secondaryColor = p.secondary;
      finColor = p.fin;
    } else if (species === 'blossomSprite') {
      variant = this.variantCursor++ % BLOSSOM_SPRITE_PALETTES.length;
      const p = BLOSSOM_SPRITE_PALETTES[variant];
      primaryColor = p.primary;
      secondaryColor = p.secondary;
      finColor = p.fin;
    } else if (species === 'honeyBee') {
      primaryColor = '#ffd538';
      secondaryColor = '#3c2614';
      finColor = '#e8f8ff';
    } else if (species === 'summerDuck') {
      variant = this.variantCursor++ % SUMMER_DUCK_PALETTES.length;
      const p = SUMMER_DUCK_PALETTES[variant];
      primaryColor = p.primary;
      secondaryColor = p.secondary;
      finColor = p.fin;
    } else if (species === 'vacationDolphin') {
      variant = this.variantCursor++ % DOLPHIN_PALETTES.length;
      const p = DOLPHIN_PALETTES[variant];
      primaryColor = p.primary;
      secondaryColor = p.secondary;
      finColor = p.fin;
    } else if (species === 'tropicalRay') {
      variant = this.variantCursor++ % RAY_PALETTES.length;
      const p = RAY_PALETTES[variant];
      primaryColor = p.primary;
      secondaryColor = p.secondary;
      finColor = p.fin;
    } else if (species === 'mapleFish') {
      variant = this.variantCursor++ % MAPLE_FISH_PALETTES.length;
      const p = MAPLE_FISH_PALETTES[variant];
      primaryColor = p.primary;
      secondaryColor = p.secondary;
      finColor = p.fin;
    } else if (species === 'halloweenGhost') {
      variant = this.variantCursor++ % GHOST_PALETTES.length;
      const p = GHOST_PALETTES[variant];
      primaryColor = p.primary;
      secondaryColor = p.secondary;
      finColor = p.fin;
    } else if (species === 'pumpkinLantern') {
      primaryColor = '#f07418';
      secondaryColor = '#fff07c';
      finColor = '#3c7a28';
    } else if (species === 'santaSleigh') {
      primaryColor = '#e02838';
      secondaryColor = '#ffd554';
      finColor = '#ffffff';
    } else if (species === 'reindeer') {
      variant = this.variantCursor++;
      primaryColor = '#9a6034';
      secondaryColor = variant % 3 === 0 ? '#ff2a38' : '#3a2216';
      finColor = '#ffd54f';
    } else if (species === 'snowmanBuddy') {
      variant = this.variantCursor++;
      primaryColor = '#ffffff';
      secondaryColor = variant % 2 === 0 ? '#e43244' : '#28986a';
      finColor = '#ff7e28';
    } else if (species === 'springLadybug') {
      variant = this.variantCursor++ % LADYBUG_PALETTES.length;
      const p = LADYBUG_PALETTES[variant];
      primaryColor = p.primary;
      secondaryColor = p.secondary;
      finColor = p.fin;
    } else if (species === 'tulipFairy') {
      variant = this.variantCursor++ % TULIP_FAIRY_PALETTES.length;
      const p = TULIP_FAIRY_PALETTES[variant];
      primaryColor = p.primary;
      secondaryColor = p.secondary;
      finColor = p.fin;
    } else if (species === 'beachStarfish') {
      variant = this.variantCursor++ % STARFISH_PALETTES.length;
      const p = STARFISH_PALETTES[variant];
      primaryColor = p.primary;
      secondaryColor = p.secondary;
      finColor = p.fin;
    } else if (species === 'snorkelWhale') {
      variant = this.variantCursor++ % WHALE_PALETTES.length;
      const p = WHALE_PALETTES[variant];
      primaryColor = p.primary;
      secondaryColor = p.secondary;
      finColor = p.fin;
    } else if (species === 'halloweenBat') {
      variant = this.variantCursor++ % BAT_PALETTES.length;
      const p = BAT_PALETTES[variant];
      primaryColor = p.primary;
      secondaryColor = p.secondary;
      finColor = p.fin;
    } else if (species === 'autumnSquirrel') {
      variant = this.variantCursor++ % SQUIRREL_PALETTES.length;
      const p = SQUIRREL_PALETTES[variant];
      primaryColor = p.primary;
      secondaryColor = p.secondary;
      finColor = p.fin;
    } else if (species === 'gingerbreadMan') {
      variant = this.variantCursor++ % GINGERBREAD_PALETTES.length;
      const p = GINGERBREAD_PALETTES[variant];
      primaryColor = p.primary;
      secondaryColor = p.secondary;
      finColor = p.fin;
    } else if (species === 'christmasPenguin') {
      variant = this.variantCursor++ % PENGUIN_PALETTES.length;
      const p = PENGUIN_PALETTES[variant];
      primaryColor = p.primary;
      secondaryColor = p.secondary;
      finColor = p.fin;
    }

    const personality: FishPersonality =
      this.rng() < spec.curiousChance ? 'curious' : 'shy';

    const initSpeed = spec.baseSpeed * (isJelly ? 0.5 : 1);
    return {
      id: this.nextId++,
      species,
      personality,
      x,
      y,
      vx: Math.cos(heading) * initSpeed,
      vy: Math.sin(heading) * initSpeed,
      heading: normalizeAngle(heading),
      speed: spec.baseSpeed * (0.85 + this.rng() * 0.25),
      baseSpeed: spec.baseSpeed * (0.92 + this.rng() * 0.16),
      length: baseLength * scale,
      bodyHeight: baseBodyHeight * scale,
      segmentCount: spec.segmentCount,
      segmentSpacing: baseSegmentSpacing * scale,
      baseLength,
      baseBodyHeight,
      baseSegmentSpacing,
      segments,
      swimPhase: this.rng() * Math.PI * 2,
      turnRate: 0,
      wanderAngle: 0,
      wanderHeading: normalizeAngle(heading),
      wanderTimer: 0.8 + this.rng() * 2.0,
      preferredDepthMin: spec.depthMin,
      preferredDepthMax: spec.depthMax,
      variant,
      primaryColor,
      secondaryColor,
      finColor,
      reactionMode: 'none',
      reactionTimer: 0,
      reactionTargetX: x,
      reactionTargetY: y,
      opacity: fadeIn ? 0.05 : 1.0,
      leaving: false,
      leaveTargetX: x,
      mealTimes: [],
      waferNibbleAccum: 0,
      breathTimer: initialBreathTimer(species, this.rng),
      surfacingForAir: false,
      habitMode: isJelly && this.rng() < 0.5 ? 'sink' : 'none',
      habitTimer: isJelly ? 60 : 3 + this.rng() * 12,
      habitPlantId: null,
      habitRatio: 0.7,
      chaseTargetId: null,
    };
  }
}
