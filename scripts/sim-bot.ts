import {
  CABIN_MAX_X,
  CABIN_MAX_Y,
  CABIN_MIN_X,
  CABIN_MIN_Y,
  DEFAULT_TUNING,
  FIXED_DT,
} from '../src/core/constants';
import { createSimState, stepSimulation } from '../src/core/simulation';
import type { InputState, SimState, TrapKind } from '../src/core/types';

type ActiveTrap = Exclude<TrapKind, 'none'>;
type SkillTier = 'clumsy' | 'average' | 'pro';

const ALL_TRAPS: ReadonlyArray<ActiveTrap> = [
  'shopping_cart',
  'wet_floor',
  'security_guard',
  'tray_volley',
  'fake_exit',
  'grease_flood',
  'pinball_bumper',
  'reversed_buttons',
  'crosswind_gust',
  'cable_snap',
];

const START_FLOORS: ReadonlyArray<number> = [1, 26, 51, 76];
const TOTAL_RUNS = 1000;
const MAX_TICKS_PER_RUN = 60 * 240;
const MAX_DOOR_PHASE_DWELL_SECONDS = 8.0;

function chooseInput(state: SimState, tier: SkillTier, tick: number, out: InputState): void {
  out.moveX = 0;
  out.moveY = 0;
  out.closePressed = false;
  out.closeHeld = false;
  out.shovePressed = false;

  const trap = state.trap;
  const reactionFrames = tier === 'pro' ? 6 : tier === 'average' ? 20 : 48;

  if (trap.kind === 'grease_flood' && (trap.telegraphed || trap.active)) {
    out.moveX = state.player.x < 0.5 ? -1 : 1;
  } else if (trap.kind === 'crosswind_gust' && (trap.telegraphed || trap.active)) {
    out.moveY = 1;
    out.moveX = -trap.windDir * 0.35;
  } else if (trap.kind === 'shopping_cart' || trap.kind === 'tray_volley') {
    const safeX = trap.laneX < 0.5 ? 0.86 : 0.14;
    if (tier !== 'clumsy' || tick % 2 === 0) {
      out.moveX = Math.abs(safeX - state.player.x) > 0.04 ? Math.sign(safeX - state.player.x) : 0;
    }
  } else if (trap.kind === 'pinball_bumper' && trap.active) {
    const dx = state.player.x - trap.x;
    const dy = state.player.y - trap.y;
    out.moveX = Math.abs(dx) > 0.02 ? Math.sign(dx) : 1;
    out.moveY = Math.abs(dy) > 0.02 ? Math.sign(dy) : 0;
  } else if (trap.kind === 'wet_floor' && trap.active && tier !== 'clumsy') {
    const safeX = trap.laneX < 0.5 ? 0.85 : 0.15;
    out.moveX = Math.sign(safeX - state.player.x);
    out.moveY = state.player.y < 0.72 ? 1 : 0;
  } else if (state.player.y < 0.62) {
    out.moveY = 1;
  }

  if (
    trap.kind === 'cable_snap' &&
    trap.active &&
    !trap.brakeResolved &&
    trap.brakeLeadTimer <= 0
  ) {
    if (tier !== 'clumsy' || trap.brakeWindowTimer < 0.25) {
      out.shovePressed = true;
    }
    return;
  }

  const phaseFrames = Math.round(state.door.phaseTimer / FIXED_DT);
  const canClose = state.door.phase === 'peeking' || state.door.phase === 'open';
  if (canClose && state.door.cooldownTimer <= 0) {
    const shouldPress =
      (trap.kind === 'security_guard' &&
        trap.guardPryCount === 0 &&
        (tier !== 'clumsy' || phaseFrames % 24 === 0)) ||
      (state.door.phase === 'peeking' && tier === 'pro' && phaseFrames >= reactionFrames) ||
      (state.door.phase === 'open' && phaseFrames >= reactionFrames);
    if (shouldPress) {
      if (state.buttonsSwapped) {
        out.shovePressed = true;
      } else {
        out.closePressed = true;
      }
    }
  }
  out.closeHeld = out.closePressed;
}

