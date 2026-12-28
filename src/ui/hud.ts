import type { SimSnapshot, TrapKind } from '../core/types';
import type { I18nStrings } from '../platform/i18n';
import { COMBO_SVG, FLOOR_SVG, SOUND_OFF_SVG, SOUND_ON_SVG, TRAP_SVGS } from './hud-icons';

export interface HudOptions {
  readonly i18n: I18nStrings;
  readonly isTouchMode: boolean;
  readonly isRewardedSupported: boolean;
  readonly initialMuted: boolean;
  readonly shortsMode?: boolean;
  readonly onRetry: () => void;
  readonly onCableSave: () => void;
  readonly onToggleMute: () => boolean;
}

export interface HudHandle {
  update(snap: SimSnapshot): void;
  setMuted(muted: boolean): void;
  destroy(): void;
}

function makeBadge(): HTMLDivElement {
  const el = document.createElement('div');
  el.style.cssText =
    'display:flex;align-items:center;gap:6px;padding:6px 10px;border-radius:8px;' +
    'background:rgba(22,33,38,0.88);border:1.5px solid #e8c47a;color:#fff6dc;' +
    'font:700 12px monospace;letter-spacing:0.06em;box-shadow:0 4px 12px rgba(0,0,0,0.2);';
  return el;
}

