import type { SimSnapshot } from '../core/types';
import {
  type CabinLayout,
  computeCabinLayout,
  drawCabinFrameAndDoors,
  drawControlColumn,
} from './cabin-draw';
import type { CameraShake } from './camera';
import { type ParticlePool, renderParticles } from './particles';
import { drawActiveTrap, drawTrapTelegraph } from './trap-draw';
import { drawZoneBackdrop, getZonePalette, type ZonePalette } from './zones';

export interface ViewportMetrics {
  width: number;
  height: number;
  dpr: number;
}

function drawZoneFloor(
  ctx: CanvasRenderingContext2D,
  layout: CabinLayout,
  palette: ZonePalette,
): void {
  const { floorX, floorY, floorW, floorH } = layout;

  const tile = ctx.createLinearGradient(floorX, floorY, floorX, floorY + floorH);
  tile.addColorStop(0, palette.floorTop);
  tile.addColorStop(1, palette.floorBottom);
  ctx.fillStyle = tile;
  ctx.fillRect(floorX, floorY, floorW, floorH);

  ctx.strokeStyle = palette.tileLine;
  ctx.lineWidth = 1.5;
  const cols = 4;
  const rows = 4;
  for (let c = 1; c < cols; c += 1) {
    const x = floorX + (floorW * c) / cols;
    ctx.beginPath();
    ctx.moveTo(x, floorY);
    ctx.lineTo(x, floorY + floorH);
    ctx.stroke();
  }
  for (let r = 1; r < rows; r += 1) {
    const y = floorY + (floorH * r) / rows;
    ctx.beginPath();
    ctx.moveTo(floorX, y);
    ctx.lineTo(floorX + floorW, y);
    ctx.stroke();
  }

  ctx.fillStyle = palette.railTrim;
  ctx.fillRect(floorX, floorY, 7, floorH);
  ctx.fillRect(floorX + floorW - 7, floorY, 7, floorH);
  ctx.fillRect(floorX, floorY + floorH - 9, floorW, 9);

  ctx.fillStyle = palette.railHighlight;
  ctx.fillRect(floorX + 2, floorY + 12, 3, floorH - 28);
  ctx.fillRect(floorX + floorW - 5, floorY + 12, 3, floorH - 28);
}

function drawPlayer(
  ctx: CanvasRenderingContext2D,
  layout: CabinLayout,
  snap: SimSnapshot,
  showDebug: boolean,
): void {
  const { floorX, floorY, floorW, floorH } = layout;
  const px = floorX + snap.player.x * floorW;
  const py = floorY + snap.player.y * floorH;
  const baseRadius = snap.player.visualRadius * Math.min(floorW, floorH);
  const hitRadius = snap.player.hitboxRadius * Math.min(floorW, floorH);

  ctx.fillStyle = 'rgba(24, 34, 38, 0.28)';
  ctx.beginPath();
  ctx.ellipse(
    px,
    py + baseRadius * 0.72,
    baseRadius * 0.96 * snap.player.scaleX,
    baseRadius * 0.36,
    0,
    0,
    Math.PI * 2,
  );
  ctx.fill();

  if (snap.wetSlipTimer > 0) {
    ctx.strokeStyle = 'rgba(38, 198, 218, 0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(px, py, baseRadius * 1.24, 0, Math.PI * 2);
    ctx.stroke();
  } else if (snap.player.shoveTimer > 0) {
    ctx.strokeStyle = 'rgba(255, 213, 79, 0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(px, py, baseRadius * 1.24, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.save();
  ctx.translate(px, py);
  const slipWobble = snap.wetSlipTimer > 0 ? Math.sin(snap.elapsed * 22) * 0.14 : 0;
  ctx.rotate(snap.player.vx * 0.14 + slipWobble);
  ctx.scale(snap.player.scaleX, snap.player.scaleY);

  ctx.fillStyle = snap.mode === 'knocked_out' ? '#7f8c8d' : '#e6513e';
  ctx.strokeStyle = '#182429';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, baseRadius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, baseRadius - 2.5, Math.PI * 1.08, Math.PI * 1.88);
  ctx.stroke();

  const eyeOffX = snap.player.facingX * baseRadius * 0.32;
  const eyeOffY = snap.player.facingY * baseRadius * 0.28;
  ctx.fillStyle = '#fff8e8';
  ctx.beginPath();
  ctx.arc(eyeOffX - baseRadius * 0.2, eyeOffY, baseRadius * 0.16, 0, Math.PI * 2);
  ctx.arc(eyeOffX + baseRadius * 0.2, eyeOffY, baseRadius * 0.16, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#182429';
  ctx.beginPath();
  ctx.arc(eyeOffX - baseRadius * 0.19, eyeOffY, baseRadius * 0.08, 0, Math.PI * 2);
  ctx.arc(eyeOffX + baseRadius * 0.21, eyeOffY, baseRadius * 0.08, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  if (showDebug) {
    ctx.save();
    ctx.strokeStyle = '#00e676';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.arc(px, py, hitRadius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

export function renderScene(
  ctx: CanvasRenderingContext2D,
  metrics: ViewportMetrics,
  snap: SimSnapshot,
  camera: CameraShake,
  particles: ParticlePool,
  showDebug: boolean,
  selectedSkin: 'brass_90s' | 'arcade_neon' | 'golden_vip' = 'brass_90s',
): void {
  const { width, height, dpr } = metrics;
  const layout = computeCabinLayout(width, height);
  const palette = getZonePalette(snap.zone);
  const doorOpen = snap.door.openAmount > 0.35;

  ctx.save();
  ctx.scale(dpr, dpr);
  drawZoneBackdrop(ctx, width, height, snap.elapsed, snap.floor, doorOpen, palette);

  ctx.save();
  ctx.translate(width * 0.5 + camera.offsetX, height * 0.5 + camera.offsetY);
  ctx.rotate(camera.rotation);
  ctx.translate(-width * 0.5, -height * 0.5);

  drawCabinFrameAndDoors(ctx, layout, snap, palette, selectedSkin);
  drawZoneFloor(ctx, layout, palette);
  drawTrapTelegraph(ctx, layout, snap);
  drawActiveTrap(ctx, layout, snap);
  drawControlColumn(ctx, layout, snap);
  drawPlayer(ctx, layout, snap, showDebug);
  renderParticles(ctx, particles, layout.floorX, layout.floorY, layout.floorW, layout.floorH);

  ctx.restore();

  if (snap.mode === 'knocked_out' && snap.knockoutTimer < 0.25) {
    ctx.fillStyle = `rgba(229, 57, 53, ${((0.25 - snap.knockoutTimer) * 1.1).toFixed(2)})`;
    ctx.fillRect(0, 0, width, height);
  }

  ctx.restore();
}