function assertInvariants(state: SimState, runIndex: number, tick: number): void {
  for (const val of [
    state.player.x,
    state.player.y,
    state.player.vx,
    state.player.vy,
    state.door.openAmount,
    state.elapsed,
  ]) {
    if (!Number.isFinite(val)) {
      throw new Error(`Soft-lock/NaN in run ${runIndex} tick ${tick}.`);
    }
  }
  if (
    state.player.x < CABIN_MIN_X - 0.001 ||
    state.player.x > CABIN_MAX_X + 0.001 ||
    state.player.y < CABIN_MIN_Y - 0.001 ||
    state.player.y > CABIN_MAX_Y + 0.001
  ) {
    throw new Error(`Bounds escape in run ${runIndex} tick ${tick}.`);
  }
  if (state.mode === 'playing' && state.door.phaseTimer > MAX_DOOR_PHASE_DWELL_SECONDS) {
    throw new Error(`Door soft-lock in run ${runIndex}: stuck in ${state.door.phase}.`);
  }
}

function main(): void {
  const tiers: ReadonlyArray<SkillTier> = ['clumsy', 'average', 'pro'];
  const trapSeen: Record<ActiveTrap, number> = {
    shopping_cart: 0,
    wet_floor: 0,
    security_guard: 0,
    tray_volley: 0,
    fake_exit: 0,
    grease_flood: 0,
    pinball_bumper: 0,
    reversed_buttons: 0,
    crosswind_gust: 0,
    cable_snap: 0,
  };
  let maxDoorDwell = 0;
  let victories = 0;
  let knockouts = 0;
  let maxFloorReached = 0;
  let brakeSaves = 0;
  let guardPries = 0;
  let blockedTraps = 0;

  const input: InputState = {
    moveX: 0,
    moveY: 0,
    closePressed: false,
    closeHeld: false,
    shovePressed: false,
  };

  for (let r = 0; r < TOTAL_RUNS; r += 1) {
    const tier = tiers[r % tiers.length] ?? 'average';
    const startFloor = START_FLOORS[Math.floor(r / tiers.length) % START_FLOORS.length] ?? 1;
    const seed = 0x2468ace1 ^ Math.imul(r + 1, 0x9e3779b1);
    const state = createSimState(DEFAULT_TUNING, seed, startFloor);

    let lastFloor = state.floor;
    let floorTicks = 0;
    for (let t = 0; t < MAX_TICKS_PER_RUN; t += 1) {
      chooseInput(state, tier, t, input);
      stepSimulation(state, input, FIXED_DT);
      assertInvariants(state, r, t);
      if (state.door.phaseTimer > maxDoorDwell) maxDoorDwell = state.door.phaseTimer;
      for (let i = 0; i < state.eventCount; i += 1) {
        const ev = state.events[i];
        if (ev?.kind === 'trap_telegraph' && state.trap.kind !== 'none') {
          trapSeen[state.trap.kind] += 1;
        }
      }
      if (state.floor !== lastFloor) {
        lastFloor = state.floor;
        floorTicks = 0;
      } else {
        floorTicks += 1;
        if (state.mode === 'playing' && floorTicks > 60 * 14) {
          throw new Error(`Progression soft-lock in run ${r}: stuck on floor ${state.floor}`);
        }
      }
      if (state.mode !== 'playing') break;
    }

    maxFloorReached = Math.max(maxFloorReached, state.bestFloor);
    brakeSaves += state.brakeSavesTotal;
    guardPries += state.guardPryTotal;
    blockedTraps += state.blockedTrapTotal;
    if (state.mode === 'victory') victories += 1;
    else if (state.mode === 'knocked_out') knockouts += 1;
  }

  for (const kind of ALL_TRAPS) {
    if (trapSeen[kind] === 0) {
      throw new Error(`Trap ${kind} never spawned across ${TOTAL_RUNS} runs.`);
    }
  }
  if (maxFloorReached < 99) {
    throw new Error(
      `Floor 99 was never reached across ${TOTAL_RUNS} runs (max=${maxFloorReached}).`,
    );
  }

  console.log(
    `Sim-bot passed ${TOTAL_RUNS} runs across all 4 zones & 99 floors (0 soft-locks, max dwell ${maxDoorDwell.toFixed(2)}s).`,
  );
  console.log(
    `  wins=${victories} ko=${knockouts} maxFL=${maxFloorReached} blocked=${blockedTraps} guardPries=${guardPries} brakeSaves=${brakeSaves}`,
  );
  console.log(`  traps: ${ALL_TRAPS.map((k) => `${k}=${trapSeen[k]}`).join(' ')}`);
}

main();
