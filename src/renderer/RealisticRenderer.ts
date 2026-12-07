import type { AquariumEngine } from '../engine/AquariumEngine';
import { rgbString } from '../engine/ambienceSystem';
import { clamp } from '../engine/math';
import type { AquariumRenderer } from './AquariumRenderer';
import { drawRealisticCleaner, drawRealisticFish } from './fishDrawRealistic';
import { OffscreenCaches } from './OffscreenCaches';
import type {
  DecorPiece,
  FloatingPlant,
  RootedPlant,
  SeasonPalette,
} from '../types/aquarium';

/**
 * 사실적 모드 렌더러:
 * 계절 팔레트, 시간대 조명/야간 무드등, 기포기(조개/집), 상단 분수, 비·눈 날씨를
 * 오프스크린 캐시 재사용으로 부드럽게 그린다. (shadowBlur / ctx.filter 0건)
 */
export class RealisticRenderer implements AquariumRenderer {
  public readonly id = 'realistic' as const;
  private readonly caches: OffscreenCaches;

  constructor(lowPowerMode = false) {
    this.caches = new OffscreenCaches(lowPowerMode);
  }

  public rebuildCaches(engine: AquariumEngine): void {
    this.caches.ensureBuilt(
      engine.bounds,
      engine.ambience.palette,
      engine.aquascapeTheme
    );
  }

  public getCacheRebuildCount(): number {
    return this.caches.rebuildCount;
  }

  public dispose(): void {
    this.caches.dispose();
  }

  public render(
    ctx: CanvasRenderingContext2D,
    engine: AquariumEngine,
    time: number
  ): void {
    const bounds = engine.bounds;
    const palette = engine.ambience.palette;
    const theme = engine.aquascapeTheme;
    const visuals = engine.ambience.visuals;
    const shift = engine.getPixelShift();

    this.caches.ensureBuilt(bounds, palette, theme);

    const w = bounds.width;
    const h = bounds.height;

    ctx.save();
    ctx.setTransform(bounds.dpr, 0, 0, bounds.dpr, 0, 0);

    // 1. 캐시된 수중 배경
    ctx.drawImage(this.caches.backdropCanvas, 0, 0, w, h);

    // 2. 상단 공기층 (시간대 조명에 따라 부드럽게 색온도 변화 + 픽셀 시프트)
    this.drawAirGap(ctx, engine, shift.y);

    // 3. 야간 무드등 달빛 기둥
    if (visuals.moonAlpha > 0.02) {
      this.drawMoonlight(ctx, engine);
    }

    // 4. 은은하게 일렁이는 캐시된 빛줄기 (God rays)
    const rayAlpha = visuals.rayAlpha * (0.94 + Math.sin(time * 0.4) * 0.06);
    if (rayAlpha > 0.02) {
      const rayShiftX = Math.sin(time * 0.25) * 14;
      ctx.save();
      ctx.globalAlpha = rayAlpha;
      ctx.drawImage(this.caches.godRaysCanvas, rayShiftX, 0, w, h);
      ctx.restore();
    }

    // 5. 타일링된 물빛 카우스틱스
    this.drawCaustics(ctx, engine, time, visuals.causticsAlpha);

    // 6. 수중 비 흔적 (물빛 아래로 부드럽게 퍼지는 빗물 잔상)
    this.drawRainTrails(ctx, engine);

    // 7. 원경 테마 레이어 (픽셀 시프트)
    if (theme !== 'classic') {
      ctx.drawImage(this.caches.scapeBackCanvas, shift.x, shift.y, w, h);
    }

    // 8. 후경 바닥 수초 (계절 팔레트 및 테마 반영)
    for (const plant of engine.plants.rootedPlants) {
      if (plant.layer === 'back') {
        this.drawRootedPlant(ctx, plant, engine, palette, shift.x, shift.y);
      }
    }

    // 9. 중경 테마 하드스케이프·산호·수초 언덕 레이어
    if (theme !== 'classic') {
      ctx.drawImage(this.caches.scapeMidCanvas, shift.x, shift.y, w, h);
    }

    // 10. 유목 및 강돌/라이브락 장식 (시각 숨김 앵커 제외, 픽셀 시프트)
    for (const piece of engine.decor) {
      if (!piece.hiddenVisual) {
        this.drawDecor(ctx, piece, shift.x, shift.y);
      }
    }

    // 11. 캐시된 모래/자갈/소일 바닥 (픽셀 시프트)
    ctx.drawImage(
      this.caches.substrateCanvas,
      -4 + shift.x,
      this.caches.substrateOffsetY + shift.y,
      w + 8,
      this.caches.substrateHeight
    );

    // 12. 전경 테마 레이어 (카펫 수초, 불가사리, 소라 등)
    if (theme !== 'classic') {
      ctx.drawImage(this.caches.scapeForeCanvas, shift.x, shift.y, w, h);
    }

    // 13. 기포기 장식 (미니어처 조개 / 미니어처 집, 픽셀 시프트)
    this.drawAirPump(ctx, engine, shift.x, shift.y);

    // 14. 전경 바닥 수초 및 말미잘
    for (const plant of engine.plants.rootedPlants) {
      if (plant.layer === 'front') {
        this.drawRootedPlant(ctx, plant, engine, palette, shift.x, shift.y);
      }
    }

    // 12. 야간/노을 배경 휘도 저감 베일 (생물 전단계 배경 차분화)
    if (visuals.luminanceDimAlpha > 0.01) {
      ctx.fillStyle = `rgba(3, 10, 18, ${visuals.luminanceDimAlpha * 0.72})`;
      ctx.fillRect(0, bounds.waterSurfaceY, w, h - bounds.waterSurfaceY);
    }

    // 13. 바닥/수초/장식 구역 청소 생물
    for (const cleaner of engine.cleaners.cleaners) {
      if (cleaner.zone !== 'glass') {
        drawRealisticCleaner(ctx, cleaner);
      }
    }

    // 14. 관상어 4종
    for (const fish of engine.fish.fishes) {
      drawRealisticFish(ctx, fish, time);
    }

    // 15. 유리벽 구역 청소 생물
    for (const cleaner of engine.cleaners.cleaners) {
      if (cleaner.zone === 'glass') {
        drawRealisticCleaner(ctx, cleaner);
      }
    }

    // 16. 야간 무드등 생물 실루엣 베일 (눈부심 없이 은은한 실루엣만 유지)
    if (visuals.creatureVeilAlpha > 0.01) {
      ctx.fillStyle = `rgba(4, 15, 28, ${visuals.creatureVeilAlpha})`;
      ctx.fillRect(0, bounds.waterSurfaceY, w, h - bounds.waterSurfaceY);
    }

    // 17. 먹이 (알갱이 / 벽면 태블릿)
    this.drawFood(ctx, engine);

    // 18. 상승 기포 (야간 무드등에서도 은은한 달빛 반사 유지)
    this.drawBubbles(ctx, engine, visuals.nightFactor);

    // 19. 눈송이 (스노우볼 스타일: 가라앉고 바닥/수초에 잠시 머문 뒤 녹아 사라짐)
    this.drawSnowflakes(ctx, engine, visuals.nightFactor);

    // 20. 부상 수초 (수면 위 잎 + 수면 아래 뿌리)
    for (const fp of engine.plants.floatingPlants) {
      this.drawFloatingPlant(ctx, fp, time, palette, visuals.nightFactor);
    }

    // 21. 상단 소형 분수 (노즐 픽셀 시프트 + 공기층 포물선 물줄기)
    this.drawFountain(ctx, engine, shift.x, shift.y);

    // 22. 공기층 내 빗줄기
    this.drawRainDrops(ctx, engine);

    // 23. 수면선 및 메니스커스 반사광 (픽셀 시프트)
    this.drawWaterSurface(ctx, engine, time, shift.y);

    // 24. 유리 두드리기 동심원 파문
    this.drawRipples(ctx, engine);

    // 25. 시간대 색온도 틴트 및 야간 최종 휘도 정돈
    if (visuals.tintAlpha > 0.005) {
      ctx.fillStyle = rgbString(visuals.tintRgb, visuals.tintAlpha);
      ctx.fillRect(0, 0, w, h);
    }

    // 25-1. 야간 네온 테트라 형광 발광 (야간 모드 + 옵션 켜짐 시)
    this.drawNightNeonTetraGlow(ctx, engine, time, visuals.nightFactor);

    // 26. 은은한 수조 유리 가장자리 비네팅
    this.drawTankFrame(ctx, w, h);

    ctx.restore();
  }

