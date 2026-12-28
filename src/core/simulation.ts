import {
  cloneTuning,
  DEFAULT_RNG_SEED,
  DEFAULT_TUNING,
  FIXED_DT,
  MAX_FRAME_DT,
  MAX_SUBSTEPS,
  MIN_FLOOR,
  PLAYER_HITBOX_SCALE,
  PLAYER_VISUAL_RADIUS,
  RETRY_LOCKOUT_SECONDS,
} from './constants';
import { updateDoors } from './doors';
import { createEventPool, pushEvent, updatePlayer } from './physics';
import { clearTrap, createTrapState, getZoneForFloor, updateActiveTrap } from './traps';
import type { InputState, SimState, TuningConfig } from './types';

const SCRATCH_INPUT: InputState = {
  moveX: 0,
  moveY: 0,
  closePressed: false,
  closeHeld: false,
  shovePressed: false,
};

export function createSimState(
  tuning: TuningConfig = DEFAULT_TUNING,
  seed: number = DEFAULT_RNG_SEED,
  startFloor: number = MIN_FLOOR,
): SimState {
  const safeFloor = Math.max(MIN_FLOOR, Math.min(99, Math.round(startFloor)));
  return {
    mode: 'playing',
    zone: getZoneForFloor(safeFloor),
    floor: safeFloor,
    bestFloor: safeFloor,
    combo: 0,
    maxCombo: 0,
    score: 0,
    knockoutTimer: 0,
    lastKoTrap: 'none',
    wetSlipTimer: 0,
    buttonsSwapped: false,
    lastTrapKind: 'none',
    trapsCleared: 0,
    guardPryTotal: 0,
    blockedTrapTotal: 0,
    brakeSavesTotal: 0,
    cableSaveUsed: false,
    rngState: seed >>> 0,
    elapsed: 0,
    accumulator: 0,
    tickCount: 0,
    hitStopTimer: 0,
    closeBufferTimer: 0,
    dodgeGraceTimer: 0,
    slamPulse: 0,
    player: {
      x: 0.5,
      y: 0.68,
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
    trap: createTrapState(),
    tuning: cloneTuning(tuning),
    events: createEventPool(),
    eventCount: 0,
  };
}

export function resetRun(state: SimState): void {
  state.mode = 'playing';
  state.floor = MIN_FLOOR;
  state.zone = 1;
  state.combo = 0;
  state.score = 0;
  state.knockoutTimer = 0;
  state.lastKoTrap = 'none';
  state.wetSlipTimer = 0;
  state.buttonsSwapped = false;
  state.lastTrapKind = 'none';
  state.blockedTrapTotal = 0;
  state.cableSaveUsed = false;
  state.elapsed = 0;
  state.accumulator = 0;
  state.tickCount = 0;
  state.hitStopTimer = 0;
  state.closeBufferTimer = 0;
  state.dodgeGraceTimer = 0;
  state.slamPulse = 0;
  state.player.x = 0.5;
  state.player.y = 0.68;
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
  clearTrap(state.trap);
  pushEvent(state, 'run_retry', 0.4, 0, -1, 0.5, 0.5);
}

export function emergencyCableSave(state: SimState): boolean {
  if (state.mode !== 'knocked_out' || state.cableSaveUsed) {
    return false;
  }
  state.cableSaveUsed = true;
  state.mode = 'playing';
  state.knockoutTimer = 0;
  state.wetSlipTimer = 0;
  state.buttonsSwapped = false;
  state.hitStopTimer = 0.06;
  state.player.x = 0.5;
  state.player.y = 0.7;
  state.player.vx = 0;
  state.player.vy = 0;
  state.door.phase = 'closed';
  state.door.openAmount = 0;
  state.door.phaseTimer = 0;
  state.door.cooldownTimer = 0;
  clearTrap(state.trap);
  pushEvent(state, 'brake_saved', 0.85, 0, -1, 0.5, 0.5);
  return true;
}

export function stepSimulation(state: SimState, input: InputState, rawDt: number): void {
  state.eventCount = 0;
  const clampedDt = Math.max(0, Math.min(MAX_FRAME_DT, rawDt));

  if (state.hitStopTimer > 0) {
    state.hitStopTimer = Math.max(0, state.hitStopTimer - clampedDt);
    if (input.closePressed) state.closeBufferTimer = state.tuning.closeBufferTime;
    return;
  }

  if (state.mode !== 'playing') {
    state.knockoutTimer += clampedDt;
    if (
      state.knockoutTimer >= RETRY_LOCKOUT_SECONDS &&
      (input.closePressed || input.shovePressed)
    ) {
      resetRun(state);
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
    updateActiveTrap(state, SCRATCH_INPUT, FIXED_DT);
    SCRATCH_INPUT.closePressed = false;
    SCRATCH_INPUT.shovePressed = false;
    state.accumulator -= FIXED_DT;
    steps += 1;
    if (state.mode !== 'playing') break;
  }
}
