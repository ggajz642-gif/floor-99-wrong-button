import bridge, { EVENT_NAME, REWARDED_STATE } from '@playgama/bridge';
import { createDefaultSave, normalizeSaveData, type SaveData } from '../core/progression';

const SAVE_STORAGE_KEY = 'floor99_save_v1';

export async function loadSaveFromBridge(dayIndex: number): Promise<SaveData> {
  try {
    const raw = await bridge.storage.get(SAVE_STORAGE_KEY, true);
    return normalizeSaveData(raw, dayIndex);
  } catch {
    return createDefaultSave(dayIndex);
  }
}

export async function persistSaveToBridge(save: SaveData): Promise<void> {
  try {
    await bridge.storage.set(SAVE_STORAGE_KEY, save);
  } catch {}
}

export function showNaturalInterstitial(): void {
  if (!bridge.advertisement.isInterstitialSupported) {
    return;
  }
  try {
    bridge.advertisement.showInterstitial('natural_pause');
  } catch {}
}

export function showRewardedCableSave(): Promise<boolean> {
  if (!bridge.advertisement.isRewardedSupported) {
    return Promise.resolve(false);
  }
  return new Promise<boolean>((resolve) => {
    let settled = false;
    let earned = false;

    const finish = (result: boolean): void => {
      if (settled) {
        return;
      }
      settled = true;
      bridge.advertisement.off(EVENT_NAME.REWARDED_STATE_CHANGED, onState);
      resolve(result);
    };

    const onState = (state: unknown): void => {
      if (state === REWARDED_STATE.REWARDED) {
        earned = true;
      } else if (state === REWARDED_STATE.CLOSED) {
        finish(earned);
      } else if (state === REWARDED_STATE.FAILED) {
        finish(false);
      }
    };

    bridge.advertisement.on(EVENT_NAME.REWARDED_STATE_CHANGED, onState);
    try {
      bridge.advertisement.showRewarded('emergency_cable_save');
    } catch {
      finish(false);
    }
  });
}
