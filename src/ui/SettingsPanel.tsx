import { useCallback, useEffect, useRef, useState } from 'react';
import {
  CLEANER_MAX_COUNTS,
  DENSITY_CLEANER_PRESETS,
} from '../engine/cleanerSystem';
import {
  DENSITY_FISH_PRESETS,
  FISH_MAX_COUNTS,
} from '../engine/fishSystem';
import {
  maskFishCountsForSeasonalMode,
  SEASON_EVENT_LABELS,
  SEASONAL_SPECIES_BY_SEASON,
  SEASONAL_THEMES_BY_SEASON,
} from '../services/seasonalSpecial';
import type {
  AirPumpStyle,
  AquariumSettings,
  AquascapeTheme,
  ArtStyle,
  CleanerKind,
  FishDensity,
  FishSpecies,
  FoodType,
  FpsMode,
  GeocodingResult,
  LightingMode,
  ResolvedLighting,
  ResolvedSeason,
  SeasonMode,
  WallpaperChangeIntervalMin,
  WallpaperChangeMode,
  WallpaperQuality,
  WeatherMode,
  WeatherPreviewMode,
} from '../types/aquarium';
import { searchCities } from '../services/weatherService';

interface SettingsPanelProps {
  isOpen: boolean;
  settings: AquariumSettings;
  resolvedSeason: ResolvedSeason;
  resolvedLighting: ResolvedLighting;
  weatherStatusText: string;
  wakeLockActive: boolean;
  isFullscreen: boolean;
  fullscreenSupported: boolean;
  canSetLiveWallpaper?: boolean;
  onOpenLiveWallpaperPicker?: () => void;
  onPreviewRandomScene: () => void;
  onApplyCurrentSeasonSpecial: () => void;
  onClose: () => void;
  onUpdateSettings: (patch: Partial<AquariumSettings>) => void;
  onToggleFullscreen: () => void;
  onUseGeolocation: () => void;
  onSelectCity: (city: GeocodingResult) => void;
}

const AUTO_HIDE_MS = 5000;

const AQUASCAPE_LABELS: Record<AquascapeTheme, string> = {
  coral: '화려한 산호',
  wood: '유목 숲',
  rock: '바위 협곡',
  planted: '수초 정원',
  classic: '일반 어항',
  dutch: '단풍 수초',
  moonStone: '초승달 바위',
  forest: '수중 나무숲',
  meadow: '구름 초원',
  neonCoral: '네온 리프',
  deepReef: '심해 산호',
  neonRock: '블루 네온석',
  iwagumi: '이와구미 잔디',
  reedStream: '물풀 계곡',
  paludarium: '열대 뿌리굴',
  springBlossom: '🌸 벚꽃 정원',
  springButterfly: '🦋 나비 꽃밭',
  summerBeach: '🏖️ 트로피칼 비치',
  summerResort: '🌴 야자수 리조트',
  autumnMaple: '🍁 단풍 숲길',
  autumnHalloween: '🎃 할로윈 나이트',
  winterTree: '🎄 크리스마스 트리',
  winterVillage: '⛄ 산타 마을',
};

const AQUASCAPE_DESCRIPTIONS: Record<AquascapeTheme, string> = {
  coral: '깊은 산호초 동굴과 다채로운 산호·일렁이는 말미잘이 어우러진 화려한 수조입니다.',
  wood: '수면까지 뻗은 가지유목 아치와 이끼, 붉은 포인트 수초가 있는 자연스러운 숲 어항입니다.',
  rock: '중앙 협곡을 여는 웅장한 화산석 봉우리와 밝은 모래길이 돋보이는 암석 어항입니다.',
  planted: '풍성한 녹색·마젠타 수초 언덕과 연두빛 전경 카펫이 조화로운 더치 수초 정원입니다.',
  classic: '여백이 넓고 잔잔해 물고기 움직임이 또렷이 보이는 깔끔한 기본 어항입니다.',
  dutch: '루비 레드·골드 오렌지·라임 그린 수초가 층층이 어우러진 화려한 네덜란드식 수초 수조입니다.',
  moonStone: '어두운 큐브 수조 속 스포트라이트 아래 초승달 화산석과 풍성한 이끼·수초가 빛나는 감성 어항입니다.',
  forest: '높게 뻗은 이끼 나무 기둥들과 세이류 바위, 중앙 모래길이 깊은 숲속을 연상시키는 아쿠아스케이프입니다.',
  meadow: '파스텔 하늘 아래 두둥실 뜬 흰 구름과 초록 잔디 언덕 위 작은 분재 나무가 있는 힐링 초원 어항입니다.',
  neonCoral: '칠흑 같은 배경과 흰 산호사 위에 형광빛 산호·조개·말미잘이 화려하게 빛나는 리프 수조입니다.',
  deepReef: '깊은 밤바다의 코발트빛 조명 아래 튜브 스펀지와 에메랄드 사슴뿔 산호가 우아한 심해 수조입니다.',
  neonRock: '푸른 LED 조명과 겹겹이 쌓인 판상 바위, 파스텔 자갈과 형광 보라 수초가 돋보이는 아쿠아룸입니다.',
  iwagumi: '검은 배경을 가르는 선명한 연두빛 잔디 언덕과 웅장한 청회색 세이류석의 정통 이와구미 수조입니다.',
  reedStream: '맑고 밝은 물빛을 따라 길게 뻗어 흐르는 물풀과 이끼 낀 검은 용암석이 어우러진 맑은 계곡 어항입니다.',
  paludarium: '에메랄드빛 열대 동굴 창을 감싸며 쏟아지는 거대한 뿌리 유목과 양치류 이끼의 팔루다리움입니다.',
  springBlossom: '봄바람에 흩날릴 듯 화사한 벚꽃 아치와 분홍 꽃구름, 석등이 어우러진 벚꽃 정원입니다.',
  springButterfly: '싱그러운 꽃 아치와 파스텔 초원 위를 봄 나비와 꿀벌 요정이 노니는 봄꽃 수조입니다.',
  summerBeach: '청량한 에메랄드 바다와 줄무늬 파라솔, 서핑보드, 비치볼이 반기는 트로피칼 해변입니다.',
  summerResort: '야자수 아래 따뜻한 등불이 켜진 수상 방갈로와 목조 부두의 남국 바캉스 리조트입니다.',
  autumnMaple: '붉고 황금빛 단풍나무와 아치형 목조 다리, 낙엽 융단이 어우러진 고즈넉한 가을 숲길입니다.',
  autumnHalloween: '보름달 아래 박쥐와 유령 저택, 미소 짓는 호박 랜턴, 마녀의 가마솥이 빛나는 할로윈 수조입니다.',
  winterTree: '오로라와 눈 덮인 설산 앞, 황금 별과 선물 상자로 화려하게 꾸며진 크리스마스 트리 수조입니다.',
  winterVillage: '눈 덮인 지붕 위로 따뜻한 불빛이 새어 나오는 아늑한 산타 마을과 가로등 광장 수조입니다.',
};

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
  evening: '저녁',
  night: '밤 (무드등)',
};

