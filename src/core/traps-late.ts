import {
  CABIN_MAX_X,
  CABIN_MAX_Y,
  CABIN_MIN_X,
  CABIN_MIN_Y,
  CABLE_SNAP_BRAKE_WINDOW,
  CABLE_SNAP_LEAD_SECONDS,
  GREASE_SAFE_RAIL_MARGIN,
  MIN_FLOOR,
  PINBALL_RADIUS,
  TRAY_RADIUS,
  WIND_GUST_ACCEL,
} from './constants';
import { pushEvent, triggerSquash } from './physics';
import { nextRandom } from './trap-director';
import type { InputState, SimState, TrapKind } from './types';

export function setupLateTrapTelegraph(state: SimState, kind: TrapKind): void {
  const trap = state.trap;
  if (kind === 'tray_volley') {
    trap.radius = TRAY_RADIUS;
    trap.secondaryX = trap.laneX < 0.5 ? trap.laneX + 0.34 : trap.laneX - 0.34;
    trap.secondaryY = -0.18;
  } else if (kind === 'pinball_bumper') {
    trap.radius = PINBALL_RADIUS;
  } else if (kind === 'reversed_buttons') {
    state.buttonsSwapped = true;
    pushEvent(state, 'button_swap', 0.7, 0, -1, 0.9, 0.25);
  } else if (kind === 'crosswind_gust') {
    trap.windDir = nextRandom(state) < 0.5 ? -1 : 1;
  } else if (kind === 'cable_snap') {
    trap.brakeLeadTimer = CABLE_SNAP_LEAD_SECONDS;
    trap.brakeWindowTimer = CABLE_SNAP_BRAKE_WINDOW;
    trap.brakeResolved = false;
    trap.dropFloors = 3;
  }
}

export function activateLateTrap(state: SimState, escalation: number): void {
  const trap = state.trap;
  if (trap.kind === 'tray_volley') {
    trap.x = trap.laneX;
    trap.y = 0.05;
    trap.vy = 1.24 * escalation;
    trap.secondaryY = -0.22;
    trap.secondaryVy = 1.18 * escalation;
  } else if (trap.kind === 'fake_exit') {
    trap.x = 0.5;
    trap.y = 0.14;
  } else if (trap.kind === 'grease_flood') {
    trap.floodLevel = 0.06;
    trap.vy = 0.28 * escalation;
  } else if (trap.kind === 'pinball_bumper') {
    trap.x = trap.laneX;
    trap.y = 0.12;
    trap.vx = (nextRandom(state) < 0.5 ? -1 : 1) * 0.74 * escalation;
    trap.vy = 0.72 * escalation;
  } else if (trap.kind === 'cable_snap') {
    state.floor = Math.max(MIN_FLOOR, state.floor - trap.dropFloors);
    trap.brakeLeadTimer = CABLE_SNAP_LEAD_SECONDS;
    trap.brakeWindowTimer = CABLE_SNAP_BRAKE_WINDOW;
  }
}

export function updateLateTrap(
  state: SimState,
  input: InputState,
  dt: number,
  onKo: (cause: TrapKind) => void,
): void {
  const trap = state.trap;
  const player = state.player;

  if (trap.kind === 'tray_volley') {
    trap.y += trap.vy * dt;
    trap.secondaryY += trap.secondaryVy * dt;
    const onHandrail = player.x <= 0.16 || player.x >= 0.84;
    const hitScale = onHandrail ? 0.58 : 0.78;
    const d1 = Math.hypot(player.x - trap.x, player.y - trap.y);
    const d2 = Math.hypot(player.x - trap.secondaryX, player.y - trap.secondaryY);
    if (
      d1 < player.hitboxRadius + trap.radius * hitScale ||
      d2 < player.hitboxRadius + trap.radius * hitScale
    ) {
      onKo('tray_volley');
    } else if (trap.y > 1.25 && trap.secondaryY > 1.25) {
      trap.active = false;
    }
    return;
  }

  if (trap.kind === 'fake_exit') {
    trap.cutoutWobble += dt * 11;
    if (player.y < 0.22 && Math.abs(player.x - 0.5) < 0.28 && state.door.openAmount > 0.45) {
      onKo('fake_exit');
    }
    return;
  }

  if (trap.kind === 'grease_flood') {
    trap.floodLevel = Math.min(0.72, trap.floodLevel + trap.vy * dt);
    const onSafeRail =
      player.x <= GREASE_SAFE_RAIL_MARGIN || player.x >= 1 - GREASE_SAFE_RAIL_MARGIN;
    const hazardTopY = 1 - trap.floodLevel;
    if (!onSafeRail && player.y > hazardTopY + 0.05) {
      onKo('grease_flood');
    }
    return;
  }

  if (trap.kind === 'pinball_bumper') {
    trap.x += trap.vx * dt;
    trap.y += trap.vy * dt;
    if (trap.x < CABIN_MIN_X + trap.radius) {
      trap.x = CABIN_MIN_X + trap.radius;
      trap.vx = Math.abs(trap.vx);
    } else if (trap.x > CABIN_MAX_X - trap.radius) {
      trap.x = CABIN_MAX_X - trap.radius;
      trap.vx = -Math.abs(trap.vx);
    }
    if (trap.y < CABIN_MIN_Y + trap.radius * 0.5) {
      trap.y = CABIN_MIN_Y + trap.radius * 0.5;
      trap.vy = Math.abs(trap.vy);
    } else if (trap.y > CABIN_MAX_Y - trap.radius * 0.5) {
      trap.y = CABIN_MAX_Y - trap.radius * 0.5;
      trap.vy = -Math.abs(trap.vy);
    }
    const dist = Math.hypot(player.x - trap.x, player.y - trap.y);
    if (dist < player.hitboxRadius + trap.radius * 0.78) {
      onKo('pinball_bumper');
    }
    return;
  }

  if (trap.kind === 'crosswind_gust') {
    player.vy -= WIND_GUST_ACCEL * dt;
    player.vx += trap.windDir * 0.55 * dt;
    if (
      player.y <= CABIN_MIN_Y + 0.015 &&
      state.door.openAmount > 0.45 &&
      Math.abs(player.x - 0.5) < 0.4
    ) {
      onKo('crosswind_gust');
    }
    return;
  }

  if (trap.kind === 'cable_snap' && !trap.brakeResolved) {
    if (trap.brakeLeadTimer > 0) {
      trap.brakeLeadTimer = Math.max(0, trap.brakeLeadTimer - dt);
      return;
    }
    if (input.shovePressed) {
      trap.brakeResolved = true;
      trap.blocked = true;
      trap.active = false;
      state.brakeSavesTotal += 1;
      state.floor = Math.min(99, state.floor + trap.dropFloors);
      state.hitStopTimer = 0.06;
      triggerSquash(state, 0.76);
      pushEvent(state, 'brake_saved', 0.9, 0, -1, 0.5, 0.5);
      return;
    }
    trap.brakeWindowTimer = Math.max(0, trap.brakeWindowTimer - dt);
    if (trap.brakeWindowTimer <= 0) {
      onKo('cable_snap');
    }
  }
}
