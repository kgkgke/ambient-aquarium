import { clamp, lerp } from './math';
import type {
  LightingMode,
  LightingVisuals,
  ResolvedLighting,
  ResolvedSeason,
  SeasonMode,
  SeasonPalette,
} from '../types/aquarium';

/**
 * 4계절 수초/부상수초/물 색온도 팔레트 정의.
 */
export const SEASON_PALETTES: Record<ResolvedSeason, SeasonPalette> = {
  spring: {
    id: 'spring',
    waterTop: '#145464',
    waterMid: '#0f4455',
    waterDeep: '#072432',
    waterBottom: '#04141e',
    topGlowRgb: [112, 224, 224],
    rayRgb: [186, 246, 240],
    causticsRgb: [176, 244, 242],
    sandTop: '#7a725a',
    sandMid: '#5a5342',
    sandDeep: '#38342a',
    sandBottom: '#1c1d19',
    sandBack: '#293e3e',
    sandRim: 'rgba(198, 226, 204, 0.26)',
    vallisDark: '#266f53',
    vallisLight: '#68cb8f',
    swordDark: '#2a774b',
    swordLight: '#76d48a',
    fernDark: '#286c4d',
    fernLight: '#5ec083',
    rotalaStem: '#3b8c5c',
    rotalaLeaf: '#7ed592',
    floatingLight: '#6bc46e',
    floatingDark: '#4da35b',
    floatingRoot: 'rgba(204, 232, 182, 0.44)',
    blossomAccent: '#f2adc0',
    pixelPalette: {
      waterBands: ['#145464', '#0f4253', '#092e3e', '#051a26'],
      sandBands: ['#7a725a', '#554f3f', '#323027'],
      plantColors: ['#276f50', '#4eab74', '#7fd896'],
      floatingColors: ['#6bc46e', '#4b9c59'],
      blossom: '#f2adc0',
    },
  },
  summer: {
    id: 'summer',
    waterTop: '#11506b',
    waterMid: '#0c3f59',
    waterDeep: '#07293c',
    waterBottom: '#041624',
    topGlowRgb: [92, 214, 232],
    rayRgb: [168, 240, 248],
    causticsRgb: [164, 240, 248],
    sandTop: '#706a54',
    sandMid: '#524d3e',
    sandDeep: '#333128',
    sandBottom: '#181a17',
    sandBack: '#22383c',
    sandRim: 'rgba(176, 220, 216, 0.24)',
    vallisDark: '#19584a',
    vallisLight: '#41ac7e',
    swordDark: '#1c5d41',
    swordLight: '#4cb976',
    fernDark: '#1d5843',
    fernLight: '#3fa16d',
    rotalaStem: '#266c51',
    rotalaLeaf: '#52bd84',
    floatingLight: '#4ea862',
    floatingDark: '#35844c',
    floatingRoot: 'rgba(186, 222, 174, 0.40)',
    blossomAccent: null,
    pixelPalette: {
      waterBands: ['#11506b', '#0c3f59', '#082c40', '#051826'],
      sandBands: ['#706a54', '#4f4a3b', '#2f2d25'],
      plantColors: ['#1b5845', '#348e67', '#53be86'],
      floatingColors: ['#4ea862', '#338049'],
      blossom: null,
    },
  },
  autumn: {
    id: 'autumn',
    waterTop: '#164552',
    waterMid: '#103542',
    waterDeep: '#08212b',
    waterBottom: '#041219',
    topGlowRgb: [176, 194, 152],
    rayRgb: [236, 214, 174],
    causticsRgb: [220, 214, 178],
    sandTop: '#78654a',
    sandMid: '#5a4a36',
    sandDeep: '#382f23',
    sandBottom: '#1c1813',
    sandBack: '#303431',
    sandRim: 'rgba(218, 198, 158, 0.24)',
    vallisDark: '#6c502c',
    vallisLight: '#c4863c',
    swordDark: '#7c3c28',
    swordLight: '#df9a43',
    fernDark: '#664e2b',
    fernLight: '#b57b3b',
    rotalaStem: '#7c452d',
    rotalaLeaf: '#d85f42',
    floatingLight: '#c97e38',
    floatingDark: '#a55033',
    floatingRoot: 'rgba(218, 194, 148, 0.38)',
    blossomAccent: null,
    pixelPalette: {
      waterBands: ['#164552', '#103542', '#09232d', '#05141b'],
      sandBands: ['#78654a', '#574734', '#332a1f'],
      plantColors: ['#773b27', '#c47937', '#e2a349'],
      floatingColors: ['#cf853c', '#a75134'],
      blossom: null,
    },
  },
  winter: {
    id: 'winter',
    waterTop: '#123e54',
    waterMid: '#0d3144',
    waterDeep: '#071f2d',
    waterBottom: '#04111a',
    topGlowRgb: [174, 224, 240],
    rayRgb: [212, 238, 248],
    causticsRgb: [198, 232, 245],
    sandTop: '#626d6e',
    sandMid: '#485254',
    sandDeep: '#2c3437',
    sandBottom: '#161b1e',
    sandBack: '#26343c',
    sandRim: 'rgba(216, 238, 245, 0.28)',
    vallisDark: '#2c616c',
    vallisLight: '#88c1cb',
    swordDark: '#306972',
    swordLight: '#a1d4dc',
    fernDark: '#2b5b66',
    fernLight: '#76b3be',
    rotalaStem: '#3b737f',
    rotalaLeaf: '#bcdde4',
    floatingLight: '#78aeb8',
    floatingDark: '#528794',
    floatingRoot: 'rgba(208, 232, 240, 0.40)',
    blossomAccent: null,
    pixelPalette: {
      waterBands: ['#123e54', '#0d3144', '#082130', '#04131d'],
      sandBands: ['#626d6e', '#465052', '#293134'],
      plantColors: ['#2e636e', '#65a3af', '#b2dae2'],
      floatingColors: ['#82b8c2', '#558a96'],
      blossom: null,
    },
  },
};

