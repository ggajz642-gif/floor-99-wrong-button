import type { SimSnapshot } from '../core/types';
import type { CabinLayout } from './cabin-draw';
import { drawLateActiveTrap, drawLateTelegraph } from './trap-draw-late';

function drawShoppingCart(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  isTelegraph: boolean,
): void {
  ctx.save();
  ctx.translate(cx, cy);
  if (isTelegraph) ctx.globalAlpha = 0.72;
  ctx.fillStyle = 'rgba(22, 33, 38, 0.25)';
  ctx.fillRect(-radius * 0.9, radius * 0.45, radius * 1.8, radius * 0.4);
  ctx.fillStyle = '#c8d6df';
  ctx.strokeStyle = '#182429';
  ctx.lineWidth = 2.5;
  ctx.fillRect(-radius * 0.85, -radius * 0.7, radius * 1.7, radius * 1.25);
  ctx.strokeRect(-radius * 0.85, -radius * 0.7, radius * 1.7, radius * 1.25);
  ctx.strokeStyle = '#5c707d';
  ctx.lineWidth = 1.5;
  for (let i = -2; i <= 2; i += 1) {
    const gx = (i * radius * 0.85) / 3;
    ctx.beginPath();
    ctx.moveTo(gx, -radius * 0.68);
    ctx.lineTo(gx, radius * 0.52);
    ctx.stroke();
  }
  ctx.fillStyle = '#e53935';
  ctx.fillRect(-radius * 0.9, radius * 0.34, radius * 1.8, radius * 0.28);
  ctx.fillStyle = '#182429';
  ctx.fillRect(-radius * 0.75, -radius * 0.96, radius * 1.5, radius * 0.16);
  ctx.restore();
}

function drawWetFloor(ctx: CanvasRenderingContext2D, layout: CabinLayout, snap: SimSnapshot): void {
  const { floorX, floorY, floorW, floorH } = layout;
  const px = floorX + snap.trap.x * floorW;
  const py = floorY + snap.trap.y * floorH;
  const rx = snap.trap.puddleHalfW * floorW;
  const ry = snap.trap.puddleHalfH * floorH;
  const wobble = Math.sin(snap.elapsed * 7) * 3;
  ctx.save();
  ctx.fillStyle = 'rgba(38, 198, 218, 0.44)';
  ctx.strokeStyle = 'rgba(0, 151, 167, 0.72)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(px, py, rx + wobble, ry - wobble * 0.4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
  ctx.beginPath();
  ctx.ellipse(px - rx * 0.32, py - ry * 0.24, rx * 0.22, ry * 0.14, -0.3, 0, Math.PI * 2);
  ctx.fill();
  const coneX = px + rx * 0.52;
  const coneY = py - ry * 0.35;
  ctx.fillStyle = '#ffca28';
  ctx.strokeStyle = '#182429';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(coneX, coneY - 14);
  ctx.lineTo(coneX + 12, coneY + 10);
  ctx.lineTo(coneX - 12, coneY + 10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#182429';
  ctx.fillRect(coneX - 1.5, coneY - 6, 3, 8);
  ctx.fillRect(coneX - 1.5, coneY + 4, 3, 3);
  ctx.restore();
}

function drawSecurityGuardArm(
  ctx: CanvasRenderingContext2D,
  layout: CabinLayout,
  snap: SimSnapshot,
): void {
  const { floorX, floorY, floorW, floorH } = layout;
  const laneX = floorX + snap.trap.laneX * floorW;
  const reachPx = (0.06 + snap.trap.guardReach * 0.26) * floorH;
  const armW = Math.max(24, floorW * 0.085);
  ctx.save();
  ctx.fillStyle = '#1f3a5c';
  ctx.strokeStyle = '#0f1c2e';
  ctx.lineWidth = 2.5;
  ctx.fillRect(laneX - armW * 0.5, floorY - 18, armW, reachPx + 18);
  ctx.strokeRect(laneX - armW * 0.5, floorY - 18, armW, reachPx + 18);
  ctx.fillStyle = '#f2d38a';
  ctx.fillRect(laneX - armW * 0.5, floorY + reachPx - 20, armW, 6);
  ctx.fillStyle = '#f0c4a0';
  ctx.strokeStyle = '#182429';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(laneX, floorY + reachPx, armW * 0.54, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  if (snap.trap.guardPryCount > 0 || snap.trap.guardPryFlash > 0) {
    const pulse = 0.65 + Math.sin(snap.elapsed * 16) * 0.3;
    ctx.strokeStyle = `rgba(255, 193, 7, ${pulse.toFixed(2)})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(laneX, floorY + reachPx, armW * 0.88, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawTrapTelegraph(
  ctx: CanvasRenderingContext2D,
  layout: CabinLayout,
  snap: SimSnapshot,
): void {
  if (snap.trap.kind === 'none' || snap.trap.blocked || snap.door.phase !== 'peeking') return;
  const { floorX, floorY, floorW, floorH } = layout;
  const lanePx = floorX + snap.trap.laneX * floorW;
  ctx.save();
  if (snap.trap.kind === 'shopping_cart') {
    ctx.fillStyle = 'rgba(229, 57, 53, 0.16)';
    ctx.fillRect(lanePx - floorW * 0.11, floorY, floorW * 0.22, floorH);
    ctx.strokeStyle = 'rgba(229, 57, 53, 0.65)';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.moveTo(lanePx, floorY + 8);
    ctx.lineTo(lanePx, floorY + floorH - 12);
    ctx.stroke();
    ctx.setLineDash([]);
    drawShoppingCart(ctx, lanePx, floorY + 8, snap.trap.radius * floorW * 0.85, true);
  } else if (snap.trap.kind === 'wet_floor') {
    ctx.fillStyle = 'rgba(38, 198, 218, 0.24)';
    ctx.fillRect(
      lanePx - snap.trap.puddleHalfW * floorW,
      floorY,
      snap.trap.puddleHalfW * 2 * floorW,
      floorH * 0.45,
    );
  } else if (snap.trap.kind === 'security_guard') {
    drawSecurityGuardArm(ctx, layout, snap);
  } else {
    drawLateTelegraph(ctx, layout, snap);
  }
  ctx.restore();
}

export function drawActiveTrap(
  ctx: CanvasRenderingContext2D,
  layout: CabinLayout,
  snap: SimSnapshot,
): void {
  if (snap.trap.kind === 'none' || !snap.trap.active || snap.trap.blocked) return;
  const { floorX, floorY, floorW, floorH } = layout;
  if (snap.trap.kind === 'shopping_cart') {
    drawShoppingCart(
      ctx,
      floorX + snap.trap.x * floorW,
      floorY + snap.trap.y * floorH,
      snap.trap.radius * Math.min(floorW, floorH),
      false,
    );
  } else if (snap.trap.kind === 'wet_floor') {
    drawWetFloor(ctx, layout, snap);
  } else if (snap.trap.kind === 'security_guard') {
    drawSecurityGuardArm(ctx, layout, snap);
  } else {
    drawLateActiveTrap(ctx, layout, snap);
  }
}
