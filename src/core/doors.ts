import { MAX_FLOOR, MIN_FLOOR, SLAM_FLASH_DURATION } from './constants';
import { pushEvent, triggerSquash } from './physics';
import type { InputState, SimState } from './types';

function startClosingDoor(state: SimState, fromBuffer: boolean): void {
  state.door.phase = 'closing';
  state.door.phaseTimer = 0;
  state.door.cooldownTimer = state.tuning.doorCooldown;
  state.closeBufferTimer = 0;
  if (fromBuffer) {
    pushEvent(state, 'buffer_consume', 1, 0, -1);
  }
  pushEvent(state, 'door_close_start', 0.5, 0, -1);
}

export function updateDoors(state: SimState, input: InputState, dt: number): void {
  const door = state.door;
  const tuning = state.tuning;

  if (input.closePressed) {
    state.closeBufferTimer = tuning.closeBufferTime;
  } else if (state.closeBufferTimer > 0) {
    state.closeBufferTimer = Math.max(0, state.closeBufferTimer - dt);
  }

  if (door.cooldownTimer > 0) {
    door.cooldownTimer = Math.max(0, door.cooldownTimer - dt);
  }
  if (door.slamFlashTimer > 0) {
    door.slamFlashTimer = Math.max(0, door.slamFlashTimer - dt);
  }
  if (state.dodgeGraceTimer > 0) {
    state.dodgeGraceTimer = Math.max(0, state.dodgeGraceTimer - dt);
  }
  if (state.slamPulse > 0) {
    state.slamPulse = Math.max(0, state.slamPulse - dt * 4.5);
  }

  door.phaseTimer += dt;
  const wantsClose = state.closeBufferTimer > 0 && door.cooldownTimer <= 0;

  switch (door.phase) {
    case 'closed': {
      door.openAmount = 0;
      if (door.phaseTimer >= tuning.doorClosedHold) {
        door.phase = 'peeking';
        door.phaseTimer = 0;
        pushEvent(state, 'door_peek', 0.6, 0, -1);
      }
      break;
    }
    case 'peeking': {
      const target = 0.22;
      door.openAmount += (target - door.openAmount) * Math.min(1, dt * 8);
      if (wantsClose) {
        door.closedEarlyCount += 1;
        startClosingDoor(state, !input.closePressed);
        break;
      }
      if (door.phaseTimer >= tuning.doorPeekDuration) {
        door.phase = 'open';
        door.phaseTimer = 0;
        pushEvent(state, 'door_open', 0.85, 0, -1);
      }
      break;
    }
    case 'open': {
      door.openAmount = Math.min(1, door.openAmount + tuning.doorOpenSpeed * dt);
      if (wantsClose) {
        startClosingDoor(state, !input.closePressed);
        break;
      }
      if (door.phaseTimer >= tuning.doorOpenDuration) {
        startClosingDoor(state, false);
      }
      break;
    }
    case 'closing': {
      door.openAmount = Math.max(0, door.openAmount - tuning.doorCloseSpeed * dt);
      if (door.openAmount <= 0) {
        door.phase = 'slamming';
        door.phaseTimer = 0;
        door.slamFlashTimer = SLAM_FLASH_DURATION;
        door.lastSlamStrength = tuning.traumaOnSlam;
        state.slamPulse = 1;
        state.hitStopTimer = tuning.hitStopDuration;
        triggerSquash(state, tuning.squashTargetY);
        pushEvent(state, 'door_slam', tuning.traumaOnSlam, 0, 1);
      }
      break;
    }
    case 'slamming': {
      if (door.phaseTimer >= 0.2) {
        door.phase = 'closed';
        door.phaseTimer = 0;
        state.floor = state.floor >= MAX_FLOOR ? MIN_FLOOR : state.floor + 1;
        pushEvent(state, 'floor_advance', 1, 0, -1);
      }
      break;
    }
  }
}
