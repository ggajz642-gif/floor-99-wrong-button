import {
  CABIN_MAX_X,
  CABIN_MAX_Y,
  CABIN_MIN_X,
  CABIN_MIN_Y,
  DODGE_GRACE_SECONDS,
  MAX_EVENTS_PER_STEP,
  SHOVE_COOLDOWN,
  SHOVE_DURATION,
  SHOVE_IMPULSE,
} from './constants';
import type { InputState, SimEvent, SimEventKind, SimState } from './types';

export function createEventPool(): SimEvent[] {
  const pool: SimEvent[] = [];
  for (let i = 0; i < MAX_EVENTS_PER_STEP; i += 1) {
    pool.push({ kind: 'none', intensity: 0, dirX: 0, dirY: 0, x: 0.5, y: 0.5 });
  }
  return pool;
}

export function pushEvent(
  state: SimState,
  kind: SimEventKind,
  intensity: number,
  dirX: number,
  dirY: number,
  x = state.player.x,
  y = state.player.y,
): void {
  const slot = state.events[state.eventCount];
  if (!slot) {
    return;
  }
  slot.kind = kind;
  slot.intensity = intensity;
  slot.dirX = dirX;
  slot.dirY = dirY;
  slot.x = x;
  slot.y = y;
  state.eventCount += 1;
}

export function triggerSquash(state: SimState, targetY: number): void {
  const clampedY = Math.max(0.55, Math.min(1.0, targetY));
  state.player.scaleY = clampedY;
  state.player.scaleX = 1 / clampedY;
  state.player.squashVel = 0;
}

function clampToCabin(state: SimState): void {
  const player = state.player;
  let bumpedX = 0;
  let bumpedY = 0;

  if (player.x < CABIN_MIN_X) {
    player.x = CABIN_MIN_X;
    bumpedX = player.vx < -0.3 ? -1 : 0;
    player.vx *= -0.18;
  } else if (player.x > CABIN_MAX_X) {
    player.x = CABIN_MAX_X;
    bumpedX = player.vx > 0.3 ? 1 : 0;
    player.vx *= -0.18;
  }

  if (player.y < CABIN_MIN_Y) {
    player.y = CABIN_MIN_Y;
    bumpedY = player.vy < -0.3 ? -1 : 0;
    player.vy *= -0.18;
  } else if (player.y > CABIN_MAX_Y) {
    player.y = CABIN_MAX_Y;
    bumpedY = player.vy > 0.3 ? 1 : 0;
    player.vy *= -0.18;
  }

  if (bumpedX !== 0 || bumpedY !== 0) {
    triggerSquash(state, Math.min(0.86, state.tuning.squashTargetY + 0.08));
    pushEvent(state, 'player_bump', 0.25, bumpedX, bumpedY, player.x, player.y);
  }
}

export function updatePlayer(state: SimState, input: InputState, dt: number): void {
  const player = state.player;
  const tuning = state.tuning;

  if (state.wetSlipTimer > 0) {
    state.wetSlipTimer = Math.max(0, state.wetSlipTimer - dt);
  }

  const isSlipping = state.wetSlipTimer > 0;
  const inputScale = isSlipping ? -0.78 : 1;
  const rawX = input.moveX * inputScale;
  const rawY = input.moveY * inputScale;

  let len = Math.hypot(rawX, rawY);
  const nx = len > 1 ? rawX / len : rawX;
  const ny = len > 1 ? rawY / len : rawY;
  if (len > 0.12) {
    len = Math.max(len, 0.001);
    player.facingX = rawX / len;
    player.facingY = rawY / len;
  }

  const accel = isSlipping ? tuning.moveAccel * 0.72 : tuning.moveAccel;
  player.vx += nx * accel * dt;
  player.vy += ny * accel * dt;

  const friction = isSlipping ? tuning.friction * 0.14 : tuning.friction;
  const damping = Math.exp(-friction * dt);
  if (Math.abs(nx) < 0.05) {
    player.vx *= damping;
  }
  if (Math.abs(ny) < 0.05) {
    player.vy *= damping;
  }

  if (player.shoveCooldown > 0) {
    player.shoveCooldown = Math.max(0, player.shoveCooldown - dt);
  }
  if (player.shoveTimer > 0) {
    player.shoveTimer = Math.max(0, player.shoveTimer - dt);
  }
  if (input.shovePressed && player.shoveCooldown <= 0) {
    player.vx += player.facingX * SHOVE_IMPULSE;
    player.vy += player.facingY * SHOVE_IMPULSE;
    player.shoveTimer = SHOVE_DURATION;
    player.shoveCooldown = SHOVE_COOLDOWN;
    state.dodgeGraceTimer = DODGE_GRACE_SECONDS;
    triggerSquash(state, tuning.squashTargetY);
    pushEvent(state, 'player_bump', 0.35, player.facingX, player.facingY, player.x, player.y);
  }

  const speed = Math.hypot(player.vx, player.vy);
  const speedCap = player.shoveTimer > 0 ? tuning.maxSpeed * 1.55 : tuning.maxSpeed;
  if (speed > speedCap) {
    const scale = speedCap / speed;
    player.vx *= scale;
    player.vy *= scale;
  }

  player.x += player.vx * dt;
  player.y += player.vy * dt;
  clampToCabin(state);

  const diff = 1 - player.scaleY;
  player.squashVel += diff * tuning.squashSpring * 12 * dt;
  player.squashVel *= Math.exp(-tuning.squashSpring * 0.9 * dt);
  player.scaleY = Math.max(0.6, Math.min(1.25, player.scaleY + player.squashVel * dt));
  player.scaleX = 1 / player.scaleY;
}
