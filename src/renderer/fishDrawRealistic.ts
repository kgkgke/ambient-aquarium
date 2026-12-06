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

/**
 * 사실적 모드: 청소 생물(코리도라스, 안시 플레코, 달팽이, 새우) 렌더링.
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
    // 부채 꼬리 및 옆지느러미
    ctx.fillStyle = 'rgba(72, 62, 54, 0.72)';
    ctx.beginPath();
    ctx.moveTo(-s * 0.44, 0);
    ctx.lineTo(-s * 0.68, -s * 0.22);
    ctx.lineTo(-s * 0.68, s * 0.22);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.ellipse(s * 0.08, -s * 0.24, s * 0.18, s * 0.11, -0.35, 0, Math.PI * 2);
    ctx.ellipse(s * 0.08, s * 0.24, s * 0.18, s * 0.11, 0.35, 0, Math.PI * 2);
    ctx.fill();

    // 납작한 갑옷 메기 체형
    const plecoGrad = ctx.createLinearGradient(-s * 0.45, 0, s * 0.48, 0);
    plecoGrad.addColorStop(0, '#2e2924');
    plecoGrad.addColorStop(0.6, '#483f35');
    plecoGrad.addColorStop(1, '#584c3f');
    ctx.fillStyle = plecoGrad;
    ctx.beginPath();
    ctx.moveTo(s * 0.48, 0);
    ctx.bezierCurveTo(s * 0.44, -s * 0.28, s * 0.04, -s * 0.24, -s * 0.48, -s * 0.06);
    ctx.lineTo(-s * 0.48, s * 0.06);
    ctx.bezierCurveTo(s * 0.04, s * 0.24, s * 0.44, s * 0.28, s * 0.48, 0);
    ctx.closePath();
    ctx.fill();

    // 반점 무늬
    ctx.fillStyle = 'rgba(202, 184, 146, 0.42)';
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
    // 새우: 반투명 붉은 체리/앰버 체형, 더듬이, 작은 다리
    ctx.scale(c.facing, 1);
    const s = c.size;
    const legWiggle = Math.sin(c.phase * 2.2) * 1.2;

    // 작은 다리들
    ctx.strokeStyle = c.variant === 0 ? 'rgba(232, 118, 98, 0.7)' : 'rgba(218, 168, 108, 0.7)';
    ctx.lineWidth = 0.9;
    for (let i = -1; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(i * s * 0.11, s * 0.08);
      ctx.lineTo(i * s * 0.11 + (i % 2 === 0 ? legWiggle : -legWiggle), s * 0.28);
      ctx.stroke();
    }

    // 등 굽은 반투명 분절 몸통
    ctx.fillStyle =
      c.variant === 0
        ? 'rgba(224, 92, 74, 0.78)'
        : c.variant === 1
          ? 'rgba(230, 146, 82, 0.76)'
          : 'rgba(216, 112, 104, 0.75)';
    ctx.beginPath();
    ctx.moveTo(s * 0.42, s * 0.02);
    ctx.quadraticCurveTo(s * 0.1, -s * 0.24, -s * 0.36, -s * 0.04);
    ctx.lineTo(-s * 0.52, s * 0.12);
    ctx.lineTo(-s * 0.42, s * 0.18);
    ctx.quadraticCurveTo(0, -s * 0.02, s * 0.38, s * 0.1);
    ctx.closePath();
    ctx.fill();

    // 길게 뻗은 더듬이
    ctx.strokeStyle = 'rgba(245, 200, 180, 0.65)';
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
