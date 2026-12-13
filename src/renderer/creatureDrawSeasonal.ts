import { clamp } from '../engine/math';
import type { SpineFrame } from './fishDrawRealistic';
import {
  drawPixelSeasonalCreatureExtra,
  drawRealisticSeasonalCreatureExtra,
} from './creatureDrawSeasonalExtra';
import type { FishEntity } from '../types/aquarium';

function getUprightTilt(fish: FishEntity, facing: 1 | -1): number {
  const speedNorm = Math.max(20, fish.baseSpeed);
  return clamp((fish.vy / speedNorm) * 0.16 * facing, -0.2, 0.2);
}

export function drawRealisticSeasonalCreature(
  ctx: CanvasRenderingContext2D,
  fish: FishEntity,
  frames: SpineFrame[],
  dorsalSign: number,
  time: number
): void {
  const facing: 1 | -1 = Math.cos(fish.heading) >= 0 ? 1 : -1;
  const cx = fish.x;
  const cy = fish.y;
  const L = fish.length;
  const H = fish.bodyHeight;
  const tilt = getUprightTilt(fish, facing);

  if (fish.species === 'santaSleigh') {
    drawSantaSleigh(ctx, cx, cy, L, H, facing, tilt, fish.swimPhase, time);
    return;
  }
  if (fish.species === 'reindeer') {
    drawReindeer(ctx, cx, cy, L, H, facing, tilt, fish.swimPhase, fish.variant);
    return;
  }
  if (fish.species === 'snowmanBuddy') {
    drawSnowmanBuddy(ctx, cx, cy, L, H, facing, tilt, fish.swimPhase, fish.variant);
    return;
  }
  if (fish.species === 'springButterfly') {
    drawSpringButterfly(ctx, fish, cx, cy, L, H, facing, tilt);
    return;
  }
  if (fish.species === 'blossomSprite') {
    drawBlossomSprite(ctx, fish, frames, dorsalSign, time);
    return;
  }
  if (fish.species === 'honeyBee') {
    drawHoneyBee(ctx, cx, cy, L, H, facing, tilt, fish.swimPhase);
    return;
  }
  if (fish.species === 'summerDuck') {
    drawSummerDuck(ctx, fish, cx, cy, L, H, facing, tilt);
    return;
  }
  if (fish.species === 'vacationDolphin') {
    drawVacationDolphin(ctx, fish, frames, dorsalSign);
    return;
  }
  if (fish.species === 'tropicalRay') {
    drawTropicalRay(ctx, fish, cx, cy, L, H, facing, tilt);
    return;
  }
  if (fish.species === 'mapleFish') {
    drawMapleFish(ctx, fish, frames, dorsalSign);
    return;
  }
  if (fish.species === 'halloweenGhost') {
    drawHalloweenGhost(ctx, fish, cx, cy, L, H, facing, tilt);
    return;
  }
  if (fish.species === 'pumpkinLantern') {
    drawPumpkinLantern(ctx, fish, cx, cy, L, H, facing, tilt);
    return;
  }
  drawRealisticSeasonalCreatureExtra(ctx, fish, cx, cy, L, H, facing, tilt, time);
}

