import { drawAtriumBackdrop, drawHeaderDisplay, drawNameplate } from './boot-chrome';

export interface ViewportMetrics {
  width: number;
  height: number;
  dpr: number;
}

function drawDoors(
  ctx: CanvasRenderingContext2D,
  doorX: number,
  doorY: number,
  doorW: number,
  doorH: number,
  time: number,
): void {
  ctx.fillStyle = '#243137';
  ctx.fillRect(doorX - 5, doorY - 5, doorW + 10, doorH + 10);

  const atriumInside = ctx.createLinearGradient(doorX, doorY, doorX, doorY + doorH);
  atriumInside.addColorStop(0, '#b5e3de');
  atriumInside.addColorStop(0.65, '#f6e7cb');
  atriumInside.addColorStop(1, '#cbb79c');
  ctx.fillStyle = atriumInside;
  ctx.fillRect(doorX, doorY, doorW, doorH);

  const peek = Math.max(0, Math.sin(time * 1.15)) * doorW * 0.06;
  const leafW = doorW * 0.5 - peek;

  const leftDoor = ctx.createLinearGradient(doorX, doorY, doorX + leafW, doorY);
  leftDoor.addColorStop(0, '#b98b44');
  leftDoor.addColorStop(0.75, '#e8c47a');
  leftDoor.addColorStop(1, '#9d7232');
  ctx.fillStyle = leftDoor;
  ctx.fillRect(doorX, doorY, leafW, doorH);

  const rightDoorX = doorX + doorW - leafW;
  const rightDoor = ctx.createLinearGradient(rightDoorX, doorY, rightDoorX + leafW, doorY);
  rightDoor.addColorStop(0, '#9d7232');
  rightDoor.addColorStop(0.25, '#e8c47a');
  rightDoor.addColorStop(1, '#b98b44');
  ctx.fillStyle = rightDoor;
  ctx.fillRect(rightDoorX, doorY, leafW, doorH);

  ctx.fillStyle = '#334852';
  ctx.fillRect(doorX + leafW * 0.18, doorY + doorH * 0.09, leafW * 0.64, doorH * 0.42);
  ctx.fillRect(rightDoorX + leafW * 0.18, doorY + doorH * 0.09, leafW * 0.64, doorH * 0.42);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
  ctx.fillRect(doorX + leafW * 0.24, doorY + doorH * 0.13, leafW * 0.16, doorH * 0.34);
  ctx.fillRect(rightDoorX + leafW * 0.24, doorY + doorH * 0.13, leafW * 0.16, doorH * 0.34);
}

function drawButtonPanel(
  ctx: CanvasRenderingContext2D,
  panelX: number,
  panelY: number,
  panelW: number,
  panelH: number,
  time: number,
): void {
  ctx.fillStyle = '#1f2b30';
  ctx.fillRect(panelX, panelY, panelW, panelH);
  ctx.strokeStyle = '#f2d38a';
  ctx.lineWidth = 2;
  ctx.strokeRect(panelX, panelY, panelW, panelH);

  const glow = 0.28 + Math.sin(time * 5.2) * 0.2;
  const btnRadius = Math.max(10, Math.min(panelW * 0.3, 22));
  const btnCx = panelX + panelW * 0.5;
  const closeCy = panelY + panelH * 0.34;

  ctx.fillStyle = `rgba(255, 82, 82, ${glow.toFixed(2)})`;
  ctx.beginPath();
  ctx.arc(btnCx, closeCy, btnRadius * 1.38, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#e53935';
  ctx.beginPath();
  ctx.arc(btnCx, closeCy, btnRadius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#fff5f5';
  ctx.lineWidth = 2;
  ctx.stroke();

  const bar = btnRadius * 0.44;
  ctx.strokeStyle = '#fff5f5';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(btnCx - bar, closeCy);
  ctx.lineTo(btnCx - bar * 0.25, closeCy);
  ctx.moveTo(btnCx + bar, closeCy);
  ctx.lineTo(btnCx + bar * 0.25, closeCy);
  ctx.stroke();

  ctx.fillStyle = '#f6b93b';
  ctx.beginPath();
  ctx.arc(btnCx, panelY + panelH * 0.72, btnRadius * 0.76, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffeaa7';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function drawElevatorCabin(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  time: number,
  deviceLabel: string,
): void {
  const cabinW = Math.min(w * 0.8, h * 0.72, 540);
  const cabinH = Math.min(h * 0.8, 660);
  const cx = (w - cabinW) * 0.5;
  const cy = (h - cabinH) * 0.5 + Math.sin(time * 2.1) * 2.5;

  ctx.fillStyle = 'rgba(22, 34, 38, 0.18)';
  ctx.fillRect(cx + 12, cy + 16, cabinW, cabinH);

  const outerGrad = ctx.createLinearGradient(cx, cy, cx + cabinW, cy);
  outerGrad.addColorStop(0, '#8d662e');
  outerGrad.addColorStop(0.18, '#d9ab5b');
  outerGrad.addColorStop(0.5, '#f2d38a');
  outerGrad.addColorStop(0.82, '#c89646');
  outerGrad.addColorStop(1, '#7c5723');
  ctx.fillStyle = outerGrad;
  ctx.fillRect(cx, cy, cabinW, cabinH);

  const pad = cabinW * 0.065;
  const headerH = cabinH * 0.16;
  const floorH = cabinH * 0.18;
  const doorX = cx + pad;
  const doorY = cy + headerH;
  const doorW = cabinW - pad * 2 - cabinW * 0.17;
  const doorH = cabinH - headerH - floorH;

  drawDoors(ctx, doorX, doorY, doorW, doorH, time);
  drawButtonPanel(ctx, doorX + doorW + pad * 0.55, doorY, cabinW * 0.14, doorH * 0.72, time);
  drawHeaderDisplay(ctx, cx, cy, cabinW, headerH, time);
  drawNameplate(
    ctx,
    cx + pad,
    cy + cabinH - floorH + pad * 0.45,
    cabinW - pad * 2,
    floorH - pad * 0.9,
    deviceLabel,
  );
}

export function renderBootFrame(
  ctx: CanvasRenderingContext2D,
  metrics: ViewportMetrics,
  elapsed: number,
  deviceLabel: string,
): void {
  ctx.save();
  ctx.scale(metrics.dpr, metrics.dpr);
  drawAtriumBackdrop(ctx, metrics.width, metrics.height, elapsed);
  drawElevatorCabin(ctx, metrics.width, metrics.height, elapsed, deviceLabel);
  ctx.restore();
}
