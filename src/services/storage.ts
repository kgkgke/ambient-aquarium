import {
  CLEANER_MAX_COUNTS,
  DEFAULT_CLEANER_COUNTS,
  DENSITY_CLEANER_PRESETS,
} from '../engine/cleanerSystem';
import {
  DEFAULT_FISH_COUNTS,
  DENSITY_FISH_PRESETS,
  FISH_MAX_COUNTS,
} from '../engine/fishSystem';
import { resolveSeason } from '../engine/ambienceSystem';
import { clamp } from '../engine/math';
import { alignThemeToSeason } from './seasonalSpecial';
import type {
  AquariumSettings,
  AquascapeTheme,
  CleanerCounts,
  CleanerKind,
  FishCounts,
  FishDensity,
  FishSpecies,
  WallpaperChangeIntervalMin,
  WallpaperChangeMode,
  WallpaperQuality,
} from '../types/aquarium';

const SETTINGS_STORAGE_KEY = 'aquarium_settings_v1';

const ALL_AQUASCAPE_THEMES: readonly AquascapeTheme[] = [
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
  'springBlossom',
  'springButterfly',
  'summerBeach',
  'summerResort',
  'autumnMaple',
  'autumnHalloween',
  'winterTree',
  'winterVillage',
];

function isAquascapeTheme(raw: unknown): raw is AquascapeTheme {
  return (
    typeof raw === 'string' &&
    (ALL_AQUASCAPE_THEMES as readonly string[]).includes(raw)
  );
}

function resolveAquascapeTheme(raw: unknown): AquascapeTheme {
  return isAquascapeTheme(raw) ? raw : 'planted';
}

function resolveExcludedRandomThemes(raw: unknown): AquascapeTheme[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<AquascapeTheme>();
  const out: AquascapeTheme[] = [];
  for (const item of raw) {
    if (isAquascapeTheme(item) && !seen.has(item)) {
      seen.add(item);
      out.push(item);
    }
  }
  return out;
}

function resolveWallpaperChangeMode(raw: unknown): WallpaperChangeMode {
  if (raw === 'onWake' || raw === 'interval' || raw === 'both' || raw === 'off') {
    return raw;
  }
  return 'off';
}

function resolveWallpaperInterval(raw: unknown): WallpaperChangeIntervalMin {
  if (raw === 5 || raw === 15 || raw === 30 || raw === 60) {
    return raw;
  }
  return 15;
}

function resolveWallpaperQuality(raw: unknown): WallpaperQuality {
  if (raw === 'eco' || raw === 'standard' || raw === 'high') {
    return raw;
  }
  return 'standard';
}

export const DEFAULT_SETTINGS: AquariumSettings = {
  artStyle: 'realistic',
  aquascapeTheme: 'planted',
  density: 'normal',
  fishCounts: { ...DEFAULT_FISH_COUNTS },
  cleanerCounts: { ...DEFAULT_CLEANER_COUNTS },
  airPumpStyle: 'shell',
  seasonMode: 'auto',
  lightingMode: 'auto',
  weatherMode: 'auto',
  weatherPreview: 'none',
  feedingMode: false,
  foodType: 'pellet',
  fpsMode: 60,
  soundMuted: false,
  volumeFountain: 0.45,
  volumeBubbles: 0.5,
  volumeRain: 0.55,
  volumeTap: 0.35,
  zoomScale: 1.0,
  creatureScale: 1.0,
  wallpaperChangeMode: 'off',
  wallpaperChangeIntervalMin: 15,
  wallpaperQuality: 'standard',
  wallpaperShuffleTheme: true,
  wallpaperShuffleCreatures: true,
  randomDensity: 'normal',
  excludedRandomThemes: [],
  nightNeonGlow: true,
  seasonalEventEnabled: true,
};

