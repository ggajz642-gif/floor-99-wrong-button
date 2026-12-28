import { MAX_FRAME_DT } from './core/constants';
import { createSimState, stepSimulation } from './core/simulation';
import type { InputState, SimState } from './core/types';
import { type BridgeAdapter, initializeBridge } from './platform/bridge-adapter';
import {
  addCameraTrauma,
  type CameraShake,
  createCameraShake,
  updateCameraShake,
} from './render/camera';
import { renderScene, type ViewportMetrics } from './render/renderer';
import { createDebugDrawer } from './ui/debug-drawer';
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

function drainSimEvents(state: SimState, camera: CameraShake): void {
  for (let i = 0; i < state.eventCount; i += 1) {
    const ev = state.events[i];
    if (!ev) {
      continue;
    }
    if (ev.kind === 'door_slam') {
      addCameraTrauma(camera, ev.intensity, ev.dirX, ev.dirY, state.tuning.traumaDecay);
    } else if (ev.kind === 'player_bump') {
      addCameraTrauma(camera, ev.intensity * 0.45, ev.dirX, ev.dirY, state.tuning.traumaDecay);
    }
  }
}

async function boot(): Promise<void> {
  const bridgeAdapter: BridgeAdapter = await initializeBridge();
  bridgeAdapter.reportLoadingProgress(40);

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
  bridgeAdapter.reportLoadingProgress(75);

  const sim = createSimState();
  const camera = createCameraShake(sim.tuning.traumaDecay);
  const keyboard = createKeyboardInput();
  const touch = createTouchControls(
    bridgeAdapter.capabilities.deviceType,
    bridgeAdapter.capabilities.safeArea,
  );
  const debugDrawer = createDebugDrawer(sim);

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
    onAudioChange(_enabled: boolean): void {},
  });

  renderScene(ctx, metrics, sim, camera, debugDrawer.enabled);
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
      drainSimEvents(sim, camera);
      updateCameraShake(camera, dt);
    }

    renderScene(ctx, metrics, sim, camera, debugDrawer.enabled);
    debugDrawer.updateTelemetry(sim, fpsEstimate);
    window.requestAnimationFrame(tick);
  };

  window.requestAnimationFrame(tick);
}

void boot();
