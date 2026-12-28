export type ZoneId = 1 | 2 | 3 | 4;

export type TrapKind =
  | 'none'
  | 'shopping_cart'
  | 'wet_floor'
  | 'security_guard'
  | 'tray_volley'
  | 'fake_exit'
  | 'grease_flood'
  | 'pinball_bumper'
  | 'reversed_buttons'
  | 'crosswind_gust'
  | 'cable_snap';

export interface TrapState {
  kind: TrapKind;
  active: boolean;
  telegraphed: boolean;
  blocked: boolean;
  laneX: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  guardPryCount: number;
  guardReach: number;
  guardPryFlash: number;
  puddleHalfW: number;
  puddleHalfH: number;
  secondaryX: number;
  secondaryY: number;
  secondaryVy: number;
  floodLevel: number;
  windDir: number;
  cutoutWobble: number;
  brakeLeadTimer: number;
  brakeWindowTimer: number;
  brakeResolved: boolean;
  dropFloors: number;
}

export interface TrapSnapshot {
  readonly kind: TrapKind;
  readonly active: boolean;
  readonly telegraphed: boolean;
  readonly blocked: boolean;
  readonly laneX: number;
  readonly x: number;
  readonly y: number;
  readonly radius: number;
  readonly guardPryCount: number;
  readonly guardReach: number;
  readonly guardPryFlash: number;
  readonly puddleHalfW: number;
  readonly puddleHalfH: number;
  readonly secondaryX: number;
  readonly secondaryY: number;
  readonly floodLevel: number;
  readonly windDir: number;
  readonly cutoutWobble: number;
  readonly brakeLeadTimer: number;
  readonly brakeWindowTimer: number;
  readonly brakeResolved: boolean;
  readonly dropFloors: number;
}