const LIGHTING_TARGETS: Record<ResolvedLighting, LightingVisuals> = {
  morning: {
    airTopRgb: [10, 22, 42],
    airBotRgb: [28, 52, 82],
    tintRgb: [110, 176, 236],
    tintAlpha: 0.16,
    rayAlpha: 0.56,
    causticsAlpha: 0.11,
    moonAlpha: 0,
    nightFactor: 0.18,
    creatureVeilAlpha: 0.12,
    houseGlowAlpha: 0.42,
    luminanceDimAlpha: 0.24,
  },
  day: {
    airTopRgb: [5, 16, 25],
    airBotRgb: [12, 37, 52],
    tintRgb: [195, 245, 250],
    tintAlpha: 0.03,
    rayAlpha: 0.94,
    causticsAlpha: 0.19,
    moonAlpha: 0,
    nightFactor: 0,
    creatureVeilAlpha: 0,
    houseGlowAlpha: 0,
    luminanceDimAlpha: 0,
  },
  sunset: {
    airTopRgb: [36, 14, 24],
    airBotRgb: [112, 38, 36],
    tintRgb: [236, 86, 62],
    tintAlpha: 0.28,
    rayAlpha: 0.62,
    causticsAlpha: 0.10,
    moonAlpha: 0,
    nightFactor: 0.22,
    creatureVeilAlpha: 0.14,
    houseGlowAlpha: 0.85,
    luminanceDimAlpha: 0.20,
  },
  evening: {
    airTopRgb: [5, 11, 22],
    airBotRgb: [12, 23, 40],
    tintRgb: [12, 28, 52],
    tintAlpha: 0.30,
    rayAlpha: 0.18,
    causticsAlpha: 0.05,
    moonAlpha: 0.42,
    nightFactor: 0.62,
    creatureVeilAlpha: 0.42,
    houseGlowAlpha: 0.92,
    luminanceDimAlpha: 0.46,
  },
  night: {
    airTopRgb: [1, 3, 7],
    airBotRgb: [2, 6, 13],
    tintRgb: [3, 9, 20],
    tintAlpha: 0.56,
    rayAlpha: 0.04,
    causticsAlpha: 0.015,
    moonAlpha: 0.58,
    nightFactor: 1.0,
    creatureVeilAlpha: 0.78,
    houseGlowAlpha: 1.0,
    luminanceDimAlpha: 0.78,
  },
};