function resolveFishCounts(
  raw: Partial<Record<FishSpecies, unknown>> | undefined,
  density: FishDensity
): FishCounts {
  const base = raw ? DEFAULT_FISH_COUNTS : DENSITY_FISH_PRESETS[density];
  const speciesList = Object.keys(DEFAULT_FISH_COUNTS) as FishSpecies[];
  const out = { ...base };
  if (raw) {
    for (const species of speciesList) {
      const value = raw[species];
      if (typeof value === 'number' && Number.isFinite(value)) {
        out[species] = clamp(Math.round(value), 0, FISH_MAX_COUNTS[species]);
      }
    }
  }
  return out;
}

function resolveCleanerCounts(
  raw: Partial<Record<CleanerKind, unknown>> | undefined,
  density: FishDensity
): CleanerCounts {
  const base = raw ? DEFAULT_CLEANER_COUNTS : DENSITY_CLEANER_PRESETS[density];
  const kinds = Object.keys(DEFAULT_CLEANER_COUNTS) as CleanerKind[];
  const out = { ...base };
  if (raw) {
    for (const kind of kinds) {
      const value = raw[kind];
      if (typeof value === 'number' && Number.isFinite(value)) {
        out[kind] = clamp(Math.round(value), 0, CLEANER_MAX_COUNTS[kind]);
      }
    }
  }
  return out;
}

/**
 * localStorage에서 사용자 설정을 안전하게 복원한다.
 * 기본 탭=유리 두드리기 원칙을 지키기 위해 feedingMode와 weatherPreview는 항상 초기값(꺼짐)으로 시작한다.
 */
export function loadSettings(): AquariumSettings {
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) {
      return {
        ...DEFAULT_SETTINGS,
        fishCounts: { ...DEFAULT_FISH_COUNTS },
        cleanerCounts: { ...DEFAULT_CLEANER_COUNTS },
        excludedRandomThemes: [...DEFAULT_SETTINGS.excludedRandomThemes],
      };
    }

    const p = JSON.parse(raw) as Partial<AquariumSettings>;
    const density: FishDensity =
      p.density === 'low' || p.density === 'high' ? p.density : 'normal';

    const seasonalEventEnabled =
      typeof p.seasonalEventEnabled === 'boolean'
        ? p.seasonalEventEnabled
        : DEFAULT_SETTINGS.seasonalEventEnabled;
    const seasonMode: AquariumSettings['seasonMode'] =
      p.seasonMode === 'spring' ||
      p.seasonMode === 'summer' ||
      p.seasonMode === 'autumn' ||
      p.seasonMode === 'winter'
        ? p.seasonMode
        : 'auto';
    const rawTheme = resolveAquascapeTheme(p.aquascapeTheme);
    const activeSeason = resolveSeason(seasonMode);
    const aquascapeTheme = alignThemeToSeason(
      rawTheme,
      seasonalEventEnabled,
      activeSeason,
      'planted'
    );

    return {
      artStyle: p.artStyle === 'pixel' ? 'pixel' : 'realistic',
      aquascapeTheme,
      density,
      fishCounts: resolveFishCounts(
        p.fishCounts as Partial<Record<FishSpecies, unknown>> | undefined,
        density
      ),
      cleanerCounts: resolveCleanerCounts(
        p.cleanerCounts as Partial<Record<CleanerKind, unknown>> | undefined,
        density
      ),
      airPumpStyle: p.airPumpStyle === 'house' ? 'house' : 'shell',
      seasonMode,
      lightingMode:
        p.lightingMode === 'morning' ||
        p.lightingMode === 'day' ||
        p.lightingMode === 'sunset' ||
        p.lightingMode === 'evening' ||
        p.lightingMode === 'night'
          ? p.lightingMode
          : 'auto',
      weatherMode:
        p.weatherMode === 'clear' ||
        p.weatherMode === 'rain' ||
        p.weatherMode === 'snow'
          ? p.weatherMode
          : 'auto',
      weatherPreview: 'none',
      feedingMode: false,
      foodType: p.foodType === 'wafer' ? 'wafer' : 'pellet',
      fpsMode: p.fpsMode === 30 ? 30 : 60,
      soundMuted: Boolean(p.soundMuted),
      volumeFountain:
        typeof p.volumeFountain === 'number'
          ? clamp(p.volumeFountain, 0, 1)
          : DEFAULT_SETTINGS.volumeFountain,
      volumeBubbles:
        typeof p.volumeBubbles === 'number'
          ? clamp(p.volumeBubbles, 0, 1)
          : DEFAULT_SETTINGS.volumeBubbles,
      volumeRain:
        typeof p.volumeRain === 'number'
          ? clamp(p.volumeRain, 0, 1)
          : DEFAULT_SETTINGS.volumeRain,
      volumeTap:
        typeof p.volumeTap === 'number'
          ? clamp(p.volumeTap, 0, 1)
          : DEFAULT_SETTINGS.volumeTap,
      zoomScale:
        typeof p.zoomScale === 'number'
          ? clamp(p.zoomScale, 0.4, 2.5)
          : DEFAULT_SETTINGS.zoomScale,
      creatureScale:
        typeof p.creatureScale === 'number'
          ? clamp(p.creatureScale, 0.4, 2.5)
          : DEFAULT_SETTINGS.creatureScale,
      wallpaperChangeMode: resolveWallpaperChangeMode(p.wallpaperChangeMode),
      wallpaperChangeIntervalMin: resolveWallpaperInterval(p.wallpaperChangeIntervalMin),
      wallpaperQuality: resolveWallpaperQuality(p.wallpaperQuality),
      wallpaperShuffleTheme:
        typeof p.wallpaperShuffleTheme === 'boolean'
          ? p.wallpaperShuffleTheme
          : DEFAULT_SETTINGS.wallpaperShuffleTheme,
      wallpaperShuffleCreatures:
        typeof p.wallpaperShuffleCreatures === 'boolean'
          ? p.wallpaperShuffleCreatures
          : DEFAULT_SETTINGS.wallpaperShuffleCreatures,
      randomDensity:
        p.randomDensity === 'low' ||
        p.randomDensity === 'normal' ||
        p.randomDensity === 'high'
          ? p.randomDensity
          : density,
      excludedRandomThemes: resolveExcludedRandomThemes(p.excludedRandomThemes),
      nightNeonGlow:
        typeof p.nightNeonGlow === 'boolean'
          ? p.nightNeonGlow
          : DEFAULT_SETTINGS.nightNeonGlow,
      seasonalEventEnabled,
    };
  } catch {
    return {
      ...DEFAULT_SETTINGS,
      fishCounts: { ...DEFAULT_FISH_COUNTS },
      cleanerCounts: { ...DEFAULT_CLEANER_COUNTS },
      excludedRandomThemes: [...DEFAULT_SETTINGS.excludedRandomThemes],
    };
  }
}

