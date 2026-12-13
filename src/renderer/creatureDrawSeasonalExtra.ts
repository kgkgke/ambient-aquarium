import type { FishEntity } from '../types/aquarium';

/**
 * 추가 사계절 특별 생물 8종 (계절별 +2종) 사실화 렌더링.
 * 모든 캐릭터는 정립 상태(scale(facing, 1) + tilt)를 유지하며, shadowBlur/filter를 사용하지 않는다.
 */
export function drawRealisticSeasonalCreatureExtra(
  ctx: CanvasRenderingContext2D,
  fish: FishEntity,
  cx: number,
  cy: number,
  L: number,
  H: number,
  facing: 1 | -1,
  tilt: number,
  time: number
): boolean {
  if (fish.species === 'springLadybug') {
    drawSpringLadybug(ctx, fish, cx, cy, L, H, facing, tilt);
    return true;
  }
  if (fish.species === 'tulipFairy') {
    drawTulipFairy(ctx, fish, cx, cy, L, H, facing, tilt, time);
    return true;
  }
  if (fish.species === 'beachStarfish') {
    drawBeachStarfish(ctx, fish, cx, cy, L, H, facing, tilt);
    return true;
  }
  if (fish.species === 'snorkelWhale') {
    drawSnorkelWhale(ctx, fish, cx, cy, L, H, facing, tilt, time);
    return true;
  }
  if (fish.species === 'halloweenBat') {
    drawHalloweenBat(ctx, fish, cx, cy, L, H, facing, tilt);
    return true;
  }
  if (fish.species === 'autumnSquirrel') {
    drawAutumnSquirrel(ctx, fish, cx, cy, L, H, facing, tilt);
    return true;
  }
  if (fish.species === 'gingerbreadMan') {
    drawGingerbreadMan(ctx, fish, cx, cy, L, H, facing, tilt);
    return true;
  }
  if (fish.species === 'christmasPenguin') {
    drawChristmasPenguin(ctx, fish, cx, cy, L, H, facing, tilt);
    return true;
  }
  return false;
}

