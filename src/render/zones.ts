import type { ZoneId } from '../core/types';

export interface ZonePalette {
  readonly id: ZoneId;
  readonly name: string;
  readonly bgTop: string;
  readonly bgMid: string;
  readonly bgBottom: string;
  readonly beamColor: string;
  readonly pillarColor: string;
  readonly cabinStops: readonly [string, string, string, string, string];
  readonly floorTop: string;
  readonly floorBottom: string;
  readonly tileLine: string;
  readonly hallTop: string;
  readonly hallMid: string;
  readonly hallBottom: string;
  readonly ledAccent: string;
  readonly railTrim: string;
  readonly railHighlight: string;
}

const ZONE_PALETTES: Record<ZoneId, ZonePalette> = {
  1: {
    id: 1,
    name: 'ATRIUM',
    bgTop: '#eaf1ee',
    bgMid: '#d6e2dd',
    bgBottom: '#c0cdc7',
    beamColor: 'rgba(118, 138, 130, 0.28)',
    pillarColor: 'rgba(104, 134, 120, 0.16)',
    cabinStops: ['#866029', '#dbb062', '#f2d48e', '#c59243', '#785320'],
    floorTop: '#e3d6be',
    floorBottom: '#c9b798',
    tileLine: 'rgba(130, 108, 76, 0.24)',
    hallTop: '#a6dcd6',
    hallMid: '#f6e7c6',
    hallBottom: '#cbb69a',
    ledAccent: '#ff5252',
    railTrim: '#a08458',
    railHighlight: 'rgba(245, 224, 168, 0.85)',
  },
  2: {
    id: 2,
    name: 'FOOD COURT',
    bgTop: '#d7dce8',
    bgMid: '#c4cce0',
    bgBottom: '#adb7cf',
    beamColor: 'rgba(196, 86, 152, 0.22)',
    pillarColor: 'rgba(46, 182, 198, 0.16)',
    cabinStops: ['#7b4b5d', '#cf8ea5', '#f1bfd0', '#bd768f', '#6b3e4f'],
    floorTop: '#e6dfe8',
    floorBottom: '#ccc0d4',
    tileLine: 'rgba(98, 78, 112, 0.24)',
    hallTop: '#9de6ee',
    hallMid: '#f7d5e4',
    hallBottom: '#c8b4cc',
    ledAccent: '#ff4081',
    railTrim: '#8b6279',
    railHighlight: 'rgba(132, 238, 246, 0.82)',
  },
  3: {
    id: 3,
    name: 'ARCADE',
    bgTop: '#2c344a',
    bgMid: '#232a3e',
    bgBottom: '#1a2030',
    beamColor: 'rgba(92, 225, 230, 0.18)',
    pillarColor: 'rgba(199, 102, 255, 0.15)',
    cabinStops: ['#474f63', '#8b98b8', '#c8d2ea', '#73809e', '#3a4152'],
    floorTop: '#313f5c',
    floorBottom: '#25314a',
    tileLine: 'rgba(94, 214, 235, 0.2)',
    hallTop: '#4e397a',
    hallMid: '#375878',
    hallBottom: '#242e47',
    ledAccent: '#40e0d0',
    railTrim: '#61708f',
    railHighlight: 'rgba(255, 112, 224, 0.78)',
  },
  4: {
    id: 4,
    name: 'ROOFTOP',
    bgTop: '#7f909e',
    bgMid: '#687886',
    bgBottom: '#4e5d6b',
    beamColor: 'rgba(240, 214, 120, 0.24)',
    pillarColor: 'rgba(42, 52, 62, 0.24)',
    cabinStops: ['#6d5d28', '#c4a438', '#ebd06a', '#ab8b28', '#594b1e'],
    floorTop: '#96a0a8',
    floorBottom: '#78848e',
    tileLine: 'rgba(44, 54, 64, 0.28)',
    hallTop: '#5e768c',
    hallMid: '#8fa6b8',
    hallBottom: '#5a6875',
    ledAccent: '#ffca28',
    railTrim: '#576069',
    railHighlight: 'rgba(255, 214, 79, 0.85)',
  },
};

export function getZonePalette(zone: ZoneId): ZonePalette {
  return ZONE_PALETTES[zone];
}

export function drawZoneBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  elapsed: number,
  floor: number,
  doorOpen: boolean,
  palette: ZonePalette,
): void {
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, palette.bgTop);
  bg.addColorStop(0.55, palette.bgMid);
  bg.addColorStop(1, palette.bgBottom);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  const speed = doorOpen ? 6 : 70 + Math.min(48, floor * 0.55);
  const offset = (elapsed * speed) % 110;
  ctx.strokeStyle = palette.beamColor;
  ctx.lineWidth = 2;
  for (let y = -110 + offset; y < h + 110; y += 110) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
    if (palette.id === 2) {
      ctx.fillStyle =
        Math.floor((y + 110) / 110) % 2 === 0
          ? 'rgba(255, 64, 129, 0.12)'
          : 'rgba(38, 198, 218, 0.12)';
      ctx.fillRect(0, y + 6, w, 12);
    } else if (palette.id === 3) {
      ctx.fillStyle = 'rgba(130, 177, 255, 0.06)';
      ctx.fillRect(0, y + 6, w, 10);
    } else {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
      ctx.fillRect(0, y + 6, w, 14);
    }
  }

  ctx.fillStyle = palette.pillarColor;
  ctx.fillRect(w * 0.05, 0, w * 0.03, h);
  ctx.fillRect(w * 0.92, 0, w * 0.03, h);

  if (palette.id === 1) {
    ctx.fillStyle = 'rgba(92, 138, 112, 0.18)';
    for (let i = 0; i < 2; i += 1) {
      const px = i === 0 ? w * 0.065 : w * 0.935;
      ctx.beginPath();
      ctx.ellipse(px, h * 0.72, 24, 52, i === 0 ? 0.3 : -0.3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (palette.id === 4) {
    const flash = Math.sin(elapsed * 3.1) > 0.985;
    if (flash) {
      ctx.fillStyle = 'rgba(255, 255, 240, 0.2)';
      ctx.fillRect(0, 0, w, h);
    }
  }
}
