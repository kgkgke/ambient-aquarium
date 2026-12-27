// 화면 없이 실제 수조 엔진을 돌려 물고기 행동을 수치로 검사한다. 실행: npm run check:fish
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from 'vite';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = await mkdtemp(path.join(tmpdir(), 'aquarium-check-'));
process.on('exit', () => {
  if (failed > 0) process.exitCode = 1;
});

let failed = 0;
function check(name, ok, detail) {
  if (!ok) failed += 1;
  console.log(`${ok ? '통과' : '실패'}  ${name}  (${detail})`);
}

// 매번 같은 결과가 나오도록 난수를 고정한다.
let state = 1;
Math.random = () => {
  state = (state + 0x6d2b79f5) | 0;
  let t = Math.imul(state ^ (state >>> 15), 1 | state);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const realNow = Date.now;

await build({
  configFile: false,
  logLevel: 'error',
  root,
  publicDir: false,
  build: {
    ssr: true,
    outDir,
    emptyOutDir: true,
    rollupOptions: {
      input: {
        engine: path.join(root, 'src/engine/AquariumEngine.ts'),
        habits: path.join(root, 'src/engine/speciesHabits.ts'),
      },
      output: { entryFileNames: '[name].mjs' },
    },
  },
});
const { AquariumEngine } = await import(
  pathToFileURL(path.join(outDir, 'engine.mjs')).href
);
const { getHomePoint } = await import(
  pathToFileURL(path.join(outDir, 'habits.mjs')).href
);

const DT = 1 / 30;
const WINDOW = 6 * 30;

function makeEngine(seed, settings = {}, width = 1280, height = 800) {
  state = seed;
  Date.now = () => 1.7e12 + seed;
  const engine = new AquariumEngine(width, height, 1, {
    seasonMode: 'winter',
    weatherMode: 'clear',
    lightingMode: 'day',
    ...settings,
  });
  Date.now = realNow;
  return engine;
}

/** 엔진을 돌리며 제자리 맴돌기(6초 안에 1.5바퀴 이상, 반경 110px 미만)와 좌표 이상을 센다. */
function simulate(engine, seconds, onStep = () => {}) {
  const tracks = new Map();
  let spin = 0;
  let samples = 0;
  let invalid = 0;
  for (let n = 0; n < seconds * 30; n++) {
    engine.update(DT);
    onStep(engine, n);
    const b = engine.bounds;
    for (const f of engine.fish.fishes) {
      if (f.leaving) continue;
      if (
        !Number.isFinite(f.x + f.y + f.heading + f.speed) ||
        f.x < 0 ||
        f.x > b.width ||
        f.y < b.waterSurfaceY ||
        f.y > b.height
      ) {
        invalid += 1;
      }
      if (f.species.startsWith('jellyfish')) continue;
      let t = tracks.get(f.id);
      if (!t) {
        t = { last: f.heading, turn: 0, points: [] };
        tracks.set(f.id, t);
      }
      let d = f.heading - t.last;
      d -= Math.PI * 2 * Math.round(d / (Math.PI * 2));
      t.turn += d;
      t.last = f.heading;
      t.points.push([t.turn, f.x, f.y]);
      if (t.points.length > WINDOW) t.points.shift();
      if (n % 6 !== 0 || t.points.length < WINDOW) continue;
      samples += 1;
      if (Math.abs(t.points[WINDOW - 1][0] - t.points[0][0]) < Math.PI * 3) continue;
      let r = 0;
      for (let i = 0; i < WINDOW; i += 10) {
        r = Math.max(r, Math.hypot(t.points[i][1] - f.x, t.points[i][2] - f.y));
      }
      if (r < 110) spin += 1;
    }
  }
  return { spinPct: (100 * spin) / Math.max(1, samples), invalid };
}

function only(engine, counts) {
  const all = Object.fromEntries(
    Object.keys(engine.requestedFishCounts).map((k) => [k, 0])
  );
  engine.setFishCounts({ ...all, ...counts });
}

function countRises(engine, seconds, species) {
  const was = new Map();
  let events = 0;
  simulate(engine, seconds, (e) => {
    for (const f of e.fish.fishes) {
      if (f.species !== species) continue;
      if (was.get(f.id) && !f.surfacingForAir) events += 1;
      was.set(f.id, f.surfacingForAir);
    }
  });
  return events;
}

const pct = (v) => `${v.toFixed(2)}%`;

try {
  console.log('\n[1] 제자리 맴돌기');
  for (const [name, w, h] of [
    ['기본 구성 1280x800', 1280, 800],
    ['세로 800x1280', 800, 1280],
    ['휴대폰 360x740', 360, 740],
  ]) {
    const r = simulate(makeEngine(1, {}, w, h), 180);
    check(name, r.spinPct < 1 && r.invalid === 0, `맴돌기 ${pct(r.spinPct)}, 좌표 이상 ${r.invalid}`);
  }
  {
    const e = makeEngine(2);
    only(e, Object.fromEntries(Object.keys(e.requestedFishCounts).slice(0, 25).map((k) => [k, 1])));
    const r = simulate(e, 240);
    check('종마다 1마리', r.spinPct < 1, `맴돌기 ${pct(r.spinPct)}`);
  }

  console.log('\n[2] 종별 고유 행동');
  for (const species of ['betta', 'pearlGourami', 'miniTurtle']) {
    const e = makeEngine(3);
    only(e, { [species]: 2 });
    const n = countRises(e, 300, species);
    check(`${species} 수면 호흡`, n >= 4 && n <= 24, `2마리 5분간 ${n}회`);
  }
  {
    const e = makeEngine(4);
    only(e, { seahorse: 3 });
    let held = 0;
    let total = 0;
    simulate(e, 300, (x) => {
      for (const f of x.fish.fishes) {
        if (f.species !== 'seahorse') continue;
        total += 1;
        if (f.habitMode === 'perch') held += 1;
      }
    });
    const p = (100 * held) / total;
    check('해마 수초 붙잡고 쉬기', p > 25 && p < 85, `시간의 ${p.toFixed(0)}%`);
  }
  for (const theme of ['coral', 'planted']) {
    const e = makeEngine(5, { aquascapeTheme: theme });
    only(e, { clownfish: 4 });
    const hasAnemone = e.plants.rootedPlants.some(
      (p) => p.kind === 'anemone' && p.x > 40 && p.x < 1240
    );
    let sum = 0;
    let total = 0;
    let atAnemone = 0;
    simulate(e, 240, (x, n) => {
      if (n < 30 * 40) return;
      for (const f of x.fish.fishes) {
        if (f.species !== 'clownfish') continue;
        const home = x.plants.rootedPlants.find((p) => p.id === f.habitPlantId);
        if (!home) continue;
        const p = getHomePoint(home, x.bounds);
        sum += Math.abs(p.x - f.x);
        total += 1;
        if (home.kind === 'anemone') atAnemone += 1;
      }
    });
    const avg = sum / Math.max(1, total);
    check(
      `크라운피시 집 주변 (${theme}, 말미잘 ${hasAnemone ? '있음' : '없음'})`,
      total > 0 && avg < 130 && (!hasAnemone || atAnemone === total),
      `집과의 평균 가로 거리 ${avg.toFixed(0)}px`
    );
  }
  for (const species of ['ramirezi', 'blueTang', 'yellowTang']) {
    const e = makeEngine(6);
    only(e, { [species]: 4 });
    const was = new Map();
    let chases = 0;
    let chasing = 0;
    let total = 0;
    simulate(e, 300, (x) => {
      for (const f of x.fish.fishes) {
        if (f.species !== species) continue;
        const c = f.habitMode === 'chase';
        if (c && !was.get(f.id)) chases += 1;
        was.set(f.id, c);
        total += 1;
        if (c) chasing += 1;
      }
    });
    const p = (100 * chasing) / total;
    check(`${species} 영역 추격`, chases >= 2 && p < 12, `4마리 5분간 ${chases}회, 시간의 ${p.toFixed(1)}%`);
  }
  for (const species of ['jellyfishLong', 'jellyfishChubby', 'jellyfishMoon']) {
    const e = makeEngine(7);
    only(e, { [species]: 3 });
    const range = new Map();
    simulate(e, 300, (x) => {
      const b = x.bounds;
      for (const f of x.fish.fishes) {
        if (f.species !== species) continue;
        const d = (f.y - b.waterSurfaceY) / (b.substrateBaseY - b.waterSurfaceY);
        const r = range.get(f.id) ?? [1, 0];
        range.set(f.id, [Math.min(r[0], d), Math.max(r[1], d)]);
      }
    });
    const span = Math.min(...[...range.values()].map((r) => r[1] - r[0]));
    check(`${species} 오르내림`, span > 0.2, `가장 적게 움직인 개체도 수심의 ${(span * 100).toFixed(0)}% 이동`);
  }
  {
    const e = makeEngine(8, { seasonMode: 'spring' });
    only(e, { honeyBee: 3 });
    let hover = 0;
    let total = 0;
    simulate(e, 120, (x) => {
      for (const f of x.fish.fishes) {
        if (f.species !== 'honeyBee') continue;
        total += 1;
        if (f.speed < 8) hover += 1;
      }
    });
    const p = (100 * hover) / total;
    check('꿀벌 정지 비행', p > 15 && p < 70, `시간의 ${p.toFixed(0)}%`);
  }
  {
    const e = makeEngine(9, { seasonMode: 'summer' });
    only(e, { summerDuck: 3 });
    let sum = 0;
    let total = 0;
    simulate(e, 120, (x, n) => {
      if (n < 30 * 30) return;
      for (const f of x.fish.fishes) {
        if (f.species !== 'summerDuck') continue;
        sum += f.y - x.bounds.waterSurfaceY;
        total += 1;
      }
    });
    check('오리 수면 부유', sum / total < 24, `수면 아래 평균 ${(sum / total).toFixed(0)}px`);
  }

  console.log('\n[3] 도중 변경 안정성 (테마·화면 크기·크기 배율·개체 수·먹이·두드리기)');
  {
    const e = makeEngine(10);
    const themes = ['coral', 'rock', 'iwagumi', 'classic', 'deepReef', 'winterTree', 'planted'];
    const r = simulate(e, 210, (x, n) => {
      if (n % 300 === 0) x.setAquascapeTheme(themes[(n / 300) % themes.length]);
      if (n % 700 === 0) {
        const s = [[1280, 800], [800, 1280], [360, 740]][(n / 700) % 3];
        x.resize(s[0], s[1], 1, 1, s[0], s[1]);
      }
      if (n % 900 === 0) x.setCreatureScale([1, 0.4, 2.5][(n / 900) % 3]);
      if (n % 1100 === 0) x.setDensity(['low', 'high', 'normal'][(n / 1100) % 3]);
      if (n % 250 === 0) x.dropPellet(x.bounds.width * Math.random());
      if (n % 400 === 0) x.handleGlassTap(x.bounds.width / 2, x.bounds.height / 2);
      if (n % 1500 === 0) x.placeWafer(x.bounds.width / 3, x.bounds.height / 2);
    });
    check('연속 변경', r.invalid === 0 && r.spinPct < 1.5, `좌표 이상 ${r.invalid}, 맴돌기 ${pct(r.spinPct)}`);
  }
  console.log(failed === 0 ? '\n모든 검사 통과' : `\n실패 ${failed}건`);
} finally {
  await rm(outDir, { recursive: true, force: true });
}