/**
 * 5초간 입력이 없으면 자동으로 닫히는 한국어 수조 설정 패널.
 * 도시 검색창 입력 중에는 자동 닫힘 타이머를 일시 정지해 입력 편의를 보장한다.
 */
export function SettingsPanel({
  isOpen,
  settings,
  resolvedSeason,
  resolvedLighting,
  weatherStatusText,
  wakeLockActive,
  isFullscreen,
  fullscreenSupported,
  canSetLiveWallpaper = false,
  onOpenLiveWallpaperPicker,
  onPreviewRandomScene,
  onApplyCurrentSeasonSpecial,
  onClose,
  onUpdateSettings,
  onToggleFullscreen,
  onUseGeolocation,
  onSelectCity,
}: SettingsPanelProps) {
  const timerRef = useRef<number | null>(null);
  const inputFocusedRef = useRef(false);
  const longPressTimerRef = useRef<number | null>(null);
  const longPressStartRef = useRef<{ x: number; y: number } | null>(null);
  const longPressTriggeredRef = useRef<AquascapeTheme | null>(null);

  const [cityQuery, setCityQuery] = useState('');
  const [cityResults, setCityResults] = useState<GeocodingResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchMessage, setSearchMessage] = useState<string | null>(null);

  const clearAutoHideTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const clearLongPressTimer = useCallback(() => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    longPressStartRef.current = null;
  }, []);

  const resetAutoHideTimer = useCallback(() => {
    clearAutoHideTimer();
    if (inputFocusedRef.current) return;
    timerRef.current = window.setTimeout(() => {
      onClose();
    }, AUTO_HIDE_MS);
  }, [clearAutoHideTimer, onClose]);

  const toggleRandomExcludedTheme = useCallback(
    (theme: AquascapeTheme) => {
      resetAutoHideTimer();
      const exists = settings.excludedRandomThemes.includes(theme);
      const nextExcluded = exists
        ? settings.excludedRandomThemes.filter((t) => t !== theme)
        : [...settings.excludedRandomThemes, theme];
      onUpdateSettings({ excludedRandomThemes: nextExcluded });
    },
    [onUpdateSettings, resetAutoHideTimer, settings.excludedRandomThemes]
  );

  useEffect(() => {
    if (!isOpen) {
      clearAutoHideTimer();
      clearLongPressTimer();
      longPressTriggeredRef.current = null;
      inputFocusedRef.current = false;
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
      clearAutoHideTimer();
      clearLongPressTimer();
    };
  }, [isOpen, onClose, resetAutoHideTimer, clearAutoHideTimer, clearLongPressTimer]);

  const handleCitySearch = async (e: React.FormEvent) => {
    e.preventDefault();
    resetAutoHideTimer();
    const q = cityQuery.trim();
    if (!q) {
      setSearchMessage('도시 이름을 입력해 주세요.');
      setCityResults([]);
      return;
    }
    setSearching(true);
    setSearchMessage(null);
    try {
      const results = await searchCities(q);
      setCityResults(results);
      if (results.length === 0) {
        setSearchMessage('검색 결과가 없습니다.');
      }
    } catch {
      setCityResults([]);
      setSearchMessage('네트워크 오류로 도시를 검색할 수 없습니다.');
    } finally {
      setSearching(false);
    }
  };

  if (!isOpen) return null;

  const artStyleOptions: Array<{ value: ArtStyle; label: string }> = [
    { value: 'realistic', label: '사실적' },
    { value: 'pixel', label: '픽셀화' },
  ];

  const aquascapeOptions: Array<{ value: AquascapeTheme; label: string }> = [
    { value: 'planted', label: '수초 정원' },
    { value: 'dutch', label: '단풍 수초' },
    { value: 'moonStone', label: '초승달 바위' },
    { value: 'forest', label: '수중 나무숲' },
    { value: 'meadow', label: '구름 초원' },
    { value: 'neonCoral', label: '네온 리프' },
    { value: 'deepReef', label: '심해 산호' },
    { value: 'neonRock', label: '블루 네온석' },
    { value: 'iwagumi', label: '이와구미 잔디' },
    { value: 'reedStream', label: '물풀 계곡' },
    { value: 'paludarium', label: '열대 뿌리굴' },
    { value: 'coral', label: '화려한 산호' },
    { value: 'wood', label: '유목 숲' },
    { value: 'rock', label: '바위 협곡' },
    { value: 'classic', label: '일반 어항' },
  ];

  const activeSeasonalAquascapeOptions: Array<{
    value: AquascapeTheme;
    label: string;
  }> = SEASONAL_THEMES_BY_SEASON[resolvedSeason].map((theme) => ({
    value: theme,
    label: AQUASCAPE_LABELS[theme],
  }));

  const wallpaperModeOptions: Array<{ value: WallpaperChangeMode; label: string }> = [
    { value: 'off', label: '꺼짐' },
    { value: 'onWake', label: '화면 켤 때' },
    { value: 'interval', label: '시간마다' },
    { value: 'both', label: '둘 다' },
  ];

  const wallpaperIntervalOptions: Array<{ value: WallpaperChangeIntervalMin; label: string }> = [
    { value: 5, label: '5분' },
    { value: 15, label: '15분' },
    { value: 30, label: '30분' },
    { value: 60, label: '60분' },
  ];

  const wallpaperQualityOptions: Array<{ value: WallpaperQuality; label: string }> = [
    { value: 'eco', label: '절전' },
    { value: 'standard', label: '표준' },
    { value: 'high', label: '고화질' },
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
    { value: 'evening', label: '저녁' },
    { value: 'night', label: '밤 (무드등)' },
  ];

  const weatherOptions: Array<{ value: WeatherMode; label: string }> = [
    { value: 'auto', label: '일기예보 자동' },
    { value: 'clear', label: '맑음' },
    { value: 'rain', label: '비' },
    { value: 'snow', label: '눈' },
  ];

  const previewOptions: Array<{ value: WeatherPreviewMode; label: string }> = [
    { value: 'none', label: '미리보기 꺼짐' },
    { value: 'rain', label: '비 미리보기' },
    { value: 'snow', label: '눈 미리보기' },
  ];

  const foodOptions: Array<{ value: FoodType; label: string }> = [
    { value: 'pellet', label: '알갱이 먹이' },
    { value: 'wafer', label: '벽면 태블릿 먹이' },
  ];

  const fpsOptions: Array<{ value: FpsMode; label: string }> = [
    { value: 60, label: '60fps' },
    { value: 30, label: '30fps 절전' },
  ];

  const freshwaterFishItems: Array<{ key: FishSpecies; label: string }> = [
    { key: 'neonTetra', label: '네온 테트라' },
    { key: 'guppy', label: '구피' },
    { key: 'angelfish', label: '엔젤피시' },
    { key: 'betta', label: '베타' },
    { key: 'hastatus', label: '하스타투스' },
    { key: 'zebraDanio', label: '제브라 다니오' },
    { key: 'redPlaty', label: '선셋 플래티' },
    { key: 'rasbora', label: '하레퀸 라스보라' },
    { key: 'rummyNose', label: '러미노즈 테트라' },
    { key: 'rainbowfish', label: '보세마니 레인보우' },
    { key: 'goldfish', label: '금붕어' },
    { key: 'koi', label: '비단잉어' },
    { key: 'pearlGourami', label: '펄 구라미' },
    { key: 'ramirezi', label: '블루 라미레지' },
  ];

  const reefFishItems: Array<{ key: FishSpecies; label: string }> = [
    { key: 'clownfish', label: '크라운피시 (니모)' },
    { key: 'blueTang', label: '블루탱' },
    { key: 'yellowTang', label: '옐로우탱' },
    { key: 'butterflyfish', label: '나비고기' },
    { key: 'moorishIdol', label: '깃대돔' },
    { key: 'mandarinFish', label: '만다린피시' },
  ];

  const specialCreatureItems: Array<{ key: FishSpecies; label: string }> = [
    { key: 'jellyfishLong', label: '긴촉수 해파리' },
    { key: 'jellyfishChubby', label: '통통 점박이 해파리' },
    { key: 'jellyfishMoon', label: '보름달 해파리 (촉수 없음)' },
    { key: 'seahorse', label: '해마' },
    { key: 'miniTurtle', label: '미니 거북이' },
  ];

  const seasonalCreatureLabels: Record<string, string> = {
    springButterfly: '봄 나비',
    blossomSprite: '벚꽃 물고기',
    honeyBee: '꿀벌 요정',
    springLadybug: '무당벌레 요정',
    tulipFairy: '튤립 요정',
    summerDuck: '튜브 오리',
    vacationDolphin: '바캉스 돌고래',
    tropicalRay: '만타 가오리',
    beachStarfish: '선글라스 불가사리',
    snorkelWhale: '바캉스 아기 고래',
    mapleFish: '단풍잎 물고기',
    halloweenGhost: '꼬마 유령',
    pumpkinLantern: '호박 랜턴',
    halloweenBat: '할로윈 박쥐',
    autumnSquirrel: '도토리 다람쥐',
    santaSleigh: '산타 썰매',
    reindeer: '루돌프 순록',
    snowmanBuddy: '눈사람 요정',
    gingerbreadMan: '진저브레드 쿠키',
    christmasPenguin: '산타 펭귄',
  };

  const bottomCleanerItems: Array<{ key: CleanerKind; label: string }> = [
    { key: 'corydoras', label: '코리도라스' },
    { key: 'shrimp', label: '새우 (3색)' },
    { key: 'snail', label: '달팽이' },
  ];

  const effectiveFishCounts = maskFishCountsForSeasonalMode(
    settings.fishCounts,
    settings.seasonalEventEnabled,
    resolvedSeason
  );

  const visibleThemesCount =
    aquascapeOptions.length +
    (settings.seasonalEventEnabled ? activeSeasonalAquascapeOptions.length : 0);
  const visibleThemeSet = new Set<AquascapeTheme>([
    ...aquascapeOptions.map((o) => o.value),
    ...(settings.seasonalEventEnabled
      ? activeSeasonalAquascapeOptions.map((o) => o.value)
      : []),
  ]);
  const visibleExcludedCount = settings.excludedRandomThemes.filter((t) =>
    visibleThemeSet.has(t)
  ).length;

  const totalCreatures =
    (Object.keys(FISH_MAX_COUNTS) as FishSpecies[]).reduce(
      (sum, k) => sum + effectiveFishCounts[k],
      0
    ) +
    (Object.keys(CLEANER_MAX_COUNTS) as CleanerKind[]).reduce(
      (sum, k) => sum + settings.cleanerCounts[k],
      0
    );

  const matchesPreset = (d: FishDensity) => {
    const presetCounts = maskFishCountsForSeasonalMode(
      DENSITY_FISH_PRESETS[d],
      settings.seasonalEventEnabled,
      resolvedSeason
    );
    return (
      (Object.keys(FISH_MAX_COUNTS) as FishSpecies[]).every(
        (k) => effectiveFishCounts[k] === presetCounts[k]
      ) &&
      (Object.keys(CLEANER_MAX_COUNTS) as CleanerKind[]).every(
        (k) => settings.cleanerCounts[k] === DENSITY_CLEANER_PRESETS[d][k]
      )
    );
  };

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

        {canSetLiveWallpaper && (
          <section className="settings-section">
            <div className="settings-section-row">
              <span className="settings-label">갤럭시 라이브 배경화면</span>
              <span className="settings-status-pill">안드로이드 전용</span>
            </div>
            <button
              id="set-live-wallpaper-button"
              type="button"
              className="action-chip-btn wallpaper-primary-btn"
              onClick={() => {
                resetAutoHideTimer();
                onOpenLiveWallpaperPicker?.();
              }}
            >
              배경화면으로 설정하기
            </button>
            <p className="settings-hint">
              현재 설정한 어항 디자인·물고기·계절·조명 상태가 홈화면과 잠금화면 배경에 그대로 반영됩니다.
            </p>
          </section>
        )}

        <section className="settings-section">
          <div className="settings-section-row">
            <span className="settings-label">전체화면</span>
            <button
              id="fullscreen-toggle"
              type="button"
              className={`toggle-pill ${isFullscreen ? 'is-on' : ''}`}
              aria-pressed={isFullscreen}
              disabled={!fullscreenSupported}
              onClick={() => {
                resetAutoHideTimer();
                onToggleFullscreen();
              }}
            >
              <span className="toggle-dot" aria-hidden="true" />
              <span>
                {!fullscreenSupported ? '미지원' : isFullscreen ? '켜짐' : '꺼짐'}
              </span>
            </button>
          </div>
          <p className="settings-hint">
            우측 상단 전체화면 아이콘이나 키보드 F 키로도 언제든 전환할 수 있습니다.
          </p>
        </section>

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
          <div className="settings-section-row">
            <span className="settings-label">사계절 특별 이벤트</span>
            <button
              id="seasonal-event-toggle"
              type="button"
              className={`toggle-pill ${settings.seasonalEventEnabled ? 'is-on' : ''}`}
              aria-pressed={settings.seasonalEventEnabled}
              onClick={() => {
                resetAutoHideTimer();
                onUpdateSettings({
                  seasonalEventEnabled: !settings.seasonalEventEnabled,
                });
              }}
            >
              <span className="toggle-dot" aria-hidden="true" />
              <span>{settings.seasonalEventEnabled ? '켜짐' : '꺼짐'}</span>
            </button>
          </div>
          {settings.seasonalEventEnabled ? (
            <>
              <div className="settings-section-row">
                <span className="settings-status-pill">
                  {SEASON_EVENT_LABELS[resolvedSeason]}
                </span>
                <button
                  id="apply-current-season-special"
                  type="button"
                  className="action-chip-btn"
                  onClick={() => {
                    resetAutoHideTimer();
                    onApplyCurrentSeasonSpecial();
                  }}
                >
                  {SEASON_LABELS[resolvedSeason]} 특별 수조 바로 적용
                </button>
              </div>
              <p className="settings-hint">
                현재 계절에 맞는 특별 테마 2종과 특별 생물 5종이 자동으로 표시되며 선택·랜덤 재생(개체수 포함)에 반영됩니다.
              </p>
            </>
          ) : (
            <p className="settings-hint">
              사계절 특별 테마와 특별 생물이 숨겨지고 일반 수조 15종과 일반 어종만 표시됩니다.
            </p>
          )}
        </section>

        <section className="settings-section">
          <div className="settings-section-row">
            <span className="settings-label">어항 디자인</span>
            <span className="settings-status-pill">
              적용 중: {AQUASCAPE_LABELS[settings.aquascapeTheme]}
            </span>
          </div>
          <div className="segmented-group-wrap" role="group" aria-label="어항 디자인 선택">
            {aquascapeOptions.map((opt) => {
              const isSelected = settings.aquascapeTheme === opt.value;
              const isExcluded = settings.excludedRandomThemes.includes(opt.value);
              return (
                <button
                  key={opt.value}
                  id={`aquascape-${opt.value}`}
                  type="button"
                  title={
                    isExcluded
                      ? `${opt.label} (랜덤 재생 제외됨 · 길게 눌러 다시 포함)`
                      : `${opt.label} (길게 눌러 랜덤 재생에서 제외)`
                  }
                  aria-label={isExcluded ? `${opt.label} (랜덤 재생 제외됨)` : opt.label}
                  className={`segmented-btn ${isSelected ? 'is-selected' : ''} ${
                    isExcluded ? 'is-random-excluded' : ''
                  }`}
                  onPointerDown={(e) => {
                    if (e.pointerType === 'mouse' && e.button !== 0) return;
                    resetAutoHideTimer();
                    clearLongPressTimer();
                    longPressTriggeredRef.current = null;
                    longPressStartRef.current = { x: e.clientX, y: e.clientY };
                    longPressTimerRef.current = window.setTimeout(() => {
                      longPressTimerRef.current = null;
                      longPressStartRef.current = null;
                      longPressTriggeredRef.current = opt.value;
                      try {
                        navigator.vibrate?.(20);
                      } catch {
                        // 진동 API 미지원 환경 무시
                      }
                      toggleRandomExcludedTheme(opt.value);
                    }, 450);
                  }}
                  onPointerMove={(e) => {
                    const start = longPressStartRef.current;
                    if (!start) return;
                    const dx = e.clientX - start.x;
                    const dy = e.clientY - start.y;
                    if (dx * dx + dy * dy > 100) {
                      clearLongPressTimer();
                    }
                  }}
                  onPointerUp={clearLongPressTimer}
                  onPointerCancel={clearLongPressTimer}
                  onPointerLeave={clearLongPressTimer}
                  onContextMenu={(e) => e.preventDefault()}
                  onClick={() => {
                    resetAutoHideTimer();
                    if (longPressTriggeredRef.current === opt.value) {
                      longPressTriggeredRef.current = null;
                      return;
                    }
                    longPressTriggeredRef.current = null;
                    onUpdateSettings({ aquascapeTheme: opt.value });
                  }}
                >
                  {opt.label}
                  {isExcluded && (
                    <span className="theme-excluded-icon" aria-hidden="true">
                      ✕
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          {settings.seasonalEventEnabled && (
            <>
              <div className="slider-sublabel">
                사계절 특별 테마 · {SEASON_EVENT_LABELS[resolvedSeason]}
              </div>
              <div className="segmented-group-wrap" role="group" aria-label="사계절 특별 테마 선택">
                {activeSeasonalAquascapeOptions.map((opt) => {
                  const isSelected = settings.aquascapeTheme === opt.value;
                  const isExcluded = settings.excludedRandomThemes.includes(opt.value);
                  return (
                    <button
                      key={opt.value}
                      id={`aquascape-${opt.value}`}
                      type="button"
                      title={
                        isExcluded
                          ? `${opt.label} (랜덤 재생 제외됨 · 길게 눌러 다시 포함)`
                          : `${opt.label} (길게 눌러 랜덤 재생에서 제외)`
                      }
                      aria-label={isExcluded ? `${opt.label} (랜덤 재생 제외됨)` : opt.label}
                      className={`segmented-btn ${isSelected ? 'is-selected' : ''} ${
                        isExcluded ? 'is-random-excluded' : ''
                      }`}
                      onPointerDown={(e) => {
                        if (e.pointerType === 'mouse' && e.button !== 0) return;
                        resetAutoHideTimer();
                        clearLongPressTimer();
                        longPressTriggeredRef.current = null;
                        longPressStartRef.current = { x: e.clientX, y: e.clientY };
                        longPressTimerRef.current = window.setTimeout(() => {
                          longPressTimerRef.current = null;
                          longPressStartRef.current = null;
                          longPressTriggeredRef.current = opt.value;
                          try {
                            navigator.vibrate?.(20);
                          } catch {
                            // 진동 API 미지원 환경 무시
                          }
                          toggleRandomExcludedTheme(opt.value);
                        }, 450);
                      }}
                      onPointerMove={(e) => {
                        const start = longPressStartRef.current;
                        if (!start) return;
                        const dx = e.clientX - start.x;
                        const dy = e.clientY - start.y;
                        if (dx * dx + dy * dy > 100) {
                          clearLongPressTimer();
                        }
                      }}
                      onPointerUp={clearLongPressTimer}
                      onPointerCancel={clearLongPressTimer}
                      onPointerLeave={clearLongPressTimer}
                      onContextMenu={(e) => e.preventDefault()}
                      onClick={() => {
                        resetAutoHideTimer();
                        if (longPressTriggeredRef.current === opt.value) {
                          longPressTriggeredRef.current = null;
                          return;
                        }
                        longPressTriggeredRef.current = null;
                        onUpdateSettings({
                          seasonalEventEnabled: true,
                          aquascapeTheme: opt.value,
                        });
                      }}
                    >
                      {opt.label}
                      {isExcluded && (
                        <span className="theme-excluded-icon" aria-hidden="true">
                          ✕
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </>
          )}
          <p className="settings-hint">{AQUASCAPE_DESCRIPTIONS[settings.aquascapeTheme]}</p>
          <div className="theme-random-summary-row">
            <p className="settings-hint">
              {visibleExcludedCount > 0
                ? `랜덤 제외 ${visibleExcludedCount}개 · 랜덤 대상 ${
                    visibleThemesCount - visibleExcludedCount
                  }개 (길게 눌러 토글)`
                : '배경을 길게 누르면 랜덤 재생에서 제외하거나 다시 포함할 수 있습니다.'}
            </p>
            {visibleExcludedCount > 0 && (
              <button
                id="reset-excluded-themes"
                type="button"
                className="action-chip-btn"
                onClick={() => {
                  resetAutoHideTimer();
                  onUpdateSettings({ excludedRandomThemes: [] });
                }}
              >
                모두 포함
              </button>
            )}
          </div>
        </section>

        <section className="settings-section">
          <div className="settings-section-row">
            <span className="settings-label">화면 배율 · 생물 크기</span>
            <button
              id="reset-scales-button"
              type="button"
              className="action-chip-btn"
              onClick={() => {
                resetAutoHideTimer();
                onUpdateSettings({ zoomScale: 1.0, creatureScale: 1.0 });
              }}
            >
              100% 초기화
            </button>
          </div>
          <div className="slider-list">
            <label className="species-slider-row" htmlFor="zoom-scale-slider">
              <span>어항 확대/축소</span>
              <input
                id="zoom-scale-slider"
                type="range"
                min={40}
                max={250}
                step={5}
                value={Math.round(settings.zoomScale * 100)}
                className="volume-slider"
                onChange={(e) => {
                  resetAutoHideTimer();
                  onUpdateSettings({ zoomScale: Number(e.target.value) / 100 });
                }}
              />
              <span className="slider-value">{Math.round(settings.zoomScale * 100)}%</span>
            </label>

            <label className="species-slider-row" htmlFor="creature-scale-slider">
              <span>생물 크기 비율</span>
              <input
                id="creature-scale-slider"
                type="range"
                min={40}
                max={250}
                step={5}
                value={Math.round(settings.creatureScale * 100)}
                className="volume-slider"
                onChange={(e) => {
                  resetAutoHideTimer();
                  onUpdateSettings({ creatureScale: Number(e.target.value) / 100 });
                }}
              />
              <span className="slider-value">{Math.round(settings.creatureScale * 100)}%</span>
            </label>
          </div>
        </section>

        <section className="settings-section">
          <div className="settings-section-row">
            <span className="settings-label">배경화면 화질</span>
            <span className="settings-status-pill">
              {settings.wallpaperQuality === 'eco'
                ? '절전 · 1.35×'
                : settings.wallpaperQuality === 'high'
                  ? '네이티브 고화질'
                  : '표준 · 균형'}
            </span>
          </div>

          <div className="segmented-group" role="group" aria-label="배경화면 화질 선택">
            {wallpaperQualityOptions.map((opt) => (
              <button
                key={opt.value}
                id={`wallpaper-quality-${opt.value}`}
                type="button"
                className={`segmented-btn ${settings.wallpaperQuality === opt.value ? 'is-selected' : ''}`}
                onClick={() => {
                  resetAutoHideTimer();
                  onUpdateSettings({ wallpaperQuality: opt.value });
                }}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <p className="settings-hint">
            {settings.wallpaperQuality === 'eco'
              ? '배터리·발열을 최소화합니다 (최대 1.35× / 85만 픽셀 · 캐시 1280px).'
              : settings.wallpaperQuality === 'high'
                ? '앱 실행 화면과 동일한 기기 원본 해상도로 선명하게 표시합니다 (배터리·메모리 사용량 증가).'
                : '선명도와 배터리 효율의 균형을 맞춥니다 (최대 2× / 약 FHD · 캐시 1920px).'}
          </p>
        </section>

        <section className="settings-section">
          <div className="settings-section-row">
            <span className="settings-label">배경화면 자동 변화</span>
            <button
              id="preview-random-scene"
              type="button"
              className="action-chip-btn"
              onClick={() => {
                resetAutoHideTimer();
                onPreviewRandomScene();
              }}
            >
              랜덤 조합 미리보기
            </button>
          </div>

          <div className="segmented-group-wrap" role="group" aria-label="배경화면 자동 변화 방식">
            {wallpaperModeOptions.map((opt) => (
              <button
                key={opt.value}
                id={`wallpaper-change-mode-${opt.value}`}
                type="button"
                className={`segmented-btn ${settings.wallpaperChangeMode === opt.value ? 'is-selected' : ''}`}
                onClick={() => {
                  resetAutoHideTimer();
                  onUpdateSettings({ wallpaperChangeMode: opt.value });
                }}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {(settings.wallpaperChangeMode === 'interval' ||
            settings.wallpaperChangeMode === 'both') && (
            <div className="segmented-group" role="group" aria-label="배경화면 자동 변화 간격">
              {wallpaperIntervalOptions.map((opt) => (
                <button
                  key={opt.value}
                  id={`wallpaper-interval-${opt.value}`}
                  type="button"
                  className={`segmented-btn ${settings.wallpaperChangeIntervalMin === opt.value ? 'is-selected' : ''}`}
                  onClick={() => {
                    resetAutoHideTimer();
                    onUpdateSettings({ wallpaperChangeIntervalMin: opt.value });
                  }}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}

          <div className="settings-section-row">
            <span className="settings-hint">배경 테마 랜덤 변경</span>
            <button
              id="wallpaper-shuffle-theme"
              type="button"
              className={`toggle-pill ${settings.wallpaperShuffleTheme ? 'is-on' : ''}`}
              aria-pressed={settings.wallpaperShuffleTheme}
              onClick={() => {
                resetAutoHideTimer();
                onUpdateSettings({ wallpaperShuffleTheme: !settings.wallpaperShuffleTheme });
              }}
            >
              <span className="toggle-dot" aria-hidden="true" />
              <span>{settings.wallpaperShuffleTheme ? '켜짐' : '꺼짐'}</span>
            </button>
          </div>

          <div className="settings-section-row">
            <span className="settings-hint">어종 · 개체수 랜덤 변경</span>
            <button
              id="wallpaper-shuffle-creatures"
              type="button"
              className={`toggle-pill ${settings.wallpaperShuffleCreatures ? 'is-on' : ''}`}
              aria-pressed={settings.wallpaperShuffleCreatures}
              onClick={() => {
                resetAutoHideTimer();
                onUpdateSettings({ wallpaperShuffleCreatures: !settings.wallpaperShuffleCreatures });
              }}
            >
              <span className="toggle-dot" aria-hidden="true" />
              <span>{settings.wallpaperShuffleCreatures ? '켜짐' : '꺼짐'}</span>
            </button>
          </div>

          <div className="settings-section-row">
            <span className="settings-hint">랜덤 조합 기본 생물 수</span>
          </div>
          <div className="segmented-group" role="group" aria-label="랜덤 조합 기본 생물 수 선택">
            {densityOptions.map((opt) => (
              <button
                key={opt.value}
                id={`random-density-${opt.value}`}
                type="button"
                className={`segmented-btn ${settings.randomDensity === opt.value ? 'is-selected' : ''}`}
                aria-pressed={settings.randomDensity === opt.value}
                onClick={() => {
                  resetAutoHideTimer();
                  onUpdateSettings({ randomDensity: opt.value });
                }}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <p className="settings-hint">
            라이브 배경화면에서 화면을 껐다 켜거나 지정한 시간마다 저장 설정을 덮어쓰지 않고 테마와 생물 조합이 자동으로 바뀝니다.
            {visibleExcludedCount > 0
              ? ` (현재 랜덤 테마 ${visibleThemesCount - visibleExcludedCount}/${visibleThemesCount}종 활성)`
              : ''}
          </p>
        </section>

        <section className="settings-section">
          <div className="settings-section-row">
            <span className="settings-label">물고기 · 생물 개체수</span>
            <span className="settings-status-pill">총 {totalCreatures}마리</span>
          </div>
          <div className="segmented-group" role="group" aria-label="개체수 프리셋 선택">
            {densityOptions.map((opt) => (
              <button
                key={opt.value}
                id={`density-${opt.value}`}
                type="button"
                className={`segmented-btn ${matchesPreset(opt.value) ? 'is-selected' : ''}`}
                onClick={() => {
                  resetAutoHideTimer();
                  onUpdateSettings({
                    density: opt.value,
                    fishCounts: { ...DENSITY_FISH_PRESETS[opt.value] },
                    cleanerCounts: { ...DENSITY_CLEANER_PRESETS[opt.value] },
                  });
                }}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="slider-list">
            <div className="slider-sublabel">담수 관상어</div>
            {freshwaterFishItems.map((item) => {
              const count = settings.fishCounts[item.key];
              return (
                <label
                  key={item.key}
                  className="species-slider-row"
                  htmlFor={`count-fish-${item.key}`}
                >
                  <span>{item.label}</span>
                  <input
                    id={`count-fish-${item.key}`}
                    type="range"
                    min={0}
                    max={FISH_MAX_COUNTS[item.key]}
                    step={1}
                    value={count}
                    className="volume-slider"
                    onChange={(e) => {
                      resetAutoHideTimer();
                      onUpdateSettings({
                        fishCounts: {
                          ...settings.fishCounts,
                          [item.key]: Number(e.target.value),
                        },
                      });
                    }}
                  />
                  <span className="slider-value">
                    {count === 0 ? '없음' : `${count}마리`}
                  </span>
                </label>
              );
            })}

            <label className="species-slider-row" htmlFor="count-cleaner-pleco">
              <span>안시</span>
              <input
                id="count-cleaner-pleco"
                type="range"
                min={0}
                max={CLEANER_MAX_COUNTS.pleco}
                step={1}
                value={settings.cleanerCounts.pleco}
                className="volume-slider"
                onChange={(e) => {
                  resetAutoHideTimer();
                  onUpdateSettings({
                    cleanerCounts: {
                      ...settings.cleanerCounts,
                      pleco: Number(e.target.value),
                    },
                  });
                }}
              />
              <span className="slider-value">
                {settings.cleanerCounts.pleco === 0
                  ? '없음'
                  : `${settings.cleanerCounts.pleco}마리`}
              </span>
            </label>

            <div className="slider-sublabel">산호초 관상어</div>
            {reefFishItems.map((item) => {
              const count = settings.fishCounts[item.key];
              return (
                <label
                  key={item.key}
                  className="species-slider-row"
                  htmlFor={`count-fish-${item.key}`}
                >
                  <span>{item.label}</span>
                  <input
                    id={`count-fish-${item.key}`}
                    type="range"
                    min={0}
                    max={FISH_MAX_COUNTS[item.key]}
                    step={1}
                    value={count}
                    className="volume-slider"
                    onChange={(e) => {
                      resetAutoHideTimer();
                      onUpdateSettings({
                        fishCounts: {
                          ...settings.fishCounts,
                          [item.key]: Number(e.target.value),
                        },
                      });
                    }}
                  />
                  <span className="slider-value">
                    {count === 0 ? '없음' : `${count}마리`}
                  </span>
                </label>
              );
            })}

            <div className="slider-sublabel">바닥 · 청소 생물</div>
            {bottomCleanerItems.map((item) => {
              const count = settings.cleanerCounts[item.key];
              return (
                <label
                  key={item.key}
                  className="species-slider-row"
                  htmlFor={`count-cleaner-${item.key}`}
                >
                  <span>{item.label}</span>
                  <input
                    id={`count-cleaner-${item.key}`}
                    type="range"
                    min={0}
                    max={CLEANER_MAX_COUNTS[item.key]}
                    step={1}
                    value={count}
                    className="volume-slider"
                    onChange={(e) => {
                      resetAutoHideTimer();
                      onUpdateSettings({
                        cleanerCounts: {
                          ...settings.cleanerCounts,
                          [item.key]: Number(e.target.value),
                        },
                      });
                    }}
                  />
                  <span className="slider-value">
                    {count === 0 ? '없음' : `${count}마리`}
                  </span>
                </label>
              );
            })}

            <div className="slider-sublabel">해파리 · 해마 · 특수 생물</div>
            {specialCreatureItems.map((item) => {
              const count = settings.fishCounts[item.key];
              return (
                <label
                  key={item.key}
                  className="species-slider-row"
                  htmlFor={`count-fish-${item.key}`}
                >
                  <span>{item.label}</span>
                  <input
                    id={`count-fish-${item.key}`}
                    type="range"
                    min={0}
                    max={FISH_MAX_COUNTS[item.key]}
                    step={1}
                    value={count}
                    className="volume-slider"
                    onChange={(e) => {
                      resetAutoHideTimer();
                      onUpdateSettings({
                        fishCounts: {
                          ...settings.fishCounts,
                          [item.key]: Number(e.target.value),
                        },
                      });
                    }}
                  />
                  <span className="slider-value">
                    {count === 0 ? '없음' : `${count}마리`}
                  </span>
                </label>
              );
            })}

            {settings.seasonalEventEnabled && (
              <>
                <div className="slider-sublabel">
                  사계절 특별 생물 · {SEASON_EVENT_LABELS[resolvedSeason]}
                </div>
                {SEASONAL_SPECIES_BY_SEASON[resolvedSeason].map((speciesKey) => {
                  const count = settings.fishCounts[speciesKey];
                  const label = seasonalCreatureLabels[speciesKey] ?? speciesKey;
                  return (
                    <label
                      key={speciesKey}
                      className="species-slider-row"
                      htmlFor={`count-fish-${speciesKey}`}
                    >
                      <span>{label}</span>
                      <input
                        id={`count-fish-${speciesKey}`}
                        type="range"
                        min={0}
                        max={FISH_MAX_COUNTS[speciesKey]}
                        step={1}
                        value={count}
                        className="volume-slider"
                        onChange={(e) => {
                          resetAutoHideTimer();
                          onUpdateSettings({
                            seasonalEventEnabled: true,
                            fishCounts: {
                              ...settings.fishCounts,
                              [speciesKey]: Number(e.target.value),
                            },
                          });
                        }}
                      />
                      <span className="slider-value">
                        {count === 0 ? '없음' : `${count}마리`}
                      </span>
                    </label>
                  );
                })}
                <p className="settings-hint">
                  아래 &apos;계절&apos; 설정을 변경하면 해당 계절에 맞는 특별 생물만 표시됩니다.
                </p>
              </>
            )}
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
          <div className="settings-section-row">
            <span className="settings-hint">저녁·야간 형광 발광</span>
            <button
              id="night-neon-glow-toggle"
              type="button"
              className={`toggle-pill ${settings.nightNeonGlow ? 'is-on' : ''}`}
              aria-pressed={settings.nightNeonGlow}
              onClick={() => {
                resetAutoHideTimer();
                onUpdateSettings({ nightNeonGlow: !settings.nightNeonGlow });
              }}
            >
              <span className="toggle-dot" aria-hidden="true" />
              <span>{settings.nightNeonGlow ? '켜짐' : '꺼짐'}</span>
            </button>
          </div>
          <p className="settings-hint">
            저녁에는 살짝, 밤(무드등)에는 더 선명하게 네온테트라와 해파리가 은은하게 빛납니다.
          </p>
        </section>

        <section className="settings-section">
          <span className="settings-label">날씨</span>
          <div className="segmented-group-wrap" role="group" aria-label="날씨 선택">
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

          <div id="weather-status-text" className="weather-status-box">
            {weatherStatusText}
          </div>

          <form className="location-row" onSubmit={handleCitySearch}>
            <button
              id="use-geolocation-button"
              type="button"
              className="action-chip-btn"
              onClick={() => {
                resetAutoHideTimer();
                onUseGeolocation();
              }}
            >
              현재 위치
            </button>
            <input
              id="city-search-input"
              type="text"
              className="city-search-input"
              value={cityQuery}
              placeholder="도시 검색 (예: 서울, 부산)"
              onFocus={() => {
                inputFocusedRef.current = true;
                clearAutoHideTimer();
              }}
              onBlur={() => {
                inputFocusedRef.current = false;
                resetAutoHideTimer();
              }}
              onChange={(e) => {
                setCityQuery(e.target.value);
                clearAutoHideTimer();
              }}
            />
            <button
              id="city-search-submit"
              type="submit"
              className="action-chip-btn"
              disabled={searching}
            >
              {searching ? '검색 중' : '검색'}
            </button>
          </form>

          {searchMessage && (
            <p className="settings-hint">{searchMessage}</p>
          )}

          {cityResults.length > 0 && (
            <div className="city-results-list" role="listbox" aria-label="도시 검색 결과">
              {cityResults.map((city) => (
                <button
                  key={city.id}
                  type="button"
                  className="city-result-item"
                  onClick={() => {
                    onSelectCity(city);
                    setCityResults([]);
                    setSearchMessage(null);
                    resetAutoHideTimer();
                  }}
                >
                  <span>{city.name}</span>
                  <span className="city-result-sub">
                    {[city.admin1, city.country].filter(Boolean).join(', ')}
                  </span>
                </button>
              ))}
            </div>
          )}

          <div className="segmented-group" role="group" aria-label="날씨 강제 미리보기">
            {previewOptions.map((opt) => (
              <button
                key={opt.value}
                id={`weather-preview-${opt.value}`}
                type="button"
                className={`segmented-btn ${settings.weatherPreview === opt.value ? 'is-selected' : ''}`}
                onClick={() => {
                  resetAutoHideTimer();
                  onUpdateSettings({ weatherPreview: opt.value });
                }}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="attribution-row">
            <a
              id="open-meteo-attribution"
              className="attribution-link"
              href="https://open-meteo.com/"
              target="_blank"
              rel="noopener noreferrer"
            >
              Weather data by Open-Meteo.com
            </a>
            <span>CC BY 4.0 · 비상업적 용도</span>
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
            기본 탭은 유리 두드리기입니다. 벽면 태블릿은 최대 5개(대용량 3배), 알갱이 먹이도 대용량(2회분)으로 늘었으며, 생물은 2분 내 최대 3회만 먹어 배부르면 무리하게 쫓지 않습니다.
          </p>
        </section>

        <section className="settings-section">
          <div className="settings-section-row">
            <span className="settings-label">성능 및 사운드</span>
            <button
              id="sound-mute-toggle"
              type="button"
              className={`toggle-pill ${!settings.soundMuted ? 'is-on' : ''}`}
              aria-pressed={!settings.soundMuted}
              onClick={() => {
                resetAutoHideTimer();
                onUpdateSettings({ soundMuted: !settings.soundMuted });
              }}
            >
              <span className="toggle-dot" aria-hidden="true" />
              <span>{settings.soundMuted ? '음소거' : '소리 켜짐'}</span>
            </button>
          </div>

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

          <div className="slider-list">
            <label className="slider-row" htmlFor="volume-fountain">
              <span>분수 (3종 랜덤)</span>
              <input
                id="volume-fountain"
                type="range"
                min={0}
                max={100}
                value={Math.round(settings.volumeFountain * 100)}
                className="volume-slider"
                onChange={(e) => {
                  resetAutoHideTimer();
                  onUpdateSettings({ volumeFountain: Number(e.target.value) / 100 });
                }}
              />
              <span className="slider-value">{Math.round(settings.volumeFountain * 100)}%</span>
            </label>

            <label className="slider-row" htmlFor="volume-bubbles">
              <span>기포</span>
              <input
                id="volume-bubbles"
                type="range"
                min={0}
                max={100}
                value={Math.round(settings.volumeBubbles * 100)}
                className="volume-slider"
                onChange={(e) => {
                  resetAutoHideTimer();
                  onUpdateSettings({ volumeBubbles: Number(e.target.value) / 100 });
                }}
              />
              <span className="slider-value">{Math.round(settings.volumeBubbles * 100)}%</span>
            </label>

            <label className="slider-row" htmlFor="volume-rain">
              <span>빗소리</span>
              <input
                id="volume-rain"
                type="range"
                min={0}
                max={100}
                value={Math.round(settings.volumeRain * 100)}
                className="volume-slider"
                onChange={(e) => {
                  resetAutoHideTimer();
                  onUpdateSettings({ volumeRain: Number(e.target.value) / 100 });
                }}
              />
              <span className="slider-value">{Math.round(settings.volumeRain * 100)}%</span>
            </label>

            <label className="slider-row" htmlFor="volume-tap">
              <span>터치음</span>
              <input
                id="volume-tap"
                type="range"
                min={0}
                max={100}
                value={Math.round(settings.volumeTap * 100)}
                className="volume-slider"
                onChange={(e) => {
                  resetAutoHideTimer();
                  onUpdateSettings({ volumeTap: Number(e.target.value) / 100 });
                }}
              />
              <span className="slider-value">{Math.round(settings.volumeTap * 100)}%</span>
            </label>
          </div>

          <div id="wake-lock-status" className="wake-lock-badge">
            {wakeLockActive ? '화면 꺼짐 방지: 켜짐' : '화면 꺼짐 방지: 꺼짐'}
          </div>
        </section>

        <div className="settings-footer-note">
          화면 어느 곳이든 2초간 길게 누르면 설정 창을 다시 열 수 있습니다.
        </div>
      </aside>
    </div>
  );
}
