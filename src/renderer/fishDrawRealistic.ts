import { clamp, lerp } from '../engine/math';
import { isJellyfishSpecies } from '../engine/fishSystem';
import { isSeasonalFishSpecies } from '../services/seasonalSpecial';
import {
  drawRealisticJellyfish,
  drawRealisticSeahorse,
} from './creatureDrawAquatic';
import { drawRealisticSeasonalCreature } from './creatureDrawSeasonal';
import { drawExtraRealisticFish } from './fishDrawExtra';
import type { CleanerEntity, FishEntity, SpineSegment } from '../types/aquarium';

export interface SpineFrame {
  x: number;
  y: number;
  nx: number;
  ny: number;
  tx: number;
  ty: number;
}

function buildSpineFrames(segments: SpineSegment[]): SpineFrame[] {
  return segments.map((seg) => {
    const tx = Math.cos(seg.angle);
    const ty = Math.sin(seg.angle);
    return {
      x: seg.x,
      y: seg.y,
      tx,
      ty,
      nx: -ty,
      ny: tx,
    };
  });
}

function traceBodyOutline(
  ctx: CanvasRenderingContext2D,
  frames: SpineFrame[],
  topWidths: number[],
  botWidths: number[],
  dorsalSign: number,
  noseExtend: number
): void {
  const head = frames[0];
  const tail = frames[frames.length - 1];
  const noseX = head.x + head.tx * noseExtend;
  const noseY = head.y + head.ty * noseExtend;

  ctx.beginPath();
  ctx.moveTo(noseX, noseY);

  // 등 쪽 윤곽선
  for (let i = 0; i < frames.length; i++) {
    const f = frames[i];
    const w = topWidths[i];
    const px = f.x + f.nx * dorsalSign * w;
    const py = f.y + f.ny * dorsalSign * w;
    if (i === 0) {
      ctx.quadraticCurveTo(noseX, noseY, px, py);
    } else {
      const prev = frames[i - 1];
      const prevW = topWidths[i - 1];
      const cx = prev.x + prev.nx * dorsalSign * prevW;
      const cy = prev.y + prev.ny * dorsalSign * prevW;
      ctx.quadraticCurveTo(cx, cy, (cx + px) * 0.5, (cy + py) * 0.5);
    }
  }

  ctx.lineTo(tail.x, tail.y);

  // 배 쪽 윤곽선 (역순)
  for (let i = frames.length - 1; i >= 0; i--) {
    const f = frames[i];
    const w = botWidths[i];
    const px = f.x - f.nx * dorsalSign * w;
    const py = f.y - f.ny * dorsalSign * w;
    if (i === frames.length - 1) {
      ctx.lineTo(px, py);
    } else {
      const next = frames[i + 1];
      const nextW = botWidths[i + 1];
      const cx = next.x - next.nx * dorsalSign * nextW;
      const cy = next.y - next.ny * dorsalSign * nextW;
      ctx.quadraticCurveTo(cx, cy, (cx + px) * 0.5, (cy + py) * 0.5);
    }
  }

  ctx.closePath();
}

