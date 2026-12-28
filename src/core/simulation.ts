import {
  cloneTuning,
  DEFAULT_TUNING,
  FIXED_DT,
  MAX_FRAME_DT,
  MAX_SUBSTEPS,
  MIN_FLOOR,
  PLAYER_HITBOX_SCALE,
  PLAYER_VISUAL_RADIUS,
} from './constants';
import { updateDoors } from './doors';
import { createEventPool, updatePlayer } from './physics';
import type { InputState, SimState, TuningConfig } from './types';

const SCRATCH_INPUT: InputState = {
  moveX: 0,
  moveY: 0,
  closePressed: false,
  closeHeld: false,
  shovePressed: false,
};

export function createSimState(tuning: TuningConfig = DEFAULT_TUNING): SimState {
  return {
    floor: MIN_FLOOR,
    elapsed: 0,
    accumulator: 0,
    tickCount: 0,
    hitStopTimer: 0,
    closeBufferTimer: 0,
    dodgeGraceTimer: 0,
    slamPulse: 0,
    player: {
      x: 0.5,
      y: 0.62,
      vx: 0,
      vy: 0,
      facingX: 0,
      facingY: -1,
      visualRadius: PLAYER_VISUAL_RADIUS,
      hitboxRadius: PLAYER_VISUAL_RADIUS * PLAYER_HITBOX_SCALE,
      scaleX: 1,
      scaleY: 1,
      squashVel: 0,
      shoveTimer: 0,
      shoveCooldown: 0,
    },
    door: {
      phase: 'closed',
      openAmount: 0,
      phaseTimer: 0,
      cooldownTimer: 0,
      slamFlashTimer: 0,
      lastSlamStrength: 0,
      closedEarlyCount: 0,
    },
    tuning: cloneTuning(tuning),
    events: createEventPool(),
    eventCount: 0,
  };
}

export function resetSimState(state: SimState): void {
  state.floor = MIN_FLOOR;
  state.elapsed = 0;
  state.accumulator = 0;
  state.tickCount = 0;
  state.hitStopTimer = 0;
  state.closeBufferTimer = 0;
  state.dodgeGraceTimer = 0;
  state.slamPulse = 0;
  state.player.x = 0.5;
  state.player.y = 0.62;
  state.player.vx = 0;
  state.player.vy = 0;
  state.player.facingX = 0;
  state.player.facingY = -1;
  state.player.scaleX = 1;
  state.player.scaleY = 1;
  state.player.squashVel = 0;
  state.player.shoveTimer = 0;
  state.player.shoveCooldown = 0;
  state.door.phase = 'closed';
  state.door.openAmount = 0;
  state.door.phaseTimer = 0;
  state.door.cooldownTimer = 0;
  state.door.slamFlashTimer = 0;
  state.door.lastSlamStrength = 0;
  state.door.closedEarlyCount = 0;
  state.eventCount = 0;
}

export function stepSimulation(state: SimState, input: InputState, rawDt: number): void {
  state.eventCount = 0;
  const clampedDt = Math.max(0, Math.min(MAX_FRAME_DT, rawDt));

  if (state.hitStopTimer > 0) {
    state.hitStopTimer = Math.max(0, state.hitStopTimer - clampedDt);
    if (input.closePressed) {
      state.closeBufferTimer = state.tuning.closeBufferTime;
    }
    return;
  }

  state.accumulator += clampedDt;
  let steps = 0;
  SCRATCH_INPUT.moveX = input.moveX;
  SCRATCH_INPUT.moveY = input.moveY;
  SCRATCH_INPUT.closePressed = input.closePressed;
  SCRATCH_INPUT.closeHeld = input.closeHeld;
  SCRATCH_INPUT.shovePressed = input.shovePressed;

  while (state.accumulator >= FIXED_DT && steps < MAX_SUBSTEPS) {
    state.elapsed += FIXED_DT;
    state.tickCount += 1;
    updatePlayer(state, SCRATCH_INPUT, FIXED_DT);
    updateDoors(state, SCRATCH_INPUT, FIXED_DT);
    SCRATCH_INPUT.closePressed = false;
    SCRATCH_INPUT.shovePressed = false;
    state.accumulator -= FIXED_DT;
    steps += 1;
  }
}
