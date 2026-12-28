export interface TouchInputState {
  moveX: number;
  moveY: number;
  closeHeld: boolean;
  closeQueued: boolean;
  shoveQueued: boolean;
}

export const CLOSE_SVG =
  '<svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true">' +
  '<path d="M5 16h7m0 0-3-3m3 3-3 3M27 16h-7m0 0 3-3m-3 3 3 3" ' +
  'fill="none" stroke="#fff5f5" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>' +
  '<path d="M16 6v20" stroke="#fff5f5" stroke-width="2" stroke-linecap="round"/></svg>';

export const DASH_SVG =
  '<svg viewBox="0 0 28 28" width="24" height="24" aria-hidden="true">' +
  '<path d="M6 14h14m0 0-5-5m5 5-5 5" fill="none" stroke="#182429" ' +
  'stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';

export function createThumbPad(
  bottomOffset: number,
  leftOffset: number,
  state: TouchInputState,
): { el: HTMLDivElement; cleanup: () => void } {
  const pad = document.createElement('div');
  pad.style.cssText =
    `position:fixed;left:${leftOffset}px;bottom:${bottomOffset}px;` +
    'width:116px;height:116px;border-radius:999px;background:rgba(22,33,38,0.42);' +
    'border:2px solid rgba(242,211,138,0.72);display:flex;align-items:center;' +
    'justify-content:center;touch-action:none;pointer-events:auto;z-index:20;';

  const knob = document.createElement('div');
  knob.style.cssText =
    'width:48px;height:48px;border-radius:999px;background:rgba(242,211,138,0.88);' +
    'border:2px solid #162126;pointer-events:none;transform:translate(0px,0px);';
  pad.appendChild(knob);

  let activePointerId: number | null = null;
  const maxTravel = 34;

  const updateFromEvent = (ev: PointerEvent): void => {
    const rect = pad.getBoundingClientRect();
    const dx = ev.clientX - (rect.left + rect.width * 0.5);
    const dy = ev.clientY - (rect.top + rect.height * 0.5);
    const dist = Math.hypot(dx, dy);
    const scale = dist > maxTravel ? maxTravel / dist : 1;
    const clampedX = dx * scale;
    const clampedY = dy * scale;
    knob.style.transform = `translate(${clampedX.toFixed(1)}px,${clampedY.toFixed(1)}px)`;
    state.moveX = clampedX / maxTravel;
    state.moveY = clampedY / maxTravel;
  };

  const reset = (): void => {
    activePointerId = null;
    knob.style.transform = 'translate(0px,0px)';
    state.moveX = 0;
    state.moveY = 0;
  };

  const onDown = (ev: PointerEvent): void => {
    if (activePointerId !== null) {
      return;
    }
    activePointerId = ev.pointerId;
    pad.setPointerCapture(ev.pointerId);
    updateFromEvent(ev);
  };
  const onMove = (ev: PointerEvent): void => {
    if (ev.pointerId === activePointerId) {
      updateFromEvent(ev);
    }
  };
  const onUp = (ev: PointerEvent): void => {
    if (ev.pointerId === activePointerId) {
      reset();
    }
  };

  pad.addEventListener('pointerdown', onDown);
  pad.addEventListener('pointermove', onMove);
  pad.addEventListener('pointerup', onUp);
  pad.addEventListener('pointercancel', onUp);

  return {
    el: pad,
    cleanup(): void {
      pad.removeEventListener('pointerdown', onDown);
      pad.removeEventListener('pointermove', onMove);
      pad.removeEventListener('pointerup', onUp);
      pad.removeEventListener('pointercancel', onUp);
    },
  };
}
