import type {
  CachedForecast,
  EffectiveWeather,
  GeocodingResult,
  SavedLocation,
} from '../types/aquarium';

const LOCATION_STORAGE_KEY = 'aquarium_weather_location_v1';
const FORECAST_CACHE_STORAGE_KEY = 'aquarium_weather_cache_v1';

export const DEFAULT_SUNRISE_MIN = 6 * 60 + 30;
export const DEFAULT_SUNSET_MIN = 18 * 60 + 30;

/**
 * 로컬 시간대 기준 YYYY-MM-DD 날짜 문자열을 반환한다.
 */
export function getLocalDateString(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * 좌표와 날짜 조합의 캐시 키를 생성한다.
 */
export function buildForecastCacheKey(
  dateStr: string,
  lat: number,
  lon: number
): string {
  return `${dateStr}_${lat.toFixed(2)}_${lon.toFixed(2)}`;
}

/**
 * Open-Meteo 시간별 weather_code 배열에서 해당 로컬 날짜(00:00~23:59) 전체를 검사해
 * 오늘의 수조 날씨를 결정한다. 눈 코드와 비 코드가 모두 있으면 눈이 우선한다.
 */
export function mapDailyWmoCodes(
  hourlyTimes: string[],
  hourlyCodes: number[],
  targetDate: string
): EffectiveWeather {
  let hasSnow = false;
  let hasRain = false;

  const len = Math.min(hourlyTimes.length, hourlyCodes.length);
  for (let i = 0; i < len; i++) {
    const timeStr = hourlyTimes[i];
    if (!timeStr || !timeStr.startsWith(targetDate)) {
      continue;
    }

    const code = hourlyCodes[i];
    if (
      code === 71 ||
      code === 73 ||
      code === 75 ||
      code === 77 ||
      code === 85 ||
      code === 86
    ) {
      hasSnow = true;
      break;
    }

    if (
      (code >= 51 && code <= 67) ||
      (code >= 80 && code <= 82) ||
      (code >= 95 && code <= 99)
    ) {
      hasRain = true;
    }
  }

  if (hasSnow) return 'snow';
  if (hasRain) return 'rain';
  return 'clear';
}

/**
 * ISO 일출/일몰 문자열("YYYY-MM-DDTHH:MM")에서 자정 기준 분 단위를 추출한다.
 */
export function parseSunTimeMinutes(
  isoString: string | undefined,
  fallbackMin: number
): number {
  if (!isoString) return fallbackMin;
  const match = /T(\d{2}):(\d{2})/.exec(isoString);
  if (!match) return fallbackMin;
  const hours = Number(match[1]);
  const mins = Number(match[2]);
  if (!Number.isFinite(hours) || !Number.isFinite(mins)) return fallbackMin;
  return hours * 60 + mins;
}

export function weatherLabelKo(weather: EffectiveWeather): string {
  if (weather === 'snow') return '눈';
  if (weather === 'rain') return '비';
  return '맑음';
}

export function loadSavedLocation(): SavedLocation | null {
  try {
    const raw = window.localStorage.getItem(LOCATION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedLocation>;
    if (
      typeof parsed.lat === 'number' &&
      typeof parsed.lon === 'number' &&
      typeof parsed.cityName === 'string' &&
      (parsed.source === 'geolocation' || parsed.source === 'city')
    ) {
      return parsed as SavedLocation;
    }
  } catch {
    // 저장소 접근 불가 시 조용히 무시
  }
  return null;
}

export function saveLocation(location: SavedLocation): void {
  try {
    window.localStorage.setItem(LOCATION_STORAGE_KEY, JSON.stringify(location));
  } catch {
    // 저장소 접근 불가 시 조용히 무시
  }
}

export function loadCachedForecast(): CachedForecast | null {
  try {
    const raw = window.localStorage.getItem(FORECAST_CACHE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CachedForecast>;
    if (
      typeof parsed.cacheKey === 'string' &&
      typeof parsed.date === 'string' &&
      typeof parsed.lat === 'number' &&
      typeof parsed.lon === 'number' &&
      typeof parsed.cityName === 'string' &&
      (parsed.weather === 'clear' ||
        parsed.weather === 'rain' ||
        parsed.weather === 'snow') &&
      typeof parsed.sunriseMin === 'number' &&
      typeof parsed.sunsetMin === 'number'
    ) {
      return parsed as CachedForecast;
    }
  } catch {
    // 저장소 접근 불가 시 조용히 무시
  }
  return null;
}

export function saveCachedForecast(forecast: CachedForecast): void {
  try {
    window.localStorage.setItem(
      FORECAST_CACHE_STORAGE_KEY,
      JSON.stringify(forecast)
    );
  } catch {
    // 저장소 접근 불가 시 조용히 무시
  }
}

const KO_CITY_ALIAS_MAP: Record<string, string> = {
  서울: 'Seoul',
  서울시: 'Seoul',
  서울특별시: 'Seoul',
  부산: 'Busan',
  부산시: 'Busan',
  인천: 'Incheon',
  대구: 'Daegu',
  대전: 'Daejeon',
  광주: 'Gwangju',
  울산: 'Ulsan',
  세종: 'Sejong',
  수원: 'Suwon',
  용인: 'Yongin',
  성남: 'Seongnam',
  고양: 'Goyang',
  창원: 'Changwon',
  청주: 'Cheongju',
  전주: 'Jeonju',
  천안: 'Cheonan',
  제주: 'Jeju',
  제주시: 'Jeju',
  서귀포: 'Seogwipo',
  춘천: 'Chuncheon',
  강릉: 'Gangneung',
  경주: 'Gyeongju',
  포항: 'Pohang',
  여수: 'Yeosu',
  안동: 'Andong',
  속초: 'Sokcho',
  도쿄: 'Tokyo',
  오사카: 'Osaka',
  후쿠오카: 'Fukuoka',
  뉴욕: 'New York',
  런던: 'London',
  파리: 'Paris',
};

async function queryOpenMeteoGeocoding(name: string): Promise<GeocodingResult[]> {
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
    name
  )}&count=5&language=ko&format=json`;

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`도시 검색 응답 오류: ${response.status}`);
  }
  const data = (await response.json()) as { results?: GeocodingResult[] };
  return Array.isArray(data.results) ? data.results : [];
}

/**
 * Open-Meteo Geocoding API로 한국어 도시명 검색 결과를 가져온다.
 * 한글 입력 시 결과가 비어 있으면 영문 표준 표기로 자동 보완 재조회한다.
 */
export async function searchCities(query: string): Promise<GeocodingResult[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];

  const primary = await queryOpenMeteoGeocoding(trimmed);
  if (primary.length > 0) return primary;

  const normalized = trimmed.replace(/\s+/g, '');
  const alias = KO_CITY_ALIAS_MAP[trimmed] ?? KO_CITY_ALIAS_MAP[normalized];
  if (alias) {
    return queryOpenMeteoGeocoding(alias);
  }
  return [];
}

/**
 * 브라우저 Geolocation API로 현재 좌표를 한 번 요청한다.
 */
export function requestBrowserLocation(): Promise<SavedLocation> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      reject(new Error('UNSUPPORTED'));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        resolve({
          lat: Number(pos.coords.latitude.toFixed(4)),
          lon: Number(pos.coords.longitude.toFixed(4)),
          cityName: '현재 위치',
          source: 'geolocation',
        });
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          reject(new Error('PERMISSION_DENIED'));
        } else {
          reject(new Error('LOCATION_UNAVAILABLE'));
        }
      },
      {
        enableHighAccuracy: false,
        timeout: 8000,
        maximumAge: 1000 * 60 * 60,
      }
    );
  });
}

/**
 * Open-Meteo Forecast API에서 오늘의 시간별 weather_code와 일출/일몰 시각을 조회하고 캐싱한다.
 */
export async function fetchForecastForLocation(
  location: SavedLocation,
  dateStr = getLocalDateString()
): Promise<CachedForecast> {
  const cacheKey = buildForecastCacheKey(dateStr, location.lat, location.lon);
  const existing = loadCachedForecast();
  if (existing && existing.cacheKey === cacheKey) {
    return existing;
  }

  const url = `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(
    location.lat
  )}&longitude=${encodeURIComponent(
    location.lon
  )}&hourly=weather_code&daily=sunrise,sunset&timezone=auto&forecast_days=2`;

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`예보 응답 오류: ${response.status}`);
  }

  const data = (await response.json()) as {
    hourly?: { time?: string[]; weather_code?: number[] };
    daily?: { time?: string[]; sunrise?: string[]; sunset?: string[] };
  };

  const times = data.hourly?.time ?? [];
  const codes = data.hourly?.weather_code ?? [];
  const weather = mapDailyWmoCodes(times, codes, dateStr);

  const dailyTimes = data.daily?.time ?? [];
  const todayIdx = Math.max(0, dailyTimes.indexOf(dateStr));
  const sunriseMin = parseSunTimeMinutes(
    data.daily?.sunrise?.[todayIdx],
    DEFAULT_SUNRISE_MIN
  );
  const sunsetMin = parseSunTimeMinutes(
    data.daily?.sunset?.[todayIdx],
    DEFAULT_SUNSET_MIN
  );

  const cached: CachedForecast = {
    cacheKey,
    date: dateStr,
    lat: location.lat,
    lon: location.lon,
    cityName: location.cityName,
    weather,
    sunriseMin,
    sunsetMin,
    fetchedAt: Date.now(),
  };

  saveCachedForecast(cached);
  return cached;
}
