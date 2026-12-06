import { clamp } from '../engine/math';
import type { AquariumSettings } from '../types/aquarium';

const SETTINGS_STORAGE_KEY = 'aquarium_settings_v1';

export const DEFAULT_SETTINGS: AquariumSettings = {
  artStyle: 'realistic',
  density: 'normal',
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
};

/**
 * localStorage에서 사용자 설정을 안전하게 복원한다.
 * 기본 탭=유리 두드리기 원칙을 지키기 위해 feedingMode와 weatherPreview는 항상 초기값(꺼짐)으로 시작한다.
 */
export function loadSettings(): AquariumSettings {
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };

    const p = JSON.parse(raw) as Partial<AquariumSettings>;
    return {
      artStyle: p.artStyle === 'pixel' ? 'pixel' : 'realistic',
      density:
        p.density === 'low' || p.density === 'high' ? p.density : 'normal',
      airPumpStyle: p.airPumpStyle === 'house' ? 'house' : 'shell',
      seasonMode:
        p.seasonMode === 'spring' ||
        p.seasonMode === 'summer' ||
        p.seasonMode === 'autumn' ||
        p.seasonMode === 'winter'
          ? p.seasonMode
          : 'auto',
      lightingMode:
        p.lightingMode === 'morning' ||
        p.lightingMode === 'day' ||
        p.lightingMode === 'sunset' ||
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
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: AquariumSettings): void {
  try {
    const persisted = {
      artStyle: settings.artStyle,
      density: settings.density,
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
    };
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(persisted));
  } catch {
    // 저장소 접근 불가 시 조용히 무시
  }
}
