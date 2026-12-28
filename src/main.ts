import { drainSimEvents } from './app-events';
import { createSoundManager } from './audio/sound-manager';
import { MAX_FRAME_DT } from './core/constants';
import { createSimState, resetRun, stepSimulation } from './core/simulation';
import type { InputState } from './core/types';
import { type BridgeAdapter, initializeBridge } from './platform/bridge-adapter';
import { createCameraShake, updateCameraShake } from './render/camera';
import { clearParticles, createParticlePool, updateParticles } from './render/particles';
import { renderScene, type ViewportMetrics } from './render/renderer';
import { createDebugDrawer } from './ui/debug-drawer';
import { createHud } from './ui/hud';
import { createKeyboardInput } from './ui/keyboard-input';
import { createTouchControls } from './ui/touch-controls';

const MAX_DPR = 2;

function resizeCanvas(canvas: HTMLCanvasElement, metrics: ViewportMetrics): void {
  const rect = canvas.getBoundingClientRect();
  const width = Math.max(1, Math.floor(rect.width));
  const height = Math.max(1, Math.floor(rect.height));
  const dpr = Math.min(MAX_DPR, Math.max(1, window.devicePixelRatio || 1));

  if (canvas.width !== Math.floor(width * dpr) || canvas.height !== Math.floor(height * dpr)) {
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
  }

  metrics.width = width;
  metrics.height = height;
  metrics.dpr = dpr;
}

async function boot(): Promise<void> {
  const bridgeAdapter: BridgeAdapter = await initializeBridge();
  bridgeAdapter.reportLoadingProgress(30);

  const canvasElement = document.getElementById('game-canvas');
  if (!(canvasElement instanceof HTMLCanvasElement)) {
    throw new Error('Missing #game-canvas element.');
  }

  const ctx = canvasElement.getContext('2d');
  if (!ctx) {
    throw new Error('Unable to acquire 2D canvas context.');
  }

  const metrics: ViewportMetrics = { width: 1, height: 1, dpr: 1 };
  resizeCanvas(canvasElement, metrics);

  const soundManager = createSoundManager(bridgeAdapter.isAudioEnabled());
  await soundManager.loadManifest();
  bridgeAdapter.reportLoadingProgress(75);

  const params = new URLSearchParams(window.location.search);
  const debugFloor =
    params.get('debug') === '1' ? Number.parseInt(params.get('floor') ?? '1', 10) : 1;
  const startFloor = Number.isFinite(debugFloor) ? debugFloor : 1;
  const sim = createSimState(undefined, undefined, startFloor);
  const camera = createCameraShake(sim.tuning.traumaDecay);
  const particles = createParticlePool();
  const keyboard = createKeyboardInput();
  const touch = createTouchControls(
    bridgeAdapter.capabilities.deviceType,
    bridgeAdapter.capabilities.safeArea,
  );
  const debugDrawer = createDebugDrawer(sim, touch.isTouchMode);
  const hud = createHud({
    isTouchMode: touch.isTouchMode,
    initialMuted: soundManager.isUserMuted(),
    onRetry(): void {
      resetRun(sim);
      clearParticles(particles);
    },
    onToggleMute(): boolean {
      return soundManager.toggleUserMute();
    },
  });

  const frameInput: InputState = {
    moveX: 0,
    moveY: 0,
    closePressed: false,
    closeHeld: false,
    shovePressed: false,
  };

  let paused = bridgeAdapter.isPaused();
  let lastTimestamp = performance.now();
  let fpsEstimate = 60;

  window.addEventListener('resize', (): void => {
    resizeCanvas(canvasElement, metrics);
  });

  bridgeAdapter.subscribe({
    onPauseChange(nextPaused: boolean): void {
      paused = nextPaused;
      if (!paused) {
        lastTimestamp = performance.now();
      }
    },
    onAudioChange(enabled: boolean): void {
      soundManager.setPlatformAudioEnabled(enabled);
    },
  });

  renderScene(ctx, metrics, sim, camera, particles, debugDrawer.enabled);
  hud.update(sim);
  bridgeAdapter.reportLoadingProgress(100);
  await bridgeAdapter.signalGameReady();

  const tick = (now: number): void => {
    const rawDt = Math.max(0, (now - lastTimestamp) / 1000);
    lastTimestamp = now;
    const dt = Math.min(MAX_FRAME_DT, rawDt);
    if (rawDt > 0.001) {
      fpsEstimate += (1 / rawDt - fpsEstimate) * 0.1;
    }

    frameInput.moveX = Math.max(-1, Math.min(1, keyboard.state.moveX + touch.state.moveX));
    frameInput.moveY = Math.max(-1, Math.min(1, keyboard.state.moveY + touch.state.moveY));
    frameInput.closeHeld = keyboard.state.closeHeld || touch.state.closeHeld;
    frameInput.closePressed = keyboard.state.closeQueued || touch.state.closeQueued;
    frameInput.shovePressed = keyboard.state.shoveQueued || touch.state.shoveQueued;
    keyboard.state.closeQueued = false;
    keyboard.state.shoveQueued = false;
    touch.state.closeQueued = false;
    touch.state.shoveQueued = false;

    if (!paused) {
      stepSimulation(sim, frameInput, dt);
      drainSimEvents(sim, camera, particles, soundManager);
      const dangerActive =
        sim.mode === 'playing' &&
        (sim.door.phase === 'peeking' || (sim.door.phase === 'open' && !sim.trap.blocked));
      soundManager.setDangerDucking(dangerActive);
      updateCameraShake(camera, dt);
      updateParticles(particles, dt);
    }

    renderScene(ctx, metrics, sim, camera, particles, debugDrawer.enabled);
    hud.update(sim);
    debugDrawer.updateTelemetry(sim, fpsEstimate);
    window.requestAnimationFrame(tick);
  };

  window.requestAnimationFrame(tick);
}

void boot();