  private drawNightNeonTetraGlow(
    ctx: CanvasRenderingContext2D,
    engine: AquariumEngine,
    time: number,
    nightFactor: number
  ): void {
    if (!engine.nightNeonGlow) return;
    const glowStrength = clamp((nightFactor - 0.35) / 0.65, 0, 1);
    if (glowStrength <= 0.01) return;

    const cyanSprite = this.caches.neonCyanGlowSprite;
    const redSprite = this.caches.neonRedGlowSprite;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    for (const fish of engine.fish.fishes) {
      if (fish.species !== 'neonTetra' || fish.segments.length < 5 || fish.opacity <= 0.05) {
        continue;
      }

      const shimmer = 0.88 + 0.12 * Math.sin(time * 2.4 + fish.id * 1.3);
      const alpha = clamp(fish.opacity * glowStrength * shimmer, 0, 1);
      const dorsalSign = Math.cos(fish.heading) >= 0 ? -1 : 1;

      const s0 = fish.segments[0];
      const s1 = fish.segments[1];
      const s2 = fish.segments[2];
      const s3 = fish.segments[3];
      const s4 = fish.segments[fish.segments.length - 1];

      if (cyanSprite.width > 0) {
        const cyanSize = fish.length * 1.18;
        ctx.globalAlpha = alpha * 0.62;
        ctx.drawImage(
          cyanSprite,
          s1.x - cyanSize * 0.5,
          s1.y - cyanSize * 0.5,
          cyanSize,
          cyanSize
        );
      }

      if (redSprite.width > 0) {
        const redSize = fish.length * 0.82;
        ctx.globalAlpha = alpha * 0.44;
        ctx.drawImage(
          redSprite,
          s3.x - redSize * 0.5,
          s3.y - redSize * 0.5,
          redSize,
          redSize
        );
      }

      const n0x = -Math.sin(s0.angle) * dorsalSign;
      const n0y = Math.cos(s0.angle) * dorsalSign;
      const n1x = -Math.sin(s1.angle) * dorsalSign;
      const n1y = Math.cos(s1.angle) * dorsalSign;
      const n2x = -Math.sin(s2.angle) * dorsalSign;
      const n2y = Math.cos(s2.angle) * dorsalSign;
      const n3x = -Math.sin(s3.angle) * dorsalSign;
      const n3y = Math.cos(s3.angle) * dorsalSign;
      const n4x = -Math.sin(s4.angle) * dorsalSign;
      const n4y = Math.cos(s4.angle) * dorsalSign;

      const tx0 = Math.cos(s0.angle);
      const ty0 = Math.sin(s0.angle);

      ctx.beginPath();
      ctx.moveTo(s0.x + tx0 * 2.2 + n0x * 0.45, s0.y + ty0 * 2.2 + n0y * 0.45);
      ctx.lineTo(s1.x + n1x * 0.65, s1.y + n1y * 0.65);
      ctx.lineTo(s2.x + n2x * 0.65, s2.y + n2y * 0.65);
      ctx.lineTo(s3.x + n3x * 0.65, s3.y + n3y * 0.65);

      ctx.globalAlpha = alpha;
      ctx.strokeStyle = 'rgba(24, 236, 255, 0.72)';
      ctx.lineWidth = Math.max(3.4, fish.bodyHeight * 0.48);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(214, 255, 255, 0.96)';
      ctx.lineWidth = Math.max(1.5, fish.bodyHeight * 0.2);
      ctx.stroke();

      const redOff = fish.bodyHeight * 0.14;
      ctx.beginPath();
      ctx.moveTo(s2.x - n2x * redOff, s2.y - n2y * redOff);
      ctx.lineTo(s3.x - n3x * redOff, s3.y - n3y * redOff);
      ctx.lineTo(s4.x - n4x * redOff, s4.y - n4y * redOff);
      ctx.strokeStyle = 'rgba(255, 48, 92, 0.82)';
      ctx.lineWidth = Math.max(2.4, fish.bodyHeight * 0.34);
      ctx.stroke();
    }

    ctx.restore();
  }

  private drawAirGap(
    ctx: CanvasRenderingContext2D,
    engine: AquariumEngine,
    shiftY: number
  ): void {
    const { width, waterSurfaceY } = engine.bounds;
    const heights = engine.fluid.surfaceHeights;
    const visuals = engine.ambience.visuals;

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(width, 0);
    for (let i = heights.length - 1; i >= 0; i--) {
      const x = (i / (heights.length - 1)) * width;
      ctx.lineTo(x, waterSurfaceY + heights[i] + shiftY);
    }
    ctx.closePath();

    const airGrad = ctx.createLinearGradient(0, 0, 0, waterSurfaceY + 8);
    airGrad.addColorStop(0, rgbString(visuals.airTopRgb, 1));
    airGrad.addColorStop(1, rgbString(visuals.airBotRgb, 1));
    ctx.fillStyle = airGrad;
    ctx.fill();
    ctx.restore();
  }