export function saveSettings(settings: AquariumSettings): void {
  try {
    const persisted = {
      artStyle: settings.artStyle,
      aquascapeTheme: settings.aquascapeTheme,
      density: settings.density,
      fishCounts: settings.fishCounts,
      cleanerCounts: settings.cleanerCounts,
      airPumpStyle: settings.airPumpStyle,
      seasonMode: settings.seasonMode,
      lightingMode: settings.lightingMode,
      weatherMode: settings.weatherMode,
      foodType: settings.foodType,
      fpsMode: settings.fpsMode,
      soundMuted: settings.soundMuted,
      volumeFountain: settings.volumeFountain,
      volumeBubbles: settings.volumeBubbles,
      volumeRain: settings.volumeRain,
      volumeTap: settings.volumeTap,
      zoomScale: settings.zoomScale,
      creatureScale: settings.creatureScale,
      wallpaperChangeMode: settings.wallpaperChangeMode,
      wallpaperChangeIntervalMin: settings.wallpaperChangeIntervalMin,
      wallpaperQuality: settings.wallpaperQuality,
      wallpaperShuffleTheme: settings.wallpaperShuffleTheme,
      wallpaperShuffleCreatures: settings.wallpaperShuffleCreatures,
      randomDensity: settings.randomDensity,
      excludedRandomThemes: settings.excludedRandomThemes,
      nightNeonGlow: settings.nightNeonGlow,
      seasonalEventEnabled: settings.seasonalEventEnabled,
    };
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(persisted));
  } catch {
    // 저장소 접근 불가 시 조용히 무시
  }
}
