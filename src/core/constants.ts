import type { TuningConfig, TuningSliderSpec } from './types';

export const FIXED_DT = 1 / 60;
export const MAX_FRAME_DT = 0.25;
export const MAX_SUBSTEPS = 8;

export const MAX_FLOOR = 99;
export const MIN_FLOOR = 1;

export const PLAYER_VISUAL_RADIUS = 0.088;
export const PLAYER_HITBOX_SCALE = 0.85;
export const CABIN_MIN_X = 0.1;
export const CABIN_MAX_X = 0.9;
export const CABIN_MIN_Y = 0.14;
export const CABIN_MAX_Y = 0.88;

export const DODGE_GRACE_SECONDS = 0.1;
export const SHOVE_DURATION = 0.16;
export const SHOVE_COOLDOWN = 0.38;
export const SHOVE_IMPULSE = 1.65;
export const SLAM_FLASH_DURATION = 0.22;
export const MAX_EVENTS_PER_STEP = 16;
export const WET_SLIP_DURATION = 4.0;
export const RETRY_LOCKOUT_SECONDS = 0.18;
export const KO_HIT_STOP_SECONDS = 0.075;
export const DEFAULT_RNG_SEED = 0x5f3759df;
export const CART_RADIUS = 0.092;
export const GUARD_PRY_OPEN_TARGET = 0.62;
export const GUARD_PRY_COOLDOWN = 0.14;
export const GUARD_REACH_RATE = 0.42;
export const PUDDLE_HALF_W = 0.28;
export const PUDDLE_HALF_H = 0.22;
export const TRAY_RADIUS = 0.068;
export const PINBALL_RADIUS = 0.072;
export const GREASE_SAFE_RAIL_MARGIN = 0.22;
export const WIND_GUST_ACCEL = 3.2;
export const CABLE_SNAP_LEAD_SECONDS = 0.42;
export const CABLE_SNAP_BRAKE_WINDOW = 0.4;

export const DEFAULT_TUNING: TuningConfig = {
  moveAccel: 9.8,
  maxSpeed: 1.48,
  friction: 10.5,
  doorClosedHold: 1.45,
  doorPeekDuration: 0.8,
  doorOpenDuration: 3.1,
  doorOpenSpeed: 4.4,
  doorCloseSpeed: 6.2,
  doorCooldown: 0.42,
  closeBufferTime: 0.12,
  hitStopDuration: 0.05,
  squashTargetY: 0.78,
  squashSpring: 16.0,
  traumaOnSlam: 0.72,
  traumaDecay: 2.3,
};

export const TUNING_SLIDERS: ReadonlyArray<TuningSliderSpec> = [
  { key: 'moveAccel', label: 'Move Accel', min: 4, max: 18, step: 0.2, unit: '' },
  { key: 'maxSpeed', label: 'Max Speed', min: 0.6, max: 2.8, step: 0.05, unit: '' },
  { key: 'friction', label: 'Friction', min: 2, max: 20, step: 0.5, unit: '' },
  { key: 'doorClosedHold', label: 'Travel Time', min: 0.5, max: 3.5, step: 0.05, unit: 's' },
  { key: 'doorPeekDuration', label: 'Peek Time', min: 0.3, max: 1.6, step: 0.05, unit: 's' },
  { key: 'doorOpenDuration', label: 'Open Time', min: 1.2, max: 6.0, step: 0.1, unit: 's' },
  { key: 'doorCloseSpeed', label: 'Close Speed', min: 2.5, max: 12.0, step: 0.2, unit: '' },
  { key: 'doorCooldown', label: 'Door Cooldown', min: 0.1, max: 1.2, step: 0.02, unit: 's' },
  { key: 'closeBufferTime', label: 'Input Buffer', min: 0.04, max: 0.28, step: 0.01, unit: 's' },
  { key: 'hitStopDuration', label: 'Hit-Stop', min: 0.0, max: 0.12, step: 0.005, unit: 's' },
  { key: 'squashTargetY', label: 'Squash Y', min: 0.6, max: 0.96, step: 0.02, unit: '' },
  { key: 'traumaOnSlam', label: 'Slam Shake', min: 0.1, max: 1.0, step: 0.02, unit: '' },
];

export function cloneTuning(source: TuningConfig): TuningConfig {
  return {
    moveAccel: source.moveAccel,
    maxSpeed: source.maxSpeed,
    friction: source.friction,
    doorClosedHold: source.doorClosedHold,
    doorPeekDuration: source.doorPeekDuration,
    doorOpenDuration: source.doorOpenDuration,
    doorOpenSpeed: source.doorOpenSpeed,
    doorCloseSpeed: source.doorCloseSpeed,
    doorCooldown: source.doorCooldown,
    closeBufferTime: source.closeBufferTime,
    hitStopDuration: source.hitStopDuration,
    squashTargetY: source.squashTargetY,
    squashSpring: source.squashSpring,
    traumaOnSlam: source.traumaOnSlam,
    traumaDecay: source.traumaDecay,
  };
}
