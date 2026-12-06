# 고요한 수조 — 힐링 가상 아쿠아리움 PWA

삼성 갤럭시 탭(Android, Google Chrome) 등 태블릿 화면에 항상 켜 두고 감상할 수 있도록 설계된 힐링 가상 아쿠아리움 PWA입니다.
먹이를 주지 않아도 모든 생물은 스트레스나 죽음 없이 영원히 평온한 상태를 유지합니다.

---

## 주요 기능

### 1. 물리 및 생태계
- **엔진 / 렌더러 분리:** [`AquariumEngine`](src/engine/AquariumEngine.ts)이 모든 생물 AI, 척추 체인 물리, 먹이, 유체, 계절/조명/날씨 상태를 소유하며, 렌더러 교체 시 상태가 초기화되지 않습니다.
- **디스플레이 주사율 독립 프레임 루프:** `deltaTime <= 0.1s` 클램프 및 `60fps` / `30fps 절전` 프레임 리미터로 120Hz OLED 태블릿에서도 불필요한 120fps 렌더링을 방지합니다.
- **생물 구성:**
  - 관상어 4종(네온 테트라, 구피, 엔젤피쉬, 베타): 5~8개 척추 세그먼트 기반 곡선 유영, 군영(Boids), 성격별(호기심형/겁쟁이형) 반응.
  - 청소 생물 4종: 바닥 코리도라스, 유리벽/유목 안시 플레코, 느린 달팽이, 바닥/수초 새우(가벼운 도약 포함).
  - 다중 세그먼트 바닥 수초 4종(발리스네리아, 아마존 소드, 로탈라, 자바펀) 및 수면선 부상 수초(개구리밥, 프로그빗).

### 2. 듀얼 아트 스타일 & 앰비언스
- **사실적 모드 / 픽셀화 모드 실시간 전환:** 픽셀화 모드는 짧은 변 ~240 논리 픽셀 기준 정수 배율(`scale = max(1, round(shortSidePx / 240))`) 및 단일 저해상도 격자로 렌더링합니다.
- **기포기 & 상단 소형 분수:** `미니어처 조개` / `미니어처 집` 선택 가능, 상단 공기층 분수 물방울 및 수면 파문/부상 수초 흔들림 연동.
- **4계절 팔레트(`자동` / `봄 · 여름 · 가을 · 겨울`) & 시간대 조명(`자동` / `아침 · 낮 · 노을 · 야간 무드등`):** 부드러운 색온도 보간 전환과 눈부심 없는 야간 무드등(달빛 + 낮은 휘도 + 실루엣).
- **수조 내 날씨(`일기예보 자동` / `맑음 · 비 · 눈`):** Open-Meteo API(`timezone=auto`, `hourly=weather_code`, `daily=sunrise,sunset`)와 한국어 도시 검색 지원, 60초 주기 및 `visibilitychange` 날짜 변경 감지, `localStorage` 캐싱 및 오프라인 폴백.

### 3. 사운드, PWA 및 장기 구동 안정성
- **절차적 Web Audio API 사운드:** 밴드패스/로우패스 필터와 느린 볼륨 모듈레이션을 적용한 분수·기포·빗소리(비 표시 시에만 활성)·유리 두드리기 효과음, 첫 실행 비차단 안내 배지(`화면을 탭해 물소리 켜기`) 및 복귀 시 자동 재개.
- **PWA & 오프라인 지원:** `vite-plugin-pwa` 기반 서비스 워커(`dist/sw.js`), 전체 화면 매니페스트(`display: "fullscreen"`, `orientation: "any"`), 192px·512px·maskable 512px PNG 아이콘.
- **화면 꺼짐 방지(Screen Wake Lock) & OLED 번인 방지:** 시작·첫 제스처·복귀 시 Wake Lock 재획득 및 3분마다 정적 요소(수면선, 바닥, 장식, HTML UI)에 1~2px 미세 픽셀 시프트 적용.

---

## 로컬 실행 및 프로덕션 빌드

```bash
npm install
npm run dev      # 로컬 개발 서버
npm run build    # 프로덕션 PWA 빌드 (dist/)
npm run preview  # 로컬 프로덕션 PWA 미리보기
```

---

## GitHub Pages(HTTPS) 배포 및 갤럭시 탭 설치 안내

1. **원격 저장소 연결 및 푸시:**
   ```bash
   git remote add origin https://github.com/<사용자명>/ambient-aquarium.git
   git push -u origin main
   ```
   - 포함된 [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) 워크플로가 `main` 브랜치 푸시 시 자동으로 빌드 및 GitHub Pages 배포를 수행합니다.
   - GitHub 저장소의 **Settings → Pages → Source**를 **GitHub Actions**로 설정하세요.
   - *(저장소 이름을 다르게 만들 경우 [`vite.config.ts`](vite.config.ts)의 `base`, `start_url`, `scope`를 `/<저장소명>/`으로 맞춰 주세요.)*
2. **삼성 갤럭시 탭 Chrome에서 PWA 설치:**
   - 배포된 HTTPS URL(`https://<사용자명>.github.io/ambient-aquarium/`)을 Google Chrome으로 엽니다.
   - 주소창의 설치 아이콘 또는 우측 상단 메뉴(⋮) → **홈 화면에 추가 / 앱 설치**를 선택하면 전체 화면 모드로 실행됩니다.

---

## 라이선스 및 출처
- 기상 및 일출/일몰 데이터: [Weather data by Open-Meteo.com](https://open-meteo.com/) (**CC BY 4.0**, 비상업적 용도 무료 API)