function drawSantaSleigh(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  L: number,
  H: number,
  facing: 1 | -1,
  tilt: number,
  phase: number,
  time: number
): void {
  ctx.save();
  ctx.translate(cx, cy + Math.sin(phase) * 2.5);
  ctx.scale(facing, 1);
  ctx.rotate(tilt);

  // 뒤쪽 마법 반짝이 꼬리
  for (let i = 0; i < 4; i++) {
    const sx = -L * (0.58 + i * 0.12);
    const sy = Math.sin(time * 4 + i * 1.4) * H * 0.28;
    ctx.fillStyle = `rgba(255, 228, 128, ${0.7 - i * 0.14})`;
    ctx.beginPath();
    ctx.arc(sx, sy, Math.max(1.3, H * (0.09 - i * 0.015)), 0, Math.PI * 2);
    ctx.fill();
  }

  // 황금 썰매 날
  ctx.strokeStyle = '#ffd35c';
  ctx.lineWidth = Math.max(2, H * 0.085);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-L * 0.45, H * 0.42);
  ctx.lineTo(L * 0.36, H * 0.42);
  ctx.quadraticCurveTo(L * 0.54, H * 0.4, L * 0.52, H * 0.18);
  ctx.moveTo(-L * 0.25, H * 0.42);
  ctx.lineTo(-L * 0.22, H * 0.24);
  ctx.moveTo(L * 0.2, H * 0.42);
  ctx.lineTo(L * 0.22, H * 0.24);
  ctx.stroke();

  // 선물 보따리
  ctx.fillStyle = '#8b4228';
  ctx.beginPath();
  ctx.ellipse(-L * 0.22, -H * 0.04, L * 0.18, H * 0.26, -0.18, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2ea86a';
  ctx.fillRect(-L * 0.34, -H * 0.32, L * 0.13, H * 0.16);
  ctx.fillStyle = '#ffd658';
  ctx.fillRect(-L * 0.29, -H * 0.32, L * 0.03, H * 0.16);
  ctx.fillStyle = '#4888eb';
  ctx.fillRect(-L * 0.2, -H * 0.34, L * 0.11, H * 0.14);

  // 빨간 썰매 본체 + 금테
  const sleighGrad = ctx.createLinearGradient(0, -H * 0.18, 0, H * 0.3);
  sleighGrad.addColorStop(0, '#e83444');
  sleighGrad.addColorStop(1, '#9c1624');
  ctx.fillStyle = sleighGrad;
  ctx.beginPath();
  ctx.moveTo(-L * 0.44, -H * 0.14);
  ctx.quadraticCurveTo(-L * 0.46, H * 0.3, -L * 0.1, H * 0.28);
  ctx.lineTo(L * 0.34, H * 0.28);
  ctx.quadraticCurveTo(L * 0.48, H * 0.08, L * 0.42, -H * 0.12);
  ctx.quadraticCurveTo(L * 0.26, H * 0.04, 0, H * 0.04);
  ctx.lineTo(-L * 0.44, -H * 0.14);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#ffd35c';
  ctx.lineWidth = Math.max(1.4, H * 0.05);
  ctx.stroke();

  // 산타클로스
  // 빨간 몸통 + 흰 털
  ctx.fillStyle = '#d82838';
  ctx.beginPath();
  ctx.ellipse(L * 0.04, -H * 0.08, L * 0.14, H * 0.18, 0, 0, Math.PI * 2);
  ctx.fill();
  // 얼굴
  ctx.fillStyle = '#ffd4b8';
  ctx.beginPath();
  ctx.arc(L * 0.08, -H * 0.29, H * 0.14, 0, Math.PI * 2);
  ctx.fill();
  // 하얀 수염
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(0, -H * 0.26);
  ctx.quadraticCurveTo(L * 0.16, -H * 0.04, L * 0.22, -H * 0.24);
  ctx.closePath();
  ctx.fill();
  // 산타 모자 + 흰 방울
  ctx.fillStyle = '#e22a3a';
  ctx.beginPath();
  ctx.moveTo(-L * 0.02, -H * 0.36);
  ctx.quadraticCurveTo(L * 0.06, -H * 0.56, L * 0.18, -H * 0.37);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(-L * 0.03, -H * 0.38, L * 0.22, H * 0.06);
  ctx.beginPath();
  ctx.arc(-L * 0.06, -H * 0.42, H * 0.05, 0, Math.PI * 2);
  ctx.fill();
  // 눈
  ctx.fillStyle = '#182028';
  ctx.beginPath();
  ctx.arc(L * 0.14, -H * 0.31, Math.max(1.2, H * 0.03), 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawReindeer(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  L: number,
  H: number,
  facing: 1 | -1,
  tilt: number,
  phase: number,
  variant: number
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(facing, 1);
  ctx.rotate(tilt);

  const stride = Math.sin(phase * 1.4);
  const legStroke = Math.max(2, H * 0.11);

  // 뒤쪽 다리
  ctx.strokeStyle = '#6c4224';
  ctx.lineWidth = legStroke;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-L * 0.22, H * 0.1);
  ctx.lineTo(-L * 0.3 - stride * L * 0.08, H * 0.46);
  ctx.moveTo(L * 0.14, H * 0.1);
  ctx.lineTo(L * 0.18 + stride * L * 0.08, H * 0.46);
  ctx.stroke();

  // 복슬복슬 흰 꼬리
  ctx.fillStyle = '#f2e6d8';
  ctx.beginPath();
  ctx.arc(-L * 0.36, -H * 0.04, H * 0.11, 0, Math.PI * 2);
  ctx.fill();

  // 몸통 & 배
  const bodyGrad = ctx.createLinearGradient(0, -H * 0.22, 0, H * 0.22);
  bodyGrad.addColorStop(0, '#a66c3e');
  bodyGrad.addColorStop(1, '#784824');
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.ellipse(-L * 0.04, H * 0.02, L * 0.32, H * 0.22, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#dec6a8';
  ctx.beginPath();
  ctx.ellipse(-L * 0.02, H * 0.12, L * 0.2, H * 0.09, 0, 0, Math.PI * 2);
  ctx.fill();

  // 앞쪽 다리
  ctx.strokeStyle = '#8b562e';
  ctx.lineWidth = legStroke;
  ctx.beginPath();
  ctx.moveTo(-L * 0.18, H * 0.1);
  ctx.lineTo(-L * 0.12 + stride * L * 0.1, H * 0.48);
  ctx.moveTo(L * 0.18, H * 0.1);
  ctx.lineTo(L * 0.28 - stride * L * 0.1, H * 0.46);
  ctx.stroke();

  // 목 & 머리
  ctx.fillStyle = '#9a6034';
  ctx.beginPath();
  ctx.moveTo(L * 0.12, 0);
  ctx.lineTo(L * 0.26, -H * 0.28);
  ctx.lineTo(L * 0.36, -H * 0.22);
  ctx.lineTo(L * 0.26, H * 0.08);
  ctx.closePath();
  ctx.fill();

  // 빨간 목도리 + 황금 방울
  ctx.fillStyle = '#dc2a3a';
  ctx.fillRect(L * 0.15, -H * 0.16, L * 0.16, H * 0.09);
  ctx.fillStyle = '#ffd54f';
  ctx.beginPath();
  ctx.arc(L * 0.28, -H * 0.06, H * 0.075, 0, Math.PI * 2);
  ctx.fill();

  // 머리
  ctx.fillStyle = '#a4693c';
  ctx.beginPath();
  ctx.ellipse(L * 0.33, -H * 0.28, L * 0.14, H * 0.14, 0.15, 0, Math.PI * 2);
  ctx.fill();

  // 분기된 뿔
  ctx.strokeStyle = '#5c3b22';
  ctx.lineWidth = Math.max(1.8, H * 0.08);
  ctx.beginPath();
  ctx.moveTo(L * 0.27, -H * 0.38);
  ctx.lineTo(L * 0.21, -H * 0.64);
  ctx.moveTo(L * 0.24, -H * 0.52);
  ctx.lineTo(L * 0.32, -H * 0.6);
  ctx.moveTo(L * 0.31, -H * 0.4);
  ctx.lineTo(L * 0.35, -H * 0.65);
  ctx.stroke();

  // 눈 & 코 (variant % 3 === 0이면 빛나는 루돌프 빨간 코)
  ctx.fillStyle = '#141a22';
  ctx.beginPath();
  ctx.arc(L * 0.36, -H * 0.31, Math.max(1.5, H * 0.045), 0, Math.PI * 2);
  ctx.fill();

  const isRudolph = variant % 3 === 0;
  ctx.fillStyle = isRudolph ? '#ff2a38' : '#3a2216';
  ctx.beginPath();
  ctx.arc(L * 0.47, -H * 0.26, Math.max(2.2, H * (isRudolph ? 0.085 : 0.055)), 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawSnowmanBuddy(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  L: number,
  H: number,
  facing: 1 | -1,
  tilt: number,
  phase: number,
  variant: number
): void {
  const rBot = Math.min(L, H) * 0.33;
  const rTop = rBot * 0.72;
  ctx.save();
  ctx.translate(cx, cy + Math.sin(phase * 1.1) * 2.5);
  ctx.scale(facing, 1);
  ctx.rotate(tilt);

  // 눈사람 2단 몸통
  for (const [oy, r] of [
    [rBot * 0.52, rBot],
    [-rBot * 0.48, rTop],
  ] as const) {
    const snowGrad = ctx.createRadialGradient(-r * 0.3, oy - r * 0.3, 1, 0, oy, r);
    snowGrad.addColorStop(0, '#ffffff');
    snowGrad.addColorStop(0.7, '#e6f2fc');
    snowGrad.addColorStop(1, '#b8d6f0');
    ctx.fillStyle = snowGrad;
    ctx.beginPath();
    ctx.arc(0, oy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // 나뭇가지 팔
  const wave = Math.sin(phase * 1.5) * 0.25;
  ctx.strokeStyle = '#6c4830';
  ctx.lineWidth = Math.max(1.6, rBot * 0.11);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-rBot * 0.8, rBot * 0.2);
  ctx.lineTo(-rBot * 1.45, -rBot * (0.1 + wave));
  ctx.moveTo(rBot * 0.8, rBot * 0.2);
  ctx.lineTo(rBot * 1.45, -rBot * (0.12 - wave));
  ctx.stroke();

  // 단추 & 목도리
  ctx.fillStyle = '#242c38';
  ctx.beginPath();
  ctx.arc(rBot * 0.16, rBot * 0.32, rBot * 0.11, 0, Math.PI * 2);
  ctx.arc(rBot * 0.16, rBot * 0.66, rBot * 0.11, 0, Math.PI * 2);
  ctx.fill();

  const scarfC = variant % 2 === 0 ? '#e43244' : '#28986a';
  ctx.fillStyle = scarfC;
  ctx.fillRect(-rTop * 0.92, -rBot * 0.02, rTop * 1.84, rBot * 0.28);
  ctx.beginPath();
  ctx.moveTo(-rTop * 0.45, rBot * 0.18);
  ctx.lineTo(-rTop * 0.85, rBot * 0.68);
  ctx.lineTo(-rTop * 0.35, rBot * 0.72);
  ctx.closePath();
  ctx.fill();

  // 눈 & 당근 코
  ctx.fillStyle = '#18222e';
  ctx.beginPath();
  ctx.arc(rTop * 0.26, -rBot * 0.62, rTop * 0.11, 0, Math.PI * 2);
  ctx.arc(rTop * 0.62, -rBot * 0.6, rTop * 0.11, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ff7e28';
  ctx.beginPath();
  ctx.moveTo(rTop * 0.56, -rBot * 0.48);
  ctx.lineTo(rTop * 1.32, -rBot * 0.43);
  ctx.lineTo(rTop * 0.56, -rBot * 0.34);
  ctx.closePath();
  ctx.fill();

  // 모자 (산타 비니 or 실크햇)
  if (variant % 2 === 0) {
    ctx.fillStyle = '#e02c3c';
    ctx.beginPath();
    ctx.moveTo(-rTop * 0.75, -rBot * 0.95);
    ctx.quadraticCurveTo(-rTop * 0.1, -rBot * 1.75, rTop * 0.65, -rBot * 0.95);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-rTop * 0.82, -rBot * 1.02, rTop * 1.56, rBot * 0.2);
  } else {
    ctx.fillStyle = '#222834';
    ctx.fillRect(-rTop * 0.96, -rBot * 1.04, rTop * 1.92, rBot * 0.16);
    ctx.fillRect(-rTop * 0.62, -rBot * 1.62, rTop * 1.24, rBot * 0.58);
    ctx.fillStyle = '#e43244';
    ctx.fillRect(-rTop * 0.62, -rBot * 1.18, rTop * 1.24, rBot * 0.14);
  }

  ctx.restore();
}

function drawSpringButterfly(
  ctx: CanvasRenderingContext2D,
  fish: FishEntity,
  cx: number,
  cy: number,
  L: number,
  H: number,
  facing: 1 | -1,
  tilt: number
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(facing, 1);
  ctx.rotate(tilt);

  const flap = 0.52 + 0.48 * Math.abs(Math.sin(fish.swimPhase * 1.35));
  const wSpan = H * 0.85 * flap;

  // 윗날개 & 아랫날개
  ctx.fillStyle = fish.primaryColor;
  ctx.beginPath();
  ctx.ellipse(-L * 0.08, -wSpan * 0.62, L * 0.36, Math.max(4, wSpan * 0.58), -0.32, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = fish.finColor;
  ctx.beginPath();
  ctx.ellipse(-L * 0.22, wSpan * 0.45, L * 0.24, Math.max(3, wSpan * 0.42), 0.35, 0, Math.PI * 2);
  ctx.fill();

  // 날개 무늬 반점
  ctx.fillStyle = fish.secondaryColor;
  ctx.beginPath();
  ctx.arc(-L * 0.16, -wSpan * 0.68, L * 0.08, 0, Math.PI * 2);
  ctx.arc(L * 0.04, -wSpan * 0.46, L * 0.05, 0, Math.PI * 2);
  ctx.fill();

  // 반대편 안쪽 날개 살짝 노출
  ctx.save();
  ctx.globalAlpha = 0.68;
  ctx.fillStyle = fish.primaryColor;
  ctx.beginPath();
  ctx.ellipse(-L * 0.02, -wSpan * 0.38, L * 0.28, Math.max(3, wSpan * 0.38), -0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 몸통 & 더듬이
  ctx.fillStyle = '#2d2326';
  ctx.beginPath();
  ctx.ellipse(0, 0, L * 0.32, H * 0.13, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#3a2c30';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(L * 0.24, -H * 0.06);
  ctx.quadraticCurveTo(L * 0.42, -H * 0.34, L * 0.48, -H * 0.26);
  ctx.moveTo(L * 0.24, 0);
  ctx.quadraticCurveTo(L * 0.44, -H * 0.22, L * 0.5, -H * 0.12);
  ctx.stroke();

  ctx.restore();
}

function drawBlossomSprite(
  ctx: CanvasRenderingContext2D,
  fish: FishEntity,
  frames: SpineFrame[],
  dorsalSign: number,
  time: number
): void {
  const head = frames[0];
  const mid = frames[Math.floor(frames.length / 2)];
  const tail = frames[frames.length - 1];
  const L = fish.length;
  const h = fish.bodyHeight * 0.5;

  // 꽃잎 부채 꼬리지느러미
  ctx.fillStyle = fish.finColor;
  for (const angOff of [-0.42, 0, 0.42]) {
    ctx.save();
    ctx.translate(tail.x, tail.y);
    ctx.rotate(Math.atan2(-tail.ty, -tail.tx) + angOff);
    ctx.beginPath();
    ctx.ellipse(L * 0.16, 0, L * 0.17, h * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 진주빛 분홍 몸통
  const g = ctx.createRadialGradient(mid.x, mid.y, 1, mid.x, mid.y, L * 0.55);
  g.addColorStop(0, fish.secondaryColor);
  g.addColorStop(0.55, fish.primaryColor);
  g.addColorStop(1, fish.finColor);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(mid.x, mid.y, L * 0.42, h * 0.92, Math.atan2(head.y - tail.y, head.x - tail.x), 0, Math.PI * 2);
  ctx.fill();

  // 등쪽 작은 꽃잎 장식 + 금빛 반짝이
  ctx.fillStyle = '#ffe998';
  ctx.beginPath();
  ctx.arc(mid.x + Math.sin(time * 3 + fish.id) * 2, mid.y + mid.ny * dorsalSign * h * 0.4, 1.8, 0, Math.PI * 2);
  ctx.fill();

  // 눈
  ctx.fillStyle = '#241826';
  ctx.beginPath();
  ctx.arc(head.x + head.tx * L * 0.1, head.y + head.ty * L * 0.1 + head.nx * dorsalSign * h * 0.25, Math.max(1.6, h * 0.24), 0, Math.PI * 2);
  ctx.fill();
}

function drawHoneyBee(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  L: number,
  H: number,
  facing: 1 | -1,
  tilt: number,
  phase: number
): void {
  ctx.save();
  ctx.translate(cx, cy + Math.sin(phase * 1.4) * 2);
  ctx.scale(facing, 1);
  ctx.rotate(tilt);

  const rx = L * 0.38;
  const ry = H * 0.36;

  // 빠르게 파닥이는 날개 2쌍
  const wingFlap = Math.sin(phase * 3.8) * ry * 0.32;
  ctx.fillStyle = 'rgba(232, 248, 255, 0.72)';
  ctx.beginPath();
  ctx.ellipse(-rx * 0.12, -ry * 1.05 + wingFlap, rx * 0.56, ry * 0.62, -0.35, 0, Math.PI * 2);
  ctx.ellipse(rx * 0.16, -ry * 0.92 - wingFlap * 0.6, rx * 0.44, ry * 0.5, 0.15, 0, Math.PI * 2);
  ctx.fill();

  // 침
  ctx.fillStyle = '#2e2018';
  ctx.beginPath();
  ctx.moveTo(-rx * 0.95, 0);
  ctx.lineTo(-rx * 1.25, 0);
  ctx.lineTo(-rx * 0.95, ry * 0.18);
  ctx.closePath();
  ctx.fill();

  // 노란 몸통 + 갈색 줄무늬
  ctx.fillStyle = '#ffd538';
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#3c2614';
  ctx.fillRect(-rx * 0.45, -ry * 0.78, rx * 0.24, ry * 1.56);
  ctx.fillRect(-rx * 0.02, -ry * 0.92, rx * 0.26, ry * 1.84);

  // 더듬이 & 눈 & 볼터치
  ctx.strokeStyle = '#3c2614';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(rx * 0.56, -ry * 0.55);
  ctx.quadraticCurveTo(rx * 0.78, -ry * 1.1, rx * 0.96, -ry * 0.86);
  ctx.stroke();

  ctx.fillStyle = '#ff869c';
  ctx.beginPath();
  ctx.arc(rx * 0.55, ry * 0.18, ry * 0.18, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#181414';
  ctx.beginPath();
  ctx.arc(rx * 0.62, -ry * 0.16, Math.max(1.6, ry * 0.18), 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawSummerDuck(
  ctx: CanvasRenderingContext2D,
  fish: FishEntity,
  cx: number,
  cy: number,
  L: number,
  H: number,
  facing: 1 | -1,
  tilt: number
): void {
  const r = Math.min(L, H) * 0.42;
  ctx.save();
  ctx.translate(cx, cy + Math.sin(fish.swimPhase) * 2.5);
  ctx.scale(facing, 1);
  ctx.rotate(tilt);

  // 오리 머리 & 몸통
  ctx.fillStyle = fish.primaryColor;
  ctx.beginPath();
  ctx.ellipse(-r * 0.05, -r * 0.08, r * 0.65, r * 0.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(r * 0.38, -r * 0.52, r * 0.42, 0, Math.PI * 2);
  ctx.fill();

  // 주황 부리
  ctx.fillStyle = '#ff7b24';
  ctx.beginPath();
  ctx.ellipse(r * 0.84, -r * 0.44, r * 0.28, r * 0.14, 0, 0, Math.PI * 2);
  ctx.fill();

  // 튜브 도넛
  ctx.fillStyle = fish.secondaryColor;
  ctx.beginPath();
  ctx.ellipse(0, r * 0.24, r * 0.96, r * 0.34, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = fish.finColor;
  ctx.lineWidth = Math.max(2, r * 0.14);
  ctx.beginPath();
  ctx.arc(-r * 0.38, r * 0.24, r * 0.12, 0, Math.PI * 2);
  ctx.stroke();

  // 선글라스 (variant % 2 === 0) 또는 귀여운 눈
  if (fish.variant % 2 === 0) {
    ctx.fillStyle = '#18202c';
    ctx.fillRect(r * 0.3, -r * 0.66, r * 0.44, r * 0.2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.fillRect(r * 0.34, -r * 0.63, r * 0.14, r * 0.06);
  } else {
    ctx.fillStyle = '#18202c';
    ctx.beginPath();
    ctx.arc(r * 0.52, -r * 0.58, Math.max(1.8, r * 0.1), 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawVacationDolphin(
  ctx: CanvasRenderingContext2D,
  fish: FishEntity,
  frames: SpineFrame[],
  dorsalSign: number
): void {
  const head = frames[0];
  const mid = frames[Math.floor(frames.length / 2)];
  const tail = frames[frames.length - 1];
  const L = fish.length;
  const h = fish.bodyHeight * 0.52;

  // 꼬리지느러미 (fluke)
  ctx.fillStyle = fish.primaryColor;
  ctx.beginPath();
  ctx.moveTo(tail.x, tail.y);
  ctx.lineTo(tail.x - tail.tx * L * 0.22 + tail.nx * h * 0.95, tail.y - tail.ty * L * 0.22 + tail.ny * h * 0.95);
  ctx.lineTo(tail.x - tail.tx * L * 0.1, tail.y - tail.ty * L * 0.1);
  ctx.lineTo(tail.x - tail.tx * L * 0.22 - tail.nx * h * 0.95, tail.y - tail.ty * L * 0.22 - tail.ny * h * 0.95);
  ctx.closePath();
  ctx.fill();

  // 등지느러미
  ctx.beginPath();
  ctx.moveTo(mid.x + mid.nx * dorsalSign * h * 0.72, mid.y + mid.ny * dorsalSign * h * 0.72);
  ctx.quadraticCurveTo(
    mid.x - mid.tx * L * 0.12 + mid.nx * dorsalSign * h * 1.9,
    mid.y - mid.ty * L * 0.12 + mid.ny * dorsalSign * h * 1.9,
    mid.x - mid.tx * L * 0.22 + mid.nx * dorsalSign * h * 0.65,
    mid.y - mid.ty * L * 0.22 + mid.ny * dorsalSign * h * 0.65
  );
  ctx.closePath();
  ctx.fill();

  // 돌고래 몸통 곡선
  const ang = Math.atan2(head.y - tail.y, head.x - tail.x);
  ctx.save();
  ctx.translate(mid.x, mid.y);
  ctx.rotate(ang);
  const bodyGrad = ctx.createLinearGradient(0, -h, 0, h);
  bodyGrad.addColorStop(0, fish.primaryColor);
  bodyGrad.addColorStop(0.62, fish.primaryColor);
  bodyGrad.addColorStop(0.7, fish.secondaryColor);
  bodyGrad.addColorStop(1, fish.secondaryColor);
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.ellipse(0, 0, L * 0.46, h * 0.95, 0, 0, Math.PI * 2);
  ctx.fill();

  // 귀여운 부리(로스트럼)
  ctx.fillStyle = fish.primaryColor;
  ctx.beginPath();
  ctx.ellipse(L * 0.46, h * 0.18 * -dorsalSign, L * 0.13, h * 0.24, 0, 0, Math.PI * 2);
  ctx.fill();

  // 히비스커스 꽃 포인트
  ctx.fillStyle = fish.finColor;
  ctx.beginPath();
  ctx.arc(L * 0.18, h * 0.65 * dorsalSign, Math.max(2.4, h * 0.34), 0, Math.PI * 2);
  ctx.fill();

  // 눈
  ctx.fillStyle = '#0f1c26';
  ctx.beginPath();
  ctx.arc(L * 0.28, h * 0.2 * dorsalSign, Math.max(1.8, h * 0.2), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawTropicalRay(
  ctx: CanvasRenderingContext2D,
  fish: FishEntity,
  cx: number,
  cy: number,
  L: number,
  H: number,
  facing: 1 | -1,
  tilt: number
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(facing, 1);
  ctx.rotate(tilt);

  const wingWave = Math.sin(fish.swimPhase * 1.25) * H * 0.36;

  // 긴 채찍 꼬리
  ctx.strokeStyle = fish.primaryColor;
  ctx.lineWidth = Math.max(1.6, H * 0.08);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-L * 0.34, 0);
  ctx.quadraticCurveTo(-L * 0.62, -wingWave * 0.25, -L * 0.88, wingWave * 0.2);
  ctx.stroke();

  // 펼친 날개 마름모 실루엣
  ctx.fillStyle = fish.primaryColor;
  ctx.beginPath();
  ctx.moveTo(L * 0.42, 0);
  ctx.quadraticCurveTo(L * 0.1, -H * 0.72 + wingWave, -L * 0.08, -H * 0.85 + wingWave);
  ctx.lineTo(-L * 0.36, 0);
  ctx.lineTo(-L * 0.08, H * 0.85 - wingWave);
  ctx.quadraticCurveTo(L * 0.1, H * 0.72 - wingWave, L * 0.42, 0);
  ctx.closePath();
  ctx.fill();

  // 배/날개 하이라이트 & 점무늬
  ctx.fillStyle = fish.secondaryColor;
  ctx.beginPath();
  ctx.ellipse(0, 0, L * 0.28, H * 0.28, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = fish.finColor;
  for (const [sx, sy] of [
    [-L * 0.05, -H * 0.36 + wingWave * 0.5],
    [L * 0.08, -H * 0.26 + wingWave * 0.4],
    [-L * 0.05, H * 0.36 - wingWave * 0.5],
    [L * 0.08, H * 0.26 - wingWave * 0.4],
  ]) {
    ctx.beginPath();
    ctx.arc(sx, sy, Math.max(1.5, H * 0.065), 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = '#0e1924';
  ctx.beginPath();
  ctx.arc(L * 0.28, -H * 0.1, Math.max(1.6, H * 0.06), 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawMapleFish(
  ctx: CanvasRenderingContext2D,
  fish: FishEntity,
  frames: SpineFrame[],
  dorsalSign: number
): void {
  const head = frames[0];
  const mid = frames[Math.floor(frames.length / 2)];
  const tail = frames[frames.length - 1];
  const L = fish.length;
  const h = fish.bodyHeight * 0.52;

  // 단풍잎 3갈래 꼬리지느러미
  ctx.fillStyle = fish.finColor;
  for (const angOff of [-0.45, 0, 0.45]) {
    ctx.save();
    ctx.translate(tail.x, tail.y);
    ctx.rotate(Math.atan2(-tail.ty, -tail.tx) + angOff);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(L * 0.26, -h * 0.34);
    ctx.lineTo(L * 0.32, 0);
    ctx.lineTo(L * 0.26, h * 0.34);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // 단풍잎 빛깔 몸통
  const ang = Math.atan2(head.y - tail.y, head.x - tail.x);
  ctx.save();
  ctx.translate(mid.x, mid.y);
  ctx.rotate(ang);
  const g = ctx.createRadialGradient(0, 0, 1, 0, 0, L * 0.5);
  g.addColorStop(0, fish.secondaryColor);
  g.addColorStop(0.6, fish.primaryColor);
  g.addColorStop(1, '#7c1a10');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(0, 0, L * 0.4, h * 0.95, 0, 0, Math.PI * 2);
  ctx.fill();

  // 등쪽 단풍 톱니 지느러미
  ctx.fillStyle = fish.finColor;
  ctx.beginPath();
  ctx.moveTo(L * 0.14, h * 0.72 * dorsalSign);
  ctx.lineTo(0, h * 1.48 * dorsalSign);
  ctx.lineTo(-L * 0.12, h * 1.15 * dorsalSign);
  ctx.lineTo(-L * 0.24, h * 1.42 * dorsalSign);
  ctx.lineTo(-L * 0.26, h * 0.6 * dorsalSign);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#181010';
  ctx.beginPath();
  ctx.arc(L * 0.24, h * 0.22 * dorsalSign, Math.max(1.6, h * 0.22), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHalloweenGhost(
  ctx: CanvasRenderingContext2D,
  fish: FishEntity,
  cx: number,
  cy: number,
  L: number,
  H: number,
  facing: 1 | -1,
  tilt: number
): void {
  const r = Math.min(L, H) * 0.44;
  const wave = Math.sin(fish.swimPhase * 1.5);
  ctx.save();
  ctx.translate(cx, cy + wave * 2.5);
  ctx.scale(facing, 1);
  ctx.rotate(tilt);

  // 반투명 유령 몸통 + 3갈래 물결 하단
  const ghostGrad = ctx.createRadialGradient(-r * 0.2, -r * 0.35, 2, 0, 0, r * 1.25);
  ghostGrad.addColorStop(0, 'rgba(255, 255, 255, 0.94)');
  ghostGrad.addColorStop(0.68, fish.primaryColor);
  ghostGrad.addColorStop(1, fish.finColor);
  ctx.fillStyle = ghostGrad;
  ctx.beginPath();
  ctx.arc(0, -r * 0.18, r * 0.86, Math.PI, 0);
  ctx.lineTo(r * 0.86, r * 0.82);
  ctx.quadraticCurveTo(r * 0.55, r * (0.58 + wave * 0.12), r * 0.28, r * 0.84);
  ctx.quadraticCurveTo(0, r * (0.56 - wave * 0.12), -r * 0.28, r * 0.84);
  ctx.quadraticCurveTo(-r * 0.56, r * (0.58 + wave * 0.12), -r * 0.86, r * 0.82);
  ctx.closePath();
  ctx.fill();

  // 작은 유령 손
  ctx.fillStyle = fish.primaryColor;
  ctx.beginPath();
  ctx.ellipse(r * 0.68, r * 0.15, r * 0.26, r * 0.14, 0.25, 0, Math.PI * 2);
  ctx.fill();

  // 마녀 모자 (variant % 2 === 0)
  if (fish.variant % 2 === 0) {
    ctx.fillStyle = '#361c5c';
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.96, r * 0.9, r * 0.22, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-r * 0.45, -r * 0.96);
    ctx.lineTo(-r * 0.1, -r * 1.85);
    ctx.lineTo(r * 0.42, -r * 0.96);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ff9c28';
    ctx.fillRect(-r * 0.36, -r * 1.12, r * 0.68, r * 0.14);
  }

  // 큰 눈 & 볼터치
  ctx.fillStyle = '#ff98b6';
  ctx.beginPath();
  ctx.arc(r * 0.1, -r * 0.04, r * 0.12, 0, Math.PI * 2);
  ctx.arc(r * 0.54, -r * 0.04, r * 0.11, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#181028';
  ctx.beginPath();
  ctx.arc(r * 0.2, -r * 0.22, Math.max(1.8, r * 0.14), 0, Math.PI * 2);
  ctx.arc(r * 0.48, -r * 0.22, Math.max(1.8, r * 0.14), 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawPumpkinLantern(
  ctx: CanvasRenderingContext2D,
  fish: FishEntity,
  cx: number,
  cy: number,
  L: number,
  H: number,
  facing: 1 | -1,
  tilt: number
): void {
  const r = Math.min(L, H) * 0.44;
  ctx.save();
  ctx.translate(cx, cy + Math.sin(fish.swimPhase) * 2);
  ctx.scale(facing, 1);
  ctx.rotate(tilt);

  // 초록 꼭지
  ctx.strokeStyle = '#3c7a28';
  ctx.lineWidth = Math.max(2, r * 0.18);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, -r * 0.72);
  ctx.quadraticCurveTo(-r * 0.16, -r * 1.16, r * 0.18, -r * 1.1);
  ctx.stroke();

  // 주황 호박 몸통
  const g = ctx.createRadialGradient(-r * 0.15, -r * 0.2, 2, 0, 0, r);
  g.addColorStop(0, '#ffa932');
  g.addColorStop(0.65, fish.primaryColor);
  g.addColorStop(1, '#9a3608');
  ctx.fillStyle = g;
  for (const [ox, wRatio] of [
    [-r * 0.4, 0.55],
    [r * 0.4, 0.55],
    [0, 0.65],
  ]) {
    ctx.beginPath();
    ctx.ellipse(ox, 0, r * wRatio, r * 0.84, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // 빛나는 삼각 눈과 웃는 입
  ctx.fillStyle = '#fff07c';
  ctx.beginPath();
  ctx.moveTo(r * 0.1, -r * 0.16);
  ctx.lineTo(r * 0.36, -r * 0.34);
  ctx.lineTo(r * 0.32, -r * 0.04);
  ctx.closePath();
  ctx.moveTo(r * 0.5, -r * 0.16);
  ctx.lineTo(r * 0.7, -r * 0.32);
  ctx.lineTo(r * 0.66, -r * 0.04);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.arc(r * 0.36, r * 0.14, r * 0.34, 0.1 * Math.PI, 0.9 * Math.PI);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

/**
 * 저녁·야간 시간대에 계절 특별 생물들이 은은하게 빛나도록 그린다. (shadowBlur 미사용)
 */
export function drawSeasonalCreatureNightGlow(
  ctx: CanvasRenderingContext2D,
  fish: FishEntity,
  time: number,
  glowStrength: number
): void {
  if (fish.opacity <= 0.05 || glowStrength <= 0.01) return;

  let innerColor: string | null = null;
  let outerColor = 'rgba(0, 0, 0, 0)';
  let gx = fish.x;
  let gy = fish.y;
  let radius = fish.length * 0.65;

  if (fish.species === 'santaSleigh') {
    innerColor = 'rgba(255, 224, 120, 0.5)';
    radius = fish.length * 0.72;
  } else if (fish.species === 'reindeer') {
    const facing = Math.cos(fish.heading) >= 0 ? 1 : -1;
    gx = fish.x + facing * fish.length * 0.45;
    gy = fish.y - fish.bodyHeight * 0.24;
    innerColor =
      fish.variant % 3 === 0
        ? 'rgba(255, 62, 72, 0.78)'
        : 'rgba(255, 214, 96, 0.42)';
    radius = fish.bodyHeight * (fish.variant % 3 === 0 ? 0.55 : 0.42);
  } else if (fish.species === 'pumpkinLantern') {
    innerColor = 'rgba(255, 168, 48, 0.66)';
    radius = fish.length * 0.78;
  } else if (fish.species === 'halloweenGhost') {
    innerColor = 'rgba(202, 162, 255, 0.44)';
    radius = fish.length * 0.76;
  } else if (fish.species === 'blossomSprite') {
    innerColor = 'rgba(255, 168, 206, 0.42)';
    radius = fish.length * 0.68;
  } else if (fish.species === 'mapleFish') {
    innerColor = 'rgba(255, 144, 62, 0.42)';
    radius = fish.length * 0.68;
  } else if (fish.species === 'honeyBee') {
    innerColor = 'rgba(255, 226, 98, 0.36)';
    radius = fish.length * 0.58;
  } else if (fish.species === 'tulipFairy') {
    innerColor = 'rgba(255, 198, 224, 0.46)';
    radius = fish.length * 0.72;
  } else if (fish.species === 'beachStarfish') {
    innerColor = 'rgba(255, 174, 128, 0.36)';
    radius = fish.length * 0.62;
  } else if (fish.species === 'halloweenBat') {
    innerColor = 'rgba(196, 132, 255, 0.42)';
    radius = fish.length * 0.68;
  } else if (fish.species === 'gingerbreadMan') {
    innerColor = 'rgba(255, 206, 138, 0.36)';
    radius = fish.length * 0.62;
  } else {
    return;
  }

  const shimmer = 0.88 + 0.12 * Math.sin(time * 2.4 + fish.id * 1.1);
  ctx.save();
  ctx.globalAlpha = clamp(fish.opacity * glowStrength * shimmer, 0, 1);
  const grad = ctx.createRadialGradient(gx, gy, 1, gx, gy, Math.max(8, radius));
  grad.addColorStop(0, innerColor);
  grad.addColorStop(1, outerColor);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(gx, gy, Math.max(8, radius), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * 픽셀화 모드: 사계절 특별 생물 20종 도트 스프라이트 렌더링.
 */
export function drawPixelSeasonalCreature(
  pctx: CanvasRenderingContext2D,
  fish: FishEntity,
  px: (v: number) => number,
  k: (v: number) => number,
  sz: (v: number) => number,
  dir: number
): void {
  const cx = px(fish.x);
  const cy = px(fish.y);

  if (fish.species === 'santaSleigh') {
    // 빨간 썰매 + 황금 날 + 산타
    pctx.fillStyle = '#ffd554';
    pctx.fillRect(cx - k(6), cy + k(3), sz(13), sz(1));
    pctx.fillStyle = '#e02838';
    pctx.fillRect(cx - k(5), cy, sz(11), sz(3));
    pctx.fillStyle = '#ffd4b8';
    pctx.fillRect(cx + dir * k(1), cy - k(3), sz(2), sz(2));
    pctx.fillStyle = '#ffffff';
    pctx.fillRect(cx + dir * k(1), cy - k(1), sz(2), sz(1));
    pctx.fillStyle = '#e02838';
    pctx.fillRect(cx, cy - k(5), sz(3), sz(2));
    pctx.fillStyle = '#2ea86a';
    pctx.fillRect(cx - dir * k(4), cy - k(3), sz(3), sz(3));
    return;
  }

  if (fish.species === 'reindeer') {
    pctx.fillStyle = '#9a6034';
    pctx.fillRect(cx - k(4), cy - k(1), sz(8), sz(3));
    pctx.fillRect(cx + dir * k(2), cy - k(4), sz(3), sz(3));
    pctx.fillStyle = '#6c4224';
    const step = Math.sin(fish.swimPhase * 1.4) > 0 ? 1 : -1;
    pctx.fillRect(cx - k(3), cy + k(2), sz(1), sz(2 + step));
    pctx.fillRect(cx + k(2), cy + k(2), sz(1), sz(2 - step));
    pctx.fillRect(cx + dir * k(2), cy - k(6), sz(2), sz(2));
    pctx.fillStyle = fish.variant % 3 === 0 ? '#ff2a38' : '#3a2216';
    pctx.fillRect(cx + dir * k(5), cy - k(3), sz(1), sz(1));
    return;
  }

  if (fish.species === 'snowmanBuddy') {
    pctx.fillStyle = '#ffffff';
    pctx.fillRect(cx - k(3), cy, sz(6), sz(4));
    pctx.fillRect(cx - k(2), cy - k(4), sz(4), sz(4));
    pctx.fillStyle = '#e43244';
    pctx.fillRect(cx - k(2), cy, sz(4), sz(1));
    pctx.fillRect(cx - k(2), cy - k(6), sz(4), sz(2));
    pctx.fillStyle = '#ff7e28';
    pctx.fillRect(cx + dir * k(2), cy - k(3), sz(2), sz(1));
    pctx.fillStyle = '#141a22';
    pctx.fillRect(cx + dir * k(1), cy - k(3), sz(1), sz(1));
    return;
  }

  if (fish.species === 'springButterfly') {
    const flap = Math.abs(Math.sin(fish.swimPhase * 1.4)) > 0.45 ? 3 : 1;
    pctx.fillStyle = fish.primaryColor;
    pctx.fillRect(cx - k(3), cy - k(flap + 1), sz(5), sz(flap + 1));
    pctx.fillStyle = fish.finColor;
    pctx.fillRect(cx - k(3), cy + k(1), sz(4), sz(Math.max(1, flap)));
    pctx.fillStyle = '#2d2326';
    pctx.fillRect(cx - k(2), cy, sz(5), sz(1));
    return;
  }

  if (fish.species === 'blossomSprite') {
    pctx.fillStyle = fish.primaryColor;
    pctx.fillRect(cx - k(3), cy - k(2), sz(6), sz(4));
    pctx.fillStyle = fish.finColor;
    pctx.fillRect(cx - dir * k(5), cy - k(3), sz(2), sz(6));
    pctx.fillStyle = '#241826';
    pctx.fillRect(cx + dir * k(2), cy - k(1), sz(1), sz(1));
    return;
  }

  if (fish.species === 'honeyBee') {
    pctx.fillStyle = 'rgba(232, 248, 255, 0.8)';
    pctx.fillRect(cx - k(1), cy - k(4), sz(3), sz(2));
    pctx.fillStyle = '#ffd538';
    pctx.fillRect(cx - k(3), cy - k(2), sz(6), sz(4));
    pctx.fillStyle = '#3c2614';
    pctx.fillRect(cx - k(1), cy - k(2), sz(1), sz(4));
    pctx.fillRect(cx + k(1), cy - k(2), sz(1), sz(4));
    return;
  }

  if (fish.species === 'summerDuck') {
    pctx.fillStyle = fish.primaryColor;
    pctx.fillRect(cx - k(3), cy - k(2), sz(6), sz(3));
    pctx.fillRect(cx + dir * k(1), cy - k(5), sz(3), sz(3));
    pctx.fillStyle = '#ff7b24';
    pctx.fillRect(cx + dir * k(4), cy - k(4), sz(2), sz(1));
    pctx.fillStyle = fish.secondaryColor;
    pctx.fillRect(cx - k(4), cy + k(1), sz(8), sz(2));
    return;
  }

  if (fish.species === 'vacationDolphin') {
    pctx.fillStyle = fish.primaryColor;
    pctx.fillRect(cx - k(5), cy - k(2), sz(10), sz(4));
    pctx.fillRect(cx - k(1), cy - k(4), sz(2), sz(2));
    pctx.fillRect(cx - dir * k(7), cy - k(3), sz(2), sz(6));
    pctx.fillStyle = fish.secondaryColor;
    pctx.fillRect(cx - k(3), cy + k(1), sz(6), sz(1));
    pctx.fillStyle = '#0f1c26';
    pctx.fillRect(cx + dir * k(3), cy - k(1), sz(1), sz(1));
    return;
  }

  if (fish.species === 'tropicalRay') {
    const wing = Math.sin(fish.swimPhase * 1.2) > 0 ? 4 : 3;
    pctx.fillStyle = fish.primaryColor;
    pctx.fillRect(cx - k(2), cy - k(wing), sz(5), sz(wing * 2));
    pctx.fillRect(cx - dir * k(7), cy, sz(6), sz(1));
    pctx.fillStyle = fish.finColor;
    pctx.fillRect(cx, cy - k(2), sz(1), sz(1));
    pctx.fillRect(cx, cy + k(1), sz(1), sz(1));
    return;
  }

  if (fish.species === 'mapleFish') {
    pctx.fillStyle = fish.primaryColor;
    pctx.fillRect(cx - k(3), cy - k(2), sz(6), sz(4));
    pctx.fillStyle = fish.finColor;
    pctx.fillRect(cx - dir * k(5), cy - k(3), sz(2), sz(6));
    pctx.fillRect(cx - k(1), cy - k(4), sz(2), sz(2));
    pctx.fillStyle = '#181010';
    pctx.fillRect(cx + dir * k(2), cy - k(1), sz(1), sz(1));
    return;
  }

  if (fish.species === 'halloweenGhost') {
    pctx.fillStyle = fish.primaryColor;
    pctx.fillRect(cx - k(3), cy - k(4), sz(6), sz(7));
    pctx.fillRect(cx - k(3), cy + k(3), sz(2), sz(1));
    pctx.fillRect(cx + k(1), cy + k(3), sz(2), sz(1));
    pctx.fillStyle = '#181028';
    pctx.fillRect(cx + dir * k(1) - k(1), cy - k(2), sz(1), sz(1));
    pctx.fillRect(cx + dir * k(2), cy - k(2), sz(1), sz(1));
    if (fish.variant % 2 === 0) {
      pctx.fillStyle = '#361c5c';
      pctx.fillRect(cx - k(3), cy - k(5), sz(6), sz(1));
      pctx.fillRect(cx - k(1), cy - k(7), sz(2), sz(2));
    }
    return;
  }

  if (fish.species === 'pumpkinLantern') {
    pctx.fillStyle = '#3c7a28';
    pctx.fillRect(cx - k(1), cy - k(5), sz(2), sz(2));
    pctx.fillStyle = fish.primaryColor;
    pctx.fillRect(cx - k(4), cy - k(3), sz(8), sz(6));
    pctx.fillStyle = '#fff07c';
    pctx.fillRect(cx + dir * k(1) - k(1), cy - k(1), sz(1), sz(1));
    pctx.fillRect(cx + dir * k(2), cy - k(1), sz(1), sz(1));
    pctx.fillRect(cx + dir * k(1) - k(1), cy + k(1), sz(3), sz(1));
    return;
  }

  drawPixelSeasonalCreatureExtra(pctx, fish, cx, cy, k, sz, dir);
}