function cloneLighting(src: LightingVisuals): LightingVisuals {
  return {
    airTopRgb: [...src.airTopRgb],
    airBotRgb: [...src.airBotRgb],
    tintRgb: [...src.tintRgb],
    tintAlpha: src.tintAlpha,
    rayAlpha: src.rayAlpha,
    causticsAlpha: src.causticsAlpha,
    moonAlpha: src.moonAlpha,
    nightFactor: src.nightFactor,
    creatureVeilAlpha: src.creatureVeilAlpha,
    houseGlowAlpha: src.houseGlowAlpha,
    luminanceDimAlpha: src.luminanceDimAlpha,
  };
}

export function rgbString(rgb: [number, number, number], alpha = 1): string {
  const r = Math.round(rgb[0]);
  const g = Math.round(rgb[1]);
  const b = Math.round(rgb[2]);
  if (alpha >= 0.999) {
    return `rgb(${r}, ${g}, ${b})`;
  }
  return `rgba(${r}, ${g}, ${b}, ${clamp(alpha, 0, 1).toFixed(3)})`;
}

/**
 * 시스템 날짜 기준으로 4계절을 판정한다.
 * 3~5월: 봄, 6~8월: 여름, 9~11월: 가을, 12~2월: 겨울
 */
export function resolveSeason(mode: SeasonMode, date = new Date()): ResolvedSeason {
  if (mode !== 'auto') return mode;
  const month = date.getMonth() + 1;
  if (month >= 3 && month <= 5) return 'spring';
  if (month >= 6 && month <= 8) return 'summer';
  if (month >= 9 && month <= 11) return 'autumn';
  return 'winter';
}

/**
 * 일출/일몰 시각(분 단위)을 기준으로 현재 시간대(아침/낮/노을/저녁/밤) 조명을 판정한다.
 * 기본값은 일출 06:30(390분), 일몰 18:30(1110분).
 */
export function resolveLighting(
  mode: LightingMode,
  date = new Date(),
  sunriseMin = 390,
  sunsetMin = 1110
): ResolvedLighting {
  if (mode !== 'auto') return mode;
  const nowMin = date.getHours() * 60 + date.getMinutes();

  const morningStart = sunriseMin - 60;
  const morningEnd = sunriseMin + 120;
  const sunsetStart = Math.max(morningEnd, sunsetMin - 120);
  const sunsetEnd = Math.min(1440, sunsetMin + 60);

  if (nowMin >= morningStart && nowMin < morningEnd) return 'morning';
  if (nowMin >= morningEnd && nowMin < sunsetStart) return 'day';
  if (nowMin >= sunsetStart && nowMin < sunsetEnd) return 'sunset';
  if (nowMin >= sunsetEnd) return 'evening';
  return 'night';
}

/**
 * 계절 팔레트 및 시간대 조명의 부드러운 전환 보간을 관리하는 시스템.
 */
export class AmbienceSystem {
  public seasonMode: SeasonMode = 'auto';
  public lightingMode: LightingMode = 'auto';

  public resolvedSeason: ResolvedSeason;
  public resolvedLighting: ResolvedLighting;
  public palette: SeasonPalette;
  public visuals: LightingVisuals;