  private drawMoonlight(ctx: CanvasRenderingContext2D, engine: AquariumEngine): void {
    const { width, height, waterSurfaceY } = engine.bounds;
    const moonAlpha = engine.ambience.visuals.moonAlpha;
    const moonX = width * 0.56;
    const moonY = Math.max(18, waterSurfaceY * 0.45);

    ctx.save();
    // 공기층 달빛 원반 & 은은한 후광
    ctx.globalAlpha = moonAlpha * 0.72;
    ctx.drawImage(this.caches.moonGlowSprite, moonX - 68, moonY - 68, 136, 136);

    ctx.globalAlpha = moonAlpha * 0.85;
    ctx.fillStyle = '#dceeff';
    ctx.beginPath();
    ctx.arc(moonX, moonY, clamp(waterSurfaceY * 0.16, 7, 14), 0, Math.PI * 2);
    ctx.fill();

    // 수중으로 비치는 고요한 달빛 기둥
    ctx.globalAlpha = moonAlpha * 0.18;
    const beamGrad = ctx.createLinearGradient(moonX, waterSurfaceY, moonX - 40, height * 0.85);
    beamGrad.addColorStop(0, 'rgba(186, 224, 255, 0.85)');
    beamGrad.addColorStop(0.55, 'rgba(130, 184, 232, 0.35)');
    beamGrad.addColorStop(1, 'rgba(70, 120, 175, 0)');
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(moonX - 36, waterSurfaceY);
    ctx.lineTo(moonX + 36, waterSurfaceY);
    ctx.lineTo(moonX + 110, height * 0.86);
    ctx.lineTo(moonX - 150, height * 0.86);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  private drawCaustics(
    ctx: CanvasRenderingContext2D,
    engine: AquariumEngine,
    time: number,
    alpha: number
  ): void {
    if (alpha <= 0.005) return;
    const { width, waterSurfaceY } = engine.bounds;
    const band = this.caches.causticsBandCanvas;
    const tileW = band.width;
    const bandH = this.caches.causticsHeight;
    if (tileW <= 0 || bandH <= 0) return;

    const offsetX = -((time * 16) % tileW);
    const swayY = Math.sin(time * 0.45) * 4;

    ctx.save();
    ctx.beginPath();
    ctx.rect(0, waterSurfaceY, width, bandH + 8);
    ctx.clip();
    ctx.globalAlpha = alpha;

    for (let x = offsetX; x < width; x += tileW) {
      ctx.drawImage(band, x, waterSurfaceY + swayY, tileW, bandH);
    }
    ctx.restore();
  }

  private drawDecor(
    ctx: CanvasRenderingContext2D,
    piece: DecorPiece,
    shiftX: number,
    shiftY: number
  ): void {
    ctx.save();
    ctx.translate(piece.x + shiftX, piece.y + shiftY);

    if (piece.kind === 'driftwood') {
      ctx.rotate(piece.rotation);
      const w = piece.width;
      const h = piece.height;

      const woodGrad = ctx.createLinearGradient(-w * 0.4, -h, w * 0.4, 0);
      woodGrad.addColorStop(0, '#4f3a29');
      woodGrad.addColorStop(0.5, '#3b2b1e');
      woodGrad.addColorStop(1, '#261c14');
      ctx.fillStyle = woodGrad;

      ctx.beginPath();
      ctx.moveTo(-w * 0.46, 6);
      ctx.quadraticCurveTo(-w * 0.28, -h * 0.48, w * 0.08, -h * 0.78);
      ctx.quadraticCurveTo(w * 0.24, -h * 0.92, w * 0.4, -h * 0.84);
      ctx.quadraticCurveTo(w * 0.22, -h * 0.55, w * 0.05, -h * 0.34);
      ctx.quadraticCurveTo(w * 0.26, -h * 0.3, w * 0.44, -h * 0.14);
      ctx.quadraticCurveTo(w * 0.25, -h * 0.05, w * 0.1, 8);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(-w * 0.2, -h * 0.25);
      ctx.quadraticCurveTo(-w * 0.38, -h * 0.65, -w * 0.48, -h * 0.78);
      ctx.quadraticCurveTo(-w * 0.32, -h * 0.54, -w * 0.06, -h * 0.24);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = 'rgba(134, 108, 78, 0.24)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-w * 0.34, -4);
      ctx.quadraticCurveTo(-w * 0.14, -h * 0.4, w * 0.26, -h * 0.74);
      ctx.stroke();

      ctx.fillStyle = 'rgba(54, 104, 66, 0.46)';
      ctx.beginPath();
      ctx.ellipse(-w * 0.12, -h * 0.34, w * 0.14, h * 0.08, -0.3, 0, Math.PI * 2);
      ctx.ellipse(w * 0.14, -h * 0.58, w * 0.09, h * 0.06, 0.2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.rotate(piece.rotation);
      const rx = piece.width * 0.5;
      const ry = piece.height * 0.5;

      if (piece.style === 'rock') {
        // 각진 화산석/청룡석 + 사선 능선 하이라이트 + 이끼 포인트
        const stoneGrad = ctx.createLinearGradient(-rx * 0.4, -ry * 1.1, rx * 0.5, ry * 0.6);
        stoneGrad.addColorStop(0, '#505c53');
        stoneGrad.addColorStop(0.55, '#313a34');
        stoneGrad.addColorStop(1, '#181e1a');
        ctx.fillStyle = stoneGrad;
        ctx.beginPath();
        ctx.moveTo(-rx * 0.96, ry * 0.45);
        ctx.lineTo(-rx * 0.78, -ry * 0.42);
        ctx.lineTo(-rx * 0.24, -ry * 0.98);
        ctx.lineTo(rx * 0.36, -ry * 0.84);
        ctx.lineTo(rx * 0.88, -ry * 0.28);
        ctx.lineTo(rx * 0.98, ry * 0.48);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = 'rgba(176, 194, 180, 0.16)';
        ctx.beginPath();
        ctx.moveTo(-rx * 0.24, -ry * 0.96);
        ctx.lineTo(rx * 0.3, -ry * 0.82);
        ctx.lineTo(rx * 0.04, -ry * 0.16);
        ctx.lineTo(-rx * 0.42, -ry * 0.35);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = 'rgba(54, 114, 52, 0.68)';
        ctx.beginPath();
        ctx.ellipse(-rx * 0.12, -ry * 0.56, rx * 0.34, ry * 0.2, -0.18, 0, Math.PI * 2);
        ctx.fill();
      } else if (piece.style === 'coral') {
        // 다공성 포러스 라이브락 + 석회조류 보라빛 패치
        const coralRockGrad = ctx.createRadialGradient(-rx * 0.22, -ry * 0.48, rx * 0.1, 0, -ry * 0.18, rx * 1.15);
        coralRockGrad.addColorStop(0, '#696876');
        coralRockGrad.addColorStop(0.55, '#434552');
        coralRockGrad.addColorStop(1, '#232630');
        ctx.fillStyle = coralRockGrad;
        ctx.beginPath();
        ctx.moveTo(-rx * 0.94, ry * 0.42);
        ctx.quadraticCurveTo(-rx * 0.84, -ry * 0.72, -rx * 0.18, -ry * 0.88);
        ctx.quadraticCurveTo(rx * 0.66, -ry * 0.92, rx * 0.95, ry * 0.42);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = 'rgba(154, 88, 150, 0.36)';
        ctx.beginPath();
        ctx.ellipse(-rx * 0.22, -ry * 0.38, rx * 0.32, ry * 0.22, -0.2, 0, Math.PI * 2);
        ctx.ellipse(rx * 0.28, -ry * 0.24, rx * 0.22, ry * 0.16, 0.3, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = 'rgba(10, 14, 22, 0.55)';
        for (const [px, py, pr] of [
          [-0.45, -0.12, 2.0],
          [0.08, -0.42, 1.8],
          [0.42, -0.05, 2.1],
          [-0.12, 0.08, 1.7],
        ]) {
          ctx.beginPath();
          ctx.arc(rx * px, ry * py, pr, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (piece.style === 'wood' || piece.style === 'planted') {
        const stoneGrad = ctx.createRadialGradient(-rx * 0.25, -ry * 0.5, rx * 0.1, 0, -ry * 0.2, rx * 1.15);
        stoneGrad.addColorStop(0, '#545b52');
        stoneGrad.addColorStop(0.55, '#353c34');
        stoneGrad.addColorStop(1, '#1d221d');

        ctx.fillStyle = stoneGrad;
        ctx.beginPath();
        ctx.ellipse(0, -ry * 0.35, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = 'rgba(66, 128, 56, 0.65)';
        ctx.beginPath();
        ctx.ellipse(-rx * 0.1, -ry * 0.68, rx * 0.52, ry * 0.26, -0.08, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const stoneGrad = ctx.createRadialGradient(-rx * 0.25, -ry * 0.5, rx * 0.1, 0, -ry * 0.2, rx * 1.15);
        stoneGrad.addColorStop(0, '#6a7473');
        stoneGrad.addColorStop(0.55, '#475050');
        stoneGrad.addColorStop(1, '#293031');

        ctx.fillStyle = stoneGrad;
        ctx.beginPath();
        ctx.ellipse(0, -ry * 0.35, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = 'rgba(182, 224, 218, 0.12)';
        ctx.beginPath();
        ctx.ellipse(-rx * 0.18, -ry * 0.62, rx * 0.48, ry * 0.22, -0.1, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  private drawAirPump(
    ctx: CanvasRenderingContext2D,
    engine: AquariumEngine,
    shiftX: number,
    shiftY: number
  ): void {
    const pump = engine.airPump.state;
    const houseGlow = Math.max(0.2, engine.ambience.visuals.houseGlowAlpha);

    ctx.save();
    ctx.translate(pump.x + shiftX, pump.y + shiftY);
    const w = pump.width;
    const h = pump.height;

    if (pump.style === 'shell') {
      // 미니어처 조개: 모래 위에 자리한 부채꼴 조개껍데기 + 여닫힘 + 진주
      const openAngle = 0.05 + pump.openAmount * 0.64;

      // 조개 아랫껍질
      const lowerGrad = ctx.createLinearGradient(0, -h * 0.22, 0, 4);
      lowerGrad.addColorStop(0, '#d8c7ba');
      lowerGrad.addColorStop(0.65, '#9d8376');
      lowerGrad.addColorStop(1, '#5d4a42');
      ctx.fillStyle = lowerGrad;
      ctx.beginPath();
      ctx.moveTo(-w * 0.46, -h * 0.1);
      ctx.quadraticCurveTo(0, h * 0.18, w * 0.46, -h * 0.1);
      ctx.quadraticCurveTo(0, -h * 0.24, -w * 0.46, -h * 0.1);
      ctx.closePath();
      ctx.fill();

      // 내부 연분홍 진주층 및 은은한 진주
      if (pump.openAmount > 0.06) {
        ctx.fillStyle = 'rgba(232, 198, 206, 0.55)';
        ctx.beginPath();
        ctx.ellipse(0, -h * 0.13, w * 0.34, h * 0.08, 0, 0, Math.PI * 2);
        ctx.fill();

        const pearlR = clamp(w * 0.085, 4, 7);
        const pearlGrad = ctx.createRadialGradient(-1.5, -h * 0.18 - 1.5, 1, 0, -h * 0.18, pearlR);
        pearlGrad.addColorStop(0, '#ffffff');
        pearlGrad.addColorStop(0.55, '#f0e2ea');
        pearlGrad.addColorStop(1, '#b8a2b2');
        ctx.fillStyle = pearlGrad;
        ctx.beginPath();
        ctx.arc(0, -h * 0.18, pearlR, 0, Math.PI * 2);
        ctx.fill();
      }

      // 힌지를 중심으로 열리는 윗껍질
      ctx.save();
      ctx.translate(-w * 0.38, -h * 0.14);
      ctx.rotate(-openAngle);
      const upperGrad = ctx.createLinearGradient(0, -h * 0.32, w * 0.78, 0);
      upperGrad.addColorStop(0, '#c8b2a4');
      upperGrad.addColorStop(0.55, '#ead8cb');
      upperGrad.addColorStop(1, '#9d8376');
      ctx.fillStyle = upperGrad;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(w * 0.4, -h * 0.42, w * 0.84, 0.04 * h);
      ctx.quadraticCurveTo(w * 0.42, h * 0.06, 0, 0);
      ctx.closePath();
      ctx.fill();

      // 조개 부채꼴 골 홈
      ctx.strokeStyle = 'rgba(116, 88, 76, 0.38)';
      ctx.lineWidth = 1;
      for (let i = 1; i <= 4; i++) {
        const tx = (w * 0.84 * i) / 5;
        ctx.beginPath();
        ctx.moveTo(w * 0.05, 0);
        ctx.quadraticCurveTo(tx * 0.6, -h * 0.24, tx, -h * 0.03);
        ctx.stroke();
      }
      ctx.restore();
    } else {
      // 미니어처 집: 수중 돌집 + 굴뚝 + 따뜻한 창문 불빛
      const houseW = w * 0.82;
      const houseH = h * 0.72;

      // 굴뚝
      ctx.fillStyle = '#6c5a50';
      ctx.fillRect(houseW * 0.14, -houseH * 1.32, houseW * 0.16, houseH * 0.55);
      ctx.fillStyle = '#4e3f37';
      ctx.fillRect(houseW * 0.12, -houseH * 1.36, houseW * 0.2, houseH * 0.09);

      // 벽체
      const wallGrad = ctx.createLinearGradient(-houseW * 0.4, -houseH, houseW * 0.4, 0);
      wallGrad.addColorStop(0, '#9a8e7c');
      wallGrad.addColorStop(1, '#685e50');
      ctx.fillStyle = wallGrad;
      ctx.fillRect(-houseW * 0.42, -houseH * 0.75, houseW * 0.84, houseH * 0.75);

      // 지붕
      const roofGrad = ctx.createLinearGradient(0, -houseH * 1.25, 0, -houseH * 0.7);
      roofGrad.addColorStop(0, '#96543f');
      roofGrad.addColorStop(1, '#613427');
      ctx.fillStyle = roofGrad;
      ctx.beginPath();
      ctx.moveTo(-houseW * 0.52, -houseH * 0.72);
      ctx.lineTo(0, -houseH * 1.22);
      ctx.lineTo(houseW * 0.52, -houseH * 0.72);
      ctx.closePath();
      ctx.fill();

      // 지붕 이끼 포인트
      ctx.fillStyle = 'rgba(72, 126, 78, 0.55)';
      ctx.beginPath();
      ctx.ellipse(-houseW * 0.18, -houseH * 0.92, houseW * 0.14, houseH * 0.07, -0.5, 0, Math.PI * 2);
      ctx.fill();

      // 어두운 돌 문
      ctx.fillStyle = '#2d2520';
      ctx.beginPath();
      ctx.roundRect(-houseW * 0.24, -houseH * 0.42, houseW * 0.2, houseH * 0.42, [6, 6, 0, 0]);
      ctx.fill();

      // 노을/야간 무드등에서 따뜻하게 빛나는 창문
      ctx.save();
      ctx.globalAlpha = houseGlow * 0.45;
      ctx.drawImage(this.caches.glowSprite, houseW * 0.16 - 20, -houseH * 0.44 - 20, 40, 40);
      ctx.restore();

      ctx.fillStyle = `rgba(255, 206, 118, ${0.42 + houseGlow * 0.52})`;
      ctx.beginPath();
      ctx.roundRect(houseW * 0.08, -houseH * 0.52, houseW * 0.18, houseH * 0.22, 3);
      ctx.fill();

      ctx.strokeStyle = '#3b2e26';
      ctx.lineWidth = 1;
      ctx.strokeRect(houseW * 0.08, -houseH * 0.52, houseW * 0.18, houseH * 0.22);
    }

    ctx.restore();
  }

  private drawRootedPlant(
    ctx: CanvasRenderingContext2D,
    plant: RootedPlant,
    engine: AquariumEngine,
    palette: SeasonPalette,
    shiftX: number,
    shiftY: number
  ): void {
    const waterDepth = Math.max(120, engine.bounds.substrateBaseY - engine.bounds.waterSurfaceY);
    const maxHeight = waterDepth * plant.heightRatio;
    const isBack = plant.layer === 'back';

    ctx.save();
    ctx.globalAlpha = isBack ? 0.72 : 0.94;

    for (const blade of plant.blades) {
      const bladeHeight = maxHeight * blade.lengthRatio;
      const segLen = bladeHeight / blade.segmentCount;
      let cx = plant.x + blade.offsetX + shiftX;
      let cy = plant.baseY + shiftY;
      const points: Array<{ x: number; y: number }> = [{ x: cx, y: cy }];

      let accumAngle = 0;

      for (let s = 0; s < blade.segmentCount; s++) {
        accumAngle += blade.angles[s];
        cx += Math.sin(accumAngle) * segLen;
        cy -= Math.cos(accumAngle) * segLen;
        points.push({ x: cx, y: cy });
      }

      if (plant.kind === 'vallisneria') {
        this.drawRibbonLeaf(ctx, points, blade.width, palette.vallisDark, palette.vallisLight);
      } else if (plant.kind === 'sword') {
        this.drawSwordLeaf(ctx, points, blade.width, palette.swordDark, palette.swordLight);
      } else if (plant.kind === 'javaFern') {
        this.drawSwordLeaf(ctx, points, blade.width * 0.9, palette.fernDark, palette.fernLight);
      } else if (plant.kind === 'redRotala') {
        this.drawRotalaStem(
          ctx,
          points,
          blade.width,
          plant.tintColor ?? '#8c3040',
          plant.tintColor ?? '#9e1d52',
          plant.accentColor ?? '#ef498c',
          3
        );
      } else if (plant.kind === 'lotus') {
        this.drawLotusLeaf(
          ctx,
          points,
          blade.width,
          plant.tintColor ?? '#6b2f2a',
          plant.accentColor ?? '#b25b42'
        );
      } else if (plant.kind === 'hairgrass') {
        this.drawRibbonLeaf(ctx, points, blade.width, '#2c6c2c', '#74cf4e');
      } else if (plant.kind === 'anemone') {
        this.drawAnemoneTentacle(
          ctx,
          points,
          blade.width,
          plant.tintColor ?? '#2f7d42',
          plant.accentColor ?? '#9bf056'
        );
      } else {
        this.drawRotalaStem(
          ctx,
          points,
          blade.width,
          palette.rotalaStem,
          palette.rotalaLeaf,
          palette.blossomAccent
        );
      }
    }

    ctx.restore();
  }

  private drawRibbonLeaf(
    ctx: CanvasRenderingContext2D,
    pts: Array<{ x: number; y: number }>,
    baseW: number,
    darkColor: string,
    lightColor: string
  ): void {
    const leftPts: Array<{ x: number; y: number }> = [];
    const rightPts: Array<{ x: number; y: number }> = [];

    for (let i = 0; i < pts.length; i++) {
      const t = i / (pts.length - 1);
      const w = baseW * (1 - t * 0.85) * 0.5;
      const prev = pts[Math.max(0, i - 1)];
      const next = pts[Math.min(pts.length - 1, i + 1)];
      const dx = next.x - prev.x;
      const dy = next.y - prev.y;
      const len = Math.max(0.001, Math.hypot(dx, dy));
      const nx = -dy / len;
      const ny = dx / len;
      leftPts.push({ x: pts[i].x + nx * w, y: pts[i].y + ny * w });
      rightPts.push({ x: pts[i].x - nx * w, y: pts[i].y - ny * w });
    }

    const tip = pts[pts.length - 1];
    const grad = ctx.createLinearGradient(pts[0].x, pts[0].y, tip.x, tip.y);
    grad.addColorStop(0, darkColor);
    grad.addColorStop(1, lightColor);

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(leftPts[0].x, leftPts[0].y);
    for (let i = 1; i < leftPts.length; i++) {
      ctx.lineTo(leftPts[i].x, leftPts[i].y);
    }
    ctx.lineTo(tip.x, tip.y);
    for (let i = rightPts.length - 1; i >= 0; i--) {
      ctx.lineTo(rightPts[i].x, rightPts[i].y);
    }
    ctx.closePath();
    ctx.fill();
  }

  private drawSwordLeaf(
    ctx: CanvasRenderingContext2D,
    pts: Array<{ x: number; y: number }>,
    maxW: number,
    darkColor: string,
    lightColor: string
  ): void {
    const leftPts: Array<{ x: number; y: number }> = [];
    const rightPts: Array<{ x: number; y: number }> = [];

    for (let i = 0; i < pts.length; i++) {
      const t = i / (pts.length - 1);
      const envelope = Math.sin(Math.pow(t, 0.72) * Math.PI);
      const w = Math.max(0.8, maxW * (0.2 + envelope * 0.85) * 0.5);
      const prev = pts[Math.max(0, i - 1)];
      const next = pts[Math.min(pts.length - 1, i + 1)];
      const dx = next.x - prev.x;
      const dy = next.y - prev.y;
      const len = Math.max(0.001, Math.hypot(dx, dy));
      const nx = -dy / len;
      const ny = dx / len;
      leftPts.push({ x: pts[i].x + nx * w, y: pts[i].y + ny * w });
      rightPts.push({ x: pts[i].x - nx * w, y: pts[i].y - ny * w });
    }

    const tip = pts[pts.length - 1];
    const grad = ctx.createLinearGradient(pts[0].x, pts[0].y, tip.x, tip.y);
    grad.addColorStop(0, darkColor);
    grad.addColorStop(1, lightColor);

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(leftPts[0].x, leftPts[0].y);
    for (let i = 1; i < leftPts.length; i++) {
      ctx.lineTo(leftPts[i].x, leftPts[i].y);
    }
    ctx.lineTo(tip.x, tip.y);
    for (let i = rightPts.length - 1; i >= 0; i--) {
      ctx.lineTo(rightPts[i].x, rightPts[i].y);
    }
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(216, 240, 224, 0.16)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) {
      ctx.lineTo(pts[i].x, pts[i].y);
    }
    ctx.stroke();
  }

  private drawRotalaStem(
    ctx: CanvasRenderingContext2D,
    pts: Array<{ x: number; y: number }>,
    leafSize: number,
    stemColor: string,
    leafColor: string,
    blossomAccent: string | null,
    tipStartCount = 2
  ): void {
    ctx.strokeStyle = stemColor;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) {
      ctx.lineTo(pts[i].x, pts[i].y);
    }
    ctx.stroke();

    ctx.fillStyle = leafColor;
    ctx.beginPath();
    let hasBaseLeaves = false;
    for (let i = 1; i < pts.length; i++) {
      const isTipAccent = blossomAccent !== null && i >= pts.length - tipStartCount;
      if (isTipAccent) continue;
      hasBaseLeaves = true;
      const prev = pts[i - 1];
      const cur = pts[i];
      const angle = Math.atan2(cur.y - prev.y, cur.x - prev.x);
      const scale = 1 - (i / pts.length) * 0.3;
      const dist = leafSize * 0.9 * scale;
      const rx = leafSize * 1.15 * scale;
      const ry = leafSize * 0.45 * scale;

      for (const side of [-1, 1]) {
        const leafAngle = angle + side * 0.95;
        const cosA = Math.cos(leafAngle);
        const sinA = Math.sin(leafAngle);
        const lx = cur.x + cosA * dist;
        const ly = cur.y + sinA * dist;
        ctx.moveTo(lx + cosA * rx, ly + sinA * rx);
        ctx.ellipse(lx, ly, rx, ry, leafAngle, 0, Math.PI * 2);
      }
    }
    if (hasBaseLeaves) {
      ctx.fill();
    }

    if (blossomAccent !== null) {
      ctx.fillStyle = blossomAccent;
      ctx.beginPath();
      const startIdx = Math.max(1, pts.length - tipStartCount);
      for (let i = startIdx; i < pts.length; i++) {
        const prev = pts[i - 1];
        const cur = pts[i];
        const angle = Math.atan2(cur.y - prev.y, cur.x - prev.x);
        const scale = 1 - (i / pts.length) * 0.3;
        const dist = leafSize * 0.9 * scale;
        const rx = leafSize * 1.15 * scale;
        const ry = leafSize * 0.45 * scale;

        for (const side of [-1, 1]) {
          const leafAngle = angle + side * 0.95;
          const cosA = Math.cos(leafAngle);
          const sinA = Math.sin(leafAngle);
          const lx = cur.x + cosA * dist;
          const ly = cur.y + sinA * dist;
          ctx.moveTo(lx + cosA * rx, ly + sinA * rx);
          ctx.ellipse(lx, ly, rx, ry, leafAngle, 0, Math.PI * 2);
        }
      }
      ctx.fill();
    }
  }

  private drawLotusLeaf(
    ctx: CanvasRenderingContext2D,
    pts: Array<{ x: number; y: number }>,
    leafWidth: number,
    darkColor: string,
    lightColor: string
  ): void {
    ctx.strokeStyle = darkColor;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) {
      ctx.lineTo(pts[i].x, pts[i].y);
    }
    ctx.stroke();

    const tip = pts[pts.length - 1];
    const prev = pts[Math.max(0, pts.length - 2)];
    const stemAngle = Math.atan2(tip.y - prev.y, tip.x - prev.x) + Math.PI * 0.5;
    const rx = leafWidth * 0.74;
    const ry = leafWidth * 0.54;

    ctx.save();
    ctx.translate(tip.x, tip.y);
    ctx.rotate(stemAngle * 0.38);

    const leafGrad = ctx.createRadialGradient(-rx * 0.25, -ry * 0.2, 2, 0, 0, rx * 1.1);
    leafGrad.addColorStop(0, lightColor);
    leafGrad.addColorStop(0.65, darkColor);
    leafGrad.addColorStop(1, '#3d1917');
    ctx.fillStyle = leafGrad;

    // 하트형 노치가 들어간 타이거 로터스 잎
    ctx.beginPath();
    ctx.moveTo(0, ry * 0.45);
    ctx.bezierCurveTo(rx * 0.4, ry * 0.95, rx * 1.05, ry * 0.45, rx * 0.95, -ry * 0.12);
    ctx.bezierCurveTo(rx * 0.85, -ry * 0.78, -rx * 0.85, -ry * 0.78, -rx * 0.95, -ry * 0.12);
    ctx.bezierCurveTo(-rx * 1.05, ry * 0.45, -rx * 0.4, ry * 0.95, 0, ry * 0.45);
    ctx.closePath();
    ctx.fill();

    // 마블 얼룩 무늬 및 잎맥
    ctx.fillStyle = 'rgba(138, 178, 92, 0.36)';
    for (const [mx, my, mr] of [
      [-0.36, -0.18, 0.22],
      [0.28, -0.24, 0.18],
      [0.14, 0.12, 0.16],
    ]) {
      ctx.beginPath();
      ctx.ellipse(rx * mx, ry * my, rx * mr, ry * mr * 0.7, mx, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.strokeStyle = 'rgba(232, 168, 134, 0.24)';
    ctx.lineWidth = 0.85;
    for (const ang of [-2.4, -1.6, -0.8, 0.3]) {
      ctx.beginPath();
      ctx.moveTo(0, ry * 0.18);
      ctx.lineTo(Math.cos(ang) * rx * 0.7, Math.sin(ang) * ry * 0.7);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawAnemoneTentacle(
    ctx: CanvasRenderingContext2D,
    pts: Array<{ x: number; y: number }>,
    baseW: number,
    stemColor: string,
    tipColor: string
  ): void {
    const leftPts: Array<{ x: number; y: number }> = [];
    const rightPts: Array<{ x: number; y: number }> = [];

    for (let i = 0; i < pts.length; i++) {
      const t = i / (pts.length - 1);
      const w = baseW * (0.95 - t * 0.48) * 0.5;
      const prev = pts[Math.max(0, i - 1)];
      const next = pts[Math.min(pts.length - 1, i + 1)];
      const dx = next.x - prev.x;
      const dy = next.y - prev.y;
      const len = Math.max(0.001, Math.hypot(dx, dy));
      const nx = -dy / len;
      const ny = dx / len;
      leftPts.push({ x: pts[i].x + nx * w, y: pts[i].y + ny * w });
      rightPts.push({ x: pts[i].x - nx * w, y: pts[i].y - ny * w });
    }

    const tip = pts[pts.length - 1];
    const grad = ctx.createLinearGradient(pts[0].x, pts[0].y, tip.x, tip.y);
    grad.addColorStop(0, stemColor);
    grad.addColorStop(0.75, tipColor);
    grad.addColorStop(1, tipColor);

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(leftPts[0].x, leftPts[0].y);
    for (let i = 1; i < leftPts.length; i++) {
      ctx.lineTo(leftPts[i].x, leftPts[i].y);
    }
    ctx.lineTo(tip.x, tip.y);
    for (let i = rightPts.length - 1; i >= 0; i--) {
      ctx.lineTo(rightPts[i].x, rightPts[i].y);
    }
    ctx.closePath();
    ctx.fill();

    // 말미잘 끝단 둥근 발광 폴리프 팁 (shadowBlur 미사용)
    const tipR = Math.max(2.1, baseW * 0.56);
    ctx.fillStyle = tipColor;
    ctx.beginPath();
    ctx.arc(tip.x, tip.y, tipR, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.beginPath();
    ctx.arc(tip.x - tipR * 0.25, tip.y - tipR * 0.25, tipR * 0.36, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawFloatingPlant(
    ctx: CanvasRenderingContext2D,
    fp: FloatingPlant,
    time: number,
    palette: SeasonPalette,
    nightFactor: number
  ): void {
    ctx.save();
    ctx.globalAlpha = 1 - nightFactor * 0.42;

    // 수면 아래 드리운 뿌리
    ctx.strokeStyle = palette.floatingRoot;
    ctx.lineWidth = fp.kind === 'frogbit' ? 1.25 : 0.9;

    for (let r = 0; r < fp.rootLengths.length; r++) {
      const len = fp.rootLengths[r];
      const baseAngle = fp.rootAngles[r];
      const offsetX = (r - (fp.rootLengths.length - 1) * 0.5) * 4.5;
      const sx = fp.x + offsetX;
      const sy = fp.y + 1;
      const midX =
        sx + Math.sin(baseAngle + Math.sin(time * 1.2 + fp.phase + r) * 0.14) * len * 0.5;
      const midY = sy + len * 0.52;
      const ex = midX + Math.sin(baseAngle * 1.35) * len * 0.55;
      const ey = sy + len;

      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.quadraticCurveTo(midX, midY, ex, ey);
      ctx.stroke();
    }

    // 수면 위 잎 군락
    ctx.translate(fp.x, fp.y);
    for (let l = 0; l < fp.leafCount; l++) {
      const angle = fp.rotation + (l / fp.leafCount) * Math.PI * 2;
      const dist = fp.kind === 'frogbit' ? fp.radius * 0.45 : fp.radius * 0.38;
      const lx = Math.cos(angle) * dist;
      const ly = Math.sin(angle) * dist * 0.24;
      const lr = fp.kind === 'frogbit' ? fp.radius * 0.44 : fp.radius * 0.36;

      ctx.fillStyle = l % 2 === 0 ? palette.floatingLight : palette.floatingDark;
      ctx.beginPath();
      ctx.ellipse(lx, ly, lr, lr * 0.48, angle * 0.15, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(220, 244, 210, 0.26)';
      ctx.beginPath();
      ctx.ellipse(lx - lr * 0.18, ly - lr * 0.1, lr * 0.45, lr * 0.18, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // 봄 계절 프로그빗 은은한 벚꽃 분홍 꽃봉오리 포인트
    if (palette.blossomAccent && fp.kind === 'frogbit' && fp.id % 2 === 0) {
      ctx.fillStyle = palette.blossomAccent;
      ctx.beginPath();
      ctx.arc(0, -1.5, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  private drawFood(ctx: CanvasRenderingContext2D, engine: AquariumEngine): void {
    for (const p of engine.food.pellets) {
      ctx.save();
      const grad = ctx.createRadialGradient(p.x - 0.8, p.y - 0.8, 0.4, p.x, p.y, p.radius);
      grad.addColorStop(0, '#e8bf74');
      grad.addColorStop(0.65, '#b67838');
      grad.addColorStop(1, '#6f4219');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    for (const w of engine.food.wafers) {
      const radius = Math.max(
        2.5,
        w.maxRadius * (0.28 + 0.72 * Math.sqrt(clamp(w.amount, 0, 1)))
      );
      ctx.save();

      ctx.globalAlpha = 0.28;
      ctx.drawImage(this.caches.glowSprite, w.x - 24, w.y - 24, 48, 48);
      ctx.globalAlpha = 1;

      const grad = ctx.createRadialGradient(
        w.x - radius * 0.25,
        w.y - radius * 0.25,
        1,
        w.x,
        w.y,
        radius
      );
      grad.addColorStop(0, '#d8c58c');
      grad.addColorStop(0.7, '#998249');
      grad.addColorStop(1, '#584b29');

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(w.x, w.y, radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(246, 232, 188, 0.42)';
      ctx.lineWidth = 1;
      ctx.stroke();

      if (w.nibblers > 0) {
        ctx.fillStyle = 'rgba(220, 198, 134, 0.65)';
        for (let i = 0; i < 4; i++) {
          const angle = w.crumbPhase + i * 1.6 + engine.simTime * 2.5;
          const dist = radius + 4 + ((engine.simTime * 16 + i * 5) % 10);
          const cx = w.x + Math.cos(angle) * dist * 0.65;
          const cy = w.y + Math.sin(angle) * dist * 0.55 + ((engine.simTime * 12 + i * 4) % 8);
          ctx.beginPath();
          ctx.arc(cx, cy, 1.1, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.restore();
    }
  }

  private drawBubbles(
    ctx: CanvasRenderingContext2D,
    engine: AquariumEngine,
    nightFactor: number
  ): void {
    const sprites = this.caches.bubbleSprites;
    if (sprites.length === 0) return;

    ctx.save();
    ctx.globalAlpha = 1 - nightFactor * 0.36;
    for (const b of engine.fluid.bubbles) {
      const spriteIdx = b.radius < 2.6 ? 0 : b.radius < 4.0 ? 1 : 2;
      const sprite = sprites[spriteIdx];
      const drawSize = b.radius * 2.4;
      ctx.drawImage(sprite, b.x - drawSize * 0.5, b.y - drawSize * 0.5, drawSize, drawSize);
    }
    ctx.restore();
  }

  private drawFountain(
    ctx: CanvasRenderingContext2D,
    engine: AquariumEngine,
    shiftX: number,
    shiftY: number
  ): void {
    const f = engine.fountain.state;
    const nightDim = 1 - engine.ambience.visuals.nightFactor * 0.45;

    ctx.save();
    ctx.globalAlpha = nightDim;

    // 수면 위 작은 분수 노즐 (정적 요소 픽셀 시프트)
    ctx.fillStyle = '#5f6f73';
    ctx.beginPath();
    ctx.roundRect(f.x + shiftX - 5, f.nozzleY + shiftY - 5, 10, 9, 2);
    ctx.fill();
    ctx.fillStyle = '#8aa1a6';
    ctx.fillRect(f.x + shiftX - 2.5, f.nozzleY + shiftY - 7, 5, 3);

    // 공기층 포물선 물방울 및 물보라
    for (const d of f.droplets) {
      ctx.fillStyle = d.isSplash
        ? `rgba(218, 248, 255, ${d.alpha * 0.85})`
        : `rgba(182, 238, 250, ${d.alpha})`;
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  private drawRainDrops(ctx: CanvasRenderingContext2D, engine: AquariumEngine): void {
    const drops = engine.weather.rainDrops;
    if (drops.length === 0) return;

    ctx.save();
    const dim = 1 - engine.ambience.visuals.nightFactor * 0.35;
    ctx.lineCap = 'round';
    ctx.lineWidth = 1.25;

    for (const d of drops) {
      const norm = Math.hypot(d.vx, d.vy) || 1;
      const dx = (d.vx / norm) * d.length;
      const dy = (d.vy / norm) * d.length;
      ctx.strokeStyle = `rgba(194, 232, 250, ${d.alpha * dim})`;
      ctx.beginPath();
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x - dx, d.y - dy);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawRainTrails(ctx: CanvasRenderingContext2D, engine: AquariumEngine): void {
    const trails = engine.weather.rainTrails;
    if (trails.length === 0) return;

    ctx.save();
    for (const t of trails) {
      ctx.fillStyle = `rgba(180, 234, 246, ${t.alpha * 0.45})`;
      ctx.beginPath();
      ctx.arc(t.x, t.y, t.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawSnowflakes(
    ctx: CanvasRenderingContext2D,
    engine: AquariumEngine,
    nightFactor: number
  ): void {
    const flakes = engine.weather.snowflakes;
    const sprites = this.caches.snowflakeSprites;
    if (flakes.length === 0 || sprites.length === 0) return;

    ctx.save();
    const dim = 1 - nightFactor * 0.34;
    for (const s of flakes) {
      const sprite = sprites[s.variant % sprites.length];
      const drawSize = s.radius * 3.1 * s.scale;
      ctx.globalAlpha = clamp(s.alpha * dim, 0, 1);
      ctx.drawImage(sprite, s.x - drawSize * 0.5, s.y - drawSize * 0.5, drawSize, drawSize);
    }
    ctx.restore();
  }

  private drawWaterSurface(
    ctx: CanvasRenderingContext2D,
    engine: AquariumEngine,
    time: number,
    shiftY: number
  ): void {
    const { width, waterSurfaceY } = engine.bounds;
    const heights = engine.fluid.surfaceHeights;
    const count = heights.length;
    const nightFactor = engine.ambience.visuals.nightFactor;

    ctx.save();
    ctx.beginPath();
    for (let i = 0; i < count; i++) {
      const x = (i / (count - 1)) * width;
      const y = waterSurfaceY + heights[i] + shiftY;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.lineTo(width, waterSurfaceY + 18 + shiftY);
    ctx.lineTo(0, waterSurfaceY + 18 + shiftY);
    ctx.closePath();

    const surfaceGrad = ctx.createLinearGradient(0, waterSurfaceY - 4 + shiftY, 0, waterSurfaceY + 18 + shiftY);
    surfaceGrad.addColorStop(0, `rgba(174, 240, 245, ${0.24 - nightFactor * 0.12})`);
    surfaceGrad.addColorStop(1, 'rgba(30, 118, 140, 0)');
    ctx.fillStyle = surfaceGrad;
    ctx.fill();

    ctx.beginPath();
    for (let i = 0; i < count; i++) {
      const x = (i / (count - 1)) * width;
      const y = waterSurfaceY + heights[i] + shiftY;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = `rgba(202, 246, 250, ${0.46 - nightFactor * 0.22 + Math.sin(time * 1.4) * 0.05})`;
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.restore();
  }

  private drawRipples(ctx: CanvasRenderingContext2D, engine: AquariumEngine): void {
    const dim = 1 - engine.ambience.visuals.nightFactor * 0.4;
    for (const r of engine.fluid.ripples) {
      ctx.save();
      for (let ring = 0; ring < r.rings; ring++) {
        const radius = r.radius - ring * (r.isFoodImpact ? 7 : 15);
        if (radius <= 1) continue;
        const alpha = r.alpha * (1 - ring * 0.3) * dim;
        ctx.strokeStyle = `rgba(202, 246, 250, ${clamp(alpha, 0, 1)})`;
        ctx.lineWidth = Math.max(0.8, 2.0 - ring * 0.45);
        ctx.beginPath();
        ctx.ellipse(
          r.x,
          r.y,
          radius,
          r.isFoodImpact ? radius * 0.36 : radius * 0.92,
          0,
          0,
          Math.PI * 2
        );
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  private drawTankFrame(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    ctx.save();
    const leftEdge = ctx.createLinearGradient(0, 0, 14, 0);
    leftEdge.addColorStop(0, 'rgba(180, 238, 242, 0.08)');
    leftEdge.addColorStop(1, 'rgba(180, 238, 242, 0)');
    ctx.fillStyle = leftEdge;
    ctx.fillRect(0, 0, 14, h);

    const rightEdge = ctx.createLinearGradient(w, 0, w - 14, 0);
    rightEdge.addColorStop(0, 'rgba(180, 238, 242, 0.08)');
    rightEdge.addColorStop(1, 'rgba(180, 238, 242, 0)');
    ctx.fillStyle = rightEdge;
    ctx.fillRect(w - 14, 0, 14, h);
    ctx.restore();
  }
}