function drawFishEye(
  ctx: CanvasRenderingContext2D,
  head: SpineFrame,
  dorsalSign: number,
  forwardOffset: number,
  upOffset: number,
  radius: number
): void {
  const ex = head.x + head.tx * forwardOffset + head.nx * dorsalSign * upOffset;
  const ey = head.y + head.ty * forwardOffset + head.ny * dorsalSign * upOffset;

  ctx.fillStyle = 'rgba(218, 236, 238, 0.86)';
  ctx.beginPath();
  ctx.arc(ex, ey, radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#09141b';
  ctx.beginPath();
  ctx.arc(ex + head.tx * radius * 0.14, ey + head.ty * radius * 0.14, radius * 0.62, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.beginPath();
  ctx.arc(ex - radius * 0.2, ey - radius * 0.25, radius * 0.24, 0, Math.PI * 2);
  ctx.fill();
}

/**
 * 사실적 모드: 5~8개 척추 세그먼트를 따라 관상어를 다층 반투명 음영으로 그린다.
 */
export function drawRealisticFish(
  ctx: CanvasRenderingContext2D,
  fish: FishEntity,
  time: number
): void {
  if (fish.segments.length < 3 || fish.opacity <= 0.01) return;

  const frames = buildSpineFrames(fish.segments);
  const dorsalSign = Math.cos(fish.heading) >= 0 ? -1 : 1;

  ctx.save();
  ctx.globalAlpha = clamp(fish.opacity, 0, 1);

  if (fish.species === 'neonTetra') {
    drawNeonTetra(ctx, fish, frames, dorsalSign);
  } else if (fish.species === 'guppy') {
    drawGuppy(ctx, fish, frames, dorsalSign);
  } else if (fish.species === 'angelfish') {
    drawAngelfish(ctx, fish, frames, dorsalSign, time);
  } else if (fish.species === 'hastatus') {
    drawHastatus(ctx, fish, frames, dorsalSign);
  } else if (fish.species === 'glowTetra') {
    drawGlowTetra(ctx, fish, frames, dorsalSign);
  } else if (fish.species === 'betta') {
    drawBetta(ctx, fish, frames, dorsalSign, time);
  } else if (isJellyfishSpecies(fish.species)) {
    drawRealisticJellyfish(ctx, fish, frames, time);
  } else if (fish.species === 'seahorse') {
    drawRealisticSeahorse(ctx, fish, time);
  } else if (isSeasonalFishSpecies(fish.species)) {
    drawRealisticSeasonalCreature(ctx, fish, frames, dorsalSign, time);
  } else {
    drawExtraRealisticFish(ctx, fish, frames);
  }

  ctx.restore();
}

function drawNeonTetra(
  ctx: CanvasRenderingContext2D,
  fish: FishEntity,
  frames: SpineFrame[],
  dorsalSign: number
): void {
  const L = fish.length;
  const h = fish.bodyHeight * 0.52;
  const topW = [h * 0.78, h * 1.05, h * 0.92, h * 0.6, h * 0.28];
  const botW = [h * 0.72, h * 1.12, h * 0.95, h * 0.6, h * 0.28];
  const tail = frames[frames.length - 1];
  const head = frames[0];

  // 반투명 두 갈래 꼬리지느러미
  const tailWag = Math.sin(fish.swimPhase - 2.2) * 0.24;
  const tailLen = L * 0.34;
  const tailHalf = h * 1.4;
  ctx.save();
  ctx.translate(tail.x, tail.y);
  ctx.rotate(Math.atan2(tail.ty, tail.tx) + Math.PI + tailWag);
  ctx.fillStyle = 'rgba(185, 228, 240, 0.45)';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(tailLen, -tailHalf);
  ctx.quadraticCurveTo(tailLen * 0.65, 0, tailLen, tailHalf);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // 작은 등지느러미
  const f1 = frames[1];
  const f2 = frames[2];
  ctx.fillStyle = 'rgba(182, 232, 245, 0.48)';
  ctx.beginPath();
  ctx.moveTo(f1.x + f1.nx * dorsalSign * topW[1] * 0.85, f1.y + f1.ny * dorsalSign * topW[1] * 0.85);
  ctx.lineTo(
    (f1.x + f2.x) * 0.5 + f1.nx * dorsalSign * (topW[1] + h * 1.4) - f1.tx * (L * 0.07),
    (f1.y + f2.y) * 0.5 + f1.ny * dorsalSign * (topW[1] + h * 1.4) - f1.ty * (L * 0.07)
  );
  ctx.lineTo(f2.x + f2.nx * dorsalSign * topW[2] * 0.8, f2.y + f2.ny * dorsalSign * topW[2] * 0.8);
  ctx.closePath();
  ctx.fill();

  // 몸통 기본 실버 그라디언트
  traceBodyOutline(ctx, frames, topW, botW, dorsalSign, L * 0.17);
  const bodyGrad = ctx.createLinearGradient(head.x, head.y, tail.x, tail.y);
  bodyGrad.addColorStop(0, '#c8dfe6');
  bodyGrad.addColorStop(0.55, '#9abcc8');
  bodyGrad.addColorStop(1, '#c9433d');
  ctx.fillStyle = bodyGrad;
  ctx.fill();

  // 후반부 하단 붉은 포인트 (클리핑 없이 몸통 윤곽 내 직접 채색)
  const f3 = frames[3];
  const f4 = frames[4];
  ctx.fillStyle = 'rgba(232, 56, 52, 0.88)';
  ctx.beginPath();
  ctx.moveTo(f2.x, f2.y);
  ctx.lineTo(f3.x, f3.y);
  ctx.lineTo(
    f4.x + f4.nx * dorsalSign * topW[4] * 0.55,
    f4.y + f4.ny * dorsalSign * topW[4] * 0.55
  );
  ctx.lineTo(
    f4.x - f4.nx * dorsalSign * botW[4] * 0.95,
    f4.y - f4.ny * dorsalSign * botW[4] * 0.95
  );
  ctx.lineTo(
    f3.x - f3.nx * dorsalSign * botW[3] * 0.92,
    f3.y - f3.ny * dorsalSign * botW[3] * 0.92
  );
  ctx.lineTo(
    f2.x - f2.nx * dorsalSign * botW[2] * 0.84,
    f2.y - f2.ny * dorsalSign * botW[2] * 0.84
  );
  ctx.closePath();
  ctx.fill();

  // 형광 시안 블루 측선 띠
  ctx.strokeStyle = 'rgba(54, 224, 255, 0.94)';
  ctx.lineWidth = Math.max(1.4, h * 0.66);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(
    head.x + head.tx * (L * 0.08) + head.nx * dorsalSign * (h * 0.12),
    head.y + head.ty * (L * 0.08) + head.ny * dorsalSign * (h * 0.12)
  );
  for (let i = 1; i < 4; i++) {
    ctx.lineTo(
      frames[i].x + frames[i].nx * dorsalSign * (h * 0.17),
      frames[i].y + frames[i].ny * dorsalSign * (h * 0.17)
    );
  }
  ctx.stroke();

  drawFishEye(ctx, head, dorsalSign, L * 0.075, h * 0.24, Math.max(1.3, h * 0.45));
}

function drawGuppy(
  ctx: CanvasRenderingContext2D,
  fish: FishEntity,
  frames: SpineFrame[],
  dorsalSign: number
): void {
  const h = fish.bodyHeight * 0.54;
  const topW = [h * 0.72, h * 1.0, h * 0.92, h * 0.68, h * 0.45, h * 0.28];
  const botW = [h * 0.68, h * 1.05, h * 0.95, h * 0.66, h * 0.42, h * 0.28];
  const head = frames[0];
  const tail = frames[frames.length - 1];

  // 화려한 반투명 부채 꼬리 (후단 세그먼트 움직임 연동)
  const tailWag = Math.sin(fish.swimPhase - 2.6) * 0.22;
  const tailLen = fish.length * 0.44;
  ctx.save();
  ctx.translate(tail.x, tail.y);
  ctx.rotate(Math.atan2(tail.ty, tail.tx) + Math.PI + tailWag);

  const tailGrad = ctx.createRadialGradient(2, 0, 2, tailLen * 0.55, 0, tailLen);
  tailGrad.addColorStop(0, fish.primaryColor);
  tailGrad.addColorStop(0.65, fish.finColor);
  tailGrad.addColorStop(1, 'rgba(255, 255, 255, 0.22)');

  ctx.globalAlpha *= 0.82;
  ctx.fillStyle = tailGrad;
  ctx.beginPath();
  ctx.moveTo(0, -1.6);
  ctx.quadraticCurveTo(tailLen * 0.55, -tailLen * 0.62, tailLen, -tailLen * 0.48);
  ctx.quadraticCurveTo(tailLen * 1.06, 0, tailLen, tailLen * 0.48);
  ctx.quadraticCurveTo(tailLen * 0.55, tailLen * 0.62, 0, 1.6);
  ctx.closePath();
  ctx.fill();

  // 꼬리 지느러미 결
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.26)';
  ctx.lineWidth = 0.7;
  for (let r = -2; r <= 2; r++) {
    ctx.beginPath();
    ctx.moveTo(1, 0);
    ctx.lineTo(tailLen * 0.9, r * tailLen * 0.16);
    ctx.stroke();
  }
  ctx.restore();

  // 등지느러미 베일
  const f1 = frames[1];
  const f3 = frames[3];
  ctx.fillStyle = fish.finColor;
  ctx.save();
  ctx.globalAlpha *= 0.66;
  ctx.beginPath();
  ctx.moveTo(f1.x + f1.nx * dorsalSign * topW[1] * 0.85, f1.y + f1.ny * dorsalSign * topW[1] * 0.85);
  ctx.quadraticCurveTo(
    f3.x + f3.nx * dorsalSign * (topW[2] + 9),
    f3.y + f3.ny * dorsalSign * (topW[2] + 9),
    f3.x + f3.nx * dorsalSign * topW[3] * 0.7,
    f3.y + f3.ny * dorsalSign * topW[3] * 0.7
  );
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // 몸통 다층 음영
  traceBodyOutline(ctx, frames, topW, botW, dorsalSign, 5.8);
  const bodyGrad = ctx.createLinearGradient(head.x, head.y, tail.x, tail.y);
  bodyGrad.addColorStop(0, '#cfd8d4');
  bodyGrad.addColorStop(0.55, fish.secondaryColor);
  bodyGrad.addColorStop(1, fish.primaryColor);
  ctx.fillStyle = bodyGrad;
  ctx.fill();

  // 은은한 비늘 광택 하이라이트
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
  ctx.lineWidth = 0.9;
  ctx.stroke();

  drawFishEye(ctx, head, dorsalSign, 2.5, 1.1, 2.0);
}

function drawAngelfish(
  ctx: CanvasRenderingContext2D,
  fish: FishEntity,
  frames: SpineFrame[],
  dorsalSign: number,
  time: number
): void {
  const h = fish.bodyHeight * 0.56;
  const topW = [h * 0.36, h * 0.95, h * 1.12, h * 0.78, h * 0.34, h * 0.16];
  const botW = [h * 0.34, h * 0.92, h * 1.08, h * 0.75, h * 0.34, h * 0.16];
  const head = frames[0];
  const mid = frames[2];
  const tail = frames[frames.length - 1];

  const finSway = Math.sin(fish.swimPhase * 0.75 + time * 0.8) * 3.5;

  // 길게 뻗은 위쪽 등지느러미 & 아래쪽 뒷지느러미
  ctx.save();
  ctx.globalAlpha *= 0.78;
  ctx.fillStyle = fish.finColor;

  // 등지느러미
  ctx.beginPath();
  ctx.moveTo(frames[1].x + frames[1].nx * dorsalSign * topW[1] * 0.8, frames[1].y + frames[1].ny * dorsalSign * topW[1] * 0.8);
  ctx.quadraticCurveTo(
    mid.x + mid.nx * dorsalSign * (h + 18) - mid.tx * 8,
    mid.y + mid.ny * dorsalSign * (h + 18) - mid.ty * 8 + finSway * 0.4,
    frames[4].x + frames[4].nx * dorsalSign * (h + 24) - frames[4].tx * 16,
    frames[4].y + frames[4].ny * dorsalSign * (h + 24) - frames[4].ty * 16 + finSway
  );
  ctx.quadraticCurveTo(
    frames[3].x + frames[3].nx * dorsalSign * (h * 0.95),
    frames[3].y + frames[3].ny * dorsalSign * (h * 0.95),
    frames[4].x + frames[4].nx * dorsalSign * topW[4],
    frames[4].y + frames[4].ny * dorsalSign * topW[4]
  );
  ctx.closePath();
  ctx.fill();

  // 뒷지느러미
  ctx.beginPath();
  ctx.moveTo(frames[1].x - frames[1].nx * dorsalSign * botW[1] * 0.8, frames[1].y - frames[1].ny * dorsalSign * botW[1] * 0.8);
  ctx.quadraticCurveTo(
    mid.x - mid.nx * dorsalSign * (h + 19) - mid.tx * 8,
    mid.y - mid.ny * dorsalSign * (h + 19) - mid.ty * 8 - finSway * 0.4,
    frames[4].x - frames[4].nx * dorsalSign * (h + 25) - frames[4].tx * 16,
    frames[4].y - frames[4].ny * dorsalSign * (h + 25) - frames[4].ty * 16 + finSway
  );
  ctx.quadraticCurveTo(
    frames[3].x - frames[3].nx * dorsalSign * (h * 0.95),
    frames[3].y - frames[3].ny * dorsalSign * (h * 0.95),
    frames[4].x - frames[4].nx * dorsalSign * botW[4],
    frames[4].y - frames[4].ny * dorsalSign * botW[4]
  );
  ctx.closePath();
  ctx.fill();

  // 가느다란 배지느러미 필라멘트
  ctx.strokeStyle = 'rgba(225, 238, 240, 0.55)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(frames[1].x - frames[1].nx * dorsalSign * botW[1] * 0.7, frames[1].y - frames[1].ny * dorsalSign * botW[1] * 0.7);
  ctx.quadraticCurveTo(
    frames[2].x - frames[2].nx * dorsalSign * (h + 16),
    frames[2].y - frames[2].ny * dorsalSign * (h + 16),
    frames[3].x - frames[3].nx * dorsalSign * (h + 20) - frames[3].tx * 8,
    frames[3].y - frames[3].ny * dorsalSign * (h + 20) - frames[3].ty * 8 + finSway * 0.6
  );
  ctx.stroke();

  // 부채꼴 꼬리지느러미
  const tailWag = Math.sin(fish.swimPhase - 2.0) * 0.16;
  ctx.save();
  ctx.translate(tail.x, tail.y);
  ctx.rotate(Math.atan2(tail.ty, tail.tx) + Math.PI + tailWag);
  ctx.fillStyle = 'rgba(210, 224, 228, 0.5)';
  ctx.beginPath();
  ctx.moveTo(0, -1.8);
  ctx.lineTo(14, -10);
  ctx.quadraticCurveTo(11, 0, 14, 10);
  ctx.lineTo(0, 1.8);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.restore();

  // 측편형 다이아몬드 몸통
  traceBodyOutline(ctx, frames, topW, botW, dorsalSign, 8.5);
  const bodyGrad = ctx.createLinearGradient(
    mid.x + mid.nx * dorsalSign * h,
    mid.y + mid.ny * dorsalSign * h,
    mid.x - mid.nx * dorsalSign * h,
    mid.y - mid.ny * dorsalSign * h
  );
  bodyGrad.addColorStop(0, fish.finColor);
  bodyGrad.addColorStop(0.5, fish.primaryColor);
  bodyGrad.addColorStop(1, '#8ea4ad');
  ctx.fillStyle = bodyGrad;
  ctx.fill();

  // 몸통 수직 줄무늬 (클리핑)
  ctx.save();
  ctx.clip();
  ctx.strokeStyle = fish.secondaryColor;
  ctx.globalAlpha *= 0.62;
  for (const idx of [1, 2, 3]) {
    const f = frames[idx];
    ctx.lineWidth = idx === 2 ? 4.8 : 3.4;
    ctx.beginPath();
    ctx.moveTo(f.x + f.nx * h * 1.4, f.y + f.ny * h * 1.4);
    ctx.lineTo(f.x - f.nx * h * 1.4, f.y - f.ny * h * 1.4);
    ctx.stroke();
  }
  ctx.restore();

  drawFishEye(ctx, head, dorsalSign, 1.2, 2.0, 2.5);
}

function drawBetta(
  ctx: CanvasRenderingContext2D,
  fish: FishEntity,
  frames: SpineFrame[],
  dorsalSign: number,
  time: number
): void {
  const h = fish.bodyHeight * 0.5;
  const topW = [h * 0.68, h * 0.98, h * 0.92, h * 0.78, h * 0.62, h * 0.45, h * 0.3, h * 0.2];
  const botW = [h * 0.65, h * 0.96, h * 0.9, h * 0.76, h * 0.6, h * 0.44, h * 0.3, h * 0.2];
  const head = frames[0];
  const tail = frames[frames.length - 1];

  const veilWave = Math.sin(fish.swimPhase * 0.8 + time * 1.1) * 4;

  // 화려하게 펄럭이는 하프문 꼬리 베일
  const tailWag = Math.sin(fish.swimPhase - 2.5) * 0.22;
  const tailLen = fish.length * 0.46;
  ctx.save();
  ctx.translate(tail.x, tail.y);
  ctx.rotate(Math.atan2(tail.ty, tail.tx) + Math.PI + tailWag);
  ctx.globalAlpha *= 0.84;

  const tailGrad = ctx.createRadialGradient(0, 0, 2, tailLen * 0.5, 0, tailLen);
  tailGrad.addColorStop(0, fish.secondaryColor);
  tailGrad.addColorStop(0.55, fish.primaryColor);
  tailGrad.addColorStop(1, fish.finColor);
  ctx.fillStyle = tailGrad;

  ctx.beginPath();
  ctx.moveTo(0, -2.2);
  ctx.bezierCurveTo(
    tailLen * 0.38,
    -tailLen * 0.88,
    tailLen * 0.98,
    -tailLen * 0.72,
    tailLen,
    -tailLen * 0.12
  );
  ctx.quadraticCurveTo(tailLen * 1.06, 0, tailLen, tailLen * 0.14);
  ctx.bezierCurveTo(
    tailLen * 0.98,
    tailLen * 0.72,
    tailLen * 0.38,
    tailLen * 0.88,
    0,
    2.2
  );
  ctx.closePath();
  ctx.fill();

  // 베타 꼬리 지느러미 결
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
  ctx.lineWidth = 0.75;
  for (let i = -3; i <= 3; i++) {
    ctx.beginPath();
    ctx.moveTo(1, 0);
    ctx.quadraticCurveTo(tailLen * 0.5, i * tailLen * 0.12, tailLen * 0.92, i * tailLen * 0.19);
    ctx.stroke();
  }
  ctx.restore();

  // 흐르는 등지느러미 & 배지느러미
  ctx.save();
  ctx.globalAlpha *= 0.76;
  ctx.fillStyle = fish.finColor;

  ctx.beginPath();
  ctx.moveTo(frames[2].x + frames[2].nx * dorsalSign * topW[2] * 0.8, frames[2].y + frames[2].ny * dorsalSign * topW[2] * 0.8);
  ctx.quadraticCurveTo(
    frames[4].x + frames[4].nx * dorsalSign * (h + 15),
    frames[4].y + frames[4].ny * dorsalSign * (h + 15) + veilWave * 0.5,
    frames[6].x + frames[6].nx * dorsalSign * (h + 13) - frames[6].tx * 5,
    frames[6].y + frames[6].ny * dorsalSign * (h + 13) - frames[6].ty * 5 + veilWave
  );
  ctx.lineTo(frames[6].x + frames[6].nx * dorsalSign * topW[6], frames[6].y + frames[6].ny * dorsalSign * topW[6]);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(frames[2].x - frames[2].nx * dorsalSign * botW[2] * 0.8, frames[2].y - frames[2].ny * dorsalSign * botW[2] * 0.8);
  ctx.quadraticCurveTo(
    frames[4].x - frames[4].nx * dorsalSign * (h + 17),
    frames[4].y - frames[4].ny * dorsalSign * (h + 17) - veilWave * 0.4,
    frames[6].x - frames[6].nx * dorsalSign * (h + 15) - frames[6].tx * 6,
    frames[6].y - frames[6].ny * dorsalSign * (h + 15) - frames[6].ty * 6 + veilWave
  );
  ctx.lineTo(frames[6].x - frames[6].nx * dorsalSign * botW[6], frames[6].y - frames[6].ny * dorsalSign * botW[6]);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // 몸통 주얼 그라디언트
  traceBodyOutline(ctx, frames, topW, botW, dorsalSign, 6.2);
  const bodyGrad = ctx.createLinearGradient(head.x, head.y, tail.x, tail.y);
  bodyGrad.addColorStop(0, fish.secondaryColor);
  bodyGrad.addColorStop(0.45, fish.primaryColor);
  bodyGrad.addColorStop(1, fish.finColor);
  ctx.fillStyle = bodyGrad;
  ctx.fill();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.lineWidth = 0.8;
  ctx.stroke();

  drawFishEye(ctx, head, dorsalSign, 2.8, 1.3, 2.2);
}

function drawHastatus(
  ctx: CanvasRenderingContext2D,
  fish: FishEntity,
  frames: SpineFrame[],
  dorsalSign: number
): void {
  const h = fish.bodyHeight * 0.56;
  const topW = [h * 0.85, h * 1.15, h * 1.0, h * 0.65, h * 0.34];
  const botW = [h * 0.52, h * 0.72, h * 0.68, h * 0.52, h * 0.32];
  const head = frames[0];
  const tail = frames[frames.length - 1];

  // 반투명 두 갈래 꼬리지느러미
  const tailWag = Math.sin(fish.swimPhase - 2.1) * 0.22;
  ctx.save();
  ctx.translate(tail.x, tail.y);
  ctx.rotate(Math.atan2(tail.ty, tail.tx) + Math.PI + tailWag);
  ctx.fillStyle = 'rgba(222, 234, 236, 0.5)';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(8.5, -5.2);
  ctx.quadraticCurveTo(5.2, 0, 8.5, 5.2);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // 둥근 등지느러미
  const f1 = frames[1];
  const f2 = frames[2];
  ctx.fillStyle = 'rgba(214, 228, 230, 0.54)';
  ctx.beginPath();
  ctx.moveTo(
    f1.x + f1.nx * dorsalSign * topW[1] * 0.85,
    f1.y + f1.ny * dorsalSign * topW[1] * 0.85
  );
  ctx.quadraticCurveTo(
    (f1.x + f2.x) * 0.5 + f1.nx * dorsalSign * (topW[1] + 5.8),
    (f1.y + f2.y) * 0.5 + f1.ny * dorsalSign * (topW[1] + 5.8),
    f2.x + f2.nx * dorsalSign * topW[2] * 0.85,
    f2.y + f2.ny * dorsalSign * topW[2] * 0.85
  );
  ctx.closePath();
  ctx.fill();

  // 은회색 통통한 드워프 코리 몸통
  traceBodyOutline(ctx, frames, topW, botW, dorsalSign, 4.5);
  const bodyGrad = ctx.createLinearGradient(head.x, head.y, tail.x, tail.y);
  bodyGrad.addColorStop(0, '#e3eae5');
  bodyGrad.addColorStop(0.55, fish.primaryColor);
  bodyGrad.addColorStop(1, '#aebbb7');
  ctx.fillStyle = bodyGrad;
  ctx.fill();

  // 얇은 측면 선
  ctx.save();
  ctx.clip();
  ctx.strokeStyle = 'rgba(40, 52, 58, 0.42)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(frames[1].x, frames[1].y);
  ctx.lineTo(tail.x, tail.y);
  ctx.stroke();
  ctx.restore();

  // 하스타투스 시그니처: 꼬리 자루 검은 다이아몬드 점 + 뒤쪽 위아래 선명한 흰 점 2개
  const tailAngle = Math.atan2(tail.ty, tail.tx);
  ctx.save();
  ctx.translate(tail.x - tail.tx * 1.4, tail.y - tail.ty * 1.4);
  ctx.rotate(tailAngle);
  ctx.fillStyle = '#182026';
  ctx.beginPath();
  ctx.moveTo(3.2, 0);
  ctx.lineTo(-1.2, -2.5);
  ctx.lineTo(-2.8, 0);
  ctx.lineTo(-1.2, 2.5);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(248, 252, 255, 0.94)';
  ctx.beginPath();
  ctx.arc(-3.6, -2.1, 1.45, 0, Math.PI * 2);
  ctx.arc(-3.6, 2.1, 1.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 입가 작은 수염(바벨)
  ctx.strokeStyle = 'rgba(220, 232, 228, 0.78)';
  ctx.lineWidth = 0.85;
  ctx.beginPath();
  ctx.moveTo(head.x + head.tx * 4.2 - head.nx * dorsalSign * 1.4, head.y + head.ty * 4.2 - head.ny * dorsalSign * 1.4);
  ctx.lineTo(head.x + head.tx * 6.4 - head.nx * dorsalSign * 2.8, head.y + head.ty * 6.4 - head.ny * dorsalSign * 2.8);
  ctx.stroke();

  drawFishEye(ctx, head, dorsalSign, 1.8, 1.3, 1.8);
}

function drawGlowTetra(
  ctx: CanvasRenderingContext2D,
  fish: FishEntity,
  frames: SpineFrame[],
  dorsalSign: number
): void {
  const L = fish.length;
  const h = fish.bodyHeight * 0.54;
  const topW = [h * 0.52, h * 0.92, h * 1.05, h * 0.72, h * 0.26];
  const botW = [h * 0.5, h * 0.94, h * 1.08, h * 0.74, h * 0.26];
  const head = frames[0];
  const mid = frames[2];
  const tail = frames[frames.length - 1];

  // 갈래 꼬리지느러미 (몸길이에 비례)
  const tailWag = Math.sin(fish.swimPhase - 2.3) * 0.2;
  ctx.save();
  ctx.translate(tail.x, tail.y);
  ctx.rotate(Math.atan2(tail.ty, tail.tx) + Math.PI + tailWag);
  ctx.globalAlpha *= 0.62;
  ctx.fillStyle = fish.finColor;
  ctx.beginPath();
  ctx.moveTo(0, -L * 0.055);
  ctx.lineTo(L * 0.42, -L * 0.27);
  ctx.quadraticCurveTo(L * 0.26, 0, L * 0.42, L * 0.27);
  ctx.lineTo(0, L * 0.055);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // 스커트 뒷지느러미 & 뾰족한 등지느러미 (몸통 크기에 비례)
  ctx.save();
  ctx.globalAlpha *= 0.66;
  ctx.fillStyle = fish.finColor;

  ctx.beginPath();
  ctx.moveTo(
    frames[1].x + frames[1].nx * dorsalSign * topW[1] * 0.8,
    frames[1].y + frames[1].ny * dorsalSign * topW[1] * 0.8
  );
  ctx.lineTo(
    mid.x + mid.nx * dorsalSign * (h + L * 0.3) - mid.tx * (L * 0.11),
    mid.y + mid.ny * dorsalSign * (h + L * 0.3) - mid.ty * (L * 0.11)
  );
  ctx.lineTo(
    frames[3].x + frames[3].nx * dorsalSign * topW[3] * 0.8,
    frames[3].y + frames[3].ny * dorsalSign * topW[3] * 0.8
  );
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(
    frames[2].x - frames[2].nx * dorsalSign * botW[2] * 0.85,
    frames[2].y - frames[2].ny * dorsalSign * botW[2] * 0.85
  );
  ctx.quadraticCurveTo(
    frames[3].x - frames[3].nx * dorsalSign * (h + L * 0.28),
    frames[3].y - frames[3].ny * dorsalSign * (h + L * 0.28),
    frames[4].x - frames[4].nx * dorsalSign * botW[4],
    frames[4].y - frames[4].ny * dorsalSign * botW[4]
  );
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // 밝은 형광 몸통 그라디언트
  traceBodyOutline(ctx, frames, topW, botW, dorsalSign, L * 0.2);
  const bodyGrad = ctx.createRadialGradient(
    mid.x,
    mid.y,
    Math.max(1, h * 0.16),
    mid.x,
    mid.y,
    Math.max(4, L * 0.56)
  );
  bodyGrad.addColorStop(0, fish.secondaryColor);
  bodyGrad.addColorStop(0.52, fish.primaryColor);
  bodyGrad.addColorStop(1, fish.finColor);
  ctx.fillStyle = bodyGrad;
  ctx.fill();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.32)';
  ctx.lineWidth = Math.max(0.65, L * 0.032);
  ctx.stroke();

  // 은은한 스커트 테트라 수직 띠 (클립 없이 윤곽선 안쪽에 정확히 정렬)
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.lineCap = 'round';
  ctx.lineWidth = Math.max(1.2, L * 0.08);
  for (const idx of [1, 2]) {
    const f = frames[idx];
    ctx.beginPath();
    ctx.moveTo(
      f.x + f.nx * dorsalSign * topW[idx] * 0.82,
      f.y + f.ny * dorsalSign * topW[idx] * 0.82
    );
    ctx.lineTo(
      f.x - f.nx * dorsalSign * botW[idx] * 0.82,
      f.y - f.ny * dorsalSign * botW[idx] * 0.82
    );
    ctx.stroke();
  }
  ctx.restore();

  drawFishEye(
    ctx,
    head,
    dorsalSign,
    L * 0.08,
    L * 0.05,
    Math.max(1.4, h * 0.25)
  );
}

/**
 * 저녁·야간 시간대에 형광테트라와 네온테트라가 실제 몸통 윤곽과 척추 곡선에 맞춰
 * 은은하게 빛나도록 그린다. (shadowBlur / 원형 스프라이트 왜곡 제거)
 */
export function drawRealisticTetraNightGlow(
  ctx: CanvasRenderingContext2D,
  fish: FishEntity,
  time: number,
  glowStrength: number
): void {
  if (
    (fish.species !== 'glowTetra' && fish.species !== 'neonTetra') ||
    fish.segments.length < 5 ||
    fish.opacity <= 0.05 ||
    glowStrength <= 0.01
  ) {
    return;
  }

  const frames = buildSpineFrames(fish.segments);
  const dorsalSign = Math.cos(fish.heading) >= 0 ? -1 : 1;
  const L = fish.length;
  const shimmer = 0.9 + 0.1 * Math.sin(time * 2.1 + fish.id * 1.3);
  const alpha = clamp(fish.opacity * glowStrength * shimmer, 0, 1);

  if (fish.species === 'glowTetra') {
    const h = fish.bodyHeight * 0.54;
    const topW = [h * 0.52, h * 0.92, h * 1.05, h * 0.72, h * 0.26];
    const botW = [h * 0.5, h * 0.94, h * 1.08, h * 0.74, h * 0.26];
    const auraTopW = topW.map((w) => w * 1.24);
    const auraBotW = botW.map((w) => w * 1.24);
    const mid = frames[2];

    // 1. 몸통 형태 그대로 확장한 부드러운 외곽 오라 (원형 왜곡 방지)
    traceBodyOutline(ctx, frames, auraTopW, auraBotW, dorsalSign, L * 0.23);
    const auraGrad = ctx.createRadialGradient(
      mid.x,
      mid.y,
      Math.max(1, h * 0.22),
      mid.x,
      mid.y,
      Math.max(6, L * 0.66)
    );
    auraGrad.addColorStop(0, fish.primaryColor);
    auraGrad.addColorStop(0.58, fish.finColor);
    auraGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.globalAlpha = alpha * 0.24;
    ctx.fillStyle = auraGrad;
    ctx.fill();

    // 2. 몸통 내부 형광 부스트 + 미세 테두리
    traceBodyOutline(ctx, frames, topW, botW, dorsalSign, L * 0.2);
    const innerGrad = ctx.createRadialGradient(
      mid.x,
      mid.y,
      Math.max(1, h * 0.12),
      mid.x,
      mid.y,
      Math.max(4, L * 0.52)
    );
    innerGrad.addColorStop(0, fish.secondaryColor);
    innerGrad.addColorStop(0.65, fish.primaryColor);
    innerGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.globalAlpha = alpha * 0.34;
    ctx.fillStyle = innerGrad;
    ctx.fill();

    ctx.globalAlpha = alpha * 0.24;
    ctx.strokeStyle = fish.secondaryColor;
    ctx.lineWidth = Math.max(0.75, L * 0.032);
    ctx.stroke();
    return;
  }

  // 네온 테트라: 등쪽 청록 네온 스트라이프 + 뒤쪽 붉은 라인 발광 (몸통 비례)
  const f0 = frames[0];
  const f1 = frames[1];
  const f2 = frames[2];
  const f3 = frames[3];
  const f4 = frames[4];

  const cyanOff = fish.bodyHeight * 0.095;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  ctx.beginPath();
  ctx.moveTo(
    f0.x + f0.tx * (L * 0.07) + f0.nx * dorsalSign * (cyanOff * 0.72),
    f0.y + f0.ty * (L * 0.07) + f0.ny * dorsalSign * (cyanOff * 0.72)
  );
  ctx.lineTo(
    f1.x + f1.nx * dorsalSign * cyanOff,
    f1.y + f1.ny * dorsalSign * cyanOff
  );
  ctx.lineTo(
    f2.x + f2.nx * dorsalSign * cyanOff,
    f2.y + f2.ny * dorsalSign * cyanOff
  );
  ctx.lineTo(
    f3.x + f3.nx * dorsalSign * cyanOff,
    f3.y + f3.ny * dorsalSign * cyanOff
  );

  ctx.globalAlpha = alpha * 0.48;
  ctx.strokeStyle = 'rgba(24, 236, 255, 0.52)';
  ctx.lineWidth = Math.max(2.6, fish.bodyHeight * 0.44);
  ctx.stroke();

  ctx.globalAlpha = alpha * 0.72;
  ctx.strokeStyle = 'rgba(206, 255, 255, 0.88)';
  ctx.lineWidth = Math.max(1.1, fish.bodyHeight * 0.17);
  ctx.stroke();

  const redOff = fish.bodyHeight * 0.14;
  ctx.beginPath();
  ctx.moveTo(
    f2.x - f2.nx * dorsalSign * redOff,
    f2.y - f2.ny * dorsalSign * redOff
  );
  ctx.lineTo(
    f3.x - f3.nx * dorsalSign * redOff,
    f3.y - f3.ny * dorsalSign * redOff
  );
  ctx.lineTo(
    f4.x - f4.nx * dorsalSign * redOff,
    f4.y - f4.ny * dorsalSign * redOff
  );

  ctx.globalAlpha = alpha * 0.42;
  ctx.strokeStyle = 'rgba(255, 54, 98, 0.56)';
  ctx.lineWidth = Math.max(2.0, fish.bodyHeight * 0.34);
  ctx.stroke();

  ctx.globalAlpha = alpha * 0.58;
  ctx.strokeStyle = 'rgba(255, 118, 148, 0.82)';
  ctx.lineWidth = Math.max(0.95, fish.bodyHeight * 0.15);
  ctx.stroke();
}

function smoothstep01(t: number): number {
  const k = clamp(t, 0, 1);
  return k * k * (3 - 2 * k);
}

function solveTwoBoneElbow(
  x0: number,
  y0: number,
  tx: number,
  ty: number,
  l1: number,
  l2: number,
  bendSign: 1 | -1
): {
  elbowX: number;
  elbowY: number;
  endX: number;
  endY: number;
  forearmAngle: number;
} {
  const dx = tx - x0;
  const dy = ty - y0;
  const rawDist = Math.hypot(dx, dy);
  const minDist = Math.abs(l1 - l2) + 0.001;
  const maxDist = (l1 + l2) * 0.996;
  const dist = clamp(rawDist, minDist, maxDist);
  const baseAngle = rawDist < 1e-4 ? 0 : Math.atan2(dy, dx);
  const endX = x0 + Math.cos(baseAngle) * dist;
  const endY = y0 + Math.sin(baseAngle) * dist;
  const cosA = clamp((l1 * l1 + dist * dist - l2 * l2) / (2 * l1 * dist), -1, 1);
  const shoulderAngle = baseAngle + bendSign * Math.acos(cosA);
  const elbowX = x0 + Math.cos(shoulderAngle) * l1;
  const elbowY = y0 + Math.sin(shoulderAngle) * l1;
  return {
    elbowX,
    elbowY,
    endX,
    endY,
    forearmAngle: Math.atan2(endY - elbowY, endX - elbowX),
  };
}

function drawShrimpLongFrontLeg(
  ctx: CanvasRenderingContext2D,
  s: number,
  phase: number,
  phaseOffset: number,
  isFar: boolean,
  isHopping: boolean,
  onPlant: boolean,
  strokeColor: string,
  tipColor: string
): void {
  const x0 = s * (isFar ? 0.28 : 0.30);
  const y0 = s * (isFar ? 0.08 : 0.095);
  const l1 = s * 0.27;
  const l2 = s * 0.31;

  let tipX: number;
  let tipY: number;
  let pinchOpen: number;

  if (isHopping) {
    const wave = phase * 1.4 + phaseOffset * Math.PI * 2;
    tipX = s * (0.68 + Math.sin(wave) * 0.08);
    tipY = s * (0.21 + Math.cos(phase * 1.5 + phaseOffset * Math.PI * 2) * 0.05);
    pinchOpen = 0.35;
  } else {
    const u = (((phase * 0.24 + phaseOffset) % 1) + 1) % 1;
    const mouthX = s * (isFar ? 0.48 : 0.50);
    const mouthY = s * (onPlant ? 0.11 : 0.14);
    const farReachX = s * (isFar ? 0.78 : 0.84);
    const farReachY = s * (onPlant ? 0.22 : 0.30);
    const scrapeEndX = s * (isFar ? 0.63 : 0.68);
    const scrapeEndY = farReachY;

    if (u < 0.34) {
      const p = u / 0.34;
      const e = smoothstep01(p);
      tipX = lerp(mouthX, farReachX, e);
      tipY = lerp(mouthY, farReachY, e) - Math.sin(p * Math.PI) * 0.055 * s;
      pinchOpen = lerp(0.15, 1.0, e);
    } else if (u < 0.60) {
      const p = (u - 0.34) / 0.26;
      const e = smoothstep01(p);
      const tapLift = Math.abs(Math.sin(p * Math.PI * 2)) * 0.032 * s;
      tipX = lerp(farReachX, scrapeEndX, e);
      tipY = lerp(farReachY, scrapeEndY, e) - tapLift;
      pinchOpen = lerp(1.0, 0.12, smoothstep01((p - 0.25) / 0.75));
    } else if (u < 0.82) {
      const p = (u - 0.60) / 0.22;
      const e = smoothstep01(p);
      tipX = lerp(scrapeEndX, mouthX, e);
      tipY = lerp(scrapeEndY, mouthY, e) - Math.sin(p * Math.PI) * 0.025 * s;
      pinchOpen = 0.12;
    } else {
      const p = (u - 0.82) / 0.18;
      const env = Math.sin(p * Math.PI);
      tipX = mouthX + env * Math.sin(p * Math.PI * 3) * 0.018 * s;
      tipY = mouthY + env * 0.014 * s;
      pinchOpen = lerp(0.12, 0.15, p);
    }
  }

  const joint = solveTwoBoneElbow(x0, y0, tipX, tipY, l1, l2, -1);

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // 윗마디
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = isFar ? 0.9 : 1.08;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(joint.elbowX, joint.elbowY);
  ctx.stroke();

  // 관절 마디 점
  ctx.fillStyle = strokeColor;
  ctx.beginPath();
  ctx.arc(joint.elbowX, joint.elbowY, isFar ? 0.55 : 0.72, 0, Math.PI * 2);
  ctx.fill();

  // 긴 앞마디
  ctx.lineWidth = isFar ? 0.75 : 0.92;
  ctx.beginPath();
  ctx.moveTo(joint.elbowX, joint.elbowY);
  ctx.lineTo(joint.endX, joint.endY);
  ctx.stroke();

  // 끝단 2갈래 집게
  const clawLen = s * 0.068;
  const openHalfAngle = 0.14 + pinchOpen * 0.30;
  ctx.strokeStyle = tipColor;
  ctx.lineWidth = isFar ? 0.65 : 0.8;
  ctx.beginPath();
  ctx.moveTo(joint.endX, joint.endY);
  ctx.lineTo(
    joint.endX + Math.cos(joint.forearmAngle - openHalfAngle) * clawLen,
    joint.endY + Math.sin(joint.forearmAngle - openHalfAngle) * clawLen
  );
  ctx.moveTo(joint.endX, joint.endY);
  ctx.lineTo(
    joint.endX + Math.cos(joint.forearmAngle + openHalfAngle) * clawLen,
    joint.endY + Math.sin(joint.forearmAngle + openHalfAngle) * clawLen
  );
  ctx.stroke();

  ctx.restore();
}

/**
 * 사실적 모드: 청소 생물(코리도라스, 안시 플레코, 달팽이, 새우 3색) 렌더링.
 */
export function drawRealisticCleaner(
  ctx: CanvasRenderingContext2D,
  c: CleanerEntity
): void {
  ctx.save();
  ctx.translate(c.x, c.y);

  if (c.kind === 'corydoras') {
    ctx.scale(c.facing, 1);
    const s = c.size;
    // 꼬리
    const wag = Math.sin(c.phase * 1.4) * 2.2;
    ctx.fillStyle = 'rgba(176, 172, 146, 0.65)';
    ctx.beginPath();
    ctx.moveTo(-s * 0.44, 0);
    ctx.lineTo(-s * 0.72, -s * 0.2 + wag);
    ctx.lineTo(-s * 0.64, 0);
    ctx.lineTo(-s * 0.72, s * 0.2 + wag);
    ctx.closePath();
    ctx.fill();

    // 등지느러미
    ctx.fillStyle = 'rgba(154, 150, 126, 0.72)';
    ctx.beginPath();
    ctx.moveTo(-s * 0.1, -s * 0.2);
    ctx.lineTo(-s * 0.22, -s * 0.42);
    ctx.lineTo(-s * 0.34, -s * 0.14);
    ctx.closePath();
    ctx.fill();

    // 통통한 바닥 물고기 몸통
    const bodyGrad = ctx.createLinearGradient(0, -s * 0.26, 0, s * 0.2);
    bodyGrad.addColorStop(0, c.variant === 0 ? '#8d8b74' : '#9c8669');
    bodyGrad.addColorStop(0.65, '#c5bfa2');
    bodyGrad.addColorStop(1, '#ded7be');
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.moveTo(s * 0.46, s * 0.08);
    ctx.quadraticCurveTo(s * 0.32, -s * 0.28, -s * 0.05, -s * 0.24);
    ctx.quadraticCurveTo(-s * 0.36, -s * 0.14, -s * 0.48, 0);
    ctx.quadraticCurveTo(-s * 0.3, s * 0.18, s * 0.18, s * 0.18);
    ctx.quadraticCurveTo(s * 0.42, s * 0.18, s * 0.46, s * 0.08);
    ctx.closePath();
    ctx.fill();

    // 점무늬
    ctx.fillStyle = 'rgba(42, 46, 38, 0.5)';
    for (const [dx, dy, r] of [
      [0.05, -0.08, 1.5],
      [-0.12, -0.05, 1.4],
      [-0.26, -0.02, 1.2],
      [0.18, -0.04, 1.2],
    ]) {
      ctx.beginPath();
      ctx.arc(s * dx, s * dy, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 입가 귀여운 수염(바벨)
    ctx.strokeStyle = 'rgba(212, 204, 178, 0.8)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(s * 0.42, s * 0.12);
    ctx.quadraticCurveTo(s * 0.52, s * 0.18, s * 0.5, s * 0.26);
    ctx.moveTo(s * 0.38, s * 0.14);
    ctx.quadraticCurveTo(s * 0.46, s * 0.22, s * 0.42, s * 0.28);
    ctx.stroke();

    // 눈
    ctx.fillStyle = '#11191d';
    ctx.beginPath();
    ctx.arc(s * 0.26, -s * 0.05, 1.9, 0, Math.PI * 2);
    ctx.fill();
  } else if (c.kind === 'pleco') {
    ctx.rotate(c.heading);
    const s = c.size;
    const isGolden = c.variant !== 2;

    // 부채 꼬리 및 넓은 가슴/배 지느러미
    ctx.fillStyle = isGolden
      ? 'rgba(246, 214, 118, 0.68)'
      : 'rgba(92, 76, 62, 0.74)';
    ctx.beginPath();
    ctx.moveTo(-s * 0.42, 0);
    ctx.lineTo(-s * 0.72, -s * 0.26);
    ctx.quadraticCurveTo(-s * 0.64, 0, -s * 0.72, s * 0.26);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.ellipse(s * 0.1, -s * 0.26, s * 0.22, s * 0.12, -0.35, 0, Math.PI * 2);
    ctx.ellipse(s * 0.1, s * 0.26, s * 0.22, s * 0.12, 0.35, 0, Math.PI * 2);
    ctx.fill();

    // 납작한 안시 체형 (골든 L144 노랑 / 브라운 스팟)
    const plecoGrad = ctx.createLinearGradient(-s * 0.45, 0, s * 0.48, 0);
    if (isGolden) {
      plecoGrad.addColorStop(0, '#cf9226');
      plecoGrad.addColorStop(0.55, '#eab948');
      plecoGrad.addColorStop(1, '#f7dc78');
    } else {
      plecoGrad.addColorStop(0, '#3d3128');
      plecoGrad.addColorStop(0.6, '#59483a');
      plecoGrad.addColorStop(1, '#6d5947');
    }
    ctx.fillStyle = plecoGrad;
    ctx.beginPath();
    ctx.moveTo(s * 0.48, 0);
    ctx.bezierCurveTo(s * 0.44, -s * 0.29, s * 0.04, -s * 0.24, -s * 0.48, -s * 0.06);
    ctx.lineTo(-s * 0.48, s * 0.06);
    ctx.bezierCurveTo(s * 0.04, s * 0.24, s * 0.44, s * 0.29, s * 0.48, 0);
    ctx.closePath();
    ctx.fill();

    // 반점 무늬
    ctx.fillStyle = isGolden
      ? 'rgba(255, 248, 210, 0.45)'
      : 'rgba(228, 202, 142, 0.62)';
    for (const [dx, dy, r] of [
      [0.2, -0.08, 1.6],
      [0.08, 0.09, 1.5],
      [-0.08, -0.05, 1.4],
      [-0.22, 0.04, 1.2],
      [0.28, 0.06, 1.3],
    ]) {
      ctx.beginPath();
      ctx.arc(s * dx, s * dy, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 안시 특유의 주둥이 앞 수염(브리스틀 촉수)
    ctx.strokeStyle = isGolden
      ? 'rgba(248, 224, 138, 0.85)'
      : 'rgba(182, 158, 120, 0.85)';
    ctx.lineWidth = 1.05;
    for (const sy of [-0.1, -0.035, 0.035, 0.1]) {
      ctx.beginPath();
      ctx.moveTo(s * 0.45, s * sy);
      ctx.quadraticCurveTo(s * 0.56, s * sy * 1.4, s * 0.58, s * sy * 1.8);
      ctx.stroke();
    }

    // 양쪽 눈
    ctx.fillStyle = isGolden ? '#1b1d20' : '#0f1316';
    ctx.beginPath();
    ctx.arc(s * 0.24, -s * 0.11, 1.5, 0, Math.PI * 2);
    ctx.arc(s * 0.24, s * 0.11, 1.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (c.kind === 'snail') {
    ctx.scale(c.facing, 1);
    const s = c.size;

    // 반투명 연한 발
    ctx.fillStyle = 'rgba(222, 208, 174, 0.82)';
    ctx.beginPath();
    ctx.ellipse(0, s * 0.25, s * 0.62, s * 0.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // 더듬이
    ctx.strokeStyle = 'rgba(226, 214, 184, 0.78)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(s * 0.44, s * 0.16);
    ctx.quadraticCurveTo(s * 0.64, s * 0.02, s * 0.7, -s * 0.12);
    ctx.moveTo(s * 0.42, s * 0.22);
    ctx.quadraticCurveTo(s * 0.62, s * 0.14, s * 0.68, s * 0.02);
    ctx.stroke();

    // 호박색 나선 껍데기
    const shellGrad = ctx.createRadialGradient(-s * 0.15, -s * 0.18, s * 0.08, -s * 0.05, -s * 0.08, s * 0.55);
    shellGrad.addColorStop(0, '#e0ba6c');
    shellGrad.addColorStop(0.6, '#b07b39');
    shellGrad.addColorStop(1, '#68441e');
    ctx.fillStyle = shellGrad;
    ctx.beginPath();
    ctx.arc(-s * 0.06, -s * 0.08, s * 0.46, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(66, 40, 18, 0.55)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(-s * 0.1, -s * 0.1, s * 0.25, 0.2, Math.PI * 1.85);
    ctx.stroke();
  } else {
    // 새우 3종: 레드 체리(0) / 노랑 골든백(1) / 블루벨벳(2)
    ctx.scale(c.facing, 1);
    if (c.isHopping) {
      ctx.rotate(clamp(c.hopVy * 0.0035, -0.22, 0.22));
    }
    const s = c.size;
    const onPlant = c.zone === 'plant';
    const shrimpPalette =
      c.variant === 0
        ? {
            body: 'rgba(232, 66, 56, 0.88)',
            highlight: 'rgba(255, 168, 152, 0.58)',
            segment: 'rgba(176, 36, 28, 0.45)',
            leg: 'rgba(236, 98, 84, 0.78)',
            frontLeg: 'rgba(246, 128, 114, 0.9)',
            frontLegFar: 'rgba(214, 86, 74, 0.6)',
            clawTip: 'rgba(255, 204, 192, 0.92)',
            antenna: 'rgba(248, 186, 174, 0.72)',
          }
        : c.variant === 1
          ? {
              body: 'rgba(242, 198, 42, 0.9)',
              highlight: 'rgba(255, 242, 150, 0.64)',
              segment: 'rgba(182, 138, 16, 0.45)',
              leg: 'rgba(235, 188, 56, 0.8)',
              frontLeg: 'rgba(248, 212, 86, 0.92)',
              frontLegFar: 'rgba(208, 162, 38, 0.62)',
              clawTip: 'rgba(255, 244, 178, 0.94)',
              antenna: 'rgba(250, 224, 138, 0.74)',
            }
          : {
              body: 'rgba(44, 136, 232, 0.88)',
              highlight: 'rgba(154, 216, 255, 0.58)',
              segment: 'rgba(24, 82, 168, 0.48)',
              leg: 'rgba(68, 154, 236, 0.78)',
              frontLeg: 'rgba(116, 192, 252, 0.9)',
              frontLegFar: 'rgba(54, 124, 206, 0.62)',
              clawTip: 'rgba(196, 234, 255, 0.92)',
              antenna: 'rgba(164, 216, 252, 0.74)',
            };

    // 1. 원경(반대편) 긴 앞다리 - 근경 앞다리와 반 주기 위상차(0.5)로 교차 탐색
    drawShrimpLongFrontLeg(
      ctx,
      s,
      c.phase,
      0.5,
      true,
      c.isHopping,
      onPlant,
      shrimpPalette.frontLegFar,
      shrimpPalette.clawTip
    );

    // 2. 관절형 보행다리 4개
    ctx.strokeStyle = shrimpPalette.leg;
    ctx.lineWidth = 0.88;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let i = 0; i < 4; i++) {
      const hipX = (-0.15 + i * 0.095) * s;
      const hipY = s * 0.075;
      const stepPhase = c.phase * 1.45 + i * 1.35;
      let kneeX: number;
      let kneeY: number;
      let footX: number;
      let footY: number;
      if (c.isHopping) {
        const flutter = Math.sin(stepPhase) * 0.045 * s;
        kneeX = hipX - s * 0.055;
        kneeY = hipY + s * 0.09;
        footX = hipX - s * 0.1 + flutter;
        footY = hipY + s * 0.165;
      } else if (c.resting) {
        const sway = Math.sin(c.phase * 0.8 + i) * 0.008 * s;
        kneeX = hipX + s * 0.025;
        kneeY = hipY + s * 0.105;
        footX = hipX + s * 0.015 + sway;
        footY = s * 0.28;
      } else {
        const lift = Math.max(0, Math.sin(stepPhase));
        const stride = Math.cos(stepPhase) * 0.036 * s;
        kneeX = hipX + s * 0.03 + stride * 0.45;
        kneeY = hipY + s * 0.1 - lift * 0.028 * s;
        footX = hipX + s * 0.01 + stride;
        footY = s * 0.285 - lift * 0.045 * s;
      }
      ctx.beginPath();
      ctx.moveTo(hipX, hipY);
      ctx.lineTo(kneeX, kneeY);
      ctx.lineTo(footX, footY);
      ctx.stroke();
    }

    // 3. 배 아래 유영지(swimmerets) 3개
    ctx.strokeStyle = shrimpPalette.frontLegFar;
    ctx.lineWidth = 0.75;
    const swimmerAmp = c.isHopping ? 0.075 * s : 0.024 * s;
    for (let i = 0; i < 3; i++) {
      const sx = (-0.27 + i * 0.07) * s;
      const sy = s * 0.095;
      const tipSw = Math.sin(c.phase * 2.1 + i * 0.85) * swimmerAmp;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.quadraticCurveTo(sx - s * 0.03 + tipSw * 0.5, sy + s * 0.055, sx - s * 0.045 + tipSw, sy + s * 0.095);
      ctx.stroke();
    }

    // 4. 등 굽은 반투명 분절 몸통 + 분절 음영선 + 등줄기 하이라이트
    ctx.fillStyle = shrimpPalette.body;
    ctx.beginPath();
    ctx.moveTo(s * 0.42, s * 0.02);
    ctx.quadraticCurveTo(s * 0.1, -s * 0.24, -s * 0.36, -s * 0.04);
    ctx.lineTo(-s * 0.52, s * 0.12);
    ctx.lineTo(-s * 0.42, s * 0.18);
    ctx.quadraticCurveTo(0, -s * 0.02, s * 0.38, s * 0.1);
    ctx.closePath();
    ctx.fill();

    // 몸통 분절 음영선 3줄
    ctx.strokeStyle = shrimpPalette.segment;
    ctx.lineWidth = 0.85;
    for (const [sxTop, syTop, sxBot, syBot] of [
      [-0.02, -0.1, -0.04, 0.03],
      [-0.14, -0.09, -0.17, 0.045],
      [-0.26, -0.065, -0.3, 0.07],
    ]) {
      ctx.beginPath();
      ctx.moveTo(s * sxTop, s * syTop);
      ctx.quadraticCurveTo(s * (sxTop - 0.03), s * ((syTop + syBot) * 0.5), s * sxBot, s * syBot);
      ctx.stroke();
    }

    // 등줄기 하이라이트
    ctx.strokeStyle = shrimpPalette.highlight;
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.moveTo(s * 0.32, -s * 0.01);
    ctx.quadraticCurveTo(s * 0.08, -s * 0.17, -s * 0.3, -s * 0.02);
    ctx.stroke();

    // 5. 앞쪽 위로 우아하게 뻗어 흔들리는 더듬이 (앞다리 영역과 분리)
    const antWave1 = Math.sin(c.phase * 0.85) * 0.035 * s;
    const antWave2 = Math.cos(c.phase * 0.85) * 0.03 * s;
    ctx.strokeStyle = shrimpPalette.antenna;
    ctx.lineWidth = 0.82;
    ctx.beginPath();
    ctx.moveTo(s * 0.41, 0);
    ctx.quadraticCurveTo(s * 0.72, -s * 0.22 + antWave1 * 0.4, s * 0.98, -s * 0.16 + antWave1);
    ctx.moveTo(s * 0.4, s * 0.02);
    ctx.quadraticCurveTo(s * 0.66, -s * 0.1 + antWave2 * 0.4, s * 0.92, -s * 0.04 + antWave2);
    ctx.stroke();

    // 6. 눈과 미세 하이라이트
    ctx.fillStyle = '#101518';
    ctx.beginPath();
    ctx.arc(s * 0.32, s * 0.015, 1.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.beginPath();
    ctx.arc(s * 0.328, s * 0.008, 0.42, 0, Math.PI * 2);
    ctx.fill();

    // 7. 입 앞 작은 집게 앞다리(1st cheliped)
    const shortX0 = s * 0.31;
    const shortY0 = s * 0.1;
    const u2 = (((c.phase * 0.42 + 0.25) % 1) + 1) % 1;
    const swing2 = 0.5 - 0.5 * Math.cos(u2 * Math.PI * 2);
    const shortTx = c.isHopping ? s * 0.42 : lerp(s * 0.4, s * 0.52, swing2);
    const shortTy = c.isHopping
      ? s * 0.15
      : lerp(s * 0.12, s * 0.27, swing2) - Math.sin(u2 * Math.PI * 2) * 0.02 * s;
    const shortJoint = solveTwoBoneElbow(shortX0, shortY0, shortTx, shortTy, s * 0.13, s * 0.15, -1);
    ctx.strokeStyle = shrimpPalette.leg;
    ctx.lineWidth = 0.82;
    ctx.beginPath();
    ctx.moveTo(shortX0, shortY0);
    ctx.lineTo(shortJoint.elbowX, shortJoint.elbowY);
    ctx.lineTo(shortJoint.endX, shortJoint.endY);
    ctx.stroke();
    ctx.strokeStyle = shrimpPalette.clawTip;
    ctx.lineWidth = 0.65;
    const smallClaw = s * 0.036;
    ctx.beginPath();
    ctx.moveTo(shortJoint.endX, shortJoint.endY);
    ctx.lineTo(
      shortJoint.endX + Math.cos(shortJoint.forearmAngle - 0.28) * smallClaw,
      shortJoint.endY + Math.sin(shortJoint.forearmAngle - 0.28) * smallClaw
    );
    ctx.moveTo(shortJoint.endX, shortJoint.endY);
    ctx.lineTo(
      shortJoint.endX + Math.cos(shortJoint.forearmAngle + 0.28) * smallClaw,
      shortJoint.endY + Math.sin(shortJoint.forearmAngle + 0.28) * smallClaw
    );
    ctx.stroke();

    // 8. 근경(가까운 쪽) 긴 앞다리
    drawShrimpLongFrontLeg(
      ctx,
      s,
      c.phase,
      0,
      false,
      c.isHopping,
      onPlant,
      shrimpPalette.frontLeg,
      shrimpPalette.clawTip
    );
  }

  ctx.restore();
}
