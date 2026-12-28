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

type SkillTier = 'novice' | 'average' | 'skilled';

const TOTAL_RUNS = 1000;
const MAX_TICKS_PER_RUN = 60 * 120;
const MAX_DOOR_PHASE_DWELL_SECONDS = 8.0;

interface BotSummary {
  runs: number;
  floorSum: number;
  maxFloor: number;
  victories: number;
  knockouts: number;
  guardPries: number;
  blockedTraps: number;
  maxDoorDwell: number;
  trapSeen: Record<Exclude<TrapKind, 'none'>, number>;
  koByTrap: Record<Exclude<TrapKind, 'none'>, number>;
}

function createSummary(): BotSummary {
  return {
    runs: 0,
    floorSum: 0,
    maxFloor: 0,
    victories: 0,
    knockouts: 0,
    guardPries: 0,
    blockedTraps: 0,
    maxDoorDwell: 0,
    trapSeen: { shopping_cart: 0, wet_floor: 0, security_guard: 0 },
    koByTrap: { shopping_cart: 0, wet_floor: 0, security_guard: 0 },
  };
}

function chooseInput(state: SimState, tier: SkillTier, tick: number, out: InputState): void {
  out.moveX = 0;
  out.moveY = 0;
  out.closePressed = false;
  out.closeHeld = false;
  out.shovePressed = false;

  const reactionFrames = tier === 'skilled' ? 8 : tier === 'average' ? 24 : 52;
  const dodgeEnabled = tier !== 'novice' || tick % 3 === 0;

  if (
    dodgeEnabled &&
    state.trap.kind === 'shopping_cart' &&
    (state.trap.telegraphed || state.trap.active)
  ) {
    const safeX = state.trap.laneX < 0.5 ? 0.8 : 0.2;
    const dx = safeX - state.player.x;
    out.moveX = Math.abs(dx) > 0.04 ? Math.sign(dx) : 0;
    if (tier === 'skilled' && Math.abs(dx) > 0.25 && state.player.shoveCooldown <= 0) {
      out.shovePressed = true;
    }
  } else if (state.trap.kind === 'wet_floor' && state.trap.active && tier !== 'novice') {
    const safeX = state.trap.laneX < 0.5 ? 0.84 : 0.16;
    const dx = safeX - state.player.x;
    out.moveX = Math.abs(dx) > 0.04 ? Math.sign(dx) : 0;
    out.moveY = state.player.y < 0.72 ? 1 : 0;
  } else if (state.player.y < 0.62) {
    out.moveY = 1;
  }

  const phaseFrames = Math.round(state.door.phaseTimer / FIXED_DT);
  const canClose = state.door.phase === 'peeking' || state.door.phase === 'open';
  if (canClose) {
    if (
      state.trap.kind === 'security_guard' &&
      state.trap.guardPryCount === 0 &&
      state.door.cooldownTimer <= 0
    ) {
      if (tier !== 'novice' || phaseFrames % 28 === 0) {
        out.closePressed = true;
      }
    } else if (
      state.door.phase === 'peeking' &&
      tier === 'skilled' &&
      phaseFrames >= reactionFrames
    ) {
      out.closePressed = true;
    } else if (state.door.phase === 'open' && phaseFrames >= reactionFrames) {
      out.closePressed = true;
    }
  }

  out.closeHeld = out.closePressed;
}

function assertInvariants(state: SimState, runIndex: number, tick: number): void {
  const numericValues = [
    state.player.x,
    state.player.y,
    state.player.vx,
    state.player.vy,
    state.door.openAmount,
    state.elapsed,
  ];
  for (const val of numericValues) {
    if (!Number.isFinite(val)) {
      throw new Error(`Soft-lock/NaN in run ${runIndex} tick ${tick}: non-finite value.`);
    }
  }
  if (
    state.player.x < CABIN_MIN_X - 0.001 ||
    state.player.x > CABIN_MAX_X + 0.001 ||
    state.player.y < CABIN_MIN_Y - 0.001 ||
    state.player.y > CABIN_MAX_Y + 0.001
  ) {
    throw new Error(
      `Bounds escape in run ${runIndex} tick ${tick}: (${state.player.x}, ${state.player.y})`,
    );
  }
  if (state.mode === 'playing' && state.door.phaseTimer > MAX_DOOR_PHASE_DWELL_SECONDS) {
    throw new Error(
      `Door soft-lock in run ${runIndex} tick ${tick}: stuck in ${state.door.phase} for ${state.door.phaseTimer.toFixed(2)}s`,
    );
  }
}

