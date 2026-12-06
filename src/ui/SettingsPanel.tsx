import { useCallback, useEffect, useRef } from 'react';
import type {
  AirPumpStyle,
  AquariumSettings,
  ArtStyle,
  FishDensity,
  FoodType,
  FpsMode,
  LightingMode,
  ResolvedLighting,
  ResolvedSeason,
  SeasonMode,
  WeatherMode,
} from '../types/aquarium';

interface SettingsPanelProps {
  isOpen: boolean;
  settings: AquariumSettings;
  resolvedSeason: ResolvedSeason;
  resolvedLighting: ResolvedLighting;
  onClose: () => void;
  onUpdateSettings: (patch: Partial<AquariumSettings>) => void;
}

const AUTO_HIDE_MS = 5000;

const SEASON_LABELS: Record<ResolvedSeason, string> = {
  spring: '봄',
  summer: '여름',
  autumn: '가을',
  winter: '겨울',
};

const LIGHTING_LABELS: Record<ResolvedLighting, string> = {
  morning: '아침',
  day: '낮',
  sunset: '노을',
  night: '야간 무드등',
};

/**
 * 5초간 입력이 없으면 자동으로 닫히는 한국어 수조 설정 패널.
 */
export function SettingsPanel({
  isOpen,
  settings,
  resolvedSeason,
  resolvedLighting,
  onClose,
  onUpdateSettings,
}: SettingsPanelProps) {
  const timerRef = useRef<number | null>(null);

  const resetAutoHideTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    timerRef.current = window.setTimeout(() => {
      onClose();
    }, AUTO_HIDE_MS);
  }, [onClose]);

  useEffect(() => {
    if (!isOpen) {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      return;
    }

    resetAutoHideTimer();
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else {
        resetAutoHideTimer();
      }
    };
    window.addEventListener('keydown', handleKey);

    return () => {
      window.removeEventListener('keydown', handleKey);
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [isOpen, onClose, resetAutoHideTimer]);

  if (!isOpen) return null;

  const artStyleOptions: Array<{ value: ArtStyle; label: string }> = [
    { value: 'realistic', label: '사실적' },
    { value: 'pixel', label: '픽셀화' },
  ];

  const densityOptions: Array<{ value: FishDensity; label: string }> = [
    { value: 'low', label: '적음' },
    { value: 'normal', label: '보통' },
    { value: 'high', label: '많음' },
  ];

  const airPumpOptions: Array<{ value: AirPumpStyle; label: string }> = [
    { value: 'shell', label: '미니어처 조개' },
    { value: 'house', label: '미니어처 집' },
  ];

  const seasonOptions: Array<{ value: SeasonMode; label: string }> = [
    { value: 'auto', label: '자동' },
    { value: 'spring', label: '봄' },
    { value: 'summer', label: '여름' },
    { value: 'autumn', label: '가을' },
    { value: 'winter', label: '겨울' },
  ];

  const lightingOptions: Array<{ value: LightingMode; label: string }> = [
    { value: 'auto', label: '자동(시간대 연동)' },
    { value: 'morning', label: '아침' },
    { value: 'day', label: '낮' },
    { value: 'sunset', label: '노을' },
    { value: 'night', label: '야간 무드등' },
  ];

  const weatherOptions: Array<{ value: WeatherMode; label: string }> = [
    { value: 'clear', label: '맑음' },
    { value: 'rain', label: '비' },
    { value: 'snow', label: '눈' },
  ];

  const foodOptions: Array<{ value: FoodType; label: string }> = [
    { value: 'pellet', label: '알갱이 먹이' },
    { value: 'wafer', label: '벽면 태블릿 먹이' },
  ];

  const fpsOptions: Array<{ value: FpsMode; label: string }> = [
    { value: 60, label: '60fps' },
    { value: 30, label: '30fps 절전' },
  ];

  return (
    <div
      id="settings-backdrop"
      className="settings-backdrop"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <aside
        id="settings-panel"
        className="settings-panel"
        aria-label="수조 설정"
        onPointerDown={resetAutoHideTimer}
        onClick={resetAutoHideTimer}
        onWheel={resetAutoHideTimer}
      >
        <div className="settings-header">
          <div className="settings-title-group">
            <h2 className="settings-title">수조 설정</h2>
            <p className="settings-subtitle">5초간 입력이 없으면 자동으로 닫힙니다</p>
          </div>
          <button
            id="settings-close-button"
            type="button"
            className="settings-close-btn"
            aria-label="설정 닫기"
            onClick={onClose}
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <section className="settings-section">
          <span className="settings-label">그래픽 모드</span>
          <div className="segmented-group" role="group" aria-label="그래픽 모드 선택">
            {artStyleOptions.map((opt) => (
              <button
                key={opt.value}
                id={`art-style-${opt.value}`}
                type="button"
                className={`segmented-btn ${settings.artStyle === opt.value ? 'is-selected' : ''}`}
                onClick={() => {
                  resetAutoHideTimer();
                  onUpdateSettings({ artStyle: opt.value });
                }}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </section>

        <section className="settings-section">
          <span className="settings-label">기포기 장식</span>
          <div className="segmented-group" role="group" aria-label="기포기 장식 선택">
            {airPumpOptions.map((opt) => (
              <button
                key={opt.value}
                id={`air-pump-${opt.value}`}
                type="button"
                className={`segmented-btn ${settings.airPumpStyle === opt.value ? 'is-selected' : ''}`}
                onClick={() => {
                  resetAutoHideTimer();
                  onUpdateSettings({ airPumpStyle: opt.value });
                }}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </section>

        <section className="settings-section">
          <div className="settings-section-row">
            <span className="settings-label">계절</span>
            <span className="settings-status-pill">적용 중: {SEASON_LABELS[resolvedSeason]}</span>
          </div>
          <div className="segmented-group-wrap" role="group" aria-label="계절 선택">
            {seasonOptions.map((opt) => (
              <button
                key={opt.value}
                id={`season-${opt.value}`}
                type="button"
                className={`segmented-btn ${settings.seasonMode === opt.value ? 'is-selected' : ''}`}
                onClick={() => {
                  resetAutoHideTimer();
                  onUpdateSettings({ seasonMode: opt.value });
                }}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </section>

        <section className="settings-section">
          <div className="settings-section-row">
            <span className="settings-label">조명</span>
            <span className="settings-status-pill">적용 중: {LIGHTING_LABELS[resolvedLighting]}</span>
          </div>
          <div className="segmented-group-wrap" role="group" aria-label="조명 선택">
            {lightingOptions.map((opt) => (
              <button
                key={opt.value}
                id={`lighting-${opt.value}`}
                type="button"
                className={`segmented-btn ${settings.lightingMode === opt.value ? 'is-selected' : ''}`}
                onClick={() => {
                  resetAutoHideTimer();
                  onUpdateSettings({ lightingMode: opt.value });
                }}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </section>

        <section className="settings-section">
          <span className="settings-label">날씨</span>
          <div className="segmented-group" role="group" aria-label="날씨 선택">
            {weatherOptions.map((opt) => (
              <button
                key={opt.value}
                id={`weather-${opt.value}`}
                type="button"
                className={`segmented-btn ${settings.weatherMode === opt.value ? 'is-selected' : ''}`}
                onClick={() => {
                  resetAutoHideTimer();
                  onUpdateSettings({ weatherMode: opt.value });
                }}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </section>

        <section className="settings-section">
          <div className="settings-section-row">
            <span className="settings-label">먹이 주기 모드</span>
            <button
              id="feeding-mode-toggle"
              type="button"
              className={`toggle-pill ${settings.feedingMode ? 'is-on' : ''}`}
              aria-pressed={settings.feedingMode}
              onClick={() => {
                resetAutoHideTimer();
                onUpdateSettings({ feedingMode: !settings.feedingMode });
              }}
            >
              <span className="toggle-dot" aria-hidden="true" />
              <span>{settings.feedingMode ? '켜짐' : '꺼짐'}</span>
            </button>
          </div>

          <div className="segmented-group" role="group" aria-label="먹이 종류 선택">
            {foodOptions.map((opt) => (
              <button
                key={opt.value}
                id={`food-type-${opt.value}`}
                type="button"
                className={`segmented-btn ${settings.foodType === opt.value ? 'is-selected' : ''}`}
                disabled={!settings.feedingMode}
                onClick={() => {
                  resetAutoHideTimer();
                  onUpdateSettings({ foodType: opt.value });
                }}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <p className="settings-hint">
            기본 탭은 유리 두드리기입니다. 먹이 주기 모드를 켜면 화면을 탭해 선택한 먹이를 줄 수 있어요.
          </p>
        </section>

        <section className="settings-section">
          <span className="settings-label">물고기 밀도</span>
          <div className="segmented-group" role="group" aria-label="물고기 밀도 선택">
            {densityOptions.map((opt) => (
              <button
                key={opt.value}
                id={`density-${opt.value}`}
                type="button"
                className={`segmented-btn ${settings.density === opt.value ? 'is-selected' : ''}`}
                onClick={() => {
                  resetAutoHideTimer();
                  onUpdateSettings({ density: opt.value });
                }}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </section>

        <section className="settings-section">
          <span className="settings-label">프레임 속도</span>
          <div className="segmented-group" role="group" aria-label="프레임 속도 선택">
            {fpsOptions.map((opt) => (
              <button
                key={opt.value}
                id={`fps-mode-${opt.value}`}
                type="button"
                className={`segmented-btn ${settings.fpsMode === opt.value ? 'is-selected' : ''}`}
                onClick={() => {
                  resetAutoHideTimer();
                  onUpdateSettings({ fpsMode: opt.value });
                }}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </section>

        <div className="settings-footer-note">
          화면 어느 곳이든 2초간 길게 누르면 설정 창을 다시 열 수 있습니다.
        </div>
      </aside>
    </div>
  );
}
