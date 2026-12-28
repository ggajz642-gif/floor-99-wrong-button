export interface ShortsModeHandle {
  readonly enabled: boolean;
  readonly showTouch: boolean;
  destroy(): void;
}

export function createShortsMode(): ShortsModeHandle {
  const params = new URLSearchParams(window.location.search);
  const enabled = params.get('shorts') === '1';
  const showTouch = params.get('touch') === '1';

  if (!enabled) {
    return {
      enabled: false,
      showTouch: true,
      destroy(): void {},
    };
  }

  document.body.style.background = '#0f1518';
  const app = document.getElementById('app');
  const canvas = document.getElementById('game-canvas');

  if (app instanceof HTMLElement) {
    app.style.display = 'flex';
    app.style.alignItems = 'center';
    app.style.justifyContent = 'center';
    app.style.background = '#0f1518';
  }

  if (canvas instanceof HTMLCanvasElement) {
    canvas.dataset.shortsFrame = '9x16';
    canvas.style.width = 'auto';
    canvas.style.height = '100%';
    canvas.style.maxWidth = '100vw';
    canvas.style.maxHeight = '100vh';
    canvas.style.aspectRatio = '9 / 16';
    canvas.style.boxShadow = '0 0 0 1px rgba(242, 211, 138, 0.25), 0 24px 64px rgba(0, 0, 0, 0.6)';
  }

  return {
    enabled: true,
    showTouch,
    destroy(): void {
      if (canvas instanceof HTMLCanvasElement) {
        delete canvas.dataset.shortsFrame;
        canvas.style.width = '100%';
        canvas.style.height = '100%';
        canvas.style.maxWidth = '';
        canvas.style.maxHeight = '';
        canvas.style.aspectRatio = '';
        canvas.style.boxShadow = '';
      }
    },
  };
}
