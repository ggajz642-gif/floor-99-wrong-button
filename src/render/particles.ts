export type ParticleColor = 'gold' | 'spark' | 'cyan' | 'coral' | 'dust';

interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

export interface ParticlePool {
  readonly items: Particle[];
  cursor: number;
  rng: number;
}

const MAX_PARTICLES = 128;

const PALETTE: Record<ParticleColor, string> = {
  gold: '#f2d38a',
  spark: '#fff5b8',
  cyan: '#4dd0e1',
  coral: '#ff7059',
  dust: '#e6dcc8',
};

function nextParticleRand(pool: ParticlePool): number {
  let x = pool.rng | 0;
  x ^= x << 13;
  x ^= x >>> 17;
  x ^= x << 5;
  pool.rng = x >>> 0;
  return pool.rng / 0x100000000;
}

export function createParticlePool(): ParticlePool {
  const items: Particle[] = [];
  for (let i = 0; i < MAX_PARTICLES; i += 1) {
    items.push({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      life: 0,
      maxLife: 1,
      size: 3,
      color: PALETTE.gold,
    });
  }
  return { items, cursor: 0, rng: 0x9e3779b9 };
}

export function clearParticles(pool: ParticlePool): void {
  for (let i = 0; i < pool.items.length; i += 1) {
    const p = pool.items[i];
    if (p) {
      p.active = false;
    }
  }
}

export function spawnParticleBurst(
  pool: ParticlePool,
  x: number,
  y: number,
  count: number,
  color: ParticleColor,
  speed: number,
  dirBiasX = 0,
  dirBiasY = 0,
): void {
  const hex = PALETTE[color];
  for (let i = 0; i < count; i += 1) {
    const p = pool.items[pool.cursor];
    pool.cursor = (pool.cursor + 1) % MAX_PARTICLES;
    if (!p) {
      continue;
    }
    const angle = nextParticleRand(pool) * Math.PI * 2;
    const mag = speed * (0.4 + nextParticleRand(pool) * 0.85);
    p.active = true;
    p.x = x;
    p.y = y;
    p.vx = Math.cos(angle) * mag + dirBiasX * speed * 0.65;
    p.vy = Math.sin(angle) * mag + dirBiasY * speed * 0.65;
    p.maxLife = 0.24 + nextParticleRand(pool) * 0.34;
    p.life = p.maxLife;
    p.size = 2.5 + nextParticleRand(pool) * 4.5;
    p.color = hex;
  }
}

export function updateParticles(pool: ParticlePool, dt: number): void {
  const safeDt = Math.max(0, Math.min(0.1, dt));
  const drag = Math.exp(-5.2 * safeDt);
  for (let i = 0; i < pool.items.length; i += 1) {
    const p = pool.items[i];
    if (!p?.active) {
      continue;
    }
    p.life -= safeDt;
    if (p.life <= 0) {
      p.active = false;
      continue;
    }
    p.x += p.vx * safeDt;
    p.y += p.vy * safeDt;
    p.vx *= drag;
    p.vy *= drag;
  }
}

export function renderParticles(
  ctx: CanvasRenderingContext2D,
  pool: ParticlePool,
  floorX: number,
  floorY: number,
  floorW: number,
  floorH: number,
): void {
  ctx.save();
  for (let i = 0; i < pool.items.length; i += 1) {
    const p = pool.items[i];
    if (!p?.active) {
      continue;
    }
    const alpha = Math.max(0, p.life / p.maxLife);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    const px = floorX + p.x * floorW;
    const py = floorY + p.y * floorH;
    const radius = p.size * (0.45 + alpha * 0.55);
    ctx.beginPath();
    ctx.arc(px, py, radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
