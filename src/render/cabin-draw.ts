import { type CabinSkinId, SKIN_STOPS } from '../core/progression';
import type { SimSnapshot } from '../core/types';
import type { ZonePalette } from './zones';

export interface CabinLayout {
  cabinX: number;
  cabinY: number;
  cabinW: number;
  cabinH: number;
  floorX: number;
  floorY: number;
  floorW: number;
  floorH: number;
  headerH: number;
  panelX: number;
  panelY: number;
  panelW: number;
  panelH: number;
}

export function computeCabinLayout(w: number, h: number): CabinLayout {
  const cabinW = Math.min(w * 0.88, h * 0.78, 600);
  const cabinH = Math.min(h * 0.84, 680);
  const cabinX = (w - cabinW) * 0.5;
  const cabinY = (h - cabinH) * 0.5;
  const headerH = cabinH * 0.14;
  const pad = cabinW * 0.055;
  const panelW = Math.max(46, cabinW * 0.12);
  const floorX = cabinX + pad;
  const floorY = cabinY + headerH + cabinH * 0.16;
  const floorW = cabinW - pad * 2.6 - panelW;
  const floorH = cabinH - headerH - cabinH * 0.21;

  return {
    cabinX,
    cabinY,
    cabinW,
    cabinH,
    floorX,
    floorY,
    floorW,
    floorH,
    headerH,
    panelX: floorX + floorW + pad * 0.6,
    panelY: cabinY + headerH + cabinH * 0.04,
    panelW,
    panelH: cabinH - headerH - cabinH * 0.12,
  };
}

