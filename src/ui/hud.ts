import type { SimSnapshot, TrapKind } from '../core/types';

export interface HudHandle {
  update(snap: SimSnapshot): void;
  destroy(): void;
}

const FLOOR_SVG =
  '<svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true">' +
  '<rect x="3" y="2" width="14" height="16" rx="2" fill="none" stroke="#f2d38a" stroke-width="1.8"/>' +
  '<path d="M10 6v8M7 9l3-3 3 3" fill="none" stroke="#f2d38a" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';

const COMBO_SVG =
  '<svg viewBox="0 0 20 20" width="15" height="15" aria-hidden="true">' +
  '<path d="M11 2 4 11h5l-1 7 8-10h-5l0-6Z" fill="#ffca28" stroke="#162126" stroke-width="1.2" stroke-linejoin="round"/></svg>';

const TRAP_SVGS: Record<Exclude<TrapKind, 'none'>, string> = {
  shopping_cart:
    '<svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true">' +
    '<path d="M2 4h2l2 8h9l2-6H6" fill="none" stroke="#ff5252" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<circle cx="8" cy="16" r="1.6" fill="#ff5252"/><circle cx="14" cy="16" r="1.6" fill="#ff5252"/></svg>',
  wet_floor:
    '<svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true">' +
    '<path d="M10 3c-2.5 3.6-5 6.3-5 9a5 5 0 0 0 10 0c0-2.7-2.5-5.4-5-9Z" fill="#26c6da"/></svg>',
  security_guard:
    '<svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true">' +
    '<path d="M10 2 4 4.5v5C4 14 6.6 17 10 18c3.4-1 6-4 6-8.5v-5L10 2Z" fill="none" stroke="#ffca28" stroke-width="1.8" stroke-linejoin="round"/>' +
    '<path d="M10 6v4m0 2.5v.5" stroke="#ffca28" stroke-width="1.8" stroke-linecap="round"/></svg>',
};

const TRAP_LABELS: Record<Exclude<TrapKind, 'none'>, string> = {
  shopping_cart: 'CART',
  wet_floor: 'SLIP',
  security_guard: '2X CLOSE',
};

function makeBadge(): HTMLDivElement {
  const el = document.createElement('div');
  el.style.cssText =
    'display:flex;align-items:center;gap:6px;padding:6px 10px;border-radius:8px;' +
    'background:rgba(22,33,38,0.88);border:1.5px solid #e8c47a;color:#fff6dc;' +
    'font:700 12px monospace;letter-spacing:0.06em;box-shadow:0 4px 12px rgba(0,0,0,0.2);';
  return el;
}

export function createHud(onRetry: () => void): HudHandle {
  const root = document.createElement('div');
  root.dataset.gameUi = '1';
  root.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:15;';

  const topLeft = document.createElement('div');
  topLeft.style.cssText =
    'position:fixed;top:12px;left:12px;display:flex;align-items:center;gap:8px;flex-wrap:wrap;';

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
  const bestText = document.createElement('span');
  bestBadge.appendChild(bestText);

  topLeft.append(floorBadge, comboBadge, bestBadge);

  const trapBadge = makeBadge();
  trapBadge.style.cssText +=
    'position:fixed;top:12px;left:50%;transform:translateX(-50%);display:none;';

  const overlay = document.createElement('div');
  overlay.style.cssText =
    'position:fixed;inset:0;display:none;align-items:center;justify-content:center;' +
    'background:rgba(16,24,28,0.58);pointer-events:auto;z-index:30;';

  const card = document.createElement('div');
  card.style.cssText =
    'width:min(300px,84vw);padding:20px;border-radius:14px;background:#162126;' +
    'border:2px solid #f2d38a;text-align:center;color:#fff6dc;' +
    'box-shadow:0 18px 40px rgba(0,0,0,0.45);font-family:Trebuchet MS,sans-serif;';

  const titleEl = document.createElement('div');
  titleEl.style.cssText = 'font-size:26px;font-weight:800;letter-spacing:0.04em;color:#ff7059;';

  const metaEl = document.createElement('div');
  metaEl.style.cssText =
    'margin:10px 0 18px;font:700 13px monospace;color:#e8c47a;line-height:1.6;';

  const retryBtn = document.createElement('button');
  retryBtn.type = 'button';
  retryBtn.textContent = 'RETRY';
  retryBtn.style.cssText =
    'width:100%;height:56px;border-radius:10px;border:2px solid #fff5f5;' +
    'background:#e53935;color:#fff5f5;font:800 18px Trebuchet MS,sans-serif;' +
    'letter-spacing:0.1em;cursor:pointer;touch-action:manipulation;';
  retryBtn.addEventListener('click', onRetry);

  card.append(titleEl, metaEl, retryBtn);
  overlay.appendChild(card);
  root.append(topLeft, trapBadge, overlay);
  document.body.appendChild(root);

  let lastTrapKey: TrapKind = 'none';

  return {
    update(snap: SimSnapshot): void {
      floorText.textContent = `FL ${String(snap.floor).padStart(2, '0')} / 99`;
      bestText.textContent = `BEST ${String(snap.bestFloor).padStart(2, '0')}`;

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
          trapBadge.innerHTML = `${TRAP_SVGS[trapKind]}<span>${TRAP_LABELS[trapKind]}</span>`;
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
        titleEl.textContent = won ? 'FLOOR 99!' : 'OUT OF ORDER';
        titleEl.style.color = won ? '#69f0ae' : '#ff7059';
        const cause = snap.lastKoTrap === 'none' ? '' : ` / ${TRAP_LABELS[snap.lastKoTrap]}`;
        metaEl.textContent =
          `FL ${String(snap.floor).padStart(2, '0')} | BEST ${String(snap.bestFloor).padStart(2, '0')} | ` +
          `MAX x${Math.max(1, snap.maxCombo)}${cause}`;
      }
    },
    destroy(): void {
      retryBtn.removeEventListener('click', onRetry);
      root.remove();
    },
  };
}