function drawSpringLadybug(
  ctx: CanvasRenderingContext2D,
  fish: FishEntity,
  cx: number,
  cy: number,
  L: number,
  H: number,
  facing: 1 | -1,
  tilt: number
): void {
  const flutter = Math.sin(fish.swimPhase * 3.4);
  ctx.save();
  ctx.translate(cx, cy + Math.sin(fish.swimPhase * 1.4) * 2.2);
  ctx.scale(facing, 1);
  ctx.rotate(tilt);

  // 뒤쪽 펄럭이는 투명 날개 한 쌍
  ctx.save();
  ctx.fillStyle = 'rgba(248, 252, 255, 0.78)';
  ctx.strokeStyle = 'rgba(204, 224, 240, 0.85)';
  ctx.lineWidth = Math.max(0.8, H * 0.04);
  ctx.translate(-L * 0.06, -H * 0.24);
  ctx.rotate(-0.45 + flutter * 0.36);
  ctx.beginPath();
  ctx.ellipse(0, -H * 0.34, L * 0.22, H * 0.36, -0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // 작은 다리 3쌍
  ctx.strokeStyle = '#201820';
  ctx.lineWidth = Math.max(1.2, H * 0.07);
  ctx.lineCap = 'round';
  for (const lx of [-L * 0.16, 0, L * 0.14]) {
    ctx.beginPath();
    ctx.moveTo(lx, H * 0.2);
    ctx.lineTo(lx - L * 0.05, H * 0.44);
    ctx.stroke();
  }

  // 볼록한 붉은/주황 등껍질
  const shellGrad = ctx.createRadialGradient(-L * 0.08, -H * 0.14, 1, -L * 0.04, 0, L * 0.42);
  shellGrad.addColorStop(0, '#ff8e88');
  shellGrad.addColorStop(0.35, fish.primaryColor);
  shellGrad.addColorStop(1, '#7e1218');
  ctx.fillStyle = shellGrad;
  ctx.beginPath();
  ctx.ellipse(-L * 0.04, 0, L * 0.34, H * 0.36, 0, 0, Math.PI * 2);
  ctx.fill();

  // 등껍질 중앙선 & 검은 점박이 무늬
  ctx.strokeStyle = fish.secondaryColor;
  ctx.lineWidth = Math.max(1.1, H * 0.05);
  ctx.beginPath();
  ctx.moveTo(-L * 0.36, H * 0.04);
  ctx.quadraticCurveTo(-L * 0.04, -H * 0.06, L * 0.2, -H * 0.02);
  ctx.stroke();

  ctx.fillStyle = fish.secondaryColor;
  for (const [sx, sy, sr] of [
    [-L * 0.2, -H * 0.14, H * 0.09],
    [-L * 0.02, -H * 0.2, H * 0.1],
    [-L * 0.12, H * 0.14, H * 0.085],
    [L * 0.06, H * 0.1, H * 0.075],
  ]) {
    ctx.beginPath();
    ctx.arc(sx, sy, Math.max(1.3, sr), 0, Math.PI * 2);
    ctx.fill();
  }

  // 검은 머리 + 귀여운 하이라이트 눈 + 더듬이
  ctx.fillStyle = fish.secondaryColor;
  ctx.beginPath();
  ctx.arc(L * 0.25, 0, H * 0.21, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = fish.secondaryColor;
  ctx.lineWidth = Math.max(1.1, H * 0.055);
  ctx.beginPath();
  ctx.moveTo(L * 0.31, -H * 0.15);
  ctx.quadraticCurveTo(L * 0.45, -H * 0.36, L * 0.5, -H * 0.26);
  ctx.moveTo(L * 0.34, -H * 0.06);
  ctx.quadraticCurveTo(L * 0.49, -H * 0.22, L * 0.54, -H * 0.12);
  ctx.stroke();

  ctx.fillStyle = fish.finColor;
  ctx.beginPath();
  ctx.arc(L * 0.32, -H * 0.05, Math.max(1.5, H * 0.065), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#100c10';
  ctx.beginPath();
  ctx.arc(L * 0.33, -H * 0.05, Math.max(0.9, H * 0.035), 0, Math.PI * 2);
  ctx.fill();

  // 앞쪽 날개 하이라이트
  ctx.save();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
  ctx.translate(L * 0.02, -H * 0.16);
  ctx.rotate(-0.2 + flutter * 0.42);
  ctx.beginPath();
  ctx.ellipse(-L * 0.1, -H * 0.2, L * 0.19, H * 0.24, -0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.restore();
}

function drawTulipFairy(
  ctx: CanvasRenderingContext2D,
  fish: FishEntity,
  cx: number,
  cy: number,
  L: number,
  H: number,
  facing: 1 | -1,
  tilt: number,
  time: number
): void {
  const r = Math.min(L, H) * 0.45;
  const wingFlap = Math.sin(fish.swimPhase * 2.6);
  ctx.save();
  ctx.translate(cx, cy + Math.sin(fish.swimPhase * 1.1) * 2.8);
  ctx.scale(facing, 1);
  ctx.rotate(tilt);

  // 뒤쪽 요정 꽃잎 날개
  ctx.save();
  ctx.fillStyle = 'rgba(255, 244, 252, 0.72)';
  ctx.strokeStyle = 'rgba(255, 210, 232, 0.8)';
  ctx.lineWidth = Math.max(0.9, r * 0.05);
  ctx.translate(-r * 0.22, -r * 0.08);
  ctx.rotate(-0.3 + wingFlap * 0.28);
  ctx.beginPath();
  ctx.ellipse(-r * 0.42, -r * 0.24, r * 0.56, r * 0.28, -0.42, 0, Math.PI * 2);
  ctx.ellipse(-r * 0.36, r * 0.16, r * 0.42, r * 0.22, 0.32, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // 꽃받침 & 초록 줄기 꼬리
  ctx.fillStyle = fish.finColor;
  ctx.beginPath();
  ctx.moveTo(-r * 0.25, r * 0.42);
  ctx.quadraticCurveTo(0, r * 0.96, r * 0.25, r * 0.42);
  ctx.quadraticCurveTo(0, r * 0.62, -r * 0.25, r * 0.42);
  ctx.closePath();
  ctx.fill();

  // 파스텔 튤립 치마 꽃잎 (좌/우 겉잎 + 가운데 속잎)
  const petalGrad = ctx.createLinearGradient(0, -r * 0.2, 0, r * 0.66);
  petalGrad.addColorStop(0, fish.secondaryColor);
  petalGrad.addColorStop(0.55, fish.primaryColor);
  petalGrad.addColorStop(1, '#c94c78');
  ctx.fillStyle = petalGrad;

  // 왼쪽 겉잎
  ctx.beginPath();
  ctx.moveTo(0, r * 0.58);
  ctx.quadraticCurveTo(-r * 0.72, r * 0.34, -r * 0.56, -r * 0.26);
  ctx.quadraticCurveTo(-r * 0.18, -r * 0.08, 0, r * 0.22);
  ctx.closePath();
  ctx.fill();

  // 오른쪽 겉잎
  ctx.beginPath();
  ctx.moveTo(0, r * 0.58);
  ctx.quadraticCurveTo(r * 0.72, r * 0.34, r * 0.56, -r * 0.26);
  ctx.quadraticCurveTo(r * 0.18, -r * 0.08, 0, r * 0.22);
  ctx.closePath();
  ctx.fill();

  // 중앙 꽃잎
  ctx.fillStyle = fish.secondaryColor;
  ctx.beginPath();
  ctx.moveTo(-r * 0.34, r * 0.48);
  ctx.quadraticCurveTo(0, -r * 0.36, r * 0.34, r * 0.48);
  ctx.quadraticCurveTo(0, r * 0.66, -r * 0.34, r * 0.48);
  ctx.closePath();
  ctx.fill();

  // 요정 얼굴 & 튤립 꽃봉오리 모자
  ctx.fillStyle = '#ffe2cc';
  ctx.beginPath();
  ctx.arc(0, -r * 0.34, r * 0.36, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = fish.primaryColor;
  ctx.beginPath();
  ctx.arc(-r * 0.04, -r * 0.52, r * 0.38, Math.PI, 0);
  ctx.lineTo(r * 0.16, -r * 0.88);
  ctx.lineTo(0, -r * 0.68);
  ctx.lineTo(-r * 0.18, -r * 0.86);
  ctx.closePath();
  ctx.fill();

  // 눈 & 볼터치 & 미소
  ctx.fillStyle = '#ff98b6';
  ctx.beginPath();
  ctx.arc(-r * 0.08, -r * 0.24, r * 0.08, 0, Math.PI * 2);
  ctx.arc(r * 0.22, -r * 0.24, r * 0.08, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#24182a';
  ctx.beginPath();
  ctx.arc(r * 0.02, -r * 0.36, Math.max(1.2, r * 0.065), 0, Math.PI * 2);
  ctx.arc(r * 0.2, -r * 0.36, Math.max(1.2, r * 0.065), 0, Math.PI * 2);
  ctx.fill();

  // 황금 꽃가루 반짝이 2개
  for (let i = 0; i < 2; i++) {
    const px = -r * (0.7 + i * 0.35);
    const py = Math.sin(time * 3.2 + i * 2) * r * 0.35;
    ctx.fillStyle = `rgba(255, 232, 132, ${0.85 - i * 0.25})`;
    ctx.beginPath();
    ctx.arc(px, py, Math.max(1.2, r * 0.08), 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawBeachStarfish(
  ctx: CanvasRenderingContext2D,
  fish: FishEntity,
  cx: number,
  cy: number,
  L: number,
  H: number,
  facing: 1 | -1,
  tilt: number
): void {
  const r = Math.min(L, H) * 0.48;
  const sway = Math.sin(fish.swimPhase * 1.4) * 0.08;
  ctx.save();
  ctx.translate(cx, cy + Math.sin(fish.swimPhase) * 2.0);
  ctx.scale(facing, 1);
  ctx.rotate(tilt + sway);

  // 부드러운 5각 불가사리 몸통
  const starGrad = ctx.createRadialGradient(-r * 0.12, -r * 0.14, 1, 0, 0, r * 1.05);
  starGrad.addColorStop(0, fish.secondaryColor);
  starGrad.addColorStop(0.5, fish.primaryColor);
  starGrad.addColorStop(1, '#ba3c22');
  ctx.fillStyle = starGrad;
  ctx.strokeStyle = fish.primaryColor;
  ctx.lineWidth = Math.max(4, r * 0.26);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const armWave = i % 2 === 0 ? Math.sin(fish.swimPhase * 1.8 + i) * r * 0.05 : 0;
    const rad = (i % 2 === 0 ? r * 0.88 : r * 0.42) + armWave;
    const px = Math.cos(angle) * rad;
    const py = Math.sin(angle) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.stroke();
  ctx.fill();

  // 팔마다 작은 크림색 점 무늬
  ctx.fillStyle = 'rgba(255, 248, 224, 0.8)';
  for (let i = 0; i < 5; i++) {
    const angle = -Math.PI / 2 + (i * Math.PI * 2) / 5;
    for (const d of [0.46, 0.66]) {
      ctx.beginPath();
      ctx.arc(Math.cos(angle) * r * d, Math.sin(angle) * r * d, Math.max(1.1, r * 0.055), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 여름 선글라스
  ctx.fillStyle = fish.finColor;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = Math.max(1, r * 0.05);
  // 좌/우 렌즈
  ctx.beginPath();
  ctx.roundRect(-r * 0.34, -r * 0.24, r * 0.3, r * 0.22, r * 0.07);
  ctx.roundRect(r * 0.06, -r * 0.24, r * 0.3, r * 0.22, r * 0.07);
  ctx.fill();
  ctx.stroke();
  // 브리지
  ctx.beginPath();
  ctx.moveTo(-r * 0.04, -r * 0.16);
  ctx.lineTo(r * 0.06, -r * 0.16);
  ctx.stroke();

  // 렌즈 흰색 사선 반사광
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.82)';
  ctx.lineWidth = Math.max(1, r * 0.045);
  ctx.beginPath();
  ctx.moveTo(-r * 0.28, -r * 0.18);
  ctx.lineTo(-r * 0.18, -r * 0.08);
  ctx.moveTo(r * 0.12, -r * 0.18);
  ctx.lineTo(r * 0.22, -r * 0.08);
  ctx.stroke();

  // 웃는 입
  ctx.strokeStyle = '#6c1e14';
  ctx.lineWidth = Math.max(1.2, r * 0.06);
  ctx.beginPath();
  ctx.arc(r * 0.02, r * 0.04, r * 0.15, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();

  ctx.restore();
}

function drawSnorkelWhale(
  ctx: CanvasRenderingContext2D,
  fish: FishEntity,
  cx: number,
  cy: number,
  L: number,
  H: number,
  facing: 1 | -1,
  tilt: number,
  time: number
): void {
  const flap = Math.sin(fish.swimPhase * 1.7);
  ctx.save();
  ctx.translate(cx, cy + Math.sin(fish.swimPhase * 0.9) * 2.2);
  ctx.scale(facing, 1);
  ctx.rotate(tilt);

  // 머리 위 작은 물방울 분수
  for (let i = 0; i < 3; i++) {
    const phase = (time * 1.8 + i * 0.32 + fish.id * 0.2) % 1;
    const dropX = L * 0.05 + (i - 1) * L * 0.08 * phase;
    const dropY = -H * (0.48 + phase * 0.42) + phase * phase * H * 0.2;
    ctx.fillStyle = `rgba(210, 245, 255, ${(1 - phase) * 0.88})`;
    ctx.beginPath();
    ctx.arc(dropX, dropY, Math.max(1.2, H * 0.06 * (1 - phase * 0.4)), 0, Math.PI * 2);
    ctx.fill();
  }

  // 수평 꼬리 지느러미
  ctx.save();
  ctx.translate(-L * 0.42, 0);
  ctx.rotate(flap * 0.24);
  ctx.fillStyle = fish.primaryColor;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-L * 0.18, -H * 0.28, -L * 0.24, -H * 0.14);
  ctx.quadraticCurveTo(-L * 0.1, 0, -L * 0.24, H * 0.16);
  ctx.quadraticCurveTo(-L * 0.16, H * 0.28, 0, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // 포동포동한 아기 고래 몸통
  const whaleGrad = ctx.createLinearGradient(0, -H * 0.45, 0, H * 0.42);
  whaleGrad.addColorStop(0, '#72c8ff');
  whaleGrad.addColorStop(0.55, fish.primaryColor);
  whaleGrad.addColorStop(1, '#25609e');
  ctx.fillStyle = whaleGrad;
  ctx.beginPath();
  ctx.ellipse(0, 0, L * 0.42, H * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();

  // 크림/하늘빛 하단 배와 홈 줄무늬
  ctx.fillStyle = fish.secondaryColor;
  ctx.beginPath();
  ctx.ellipse(L * 0.05, H * 0.18, L * 0.34, H * 0.22, 0, 0, Math.PI);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(130, 185, 226, 0.55)';
  ctx.lineWidth = Math.max(0.8, H * 0.03);
  for (const offset of [-0.08, 0.06, 0.2]) {
    ctx.beginPath();
    ctx.moveTo(-L * 0.12, H * (0.2 + offset * 0.4));
    ctx.quadraticCurveTo(L * 0.08, H * (0.28 + offset * 0.4), L * 0.26, H * (0.22 + offset * 0.4));
    ctx.stroke();
  }

  // 바캉스 스노클 대롱 & 꽃 악세서리
  ctx.strokeStyle = fish.finColor;
  ctx.lineWidth = Math.max(2, H * 0.09);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(L * 0.14, H * 0.12);
  ctx.quadraticCurveTo(L * 0.06, -H * 0.26, -L * 0.06, -H * 0.52);
  ctx.stroke();

  // 등쪽 스노클 꽃 장식
  ctx.fillStyle = fish.finColor;
  for (let p = 0; p < 5; p++) {
    const a = (p * Math.PI * 2) / 5;
    ctx.beginPath();
    ctx.arc(
      L * 0.1 + Math.cos(a) * H * 0.11,
      -H * 0.24 + Math.sin(a) * H * 0.11,
      Math.max(1.5, H * 0.065),
      0,
      Math.PI * 2
    );
    ctx.fill();
  }
  ctx.fillStyle = '#fff39c';
  ctx.beginPath();
  ctx.arc(L * 0.1, -H * 0.24, Math.max(1.4, H * 0.055), 0, Math.PI * 2);
  ctx.fill();

  // 앞쪽 노 젓는 가슴지느러미
  ctx.save();
  ctx.translate(L * 0.04, H * 0.22);
  ctx.rotate(0.2 + flap * 0.22);
  ctx.fillStyle = fish.primaryColor;
  ctx.beginPath();
  ctx.ellipse(-L * 0.06, H * 0.08, L * 0.13, H * 0.1, -0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 웃는 입 & 반짝이는 눈
  ctx.fillStyle = '#ff98b6';
  ctx.beginPath();
  ctx.arc(L * 0.2, H * 0.08, H * 0.065, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#122238';
  ctx.beginPath();
  ctx.arc(L * 0.24, -H * 0.04, Math.max(1.6, H * 0.075), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(L * 0.255, -H * 0.06, Math.max(0.7, H * 0.03), 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawHalloweenBat(
  ctx: CanvasRenderingContext2D,
  fish: FishEntity,
  cx: number,
  cy: number,
  L: number,
  H: number,
  facing: 1 | -1,
  tilt: number
): void {
  const flap = Math.sin(fish.swimPhase * 2.5);
  ctx.save();
  ctx.translate(cx, cy + Math.sin(fish.swimPhase * 1.4) * 2.5);
  ctx.scale(facing, 1);
  ctx.rotate(tilt);

  // 뒤쪽 박쥐 날개
  ctx.save();
  ctx.translate(-L * 0.06, -H * 0.04);
  ctx.rotate(-0.18 + flap * 0.35);
  ctx.fillStyle = fish.secondaryColor;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-L * 0.22, -H * 0.72, -L * 0.48, -H * 0.24);
  ctx.quadraticCurveTo(-L * 0.34, H * 0.08, -L * 0.24, 0);
  ctx.quadraticCurveTo(-L * 0.14, H * 0.14, 0, H * 0.08);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // 뾰족한 귀 (외부 & 안쪽 라벤더)
  ctx.fillStyle = fish.primaryColor;
  ctx.beginPath();
  ctx.moveTo(-L * 0.08, -H * 0.2);
  ctx.lineTo(-L * 0.16, -H * 0.62);
  ctx.lineTo(L * 0.02, -H * 0.3);
  ctx.closePath();
  ctx.moveTo(L * 0.04, -H * 0.24);
  ctx.lineTo(L * 0.18, -H * 0.6);
  ctx.lineTo(L * 0.22, -H * 0.2);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#a86ee0';
  ctx.beginPath();
  ctx.moveTo(-L * 0.08, -H * 0.28);
  ctx.lineTo(-L * 0.13, -H * 0.5);
  ctx.lineTo(-L * 0.01, -H * 0.32);
  ctx.closePath();
  ctx.moveTo(L * 0.07, -H * 0.28);
  ctx.lineTo(L * 0.16, -H * 0.48);
  ctx.lineTo(L * 0.18, -H * 0.25);
  ctx.closePath();
  ctx.fill();

  // 동글동글 박쥐 몸통과 머리
  const bodyGrad = ctx.createRadialGradient(L * 0.04, -H * 0.1, 1, 0, 0, L * 0.32);
  bodyGrad.addColorStop(0, fish.secondaryColor);
  bodyGrad.addColorStop(0.55, fish.primaryColor);
  bodyGrad.addColorStop(1, '#1a0e28');
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.ellipse(0, H * 0.04, L * 0.26, H * 0.34, 0, 0, Math.PI * 2);
  ctx.fill();

  // 앞쪽 날개
  ctx.save();
  ctx.translate(-L * 0.02, H * 0.04);
  ctx.rotate(0.14 - flap * 0.4);
  ctx.fillStyle = fish.primaryColor;
  ctx.strokeStyle = fish.secondaryColor;
  ctx.lineWidth = Math.max(1, H * 0.045);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-L * 0.28, -H * 0.48, -L * 0.52, -H * 0.08);
  ctx.quadraticCurveTo(-L * 0.34, H * 0.22, -L * 0.22, H * 0.1);
  ctx.quadraticCurveTo(-L * 0.1, H * 0.24, 0, H * 0.14);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // 노랗게 빛나는 눈 & 하얀 꼬마 송곳니
  ctx.fillStyle = fish.finColor;
  ctx.beginPath();
  ctx.arc(L * 0.08, -H * 0.04, Math.max(1.5, H * 0.095), 0, Math.PI * 2);
  ctx.arc(L * 0.19, -H * 0.04, Math.max(1.5, H * 0.095), 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(L * 0.1, H * 0.12);
  ctx.lineTo(L * 0.13, H * 0.22);
  ctx.lineTo(L * 0.16, H * 0.12);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

function drawAutumnSquirrel(
  ctx: CanvasRenderingContext2D,
  fish: FishEntity,
  cx: number,
  cy: number,
  L: number,
  H: number,
  facing: 1 | -1,
  tilt: number
): void {
  const tailWag = Math.sin(fish.swimPhase * 1.6);
  ctx.save();
  ctx.translate(cx, cy + Math.sin(fish.swimPhase * 1.1) * 2.0);
  ctx.scale(facing, 1);
  ctx.rotate(tilt);

  // 뒤쪽 복슬복슬한 큰 꼬리
  ctx.save();
  ctx.translate(-L * 0.18, H * 0.14);
  ctx.rotate(tailWag * 0.14);
  const tailGrad = ctx.createRadialGradient(-L * 0.18, -H * 0.28, 2, -L * 0.14, -H * 0.22, H * 0.65);
  tailGrad.addColorStop(0, '#e88b48');
  tailGrad.addColorStop(0.6, fish.primaryColor);
  tailGrad.addColorStop(1, '#783412');
  ctx.fillStyle = tailGrad;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(-L * 0.44, -H * 0.05, -L * 0.48, -H * 0.72, -L * 0.14, -H * 0.66);
  ctx.bezierCurveTo(L * 0.02, -H * 0.62, -L * 0.02, -H * 0.2, 0, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // 몸통 & 크림색 배
  ctx.fillStyle = fish.primaryColor;
  ctx.beginPath();
  ctx.ellipse(-L * 0.02, H * 0.12, L * 0.22, H * 0.28, -0.15, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = fish.secondaryColor;
  ctx.beginPath();
  ctx.ellipse(L * 0.07, H * 0.14, L * 0.12, H * 0.21, 0, 0, Math.PI * 2);
  ctx.fill();

  // 머리 & 쫑긋 귀
  ctx.fillStyle = fish.primaryColor;
  ctx.beginPath();
  ctx.arc(L * 0.06, -H * 0.18, H * 0.24, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.ellipse(-L * 0.02, -H * 0.42, L * 0.05, H * 0.12, -0.2, 0, Math.PI * 2);
  ctx.ellipse(L * 0.09, -H * 0.42, L * 0.05, H * 0.12, 0.15, 0, Math.PI * 2);
  ctx.fill();

  // 품에 꼭 안고 있는 황금 도토리
  ctx.fillStyle = '#e0a448';
  ctx.beginPath();
  ctx.ellipse(L * 0.24, H * 0.12, L * 0.1, H * 0.14, 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = fish.finColor;
  ctx.beginPath();
  ctx.ellipse(L * 0.22, H * 0.03, L * 0.11, H * 0.08, 0.2, Math.PI, 0);
  ctx.closePath();
  ctx.fill();

  // 앞발
  ctx.fillStyle = fish.primaryColor;
  ctx.beginPath();
  ctx.ellipse(L * 0.15, H * 0.12, L * 0.09, H * 0.055, 0.2, 0, Math.PI * 2);
  ctx.fill();

  // 볼터치 & 눈 & 코
  ctx.fillStyle = '#ff9898';
  ctx.beginPath();
  ctx.arc(L * 0.14, -H * 0.1, H * 0.06, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#18100c';
  ctx.beginPath();
  ctx.arc(L * 0.16, -H * 0.21, Math.max(1.5, H * 0.065), 0, Math.PI * 2);
  ctx.arc(L * 0.28, -H * 0.16, Math.max(1.2, H * 0.045), 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawGingerbreadMan(
  ctx: CanvasRenderingContext2D,
  fish: FishEntity,
  cx: number,
  cy: number,
  L: number,
  H: number,
  facing: 1 | -1,
  tilt: number
): void {
  const r = Math.min(L, H) * 0.45;
  const wave = Math.sin(fish.swimPhase * 1.8) * 0.18;
  ctx.save();
  ctx.translate(cx, cy + Math.sin(fish.swimPhase * 1.1) * 2.2);
  ctx.scale(facing, 1);
  ctx.rotate(tilt);

  // 구운 쿠키 색감 본체 (팔 + 다리 + 몸통 + 머리)
  const cookieGrad = ctx.createRadialGradient(-r * 0.1, -r * 0.2, 2, 0, 0, r * 1.1);
  cookieGrad.addColorStop(0, '#dc944e');
  cookieGrad.addColorStop(0.65, fish.primaryColor);
  cookieGrad.addColorStop(1, '#8a4618');
  ctx.fillStyle = cookieGrad;

  // 팔
  ctx.save();
  ctx.rotate(wave);
  ctx.beginPath();
  ctx.roundRect(-r * 0.85, -r * 0.16, r * 1.7, r * 0.34, r * 0.17);
  ctx.fill();
  ctx.restore();

  // 다리 2개
  ctx.save();
  ctx.translate(-r * 0.24, r * 0.32);
  ctx.rotate(0.22 - wave * 0.5);
  ctx.beginPath();
  ctx.roundRect(-r * 0.16, 0, r * 0.32, r * 0.62, r * 0.16);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(r * 0.24, r * 0.32);
  ctx.rotate(-0.22 + wave * 0.5);
  ctx.beginPath();
  ctx.roundRect(-r * 0.16, 0, r * 0.32, r * 0.62, r * 0.16);
  ctx.fill();
  ctx.restore();

  // 몸통 & 둥근 머리
  ctx.beginPath();
  ctx.roundRect(-r * 0.36, -r * 0.24, r * 0.72, r * 0.72, r * 0.28);
  ctx.fill();

  ctx.beginPath();
  ctx.arc(0, -r * 0.5, r * 0.42, 0, Math.PI * 2);
  ctx.fill();

  // 손목/발목 흰색 아이싱 장식
  ctx.strokeStyle = fish.secondaryColor;
  ctx.lineWidth = Math.max(1.4, r * 0.09);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-r * 0.66, -r * 0.09);
  ctx.lineTo(-r * 0.66, r * 0.08);
  ctx.moveTo(r * 0.66, -r * 0.09);
  ctx.lineTo(r * 0.66, r * 0.08);
  ctx.stroke();

  // 나비 넥타이 & 캔디 버튼
  ctx.fillStyle = fish.finColor;
  ctx.beginPath();
  ctx.moveTo(0, -r * 0.12);
  ctx.lineTo(-r * 0.2, -r * 0.22);
  ctx.lineTo(-r * 0.2, -r * 0.02);
  ctx.closePath();
  ctx.moveTo(0, -r * 0.12);
  ctx.lineTo(r * 0.2, -r * 0.22);
  ctx.lineTo(r * 0.2, -r * 0.02);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#e83444';
  ctx.beginPath();
  ctx.arc(0, r * 0.08, Math.max(1.5, r * 0.09), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#28b46e';
  ctx.beginPath();
  ctx.arc(0, r * 0.3, Math.max(1.5, r * 0.09), 0, Math.PI * 2);
  ctx.fill();

  // 아이싱 눈 + 빨간 볼터치 + 미소
  ctx.fillStyle = fish.secondaryColor;
  ctx.beginPath();
  ctx.arc(-r * 0.12, -r * 0.56, Math.max(1.3, r * 0.075), 0, Math.PI * 2);
  ctx.arc(r * 0.18, -r * 0.56, Math.max(1.3, r * 0.075), 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = fish.secondaryColor;
  ctx.lineWidth = Math.max(1.2, r * 0.065);
  ctx.beginPath();
  ctx.arc(r * 0.04, -r * 0.4, r * 0.16, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();

  ctx.restore();
}

function drawChristmasPenguin(
  ctx: CanvasRenderingContext2D,
  fish: FishEntity,
  cx: number,
  cy: number,
  L: number,
  H: number,
  facing: 1 | -1,
  tilt: number
): void {
  const flap = Math.sin(fish.swimPhase * 2.2);
  ctx.save();
  ctx.translate(cx, cy + Math.sin(fish.swimPhase * 1.1) * 2.2);
  ctx.scale(facing, 1);
  ctx.rotate(tilt);

  // 주황 발
  ctx.fillStyle = '#ff9824';
  ctx.beginPath();
  ctx.ellipse(-L * 0.12, H * 0.44, L * 0.12, H * 0.08, 0, 0, Math.PI * 2);
  ctx.ellipse(L * 0.12, H * 0.44, L * 0.12, H * 0.08, 0, 0, Math.PI * 2);
  ctx.fill();

  // 어두운 네이비 몸통 & 머리
  ctx.fillStyle = fish.primaryColor;
  ctx.beginPath();
  ctx.ellipse(0, H * 0.06, L * 0.34, H * 0.38, 0, 0, Math.PI * 2);
  ctx.fill();

  // 하얀 배 & 얼굴
  ctx.fillStyle = fish.secondaryColor;
  ctx.beginPath();
  ctx.ellipse(L * 0.07, H * 0.12, L * 0.24, H * 0.28, 0, 0, Math.PI * 2);
  ctx.fill();

  // 퍼덕이는 날개 지느러미
  ctx.save();
  ctx.translate(-L * 0.08, H * 0.04);
  ctx.rotate(0.25 + flap * 0.32);
  ctx.fillStyle = fish.primaryColor;
  ctx.beginPath();
  ctx.ellipse(-L * 0.08, H * 0.12, L * 0.13, H * 0.24, -0.28, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 나풀거리는 크리스마스 목도리
  ctx.fillStyle = fish.finColor;
  ctx.beginPath();
  ctx.roundRect(-L * 0.22, -H * 0.12, L * 0.44, H * 0.14, H * 0.06);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-L * 0.18, -H * 0.04);
  ctx.quadraticCurveTo(-L * 0.38, H * (0.08 + flap * 0.08), -L * 0.42, H * 0.22);
  ctx.lineTo(-L * 0.26, H * 0.24);
  ctx.closePath();
  ctx.fill();

  // 빨간 산타 모자 + 흰 방울
  ctx.fillStyle = '#e22a3a';
  ctx.beginPath();
  ctx.moveTo(-L * 0.22, -H * 0.28);
  ctx.quadraticCurveTo(-L * 0.06, -H * 0.72, L * 0.24, -H * 0.28);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.roundRect(-L * 0.25, -H * 0.33, L * 0.5, H * 0.11, H * 0.05);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(-L * 0.16, -H * 0.58, Math.max(2, H * 0.08), 0, Math.PI * 2);
  ctx.fill();

  // 주황 부리 & 반짝 눈 & 볼터치
  ctx.fillStyle = '#ff9824';
  ctx.beginPath();
  ctx.moveTo(L * 0.24, -H * 0.18);
  ctx.lineTo(L * 0.42, -H * 0.13);
  ctx.lineTo(L * 0.24, -H * 0.07);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#ff9cb4';
  ctx.beginPath();
  ctx.arc(L * 0.1, -H * 0.14, H * 0.055, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#121822';
  ctx.beginPath();
  ctx.arc(L * 0.16, -H * 0.21, Math.max(1.5, H * 0.06), 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/**
 * 추가 사계절 특별 생물 8종 도트 스프라이트 렌더링.
 */
export function drawPixelSeasonalCreatureExtra(
  pctx: CanvasRenderingContext2D,
  fish: FishEntity,
  cx: number,
  cy: number,
  k: (v: number) => number,
  sz: (v: number) => number,
  dir: number
): boolean {
  if (fish.species === 'springLadybug') {
    pctx.fillStyle = 'rgba(248, 252, 255, 0.8)';
    pctx.fillRect(cx - k(1), cy - k(4), sz(3), sz(2));
    pctx.fillStyle = fish.primaryColor;
    pctx.fillRect(cx - k(3), cy - k(2), sz(5), sz(4));
    pctx.fillStyle = fish.secondaryColor;
    pctx.fillRect(cx + dir * k(2), cy - k(1), sz(2), sz(2));
    pctx.fillRect(cx - k(2), cy - k(1), sz(1), sz(1));
    pctx.fillRect(cx, cy + k(1), sz(1), sz(1));
    return true;
  }

  if (fish.species === 'tulipFairy') {
    pctx.fillStyle = 'rgba(255, 244, 252, 0.78)';
    pctx.fillRect(cx - dir * k(4), cy - k(2), sz(2), sz(3));
    pctx.fillStyle = fish.primaryColor;
    pctx.fillRect(cx - k(3), cy - k(1), sz(6), sz(4));
    pctx.fillStyle = fish.finColor;
    pctx.fillRect(cx - k(1), cy + k(3), sz(2), sz(2));
    pctx.fillStyle = '#ffe2cc';
    pctx.fillRect(cx - k(2), cy - k(4), sz(4), sz(3));
    pctx.fillStyle = fish.primaryColor;
    pctx.fillRect(cx - k(2), cy - k(6), sz(4), sz(2));
    return true;
  }

  if (fish.species === 'beachStarfish') {
    pctx.fillStyle = fish.primaryColor;
    pctx.fillRect(cx - k(1), cy - k(4), sz(2), sz(8));
    pctx.fillRect(cx - k(4), cy - k(1), sz(8), sz(2));
    pctx.fillRect(cx - k(3), cy + k(2), sz(2), sz(2));
    pctx.fillRect(cx + k(1), cy + k(2), sz(2), sz(2));
    pctx.fillStyle = fish.finColor;
    pctx.fillRect(cx - k(3), cy - k(1), sz(6), sz(1));
    return true;
  }

  if (fish.species === 'snorkelWhale') {
    pctx.fillStyle = fish.primaryColor;
    pctx.fillRect(cx - k(5), cy - k(2), sz(10), sz(5));
    pctx.fillRect(cx - dir * k(7), cy - k(3), sz(2), sz(5));
    pctx.fillStyle = fish.secondaryColor;
    pctx.fillRect(cx - k(3), cy + k(1), sz(7), sz(2));
    pctx.fillStyle = fish.finColor;
    pctx.fillRect(cx + dir * k(1), cy - k(4), sz(2), sz(2));
    pctx.fillStyle = '#d4f5ff';
    pctx.fillRect(cx, cy - k(5), sz(1), sz(1));
    pctx.fillStyle = '#122238';
    pctx.fillRect(cx + dir * k(3), cy - k(1), sz(1), sz(1));
    return true;
  }

  if (fish.species === 'halloweenBat') {
    const wingY = Math.sin(fish.swimPhase * 2.4) > 0 ? -3 : -1;
    pctx.fillStyle = fish.secondaryColor;
    pctx.fillRect(cx - k(6), cy + k(wingY), sz(4), sz(3));
    pctx.fillRect(cx + k(2), cy + k(wingY), sz(4), sz(3));
    pctx.fillStyle = fish.primaryColor;
    pctx.fillRect(cx - k(2), cy - k(2), sz(4), sz(4));
    pctx.fillRect(cx - k(2), cy - k(4), sz(1), sz(2));
    pctx.fillRect(cx + k(1), cy - k(4), sz(1), sz(2));
    pctx.fillStyle = fish.finColor;
    pctx.fillRect(cx + dir * k(1) - k(1), cy - k(1), sz(1), sz(1));
    pctx.fillRect(cx + dir * k(1) + k(1), cy - k(1), sz(1), sz(1));
    return true;
  }

  if (fish.species === 'autumnSquirrel') {
    pctx.fillStyle = fish.primaryColor;
    pctx.fillRect(cx - dir * k(5), cy - k(4), sz(3), sz(5));
    pctx.fillRect(cx - k(2), cy - k(1), sz(5), sz(4));
    pctx.fillRect(cx - k(1), cy - k(4), sz(3), sz(3));
    pctx.fillStyle = fish.secondaryColor;
    pctx.fillRect(cx + dir * k(1), cy, sz(2), sz(2));
    pctx.fillStyle = '#e0a448';
    pctx.fillRect(cx + dir * k(3), cy, sz(2), sz(2));
    pctx.fillStyle = '#18100c';
    pctx.fillRect(cx + dir * k(1), cy - k(3), sz(1), sz(1));
    return true;
  }

  if (fish.species === 'gingerbreadMan') {
    pctx.fillStyle = fish.primaryColor;
    pctx.fillRect(cx - k(2), cy - k(5), sz(4), sz(3));
    pctx.fillRect(cx - k(4), cy - k(1), sz(8), sz(2));
    pctx.fillRect(cx - k(2), cy - k(2), sz(4), sz(5));
    pctx.fillRect(cx - k(2), cy + k(3), sz(1), sz(2));
    pctx.fillRect(cx + k(1), cy + k(3), sz(1), sz(2));
    pctx.fillStyle = fish.finColor;
    pctx.fillRect(cx - k(1), cy - k(2), sz(2), sz(1));
    pctx.fillStyle = '#ffffff';
    pctx.fillRect(cx - k(1), cy - k(4), sz(1), sz(1));
    pctx.fillRect(cx + k(1), cy - k(4), sz(1), sz(1));
    return true;
  }

  if (fish.species === 'christmasPenguin') {
    pctx.fillStyle = fish.primaryColor;
    pctx.fillRect(cx - k(3), cy - k(2), sz(6), sz(6));
    pctx.fillStyle = fish.secondaryColor;
    pctx.fillRect(cx - k(2), cy, sz(4), sz(3));
    pctx.fillStyle = fish.finColor;
    pctx.fillRect(cx - k(2), cy - k(1), sz(4), sz(1));
    pctx.fillStyle = '#e22a3a';
    pctx.fillRect(cx - k(2), cy - k(5), sz(4), sz(2));
    pctx.fillStyle = '#ffffff';
    pctx.fillRect(cx - k(2), cy - k(3), sz(4), sz(1));
    pctx.fillStyle = '#ff9824';
    pctx.fillRect(cx + dir * k(3), cy - k(1), sz(2), sz(1));
    return true;
  }

  return false;
}
