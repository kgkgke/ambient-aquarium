import type { AquariumEngine } from '../engine/AquariumEngine';
import { clamp } from '../engine/math';
import type { AquariumRenderer } from './AquariumRenderer';
import { drawRealisticCleaner, drawRealisticFish } from './fishDrawRealistic';
import { OffscreenCaches } from './OffscreenCaches';
import type { DecorPiece, FloatingPlant, RootedPlant } from '../types/aquarium';

/**
 * 1차 사실적 렌더러:
 * 오프스크린 캐시(배경, 빛줄기, 카우스틱스, 모래 바닥, 기포 스프라이트)를 재사용하며
 * shadowBlur / ctx.filter 없이 깊이감 있는 수중 풍경을 그린다.
 */
export class RealisticRenderer implements AquariumRenderer {
  public readonly id = 'realistic' as const;
  private readonly caches = new OffscreenCaches();

  public rebuildCaches(engine: AquariumEngine): void {
    this.caches.ensureBuilt(engine.bounds);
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
    this.caches.ensureBuilt(bounds);

    const w = bounds.width;
    const h = bounds.height;

    ctx.save();
    ctx.setTransform(bounds.dpr, 0, 0, bounds.dpr, 0, 0);

    // 1. 캐시된 수중 & 공기층 배경
    ctx.drawImage(this.caches.backdropCanvas, 0, 0, w, h);

    // 2. 은은하게 일렁이는 캐시된 빛줄기 (God rays)
    const rayShiftX = Math.sin(time * 0.25) * 14;
    ctx.save();
    ctx.globalAlpha = 0.85 + Math.sin(time * 0.4) * 0.08;
    ctx.drawImage(this.caches.godRaysCanvas, rayShiftX, 0, w, h);
    ctx.restore();

    // 3. 타일링된 물빛 카우스틱스 (수면 아래 상~중층)
    this.drawCaustics(ctx, engine, time);

    // 4. 후경 바닥 수초
    for (const plant of engine.plants.rootedPlants) {
      if (plant.layer === 'back') {
        this.drawRootedPlant(ctx, plant, engine);
      }
    }

    // 5. 유목 및 강돌 장식
    for (const piece of engine.decor) {
      this.drawDecor(ctx, piece);
    }

    // 6. 캐시된 모래/자갈 바닥 (수초 뿌리와 장식 하단을 자연스럽게 감쌈)
    ctx.drawImage(
      this.caches.substrateCanvas,
      0,
      this.caches.substrateOffsetY,
      w,
      this.caches.substrateHeight
    );

    // 7. 전경 바닥 수초
    for (const plant of engine.plants.rootedPlants) {
      if (plant.layer === 'front') {
        this.drawRootedPlant(ctx, plant, engine);
      }
    }

    // 8. 바닥/수초/장식 구역 청소 생물
    for (const cleaner of engine.cleaners.cleaners) {
      if (cleaner.zone !== 'glass') {
        drawRealisticCleaner(ctx, cleaner);
      }
    }

    // 9. 관상어 4종
    for (const fish of engine.fish.fishes) {
      drawRealisticFish(ctx, fish, time);
    }

    // 10. 유리벽 구역 청소 생물 (플레코, 달팽이)
    for (const cleaner of engine.cleaners.cleaners) {
      if (cleaner.zone === 'glass') {
        drawRealisticCleaner(ctx, cleaner);
      }
    }

    // 11. 먹이 (알갱이 먹이 & 벽면 태블릿 먹이)
    this.drawFood(ctx, engine);

    // 12. 상승 기포 (캐시된 기포 스프라이트 재사용)
    this.drawBubbles(ctx, engine);

    // 13. 부상 수초 (수면선 위 잎 + 수면 아래 뿌리)
    for (const fp of engine.plants.floatingPlants) {
      this.drawFloatingPlant(ctx, fp, time);
    }

    // 14. 수면선 및 메니스커스 반사광
    this.drawWaterSurface(ctx, engine, time);

    // 15. 유리 두드리기 동심원 파문
    this.drawRipples(ctx, engine);

    // 16. 은은한 수조 전면 유리 가장자리 비네팅
    this.drawTankFrame(ctx, w, h);

    ctx.restore();
  }

  private drawCaustics(
    ctx: CanvasRenderingContext2D,
    engine: AquariumEngine,
    time: number
  ): void {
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
    ctx.globalAlpha = 0.17;

    for (let x = offsetX; x < width; x += tileW) {
      ctx.drawImage(band, x, waterSurfaceY + swayY, tileW, bandH);
    }
    ctx.restore();
  }

