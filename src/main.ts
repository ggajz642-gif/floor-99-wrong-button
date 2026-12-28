import { type BridgeAdapter, initializeBridge } from './platform/bridge-adapter';
import { renderBootFrame, type ViewportMetrics } from './render/boot-frame';

const MAX_DPR = 2;
const FIXED_DT_CAP = 0.25;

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
  bridgeAdapter.reportLoadingProgress(55);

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
  bridgeAdapter.reportLoadingProgress(85);

  let paused = bridgeAdapter.isPaused();
  let elapsed = 0;
  let lastTimestamp = performance.now();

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

  renderBootFrame(ctx, metrics, elapsed, bridgeAdapter.capabilities.deviceType);
  bridgeAdapter.reportLoadingProgress(100);
  await bridgeAdapter.signalGameReady();

  const tick = (now: number): void => {
    const rawDt = Math.max(0, (now - lastTimestamp) / 1000);
    lastTimestamp = now;
    const dt = Math.min(FIXED_DT_CAP, rawDt);

    if (!paused) {
      elapsed += dt;
    }

    renderBootFrame(ctx, metrics, elapsed, bridgeAdapter.capabilities.deviceType);
    window.requestAnimationFrame(tick);
  };

  window.requestAnimationFrame(tick);
}

void boot();
