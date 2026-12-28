import { CART_RADIUS, PUDDLE_HALF_H, PUDDLE_HALF_W } from './constants';
import type { SimState, TrapKind, TrapState } from './types';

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
}

export function nextRandom(state: SimState): number {
  let x = state.rngState | 0;
  if (x === 0) {
    x = 0x6d2b79f5;
  }
  x ^= x << 13;
  x ^= x >>> 17;
  x ^= x << 5;
  state.rngState = x >>> 0;
  return state.rngState / 0x100000000;
}

export function pickZoneOneTrap(state: SimState): TrapKind {
  if (state.floor === 1) {
    return 'shopping_cart';
  }
  if (state.floor === 2) {
    return 'wet_floor';
  }
  if (state.floor === 3) {
    return 'security_guard';
  }
  const r = nextRandom(state);
  let pick: TrapKind = r < 0.36 ? 'shopping_cart' : r < 0.68 ? 'wet_floor' : 'security_guard';
  if (pick === state.lastTrapKind) {
    pick =
      pick === 'shopping_cart'
        ? 'security_guard'
        : pick === 'wet_floor'
          ? 'shopping_cart'
          : 'wet_floor';
  }
  return pick;
}
