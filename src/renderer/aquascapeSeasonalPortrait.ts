import { AQUASCAPE_REF_WIDTH } from '../engine/layoutSystem';
import { createSeededRng } from '../engine/math';
import type { SeasonalAquascapeTheme } from '../services/seasonalSpecial';
import type { PortraitFrame, WorldBounds } from '../types/aquarium';

function interpY(pf: PortraitFrame, t: number): number {
  return pf.topY + t * pf.extraHeight;
}

function drawHangingGarland(
  ctx: CanvasRenderingContext2D,
  pf: PortraitFrame,
  yRatio: number,
  sag: number,
  bulbColors: readonly string[]
): void {
  const xStart = Math.min(-14, pf.leftX - 24);
  const xEnd = Math.max(AQUASCAPE_REF_WIDTH + 14, pf.rightX + 24);
  const yBase = interpY(pf, yRatio);
  const cx = pf.centerX;
  const cy = yBase + sag;

  ctx.strokeStyle = 'rgba(44, 62, 56, 0.72)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(xStart, yBase);
  ctx.quadraticCurveTo(cx, cy, xEnd, yBase);
  ctx.stroke();

  const count = 13;
  for (let i = 1; i < count; i++) {
    const t = i / count;
    const omt = 1 - t;
    const bx = omt * omt * xStart + 2 * omt * t * cx + t * t * xEnd;
    const by = omt * omt * yBase + 2 * omt * t * cy + t * t * yBase;
    const col = bulbColors[i % bulbColors.length];

    const g = ctx.createRadialGradient(bx, by + 3, 1, bx, by + 3, 16);
    g.addColorStop(0, col);
    g.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(bx, by + 3, 16, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(bx, by + 3, 4.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawSeasonalPortraitBack(
  ctx: CanvasRenderingContext2D,
  bounds: WorldBounds,
  theme: SeasonalAquascapeTheme
): void {
  const pf = bounds.portraitFrame;
  if (!pf) return;
  const outerLeft = Math.min(-14, pf.leftX - 24);
  const outerRight = Math.max(AQUASCAPE_REF_WIDTH + 14, pf.rightX + 24);
  const outerWidth = outerRight - outerLeft;

  if (theme === 'winterTree' || theme === 'winterVillage') {
    const aurora = ctx.createLinearGradient(
      pf.leftX,
      interpY(pf, 0.08),
      pf.rightX,
      interpY(pf, 0.55)
    );
    aurora.addColorStop(0, 'rgba(72, 224, 194, 0.16)');
    aurora.addColorStop(0.5, 'rgba(116, 174, 255, 0.18)');
    aurora.addColorStop(1, 'rgba(182, 128, 255, 0.1)');
    ctx.fillStyle = aurora;
    ctx.fillRect(outerLeft, pf.ceilingY, outerWidth, pf.extraHeight * 0.72);
  } else if (theme === 'autumnHalloween') {
    const glow = ctx.createRadialGradient(
      pf.centerX,
      interpY(pf, 0.25),
      16,
      pf.centerX,
      interpY(pf, 0.28),
      pf.width * 0.48
    );
    glow.addColorStop(0, 'rgba(196, 128, 246, 0.2)');
    glow.addColorStop(1, 'rgba(20, 10, 38, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(outerLeft, pf.ceilingY, outerWidth, pf.extraHeight);
  } else if (theme === 'summerBeach' || theme === 'summerResort') {
    const sunHalo = ctx.createRadialGradient(
      pf.rightX - pf.width * 0.2,
      interpY(pf, 0.22),
      12,
      pf.rightX - pf.width * 0.2,
      interpY(pf, 0.22),
      pf.width * 0.52
    );
    sunHalo.addColorStop(0, 'rgba(255, 244, 184, 0.34)');
    sunHalo.addColorStop(1, 'rgba(20, 120, 146, 0)');
    ctx.fillStyle = sunHalo;
    ctx.fillRect(outerLeft, pf.ceilingY, outerWidth, pf.extraHeight);
  }
}

export function drawSeasonalPortraitMid(
  ctx: CanvasRenderingContext2D,
  bounds: WorldBounds,
  theme: SeasonalAquascapeTheme
): void {
  const pf = bounds.portraitFrame;
  if (!pf) return;
  const rng = createSeededRng(8821);
  const outerLeft = Math.min(-14, pf.leftX - 24);
  const outerRight = Math.max(AQUASCAPE_REF_WIDTH + 14, pf.rightX + 24);

  if (theme === 'springBlossom' || theme === 'springButterfly') {
    const bark = '#54382c';
    ctx.strokeStyle = bark;
    ctx.lineCap = 'round';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(outerLeft, interpY(pf, 0.14));
    ctx.quadraticCurveTo(pf.leftX + pf.width * 0.16, interpY(pf, 0.22), pf.leftX + pf.width * 0.34, interpY(pf, 0.32));
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(outerRight, interpY(pf, 0.22));
    ctx.quadraticCurveTo(pf.rightX - pf.width * 0.16, interpY(pf, 0.3), pf.rightX - pf.width * 0.32, interpY(pf, 0.4));
    ctx.stroke();

    const cols =
      theme === 'springBlossom'
        ? ['#ffbfd6', '#ff9ec4', '#ffe4ee']
        : ['#ff8fb4', '#ffd858', '#c69cff', '#7ae062'];
    for (let i = 0; i < 28; i++) {
      const onLeft = i % 2 === 0;
      const bx = onLeft
        ? pf.leftX + rng() * pf.width * 0.42
        : pf.rightX - rng() * pf.width * 0.42;
      const by = interpY(pf, (onLeft ? 0.12 : 0.2) + rng() * 0.26);
      ctx.fillStyle = cols[i % cols.length];
      ctx.beginPath();
      ctx.arc(bx, by, 10 + rng() * 14, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (theme === 'summerBeach' || theme === 'summerResort') {
    for (const [anchorX, sign] of [
      [outerLeft, 1],
      [outerRight, -1],
    ] as const) {
      const y0 = interpY(pf, 0.18);
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#2c8a48' : '#3ca85c';
        ctx.beginPath();
        ctx.moveTo(anchorX, y0);
        ctx.quadraticCurveTo(
          anchorX + sign * pf.width * (0.28 + i * 0.08),
          y0 - 28 + i * 24,
          anchorX + sign * pf.width * (0.44 - i * 0.04),
          y0 + 30 + i * 32
        );
        ctx.quadraticCurveTo(
          anchorX + sign * pf.width * 0.2,
          y0 + 26 + i * 18,
          anchorX,
          y0
        );
        ctx.fill();
      }
    }
    if (theme === 'summerResort') {
      drawHangingGarland(ctx, pf, 0.34, 42, ['#ffe484', '#ff9c48', '#6cf0eb', '#ff7aa8']);
    }
  } else if (theme === 'autumnMaple') {
    const cols = ['#c82e1e', '#e85824', '#f29828', '#f6c238'];
    ctx.strokeStyle = '#4a2e1e';
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(outerLeft, interpY(pf, 0.14));
    ctx.quadraticCurveTo(pf.leftX + pf.width * 0.2, interpY(pf, 0.24), pf.leftX + pf.width * 0.36, interpY(pf, 0.36));
    ctx.moveTo(outerRight, interpY(pf, 0.2));
    ctx.quadraticCurveTo(pf.rightX - pf.width * 0.18, interpY(pf, 0.3), pf.rightX - pf.width * 0.34, interpY(pf, 0.42));
    ctx.stroke();

    for (let i = 0; i < 24; i++) {
      const onLeft = i % 2 === 0;
      const lx = onLeft
        ? pf.leftX + rng() * pf.width * 0.44
        : pf.rightX - rng() * pf.width * 0.44;
      const ly = interpY(pf, 0.12 + rng() * 0.32);
      ctx.fillStyle = cols[i % cols.length];
      ctx.beginPath();
      ctx.arc(lx, ly, 12 + rng() * 14, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (theme === 'autumnHalloween') {
    // 뒤틀린 상부 나뭇가지 & 매달린 전등
    ctx.strokeStyle = '#1b1128';
    ctx.lineWidth = 12;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(outerLeft, interpY(pf, 0.14));
    ctx.quadraticCurveTo(pf.leftX + pf.width * 0.22, interpY(pf, 0.26), pf.leftX + pf.width * 0.4, interpY(pf, 0.2));
    ctx.moveTo(outerRight, interpY(pf, 0.22));
    ctx.quadraticCurveTo(pf.rightX - pf.width * 0.2, interpY(pf, 0.34), pf.rightX - pf.width * 0.38, interpY(pf, 0.28));
    ctx.stroke();

    drawHangingGarland(ctx, pf, 0.42, 46, ['#ff8c24', '#c858ff', '#ffe264']);
  } else {
    // winterTree / winterVillage: 눈 덮인 전나무 가지 + 크리스마스 축제 전구 가랜드
    for (const [anchorX, sign, yr] of [
      [outerLeft, 1, 0.16],
      [outerRight, -1, 0.24],
    ] as const) {
      const y0 = interpY(pf, yr);
      ctx.fillStyle = '#18543c';
      ctx.beginPath();
      ctx.moveTo(anchorX, y0 - 14);
      ctx.lineTo(anchorX + sign * pf.width * 0.38, y0 + 28);
      ctx.lineTo(anchorX, y0 + 52);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#eef6ff';
      ctx.beginPath();
      ctx.moveTo(anchorX, y0 - 16);
      ctx.lineTo(anchorX + sign * pf.width * 0.32, y0 + 18);
      ctx.lineTo(anchorX, y0 + 12);
      ctx.closePath();
      ctx.fill();
    }
    drawHangingGarland(ctx, pf, 0.34, 48, ['#ff4858', '#ffd858', '#56dcff', '#62f09c']);
  }
}

export function drawSeasonalPortraitFore(
  ctx: CanvasRenderingContext2D,
  bounds: WorldBounds,
  theme: SeasonalAquascapeTheme
): void {
  const pf = bounds.portraitFrame;
  if (!pf) return;

  if (theme === 'autumnHalloween') {
    // 좌우 모서리 거미줄 라인
    ctx.strokeStyle = 'rgba(218, 206, 236, 0.28)';
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(pf.leftX, pf.ceilingY, 32 + i * 22, 0, Math.PI * 0.5);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(pf.rightX, pf.ceilingY, 32 + i * 22, Math.PI * 0.5, Math.PI);
      ctx.stroke();
    }
  } else if (theme === 'winterTree' || theme === 'winterVillage') {
    // 상단 양측 매달린 황금 별 장식
    for (const [sx, sy] of [
      [pf.leftX + pf.width * 0.16, interpY(pf, 0.44)],
      [pf.rightX - pf.width * 0.16, interpY(pf, 0.48)],
    ] as const) {
      ctx.strokeStyle = 'rgba(255, 224, 128, 0.65)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(sx, pf.ceilingY);
      ctx.lineTo(sx, sy);
      ctx.stroke();

      ctx.fillStyle = '#ffe264';
      ctx.beginPath();
      for (let p = 0; p < 10; p++) {
        const a = (p / 10) * Math.PI * 2 - Math.PI / 2;
        const r = p % 2 === 0 ? 10 : 4.5;
        if (p === 0) ctx.moveTo(sx + Math.cos(a) * r, sy + Math.sin(a) * r);
        else ctx.lineTo(sx + Math.cos(a) * r, sy + Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
    }
  }
}
