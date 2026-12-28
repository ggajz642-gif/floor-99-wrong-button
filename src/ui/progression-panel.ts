import {
  CABIN_SKINS,
  type CabinSkinId,
  getDailyContracts,
  type SaveData,
} from '../core/progression';
import type { I18nStrings } from '../platform/i18n';

export interface ProgressionPanelHandle {
  refresh(save: SaveData): void;
  destroy(): void;
}

const GEAR_SVG =
  '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">' +
  '<circle cx="12" cy="12" r="3.2" fill="none" stroke="#f2d38a" stroke-width="2"/>' +
  '<path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M18.5 5.5l-1.7 1.7M7.2 16.8l-1.7 1.7" ' +
  'stroke="#f2d38a" stroke-width="2" stroke-linecap="round"/></svg>';

export function createProgressionPanel(
  save: SaveData,
  i18n: I18nStrings,
  isTouchMode: boolean,
  onSelectSkin: (skinId: CabinSkinId) => void,
): ProgressionPanelHandle {
  const btnSize = isTouchMode ? 56 : 44;
  const rightPos = isTouchMode ? 76 : 64;

  const wrap = document.createElement('div');
  wrap.dataset.gameUi = '1';
  wrap.style.cssText =
    `position:fixed;top:12px;right:${rightPos}px;z-index:35;` +
    'display:flex;flex-direction:column;align-items:flex-end;gap:8px;';

  const toggleBtn = document.createElement('button');
  toggleBtn.type = 'button';
  toggleBtn.dataset.hudItem = 'skins';
  toggleBtn.setAttribute('aria-label', i18n.menuBtn);
  toggleBtn.innerHTML = GEAR_SVG;
  toggleBtn.style.cssText =
    `width:${btnSize}px;height:${btnSize}px;border-radius:10px;` +
    'border:1.5px solid #e8c47a;background:rgba(22,33,38,0.88);' +
    'display:flex;align-items:center;justify-content:center;cursor:pointer;' +
    'touch-action:manipulation;box-shadow:0 4px 12px rgba(0,0,0,0.2);';

  const card = document.createElement('div');
  card.style.cssText =
    'display:none;width:min(260px,84vw);padding:12px;border-radius:12px;' +
    'border:1.5px solid #f2d38a;background:rgba(16,24,28,0.95);color:#fff6dc;' +
    'font-family:monospace;box-shadow:0 12px 28px rgba(0,0,0,0.45);';

  let open = false;
  toggleBtn.addEventListener('click', (): void => {
    open = !open;
    card.style.display = open ? 'block' : 'none';
  });

  const render = (current: SaveData): void => {
    card.innerHTML = '';

    const skinHeader = document.createElement('div');
    skinHeader.textContent = i18n.skinsTitle;
    skinHeader.style.cssText = 'font-size:11px;font-weight:700;color:#e8c47a;margin-bottom:6px;';
    card.appendChild(skinHeader);

    for (const def of CABIN_SKINS) {
      const unlocked = current.unlockedSkins.includes(def.id);
      const selected = current.selectedSkin === def.id;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.disabled = !unlocked;
      const status = selected
        ? i18n.equipped
        : unlocked
          ? 'OK'
          : `${i18n.locked} FL ${def.unlockFloor}`;
      btn.textContent = `${i18n.skins[def.id]}  [${status}]`;
      btn.style.cssText =
        'width:100%;padding:7px 8px;margin-bottom:5px;border-radius:6px;font:700 11px monospace;' +
        'text-align:left;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;' +
        `border:1px solid ${selected ? '#69f0ae' : unlocked ? '#e8c47a' : '#4a5a61'};` +
        `background:${selected ? '#19382e' : unlocked ? '#223138' : '#182024'};` +
        `color:${unlocked ? '#fff6dc' : '#85969d'};cursor:${unlocked ? 'pointer' : 'default'};`;
      btn.addEventListener('click', (): void => {
        onSelectSkin(def.id);
      });
      card.appendChild(btn);
    }

    const taskHeader = document.createElement('div');
    taskHeader.textContent = i18n.tasksTitle;
    taskHeader.style.cssText = 'font-size:11px;font-weight:700;color:#40e0d0;margin:10px 0 6px;';
    card.appendChild(taskHeader);

    const contracts = getDailyContracts(current.contractsDay);
    for (let i = 0; i < 3; i += 1) {
      const def = contracts[i];
      if (!def) continue;
      const idx = i as 0 | 1 | 2;
      const prog = current.contractsProgress[idx];
      const done = current.contractsDone[idx];
      const row = document.createElement('div');
      row.textContent = `${i18n.tasks[def.metric]} ${def.target}: ${prog}/${def.target}`;
      row.style.cssText =
        `font-size:11px;padding:5px 6px;margin-bottom:4px;border-radius:5px;` +
        `background:${done ? 'rgba(105,240,174,0.16)' : 'rgba(255,255,255,0.06)'};` +
        `color:${done ? '#b9f6ca' : '#dce6e1'};`;
      card.appendChild(row);
    }
  };

  render(save);
  wrap.append(toggleBtn, card);
  document.body.appendChild(wrap);

  return {
    refresh: render,
    destroy(): void {
      wrap.remove();
    },
  };
}
