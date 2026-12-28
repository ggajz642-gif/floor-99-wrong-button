import bridge, {
  DEVICE_TYPE,
  type DeviceType,
  EVENT_NAME,
  INTERSTITIAL_STATE,
  LEADERBOARD_TYPE,
  PLATFORM_MESSAGE,
  REWARDED_STATE,
  type SafeAreaInsets,
  VISIBILITY_STATE,
} from '@playgama/bridge';
import { createDefaultSave, type SaveData } from '../core/progression';
import {
  loadSaveFromBridge,
  persistSaveToBridge,
  showNaturalInterstitial,
  showRewardedCableSave,
} from './bridge-storage';

export interface PlatformEventHandlers {
  readonly onPauseChange: (paused: boolean) => void;
  readonly onAudioChange: (enabled: boolean) => void;
}

export interface BridgeCapabilities {
  readonly platformId: string;
  readonly language: string;
  readonly deviceType: DeviceType;
  readonly isRewardedSupported: boolean;
  readonly isInterstitialSupported: boolean;
  readonly isPaymentsSupported: boolean;
  readonly hasLeaderboards: boolean;
  readonly isExternalLinksAllowed: boolean;
  readonly safeArea: SafeAreaInsets;
}

export interface BridgeAdapter {
  readonly isLiveBridge: boolean;
  readonly capabilities: BridgeCapabilities;
  reportLoadingProgress(percent: number): void;
  signalGameReady(): Promise<void>;
  loadSave(dayIndex: number): Promise<SaveData>;
  saveProgress(save: SaveData): Promise<void>;
  showInterstitial(): void;
  showRewardedSave(): Promise<boolean>;
  isPaused(): boolean;
  isAudioEnabled(): boolean;
  subscribe(handlers: PlatformEventHandlers): () => void;
}

const DEFAULT_SAFE_AREA: SafeAreaInsets = {
  top: 0,
  right: 0,
  bottom: 0,
  left: 0,
};

function clampPercent(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, Math.round(value)));
}

function createFallbackAdapter(): BridgeAdapter {
  let paused = document.visibilityState === 'hidden';
  const audioEnabled = true;

  const capabilities: BridgeCapabilities = {
    platformId: 'standalone',
    language: navigator.language.slice(0, 2) || 'en',
    deviceType: DEVICE_TYPE.DESKTOP,
    isRewardedSupported: false,
    isInterstitialSupported: false,
    isPaymentsSupported: false,
    hasLeaderboards: false,
    isExternalLinksAllowed: true,
    safeArea: DEFAULT_SAFE_AREA,
  };

  return {
    isLiveBridge: false,
    capabilities,
    reportLoadingProgress: () => {},
    signalGameReady: async () => {},
    loadSave: async (dayIndex: number) => createDefaultSave(dayIndex),
    saveProgress: async () => {},
    showInterstitial: () => {},
    showRewardedSave: async () => false,
    isPaused: () => paused,
    isAudioEnabled: () => audioEnabled,
    subscribe(handlers: PlatformEventHandlers): () => void {
      const handleVisibility = (): void => {
        paused = document.visibilityState === 'hidden';
        handlers.onPauseChange(paused);
        handlers.onAudioChange(!paused && audioEnabled);
      };
      document.addEventListener('visibilitychange', handleVisibility);
      return (): void => document.removeEventListener('visibilitychange', handleVisibility);
    },
  };
}

function createLiveAdapter(): BridgeAdapter {
  let readySent = false;
  let tabHidden = false;
  let adActive = false;

  const capabilities: BridgeCapabilities = {
    platformId: bridge.platform.id,
    language: bridge.platform.language || 'en',
    deviceType: bridge.device.type,
    isRewardedSupported: bridge.advertisement.isRewardedSupported,
    isInterstitialSupported: bridge.advertisement.isInterstitialSupported,
    isPaymentsSupported: bridge.payments.isSupported,
    hasLeaderboards: bridge.leaderboards.type !== LEADERBOARD_TYPE.NOT_AVAILABLE,
    isExternalLinksAllowed: bridge.platform.isExternalLinksAllowed,
    safeArea: bridge.device.safeArea,
  };

  const computePaused = (): boolean => tabHidden || adActive || bridge.platform.isPaused;
  const computeAudio = (): boolean => !computePaused() && bridge.platform.isAudioEnabled;

  return {
    isLiveBridge: true,
    capabilities,
    reportLoadingProgress(percent: number): void {
      bridge.setGameLoadingProgress(clampPercent(percent));
    },
    async signalGameReady(): Promise<void> {
      if (readySent) return;
      readySent = true;
      await bridge.platform.sendMessage(PLATFORM_MESSAGE.GAME_READY);
    },
    loadSave(dayIndex: number): Promise<SaveData> {
      return loadSaveFromBridge(dayIndex);
    },
    saveProgress(save: SaveData): Promise<void> {
      return persistSaveToBridge(save);
    },
    showInterstitial(): void {
      showNaturalInterstitial();
    },
    showRewardedSave(): Promise<boolean> {
      return showRewardedCableSave();
    },
    isPaused(): boolean {
      return computePaused();
    },
    isAudioEnabled(): boolean {
      return computeAudio();
    },
    subscribe(handlers: PlatformEventHandlers): () => void {
      const emit = (): void => {
        handlers.onPauseChange(computePaused());
        handlers.onAudioChange(computeAudio());
      };
      const onPauseState = (): void => emit();
      const onAudioState = (): void => handlers.onAudioChange(computeAudio());
      const onVisibilityState = (state: unknown): void => {
        tabHidden = state === VISIBILITY_STATE.HIDDEN;
        emit();
      };
      const onInterstitial = (state: unknown): void => {
        adActive = state === INTERSTITIAL_STATE.LOADING || state === INTERSTITIAL_STATE.OPENED;
        emit();
      };
      const onRewarded = (state: unknown): void => {
        adActive = state === REWARDED_STATE.LOADING || state === REWARDED_STATE.OPENED;
        emit();
      };

      bridge.platform.on(EVENT_NAME.PAUSE_STATE_CHANGED, onPauseState);
      bridge.platform.on(EVENT_NAME.AUDIO_STATE_CHANGED, onAudioState);
      bridge.platform.on(EVENT_NAME.VISIBILITY_STATE_CHANGED, onVisibilityState);
      bridge.advertisement.on(EVENT_NAME.INTERSTITIAL_STATE_CHANGED, onInterstitial);
      bridge.advertisement.on(EVENT_NAME.REWARDED_STATE_CHANGED, onRewarded);

      return (): void => {
        bridge.platform.off(EVENT_NAME.PAUSE_STATE_CHANGED, onPauseState);
        bridge.platform.off(EVENT_NAME.AUDIO_STATE_CHANGED, onAudioState);
        bridge.platform.off(EVENT_NAME.VISIBILITY_STATE_CHANGED, onVisibilityState);
        bridge.advertisement.off(EVENT_NAME.INTERSTITIAL_STATE_CHANGED, onInterstitial);
        bridge.advertisement.off(EVENT_NAME.REWARDED_STATE_CHANGED, onRewarded);
      };
    },
  };
}

export async function initializeBridge(): Promise<BridgeAdapter> {
  try {
    await bridge.initialize();
    bridge.setGameLoadingProgress(15);
    return createLiveAdapter();
  } catch {
    return createFallbackAdapter();
  }
}
