import type { DeviceType, SafeAreaInsets } from '@playgama/bridge';
import { CLOSE_SVG, createThumbPad, DASH_SVG, type TouchInputState } from './touch-pad';

export type { TouchInputState } from './touch-pad';

export interface TouchControlsHandle {
  readonly isTouchMode: boolean;
  readonly state: TouchInputState;
  destroy(): void;
}

export function isTouchDeviceType(deviceType: DeviceType): boolean {
  return deviceType === 'mobile' || deviceType === 'tablet';
}

export function createTouchControls(
  deviceType: DeviceType,
  safeArea: SafeAreaInsets,
  closeLabel = 'CLOSE',
): TouchControlsHandle {
  const state: TouchInputState = {
    moveX: 0,
    moveY: 0,
    closeHeld: false,
    closeQueued: false,
    shoveQueued: false,
  };

  if (!isTouchDeviceType(deviceType)) {
    return {
      isTouchMode: false,
      state,
      destroy(): void {},
    };
  }

  const bottomOffset = Math.max(20, safeArea.bottom + 16);
  const leftOffset = Math.max(20, safeArea.left + 16);
  const rightOffset = Math.max(20, safeArea.right + 16);

  const root = document.createElement('div');
  root.dataset.gameUi = '1';
  root.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:20;';

  const pad = createThumbPad(bottomOffset, leftOffset, state);
  root.appendChild(pad.el);

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.setAttribute('aria-label', closeLabel);
  closeBtn.innerHTML = `${CLOSE_SVG}<span style="font-size:9px;font-weight:800;letter-spacing:0.04em;max-width:70px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${closeLabel}</span>`;
  closeBtn.style.cssText =
    `position:fixed;right:${rightOffset}px;bottom:${bottomOffset}px;` +
    'width:82px;height:82px;border-radius:999px;border:3px solid #fff5f5;' +
    'background:#e53935;color:#fff5f5;display:flex;flex-direction:column;' +
    'align-items:center;justify-content:center;gap:2px;pointer-events:auto;' +
    'touch-action:none;box-shadow:0 6px 18px rgba(0,0,0,0.32);';

  const dashBtn = document.createElement('button');
  dashBtn.type = 'button';
  dashBtn.setAttribute('aria-label', 'Dash');
  dashBtn.innerHTML = DASH_SVG;
  dashBtn.style.cssText =
    `position:fixed;right:${rightOffset + 96}px;bottom:${bottomOffset + 12}px;` +
    'width:58px;height:58px;border-radius:999px;border:2px solid #182429;' +
    'background:#f6b93b;display:flex;align-items:center;justify-content:center;' +
    'pointer-events:auto;touch-action:none;box-shadow:0 4px 12px rgba(0,0,0,0.28);';

  const onCloseDown = (): void => {
    state.closeHeld = true;
    state.closeQueued = true;
    closeBtn.style.transform = 'scale(0.92)';
  };
  const onCloseUp = (): void => {
    state.closeHeld = false;
    closeBtn.style.transform = 'scale(1)';
  };
  const onDashDown = (): void => {
    state.shoveQueued = true;
    dashBtn.style.transform = 'scale(0.92)';
  };
  const onDashUp = (): void => {
    dashBtn.style.transform = 'scale(1)';
  };

  closeBtn.addEventListener('pointerdown', onCloseDown);
  closeBtn.addEventListener('pointerup', onCloseUp);
  closeBtn.addEventListener('pointercancel', onCloseUp);
  dashBtn.addEventListener('pointerdown', onDashDown);
  dashBtn.addEventListener('pointerup', onDashUp);
  dashBtn.addEventListener('pointercancel', onDashUp);

  root.appendChild(closeBtn);
  root.appendChild(dashBtn);
  document.body.appendChild(root);

  return {
    isTouchMode: true,
    state,
    destroy(): void {
      pad.cleanup();
      closeBtn.removeEventListener('pointerdown', onCloseDown);
      closeBtn.removeEventListener('pointerup', onCloseUp);
      closeBtn.removeEventListener('pointercancel', onCloseUp);
      dashBtn.removeEventListener('pointerdown', onDashDown);
      dashBtn.removeEventListener('pointerup', onDashUp);
      dashBtn.removeEventListener('pointercancel', onDashUp);
      root.remove();
    },
  };
}
