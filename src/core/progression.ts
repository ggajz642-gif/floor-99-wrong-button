export type CabinSkinId = 'brass_90s' | 'arcade_neon' | 'golden_vip';

export type ContractMetric = 'climb' | 'block' | 'combo';

export interface DailyContractDef {
  readonly id: string;
  readonly metric: ContractMetric;
  readonly target: number;
}

export interface SaveData {
  version: 1;
  bestFloor: number;
  selectedSkin: CabinSkinId;
  unlockedSkins: CabinSkinId[];
  contractsDay: number;
  contractsProgress: [number, number, number];
  contractsDone: [boolean, boolean, boolean];
  totalContractsDone: number;
}

export const CABIN_SKINS: ReadonlyArray<{
  readonly id: CabinSkinId;
  readonly unlockFloor: number;
  readonly unlockContracts: number;
}> = [
  { id: 'brass_90s', unlockFloor: 1, unlockContracts: 0 },
  { id: 'arcade_neon', unlockFloor: 26, unlockContracts: 0 },
  { id: 'golden_vip', unlockFloor: 51, unlockContracts: 3 },
];

export const SKIN_STOPS: Record<
  CabinSkinId,
  readonly [string, string, string, string, string] | null
> = {
  brass_90s: null,
  arcade_neon: ['#283593', '#5c6bc0', '#40e0d0', '#ab47bc', '#1a237e'],
  golden_vip: ['#9e7217', '#f0c441', '#fff2a6', '#d8a428', '#7a560d'],
};

const CLIMB_TARGETS: ReadonlyArray<number> = [5, 10, 15, 26];
const BLOCK_TARGETS: ReadonlyArray<number> = [3, 5, 8, 12];
const COMBO_TARGETS: ReadonlyArray<number> = [4, 6, 8, 12];

export function getDailyContracts(
  dayIndex: number,
): readonly [DailyContractDef, DailyContractDef, DailyContractDef] {
  const safeDay = Math.max(0, Math.floor(dayIndex));
  const climbTarget = CLIMB_TARGETS[safeDay % CLIMB_TARGETS.length] ?? 5;
  const blockTarget = BLOCK_TARGETS[(safeDay + 1) % BLOCK_TARGETS.length] ?? 3;
  const comboTarget = COMBO_TARGETS[(safeDay + 2) % COMBO_TARGETS.length] ?? 4;
  return [
    { id: `d${safeDay}_climb`, metric: 'climb', target: climbTarget },
    { id: `d${safeDay}_block`, metric: 'block', target: blockTarget },
    { id: `d${safeDay}_combo`, metric: 'combo', target: comboTarget },
  ];
}

export function createDefaultSave(dayIndex: number): SaveData {
  return {
    version: 1,
    bestFloor: 1,
    selectedSkin: 'brass_90s',
    unlockedSkins: ['brass_90s'],
    contractsDay: Math.max(0, Math.floor(dayIndex)),
    contractsProgress: [0, 0, 0],
    contractsDone: [false, false, false],
    totalContractsDone: 0,
  };
}

function isCabinSkinId(value: unknown): value is CabinSkinId {
  return value === 'brass_90s' || value === 'arcade_neon' || value === 'golden_vip';
}

export function normalizeSaveData(raw: unknown, dayIndex: number): SaveData {
  const base = createDefaultSave(dayIndex);
  if (typeof raw !== 'object' || raw === null) {
    return base;
  }
  const rec = raw as Record<string, unknown>;
  if (typeof rec.bestFloor === 'number' && Number.isFinite(rec.bestFloor)) {
    base.bestFloor = Math.max(1, Math.min(99, Math.floor(rec.bestFloor)));
  }
  if (Array.isArray(rec.unlockedSkins)) {
    const valid: CabinSkinId[] = ['brass_90s'];
    for (const item of rec.unlockedSkins) {
      if (isCabinSkinId(item) && !valid.includes(item)) {
        valid.push(item);
      }
    }
    base.unlockedSkins = valid;
  }
  if (isCabinSkinId(rec.selectedSkin) && base.unlockedSkins.includes(rec.selectedSkin)) {
    base.selectedSkin = rec.selectedSkin;
  }
  if (typeof rec.totalContractsDone === 'number' && Number.isFinite(rec.totalContractsDone)) {
    base.totalContractsDone = Math.max(0, Math.floor(rec.totalContractsDone));
  }
  if (typeof rec.contractsDay === 'number' && Math.floor(rec.contractsDay) === base.contractsDay) {
    if (Array.isArray(rec.contractsProgress) && rec.contractsProgress.length === 3) {
      base.contractsProgress = [
        Math.max(0, Number(rec.contractsProgress[0]) || 0),
        Math.max(0, Number(rec.contractsProgress[1]) || 0),
        Math.max(0, Number(rec.contractsProgress[2]) || 0),
      ];
    }
    if (Array.isArray(rec.contractsDone) && rec.contractsDone.length === 3) {
      base.contractsDone = [
        Boolean(rec.contractsDone[0]),
        Boolean(rec.contractsDone[1]),
        Boolean(rec.contractsDone[2]),
      ];
    }
  }
  unlockEligibleSkins(base);
  return base;
}

function unlockEligibleSkins(save: SaveData): boolean {
  let changed = false;
  for (const skin of CABIN_SKINS) {
    if (save.unlockedSkins.includes(skin.id)) {
      continue;
    }
    const byFloor = save.bestFloor >= skin.unlockFloor;
    const byContracts = skin.unlockContracts > 0 && save.totalContractsDone >= skin.unlockContracts;
    if (byFloor || byContracts) {
      save.unlockedSkins.push(skin.id);
      changed = true;
    }
  }
  return changed;
}

export function selectSkin(save: SaveData, skinId: CabinSkinId): boolean {
  if (!save.unlockedSkins.includes(skinId) || save.selectedSkin === skinId) {
    return false;
  }
  save.selectedSkin = skinId;
  return true;
}

export function recordRunProgress(
  save: SaveData,
  floor: number,
  maxCombo: number,
  blockedTraps: number,
  dayIndex: number,
): boolean {
  let changed = false;
  const safeDay = Math.max(0, Math.floor(dayIndex));
  if (save.contractsDay !== safeDay) {
    save.contractsDay = safeDay;
    save.contractsProgress = [0, 0, 0];
    save.contractsDone = [false, false, false];
    changed = true;
  }

  const clampedFloor = Math.max(1, Math.min(99, Math.floor(floor)));
  if (clampedFloor > save.bestFloor) {
    save.bestFloor = clampedFloor;
    changed = true;
  }

  const contracts = getDailyContracts(safeDay);
  const values: readonly [number, number, number] = [clampedFloor, blockedTraps, maxCombo];
  for (let i = 0; i < 3; i += 1) {
    const def = contracts[i];
    if (!def) continue;
    const idx = i as 0 | 1 | 2;
    const prev = save.contractsProgress[idx];
    const next = Math.min(def.target, Math.max(prev, values[idx]));
    if (next > prev) {
      save.contractsProgress[idx] = next;
      changed = true;
    }
    if (!save.contractsDone[idx] && next >= def.target) {
      save.contractsDone[idx] = true;
      save.totalContractsDone += 1;
      changed = true;
    }
  }

  if (unlockEligibleSkins(save)) {
    changed = true;
  }
  return changed;
}
