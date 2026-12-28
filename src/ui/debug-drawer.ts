import { cloneTuning, DEFAULT_TUNING, TUNING_SLIDERS } from '../core/constants';
import type { SimState, TuningConfig, TuningKey } from '../core/types';

export interface DebugDrawerHandle {
  readonly enabled: boolean;
  updateTelemetry(state: SimState, fps: number): void;
  destroy(): void;
}

function writeTuningValue(tuning: TuningConfig, key: TuningKey, value: number): void {
  tuning[key] = value;
}

export function createDebugDrawer(state: SimState, isTouchMode = false): DebugDrawerHandle {
  const params = new URLSearchParams(window.location.search);
  const enabled = params.get('debug') === '1';

  if (!enabled) {
    return {
      enabled: false,
      updateTelemetry(): void {},
      destroy(): void {},
    };
  }

  const rightOffset = isTouchMode ? 140 : 116;
  const wrap = document.createElement('div');
  wrap.dataset.gameUi = '1';
  wrap.style.cssText =
    `position:fixed;top:12px;right:${rightOffset}px;z-index:40;font-family:monospace;` +
    'color:#f4f7f5;display:flex;flex-direction:column;align-items:flex-end;gap:8px;';

  const toggleBtn = document.createElement('button');
  toggleBtn.type = 'button';
  toggleBtn.textContent = 'DEBUG';
  toggleBtn.style.cssText =
    'padding:8px 12px;border-radius:8px;border:1.5px solid #f2d38a;' +
    'background:rgba(22,33,38,0.9);color:#f2d38a;font:700 12px monospace;' +
    'letter-spacing:0.08em;cursor:pointer;';

  const panel = document.createElement('div');
  panel.style.cssText =
    'display:none;width:264px;max-height:76vh;overflow-y:auto;padding:12px;' +
    'border-radius:10px;border:1.5px solid #f2d38a;background:rgba(16,24,28,0.94);' +
    'box-shadow:0 12px 28px rgba(0,0,0,0.45);';

  const statsEl = document.createElement('div');
  statsEl.style.cssText =
    'font-size:11px;line-height:1.5;padding:6px 8px;margin-bottom:10px;' +
    'border-radius:6px;background:rgba(255,255,255,0.06);color:#8be9fd;';
  panel.appendChild(statsEl);

  const sliderInputs = new Map<TuningKey, { input: HTMLInputElement; readout: HTMLSpanElement }>();

  for (const spec of TUNING_SLIDERS) {
    const row = document.createElement('label');
    row.style.cssText =
      'display:flex;flex-direction:column;gap:2px;margin-bottom:8px;font-size:11px;';

    const top = document.createElement('div');
    top.style.cssText = 'display:flex;justify-content:space-between;color:#e6ece9;';
    const nameSpan = document.createElement('span');
    nameSpan.textContent = spec.label;
    const readout = document.createElement('span');
    readout.textContent = `${state.tuning[spec.key].toFixed(2)}${spec.unit}`;
    top.append(nameSpan, readout);

    const input = document.createElement('input');
    input.type = 'range';
    input.min = String(spec.min);
    input.max = String(spec.max);
    input.step = String(spec.step);
    input.value = String(state.tuning[spec.key]);
    input.style.cssText = 'width:100%;accent-color:#f2d38a;';
    input.addEventListener('input', (): void => {
      const next = Number.parseFloat(input.value);
      if (Number.isFinite(next)) {
        writeTuningValue(state.tuning, spec.key, next);
        readout.textContent = `${next.toFixed(2)}${spec.unit}`;
      }
    });

    sliderInputs.set(spec.key, { input, readout });
    row.append(top, input);
    panel.appendChild(row);
  }

  const btnRow = document.createElement('div');
  btnRow.style.cssText = 'display:flex;gap:8px;margin-top:10px;';

  const copyBtn = document.createElement('button');
  copyBtn.type = 'button';
  copyBtn.textContent = 'Copy JSON';
  copyBtn.style.cssText =
    'flex:1;padding:8px;border-radius:6px;border:1px solid #69f0ae;' +
    'background:#1b3b32;color:#b9f6ca;font:700 11px monospace;cursor:pointer;';

  const resetBtn = document.createElement('button');
  resetBtn.type = 'button';
  resetBtn.textContent = 'Reset';
  resetBtn.style.cssText =
    'padding:8px 12px;border-radius:6px;border:1px solid #e8c47a;' +
    'background:#2b2a24;color:#f2d38a;font:700 11px monospace;cursor:pointer;';

  copyBtn.addEventListener('click', (): void => {
    const json = JSON.stringify(state.tuning, null, 2);
    void navigator.clipboard
      .writeText(json)
      .then((): void => {
        copyBtn.textContent = 'Copied';
        window.setTimeout((): void => {
          copyBtn.textContent = 'Copy JSON';
        }, 1200);
      })
      .catch((): void => {
        copyBtn.textContent = 'Failed';
        window.setTimeout((): void => {
          copyBtn.textContent = 'Copy JSON';
        }, 1200);
      });
  });

  resetBtn.addEventListener('click', (): void => {
    const defaults = cloneTuning(DEFAULT_TUNING);
    for (const spec of TUNING_SLIDERS) {
      const val = defaults[spec.key];
      writeTuningValue(state.tuning, spec.key, val);
      const entry = sliderInputs.get(spec.key);
      if (entry) {
        entry.input.value = String(val);
        entry.readout.textContent = `${val.toFixed(2)}${spec.unit}`;
      }
    }
  });

  let open = false;
  toggleBtn.addEventListener('click', (): void => {
    open = !open;
    panel.style.display = open ? 'block' : 'none';
  });

  btnRow.append(copyBtn, resetBtn);
  panel.appendChild(btnRow);
  wrap.append(toggleBtn, panel);
  document.body.appendChild(wrap);

  return {
    enabled: true,
    updateTelemetry(current: SimState, fps: number): void {
      const bufMs = Math.round(current.closeBufferTimer * 1000);
      const stopMs = Math.round(current.hitStopTimer * 1000);
      statsEl.textContent =
        `FPS ${Math.round(fps)} | FL ${String(current.floor).padStart(2, '0')} | ` +
        `DOOR ${current.door.phase.toUpperCase()} | BUF ${bufMs}ms | STOP ${stopMs}ms`;
    },
    destroy(): void {
      wrap.remove();
    },
  };
}