  private drawDecor(ctx: CanvasRenderingContext2D, piece: DecorPiece): void {
    ctx.save();
    ctx.translate(piece.x, piece.y);

    if (piece.kind === 'driftwood') {
      ctx.rotate(piece.rotation);
      const w = piece.width;
      const h = piece.height;

      // 주 유목 가지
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

      // 보조 곁가지
      ctx.beginPath();
      ctx.moveTo(-w * 0.2, -h * 0.25);
      ctx.quadraticCurveTo(-w * 0.38, -h * 0.65, -w * 0.48, -h * 0.78);
      ctx.quadraticCurveTo(-w * 0.32, -h * 0.54, -w * 0.06, -h * 0.24);
      ctx.closePath();
      ctx.fill();

      // 나무결 하이라이트
      ctx.strokeStyle = 'rgba(134, 108, 78, 0.24)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-w * 0.34, -4);
      ctx.quadraticCurveTo(-w * 0.14, -h * 0.4, w * 0.26, -h * 0.74);
      ctx.stroke();

      // 은은한 이끼 포인트
      ctx.fillStyle = 'rgba(54, 104, 66, 0.46)';
      ctx.beginPath();
      ctx.ellipse(-w * 0.12, -h * 0.34, w * 0.14, h * 0.08, -0.3, 0, Math.PI * 2);
      ctx.ellipse(w * 0.14, -h * 0.58, w * 0.09, h * 0.06, 0.2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.rotate(piece.rotation);
      const rx = piece.width * 0.5;
      const ry = piece.height * 0.5;

      const stoneGrad = ctx.createRadialGradient(-rx * 0.25, -ry * 0.5, rx * 0.1, 0, -ry * 0.2, rx * 1.15);
      stoneGrad.addColorStop(0, '#6a7473');
      stoneGrad.addColorStop(0.55, '#475050');
      stoneGrad.addColorStop(1, '#293031');

      ctx.fillStyle = stoneGrad;
      ctx.beginPath();
      ctx.ellipse(0, -ry * 0.35, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();

      // 상단 물빛 하이라이트
      ctx.fillStyle = 'rgba(182, 224, 218, 0.12)';
      ctx.beginPath();
      ctx.ellipse(-rx * 0.18, -ry * 0.62, rx * 0.48, ry * 0.22, -0.1, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  private drawRootedPlant(
    ctx: CanvasRenderingContext2D,
    plant: RootedPlant,
    engine: AquariumEngine
  ): void {
    const waterDepth = Math.max(120, engine.bounds.substrateBaseY - engine.bounds.waterSurfaceY);
    const maxHeight = waterDepth * plant.heightRatio;
    const isBack = plant.layer === 'back';

    ctx.save();
    ctx.globalAlpha = isBack ? 0.72 : 0.94;

    for (const blade of plant.blades) {
      const bladeHeight = maxHeight * blade.lengthRatio;
      const segLen = bladeHeight / blade.segmentCount;
      const points: Array<{ x: number; y: number }> = [
        { x: plant.x + blade.offsetX, y: plant.baseY },
      ];

      let cx = plant.x + blade.offsetX;
      let cy = plant.baseY;
      let accumAngle = 0;

      for (let s = 0; s < blade.segmentCount; s++) {
        accumAngle += blade.angles[s];
        cx += Math.sin(accumAngle) * segLen;
        cy -= Math.cos(accumAngle) * segLen;
        points.push({ x: cx, y: cy });
      }

      if (plant.kind === 'vallisneria') {
        this.drawRibbonLeaf(ctx, points, blade.width, isBack ? '#20594b' : '#318468', '#56b587');
      } else if (plant.kind === 'sword') {
        this.drawSwordLeaf(ctx, points, blade.width, isBack ? '#215f44' : '#348c5d', '#62bd7d');
      } else if (plant.kind === 'javaFern') {
        this.drawSwordLeaf(ctx, points, blade.width * 0.9, '#235e46', '#4ba371');
      } else {
        this.drawRotalaStem(ctx, points, blade.width, isBack ? '#2d684f' : '#43966b', '#6dc589');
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
      // 아마존 소드 특유의 가운데가 넓고 끝이 뾰족한 잎 형태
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

    // 중앙 잎맥 하이라이트
    ctx.strokeStyle = 'rgba(182, 236, 190, 0.2)';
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
    leafColor: string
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
    for (let i = 1; i < pts.length; i++) {
      const prev = pts[i - 1];
      const cur = pts[i];
      const angle = Math.atan2(cur.y - prev.y, cur.x - prev.x);
      const scale = 1 - (i / pts.length) * 0.3;

      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(cur.x, cur.y);
        ctx.rotate(angle + side * 0.95);
        ctx.beginPath();
        ctx.ellipse(leafSize * 0.9 * scale, 0, leafSize * 1.15 * scale, leafSize * 0.45 * scale, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  private drawFloatingPlant(
    ctx: CanvasRenderingContext2D,
    fp: FloatingPlant,
    time: number
  ): void {
    ctx.save();
    // 수면 아래 드리운 뿌리
    ctx.strokeStyle =
      fp.kind === 'frogbit' ? 'rgba(198, 224, 174, 0.42)' : 'rgba(176, 212, 162, 0.34)';
    ctx.lineWidth = fp.kind === 'frogbit' ? 1.25 : 0.9;

    for (let r = 0; r < fp.rootLengths.length; r++) {
      const len = fp.rootLengths[r];
      const baseAngle = fp.rootAngles[r];
      const offsetX = (r - (fp.rootLengths.length - 1) * 0.5) * 4.5;
      const sx = fp.x + offsetX;
      const sy = fp.y + 1;
      const midX = sx + Math.sin(baseAngle + Math.sin(time * 1.2 + fp.phase + r) * 0.14) * len * 0.5;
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

      ctx.fillStyle = l % 2 === 0 ? '#5ea665' : '#468a54';
      ctx.beginPath();
      ctx.ellipse(lx, ly, lr, lr * 0.48, angle * 0.15, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(196, 238, 176, 0.32)';
      ctx.beginPath();
      ctx.ellipse(lx - lr * 0.18, ly - lr * 0.1, lr * 0.45, lr * 0.18, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  private drawFood(ctx: CanvasRenderingContext2D, engine: AquariumEngine): void {
    // 1. 알갱이 먹이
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

    // 2. 벽면 태블릿 먹이 (줄어드는 크기 + 은은한 부스러기)
    for (const w of engine.food.wafers) {
      const radius = Math.max(2.5, w.maxRadius * (0.28 + 0.72 * Math.sqrt(clamp(w.amount, 0, 1))));
      ctx.save();

      // 은은한 주변 빛무리
      ctx.globalAlpha = 0.28;
      ctx.drawImage(this.caches.glowSprite, w.x - 24, w.y - 24, 48, 48);
      ctx.globalAlpha = 1;

      const grad = ctx.createRadialGradient(w.x - radius * 0.25, w.y - radius * 0.25, 1, w.x, w.y, radius);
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

      // 갉아먹힐 때 떨어지는 미세 부스러기 연출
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

  private drawBubbles(ctx: CanvasRenderingContext2D, engine: AquariumEngine): void {
    const sprites = this.caches.bubbleSprites;
    if (sprites.length === 0) return;

    for (const b of engine.fluid.bubbles) {
      const spriteIdx = b.radius < 2.6 ? 0 : b.radius < 4.0 ? 1 : 2;
      const sprite = sprites[spriteIdx];
      const drawSize = b.radius * 2.4;
      ctx.drawImage(sprite, b.x - drawSize * 0.5, b.y - drawSize * 0.5, drawSize, drawSize);
    }
  }

  private drawWaterSurface(
    ctx: CanvasRenderingContext2D,
    engine: AquariumEngine,
    time: number
  ): void {
    const { width, waterSurfaceY } = engine.bounds;
    const heights = engine.fluid.surfaceHeights;
    const count = heights.length;

    ctx.save();
    // 수면 아래 부드러운 반짝임 띠
    ctx.beginPath();
    for (let i = 0; i < count; i++) {
      const x = (i / (count - 1)) * width;
      const y = waterSurfaceY + heights[i];
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.lineTo(width, waterSurfaceY + 18);
    ctx.lineTo(0, waterSurfaceY + 18);
    ctx.closePath();

    const surfaceGrad = ctx.createLinearGradient(0, waterSurfaceY - 4, 0, waterSurfaceY + 18);
    surfaceGrad.addColorStop(0, 'rgba(174, 240, 245, 0.24)');
    surfaceGrad.addColorStop(1, 'rgba(30, 118, 140, 0)');
    ctx.fillStyle = surfaceGrad;
    ctx.fill();

    // 수면 메니스커스 선
    ctx.beginPath();
    for (let i = 0; i < count; i++) {
      const x = (i / (count - 1)) * width;
      const y = waterSurfaceY + heights[i];
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = `rgba(202, 246, 250, ${0.46 + Math.sin(time * 1.4) * 0.06})`;
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.restore();
  }

  private drawRipples(ctx: CanvasRenderingContext2D, engine: AquariumEngine): void {
    for (const r of engine.fluid.ripples) {
      ctx.save();
      for (let ring = 0; ring < r.rings; ring++) {
        const radius = r.radius - ring * (r.isFoodImpact ? 7 : 15);
        if (radius <= 1) continue;
        const alpha = r.alpha * (1 - ring * 0.3);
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
    // 좌우/상단 은은한 유리 엣지 하이라이트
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