  /** 일출/일몰 분 단위 기준 (마일스톤 3 Open-Meteo 연동 대비) */
  private sunriseMin = 390;
  private sunsetMin = 1110;
  private clockCheckTimer = 0;

  constructor(
    initialSeasonMode: SeasonMode = 'auto',
    initialLightingMode: LightingMode = 'auto'
  ) {
    this.seasonMode = initialSeasonMode;
    this.lightingMode = initialLightingMode;

    const now = new Date();
    this.resolvedSeason = resolveSeason(this.seasonMode, now);
    this.resolvedLighting = resolveLighting(
      this.lightingMode,
      now,
      this.sunriseMin,
      this.sunsetMin
    );
    this.palette = SEASON_PALETTES[this.resolvedSeason];
    this.visuals = cloneLighting(LIGHTING_TARGETS[this.resolvedLighting]);
  }

  public setSeasonMode(mode: SeasonMode): void {
    this.seasonMode = mode;
    this.resolvedSeason = resolveSeason(mode, new Date());
    this.palette = SEASON_PALETTES[this.resolvedSeason];
  }

  public setLightingMode(mode: LightingMode): void {
    this.lightingMode = mode;
    this.resolvedLighting = resolveLighting(
      mode,
      new Date(),
      this.sunriseMin,
      this.sunsetMin
    );
  }

  public setSunTimes(sunriseMinutes: number, sunsetMinutes: number): void {
    this.sunriseMin = sunriseMinutes;
    this.sunsetMin = sunsetMinutes;
    this.resolvedLighting = resolveLighting(
      this.lightingMode,
      new Date(),
      this.sunriseMin,
      this.sunsetMin
    );
  }

  public update(dt: number): void {
    // 1초마다 자동 계절/시간대 변화를 감지하되 시각 전환은 매 프레임 부드럽게 보간
    this.clockCheckTimer += dt;
    if (this.clockCheckTimer >= 1.0) {
      this.clockCheckTimer = 0;
      const now = new Date();
      const nextSeason = resolveSeason(this.seasonMode, now);
      if (nextSeason !== this.resolvedSeason) {
        this.resolvedSeason = nextSeason;
        this.palette = SEASON_PALETTES[nextSeason];
      }
      this.resolvedLighting = resolveLighting(
        this.lightingMode,
        now,
        this.sunriseMin,
        this.sunsetMin
      );
    }

    const target = LIGHTING_TARGETS[this.resolvedLighting];
    const t = clamp(dt * 1.8, 0, 1);

    for (let i = 0; i < 3; i++) {
      this.visuals.airTopRgb[i] = lerp(this.visuals.airTopRgb[i], target.airTopRgb[i], t);
      this.visuals.airBotRgb[i] = lerp(this.visuals.airBotRgb[i], target.airBotRgb[i], t);
      this.visuals.tintRgb[i] = lerp(this.visuals.tintRgb[i], target.tintRgb[i], t);
    }

    this.visuals.tintAlpha = lerp(this.visuals.tintAlpha, target.tintAlpha, t);
    this.visuals.rayAlpha = lerp(this.visuals.rayAlpha, target.rayAlpha, t);
    this.visuals.causticsAlpha = lerp(this.visuals.causticsAlpha, target.causticsAlpha, t);
    this.visuals.moonAlpha = lerp(this.visuals.moonAlpha, target.moonAlpha, t);
    this.visuals.nightFactor = lerp(this.visuals.nightFactor, target.nightFactor, t);
    this.visuals.creatureVeilAlpha = lerp(
      this.visuals.creatureVeilAlpha,
      target.creatureVeilAlpha,
      t
    );
    this.visuals.houseGlowAlpha = lerp(this.visuals.houseGlowAlpha, target.houseGlowAlpha, t);
    this.visuals.luminanceDimAlpha = lerp(
      this.visuals.luminanceDimAlpha,
      target.luminanceDimAlpha,
      t
    );
  }
}
