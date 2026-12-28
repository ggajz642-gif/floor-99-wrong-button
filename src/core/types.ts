import type { TrapKind, TrapSnapshot, TrapState, ZoneId } from './trap-types';

export type { TrapKind, TrapSnapshot, TrapState, ZoneId } from './trap-types';

export type DoorPhase = 'closed' | 'peeking' | 'open' | 'closing' | 'slamming';

export type GameMode = 'playing' | 'knocked_out' | 'victory';

export type SimEventKind =
  | 'none'
  | 'door_peek'
  | 'door_open'
  | 'door_close_start'
  | 'door_slam'
  | 'buffer_consume'
  | 'player_bump'
  | 'floor_advance'
  | 'trap_telegraph'
  | 'trap_spawn'
  | 'trap_blocked'
  | 'trap_guard_pry'
  | 'wet_slip'
  | 'button_swap'
  | 'brake_saved'
  | 'player_ko'
  | 'run_retry'
  | 'victory';

export interface SimEvent {
  kind: SimEventKind;
  intensity: number;
  dirX: number;
  dirY: number;
  x: number;
  y: number;
}

export interface InputState {
  moveX: number;
  moveY: number;
  closePressed: boolean;
  closeHeld: boolean;
  shovePressed: boolean;
}

export interface TuningConfig {
  moveAccel: number;
  maxSpeed: number;
  friction: number;
  doorClosedHold: number;
  doorPeekDuration: number;
  doorOpenDuration: number;
  doorOpenSpeed: number;
  doorCloseSpeed: number;
  doorCooldown: number;
  closeBufferTime: number;
  hitStopDuration: number;
  squashTargetY: number;
  squashSpring: number;
  traumaOnSlam: number;
  traumaDecay: number;
}

export type TuningKey = keyof TuningConfig;

export interface TuningSliderSpec {
  readonly key: TuningKey;
  readonly label: string;
  readonly min: number;
  readonly max: number;
  readonly step: number;
  readonly unit: string;
}

export interface PlayerState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  facingX: number;
  facingY: number;
  visualRadius: number;
  hitboxRadius: number;
  scaleX: number;
  scaleY: number;
  squashVel: number;
  shoveTimer: number;
  shoveCooldown: number;
}

export interface DoorState {
  phase: DoorPhase;
  openAmount: number;
  phaseTimer: number;
  cooldownTimer: number;
  slamFlashTimer: number;
  lastSlamStrength: number;
  closedEarlyCount: number;
}

export interface SimState {
  mode: GameMode;
  zone: ZoneId;
  floor: number;
  bestFloor: number;
  combo: number;
  maxCombo: number;
  score: number;
  knockoutTimer: number;
  lastKoTrap: TrapKind;
  wetSlipTimer: number;
  buttonsSwapped: boolean;
  lastTrapKind: TrapKind;
  trapsCleared: number;
  guardPryTotal: number;
  blockedTrapTotal: number;
  brakeSavesTotal: number;
  cableSaveUsed: boolean;
  rngState: number;
  elapsed: number;
  accumulator: number;
  tickCount: number;
  hitStopTimer: number;
  closeBufferTimer: number;
  dodgeGraceTimer: number;
  slamPulse: number;
  player: PlayerState;
  door: DoorState;
  trap: TrapState;
  tuning: TuningConfig;
  events: SimEvent[];
  eventCount: number;
}

export interface SimSnapshot {
  readonly mode: GameMode;
  readonly zone: ZoneId;
  readonly floor: number;
  readonly bestFloor: number;
  readonly combo: number;
  readonly maxCombo: number;
  readonly score: number;
  readonly knockoutTimer: number;
  readonly lastKoTrap: TrapKind;
  readonly wetSlipTimer: number;
  readonly buttonsSwapped: boolean;
  readonly cableSaveUsed: boolean;
  readonly elapsed: number;
  readonly tickCount: number;
  readonly hitStopTimer: number;
  readonly closeBufferTimer: number;
  readonly slamPulse: number;
  readonly player: {
    readonly x: number;
    readonly y: number;
    readonly vx: number;
    readonly vy: number;
    readonly facingX: number;
    readonly facingY: number;
    readonly visualRadius: number;
    readonly hitboxRadius: number;
    readonly scaleX: number;
    readonly scaleY: number;
    readonly shoveTimer: number;
  };
  readonly door: {
    readonly phase: DoorPhase;
    readonly openAmount: number;
    readonly phaseTimer: number;
    readonly cooldownTimer: number;
    readonly slamFlashTimer: number;
    readonly closedEarlyCount: number;
  };
  readonly trap: TrapSnapshot;
  readonly tuning: TuningConfig;
}