export function createHud(options: HudOptions): HudHandle {
  const { i18n } = options;
  const isShorts = options.shortsMode === true;
  const root = document.createElement('div');
  root.dataset.gameUi = '1';
  root.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:15;';

  const topLeft = document.createElement('div');
  topLeft.dataset.hudItem = 'status';
  topLeft.style.cssText =
    `position:fixed;top:12px;left:12px;display:${isShorts ? 'none' : 'flex'};` +
    'align-items:center;gap:6px;flex-wrap:wrap;';

  const floorBadge = makeBadge();
  const floorText = document.createElement('span');
  floorBadge.innerHTML = FLOOR_SVG;
  floorBadge.appendChild(floorText);

  const comboBadge = makeBadge();
  comboBadge.style.borderColor = '#ffca28';
  comboBadge.style.display = 'none';
  const comboText = document.createElement('span');
  comboBadge.innerHTML = COMBO_SVG;
  comboBadge.appendChild(comboText);

  const bestBadge = makeBadge();
  bestBadge.style.borderColor = 'rgba(232,196,122,0.55)';
  bestBadge.style.display = isShorts ? 'none' : 'flex';
  const bestText = document.createElement('span');
  bestBadge.appendChild(bestText);
  topLeft.append(floorBadge, comboBadge, bestBadge);

  const muteSize = options.isTouchMode ? 56 : 44;
  const muteBtn = document.createElement('button');
  muteBtn.type = 'button';
  muteBtn.dataset.hudItem = 'mute';
  muteBtn.setAttribute('aria-label', 'Audio');
  muteBtn.style.cssText =
    `position:fixed;top:12px;right:12px;width:${muteSize}px;height:${muteSize}px;` +
    'border-radius:10px;border:1.5px solid #e8c47a;background:rgba(22,33,38,0.88);' +
    `display:${isShorts ? 'none' : 'flex'};align-items:center;justify-content:center;pointer-events:auto;` +
    'cursor:pointer;touch-action:manipulation;box-shadow:0 4px 12px rgba(0,0,0,0.2);';

  const setMutedVisual = (muted: boolean): void => {
    muteBtn.innerHTML = muted ? SOUND_OFF_SVG : SOUND_ON_SVG;
    muteBtn.setAttribute('aria-pressed', String(muted));
  };
  setMutedVisual(options.initialMuted);
  const onMuteClick = (): void => setMutedVisual(options.onToggleMute());
  muteBtn.addEventListener('click', onMuteClick);

  const trapTop = options.isTouchMode ? 76 : 12;
  const trapBadge = makeBadge();
  trapBadge.dataset.hudItem = 'trap';
  trapBadge.style.cssText += `position:fixed;top:${trapTop}px;left:50%;transform:translateX(-50%);display:none;`;

  const overlay = document.createElement('div');
  overlay.style.cssText =
    'position:fixed;inset:0;display:none;align-items:center;justify-content:center;' +
    'background:rgba(16,24,28,0.58);pointer-events:auto;z-index:30;';

  const card = document.createElement('div');
  card.style.cssText =
    'width:min(310px,86vw);padding:20px;border-radius:14px;background:#162126;' +
    'border:2px solid #f2d38a;text-align:center;color:#fff6dc;' +
    'box-shadow:0 18px 40px rgba(0,0,0,0.45);font-family:Trebuchet MS,sans-serif;';

  const titleEl = document.createElement('div');
  titleEl.style.cssText = 'font-size:24px;font-weight:800;letter-spacing:0.04em;color:#ff7059;';

  const metaEl = document.createElement('div');
  metaEl.style.cssText =
    'margin:10px 0 16px;font:700 13px monospace;color:#e8c47a;line-height:1.6;';

  const saveBtn = document.createElement('button');
  saveBtn.type = 'button';
  saveBtn.textContent = i18n.cableSave;
  saveBtn.style.cssText =
    'display:none;width:100%;height:56px;margin-bottom:10px;border-radius:10px;' +
    'border:2px solid #fff3cd;background:#f6b93b;color:#162126;' +
    'font:800 16px Trebuchet MS,sans-serif;letter-spacing:0.06em;cursor:pointer;' +
    'white-space:nowrap;overflow:hidden;text-overflow:ellipsis;';
  saveBtn.addEventListener('click', options.onCableSave);

  const retryBtn = document.createElement('button');
  retryBtn.type = 'button';
  retryBtn.textContent = i18n.retry;
  retryBtn.style.cssText =
    'width:100%;height:56px;border-radius:10px;border:2px solid #fff5f5;' +
    'background:#e53935;color:#fff5f5;font:800 16px Trebuchet MS,sans-serif;' +
    'letter-spacing:0.06em;cursor:pointer;touch-action:manipulation;' +
    'white-space:nowrap;overflow:hidden;text-overflow:ellipsis;';
  retryBtn.addEventListener('click', options.onRetry);

  card.append(titleEl, metaEl, saveBtn, retryBtn);
  overlay.appendChild(card);
  root.append(topLeft, muteBtn, trapBadge, overlay);
  document.body.appendChild(root);

  let lastTrapKey: TrapKind = 'none';

  return {
    update(snap: SimSnapshot): void {
      floorText.textContent = `FL ${String(snap.floor).padStart(2, '0')} / 99`;
      bestText.textContent = `${i18n.bestLabel} ${String(snap.bestFloor).padStart(2, '0')}`;

      if (snap.combo >= 2) {
        comboBadge.style.display = 'flex';
        comboText.textContent = `x${snap.combo}`;
      } else {
        comboBadge.style.display = 'none';
      }

      const trapKind = snap.trap.kind;
      const showTrap =
        snap.mode === 'playing' &&
        trapKind !== 'none' &&
        !snap.trap.blocked &&
        (snap.door.phase === 'peeking' || snap.door.phase === 'open');
      if (showTrap) {
        if (lastTrapKey !== trapKind) {
          trapBadge.innerHTML = `${TRAP_SVGS[trapKind]}<span>${i18n.traps[trapKind]}</span>`;
          lastTrapKey = trapKind;
        }
        trapBadge.style.display = 'flex';
      } else {
        trapBadge.style.display = 'none';
      }

      if (snap.mode === 'playing') {
        overlay.style.display = 'none';
      } else {
        overlay.style.display = 'flex';
        const won = snap.mode === 'victory';
        titleEl.textContent = won ? i18n.victoryTitle : i18n.outOfOrder;
        titleEl.style.color = won ? '#69f0ae' : '#ff7059';
        const cause = snap.lastKoTrap === 'none' ? '' : ` / ${i18n.traps[snap.lastKoTrap]}`;
        metaEl.textContent =
          `FL ${String(snap.floor).padStart(2, '0')} | ${i18n.bestLabel} ${String(snap.bestFloor).padStart(2, '0')} | ` +
          `MAX x${Math.max(1, snap.maxCombo)}${cause}`;
        const canOfferSave = options.isRewardedSupported && !won && !snap.cableSaveUsed;
        saveBtn.style.display = canOfferSave ? 'block' : 'none';
      }
    },
    setMuted: setMutedVisual,
    destroy(): void {
      muteBtn.removeEventListener('click', onMuteClick);
      saveBtn.removeEventListener('click', options.onCableSave);
      retryBtn.removeEventListener('click', options.onRetry);
      root.remove();
    },
  };
}
