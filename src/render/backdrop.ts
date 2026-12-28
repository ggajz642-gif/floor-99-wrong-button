export function drawAtriumShaft(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  elapsed: number,
  floor: number,
  doorOpen: boolean,
): void {
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#eaf1ee');
  bg.addColorStop(0.55, '#d6e2dd');
  bg.addColorStop(1, '#c0cdc7');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  const speed = doorOpen ? 6 : 68 + Math.min(40, floor * 0.4);
  const offset = (elapsed * speed) % 110;
  ctx.strokeStyle = 'rgba(118, 138, 130, 0.28)';
  ctx.lineWidth = 2;
  for (let y = -110 + offset; y < h + 110; y += 110) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
    ctx.fillRect(0, y + 6, w, 16);
  }

  ctx.fillStyle = 'rgba(104, 134, 120, 0.16)';
  ctx.fillRect(w * 0.05, 0, w * 0.03, h);
  ctx.fillRect(w * 0.92, 0, w * 0.03, h);
}
