export interface KeyboardInputState {
  moveX: number;
  moveY: number;
  closeHeld: boolean;
  closeQueued: boolean;
  shoveQueued: boolean;
}

export interface KeyboardInputHandle {
  readonly state: KeyboardInputState;
  destroy(): void;
}

export function createKeyboardInput(): KeyboardInputHandle {
  const pressed = new Set<string>();
  const state: KeyboardInputState = {
    moveX: 0,
    moveY: 0,
    closeHeld: false,
    closeQueued: false,
    shoveQueued: false,
  };

  const syncAxes = (): void => {
    const left = pressed.has('ArrowLeft') || pressed.has('KeyA') ? -1 : 0;
    const right = pressed.has('ArrowRight') || pressed.has('KeyD') ? 1 : 0;
    const up = pressed.has('ArrowUp') || pressed.has('KeyW') ? -1 : 0;
    const down = pressed.has('ArrowDown') || pressed.has('KeyS') ? 1 : 0;
    state.moveX = left + right;
    state.moveY = up + down;
    state.closeHeld = pressed.has('Space') || pressed.has('Enter') || pressed.has('KeyE');
  };

  const onKeyDown = (ev: KeyboardEvent): void => {
    const code = ev.code;
    if (
      code === 'ArrowLeft' ||
      code === 'ArrowRight' ||
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'Space'
    ) {
      ev.preventDefault();
    }

    if (!pressed.has(code)) {
      if (code === 'Space' || code === 'Enter' || code === 'KeyE') {
        state.closeQueued = true;
      }
      if (
        code === 'ShiftLeft' ||
        code === 'ShiftRight' ||
        code === 'KeyF' ||
        code === 'KeyJ' ||
        code === 'KeyB'
      ) {
        state.shoveQueued = true;
      }
    }

    pressed.add(code);
    syncAxes();
  };

  const onKeyUp = (ev: KeyboardEvent): void => {
    pressed.delete(ev.code);
    syncAxes();
  };

  const onBlur = (): void => {
    pressed.clear();
    syncAxes();
  };

  window.addEventListener('keydown', onKeyDown, { passive: false });
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);

  return {
    state,
    destroy(): void {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    },
  };
}
