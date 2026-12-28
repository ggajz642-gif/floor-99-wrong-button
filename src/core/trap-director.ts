import { CART_RADIUS, PUDDLE_HALF_H, PUDDLE_HALF_W } from './constants';
import type { SimState, TrapKind, TrapState, ZoneId } from './types';

export function getZoneForFloor(floor: number): ZoneId {
  if (floor <= 25) return 1;
  if (floor <= 50) return 2;
  if (floor <= 75) return 3;
  return 4;
}

export function createTrapState(): TrapState {
  return {
    kind: 'none',
    active: false,
    telegraphed: false,
    blocked: false,
    laneX: 0.5,
    x: 0.5,
    y: -0.1,
    vx: 0,
    vy: 0,
    radius: CART_RADIUS,
    guardPryCount: 0,
    guardReach: 0,
    guardPryFlash: 0,
    puddleHalfW: PUDDLE_HALF_W,
    puddleHalfH: PUDDLE_HALF_H,
    secondaryX: 0.5,
    secondaryY: -0.2,
    secondaryVy: 0,
    floodLevel: 0,
    windDir: 0,
    cutoutWobble: 0,
    brakeLeadTimer: 0,
    brakeWindowTimer: 0,
    brakeResolved: false,
    dropFloors: 0,
  };
}

export function clearTrap(trap: TrapState): void {
  trap.kind = 'none';
  trap.active = false;
  trap.telegraphed = false;
  trap.blocked = false;
  trap.x = 0.5;
  trap.y = -0.1;
  trap.vx = 0;
  trap.vy = 0;
  trap.guardPryCount = 0;
  trap.guardReach = 0;
  trap.guardPryFlash = 0;
  trap.secondaryX = 0.5;
  trap.secondaryY = -0.2;
  trap.secondaryVy = 0;
  trap.floodLevel = 0;
  trap.windDir = 0;
  trap.cutoutWobble = 0;
  trap.brakeLeadTimer = 0;
  trap.brakeWindowTimer = 0;
  trap.brakeResolved = false;
  trap.dropFloors = 0;
}

export function nextRandom(state: SimState): number {
  let x = state.rngState | 0;
  if (x === 0) x = 0x6d2b79f5;
  x ^= x << 13;
  x ^= x >>> 17;
  x ^= x << 5;
  state.rngState = x >>> 0;
  return state.rngState / 0x100000000;
}

const ZONE_POOLS: Record<ZoneId, ReadonlyArray<Exclude<TrapKind, 'none'>>> = {
  1: ['shopping_cart', 'wet_floor', 'security_guard'],
  2: ['tray_volley', 'fake_exit', 'grease_flood', 'shopping_cart', 'wet_floor'],
  3: ['pinball_bumper', 'reversed_buttons', 'tray_volley', 'security_guard', 'fake_exit'],
  4: ['crosswind_gust', 'cable_snap', 'pinball_bumper', 'reversed_buttons', 'grease_flood'],
};

const INTRO_TRAPS: Readonly<Partial<Record<number, Exclude<TrapKind, 'none'>>>> = {
  1: 'shopping_cart',
  2: 'wet_floor',
  3: 'security_guard',
  26: 'tray_volley',
  27: 'fake_exit',
  28: 'grease_flood',
  51: 'pinball_bumper',
  52: 'reversed_buttons',
  76: 'crosswind_gust',
  77: 'cable_snap',
};

export function pickTrapForFloor(state: SimState): TrapKind {
  const intro = INTRO_TRAPS[state.floor];
  if (intro) {
    return intro;
  }
  const pool = ZONE_POOLS[getZoneForFloor(state.floor)];
  const idx = Math.floor(nextRandom(state) * pool.length);
  let pick = pool[idx] ?? 'shopping_cart';
  if (pick === state.lastTrapKind && pool.length > 1) {
    pick = pool[(idx + 1) % pool.length] ?? 'wet_floor';
  }
  return pick;
}
