export type SfxId =
  | 'door_ding'
  | 'door_slam'
  | 'button_click'
  | 'cart_rumble'
  | 'wet_slip'
  | 'guard_pry'
  | 'alarm_buzz'
  | 'player_ko';

export const PITCH_VARIANCE = 0.06;
export const GAIN_VARIANCE_DB = 1.5;
export const DUCK_MULTIPLIER = 10 ** (-4 / 20);
export const MUZAK_BASE_GAIN = 0.36;
export const AMBIENT_BASE_GAIN = 0.14;

export const SFX_TIERS: Record<SfxId, number> = {
  door_ding: 0.94,
  button_click: 0.9,
  alarm_buzz: 0.92,
  door_slam: 0.88,
  guard_pry: 0.86,
  cart_rumble: 0.78,
  wet_slip: 0.8,
  player_ko: 0.96,
};

export function resolveExtension(): 'ogg' | 'mp3' {
  const probe = document.createElement('audio');
  return probe.canPlayType('audio/ogg; codecs="vorbis"') !== '' ? 'ogg' : 'mp3';
}

export function dbToLinear(db: number): number {
  return 10 ** (db / 20);
}

export function applyGain(node: GainNode | null, ctx: AudioContext | null, value: number): void {
  if (!node || !ctx) {
    return;
  }
  const now = ctx.currentTime;
  node.gain.cancelScheduledValues(now);
  node.gain.setTargetAtTime(value, now, 0.04);
}

export function startLoopBuffer(
  ctx: AudioContext,
  target: GainNode,
  buffer: AudioBuffer,
): AudioBufferSourceNode {
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.loop = true;
  src.connect(target);
  src.start(0);
  return src;
}