export function drawCabinFrameAndDoors(
  ctx: CanvasRenderingContext2D,
  layout: CabinLayout,
  snap: SimSnapshot,
  palette: ZonePalette,
  selectedSkin: CabinSkinId = 'brass_90s',
): void {
  const { cabinX, cabinY, cabinW, cabinH, floorX, floorY, floorW, headerH } = layout;

  ctx.fillStyle = 'rgba(20, 32, 36, 0.24)';
  ctx.fillRect(cabinX + 12, cabinY + 16, cabinW, cabinH);

  const stops = SKIN_STOPS[selectedSkin] ?? palette.cabinStops;
  const brass = ctx.createLinearGradient(cabinX, cabinY, cabinX + cabinW, cabinY);
  brass.addColorStop(0, stops[0]);
  brass.addColorStop(0.2, stops[1]);
  brass.addColorStop(0.5, stops[2]);
  brass.addColorStop(0.8, stops[3]);
  brass.addColorStop(1, stops[4]);
  ctx.fillStyle = brass;
  ctx.fillRect(cabinX, cabinY, cabinW, cabinH);

  const doorH = cabinH * 0.16;
  const doorY = floorY - doorH;
  ctx.fillStyle = '#202d33';
  ctx.fillRect(floorX - 4, doorY - 4, floorW + 8, doorH + 4);

  const hall = ctx.createLinearGradient(floorX, doorY, floorX, doorY + doorH);
  hall.addColorStop(0, palette.hallTop);
  hall.addColorStop(0.65, palette.hallMid);
  hall.addColorStop(1, palette.hallBottom);
  ctx.fillStyle = hall;
  ctx.fillRect(floorX, doorY, floorW, doorH);

  if (snap.door.phase === 'peeking') {
    const pulse = 0.22 + Math.sin(snap.elapsed * 18) * 0.14;
    ctx.fillStyle = `rgba(255, 193, 7, ${pulse.toFixed(2)})`;
    ctx.fillRect(floorX, doorY, floorW, doorH);
  }

  const maxLeaf = floorW * 0.5;
  const leafW = maxLeaf * (1 - snap.door.openAmount * 0.92);
  ctx.fillStyle = stops[1];
  ctx.fillRect(floorX, doorY, leafW, doorH);
  ctx.fillRect(floorX + floorW - leafW, doorY, leafW, doorH);
  ctx.fillStyle = stops[0];
  ctx.fillRect(floorX + Math.max(0, leafW - 5), doorY, Math.min(5, leafW), doorH);
  ctx.fillRect(floorX + floorW - leafW, doorY, Math.min(5, leafW), doorH);

  ctx.fillStyle = '#334852';
  const glassW = Math.max(0, leafW * 0.44);
  if (glassW > 6) {
    ctx.fillRect(floorX + leafW * 0.2, doorY + doorH * 0.2, glassW, doorH * 0.62);
    ctx.fillRect(floorX + floorW - leafW * 0.2 - glassW, doorY + doorH * 0.2, glassW, doorH * 0.62);
  }

  const dispW = Math.max(cabinW * 0.36, 112);
  const dispH = headerH * 0.6;
  const dispX = cabinX + (cabinW - dispW) * 0.5;
  const dispY = cabinY + (headerH - dispH) * 0.5;
  ctx.fillStyle = '#162126';
  ctx.fillRect(dispX, dispY, dispW, dispH);
  ctx.strokeStyle = snap.door.slamFlashTimer > 0 ? '#ffffff' : stops[2];
  ctx.lineWidth = 2;
  ctx.strokeRect(dispX, dispY, dispW, dispH);

  const fontSize = Math.round(Math.min(dispH * 0.58, dispW * 0.24));
  ctx.fillStyle = snap.door.phase === 'peeking' ? '#ffca28' : palette.ledAccent;
  ctx.font = `700 ${fontSize}px monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(
    `FL ${String(snap.floor).padStart(2, '0')}`,
    dispX + dispW * 0.5,
    dispY + dispH * 0.52,
  );

  if (snap.door.slamFlashTimer > 0) {
    ctx.fillStyle = `rgba(255, 248, 220, ${(snap.door.slamFlashTimer * 1.4).toFixed(2)})`;
    ctx.fillRect(floorX, doorY, floorW, 12);
  }
}

export function drawControlColumn(
  ctx: CanvasRenderingContext2D,
  layout: CabinLayout,
  snap: SimSnapshot,
): void {
  const { panelX, panelY, panelW, panelH } = layout;
  ctx.fillStyle = '#1a252a';
  ctx.fillRect(panelX, panelY, panelW, panelH);
  ctx.strokeStyle = snap.buttonsSwapped ? '#40e0d0' : '#f2d38a';
  ctx.lineWidth = 2;
  ctx.strokeRect(panelX, panelY, panelW, panelH);

  const cx = panelX + panelW * 0.5;
  const closeCy = panelY + panelH * 0.22;
  const brakeCy = panelY + panelH * 0.46;
  const radius = Math.max(12, Math.min(panelW * 0.34, 22));
  const active = snap.door.phase === 'peeking' || snap.door.phase === 'open';
  const buffered = snap.closeBufferTimer > 0;
  const pulse = active ? 0.42 + Math.sin(snap.elapsed * 14) * 0.25 : 0.14;

  const topColor = snap.buttonsSwapped ? '#f6b93b' : '#e53935';
  const botColor = snap.buttonsSwapped ? '#e53935' : '#f6b93b';

  ctx.fillStyle = buffered ? 'rgba(105, 240, 174, 0.55)' : `rgba(255, 82, 82, ${pulse.toFixed(2)})`;
  ctx.beginPath();
  ctx.arc(cx, closeCy, radius * 1.38, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = snap.door.cooldownTimer > 0 ? '#8e3b38' : topColor;
  ctx.beginPath();
  ctx.arc(cx, closeCy, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = buffered ? '#b9f6ca' : '#fff5f5';
  ctx.lineWidth = 2;
  ctx.stroke();

  const bar = radius * 0.42;
  ctx.beginPath();
  ctx.moveTo(cx - bar, closeCy);
  ctx.lineTo(cx - bar * 0.2, closeCy);
  ctx.moveTo(cx + bar, closeCy);
  ctx.lineTo(cx + bar * 0.2, closeCy);
  ctx.stroke();

  ctx.fillStyle = botColor;
  ctx.beginPath();
  ctx.arc(cx, brakeCy, radius * (snap.trap.kind === 'cable_snap' ? 0.94 : 0.72), 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#fff3cd';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const meterH = panelH * 0.28;
  const meterY = panelY + panelH * 0.64;
  ctx.fillStyle = '#0f1619';
  ctx.fillRect(cx - 5, meterY, 10, meterH);
  const progress = Math.min(1, snap.floor / 99);
  const fillH = meterH * progress;
  ctx.fillStyle = '#4dd0e1';
  ctx.fillRect(cx - 4, meterY + meterH - fillH, 8, fillH);
}