function main(): void {
  const tiers: ReadonlyArray<SkillTier> = ['novice', 'average', 'skilled'];
  const overall = createSummary();
  const perTier: Record<SkillTier, BotSummary> = {
    novice: createSummary(),
    average: createSummary(),
    skilled: createSummary(),
  };
  const input: InputState = {
    moveX: 0,
    moveY: 0,
    closePressed: false,
    closeHeld: false,
    shovePressed: false,
  };

  for (let r = 0; r < TOTAL_RUNS; r += 1) {
    const tier = tiers[r % tiers.length] ?? 'average';
    const tierStats = perTier[tier];
    const seed = 0x13579bdf ^ Math.imul(r + 1, 0x9e3779b1);
    const state = createSimState(DEFAULT_TUNING, seed);

    let lastFloor = state.floor;
    let floorTicks = 0;
    for (let t = 0; t < MAX_TICKS_PER_RUN; t += 1) {
      chooseInput(state, tier, t, input);
      stepSimulation(state, input, FIXED_DT);
      assertInvariants(state, r, t);

      if (state.door.phaseTimer > overall.maxDoorDwell) {
        overall.maxDoorDwell = state.door.phaseTimer;
      }

      for (let i = 0; i < state.eventCount; i += 1) {
        const ev = state.events[i];
        if (ev?.kind === 'trap_telegraph' && state.trap.kind !== 'none') {
          overall.trapSeen[state.trap.kind] += 1;
          tierStats.trapSeen[state.trap.kind] += 1;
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

      if (state.mode !== 'playing') {
        break;
      }
    }

    overall.runs += 1;
    overall.floorSum += state.floor;
    overall.maxFloor = Math.max(overall.maxFloor, state.floor);
    overall.guardPries += state.guardPryTotal;
    overall.blockedTraps += state.blockedTrapTotal;
    tierStats.runs += 1;
    tierStats.floorSum += state.floor;
    tierStats.maxFloor = Math.max(tierStats.maxFloor, state.floor);
    tierStats.guardPries += state.guardPryTotal;
    tierStats.blockedTraps += state.blockedTrapTotal;

    if (state.mode === 'victory') {
      overall.victories += 1;
      tierStats.victories += 1;
    } else if (state.mode === 'knocked_out') {
      overall.knockouts += 1;
      tierStats.knockouts += 1;
      if (state.lastKoTrap !== 'none') {
        overall.koByTrap[state.lastKoTrap] += 1;
        tierStats.koByTrap[state.lastKoTrap] += 1;
      }
    }
  }

  for (const kind of ['shopping_cart', 'wet_floor', 'security_guard'] as const) {
    if (overall.trapSeen[kind] === 0) {
      throw new Error(`Trap ${kind} never spawned across ${TOTAL_RUNS} runs.`);
    }
  }

  console.log(
    `Sim-bot passed ${overall.runs} headless runs (0 soft-locks, max door dwell ${overall.maxDoorDwell.toFixed(2)}s).`,
  );
  for (const tier of tiers) {
    const s = perTier[tier];
    console.log(
      `  ${tier.padEnd(7)} avgFL=${(s.floorSum / s.runs).toFixed(1)} maxFL=${s.maxFloor} wins=${s.victories} ko=${s.knockouts} (cart=${s.koByTrap.shopping_cart}, wet=${s.koByTrap.wet_floor}, guard=${s.koByTrap.security_guard})`,
    );
  }
  console.log(
    `  traps seen: cart=${overall.trapSeen.shopping_cart}, wet=${overall.trapSeen.wet_floor}, guard=${overall.trapSeen.security_guard} | blocked=${overall.blockedTraps} | guardPries=${overall.guardPries}`,
  );
}

main();
