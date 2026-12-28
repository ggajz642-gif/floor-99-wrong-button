import {
  CABIN_MIN_Y,
  CART_RADIUS,
  GUARD_PRY_COOLDOWN,
  GUARD_PRY_OPEN_TARGET,
  GUARD_REACH_RATE,
  KO_HIT_STOP_SECONDS,
  PUDDLE_HALF_H,
  PUDDLE_HALF_W,
  WET_SLIP_DURATION,
} from './constants';
import { pushEvent, triggerSquash } from './physics';
import {
  clearTrap,
  createTrapState,
  getZoneForFloor,
  nextRandom,
  pickTrapForFloor,
} from './trap-director';
import { activateLateTrap, setupLateTrapTelegraph, updateLateTrap } from './traps-late';
import type { InputState, SimState, TrapKind } from './types';

export { clearTrap, createTrapState, getZoneForFloor, nextRandom };

export function telegraphTrapForFloor(state: SimState): void {
  const trap = state.trap;
  clearTrap(trap);
  state.buttonsSwapped = false;
  const kind = pickTrapForFloor(state);
  trap.kind = kind;
  trap.telegraphed = true;
  state.lastTrapKind = kind;

  const rLane = nextRandom(state);
  trap.laneX = 0.24 + rLane * 0.52;
  trap.x = trap.laneX;
  trap.y = 0.04;
  trap.radius = CART_RADIUS;

  if (kind === 'security_guard') {
    trap.guardPryCount = 1;
    trap.guardReach = 0.16;
  } else if (kind === 'wet_floor') {
    trap.puddleHalfW = PUDDLE_HALF_W;
    trap.puddleHalfH = PUDDLE_HALF_H;
  } else {
    setupLateTrapTelegraph(state, kind);
  }

  pushEvent(state, 'trap_telegraph', 0.6, 0, -1, trap.laneX, 0.08);
}

export function activateTrap(state: SimState): void {
  const trap = state.trap;
  if (trap.kind === 'none' || trap.blocked) return;
  trap.active = true;
  const escalation = 1 + Math.min(0.45, state.floor * 0.012);

  if (trap.kind === 'shopping_cart') {
    trap.x = trap.laneX;
    trap.y = 0.06;
    trap.vy = 0.88 * escalation;
  } else if (trap.kind === 'wet_floor') {
    trap.x = trap.laneX;
    trap.y = 0.06;
    trap.vy = 0.58 * escalation;
  } else if (trap.kind === 'security_guard') {
    trap.x = trap.laneX;
    trap.y = 0.1;
    trap.guardReach = Math.max(trap.guardReach, 0.26);
  } else {
    activateLateTrap(state, escalation);
  }

  pushEvent(state, 'trap_spawn', 0.8, 0, 1, trap.x, 0.1);
}

export function tryBlockTrapOnEarlyClose(state: SimState): void {
  const trap = state.trap;
  if (
    trap.kind === 'shopping_cart' ||
    trap.kind === 'wet_floor' ||
    trap.kind === 'tray_volley' ||
    trap.kind === 'pinball_bumper'
  ) {
    if (!trap.active || trap.y < 0.22) {
      trap.blocked = true;
      trap.active = false;
      state.blockedTrapTotal += 1;
      pushEvent(state, 'trap_blocked', 0.85, 0, -1, trap.x, 0.14);
    }
  }
}

export function tryGuardPryOpen(state: SimState): boolean {
  const trap = state.trap;
  if (
    trap.kind !== 'security_guard' ||
    trap.blocked ||
    trap.guardPryCount <= 0 ||
    state.door.openAmount > 0.48
  ) {
    return false;
  }

  trap.guardPryCount -= 1;
  trap.guardPryFlash = 0.35;
  trap.guardReach = Math.max(trap.guardReach, 0.52);
  trap.active = true;
  state.guardPryTotal += 1;
  state.door.phase = 'open';
  state.door.phaseTimer = Math.min(state.door.phaseTimer, state.tuning.doorOpenDuration * 0.45);
  state.door.openAmount = GUARD_PRY_OPEN_TARGET;
  state.door.cooldownTimer = GUARD_PRY_COOLDOWN;
  state.closeBufferTimer = 0;
  pushEvent(state, 'trap_guard_pry', 0.78, 0, 1, trap.laneX, 0.12);
  return true;
}

export function triggerKnockout(state: SimState, cause: TrapKind): void {
  if (state.mode !== 'playing') return;
  state.mode = 'knocked_out';
  state.knockoutTimer = 0;
  state.lastKoTrap = cause;
  state.hitStopTimer = KO_HIT_STOP_SECONDS;
  state.bestFloor = Math.max(state.bestFloor, state.floor);
  triggerSquash(state, 0.68);
  pushEvent(state, 'player_ko', 1, 0, 1, state.player.x, state.player.y);
}

export function updateActiveTrap(state: SimState, input: InputState, dt: number): void {
  const trap = state.trap;
  const player = state.player;
  if (trap.guardPryFlash > 0) {
    trap.guardPryFlash = Math.max(0, trap.guardPryFlash - dt);
  }
  if (!trap.active || trap.blocked || state.mode !== 'playing') return;

  const escalation = 1 + Math.min(0.42, state.floor * 0.01);
  if (trap.kind === 'shopping_cart') {
    trap.y += trap.vy * dt;
    if (
      Math.hypot(player.x - trap.x, player.y - trap.y) <
      player.hitboxRadius + trap.radius * 0.76
    ) {
      triggerKnockout(state, 'shopping_cart');
    } else if (trap.y > 1.18) {
      trap.active = false;
    }
  } else if (trap.kind === 'wet_floor') {
    trap.y = Math.min(0.46, trap.y + trap.vy * dt);
    if (
      Math.abs(player.x - trap.x) < trap.puddleHalfW &&
      Math.abs(player.y - trap.y) < trap.puddleHalfH
    ) {
      if (state.wetSlipTimer <= 0.1) pushEvent(state, 'wet_slip', 0.55, 0, 1, player.x, player.y);
      state.wetSlipTimer = WET_SLIP_DURATION;
    }
    if (
      state.wetSlipTimer > 0 &&
      player.y <= CABIN_MIN_Y + 0.015 &&
      state.door.openAmount > 0.55 &&
      Math.abs(player.x - 0.5) < 0.36
    ) {
      triggerKnockout(state, 'wet_floor');
    }
  } else if (trap.kind === 'security_guard') {
    if (state.door.phase === 'open' || state.door.phase === 'peeking') {
      trap.guardReach = Math.min(1, trap.guardReach + GUARD_REACH_RATE * escalation * dt);
      if (trap.guardReach >= 1) triggerKnockout(state, 'security_guard');
    }
  } else {
    updateLateTrap(state, input, dt, (cause) => triggerKnockout(state, cause));
  }
}
