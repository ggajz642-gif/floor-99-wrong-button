import { GREASE_SAFE_RAIL_MARGIN } from '../core/constants';
import type { SimSnapshot } from '../core/types';
import type { CabinLayout } from './cabin-draw';

function drawTray(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = 'rgba(20, 28, 34, 0.25)';
  ctx.fillRect(-r * 1.1, r * 0.45, r * 2.2, r * 0.35);
  ctx.fillStyle = '#ff7043';
  ctx.strokeStyle = '#182429';
  ctx.lineWidth = 2;
  ctx.fillRect(-r * 1.15, -r * 0.68, r * 2.3, r * 1.24);
  ctx.strokeRect(-r * 1.15, -r * 0.68, r * 2.3, r * 1.24);
  ctx.fillStyle = '#fff5e6';
  ctx.fillRect(-r * 0.92, -r * 0.46, r * 1.84, r * 0.8);
  ctx.fillStyle = '#e53935';
  ctx.beginPath();
  ctx.arc(r * 0.32, -r * 0.05, r * 0.28, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f6b93b';
  ctx.beginPath();
  ctx.arc(-r * 0.36, -r * 0.04, r * 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawLateTelegraph(
  ctx: CanvasRenderingContext2D,
  layout: CabinLayout,
  snap: SimSnapshot,
): void {
  const { floorX, floorY, floorW, floorH } = layout;
  const kind = snap.trap.kind;
  if (kind === 'tray_volley') {
    ctx.strokeStyle = 'rgba(255, 112, 67, 0.65)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    for (const lx of [snap.trap.laneX, snap.trap.secondaryX]) {
      const px = floorX + lx * floorW;
      ctx.beginPath();
      ctx.moveTo(px, floorY);
      ctx.lineTo(px, floorY + floorH);
      ctx.stroke();
    }
    ctx.setLineDash([]);
  } else if (kind === 'reversed_buttons') {
    const px = layout.panelX + layout.panelW * 0.5;
    const py = layout.panelY + layout.panelH * 0.34;
    ctx.strokeStyle = '#40e0d0';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(px - 18, py - 10 + Math.sin(snap.elapsed * 32) * 8);
    ctx.lineTo(px + 2, py + 4);
    ctx.lineTo(px + 18, py - 8 + Math.cos(snap.elapsed * 28) * 8);
    ctx.stroke();
  } else if (kind === 'crosswind_gust') {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i += 1) {
      const x = floorX + floorW * (0.2 + i * 0.2);
      const y = floorY + floorH - ((snap.elapsed * 260 + i * 70) % floorH);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + snap.trap.windDir * 10, y - 34);
      ctx.stroke();
    }
  }
}

export function drawLateActiveTrap(
  ctx: CanvasRenderingContext2D,
  layout: CabinLayout,
  snap: SimSnapshot,
): void {
  const { floorX, floorY, floorW, floorH } = layout;
  const trap = snap.trap;

  if (trap.kind === 'tray_volley') {
    const r = trap.radius * Math.min(floorW, floorH);
    drawTray(ctx, floorX + trap.x * floorW, floorY + trap.y * floorH, r);
    if (trap.secondaryY > -0.05) {
      drawTray(ctx, floorX + trap.secondaryX * floorW, floorY + trap.secondaryY * floorH, r);
    }
    return;
  }

  if (trap.kind === 'fake_exit') {
    const cx = floorX + floorW * 0.5;
    const cy = floorY + 28;
    const wobble = Math.sin(trap.cutoutWobble) * 0.09;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(wobble);
    ctx.fillStyle = '#c49a6c';
    ctx.fillRect(-52, -28, 108, 60);
    ctx.fillStyle = '#ffca28';
    ctx.strokeStyle = '#5d4037';
    ctx.lineWidth = 2.5;
    ctx.fillRect(-50, -30, 100, 56);
    ctx.strokeRect(-50, -30, 100, 56);
    ctx.fillStyle = '#1b5e20';
    ctx.font = '800 18px Trebuchet MS, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('FL 99?', 0, -4);
    ctx.fillStyle = '#fff3e0';
    ctx.fillRect(-10, -34, 20, 9);
    ctx.restore();
    return;
  }

  if (trap.kind === 'grease_flood') {
    const floodH = trap.floodLevel * floorH;
    const topY = floorY + floorH - floodH;
    const oil = ctx.createLinearGradient(0, topY, 0, floorY + floorH);
    oil.addColorStop(0, 'rgba(255, 193, 7, 0.78)');
    oil.addColorStop(1, 'rgba(180, 98, 12, 0.92)');
    ctx.fillStyle = oil;
    ctx.fillRect(floorX, topY, floorW, floodH);

    const railW = floorW * GREASE_SAFE_RAIL_MARGIN;
    ctx.fillStyle = 'rgba(105, 240, 174, 0.25)';
    ctx.fillRect(floorX, floorY, railW, floorH);
    ctx.fillRect(floorX + floorW - railW, floorY, railW, floorH);
    return;
  }

  if (trap.kind === 'pinball_bumper') {
    const px = floorX + trap.x * floorW;
    const py = floorY + trap.y * floorH;
    const r = trap.radius * Math.min(floorW, floorH);
    ctx.save();
    ctx.fillStyle = '#ff4081';
    ctx.strokeStyle = '#fff5f8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#40e0d0';
    ctx.beginPath();
    ctx.arc(px, py, r * 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  if (trap.kind === 'crosswind_gust') {
    drawLateTelegraph(ctx, layout, snap);
    return;
  }

  if (trap.kind === 'cable_snap' && !trap.brakeResolved) {
    const inSweetSpot = trap.brakeLeadTimer <= 0;
    const barW = floorW * 0.72;
    const barH = 22;
    const barX = floorX + (floorW - barW) * 0.5;
    const barY = floorY + floorH * 0.14;
    ctx.fillStyle = 'rgba(16, 24, 28, 0.88)';
    ctx.fillRect(barX, barY, barW, barH);
    const ratio = inSweetSpot ? Math.max(0, trap.brakeWindowTimer / 0.4) : 1;
    ctx.fillStyle = inSweetSpot ? '#ff5252' : '#ffca28';
    ctx.fillRect(barX + 2, barY + 2, (barW - 4) * ratio, barH - 4);
    ctx.strokeStyle = '#fff5f5';
    ctx.lineWidth = 2;
    ctx.strokeRect(barX, barY, barW, barH);
    ctx.fillStyle = '#fff5f5';
    ctx.font = '800 12px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      inSweetSpot ? 'PRESS BRAKE!' : `DROP -${trap.dropFloors} FL`,
      barX + barW * 0.5,
      barY + barH * 0.52,
    );
  }
}
