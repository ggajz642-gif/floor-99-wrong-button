import { MAX_FLOOR, SLAM_FLASH_DURATION } from './constants';
import { pushEvent, triggerSquash } from './physics';
import {
  activateTrap,
  clearTrap,
  getZoneForFloor,
  telegraphTrapForFloor,
  tryBlockTrapOnEarlyClose,
  tryGuardPryOpen,
} from './traps';
import type { InputState, SimState } from './types';

function startClosingDoor(state: SimState, fromBuffer: boolean): void {
  state.door.phase = 'closing';
  state.door.phaseTimer = 0;
  state.door.cooldownTimer = state.tuning.doorCooldown;
  state.closeBufferTimer = 0;
  tryBlockTrapOnEarlyClose(state);
  if (fromBuffer) pushEvent(state, 'buffer_consume', 1, 0, -1, 0.5, 0.08);
  pushEvent(state, 'door_close_start', 0.5, 0, -1, 0.5, 0.08);
}

export function updateDoors(state: SimState, input: InputState, dt: number): void {
  const door = state.door;
  const tuning = state.tuning;

  const effectiveClose = state.buttonsSwapped ? input.shovePressed : input.closePressed;
  const wrongButtonPressed = state.buttonsSwapped && input.closePressed;

  if (
    wrongButtonPressed &&
    (door.phase === 'peeking' || door.phase === 'open' || door.phase === 'closing')
  ) {
    door.phase = 'open';
    door.openAmount = Math.min(1, door.openAmount + 0.35);
    pushEvent(state, 'button_swap', 0.55, 0, 1, 0.9, 0.25);
  }

  if (effectiveClose) {
    state.closeBufferTimer = tuning.closeBufferTime;
  } else if (state.closeBufferTimer > 0) {
    state.closeBufferTimer = Math.max(0, state.closeBufferTimer - dt);
  }

  if (door.cooldownTimer > 0) door.cooldownTimer = Math.max(0, door.cooldownTimer - dt);
  if (door.slamFlashTimer > 0) door.slamFlashTimer = Math.max(0, door.slamFlashTimer - dt);
  if (state.dodgeGraceTimer > 0) state.dodgeGraceTimer = Math.max(0, state.dodgeGraceTimer - dt);
  if (state.slamPulse > 0) state.slamPulse = Math.max(0, state.slamPulse - dt * 4.5);

  door.phaseTimer += dt;
  const wantsClose = state.closeBufferTimer > 0 && door.cooldownTimer <= 0;

  switch (door.phase) {
    case 'closed': {
      door.openAmount = 0;
      if (door.phaseTimer >= tuning.doorClosedHold) {
        door.phase = 'peeking';
        door.phaseTimer = 0;
        telegraphTrapForFloor(state);
        pushEvent(state, 'door_peek', 0.6, 0, -1, 0.5, 0.06);
      }
      break;
    }
    case 'peeking': {
      const target = 0.24;
      door.openAmount += (target - door.openAmount) * Math.min(1, dt * 8);
      if (wantsClose) {
        door.closedEarlyCount += 1;
        startClosingDoor(state, !effectiveClose);
        break;
      }
      if (door.phaseTimer >= tuning.doorPeekDuration) {
        door.phase = 'open';
        door.phaseTimer = 0;
        activateTrap(state);
        pushEvent(state, 'door_open', 0.85, 0, -1, 0.5, 0.06);
      }
      break;
    }
    case 'open': {
      door.openAmount = Math.min(1, door.openAmount + tuning.doorOpenSpeed * dt);
      if (wantsClose && !(state.trap.kind === 'cable_snap' && !state.trap.brakeResolved)) {
        startClosingDoor(state, !effectiveClose);
        break;
      }
      if (door.phaseTimer >= tuning.doorOpenDuration) {
        startClosingDoor(state, false);
      }
      break;
    }
    case 'closing': {
      door.openAmount = Math.max(0, door.openAmount - tuning.doorCloseSpeed * dt);
      if (tryGuardPryOpen(state)) break;
      if (door.openAmount <= 0) {
        door.phase = 'slamming';
        door.phaseTimer = 0;
        door.slamFlashTimer = SLAM_FLASH_DURATION;
        door.lastSlamStrength = tuning.traumaOnSlam;
        state.slamPulse = 1;
        state.hitStopTimer = tuning.hitStopDuration;
        triggerSquash(state, tuning.squashTargetY);
        pushEvent(state, 'door_slam', tuning.traumaOnSlam, 0, 1, 0.5, 0.08);
      }
      break;
    }
    case 'slamming': {
      if (door.phaseTimer >= 0.2) {
        door.phase = 'closed';
        door.phaseTimer = 0;
        state.trapsCleared += 1;
        state.combo += 1;
        state.maxCombo = Math.max(state.maxCombo, state.combo);
        state.score += 100 * state.combo;
        state.buttonsSwapped = false;
        clearTrap(state.trap);
        if (state.floor >= MAX_FLOOR) {
          state.bestFloor = MAX_FLOOR;
          state.mode = 'victory';
          state.knockoutTimer = 0;
          pushEvent(state, 'victory', 1, 0, -1, 0.5, 0.5);
        } else {
          state.floor += 1;
          state.zone = getZoneForFloor(state.floor);
          state.bestFloor = Math.max(state.bestFloor, state.floor);
          pushEvent(state, 'floor_advance', 1, 0, -1, 0.5, 0.08);
        }
      }
      break;
    }
  }
}
