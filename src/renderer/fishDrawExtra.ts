import { clamp } from '../engine/math';
import type { SpineFrame } from './fishDrawRealistic';
import { drawNewRealisticFish } from './fishDrawNew';
import type { FishEntity } from '../types/aquarium';

export function getUpNormal(frame: SpineFrame, upSign: number): { ux: number; uy: number } {
  return {
    ux: frame.nx * upSign,
    uy: frame.ny * upSign,
  };
}

export function drawDetailedEye(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  irisColor = '#f4d98c'
): void {
  ctx.fillStyle = irisColor;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#0e161d';
  ctx.beginPath();
  ctx.arc(x, y, r * 0.62, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
  ctx.beginPath();
  ctx.arc(x - r * 0.28, y - r * 0.28, r * 0.28, 0, Math.PI * 2);
  ctx.fill();
}

export function traceSymBody(
  ctx: CanvasRenderingContext2D,
  frames: SpineFrame[],
  dorsalWidths: number[],
  ventralWidths: number[],
  upSign: number
): void {
  const head = frames[0];
  const tail = frames[frames.length - 1];
  const noseX = head.x + head.tx * (dorsalWidths[0] * 0.9 + 2);
  const noseY = head.y + head.ty * (dorsalWidths[0] * 0.9 + 2);

  ctx.beginPath();
  ctx.moveTo(noseX, noseY);

  for (let i = 0; i < frames.length; i++) {
    const f = frames[i];
    const { ux, uy } = getUpNormal(f, upSign);
    const w = dorsalWidths[Math.min(i, dorsalWidths.length - 1)];
    const px = f.x + ux * w;
    const py = f.y + uy * w;
    if (i === 0) {
      ctx.lineTo(px, py);
    } else {
      const pf = frames[i - 1];
      const pu = getUpNormal(pf, upSign);
      const pw = dorsalWidths[Math.min(i - 1, dorsalWidths.length - 1)];
      const prevPx = pf.x + pu.ux * pw;
      const prevPy = pf.y + pu.uy * pw;
      ctx.quadraticCurveTo(prevPx, prevPy, (prevPx + px) * 0.5, (prevPy + py) * 0.5);
    }
  }

  const tailU = getUpNormal(tail, upSign);
  const lastD = dorsalWidths[dorsalWidths.length - 1];
  const lastV = ventralWidths[ventralWidths.length - 1];
  ctx.lineTo(tail.x + tailU.ux * lastD, tail.y + tailU.uy * lastD);
  ctx.lineTo(tail.x - tailU.ux * lastV, tail.y - tailU.uy * lastV);

  for (let i = frames.length - 1; i >= 0; i--) {
    const f = frames[i];
    const { ux, uy } = getUpNormal(f, upSign);
    const w = ventralWidths[Math.min(i, ventralWidths.length - 1)];
    const px = f.x - ux * w;
    const py = f.y - uy * w;
    if (i === frames.length - 1) {
      ctx.lineTo(px, py);
    } else {
      const nf = frames[i + 1];
      const nu = getUpNormal(nf, upSign);
      const nw = ventralWidths[Math.min(i + 1, ventralWidths.length - 1)];
      const prevPx = nf.x - nu.ux * nw;
      const prevPy = nf.y - nu.uy * nw;
      ctx.quadraticCurveTo(prevPx, prevPy, (prevPx + px) * 0.5, (prevPy + py) * 0.5);
    }
  }

  ctx.closePath();
}

function drawDiscus(
  ctx: CanvasRenderingContext2D,
  fish: FishEntity,
  frames: SpineFrame[]
): void {
  const head = frames[0];
  const mid = frames[Math.floor(frames.length * 0.44)];
  const tail = frames[frames.length - 1];
  const upSign = Math.cos(fish.heading) >= 0 ? -1 : 1;
  const H = fish.bodyHeight;
  const tailWag = Math.sin(fish.swimPhase * 1.15) * H * 0.14;

  // 원형 몸통과 연속된 부채꼴 꼬리지느러미
  const tailTu = getUpNormal(tail, upSign);
  ctx.fillStyle = fish.finColor;
  ctx.globalAlpha = fish.opacity * 0.72;
  ctx.beginPath();
  ctx.moveTo(tail.x + tailTu.ux * H * 0.16, tail.y + tailTu.uy * H * 0.16);
  ctx.quadraticCurveTo(
    tail.x - tail.tx * H * 0.42 + tailTu.ux * (H * 0.35 + tailWag),
    tail.y - tail.ty * H * 0.42 + tailTu.uy * (H * 0.35 + tailWag),
    tail.x - tail.tx * H * 0.54,
    tail.y - tail.ty * H * 0.54
  );
  ctx.quadraticCurveTo(
    tail.x - tail.tx * H * 0.42 - tailTu.ux * (H * 0.35 - tailWag),
    tail.y - tail.ty * H * 0.42 - tailTu.uy * (H * 0.35 - tailWag),
    tail.x - tailTu.ux * H * 0.16,
    tail.y - tailTu.uy * H * 0.16
  );
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = fish.opacity;

  // 둥근 원반 체형 프로파일 (척추 프레임 기반)
  const dorsal = [H * 0.24, H * 0.54, H * 0.62, H * 0.52, H * 0.32, H * 0.15];
  const ventral = [H * 0.22, H * 0.52, H * 0.6, H * 0.5, H * 0.3, H * 0.14];

  // 등지느러미 & 뒷지느러미 테두리 프릴
  ctx.fillStyle = fish.finColor;
  ctx.globalAlpha = fish.opacity * 0.8;
  traceSymBody(
    ctx,
    frames,
    dorsal.map((v, idx) => (idx >= 1 && idx <= 4 ? v * 1.16 : v)),
    ventral.map((v, idx) => (idx >= 1 && idx <= 4 ? v * 1.15 : v)),
    upSign
  );
  ctx.fill();
  ctx.globalAlpha = fish.opacity;

  // 원반 몸통 베이스 + 수직 야생 줄무늬 클리핑
  traceSymBody(ctx, frames, dorsal, ventral, upSign);
  const midU = getUpNormal(mid, upSign);
  const grad = ctx.createRadialGradient(
    mid.x + midU.ux * H * 0.1,
    mid.y + midU.uy * H * 0.1,
    H * 0.08,
    mid.x,
    mid.y,
    H * 0.72
  );
  grad.addColorStop(0, fish.secondaryColor);
  grad.addColorStop(0.55, fish.primaryColor);
  grad.addColorStop(1, '#1a384c');
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.save();
  traceSymBody(ctx, frames, dorsal, ventral, upSign);
  ctx.clip();

  // 야생 세로 밴드 + 물결형 터콰이즈/펄 줄무늬
  ctx.fillStyle = 'rgba(12, 24, 34, 0.24)';
  for (let i = 0; i < frames.length; i++) {
    const f = frames[i];
    const u = getUpNormal(f, upSign);
    ctx.beginPath();
    ctx.moveTo(f.x + u.ux * H * 0.7, f.y + u.uy * H * 0.7);
    ctx.lineTo(f.x - f.tx * 2.5 + u.ux * H * 0.7, f.y - f.ty * 2.5 + u.uy * H * 0.7);
    ctx.lineTo(f.x - f.tx * 2.5 - u.ux * H * 0.7, f.y - f.ty * 2.5 - u.uy * H * 0.7);
    ctx.lineTo(f.x - u.ux * H * 0.7, f.y - u.uy * H * 0.7);
    ctx.closePath();
    ctx.fill();
  }

  ctx.strokeStyle = 'rgba(180, 242, 255, 0.45)';
  ctx.lineWidth = Math.max(1.2, H * 0.055);
  for (let band = -2; band <= 2; band++) {
    ctx.beginPath();
    for (let i = 0; i < frames.length; i++) {
      const f = frames[i];
      const u = getUpNormal(f, upSign);
      const offset = band * H * 0.16 + Math.sin(i * 1.4 + fish.id) * H * 0.05;
      const sx = f.x + u.ux * offset;
      const sy = f.y + u.uy * offset;
      if (i === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.stroke();
  }
  ctx.restore();

  // 루비 레드 홍채의 눈 + 작은 가슴지느러미
  const hu = getUpNormal(head, upSign);
  const eyeX = head.x + head.tx * (fish.length * 0.04) + hu.ux * H * 0.1;
  const eyeY = head.y + head.ty * (fish.length * 0.04) + hu.uy * H * 0.1;
  drawDetailedEye(ctx, eyeX, eyeY, Math.max(2.3, H * 0.11), '#ff5238');

  const pecWave = Math.sin(fish.swimPhase * 1.6) * 0.25;
  ctx.fillStyle = 'rgba(220, 245, 255, 0.45)';
  ctx.beginPath();
  ctx.ellipse(
    frames[1].x,
    frames[1].y - getUpNormal(frames[1], upSign).uy * H * 0.12,
    H * 0.18,
    H * 0.1,
    fish.heading + pecWave,
    0,
    Math.PI * 2
  );
  ctx.fill();
}

function drawRasbora(
  ctx: CanvasRenderingContext2D,
  fish: FishEntity,
  frames: SpineFrame[]
): void {
  const head = frames[0];
  const tail = frames[frames.length - 1];
  const upSign = Math.cos(fish.heading) >= 0 ? -1 : 1;
  const H = fish.bodyHeight;
  const wag = Math.sin(fish.swimPhase * 1.35) * H * 0.28;

  // 갈라진 호박색 꼬리지느러미
  const tailU = getUpNormal(tail, upSign);
  ctx.fillStyle = fish.finColor;
  ctx.globalAlpha = fish.opacity * 0.85;
  ctx.beginPath();
  ctx.moveTo(tail.x, tail.y);
  ctx.lineTo(
    tail.x - tail.tx * H * 1.15 + tailU.ux * (H * 0.85 + wag),
    tail.y - tail.ty * H * 1.15 + tailU.uy * (H * 0.85 + wag)
  );
  ctx.lineTo(
    tail.x - tail.tx * H * 0.55 + tailU.ux * wag * 0.5,
    tail.y - tail.ty * H * 0.55 + tailU.uy * wag * 0.5
  );
  ctx.lineTo(
    tail.x - tail.tx * H * 1.15 - tailU.ux * (H * 0.85 - wag),
    tail.y - tail.ty * H * 1.15 - tailU.uy * (H * 0.85 - wag)
  );
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = fish.opacity;

  // 날씬한 방추형 구릿빛 몸체
  const dorsal = [H * 0.26, H * 0.52, H * 0.5, H * 0.34, H * 0.16];
  const ventral = [H * 0.24, H * 0.5, H * 0.48, H * 0.32, H * 0.15];
  traceSymBody(ctx, frames, dorsal, ventral, upSign);
  const grad = ctx.createLinearGradient(
    head.x,
    head.y - H * 0.5,
    tail.x,
    tail.y + H * 0.5
  );
  grad.addColorStop(0, '#f4a874');
  grad.addColorStop(0.5, fish.primaryColor);
  grad.addColorStop(1, '#d8d4c8');
  ctx.fillStyle = grad;
  ctx.fill();

  // 하레퀸 라스보라 고유의 검은 삼각 쐐기 무늬
  const f1 = frames[1];
  const f2 = frames[2];
  const f1u = getUpNormal(f1, upSign);
  const f2u = getUpNormal(f2, upSign);
  ctx.fillStyle = fish.secondaryColor;
  ctx.beginPath();
  ctx.moveTo(f1.x + f1u.ux * H * 0.28, f1.y + f1u.uy * H * 0.28);
  ctx.lineTo(tail.x, tail.y);
  ctx.lineTo(f2.x - f2u.ux * H * 0.34, f2.y - f2u.uy * H * 0.34);
  ctx.closePath();
  ctx.fill();

  // 작은 삼각 등지느러미
  ctx.fillStyle = fish.finColor;
  ctx.beginPath();
  ctx.moveTo(f1.x + f1u.ux * H * 0.45, f1.y + f1u.uy * H * 0.45);
  ctx.lineTo(
    f1.x - f1.tx * H * 0.65 + f1u.ux * H * 1.15,
    f1.y - f1.ty * H * 0.65 + f1u.uy * H * 1.15
  );
  ctx.lineTo(f2.x + f2u.ux * H * 0.4, f2.y + f2u.uy * H * 0.4);
  ctx.closePath();
  ctx.fill();

  const hu = getUpNormal(head, upSign);
  drawDetailedEye(
    ctx,
    head.x + head.tx * 2 + hu.ux * H * 0.08,
    head.y + head.ty * 2 + hu.uy * H * 0.08,
    Math.max(1.8, H * 0.2),
    '#f6e3a8'
  );
}

function drawRummyNose(
  ctx: CanvasRenderingContext2D,
  fish: FishEntity,
  frames: SpineFrame[]
): void {
  const head = frames[0];
  const f1 = frames[1];
  const tail = frames[frames.length - 1];
  const upSign = Math.cos(fish.heading) >= 0 ? -1 : 1;
  const H = fish.bodyHeight;
  const wag = Math.sin(fish.swimPhase * 1.45) * H * 0.3;

  // 러미노즈 테트라 시그니처: 흑백 체크 줄무늬 꼬리지느러미
  const tailU = getUpNormal(tail, upSign);

  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.moveTo(tail.x, tail.y);
  ctx.lineTo(tail.x - tail.tx * H * 1.3 + tailU.ux * (H * 0.92 + wag), tail.y - tail.ty * H * 1.3 + tailU.uy * (H * 0.92 + wag));
  ctx.lineTo(tail.x - tail.tx * H * 0.6 + tailU.ux * wag * 0.5, tail.y - tail.ty * H * 0.6 + tailU.uy * wag * 0.5);
  ctx.lineTo(tail.x - tail.tx * H * 1.3 - tailU.ux * (H * 0.92 - wag), tail.y - tail.ty * H * 1.3 - tailU.uy * (H * 0.92 - wag));
  ctx.closePath();
  ctx.fill();

  // 꼬리 검은 3줄 밴드
  ctx.strokeStyle = '#182028';
  ctx.lineWidth = Math.max(1.4, H * 0.22);
  ctx.beginPath();
  ctx.moveTo(tail.x - tail.tx * H * 0.25 + tailU.ux * (H * 0.22 + wag * 0.2), tail.y - tail.ty * H * 0.25 + tailU.uy * (H * 0.22 + wag * 0.2));
  ctx.lineTo(tail.x - tail.tx * H * 1.15 + tailU.ux * (H * 0.72 + wag * 0.85), tail.y - tail.ty * H * 1.15 + tailU.uy * (H * 0.72 + wag * 0.85));
  ctx.moveTo(tail.x, tail.y);
  ctx.lineTo(tail.x - tail.tx * H * 0.65 + tailU.ux * wag * 0.5, tail.y - tail.ty * H * 0.65 + tailU.uy * wag * 0.5);
  ctx.moveTo(tail.x - tail.tx * H * 0.25 - tailU.ux * (H * 0.22 - wag * 0.2), tail.y - tail.ty * H * 0.25 - tailU.uy * (H * 0.22 - wag * 0.2));
  ctx.lineTo(tail.x - tail.tx * H * 1.15 - tailU.ux * (H * 0.72 - wag * 0.85), tail.y - tail.ty * H * 1.15 - tailU.uy * (H * 0.72 - wag * 0.85));
  ctx.stroke();

  // 반투명 은백색 유선형 몸체
  const dorsal = [H * 0.26, H * 0.48, H * 0.46, H * 0.34, H * 0.16];
  const ventral = [H * 0.24, H * 0.46, H * 0.44, H * 0.32, H * 0.15];
  traceSymBody(ctx, frames, dorsal, ventral, upSign);
  ctx.fillStyle = fish.primaryColor;
  ctx.fill();

  // 붉은 주둥이(러미노즈) 마스크
  ctx.save();
  traceSymBody(ctx, frames, dorsal, ventral, upSign);
  ctx.clip();

  const noseGrad = ctx.createRadialGradient(head.x, head.y, 1, head.x, head.y, fish.length * 0.32);
  noseGrad.addColorStop(0, '#ff352e');
  noseGrad.addColorStop(0.65, fish.secondaryColor);
  noseGrad.addColorStop(1, 'rgba(220, 230, 232, 0)');
  ctx.fillStyle = noseGrad;
  ctx.fillRect(
    head.x - fish.length * 0.4,
    head.y - H,
    fish.length * 0.8,
    H * 2
  );
  ctx.restore();

  // 투명 등지느러미
  const f1u = getUpNormal(f1, upSign);
  ctx.fillStyle = 'rgba(225, 240, 246, 0.65)';
  ctx.beginPath();
  ctx.moveTo(f1.x + f1u.ux * H * 0.4, f1.y + f1u.uy * H * 0.4);
  ctx.lineTo(
    f1.x - f1.tx * H * 0.55 + f1u.ux * H * 1.05,
    f1.y - f1.ty * H * 0.55 + f1u.uy * H * 1.05
  );
  ctx.lineTo(frames[2].x + getUpNormal(frames[2], upSign).ux * H * 0.38, frames[2].y + getUpNormal(frames[2], upSign).uy * H * 0.38);
  ctx.closePath();
  ctx.fill();

  const hu = getUpNormal(head, upSign);
  drawDetailedEye(
    ctx,
    head.x + head.tx * 2 + hu.ux * H * 0.08,
    head.y + head.ty * 2 + hu.uy * H * 0.08,
    Math.max(1.8, H * 0.21),
    '#ff9a8c'
  );
}

function drawRainbowfish(
  ctx: CanvasRenderingContext2D,
  fish: FishEntity,
  frames: SpineFrame[]
): void {
  const head = frames[0];
  const f2 = frames[2];
  const f3 = frames[3];
  const tail = frames[frames.length - 1];
  const upSign = Math.cos(fish.heading) >= 0 ? -1 : 1;
  const H = fish.bodyHeight;
  const wag = Math.sin(fish.swimPhase * 1.25) * H * 0.24;

  // 이분할 등지느러미 & 갈라진 꼬리지느러미
  const tailU = getUpNormal(tail, upSign);
  ctx.fillStyle = fish.finColor;
  ctx.globalAlpha = fish.opacity * 0.85;
  ctx.beginPath();
  ctx.moveTo(tail.x, tail.y);
  ctx.lineTo(
    tail.x - tail.tx * H * 1.05 + tailU.ux * (H * 0.72 + wag),
    tail.y - tail.ty * H * 1.05 + tailU.uy * (H * 0.72 + wag)
  );
  ctx.lineTo(
    tail.x - tail.tx * H * 0.52 + tailU.ux * wag * 0.5,
    tail.y - tail.ty * H * 0.52 + tailU.uy * wag * 0.5
  );
  ctx.lineTo(
    tail.x - tail.tx * H * 1.05 - tailU.ux * (H * 0.72 - wag),
    tail.y - tail.ty * H * 1.05 - tailU.uy * (H * 0.72 - wag)
  );
  ctx.closePath();
  ctx.fill();

  const f2u = getUpNormal(f2, upSign);
  const f3u = getUpNormal(f3, upSign);
  ctx.beginPath();
  ctx.moveTo(frames[1].x + getUpNormal(frames[1], upSign).ux * H * 0.42, frames[1].y + getUpNormal(frames[1], upSign).uy * H * 0.42);
  ctx.lineTo(f2.x + f2u.ux * H * 0.9, f2.y + f2u.uy * H * 0.9);
  ctx.lineTo(f2.x + f2u.ux * H * 0.45, f2.y + f2u.uy * H * 0.45);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(f3.x + f3u.ux * H * 0.44, f3.y + f3u.uy * H * 0.44);
  ctx.lineTo(f3.x - f3.tx * H * 0.45 + f3u.ux * H * 0.86, f3.y - f3.ty * H * 0.45 + f3u.uy * H * 0.86);
  ctx.lineTo(frames[4].x + getUpNormal(frames[4], upSign).ux * H * 0.25, frames[4].y + getUpNormal(frames[4], upSign).uy * H * 0.25);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = fish.opacity;

  // 보세마니 레인보우 반반 그라데이션 몸체 (앞 청록 / 뒤 오렌지-코랄)
  const dorsal = [H * 0.24, H * 0.48, H * 0.54, H * 0.48, H * 0.3, H * 0.14];
  const ventral = [H * 0.22, H * 0.46, H * 0.54, H * 0.48, H * 0.3, H * 0.14];
  traceSymBody(ctx, frames, dorsal, ventral, upSign);
  const grad = ctx.createLinearGradient(head.x, head.y, tail.x, tail.y);
  grad.addColorStop(0, fish.primaryColor);
  grad.addColorStop(0.45, fish.primaryColor);
  grad.addColorStop(0.62, fish.secondaryColor);
  grad.addColorStop(1, fish.secondaryColor);
  ctx.fillStyle = grad;
  ctx.fill();

  // 은빛 측면 하이라이트
  ctx.strokeStyle = 'rgba(235, 250, 255, 0.38)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(frames[1].x, frames[1].y);
  ctx.lineTo(frames[4].x, frames[4].y);
  ctx.stroke();

  const hu = getUpNormal(head, upSign);
  drawDetailedEye(
    ctx,
    head.x + head.tx * 2.5 + hu.ux * H * 0.1,
    head.y + head.ty * 2.5 + hu.uy * H * 0.1,
    Math.max(2.0, H * 0.16),
    '#ffda82'
  );
}

function drawClownfish(
  ctx: CanvasRenderingContext2D,
  fish: FishEntity,
  frames: SpineFrame[]
): void {
  const head = frames[0];
  const tail = frames[frames.length - 1];
  const upSign = Math.cos(fish.heading) >= 0 ? -1 : 1;
  const H = fish.bodyHeight;
  const wag = Math.sin(fish.swimPhase * 1.35) * H * 0.18;

  // 둥근 부채꼴 검은 테두리 꼬리지느러미
  const tailU = getUpNormal(tail, upSign);
  ctx.fillStyle = fish.primaryColor;
  ctx.strokeStyle = '#181412';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(tail.x + tailU.ux * H * 0.2, tail.y + tailU.uy * H * 0.2);
  ctx.quadraticCurveTo(
    tail.x - tail.tx * H * 0.85 + tailU.ux * (H * 0.52 + wag),
    tail.y - tail.ty * H * 0.85 + tailU.uy * (H * 0.52 + wag),
    tail.x - tail.tx * H * 0.9,
    tail.y - tail.ty * H * 0.9
  );
  ctx.quadraticCurveTo(
    tail.x - tail.tx * H * 0.85 - tailU.ux * (H * 0.52 - wag),
    tail.y - tail.ty * H * 0.85 - tailU.uy * (H * 0.52 - wag),
    tail.x - tailU.ux * H * 0.2,
    tail.y - tailU.uy * H * 0.2
  );
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 등지느러미 (검은 테두리 + 주황)
  const f1 = frames[1];
  const f3 = frames[3];
  const f1u = getUpNormal(f1, upSign);
  const f3u = getUpNormal(f3, upSign);
  ctx.fillStyle = fish.primaryColor;
  ctx.beginPath();
  ctx.moveTo(f1.x + f1u.ux * H * 0.44, f1.y + f1u.uy * H * 0.44);
  ctx.quadraticCurveTo(
    frames[2].x + getUpNormal(frames[2], upSign).ux * H * 0.85,
    frames[2].y + getUpNormal(frames[2], upSign).uy * H * 0.85,
    f3.x + f3u.ux * H * 0.42,
    f3.y + f3u.uy * H * 0.42
  );
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 둥근 주황 몸통 + 3개의 흰색/검은테 세로 줄무늬
  const dorsal = [H * 0.3, H * 0.5, H * 0.52, H * 0.44, H * 0.32, H * 0.2];
  const ventral = [H * 0.28, H * 0.48, H * 0.5, H * 0.42, H * 0.3, H * 0.18];
  traceSymBody(ctx, frames, dorsal, ventral, upSign);
  const grad = ctx.createLinearGradient(head.x, head.y - H * 0.4, tail.x, tail.y + H * 0.4);
  grad.addColorStop(0, '#ff8636');
  grad.addColorStop(0.55, fish.primaryColor);
  grad.addColorStop(1, '#d84e18');
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.save();
  traceSymBody(ctx, frames, dorsal, ventral, upSign);
  ctx.clip();

  const barFrames = [frames[1], frames[2], frames[4]];
  const barWidths = [H * 0.28, H * 0.34, H * 0.2];
  for (let b = 0; b < barFrames.length; b++) {
    const bf = barFrames[b];
    const bw = barWidths[b];
    const bfAngle = Math.atan2(bf.ty, bf.tx);
    ctx.fillStyle = '#181412';
    ctx.beginPath();
    ctx.ellipse(bf.x, bf.y, bw + 1.4, H * 0.72, bfAngle, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = fish.secondaryColor;
    ctx.beginPath();
    ctx.ellipse(bf.x + bf.tx * 0.2, bf.y + bf.ty * 0.2, bw, H * 0.7, bfAngle, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // 둥근 검은 테두리 가슴지느러미
  ctx.fillStyle = fish.primaryColor;
  ctx.strokeStyle = '#181412';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.ellipse(
    f1.x - f1u.ux * H * 0.1,
    f1.y - f1u.uy * H * 0.1,
    H * 0.24,
    H * 0.15,
    fish.heading + Math.sin(fish.swimPhase * 2) * 0.25,
    0,
    Math.PI * 2
  );
  ctx.fill();
  ctx.stroke();

  const hu = getUpNormal(head, upSign);
  drawDetailedEye(
    ctx,
    head.x + head.tx * 2 + hu.ux * H * 0.1,
    head.y + head.ty * 2 + hu.uy * H * 0.1,
    Math.max(2.0, H * 0.15),
    '#f6b85c'
  );
}

function drawBlueTang(
  ctx: CanvasRenderingContext2D,
  fish: FishEntity,
  frames: SpineFrame[]
): void {
  const head = frames[0];
  const tail = frames[frames.length - 1];
  const upSign = Math.cos(fish.heading) >= 0 ? -1 : 1;
  const H = fish.bodyHeight;
  const wag = Math.sin(fish.swimPhase * 1.3) * H * 0.18;

  // 레갈 블루탱 시그니처: 선명한 노란 쐐기형 꼬리지느러미 (상하 검은 테두리)
  const tailU = getUpNormal(tail, upSign);
  ctx.fillStyle = fish.finColor;
  ctx.beginPath();
  ctx.moveTo(tail.x, tail.y);
  ctx.lineTo(tail.x - tail.tx * H * 0.78 + tailU.ux * (H * 0.44 + wag), tail.y - tail.ty * H * 0.78 + tailU.uy * (H * 0.44 + wag));
  ctx.lineTo(tail.x - tail.tx * H * 0.78 - tailU.ux * (H * 0.44 - wag), tail.y - tail.ty * H * 0.78 - tailU.uy * (H * 0.44 - wag));
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = fish.secondaryColor;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(tail.x, tail.y);
  ctx.lineTo(tail.x - tail.tx * H * 0.78 + tailU.ux * (H * 0.44 + wag), tail.y - tail.ty * H * 0.78 + tailU.uy * (H * 0.44 + wag));
  ctx.moveTo(tail.x, tail.y);
  ctx.lineTo(tail.x - tail.tx * H * 0.78 - tailU.ux * (H * 0.44 - wag), tail.y - tail.ty * H * 0.78 - tailU.uy * (H * 0.44 - wag));
  ctx.stroke();

  // 난형 코발트 블루 몸통
  const dorsal = [H * 0.25, H * 0.48, H * 0.52, H * 0.44, H * 0.28, H * 0.13];
  const ventral = [H * 0.23, H * 0.46, H * 0.5, H * 0.42, H * 0.26, H * 0.12];
  traceSymBody(ctx, frames, dorsal, ventral, upSign);
  const grad = ctx.createLinearGradient(head.x, head.y - H * 0.5, tail.x, tail.y + H * 0.5);
  grad.addColorStop(0, '#2a76f0');
  grad.addColorStop(0.55, fish.primaryColor);
  grad.addColorStop(1, '#184bb0');
  ctx.fillStyle = grad;
  ctx.fill();

  // 팔레트 모양 검은 곡선 무늬
  ctx.save();
  traceSymBody(ctx, frames, dorsal, ventral, upSign);
  ctx.clip();
  ctx.fillStyle = fish.secondaryColor;
  ctx.beginPath();
  const f1u = getUpNormal(frames[1], upSign);
  const f2u = getUpNormal(frames[2], upSign);
  const f4u = getUpNormal(frames[4], upSign);
  ctx.moveTo(head.x + getUpNormal(head, upSign).ux * H * 0.12, head.y + getUpNormal(head, upSign).uy * H * 0.12);
  ctx.quadraticCurveTo(
    frames[2].x + f2u.ux * H * 0.48,
    frames[2].y + f2u.uy * H * 0.48,
    tail.x + tailU.ux * H * 0.14,
    tail.y + tailU.uy * H * 0.14
  );
  ctx.lineTo(tail.x - tailU.ux * H * 0.1, tail.y - tailU.uy * H * 0.1);
  ctx.quadraticCurveTo(
    frames[4].x + f4u.ux * H * 0.12,
    frames[4].y + f4u.uy * H * 0.12,
    frames[2].x + f2u.ux * H * 0.08,
    frames[2].y + f2u.uy * H * 0.08
  );
  ctx.quadraticCurveTo(
    frames[1].x - f1u.ux * H * 0.15,
    frames[1].y - f1u.uy * H * 0.15,
    frames[1].x + f1u.ux * H * 0.1,
    frames[1].y + f1u.uy * H * 0.1
  );
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // 노란 포인트 가슴지느러미
  ctx.fillStyle = fish.finColor;
  ctx.globalAlpha = fish.opacity * 0.78;
  ctx.beginPath();
  ctx.ellipse(
    frames[1].x,
    frames[1].y - f1u.uy * H * 0.12,
    H * 0.22,
    H * 0.11,
    fish.heading + Math.sin(fish.swimPhase * 1.8) * 0.2,
    0,
    Math.PI * 2
  );
  ctx.fill();
  ctx.globalAlpha = fish.opacity;

  const hu = getUpNormal(head, upSign);
  drawDetailedEye(
    ctx,
    head.x + head.tx * 2.5 + hu.ux * H * 0.1,
    head.y + head.ty * 2.5 + hu.uy * H * 0.1,
    Math.max(2.0, H * 0.13),
    '#74b8ff'
  );
}

function drawYellowTang(
  ctx: CanvasRenderingContext2D,
  fish: FishEntity,
  frames: SpineFrame[]
): void {
  const head = frames[0];
  const mid = frames[2];
  const tail = frames[frames.length - 1];
  const upSign = Math.cos(fish.heading) >= 0 ? -1 : 1;
  const H = fish.bodyHeight;
  const wag = Math.sin(fish.swimPhase * 1.2) * H * 0.16;

  // 연한 레몬 델타 꼬리지느러미
  const tailU = getUpNormal(tail, upSign);
  ctx.fillStyle = fish.finColor;
  ctx.globalAlpha = fish.opacity * 0.85;
  ctx.beginPath();
  ctx.moveTo(tail.x, tail.y);
  ctx.lineTo(tail.x - tail.tx * H * 0.56 + tailU.ux * (H * 0.38 + wag), tail.y - tail.ty * H * 0.56 + tailU.uy * (H * 0.38 + wag));
  ctx.lineTo(tail.x - tail.tx * H * 0.56 - tailU.ux * (H * 0.38 - wag), tail.y - tail.ty * H * 0.56 - tailU.uy * (H * 0.38 - wag));
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = fish.opacity;

  // 높게 펼쳐진 돛 같은 등/뒷지느러미
  const dorsal = [H * 0.18, H * 0.48, H * 0.56, H * 0.46, H * 0.28, H * 0.11];
  const ventral = [H * 0.16, H * 0.46, H * 0.54, H * 0.45, H * 0.27, H * 0.1];
  ctx.fillStyle = fish.finColor;
  ctx.globalAlpha = fish.opacity * 0.72;
  traceSymBody(
    ctx,
    frames,
    dorsal.map((v, i) => (i >= 1 && i <= 4 ? v * 1.24 : v)),
    ventral.map((v, i) => (i >= 1 && i <= 4 ? v * 1.22 : v)),
    upSign
  );
  ctx.fill();
  ctx.globalAlpha = fish.opacity;

  // 선명한 황금빛 마름모 체형
  traceSymBody(ctx, frames, dorsal, ventral, upSign);
  const midU = getUpNormal(mid, upSign);
  const grad = ctx.createRadialGradient(
    mid.x + midU.ux * H * 0.08,
    mid.y + midU.uy * H * 0.08,
    H * 0.06,
    mid.x,
    mid.y,
    H * 0.65
  );
  grad.addColorStop(0, '#fff27a');
  grad.addColorStop(0.6, fish.primaryColor);
  grad.addColorStop(1, '#d8a612');
  ctx.fillStyle = grad;
  ctx.fill();

  // 탱 특유의 꼬리 앞 흰색 가시 마크
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.ellipse(
    tail.x + tail.tx * 3,
    tail.y + tail.ty * 3,
    2.8,
    1.3,
    Math.atan2(tail.ty, tail.tx),
    0,
    Math.PI * 2
  );
  ctx.fill();

  const hu = getUpNormal(head, upSign);
  drawDetailedEye(
    ctx,
    head.x + head.tx * 2.5 + hu.ux * H * 0.1,
    head.y + head.ty * 2.5 + hu.uy * H * 0.1,
    Math.max(2.0, H * 0.12),
    '#ffda5a'
  );
}

function drawButterflyfish(
  ctx: CanvasRenderingContext2D,
  fish: FishEntity,
  frames: SpineFrame[]
): void {
  const head = frames[0];
  const f1 = frames[1];
  const f3 = frames[3];
  const tail = frames[frames.length - 1];
  const upSign = Math.cos(fish.heading) >= 0 ? -1 : 1;
  const H = fish.bodyHeight;
  const wag = Math.sin(fish.swimPhase * 1.2) * H * 0.16;

  // 반투명 부채꼴 꼬리
  const tailU = getUpNormal(tail, upSign);
  ctx.fillStyle = 'rgba(250, 240, 210, 0.78)';
  ctx.beginPath();
  ctx.moveTo(tail.x, tail.y);
  ctx.lineTo(tail.x - tail.tx * H * 0.5 + tailU.ux * (H * 0.34 + wag), tail.y - tail.ty * H * 0.5 + tailU.uy * (H * 0.34 + wag));
  ctx.lineTo(tail.x - tail.tx * H * 0.5 - tailU.ux * (H * 0.34 - wag), tail.y - tail.ty * H * 0.5 - tailU.uy * (H * 0.34 - wag));
  ctx.closePath();
  ctx.fill();

  // 날카로운 주둥이 + 높은 다이아몬드형 몸통
  const dorsal = [H * 0.14, H * 0.48, H * 0.55, H * 0.45, H * 0.28, H * 0.11];
  const ventral = [H * 0.14, H * 0.45, H * 0.52, H * 0.43, H * 0.27, H * 0.1];
  traceSymBody(ctx, frames, dorsal, ventral, upSign);
  ctx.fillStyle = fish.primaryColor;
  ctx.fill();

  // 등/뒷지느러미 골드 테두리
  ctx.fillStyle = fish.finColor;
  ctx.globalAlpha = fish.opacity * 0.7;
  traceSymBody(
    ctx,
    frames,
    dorsal.map((v, i) => (i >= 1 && i <= 4 ? v * 1.15 : v)),
    ventral.map((v, i) => (i >= 1 && i <= 4 ? v * 1.14 : v)),
    upSign
  );
  ctx.fill();
  ctx.globalAlpha = fish.opacity;

  ctx.save();
  traceSymBody(ctx, frames, dorsal, ventral, upSign);
  ctx.clip();

  // 나비고기 특유의 세로 띠(눈 가림대 포함)
  const stripes = [head, f1, frames[2], f3];
  for (let i = 0; i < stripes.length; i++) {
    const sf = stripes[i];
    ctx.fillStyle = i === 0 && fish.variant % 2 === 1 ? '#1e252e' : fish.secondaryColor;
    ctx.beginPath();
    ctx.ellipse(sf.x, sf.y, i === 0 ? H * 0.13 : H * 0.16, H * 0.7, Math.atan2(sf.ty, sf.tx), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // 포식자 교란용 뒤쪽 눈 모양 반점(Ocellus)
  const f3u = getUpNormal(f3, upSign);
  const spotX = f3.x + f3u.ux * H * 0.28;
  const spotY = f3.y + f3u.uy * H * 0.28;
  ctx.fillStyle = '#fff8ec';
  ctx.beginPath();
  ctx.arc(spotX, spotY, Math.max(2.4, H * 0.14), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#182028';
  ctx.beginPath();
  ctx.arc(spotX, spotY, Math.max(1.7, H * 0.1), 0, Math.PI * 2);
  ctx.fill();

  const hu = getUpNormal(head, upSign);
  drawDetailedEye(
    ctx,
    head.x + head.tx * 2.2 + hu.ux * H * 0.08,
    head.y + head.ty * 2.2 + hu.uy * H * 0.08,
    Math.max(1.9, H * 0.11),
    '#f4d678'
  );
}

function drawTurtleFlipper(
  ctx: CanvasRenderingContext2D,
  anchorX: number,
  anchorY: number,
  flipperLen: number,
  flipperWid: number,
  angle: number,
  color: string,
  darkBorder: string
): void {
  ctx.save();
  ctx.translate(anchorX, anchorY);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.strokeStyle = darkBorder;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, -flipperWid * 0.35);
  ctx.quadraticCurveTo(flipperLen * 0.45, -flipperWid * 0.6, flipperLen, -flipperWid * 0.15);
  ctx.quadraticCurveTo(flipperLen * 0.85, flipperWid * 0.55, 0, flipperWid * 0.35);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawMiniTurtle(
  ctx: CanvasRenderingContext2D,
  fish: FishEntity
): void {
  const L = fish.length;
  const H = fish.bodyHeight;
  const flipX = Math.cos(fish.heading) >= 0 ? 1 : -1;
  const pitch = clamp(Math.sin(fish.heading) * 0.38, -0.42, 0.42) * flipX;
  const paddleA = Math.sin(fish.swimPhase * 0.95);
  const paddleB = Math.sin(fish.swimPhase * 0.95 + Math.PI);

  ctx.save();
  ctx.translate(fish.x, fish.y);
  ctx.scale(flipX, 1);
  ctx.rotate(pitch);

  // 1. 뒤쪽(원거리) 지느러미 다리 2개
  drawTurtleFlipper(
    ctx,
    -L * 0.22,
    H * 0.24,
    L * 0.28,
    H * 0.14,
    Math.PI * 0.68 + paddleB * 0.38,
    '#435e36',
    '#273820'
  );
  drawTurtleFlipper(
    ctx,
    L * 0.18,
    H * 0.22,
    L * 0.34,
    H * 0.16,
    Math.PI * 0.35 + paddleA * 0.42,
    '#435e36',
    '#273820'
  );

  // 2. 작은 꼬리
  ctx.fillStyle = '#567844';
  ctx.beginPath();
  ctx.moveTo(-L * 0.36, H * 0.1);
  ctx.lineTo(-L * 0.52, H * 0.16);
  ctx.lineTo(-L * 0.36, H * 0.2);
  ctx.closePath();
  ctx.fill();

  // 3. 크림 골드 배딱지 (Plastron)
  ctx.fillStyle = fish.secondaryColor;
  ctx.strokeStyle = '#6f623a';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.ellipse(0, H * 0.19, L * 0.36, H * 0.15, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // 4. 뻗은 목 & 작은 거북이 머리 (호흡 부상 시 고개를 살짝 위쪽으로)
  const headLift = fish.surfacingForAir ? -H * 0.1 : Math.sin(fish.swimPhase * 0.5) * H * 0.04;
  const headX = L * 0.43;
  const headY = -H * 0.02 + headLift;

  ctx.strokeStyle = fish.finColor;
  ctx.lineWidth = Math.max(4, H * 0.24);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(L * 0.26, H * 0.08);
  ctx.quadraticCurveTo(L * 0.36, H * 0.04, headX, headY);
  ctx.stroke();

  ctx.fillStyle = fish.finColor;
  ctx.beginPath();
  ctx.ellipse(headX, headY, L * 0.13, H * 0.16, -0.15, 0, Math.PI * 2);
  ctx.fill();

  // 붉은귀거북 포인트 줄무늬
  ctx.fillStyle = '#e0583c';
  ctx.beginPath();
  ctx.ellipse(headX - L * 0.03, headY - H * 0.01, L * 0.055, H * 0.042, -0.1, 0, Math.PI * 2);
  ctx.fill();

  drawDetailedEye(ctx, headX + L * 0.04, headY - H * 0.04, Math.max(1.8, H * 0.085), '#f5e296');

  // 5. 돔형 올리브 카라페이스 등껍질 & 거북이 등판(Scute) 무늬
  const shellGrad = ctx.createRadialGradient(-L * 0.05, -H * 0.2, H * 0.08, 0, -H * 0.02, L * 0.45);
  shellGrad.addColorStop(0, '#789c58');
  shellGrad.addColorStop(0.65, fish.primaryColor);
  shellGrad.addColorStop(1, '#314926');

  ctx.fillStyle = shellGrad;
  ctx.strokeStyle = '#a89652';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-L * 0.38, H * 0.14);
  ctx.quadraticCurveTo(-L * 0.36, -H * 0.48, 0, -H * 0.48);
  ctx.quadraticCurveTo(L * 0.36, -H * 0.46, L * 0.37, H * 0.13);
  ctx.quadraticCurveTo(0, H * 0.24, -L * 0.38, H * 0.14);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 등껍질 육각 배갑 무늬 선
  ctx.strokeStyle = 'rgba(218, 206, 130, 0.45)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-L * 0.22, -H * 0.08);
  ctx.lineTo(-L * 0.08, -H * 0.3);
  ctx.lineTo(L * 0.08, -H * 0.3);
  ctx.lineTo(L * 0.22, -H * 0.08);
  ctx.moveTo(-L * 0.1, -H * 0.06);
  ctx.lineTo(L * 0.1, -H * 0.06);
  ctx.moveTo(-L * 0.08, -H * 0.3);
  ctx.lineTo(-L * 0.1, -H * 0.06);
  ctx.lineTo(-L * 0.18, H * 0.14);
  ctx.moveTo(L * 0.08, -H * 0.3);
  ctx.lineTo(L * 0.1, -H * 0.06);
  ctx.lineTo(L * 0.18, H * 0.14);
  ctx.stroke();

  // 6. 앞쪽(근거리) 지느러미 다리 2개
  drawTurtleFlipper(
    ctx,
    -L * 0.2,
    H * 0.18,
    L * 0.3,
    H * 0.16,
    Math.PI * 0.64 + paddleA * 0.42,
    fish.finColor,
    '#344c28'
  );
  drawTurtleFlipper(
    ctx,
    L * 0.16,
    H * 0.16,
    L * 0.38,
    H * 0.18,
    Math.PI * 0.3 + paddleB * 0.46,
    fish.finColor,
    '#344c28'
  );

  ctx.restore();
}

export function drawExtraRealisticFish(
  ctx: CanvasRenderingContext2D,
  fish: FishEntity,
  frames: SpineFrame[]
): void {
  switch (fish.species) {
    case 'discus':
      drawDiscus(ctx, fish, frames);
      break;
    case 'rasbora':
      drawRasbora(ctx, fish, frames);
      break;
    case 'rummyNose':
      drawRummyNose(ctx, fish, frames);
      break;
    case 'rainbowfish':
      drawRainbowfish(ctx, fish, frames);
      break;
    case 'clownfish':
      drawClownfish(ctx, fish, frames);
      break;
    case 'blueTang':
      drawBlueTang(ctx, fish, frames);
      break;
    case 'yellowTang':
      drawYellowTang(ctx, fish, frames);
      break;
    case 'butterflyfish':
      drawButterflyfish(ctx, fish, frames);
      break;
    case 'miniTurtle':
      drawMiniTurtle(ctx, fish);
      break;
    case 'goldfish':
    case 'koi':
    case 'pearlGourami':
    case 'ramirezi':
    case 'moorishIdol':
      drawNewRealisticFish(ctx, fish, frames);
      break;
    default:
      break;
  }
}
