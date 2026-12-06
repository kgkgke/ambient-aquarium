import { clamp } from '../engine/math';
import type { CleanerEntity, FishEntity, SpineSegment } from '../types/aquarium';

interface SpineFrame {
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
  } else {
    drawBetta(ctx, fish, frames, dorsalSign, time);
  }

  ctx.restore();
}

function drawNeonTetra(
  ctx: CanvasRenderingContext2D,
  fish: FishEntity,
  frames: SpineFrame[],
  dorsalSign: number
): void {
  const h = fish.bodyHeight * 0.52;
  const topW = [h * 0.78, h * 1.05, h * 0.92, h * 0.6, h * 0.28];
  const botW = [h * 0.72, h * 1.12, h * 0.95, h * 0.6, h * 0.28];
  const tail = frames[frames.length - 1];
  const head = frames[0];

  // 반투명 두 갈래 꼬리지느러미
  const tailWag = Math.sin(fish.swimPhase - 2.2) * 0.24;
  ctx.save();
  ctx.translate(tail.x, tail.y);
  ctx.rotate(Math.atan2(tail.ty, tail.tx) + Math.PI + tailWag);
  ctx.fillStyle = 'rgba(185, 228, 240, 0.45)';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(10, -5.5);
  ctx.quadraticCurveTo(6.5, 0, 10, 5.5);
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
    (f1.x + f2.x) * 0.5 + f1.nx * dorsalSign * (topW[1] + 5.5) - f1.tx * 2,
    (f1.y + f2.y) * 0.5 + f1.ny * dorsalSign * (topW[1] + 5.5) - f1.ty * 2
  );
  ctx.lineTo(f2.x + f2.nx * dorsalSign * topW[2] * 0.8, f2.y + f2.ny * dorsalSign * topW[2] * 0.8);
  ctx.closePath();
  ctx.fill();

  // 몸통 기본 실버 그라디언트
  traceBodyOutline(ctx, frames, topW, botW, dorsalSign, 5.2);
  const bodyGrad = ctx.createLinearGradient(head.x, head.y, tail.x, tail.y);
  bodyGrad.addColorStop(0, '#c8dfe6');
  bodyGrad.addColorStop(0.55, '#9abcc8');
  bodyGrad.addColorStop(1, '#c9433d');
  ctx.fillStyle = bodyGrad;
  ctx.fill();

  // 클리핑 영역 내부에 네온 시안 띠 및 선명한 붉은 하반부 채색
  ctx.save();
  ctx.clip();

  // 후반부 붉은색 포인트
  ctx.fillStyle = 'rgba(232, 56, 52, 0.84)';
  ctx.beginPath();
  ctx.arc(frames[3].x - frames[3].nx * dorsalSign * 1.5, frames[3].y - frames[3].ny * dorsalSign * 1.5, 9.5, 0, Math.PI * 2);
  ctx.fill();

  // 형광 시안 블루 측선 띠
  ctx.strokeStyle = 'rgba(54, 224, 255, 0.94)';
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(head.x + head.tx * 3 + head.nx * dorsalSign * 0.6, head.y + head.ty * 3 + head.ny * dorsalSign * 0.6);
  for (let i = 1; i < 4; i++) {
    ctx.lineTo(frames[i].x + frames[i].nx * dorsalSign * 0.7, frames[i].y + frames[i].ny * dorsalSign * 0.7);
  }
  ctx.stroke();

  ctx.restore();

  drawFishEye(ctx, head, dorsalSign, 2.2, 0.9, 1.8);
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
  const h = fish.bodyHeight * 0.54;
  const topW = [h * 0.52, h * 0.92, h * 1.05, h * 0.72, h * 0.26];
  const botW = [h * 0.5, h * 0.94, h * 1.08, h * 0.74, h * 0.26];
  const head = frames[0];
  const mid = frames[2];
  const tail = frames[frames.length - 1];

  // 은은한 형광 후광 (shadowBlur 미사용)
  const glowR = fish.length * 0.74;
  const halo = ctx.createRadialGradient(mid.x, mid.y, 1, mid.x, mid.y, glowR);
  halo.addColorStop(0, fish.primaryColor);
  halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.save();
  ctx.globalAlpha *= 0.22;
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(mid.x, mid.y, glowR, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 갈래 꼬리지느러미
  const tailWag = Math.sin(fish.swimPhase - 2.3) * 0.2;
  ctx.save();
  ctx.translate(tail.x, tail.y);
  ctx.rotate(Math.atan2(tail.ty, tail.tx) + Math.PI + tailWag);
  ctx.globalAlpha *= 0.62;
  ctx.fillStyle = fish.finColor;
  ctx.beginPath();
  ctx.moveTo(0, -1.4);
  ctx.lineTo(11, -7);
  ctx.quadraticCurveTo(7, 0, 11, 7);
  ctx.lineTo(0, 1.4);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // 스커트 뒷지느러미 & 뾰족한 등지느러미
  ctx.save();
  ctx.globalAlpha *= 0.66;
  ctx.fillStyle = fish.finColor;

  ctx.beginPath();
  ctx.moveTo(
    frames[1].x + frames[1].nx * dorsalSign * topW[1] * 0.8,
    frames[1].y + frames[1].ny * dorsalSign * topW[1] * 0.8
  );
  ctx.lineTo(
    mid.x + mid.nx * dorsalSign * (h + 8) - mid.tx * 3,
    mid.y + mid.ny * dorsalSign * (h + 8) - mid.ty * 3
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
    frames[3].x - frames[3].nx * dorsalSign * (h + 7.5),
    frames[3].y - frames[3].ny * dorsalSign * (h + 7.5),
    frames[4].x - frames[4].nx * dorsalSign * botW[4],
    frames[4].y - frames[4].ny * dorsalSign * botW[4]
  );
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // 밝은 형광 몸통 그라디언트
  traceBodyOutline(ctx, frames, topW, botW, dorsalSign, 5.4);
  const bodyGrad = ctx.createRadialGradient(
    mid.x,
    mid.y,
    1.5,
    mid.x,
    mid.y,
    fish.length * 0.56
  );
  bodyGrad.addColorStop(0, fish.secondaryColor);
  bodyGrad.addColorStop(0.52, fish.primaryColor);
  bodyGrad.addColorStop(1, fish.finColor);
  ctx.fillStyle = bodyGrad;
  ctx.fill();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.34)';
  ctx.lineWidth = 0.85;
  ctx.stroke();

  // 은은한 스커트 테트라 수직 띠
  ctx.save();
  ctx.clip();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
  ctx.lineWidth = 2.2;
  for (const idx of [1, 2]) {
    const f = frames[idx];
    ctx.beginPath();
    ctx.moveTo(f.x + f.nx * h * 1.2, f.y + f.ny * h * 1.2);
    ctx.lineTo(f.x - f.nx * h * 1.2, f.y - f.ny * h * 1.2);
    ctx.stroke();
  }
  ctx.restore();

  drawFishEye(ctx, head, dorsalSign, 2.1, 1.3, 2.0);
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
    const s = c.size;
    const legWiggle = Math.sin(c.phase * 2.2) * 1.2;
    const shrimpPalette =
      c.variant === 0
        ? {
            body: 'rgba(232, 66, 56, 0.88)',
            highlight: 'rgba(255, 162, 146, 0.55)',
            leg: 'rgba(236, 98, 84, 0.75)',
            antenna: 'rgba(248, 186, 174, 0.7)',
          }
        : c.variant === 1
          ? {
              body: 'rgba(242, 198, 42, 0.9)',
              highlight: 'rgba(255, 240, 142, 0.62)',
              leg: 'rgba(235, 188, 56, 0.78)',
              antenna: 'rgba(250, 224, 138, 0.72)',
            }
          : {
              body: 'rgba(44, 136, 232, 0.88)',
              highlight: 'rgba(148, 212, 255, 0.56)',
              leg: 'rgba(68, 154, 236, 0.76)',
              antenna: 'rgba(164, 216, 252, 0.72)',
            };

    // 작은 다리들
    ctx.strokeStyle = shrimpPalette.leg;
    ctx.lineWidth = 0.9;
    for (let i = -1; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(i * s * 0.11, s * 0.08);
      ctx.lineTo(i * s * 0.11 + (i % 2 === 0 ? legWiggle : -legWiggle), s * 0.28);
      ctx.stroke();
    }

    // 등 굽은 반투명 분절 몸통
    ctx.fillStyle = shrimpPalette.body;
    ctx.beginPath();
    ctx.moveTo(s * 0.42, s * 0.02);
    ctx.quadraticCurveTo(s * 0.1, -s * 0.24, -s * 0.36, -s * 0.04);
    ctx.lineTo(-s * 0.52, s * 0.12);
    ctx.lineTo(-s * 0.42, s * 0.18);
    ctx.quadraticCurveTo(0, -s * 0.02, s * 0.38, s * 0.1);
    ctx.closePath();
    ctx.fill();

    // 등줄기 하이라이트
    ctx.strokeStyle = shrimpPalette.highlight;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(s * 0.32, -s * 0.01);
    ctx.quadraticCurveTo(s * 0.08, -s * 0.17, -s * 0.3, -s * 0.02);
    ctx.stroke();

    // 길게 뻗은 더듬이
    ctx.strokeStyle = shrimpPalette.antenna;
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(s * 0.4, s * 0.02);
    ctx.quadraticCurveTo(s * 0.68, -s * 0.14, s * 0.86, -s * 0.08);
    ctx.moveTo(s * 0.38, s * 0.06);
    ctx.quadraticCurveTo(s * 0.64, s * 0.12, s * 0.82, s * 0.18);
    ctx.stroke();

    ctx.fillStyle = '#101518';
    ctx.beginPath();
    ctx.arc(s * 0.32, s * 0.02, 1.1, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}
