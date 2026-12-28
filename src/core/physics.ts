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
    pool.push({ kind: 'none', intensity: 0, dirX: 0, dirY: 0 });
  }
  return pool;
}

export function pushEvent(
  state: SimState,
  kind: SimEventKind,
  intensity: number,
  dirX: number,
  dirY: number,
): void {
  const slot = state.events[state.eventCount];
  if (!slot) {
    return;
  }
  slot.kind = kind;
  slot.intensity = intensity;
  slot.dirX = dirX;
  slot.dirY = dirY;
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
    pushEvent(state, 'player_bump', 0.25, bumpedX, bumpedY);
  }
}

export function updatePlayer(state: SimState, input: InputState, dt: number): void {
  const player = state.player;
  const tuning = state.tuning;

  let len = Math.hypot(input.moveX, input.moveY);
  const nx = len > 1 ? input.moveX / len : input.moveX;
  const ny = len > 1 ? input.moveY / len : input.moveY;
  if (len > 0.12) {
    len = Math.max(len, 0.001);
    player.facingX = input.moveX / len;
    player.facingY = input.moveY / len;
  }

  player.vx += nx * tuning.moveAccel * dt;
  player.vy += ny * tuning.moveAccel * dt;

  const damping = Math.exp(-tuning.friction * dt);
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
    pushEvent(state, 'player_bump', 0.35, player.facingX, player.facingY);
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
