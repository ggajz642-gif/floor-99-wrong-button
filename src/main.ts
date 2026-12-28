import { drainSimEvents } from './app-events';
import { createSoundManager } from './audio/sound-manager';
import { MAX_FRAME_DT } from './core/constants';
import { type CabinSkinId, recordRunProgress, selectSkin } from './core/progression';
import { createSimState, emergencyCableSave, resetRun, stepSimulation } from './core/simulation';
import type { GameMode, InputState } from './core/types';
import { type BridgeAdapter, initializeBridge } from './platform/bridge-adapter';
import { getI18n } from './platform/i18n';
import { createCameraShake, updateCameraShake } from './render/camera';
import { clearParticles, createParticlePool, updateParticles } from './render/particles';
import { renderScene, type ViewportMetrics } from './render/renderer';
import { createDebugDrawer } from './ui/debug-drawer';
import { createHud } from './ui/hud';
import { createKeyboardInput } from './ui/keyboard-input';
import { createProgressionPanel } from './ui/progression-panel';
import { createShortsMode } from './ui/shorts-mode';
import { createTouchControls } from './ui/touch-controls';

const MAX_DPR = 2;

function getUtcDayIndex(): number {
  return Math.floor(Date.now() / 86_400_000);
}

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
  bridgeAdapter.reportLoadingProgress(25);
  const canvasElement = document.getElementById('game-canvas');
  if (!(canvasElement instanceof HTMLCanvasElement)) throw new Error('Missing #game-canvas.');
  const ctx = canvasElement.getContext('2d');
  if (!ctx) throw new Error('Unable to acquire 2D canvas context.');

  const shorts = createShortsMode();
  const metrics: ViewportMetrics = { width: 1, height: 1, dpr: 1 };
  resizeCanvas(canvasElement, metrics);

  const dayIndex = getUtcDayIndex();
  const save = await bridgeAdapter.loadSave(dayIndex);
  const i18n = getI18n(bridgeAdapter.capabilities.language);
  const soundManager = createSoundManager(bridgeAdapter.isAudioEnabled());
  await soundManager.loadManifest();
  bridgeAdapter.reportLoadingProgress(70);

  const params = new URLSearchParams(window.location.search);
  const dbgFloor =
    params.get('debug') === '1' ? Number.parseInt(params.get('floor') ?? '1', 10) : 1;
  const sim = createSimState(undefined, undefined, Number.isFinite(dbgFloor) ? dbgFloor : 1);
  sim.bestFloor = Math.max(sim.bestFloor, save.bestFloor);

  const camera = createCameraShake(sim.tuning.traumaDecay);
  const particles = createParticlePool();
  const keyboard = createKeyboardInput();
  const touchDevice = bridgeAdapter.capabilities.deviceType;
  const touch = createTouchControls(
    shorts.showTouch ? touchDevice : 'desktop',
    bridgeAdapter.capabilities.safeArea,
    i18n.closeBtn,
  );
  const debugDrawer = shorts.enabled
    ? { enabled: false, updateTelemetry: () => {}, destroy: () => {} }
    : createDebugDrawer(sim, touch.isTouchMode);

  const syncSaveIfChanged = (): void => {
    if (recordRunProgress(save, sim.bestFloor, sim.maxCombo, sim.blockedTrapTotal, dayIndex)) {
      sim.bestFloor = Math.max(sim.bestFloor, save.bestFloor);
      progressionPanel?.refresh(save);
      void bridgeAdapter.saveProgress(save);
    }
  };

  const progressionPanel = shorts.enabled
    ? null
    : createProgressionPanel(save, i18n, touch.isTouchMode, (skinId: CabinSkinId): void => {
        if (selectSkin(save, skinId)) {
          progressionPanel?.refresh(save);
          void bridgeAdapter.saveProgress(save);
        }
      });

  let saveBusy = false;
  const hud = createHud({
    i18n,
    isTouchMode: touch.isTouchMode,
    isRewardedSupported: bridgeAdapter.capabilities.isRewardedSupported,
    initialMuted: soundManager.isUserMuted(),
    shortsMode: shorts.enabled,
    onRetry(): void {
      syncSaveIfChanged();
      bridgeAdapter.showInterstitial();
      resetRun(sim);
      clearParticles(particles);
    },
    onCableSave(): void {
      if (saveBusy || sim.cableSaveUsed) return;
      saveBusy = true;
      void bridgeAdapter.showRewardedSave().then((rewarded): void => {
        saveBusy = false;
        if (rewarded && emergencyCableSave(sim)) clearParticles(particles);
      });
    },
    onToggleMute: (): boolean => soundManager.toggleUserMute(),
  });

  const frameInput: InputState = {
    moveX: 0,
    moveY: 0,
    closePressed: false,
    closeHeld: false,
    shovePressed: false,
  };
  let paused = bridgeAdapter.isPaused();
  let lastMode: GameMode = sim.mode;
  let lastTimestamp = performance.now();
  let fpsEstimate = 60;

  window.addEventListener('resize', (): void => resizeCanvas(canvasElement, metrics));
  bridgeAdapter.subscribe({
    onPauseChange(nextPaused: boolean): void {
      paused = nextPaused;
      if (!paused) lastTimestamp = performance.now();
    },
    onAudioChange: (enabled: boolean): void => soundManager.setPlatformAudioEnabled(enabled),
  });

  renderScene(ctx, metrics, sim, camera, particles, debugDrawer.enabled, save.selectedSkin);
  hud.update(sim);
  bridgeAdapter.reportLoadingProgress(100);
  await bridgeAdapter.signalGameReady();

  const tick = (now: number): void => {
    const rawDt = Math.max(0, (now - lastTimestamp) / 1000);
    lastTimestamp = now;
    const dt = Math.min(MAX_FRAME_DT, rawDt);
    if (rawDt > 0.001) fpsEstimate += (1 / rawDt - fpsEstimate) * 0.1;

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
      if (sim.mode !== lastMode) {
        lastMode = sim.mode;
        if (sim.mode !== 'playing') syncSaveIfChanged();
      }
      const dangerActive =
        sim.mode === 'playing' &&
        (sim.door.phase === 'peeking' || (sim.door.phase === 'open' && !sim.trap.blocked));
      soundManager.setDangerDucking(dangerActive);
      updateCameraShake(camera, dt);
      updateParticles(particles, dt);
    }

    renderScene(ctx, metrics, sim, camera, particles, debugDrawer.enabled, save.selectedSkin);
    hud.update(sim);
    debugDrawer.updateTelemetry(sim, fpsEstimate);
    window.requestAnimationFrame(tick);
  };
  window.requestAnimationFrame(tick);
}

void boot();
