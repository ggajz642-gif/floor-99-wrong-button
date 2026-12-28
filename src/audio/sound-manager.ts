import {
  AMBIENT_BASE_GAIN,
  applyGain,
  DUCK_MULTIPLIER,
  dbToLinear,
  GAIN_VARIANCE_DB,
  MUZAK_BASE_GAIN,
  PITCH_VARIANCE,
  resolveExtension,
  SFX_TIERS,
  type SfxId,
  startLoopBuffer,
} from './audio-config';

export type { SfxId } from './audio-config';

export interface SoundManager {
  loadManifest(): Promise<void>;
  playSfx(id: SfxId, volume?: number): void;
  setDangerDucking(active: boolean): void;
  setPlatformAudioEnabled(enabled: boolean): void;
  setUserMuted(muted: boolean): void;
  toggleUserMute(): boolean;
  isUserMuted(): boolean;
  destroy(): void;
}

export function createSoundManager(initialPlatformAudio: boolean): SoundManager {
  let ctx: AudioContext | null = null;
  let masterGain: GainNode | null = null;
  let muzakGain: GainNode | null = null;
  let ambientGain: GainNode | null = null;
  let sfxGain: GainNode | null = null;
  let muzakSource: AudioBufferSourceNode | null = null;
  let ambientSource: AudioBufferSourceNode | null = null;
  let platformEnabled = initialPlatformAudio;
  let userMuted = false;
  let ducked = false;
  let unlocked = false;

  const buffers = new Map<string, AudioBuffer>();
  const rawBytes = new Map<string, ArrayBuffer>();

  const syncMaster = (): void => {
    const audible = platformEnabled && !userMuted;
    applyGain(masterGain, ctx, audible ? 1 : 0);
    applyGain(muzakGain, ctx, MUZAK_BASE_GAIN * (ducked ? DUCK_MULTIPLIER : 1));
    if (!ctx) return;
    if (audible && unlocked && ctx.state === 'suspended') void ctx.resume().catch(() => {});
    else if (!audible && ctx.state === 'running') void ctx.suspend().catch(() => {});
  };

  const ensureLoops = (): void => {
    const muzakBuf = buffers.get('muzak_loop');
    if (ctx && muzakGain && !muzakSource && muzakBuf) {
      muzakSource = startLoopBuffer(ctx, muzakGain, muzakBuf);
    }
    const humBuf = buffers.get('cable_hum');
    if (ctx && ambientGain && !ambientSource && humBuf) {
      ambientSource = startLoopBuffer(ctx, ambientGain, humBuf);
    }
  };

  const decodePending = async (): Promise<void> => {
    if (!ctx) return;
    for (const [name, data] of rawBytes.entries()) {
      if (buffers.has(name)) continue;
      try {
        buffers.set(name, await ctx.decodeAudioData(data.slice(0)));
      } catch {}
    }
    ensureLoops();
  };

  const unlock = (): void => {
    if (unlocked) {
      syncMaster();
      return;
    }
    const Ctor = window.AudioContext;
    if (!Ctor) {
      return;
    }
    ctx = new Ctor();
    masterGain = ctx.createGain();
    muzakGain = ctx.createGain();
    ambientGain = ctx.createGain();
    sfxGain = ctx.createGain();
    muzakGain.gain.value = MUZAK_BASE_GAIN * (ducked ? DUCK_MULTIPLIER : 1);
    ambientGain.gain.value = AMBIENT_BASE_GAIN;
    sfxGain.gain.value = 1;
    masterGain.gain.value = platformEnabled && !userMuted ? 1 : 0;
    muzakGain.connect(masterGain);
    ambientGain.connect(masterGain);
    sfxGain.connect(masterGain);
    masterGain.connect(ctx.destination);
    unlocked = true;
    syncMaster();
    void decodePending();
  };

  const onGesture = (): void => {
    unlock();
  };
  window.addEventListener('pointerdown', onGesture, { passive: true });
  window.addEventListener('keydown', onGesture, { passive: true });

  return {
    async loadManifest(): Promise<void> {
      try {
        const res = await fetch('./assets/audio/manifest.json');
        if (!res.ok) {
          return;
        }
        const list: unknown = await res.json();
        if (!Array.isArray(list)) {
          return;
        }
        const ext = resolveExtension();
        for (const item of list) {
          if (typeof item !== 'string' || item.length === 0) {
            continue;
          }
          const audioRes = await fetch(`./assets/audio/${item}.${ext}`);
          if (audioRes.ok) {
            rawBytes.set(item, await audioRes.arrayBuffer());
          }
        }
        if (unlocked) {
          await decodePending();
        }
      } catch {}
    },
    playSfx(id: SfxId, volume = 1): void {
      if (!ctx || !sfxGain || !platformEnabled || userMuted || ctx.state !== 'running') {
        return;
      }
      const buffer = buffers.get(id);
      if (!buffer) {
        return;
      }
      const src = ctx.createBufferSource();
      const gain = ctx.createGain();
      src.buffer = buffer;
      src.playbackRate.value = 1 + (Math.random() * 2 - 1) * PITCH_VARIANCE;
      gain.gain.value =
        SFX_TIERS[id] * volume * dbToLinear((Math.random() * 2 - 1) * GAIN_VARIANCE_DB);
      src.connect(gain);
      gain.connect(sfxGain);
      src.start(0);
    },
    setDangerDucking(active: boolean): void {
      if (ducked === active) {
        return;
      }
      ducked = active;
      applyGain(muzakGain, ctx, MUZAK_BASE_GAIN * (ducked ? DUCK_MULTIPLIER : 1));
    },
    setPlatformAudioEnabled(enabled: boolean): void {
      platformEnabled = enabled;
      syncMaster();
    },
    setUserMuted(muted: boolean): void {
      userMuted = muted;
      syncMaster();
    },
    toggleUserMute(): boolean {
      userMuted = !userMuted;
      syncMaster();
      return userMuted;
    },
    isUserMuted(): boolean {
      return userMuted;
    },
    destroy(): void {
      window.removeEventListener('pointerdown', onGesture);
      window.removeEventListener('keydown', onGesture);
      muzakSource?.stop();
      ambientSource?.stop();
      if (ctx) {
        void ctx.close().catch((): void => {});
      }
    },
  };
}
