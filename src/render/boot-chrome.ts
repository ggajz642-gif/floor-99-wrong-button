export function drawAtriumBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  time: number,
): void {
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#eef4f1');
  sky.addColorStop(0.56, '#dce6e1');
  sky.addColorStop(1, '#c8d2cc');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  const drift = (time * 38) % 120;
  ctx.strokeStyle = 'rgba(130, 148, 140, 0.28)';
  ctx.lineWidth = 2;
  for (let y = -120 + drift; y < h + 120; y += 120) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.fillRect(0, y + 6, w, 18);
  }

  ctx.fillStyle = 'rgba(116, 148, 132, 0.16)';
  ctx.fillRect(w * 0.06, 0, w * 0.035, h);
  ctx.fillRect(w * 0.905, 0, w * 0.035, h);
}

export function drawHeaderDisplay(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  cabinW: number,
  headerH: number,
  time: number,
): void {
  const floorNum = String(1 + (Math.floor(time * 1.4) % 99)).padStart(2, '0');
  const displayW = Math.max(cabinW * 0.42, 112);
  const displayH = headerH * 0.58;
  const displayX = cx + (cabinW - displayW) * 0.5;
  const displayY = cy + (headerH - displayH) * 0.5;

  ctx.fillStyle = '#162126';
  ctx.fillRect(displayX, displayY, displayW, displayH);
  ctx.strokeStyle = '#e8c47a';
  ctx.lineWidth = 2;
  ctx.strokeRect(displayX, displayY, displayW, displayH);

  const fontSize = Math.round(Math.min(displayH * 0.58, displayW * 0.24));
  ctx.fillStyle = '#ff5252';
  ctx.font = `700 ${fontSize}px monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`FL ${floorNum}`, displayX + displayW * 0.5, displayY + displayH * 0.52);
}

export function drawNameplate(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  deviceLabel: string,
): void {
  ctx.fillStyle = '#162126';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#f2d38a';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);

  const titleSize = Math.round(Math.max(16, Math.min(h * 0.42, w * 0.088)));
  ctx.fillStyle = '#fff6dc';
  ctx.font = `800 ${titleSize}px 'Trebuchet MS', sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('FLOOR 99', x + w * 0.5, y + h * 0.39);

  const subSize = Math.round(Math.max(9, Math.min(h * 0.19, w * 0.036)));
  ctx.fillStyle = '#e8c47a';
  ctx.font = `700 ${subSize}px monospace`;
  ctx.fillText(`WRONG BUTTON / ${deviceLabel.toUpperCase()} READY`, x + w * 0.5, y + h * 0.74);
}
