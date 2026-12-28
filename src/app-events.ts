import type { SoundManager } from './audio/sound-manager';
import type { SimState } from './core/types';
import { addCameraTrauma, type CameraShake } from './render/camera';
import { clearParticles, type ParticlePool, spawnParticleBurst } from './render/particles';

export function drainSimEvents(
  state: SimState,
  camera: CameraShake,
  particles: ParticlePool,
  audio: SoundManager,
): void {
  for (let i = 0; i < state.eventCount; i += 1) {
    const ev = state.events[i];
    if (!ev) {
      continue;
    }
    if (ev.kind === 'door_peek') {
      audio.playSfx('door_ding', 0.9);
    } else if (ev.kind === 'door_close_start') {
      audio.playSfx('button_click', 0.85);
    } else if (ev.kind === 'door_slam') {
      audio.playSfx('door_slam', 1);
      addCameraTrauma(camera, ev.intensity, ev.dirX, ev.dirY, state.tuning.traumaDecay);
      spawnParticleBurst(particles, 0.5, 0.04, 14, 'gold', 0.9, 0, 0.45);
      spawnParticleBurst(particles, 0.5, 0.04, 8, 'spark', 1.15, 0, 0.35);
    } else if (ev.kind === 'trap_spawn') {
      audio.playSfx(state.trap.kind === 'shopping_cart' ? 'cart_rumble' : 'alarm_buzz', 0.9);
    } else if (ev.kind === 'trap_blocked') {
      audio.playSfx('door_slam', 0.72);
      spawnParticleBurst(particles, ev.x, ev.y, 16, 'spark', 1.25, 0, 0.4);
    } else if (ev.kind === 'trap_guard_pry') {
      audio.playSfx('guard_pry', 1);
      addCameraTrauma(camera, ev.intensity, ev.dirX, ev.dirY, state.tuning.traumaDecay);
      spawnParticleBurst(particles, ev.x, ev.y, 12, 'gold', 1.0, 0, 0.6);
    } else if (ev.kind === 'wet_slip') {
      audio.playSfx('wet_slip', 0.95);
      spawnParticleBurst(particles, ev.x, ev.y, 10, 'cyan', 0.72, 0, -0.2);
    } else if (ev.kind === 'button_swap') {
      audio.playSfx('alarm_buzz', 0.8);
      spawnParticleBurst(particles, ev.x, ev.y, 10, 'cyan', 0.9, -0.3, 0);
    } else if (ev.kind === 'brake_saved') {
      audio.playSfx('door_slam', 1);
      addCameraTrauma(camera, ev.intensity, ev.dirX, ev.dirY, state.tuning.traumaDecay);
      spawnParticleBurst(particles, 0.5, 0.5, 22, 'gold', 1.35, 0, -0.2);
      spawnParticleBurst(particles, 0.5, 0.5, 12, 'spark', 1.2, 0, -0.1);
    } else if (ev.kind === 'player_ko') {
      audio.playSfx('player_ko', 1);
      addCameraTrauma(camera, 0.95, 0, 1, state.tuning.traumaDecay);
      spawnParticleBurst(particles, ev.x, ev.y, 26, 'coral', 1.45, 0, -0.1);
      spawnParticleBurst(particles, ev.x, ev.y, 14, 'spark', 1.2, 0, -0.2);
    } else if (ev.kind === 'player_bump') {
      addCameraTrauma(camera, ev.intensity * 0.42, ev.dirX, ev.dirY, state.tuning.traumaDecay);
      spawnParticleBurst(particles, ev.x, ev.y, 5, 'dust', 0.48, -ev.dirX * 0.5, -ev.dirY * 0.5);
    } else if (ev.kind === 'run_retry') {
      clearParticles(particles);
    }
  }
}
