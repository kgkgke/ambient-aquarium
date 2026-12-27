import type { SpineFrame } from './fishDrawRealistic';
import {
  drawDetailedEye,
  getUpNormal,
  traceSymBody,
} from './fishDrawExtra';
import type { FishEntity } from '../types/aquarium';

/**
 * 사실적 모드 추가 관상어 5종(금붕어, 비단잉어, 펄 구라미, 블루 라미레지, 깃대돔) 렌더러.
 * shadowBlur / ctx.filter 없이 척추 프레임과 비례 치수로 그린다.
 */

function drawGoldfish(
  ctx: CanvasRenderingContext2D,
  fish: FishEntity,
  frames: SpineFrame[]
): void {
  const head = frames[0];
  const f1 = frames[1];
  const mid = frames[2];
  const f3 = frames[3];
  const tail = frames[frames.length - 1];
  const upSign = Math.cos(fish.heading) >= 0 ? -1 : 1;
  const L = fish.length;
  const H = fish.bodyHeight;
  const wagTop = Math.sin(fish.swimPhase * 1.15 - 1.4) * H * 0.22;
  const wagBot = Math.sin(fish.swimPhase * 1.15 - 1.9) * H * 0.24;

  // 하늘거리는 이중 베일 꼬리지느러미
  const tailU = getUpNormal(tail, upSign);
  ctx.save();
  ctx.globalAlpha = fish.opacity * 0.76;
  const tailGrad = ctx.createLinearGradient(
    tail.x,
    tail.y,
    tail.x - tail.tx * L * 0.48,
    tail.y - tail.ty * L * 0.48
  );
  tailGrad.addColorStop(0, fish.primaryColor);
  tailGrad.addColorStop(0.55, fish.finColor);
  tailGrad.addColorStop(1, 'rgba(255, 245, 228, 0.35)');
  ctx.fillStyle = tailGrad;

  // 위쪽 꼬리 베일
  ctx.beginPath();
  ctx.moveTo(tail.x + tailU.ux * H * 0.08, tail.y + tailU.uy * H * 0.08);
  ctx.quadraticCurveTo(
    tail.x - tail.tx * L * 0.24 + tailU.ux * (H * 0.64 + wagTop),
    tail.y - tail.ty * L * 0.24 + tailU.uy * (H * 0.64 + wagTop),
    tail.x - tail.tx * L * 0.46 + tailU.ux * (H * 0.46 + wagTop * 1.1),
    tail.y - tail.ty * L * 0.46 + tailU.uy * (H * 0.46 + wagTop * 1.1)
  );
  ctx.quadraticCurveTo(
    tail.x - tail.tx * L * 0.28 + tailU.ux * (H * 0.08 + wagTop * 0.4),
    tail.y - tail.ty * L * 0.28 + tailU.uy * (H * 0.08 + wagTop * 0.4),
    tail.x,
    tail.y
  );
  ctx.closePath();
  ctx.fill();

  // 아래쪽 꼬리 베일
  ctx.beginPath();
  ctx.moveTo(tail.x - tailU.ux * H * 0.06, tail.y - tailU.uy * H * 0.06);
  ctx.quadraticCurveTo(
    tail.x - tail.tx * L * 0.26 - tailU.ux * (H * 0.68 - wagBot),
    tail.y - tail.ty * L * 0.26 - tailU.uy * (H * 0.68 - wagBot),
    tail.x - tail.tx * L * 0.48 - tailU.ux * (H * 0.5 - wagBot * 1.15),
    tail.y - tail.ty * L * 0.48 - tailU.uy * (H * 0.5 - wagBot * 1.15)
  );
  ctx.quadraticCurveTo(
    tail.x - tail.tx * L * 0.28 - tailU.ux * (H * 0.08 - wagBot * 0.4),
    tail.y - tail.ty * L * 0.28 - tailU.uy * (H * 0.08 - wagBot * 0.4),
    tail.x,
    tail.y
  );
  ctx.closePath();
  ctx.fill();

  // 꼬리 결
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
  ctx.lineWidth = Math.max(0.65, H * 0.03);
  for (const offset of [-0.36, -0.18, 0.16, 0.34]) {
    ctx.beginPath();
    ctx.moveTo(tail.x, tail.y);
    ctx.lineTo(
      tail.x - tail.tx * L * 0.42 + tailU.ux * (H * offset + wagTop * 0.4),
      tail.y - tail.ty * L * 0.42 + tailU.uy * (H * offset + wagTop * 0.4)
    );
    ctx.stroke();
  }
  ctx.restore();

  // 높고 둥근 등지느러미 & 작은 뒷지느러미
  const dorsal = [H * 0.24, H * 0.46, H * 0.5, H * 0.36, H * 0.2, H * 0.1];
  const ventral = [H * 0.24, H * 0.52, H * 0.56, H * 0.4, H * 0.22, H * 0.1];
  const f1u = getUpNormal(f1, upSign);
  const f2u = getUpNormal(mid, upSign);
  const f3u = getUpNormal(f3, upSign);

  ctx.save();
  ctx.globalAlpha = fish.opacity * 0.72;
  ctx.fillStyle = fish.finColor;
  ctx.beginPath();
  ctx.moveTo(f1.x + f1u.ux * dorsal[1] * 0.85, f1.y + f1u.uy * dorsal[1] * 0.85);
  ctx.quadraticCurveTo(
    mid.x + f2u.ux * (H * 0.86),
    mid.y + f2u.uy * (H * 0.86),
    f3.x + f3u.ux * (H * 0.64) - f3.tx * L * 0.05,
    f3.y + f3u.uy * (H * 0.64) - f3.ty * L * 0.05
  );
  ctx.lineTo(f3.x + f3u.ux * dorsal[3] * 0.8, f3.y + f3u.uy * dorsal[3] * 0.8);
  ctx.closePath();
  ctx.fill();

  // 둥근 배 아래 지느러미
  ctx.beginPath();
  ctx.moveTo(f3.x - f3u.ux * ventral[3] * 0.85, f3.y - f3u.uy * ventral[3] * 0.85);
  ctx.quadraticCurveTo(
    frames[4].x - getUpNormal(frames[4], upSign).ux * (H * 0.44),
    frames[4].y - getUpNormal(frames[4], upSign).uy * (H * 0.44),
    frames[4].x - getUpNormal(frames[4], upSign).ux * ventral[4] * 0.8,
    frames[4].y - getUpNormal(frames[4], upSign).uy * ventral[4] * 0.8
  );
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // 통통한 금붕어 몸통
  traceSymBody(ctx, frames, dorsal, ventral, upSign);
  const midU = getUpNormal(mid, upSign);
  const bodyGrad = ctx.createRadialGradient(
    mid.x + midU.ux * H * 0.08,
    mid.y + midU.uy * H * 0.08,
    H * 0.06,
    mid.x,
    mid.y,
    L * 0.56
  );
  bodyGrad.addColorStop(0, fish.secondaryColor);
  bodyGrad.addColorStop(0.65, fish.primaryColor);
  bodyGrad.addColorStop(1, '#c44618');
  ctx.fillStyle = bodyGrad;
  ctx.fill();

  // 사라사(홍백) 품종 변형 무늬 + 아가미 윤곽
  ctx.save();
  traceSymBody(ctx, frames, dorsal, ventral, upSign);
  ctx.clip();

  if (fish.variant % 3 === 1) {
    ctx.fillStyle = fish.secondaryColor;
    ctx.beginPath();
    ctx.ellipse(head.x + head.tx * L * 0.03, head.y + midU.uy * H * 0.14, L * 0.16, H * 0.26, fish.heading, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(mid.x + f2u.ux * H * 0.16, mid.y + f2u.uy * H * 0.16, L * 0.22, H * 0.34, fish.heading, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = 'rgba(255, 244, 210, 0.2)';
    ctx.beginPath();
    ctx.ellipse(mid.x - midU.ux * H * 0.2, mid.y - midU.uy * H * 0.2, L * 0.28, H * 0.22, fish.heading, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = 'rgba(130, 44, 16, 0.35)';
  ctx.lineWidth = Math.max(1, H * 0.05);
  ctx.beginPath();
  ctx.arc(f1.x + f1.tx * L * 0.02, f1.y, H * 0.28, Math.PI * 0.62, Math.PI * 1.38);
  ctx.stroke();
  ctx.restore();

  // 가슴지느러미
  ctx.fillStyle = fish.finColor;
  ctx.globalAlpha = fish.opacity * 0.72;
  ctx.beginPath();
  ctx.ellipse(
    f1.x - f1u.ux * H * 0.14,
    f1.y - f1u.uy * H * 0.14,
    L * 0.12,
    H * 0.11,
    fish.heading + Math.sin(fish.swimPhase * 1.9) * 0.25,
    0,
    Math.PI * 2
  );
  ctx.fill();
  ctx.globalAlpha = fish.opacity;

  const hu = getUpNormal(head, upSign);
  drawDetailedEye(
    ctx,
    head.x + head.tx * (L * 0.05) + hu.ux * H * 0.1,
    head.y + head.ty * (L * 0.05) + hu.uy * H * 0.1,
    Math.max(2.1, H * 0.12),
    '#ffe082'
  );
}

function drawKoi(
  ctx: CanvasRenderingContext2D,
  fish: FishEntity,
  frames: SpineFrame[]
): void {
  const head = frames[0];
  const f1 = frames[1];
  const mid = frames[3];
  const f5 = frames[5];
  const tail = frames[frames.length - 1];
  const upSign = Math.cos(fish.heading) >= 0 ? -1 : 1;
  const L = fish.length;
  const H = fish.bodyHeight;
  const wag = Math.sin(fish.swimPhase * 1.25 - 2.0) * H * 0.22;

  const f1u = getUpNormal(f1, upSign);
  const tailU = getUpNormal(tail, upSign);

  // 넓은 날개형 가슴지느러미 (위·아래 양쪽 실루엣 표현)
  ctx.save();
  ctx.globalAlpha = fish.opacity * 0.8;
  ctx.fillStyle = fish.finColor;
  for (const side of [1, -1]) {
    const finFlutter = Math.sin(fish.swimPhase * 1.15 + side * 0.5) * 0.14;
    ctx.save();
    ctx.translate(f1.x - f1u.ux * H * 0.18 * side, f1.y - f1u.uy * H * 0.18 * side);
    ctx.rotate(fish.heading + side * (Math.PI * 0.62 + finFlutter));
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(L * 0.11, -H * 0.26 * side, L * 0.22, -H * 0.12 * side);
    ctx.quadraticCurveTo(L * 0.15, H * 0.22 * side, 0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // 힘찬 두 갈래 꼬리지느러미
  ctx.beginPath();
  ctx.moveTo(tail.x, tail.y);
  ctx.quadraticCurveTo(
    tail.x - tail.tx * L * 0.14 + tailU.ux * (H * 0.72 + wag),
    tail.y - tail.ty * L * 0.14 + tailU.uy * (H * 0.72 + wag),
    tail.x - tail.tx * L * 0.27 + tailU.ux * (H * 0.62 + wag),
    tail.y - tail.ty * L * 0.27 + tailU.uy * (H * 0.62 + wag)
  );
  ctx.quadraticCurveTo(
    tail.x - tail.tx * L * 0.16 + tailU.ux * wag * 0.4,
    tail.y - tail.ty * L * 0.16 + tailU.uy * wag * 0.4,
    tail.x - tail.tx * L * 0.27 - tailU.ux * (H * 0.62 - wag),
    tail.y - tail.ty * L * 0.27 - tailU.uy * (H * 0.62 - wag)
  );
  ctx.quadraticCurveTo(
    tail.x - tail.tx * L * 0.14 - tailU.ux * (H * 0.72 - wag),
    tail.y - tail.ty * L * 0.14 - tailU.uy * (H * 0.72 - wag),
    tail.x,
    tail.y
  );
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // 등지느러미 능선
  const dorsal = [H * 0.26, H * 0.48, H * 0.54, H * 0.48, H * 0.36, H * 0.24, H * 0.14];
  const ventral = [H * 0.24, H * 0.46, H * 0.52, H * 0.46, H * 0.34, H * 0.22, H * 0.13];
  ctx.save();
  ctx.globalAlpha = fish.opacity * 0.72;
  ctx.fillStyle = fish.finColor;
  ctx.beginPath();
  ctx.moveTo(f1.x + f1u.ux * dorsal[1] * 0.85, f1.y + f1u.uy * dorsal[1] * 0.85);
  ctx.quadraticCurveTo(
    mid.x + getUpNormal(mid, upSign).ux * (H * 0.92),
    mid.y + getUpNormal(mid, upSign).uy * (H * 0.92),
    f5.x + getUpNormal(f5, upSign).ux * dorsal[5] * 0.9,
    f5.y + getUpNormal(f5, upSign).uy * dorsal[5] * 0.9
  );
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // 비단잉어 7세그먼트 유선형 몸체
  traceSymBody(ctx, frames, dorsal, ventral, upSign);
  const midU = getUpNormal(mid, upSign);
  const bodyGrad = ctx.createLinearGradient(
    mid.x + midU.ux * H * 0.5,
    mid.y + midU.uy * H * 0.5,
    mid.x - midU.ux * H * 0.5,
    mid.y - midU.uy * H * 0.5
  );
  bodyGrad.addColorStop(0, fish.primaryColor);
  bodyGrad.addColorStop(0.55, fish.primaryColor);
  bodyGrad.addColorStop(1, '#d3dadf');
  ctx.fillStyle = bodyGrad;
  ctx.fill();

  // 품종별 비단잉어 무늬 (코하쿠 홍백 / 대정삼색 / 야마부키 황금)
  ctx.save();
  traceSymBody(ctx, frames, dorsal, ventral, upSign);
  ctx.clip();

  if (fish.variant % 3 !== 2) {
    ctx.fillStyle = fish.secondaryColor;
    ctx.beginPath();
    ctx.ellipse(
      head.x + head.tx * L * 0.04 + getUpNormal(head, upSign).ux * H * 0.08,
      head.y + head.ty * L * 0.04 + getUpNormal(head, upSign).uy * H * 0.08,
      L * 0.11,
      H * 0.25,
      fish.heading,
      0,
      Math.PI * 2
    );
    ctx.fill();

    ctx.beginPath();
    ctx.ellipse(
      frames[2].x + getUpNormal(frames[2], upSign).ux * H * 0.14,
      frames[2].y + getUpNormal(frames[2], upSign).uy * H * 0.14,
      L * 0.16,
      H * 0.34,
      fish.heading + 0.15,
      0,
      Math.PI * 2
    );
    ctx.fill();

    ctx.beginPath();
    ctx.ellipse(
      frames[4].x + getUpNormal(frames[4], upSign).ux * H * 0.12,
      frames[4].y + getUpNormal(frames[4], upSign).uy * H * 0.12,
      L * 0.12,
      H * 0.28,
      fish.heading - 0.12,
      0,
      Math.PI * 2
    );
    ctx.fill();

    if (fish.variant % 3 === 1) {
      // 대정삼색 먹점(Sumi)
      ctx.fillStyle = '#1b222a';
      ctx.beginPath();
      ctx.ellipse(
        f1.x + f1u.ux * H * 0.18,
        f1.y + f1u.uy * H * 0.18,
        L * 0.055,
        H * 0.18,
        fish.heading,
        0,
        Math.PI * 2
      );
      ctx.ellipse(
        mid.x + midU.ux * H * 0.05,
        mid.y + midU.uy * H * 0.05,
        L * 0.05,
        H * 0.16,
        fish.heading,
        0,
        Math.PI * 2
      );
      ctx.ellipse(
        f5.x + getUpNormal(f5, upSign).ux * H * 0.1,
        f5.y + getUpNormal(f5, upSign).uy * H * 0.1,
        L * 0.045,
        H * 0.13,
        fish.heading,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
  } else {
    // 야마부키 황금잉어 등쪽 은은한 비늘 결
    ctx.fillStyle = fish.secondaryColor;
    ctx.globalAlpha = fish.opacity * 0.34;
    ctx.fillRect(mid.x - L * 0.5, mid.y - H * 0.7, L, H * 0.65);
  }
  ctx.restore();

  // 입가 수염(바벨)
  const hu = getUpNormal(head, upSign);
  ctx.strokeStyle = fish.primaryColor;
  ctx.lineWidth = Math.max(0.9, H * 0.055);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(head.x + head.tx * (L * 0.095) - hu.ux * H * 0.06, head.y + head.ty * (L * 0.095) - hu.uy * H * 0.06);
  ctx.lineTo(head.x + head.tx * (L * 0.135) - hu.ux * H * 0.18, head.y + head.ty * (L * 0.135) - hu.uy * H * 0.18);
  ctx.stroke();

  drawDetailedEye(
    ctx,
    head.x + head.tx * (L * 0.035) + hu.ux * H * 0.12,
    head.y + head.ty * (L * 0.035) + hu.uy * H * 0.12,
    Math.max(2.0, H * 0.14),
    '#f6df96'
  );
}

function drawPearlGourami(
  ctx: CanvasRenderingContext2D,
  fish: FishEntity,
  frames: SpineFrame[]
): void {
  const head = frames[0];
  const f1 = frames[1];
  const f2 = frames[2];
  const f3 = frames[3];
  const f4 = frames[4];
  const tail = frames[frames.length - 1];
  const upSign = Math.cos(fish.heading) >= 0 ? -1 : 1;
  const L = fish.length;
  const H = fish.bodyHeight;
  const wag = Math.sin(fish.swimPhase * 1.2) * H * 0.18;

  const f1u = getUpNormal(f1, upSign);
  const f2u = getUpNormal(f2, upSign);
  const f3u = getUpNormal(f3, upSign);
  const f4u = getUpNormal(f4, upSign);
  const tailU = getUpNormal(tail, upSign);

  // 오목한 꼬리지느러미
  ctx.save();
  ctx.globalAlpha = fish.opacity * 0.8;
  ctx.fillStyle = fish.finColor;
  ctx.beginPath();
  ctx.moveTo(tail.x, tail.y);
  ctx.lineTo(tail.x - tail.tx * L * 0.2 + tailU.ux * (H * 0.44 + wag), tail.y - tail.ty * L * 0.2 + tailU.uy * (H * 0.44 + wag));
  ctx.lineTo(tail.x - tail.tx * L * 0.13 + tailU.ux * wag * 0.4, tail.y - tail.ty * L * 0.13 + tailU.uy * wag * 0.4);
  ctx.lineTo(tail.x - tail.tx * L * 0.2 - tailU.ux * (H * 0.44 - wag), tail.y - tail.ty * L * 0.2 - tailU.uy * (H * 0.44 - wag));
  ctx.closePath();
  ctx.fill();

  // 레이스처럼 뻗은 등·뒷지느러미
  const dorsal = [H * 0.24, H * 0.48, H * 0.56, H * 0.48, H * 0.3, H * 0.14];
  const ventral = [H * 0.22, H * 0.5, H * 0.56, H * 0.48, H * 0.3, H * 0.14];

  ctx.fillStyle = fish.primaryColor;
  ctx.beginPath();
  ctx.moveTo(f2.x + f2u.ux * dorsal[2] * 0.85, f2.y + f2u.uy * dorsal[2] * 0.85);
  ctx.quadraticCurveTo(
    f3.x + f3u.ux * (H * 0.96),
    f3.y + f3u.uy * (H * 0.96),
    f4.x + f4u.ux * (H * 0.72) - f4.tx * L * 0.08,
    f4.y + f4u.uy * (H * 0.72) - f4.ty * L * 0.08
  );
  ctx.lineTo(f4.x + f4u.ux * dorsal[4], f4.y + f4u.uy * dorsal[4]);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = fish.secondaryColor;
  ctx.globalAlpha = fish.opacity * 0.72;
  ctx.beginPath();
  ctx.moveTo(f2.x - f2u.ux * ventral[2] * 0.85, f2.y - f2u.uy * ventral[2] * 0.85);
  ctx.quadraticCurveTo(
    f3.x - f3u.ux * (H * 0.85),
    f3.y - f3u.uy * (H * 0.85),
    tail.x - tailU.ux * (H * 0.42),
    tail.y - tailU.uy * (H * 0.42)
  );
  ctx.lineTo(f4.x - f4u.ux * ventral[4], f4.y - f4u.uy * ventral[4]);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // 몸통 (은빛 라벤더 위 + 따뜻한 오렌지 목·배)
  traceSymBody(ctx, frames, dorsal, ventral, upSign);
  const bodyGrad = ctx.createLinearGradient(
    f2.x + f2u.ux * H * 0.55,
    f2.y + f2u.uy * H * 0.55,
    f2.x - f2u.ux * H * 0.55,
    f2.y - f2u.uy * H * 0.55
  );
  bodyGrad.addColorStop(0, fish.primaryColor);
  bodyGrad.addColorStop(0.55, '#a8b7c8');
  bodyGrad.addColorStop(1, fish.secondaryColor);
  ctx.fillStyle = bodyGrad;
  ctx.fill();

  // 진주(펄) 모자이크 점박이 + 검은 중앙 수평선·꼬리점
  ctx.save();
  traceSymBody(ctx, frames, dorsal, ventral, upSign);
  ctx.clip();

  ctx.strokeStyle = 'rgba(24, 34, 46, 0.58)';
  ctx.lineWidth = Math.max(1.2, H * 0.08);
  ctx.setLineDash([L * 0.05, L * 0.03]);
  ctx.beginPath();
  ctx.moveTo(head.x + head.tx * L * 0.04, head.y + head.ty * L * 0.04);
  for (let i = 1; i < frames.length; i++) {
    ctx.lineTo(frames[i].x, frames[i].y);
  }
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = 'rgba(244, 252, 255, 0.78)';
  const spotRadius = Math.max(1.0, H * 0.055);
  for (let i = 1; i <= 4; i++) {
    const sf = frames[i];
    const su = getUpNormal(sf, upSign);
    for (const row of [-0.26, -0.06, 0.16, 0.34]) {
      ctx.beginPath();
      ctx.arc(
        sf.x + su.ux * H * row + ((i + Math.round(row * 10)) % 2) * L * 0.03,
        sf.y + su.uy * H * row,
        spotRadius,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
  }
  ctx.restore();

  // 꼬리 기저 검은 점
  ctx.fillStyle = 'rgba(20, 28, 38, 0.8)';
  ctx.beginPath();
  ctx.arc(tail.x + tail.tx * L * 0.03, tail.y + tail.ty * L * 0.03, Math.max(1.5, H * 0.09), 0, Math.PI * 2);
  ctx.fill();

  // 펄 구라미 특징: 길게 trailing하는 가느다란 배지느러미 더듬이
  const feelerSway = Math.sin(fish.swimPhase * 0.85) * H * 0.25;
  ctx.strokeStyle = fish.secondaryColor;
  ctx.lineWidth = Math.max(1.0, H * 0.06);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(f1.x - f1u.ux * H * 0.42, f1.y - f1u.uy * H * 0.42);
  ctx.quadraticCurveTo(
    f3.x - f3u.ux * (H * 0.82) - f3.tx * L * 0.06,
    f3.y - f3u.uy * (H * 0.82) - f3.ty * L * 0.06 + feelerSway * 0.4,
    tail.x - tailU.ux * (H * 0.65) - tail.tx * L * 0.16,
    tail.y - tailU.uy * (H * 0.65) - tail.ty * L * 0.16 + feelerSway
  );
  ctx.stroke();

  const hu = getUpNormal(head, upSign);
  drawDetailedEye(
    ctx,
    head.x + head.tx * (L * 0.05) + hu.ux * H * 0.09,
    head.y + head.ty * (L * 0.05) + hu.uy * H * 0.09,
    Math.max(1.9, H * 0.12),
    '#ffd082'
  );
}

function drawRamirezi(
  ctx: CanvasRenderingContext2D,
  fish: FishEntity,
  frames: SpineFrame[]
): void {
  const head = frames[0];
  const f1 = frames[1];
  const mid = frames[2];
  const f3 = frames[3];
  const f4 = frames[4];
  const tail = frames[frames.length - 1];
  const upSign = Math.cos(fish.heading) >= 0 ? -1 : 1;
  const L = fish.length;
  const H = fish.bodyHeight;
  const wag = Math.sin(fish.swimPhase * 1.35) * H * 0.18;

  const hu = getUpNormal(head, upSign);
  const f1u = getUpNormal(f1, upSign);
  const f2u = getUpNormal(mid, upSign);
  const f3u = getUpNormal(f3, upSign);
  const f4u = getUpNormal(f4, upSign);
  const tailU = getUpNormal(tail, upSign);

  // 연청색 반투명 꼬리지느러미
  ctx.save();
  ctx.globalAlpha = fish.opacity * 0.8;
  ctx.fillStyle = fish.finColor;
  ctx.beginPath();
  ctx.moveTo(tail.x, tail.y);
  ctx.lineTo(tail.x - tail.tx * L * 0.25 + tailU.ux * (H * 0.42 + wag), tail.y - tail.ty * L * 0.25 + tailU.uy * (H * 0.42 + wag));
  ctx.lineTo(tail.x - tail.tx * L * 0.25 - tailU.ux * (H * 0.42 - wag), tail.y - tail.ty * L * 0.25 - tailU.uy * (H * 0.42 - wag));
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // 치솟은 라미레지 등지느러미 왕관 (앞쪽 검붉은 가시)
  const dorsal = [H * 0.24, H * 0.48, H * 0.52, H * 0.42, H * 0.24, H * 0.12];
  const ventral = [H * 0.22, H * 0.48, H * 0.5, H * 0.4, H * 0.22, H * 0.11];

  ctx.save();
  ctx.globalAlpha = fish.opacity * 0.88;
  ctx.fillStyle = '#e84f48';
  ctx.beginPath();
  ctx.moveTo(f1.x + f1u.ux * dorsal[1] * 0.85, f1.y + f1u.uy * dorsal[1] * 0.85);
  ctx.lineTo(f1.x + f1u.ux * (H * 1.04) - f1.tx * L * 0.04, f1.y + f1u.uy * (H * 1.04) - f1.ty * L * 0.04);
  ctx.lineTo(mid.x + f2u.ux * (H * 0.82), mid.y + f2u.uy * (H * 0.82));
  ctx.lineTo(f4.x + f4u.ux * (H * 0.62) - f4.tx * L * 0.06, f4.y + f4u.uy * (H * 0.62) - f4.ty * L * 0.06);
  ctx.lineTo(f4.x + f4u.ux * dorsal[4], f4.y + f4u.uy * dorsal[4]);
  ctx.closePath();
  ctx.fill();

  // 첫 등가시 검은 엣지
  ctx.strokeStyle = '#181e24';
  ctx.lineWidth = Math.max(1.4, L * 0.045);
  ctx.beginPath();
  ctx.moveTo(f1.x + f1u.ux * dorsal[1] * 0.85, f1.y + f1u.uy * dorsal[1] * 0.85);
  ctx.lineTo(f1.x + f1u.ux * (H * 1.06) - f1.tx * L * 0.04, f1.y + f1u.uy * (H * 1.06) - f1.ty * L * 0.04);
  ctx.stroke();

  // 배 아래 뒷지느러미
  ctx.fillStyle = fish.finColor;
  ctx.beginPath();
  ctx.moveTo(f3.x - f3u.ux * ventral[3] * 0.85, f3.y - f3u.uy * ventral[3] * 0.85);
  ctx.lineTo(f4.x - f4u.ux * (H * 0.56) - f4.tx * L * 0.08, f4.y - f4u.uy * (H * 0.56) - f4.ty * L * 0.08);
  ctx.lineTo(f4.x - f4u.ux * ventral[4], f4.y - f4u.uy * ventral[4]);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // 몸통 골드 + 일렉트릭 블루 그라데이션
  traceSymBody(ctx, frames, dorsal, ventral, upSign);
  const bodyGrad = ctx.createLinearGradient(head.x, head.y, tail.x, tail.y);
  bodyGrad.addColorStop(0, fish.primaryColor);
  bodyGrad.addColorStop(0.55, fish.secondaryColor);
  bodyGrad.addColorStop(1, '#32a8d8');
  ctx.fillStyle = bodyGrad;
  ctx.fill();

  ctx.save();
  traceSymBody(ctx, frames, dorsal, ventral, upSign);
  ctx.clip();

  // 분홍빛 배 + 검은 눈 통과 세로 띠 + 측면 검은 점
  ctx.fillStyle = 'rgba(244, 118, 128, 0.45)';
  ctx.beginPath();
  ctx.ellipse(mid.x - f2u.ux * H * 0.3, mid.y - f2u.uy * H * 0.3, L * 0.2, H * 0.22, fish.heading, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(18, 24, 32, 0.86)';
  ctx.lineWidth = Math.max(1.8, L * 0.055);
  ctx.beginPath();
  ctx.moveTo(head.x + head.tx * L * 0.03 + hu.ux * H * 0.5, head.y + head.ty * L * 0.03 + hu.uy * H * 0.5);
  ctx.lineTo(head.x + head.tx * L * 0.01 - hu.ux * H * 0.4, head.y + head.ty * L * 0.01 - hu.uy * H * 0.4);
  ctx.stroke();

  ctx.fillStyle = '#181e28';
  ctx.beginPath();
  ctx.arc(mid.x + f2u.ux * H * 0.08, mid.y + f2u.uy * H * 0.08, Math.max(2.0, H * 0.16), 0, Math.PI * 2);
  ctx.fill();

  // 형광 블루 스팽글 점박이
  ctx.fillStyle = 'rgba(146, 245, 255, 0.88)';
  const rDot = Math.max(0.9, H * 0.055);
  for (const [dx, dy] of [
    [-0.08, 0.22],
    [0.08, -0.1],
    [0.14, 0.24],
    [0.24, 0.12],
    [0.28, -0.06],
  ] as const) {
    ctx.beginPath();
    ctx.arc(
      mid.x - mid.tx * L * dx + f2u.ux * H * dy,
      mid.y - mid.ty * L * dx + f2u.uy * H * dy,
      rDot,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }
  ctx.restore();

  drawDetailedEye(
    ctx,
    head.x + head.tx * (L * 0.03) + hu.ux * H * 0.08,
    head.y + head.ty * (L * 0.03) + hu.uy * H * 0.08,
    Math.max(2.0, H * 0.15),
    '#ff4838'
  );
}

function drawMoorishIdol(
  ctx: CanvasRenderingContext2D,
  fish: FishEntity,
  frames: SpineFrame[]
): void {
  const head = frames[0];
  const f1 = frames[1];
  const mid = frames[2];
  const f3 = frames[3];
  const f4 = frames[4];
  const tail = frames[frames.length - 1];
  const upSign = Math.cos(fish.heading) >= 0 ? -1 : 1;
  const L = fish.length;
  const H = fish.bodyHeight;
  const wag = Math.sin(fish.swimPhase * 1.2) * H * 0.16;
  const pennantWave = Math.sin(fish.swimPhase * 0.9 - 1.4) * H * 0.18;

  const f1u = getUpNormal(f1, upSign);
  const f2u = getUpNormal(mid, upSign);
  const tailU = getUpNormal(tail, upSign);

  // 검은 낫 모양 꼬리지느러미
  ctx.save();
  ctx.fillStyle = fish.secondaryColor;
  ctx.beginPath();
  ctx.moveTo(tail.x, tail.y);
  ctx.quadraticCurveTo(
    tail.x - tail.tx * L * 0.2 + tailU.ux * (H * 0.38 + wag),
    tail.y - tail.ty * L * 0.2 + tailU.uy * (H * 0.38 + wag),
    tail.x - tail.tx * L * 0.24 + tailU.ux * (H * 0.34 + wag),
    tail.y - tail.ty * L * 0.24 + tailU.uy * (H * 0.34 + wag)
  );
  ctx.lineTo(tail.x - tail.tx * L * 0.13 + tailU.ux * wag * 0.35, tail.y - tail.ty * L * 0.13 + tailU.uy * wag * 0.35);
  ctx.lineTo(
    tail.x - tail.tx * L * 0.24 - tailU.ux * (H * 0.34 - wag),
    tail.y - tail.ty * L * 0.24 - tailU.uy * (H * 0.34 - wag)
  );
  ctx.quadraticCurveTo(
    tail.x - tail.tx * L * 0.2 - tailU.ux * (H * 0.38 - wag),
    tail.y - tail.ty * L * 0.2 - tailU.uy * (H * 0.38 - wag),
    tail.x,
    tail.y
  );
  ctx.closePath();
  ctx.fill();

  // 뒷지느러미 (검은 띠 + 노란 기저)
  const dorsal = [H * 0.11, H * 0.46, H * 0.56, H * 0.44, H * 0.24, H * 0.1];
  const ventral = [H * 0.11, H * 0.44, H * 0.54, H * 0.42, H * 0.22, H * 0.1];

  ctx.fillStyle = fish.secondaryColor;
  ctx.beginPath();
  ctx.moveTo(mid.x - f2u.ux * ventral[2] * 0.85, mid.y - f2u.uy * ventral[2] * 0.85);
  ctx.quadraticCurveTo(
    f3.x - getUpNormal(f3, upSign).ux * (H * 0.78),
    f3.y - getUpNormal(f3, upSign).uy * (H * 0.78),
    f4.x - getUpNormal(f4, upSign).ux * ventral[4],
    f4.y - getUpNormal(f4, upSign).uy * ventral[4]
  );
  ctx.closePath();
  ctx.fill();

  // 깃대돔의 상징: 길게 휘날리는 흰 깃대 등지느러미
  ctx.fillStyle = fish.primaryColor;
  ctx.beginPath();
  ctx.moveTo(f1.x + f1u.ux * dorsal[1] * 0.8, f1.y + f1u.uy * dorsal[1] * 0.8);
  ctx.quadraticCurveTo(
    mid.x + f2u.ux * (H * 1.1) - mid.tx * L * 0.18,
    mid.y + f2u.uy * (H * 1.1) - mid.ty * L * 0.18,
    tail.x - tail.tx * L * 0.52 + tailU.ux * (H * 0.85 + pennantWave),
    tail.y - tail.ty * L * 0.52 + tailU.uy * (H * 0.85 + pennantWave)
  );
  ctx.quadraticCurveTo(
    mid.x + f2u.ux * (H * 0.82) - mid.tx * L * 0.08,
    mid.y + f2u.uy * (H * 0.82) - mid.ty * L * 0.08,
    f3.x + getUpNormal(f3, upSign).ux * dorsal[3] * 0.9,
    f3.y + getUpNormal(f3, upSign).uy * dorsal[3] * 0.9
  );
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // 몸통 베이스 (아이보리 화이트 -> 노란 후면)
  traceSymBody(ctx, frames, dorsal, ventral, upSign);
  const bodyGrad = ctx.createLinearGradient(head.x, head.y, tail.x, tail.y);
  bodyGrad.addColorStop(0, fish.primaryColor);
  bodyGrad.addColorStop(0.55, fish.primaryColor);
  bodyGrad.addColorStop(0.75, fish.finColor);
  bodyGrad.addColorStop(1, '#ecc42c');
  ctx.fillStyle = bodyGrad;
  ctx.fill();

  // 클리핑 내부 주황 코 안장 + 선명한 제트블랙 세로 2줄 띠
  ctx.save();
  traceSymBody(ctx, frames, dorsal, ventral, upSign);
  ctx.clip();

  // 주둥이 위 주황 안장
  ctx.fillStyle = '#ff7426';
  ctx.beginPath();
  ctx.ellipse(
    head.x + head.tx * L * 0.08,
    head.y + head.ty * L * 0.08,
    L * 0.08,
    H * 0.14,
    fish.heading,
    0,
    Math.PI * 2
  );
  ctx.fill();

  // 검은 첫째 띠 (눈~아가미)
  ctx.fillStyle = fish.secondaryColor;
  ctx.beginPath();
  ctx.ellipse(f1.x, f1.y, L * 0.1, H * 0.72, Math.atan2(f1.ty, f1.tx), 0, Math.PI * 2);
  ctx.fill();

  // 검은 둘째 띠 (몸통 후방)
  ctx.beginPath();
  ctx.ellipse(f3.x, f3.y, L * 0.09, H * 0.72, Math.atan2(f3.ty, f3.tx), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 황금 가슴지느러미
  ctx.fillStyle = fish.finColor;
  ctx.globalAlpha = fish.opacity * 0.82;
  ctx.beginPath();
  ctx.ellipse(
    f1.x - f1u.ux * H * 0.12,
    f1.y - f1u.uy * H * 0.12,
    L * 0.11,
    H * 0.09,
    fish.heading + Math.sin(fish.swimPhase * 1.7) * 0.2,
    0,
    Math.PI * 2
  );
  ctx.fill();
  ctx.globalAlpha = fish.opacity;

  const hu = getUpNormal(head, upSign);
  drawDetailedEye(
    ctx,
    head.x - head.tx * (L * 0.02) + hu.ux * H * 0.16,
    head.y - head.ty * (L * 0.02) + hu.uy * H * 0.16,
    Math.max(1.9, H * 0.095),
    '#f6e49e'
  );
}

function drawZebraDanio(
  ctx: CanvasRenderingContext2D,
  fish: FishEntity,
  frames: SpineFrame[]
): void {
  const head = frames[0];
  const f1 = frames[1];
  const mid = frames[2];
  const f3 = frames[3];
  const tail = frames[frames.length - 1];
  const upSign = Math.cos(fish.heading) >= 0 ? -1 : 1;
  const L = fish.length;
  const H = fish.bodyHeight;
  const wag = Math.sin(fish.swimPhase * 1.65 - 1.2) * H * 0.26;

  const hu = getUpNormal(head, upSign);
  const f1u = getUpNormal(f1, upSign);
  const f2u = getUpNormal(mid, upSign);
  const f3u = getUpNormal(f3, upSign);
  const tu = getUpNormal(tail, upSign);

  // 반투명 갈래 꼬리지느러미 + 줄무늬 연장
  ctx.save();
  ctx.globalAlpha = fish.opacity * 0.72;
  ctx.fillStyle = fish.finColor;
  ctx.beginPath();
  ctx.moveTo(tail.x + tu.ux * H * 0.14, tail.y + tu.uy * H * 0.14);
  ctx.lineTo(
    tail.x - tail.tx * L * 0.28 + tu.ux * (H * 0.56 + wag),
    tail.y - tail.ty * L * 0.28 + tu.uy * (H * 0.56 + wag)
  );
  ctx.quadraticCurveTo(
    tail.x - tail.tx * L * 0.14 + tu.ux * wag * 0.35,
    tail.y - tail.ty * L * 0.14 + tu.uy * wag * 0.35,
    tail.x - tail.tx * L * 0.28 - tu.ux * (H * 0.56 - wag),
    tail.y - tail.ty * L * 0.28 - tu.uy * (H * 0.56 - wag)
  );
  ctx.lineTo(tail.x - tu.ux * H * 0.14, tail.y - tu.uy * H * 0.14);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = fish.secondaryColor;
  ctx.lineWidth = Math.max(0.8, H * 0.09);
  for (const offset of [-0.14, 0.14]) {
    ctx.beginPath();
    ctx.moveTo(tail.x + tu.ux * H * offset, tail.y + tu.uy * H * offset);
    ctx.lineTo(
      tail.x - tail.tx * L * 0.22 + tu.ux * (H * offset * 1.45 + wag * 0.6),
      tail.y - tail.ty * L * 0.22 + tu.uy * (H * offset * 1.45 + wag * 0.6)
    );
    ctx.stroke();
  }

  // 등·뒷지느러미
  ctx.fillStyle = fish.finColor;
  ctx.beginPath();
  ctx.moveTo(mid.x + f2u.ux * H * 0.32, mid.y + f2u.uy * H * 0.32);
  ctx.lineTo(
    f3.x + f3u.ux * H * 0.72 - f3.tx * L * 0.06,
    f3.y + f3u.uy * H * 0.72 - f3.ty * L * 0.06
  );
  ctx.lineTo(f3.x + f3u.ux * H * 0.22, f3.y + f3u.uy * H * 0.22);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(mid.x - f2u.ux * H * 0.3, mid.y - f2u.uy * H * 0.3);
  ctx.lineTo(
    f3.x - f3u.ux * H * 0.66 - f3.tx * L * 0.05,
    f3.y - f3u.uy * H * 0.66 - f3.ty * L * 0.05
  );
  ctx.lineTo(f3.x - f3u.ux * H * 0.22, f3.y - f3u.uy * H * 0.22);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // 날렵한 어뢰형 몸통 + 가로 남색 4줄
  const dorsal = [H * 0.24, H * 0.42, H * 0.44, H * 0.34, H * 0.16];
  const ventral = [H * 0.22, H * 0.4, H * 0.42, H * 0.32, H * 0.15];
  traceSymBody(ctx, frames, dorsal, ventral, upSign);
  const bodyGrad = ctx.createLinearGradient(
    mid.x + f2u.ux * H * 0.45,
    mid.y + f2u.uy * H * 0.45,
    mid.x - f2u.ux * H * 0.45,
    mid.y - f2u.uy * H * 0.45
  );
  bodyGrad.addColorStop(0, fish.variant % 2 === 0 ? '#a8b8c4' : '#c8b87c');
  bodyGrad.addColorStop(0.5, fish.primaryColor);
  bodyGrad.addColorStop(1, '#f4f8fc');
  ctx.fillStyle = bodyGrad;
  ctx.fill();

  ctx.save();
  traceSymBody(ctx, frames, dorsal, ventral, upSign);
  ctx.clip();
  ctx.strokeStyle = fish.secondaryColor;
  ctx.lineWidth = Math.max(1.0, H * 0.1);
  ctx.lineCap = 'round';
  for (const frac of [0.22, 0.04, -0.14, -0.3]) {
    ctx.beginPath();
    ctx.moveTo(f1.x + f1.tx * L * 0.12 + f1u.ux * H * frac, f1.y + f1.ty * L * 0.12 + f1u.uy * H * frac);
    ctx.lineTo(mid.x + f2u.ux * H * frac, mid.y + f2u.uy * H * frac);
    ctx.lineTo(f3.x + f3u.ux * H * frac * 0.85, f3.y + f3u.uy * H * frac * 0.85);
    ctx.lineTo(tail.x + tu.ux * H * frac * 0.55, tail.y + tu.uy * H * frac * 0.55);
    ctx.stroke();
  }
  ctx.restore();

  drawDetailedEye(
    ctx,
    head.x + head.tx * (L * 0.03) + hu.ux * H * 0.08,
    head.y + head.ty * (L * 0.03) + hu.uy * H * 0.08,
    Math.max(1.6, H * 0.2),
    '#dce6f0'
  );
}

function drawRedPlaty(
  ctx: CanvasRenderingContext2D,
  fish: FishEntity,
  frames: SpineFrame[]
): void {
  const head = frames[0];
  const f1 = frames[1];
  const mid = frames[2];
  const f3 = frames[3];
  const tail = frames[frames.length - 1];
  const upSign = Math.cos(fish.heading) >= 0 ? -1 : 1;
  const L = fish.length;
  const H = fish.bodyHeight;
  const wag = Math.sin(fish.swimPhase * 1.4 - 1.2) * H * 0.2;

  const hu = getUpNormal(head, upSign);
  const f1u = getUpNormal(f1, upSign);
  const f2u = getUpNormal(mid, upSign);
  const f3u = getUpNormal(f3, upSign);
  const tu = getUpNormal(tail, upSign);

  // 넓고 둥근 부채꼴 꼬리지느러미
  ctx.save();
  ctx.globalAlpha = fish.opacity * 0.86;
  const tailGrad = ctx.createLinearGradient(
    tail.x,
    tail.y,
    tail.x - tail.tx * L * 0.34,
    tail.y - tail.ty * L * 0.34
  );
  tailGrad.addColorStop(0, fish.primaryColor);
  tailGrad.addColorStop(1, fish.finColor);
  ctx.fillStyle = tailGrad;
  ctx.beginPath();
  ctx.moveTo(tail.x + tu.ux * H * 0.16, tail.y + tu.uy * H * 0.16);
  ctx.quadraticCurveTo(
    tail.x - tail.tx * L * 0.32 + tu.ux * (H * 0.56 + wag),
    tail.y - tail.ty * L * 0.32 + tu.uy * (H * 0.56 + wag),
    tail.x - tail.tx * L * 0.36 + tu.ux * wag * 0.6,
    tail.y - tail.ty * L * 0.36 + tu.uy * wag * 0.6
  );
  ctx.quadraticCurveTo(
    tail.x - tail.tx * L * 0.32 - tu.ux * (H * 0.56 - wag),
    tail.y - tail.ty * L * 0.32 - tu.uy * (H * 0.56 - wag),
    tail.x - tu.ux * H * 0.16,
    tail.y - tu.uy * H * 0.16
  );
  ctx.closePath();
  ctx.fill();

  // 높고 동그란 등지느러미 & 작은 배지느러미
  ctx.fillStyle = fish.finColor;
  ctx.beginPath();
  ctx.moveTo(f1.x + f1u.ux * H * 0.38, f1.y + f1u.uy * H * 0.38);
  ctx.quadraticCurveTo(
    mid.x + f2u.ux * H * 0.88 - mid.tx * L * 0.04,
    mid.y + f2u.uy * H * 0.88 - mid.ty * L * 0.04,
    f3.x + f3u.ux * H * 0.34,
    f3.y + f3u.uy * H * 0.34
  );
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(mid.x - f2u.ux * H * 0.36, mid.y - f2u.uy * H * 0.36);
  ctx.lineTo(
    f3.x - f3u.ux * H * 0.64 - f3.tx * L * 0.05,
    f3.y - f3u.uy * H * 0.64 - f3.ty * L * 0.05
  );
  ctx.lineTo(f3.x - f3u.ux * H * 0.26, f3.y - f3u.uy * H * 0.26);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // 통통하고 둥근 플래티 몸통
  const dorsal = [H * 0.26, H * 0.48, H * 0.52, H * 0.38, H * 0.22];
  const ventral = [H * 0.24, H * 0.5, H * 0.56, H * 0.36, H * 0.2];
  traceSymBody(ctx, frames, dorsal, ventral, upSign);
  const bodyGrad = ctx.createLinearGradient(head.x, head.y, tail.x, tail.y);
  if (fish.variant % 3 === 1) {
    // 턱시도/미키 오렌지
    bodyGrad.addColorStop(0, fish.primaryColor);
    bodyGrad.addColorStop(0.58, fish.primaryColor);
    bodyGrad.addColorStop(1, fish.secondaryColor);
  } else {
    bodyGrad.addColorStop(0, fish.secondaryColor);
    bodyGrad.addColorStop(0.45, fish.primaryColor);
    bodyGrad.addColorStop(1, fish.finColor);
  }
  ctx.fillStyle = bodyGrad;
  ctx.fill();

  // 미키 반점 포인트 (variant % 3 === 1)
  if (fish.variant % 3 === 1) {
    ctx.save();
    traceSymBody(ctx, frames, dorsal, ventral, upSign);
    ctx.clip();
    ctx.fillStyle = fish.secondaryColor;
    ctx.beginPath();
    ctx.arc(f3.x - f3.tx * L * 0.06, f3.y - f3.ty * L * 0.06, H * 0.16, 0, Math.PI * 2);
    ctx.arc(f3.x + f3u.ux * H * 0.18, f3.y + f3u.uy * H * 0.18, H * 0.09, 0, Math.PI * 2);
    ctx.arc(f3.x - f3u.ux * H * 0.18, f3.y - f3u.uy * H * 0.18, H * 0.09, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 반투명 가슴지느러미
  const pecWave = Math.sin(fish.swimPhase * 1.9) * 0.28;
  ctx.fillStyle = 'rgba(255, 224, 192, 0.45)';
  ctx.beginPath();
  ctx.ellipse(
    f1.x - f1u.ux * H * 0.12,
    f1.y - f1u.uy * H * 0.12,
    H * 0.18,
    H * 0.1,
    fish.heading + pecWave,
    0,
    Math.PI * 2
  );
  ctx.fill();

  drawDetailedEye(
    ctx,
    head.x + head.tx * (L * 0.02) + hu.ux * H * 0.1,
    head.y + head.ty * (L * 0.02) + hu.uy * H * 0.1,
    Math.max(1.8, H * 0.15),
    '#f6c478'
  );
}

function drawMandarinFish(
  ctx: CanvasRenderingContext2D,
  fish: FishEntity,
  frames: SpineFrame[]
): void {
  const head = frames[0];
  const f1 = frames[1];
  const mid = frames[2];
  const f3 = frames[3];
  const f4 = frames[4];
  const tail = frames[frames.length - 1];
  const upSign = Math.cos(fish.heading) >= 0 ? -1 : 1;
  const L = fish.length;
  const H = fish.bodyHeight;
  const wag = Math.sin(fish.swimPhase * 1.25 - 1.2) * H * 0.18;

  const hu = getUpNormal(head, upSign);
  const f1u = getUpNormal(f1, upSign);
  const f2u = getUpNormal(mid, upSign);
  const f3u = getUpNormal(f3, upSign);
  const f4u = getUpNormal(f4, upSign);
  const tu = getUpNormal(tail, upSign);

  // 청록빛 둥근 꼬리지느러미
  ctx.save();
  ctx.fillStyle = fish.primaryColor;
  ctx.strokeStyle = fish.finColor;
  ctx.lineWidth = Math.max(1.2, H * 0.08);
  ctx.beginPath();
  ctx.moveTo(tail.x + tu.ux * H * 0.14, tail.y + tu.uy * H * 0.14);
  ctx.quadraticCurveTo(
    tail.x - tail.tx * L * 0.3 + tu.ux * (H * 0.56 + wag),
    tail.y - tail.ty * L * 0.3 + tu.uy * (H * 0.56 + wag),
    tail.x - tail.tx * L * 0.34 + tu.ux * wag * 0.5,
    tail.y - tail.ty * L * 0.34 + tu.uy * wag * 0.5
  );
  ctx.quadraticCurveTo(
    tail.x - tail.tx * L * 0.3 - tu.ux * (H * 0.56 - wag),
    tail.y - tail.ty * L * 0.3 - tu.uy * (H * 0.56 - wag),
    tail.x - tu.ux * H * 0.14,
    tail.y - tu.uy * H * 0.14
  );
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 만다린 특유의 뾰족한 1등지느러미 가시 + 유선형 2등지느러미·뒷지느러미
  ctx.fillStyle = fish.secondaryColor;
  ctx.beginPath();
  ctx.moveTo(f1.x + f1u.ux * H * 0.34, f1.y + f1u.uy * H * 0.34);
  ctx.quadraticCurveTo(
    f1.x + f1u.ux * H * 1.15 - f1.tx * L * 0.1,
    f1.y + f1u.uy * H * 1.15 - f1.ty * L * 0.1,
    mid.x + f2u.ux * H * 1.24 - mid.tx * L * 0.18,
    mid.y + f2u.uy * H * 1.24 - mid.ty * L * 0.18
  );
  ctx.quadraticCurveTo(
    mid.x + f2u.ux * H * 0.55 - mid.tx * L * 0.04,
    mid.y + f2u.uy * H * 0.55 - mid.ty * L * 0.04,
    mid.x + f2u.ux * H * 0.36,
    mid.y + f2u.uy * H * 0.36
  );
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = fish.finColor;
  ctx.globalAlpha = fish.opacity * 0.85;
  ctx.beginPath();
  ctx.moveTo(mid.x + f2u.ux * H * 0.34, mid.y + f2u.uy * H * 0.34);
  ctx.quadraticCurveTo(
    f3.x + f3u.ux * H * 0.82,
    f3.y + f3u.uy * H * 0.82,
    f4.x + f4u.ux * H * 0.44 - f4.tx * L * 0.06,
    f4.y + f4u.uy * H * 0.44 - f4.ty * L * 0.06
  );
  ctx.lineTo(f4.x + f4u.ux * H * 0.18, f4.y + f4u.uy * H * 0.18);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(mid.x - f2u.ux * H * 0.3, mid.y - f2u.uy * H * 0.3);
  ctx.quadraticCurveTo(
    f3.x - f3u.ux * H * 0.66,
    f3.y - f3u.uy * H * 0.66,
    f4.x - f4u.ux * H * 0.36 - f4.tx * L * 0.06,
    f4.y - f4u.uy * H * 0.36 - f4.ty * L * 0.06
  );
  ctx.lineTo(f4.x - f4u.ux * H * 0.16, f4.y - f4u.uy * H * 0.16);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // 사이키델릭 만다린 몸통 + 파란/주황 미로 패턴
  const dorsal = [H * 0.26, H * 0.44, H * 0.42, H * 0.34, H * 0.24, H * 0.14];
  const ventral = [H * 0.24, H * 0.42, H * 0.4, H * 0.32, H * 0.22, H * 0.14];
  traceSymBody(ctx, frames, dorsal, ventral, upSign);
  const bodyGrad = ctx.createLinearGradient(head.x, head.y, tail.x, tail.y);
  bodyGrad.addColorStop(0, fish.secondaryColor);
  bodyGrad.addColorStop(0.42, fish.primaryColor);
  bodyGrad.addColorStop(1, '#123892');
  ctx.fillStyle = bodyGrad;
  ctx.fill();

  ctx.save();
  traceSymBody(ctx, frames, dorsal, ventral, upSign);
  ctx.clip();
  ctx.strokeStyle = fish.secondaryColor;
  ctx.lineWidth = Math.max(2.0, H * 0.18);
  ctx.lineCap = 'round';
  for (let i = 1; i < frames.length - 1; i++) {
    const f = frames[i];
    const u = getUpNormal(f, upSign);
    ctx.beginPath();
    ctx.moveTo(f.x + u.ux * H * 0.54, f.y + u.uy * H * 0.54);
    ctx.quadraticCurveTo(
      f.x + f.tx * L * 0.06,
      f.y + f.ty * L * 0.06,
      f.x - u.ux * H * 0.52,
      f.y - u.uy * H * 0.52
    );
    ctx.stroke();
  }
  ctx.strokeStyle = fish.finColor;
  ctx.lineWidth = Math.max(1.0, H * 0.065);
  ctx.beginPath();
  ctx.moveTo(head.x + hu.ux * H * 0.06, head.y + hu.uy * H * 0.06);
  ctx.quadraticCurveTo(mid.x - f2u.ux * H * 0.06, mid.y - f2u.uy * H * 0.06, tail.x, tail.y);
  ctx.stroke();
  ctx.restore();

  // 넓게 부채질하는 가슴지느러미
  const fanWave = Math.sin(fish.swimPhase * 2.2) * 0.34;
  ctx.save();
  ctx.globalAlpha = fish.opacity * 0.72;
  ctx.fillStyle = fish.finColor;
  ctx.beginPath();
  ctx.ellipse(
    f1.x - f1u.ux * H * 0.18,
    f1.y - f1u.uy * H * 0.18,
    H * 0.28,
    H * 0.16,
    fish.heading + 0.4 + fanWave,
    0,
    Math.PI * 2
  );
  ctx.fill();
  ctx.restore();

  drawDetailedEye(
    ctx,
    head.x + head.tx * (L * 0.04) + hu.ux * H * 0.18,
    head.y + head.ty * (L * 0.04) + hu.uy * H * 0.18,
    Math.max(2.0, H * 0.18),
    '#ff9a32'
  );
}

export function drawNewRealisticFish(
  ctx: CanvasRenderingContext2D,
  fish: FishEntity,
  frames: SpineFrame[]
): void {
  switch (fish.species) {
    case 'zebraDanio':
      drawZebraDanio(ctx, fish, frames);
      break;
    case 'redPlaty':
      drawRedPlaty(ctx, fish, frames);
      break;
    case 'mandarinFish':
      drawMandarinFish(ctx, fish, frames);
      break;
    case 'goldfish':
      drawGoldfish(ctx, fish, frames);
      break;
    case 'koi':
      drawKoi(ctx, fish, frames);
      break;
    case 'pearlGourami':
      drawPearlGourami(ctx, fish, frames);
      break;
    case 'ramirezi':
      drawRamirezi(ctx, fish, frames);
      break;
    case 'moorishIdol':
      drawMoorishIdol(ctx, fish, frames);
      break;
    default:
      break;
  }
}
