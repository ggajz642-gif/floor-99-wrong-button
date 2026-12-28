import type { CabinSkinId, ContractMetric } from '../core/progression';
import type { TrapKind } from '../core/types';

export type LocaleCode = 'en' | 'es' | 'pt' | 'ru' | 'de' | 'fr';

export interface I18nStrings {
  readonly closeBtn: string;
  readonly bestLabel: string;
  readonly retry: string;
  readonly cableSave: string;
  readonly outOfOrder: string;
  readonly victoryTitle: string;
  readonly menuBtn: string;
  readonly skinsTitle: string;
  readonly tasksTitle: string;
  readonly locked: string;
  readonly equipped: string;
  readonly skins: Record<CabinSkinId, string>;
  readonly tasks: Record<ContractMetric, string>;
  readonly traps: Record<Exclude<TrapKind, 'none'>, string>;
}

const STRINGS: Record<LocaleCode, I18nStrings> = {
  en: {
    closeBtn: 'CLOSE',
    bestLabel: 'BEST',
    retry: 'RETRY',
    cableSave: 'CABLE SAVE',
    outOfOrder: 'OUT OF ORDER',
    victoryTitle: 'FLOOR 99!',
    menuBtn: 'GEAR',
    skinsTitle: 'CABIN SKINS',
    tasksTitle: 'DAILY TASKS',
    locked: 'LOCKED',
    equipped: 'ACTIVE',
    skins: { brass_90s: '90s Brass', arcade_neon: 'Arcade Neon', golden_vip: 'Golden VIP' },
    tasks: { climb: 'Reach FL', block: 'Block traps', combo: 'Combo x' },
    traps: {
      shopping_cart: 'CART',
      wet_floor: 'SLIP',
      security_guard: '2X CLOSE',
      tray_volley: 'TRAYS',
      fake_exit: 'FAKE 99',
      grease_flood: 'GREASE',
      pinball_bumper: 'PINBALL',
      reversed_buttons: 'SWAPPED',
      crosswind_gust: 'WIND',
      cable_snap: 'BRAKE!',
    },
  },
  es: {
    closeBtn: 'CERRAR',
    bestLabel: 'MEJOR',
    retry: 'REINTENTAR',
    cableSave: 'SALVAR CABLE',
    outOfOrder: 'AVERIADO',
    victoryTitle: 'PISO 99!',
    menuBtn: 'MENU',
    skinsTitle: 'CABINAS',
    tasksTitle: 'TAREAS',
    locked: 'BLOQ.',
    equipped: 'ACTIVA',
    skins: { brass_90s: 'Laton 90s', arcade_neon: 'Neon Arcade', golden_vip: 'VIP Dorado' },
    tasks: { climb: 'Piso', block: 'Bloquear', combo: 'Combo x' },
    traps: {
      shopping_cart: 'CARRO',
      wet_floor: 'MOJADO',
      security_guard: '2X CERRAR',
      tray_volley: 'BANDEJAS',
      fake_exit: 'FALSO 99',
      grease_flood: 'GRASA',
      pinball_bumper: 'PINBALL',
      reversed_buttons: 'INVERTIDO',
      crosswind_gust: 'VIENTO',
      cable_snap: 'FRENO!',
    },
  },
  pt: {
    closeBtn: 'FECHAR',
    bestLabel: 'RECORDE',
    retry: 'TENTAR',
    cableSave: 'SALVAR CABO',
    outOfOrder: 'QUEBRADO',
    victoryTitle: 'ANDAR 99!',
    menuBtn: 'MENU',
    skinsTitle: 'CABINES',
    tasksTitle: 'TAREFAS',
    locked: 'BLOQ.',
    equipped: 'ATIVA',
    skins: { brass_90s: 'Latao 90s', arcade_neon: 'Neon Arcade', golden_vip: 'VIP Ouro' },
    tasks: { climb: 'Andar', block: 'Bloquear', combo: 'Combo x' },
    traps: {
      shopping_cart: 'CARRINHO',
      wet_floor: 'MOLHADO',
      security_guard: '2X FECHAR',
      tray_volley: 'BANDEJAS',
      fake_exit: 'FALSO 99',
      grease_flood: 'OLEO',
      pinball_bumper: 'PINBALL',
      reversed_buttons: 'TROCADO',
      crosswind_gust: 'VENTO',
      cable_snap: 'FREIO!',
    },
  },
  ru: {
    closeBtn: 'ЗАКР.',
    bestLabel: 'РЕК',
    retry: 'ЗАНОВО',
    cableSave: 'СПАСТИ ТРОС',
    outOfOrder: 'АВАРИЯ',
    victoryTitle: 'ЭТАЖ 99!',
    menuBtn: 'МЕНЮ',
    skinsTitle: 'КАБИНЫ',
    tasksTitle: 'ЗАДАЧИ',
    locked: 'ЗАКР.',
    equipped: 'ВЫБР.',
    skins: { brass_90s: 'Латунь 90x', arcade_neon: 'Неон Аркада', golden_vip: 'Золото VIP' },
    tasks: { climb: 'Этаж', block: 'Блок', combo: 'Комбо x' },
    traps: {
      shopping_cart: 'ТЕЛЕЖКА',
      wet_floor: 'ЛУЖА',
      security_guard: '2X ЗАКР.',
      tray_volley: 'ПОДНОСЫ',
      fake_exit: 'ФЕЙК 99',
      grease_flood: 'МАСЛО',
      pinball_bumper: 'ПИНБОЛ',
      reversed_buttons: 'СВАП',
      crosswind_gust: 'ВЕТЕР',
      cable_snap: 'ТОРМОЗ!',
    },
  },
  de: {
    closeBtn: 'ZU',
    bestLabel: 'BEST',
    retry: 'NEU START',
    cableSave: 'SEIL RETTEN',
    outOfOrder: 'DEFEKT',
    victoryTitle: 'ETAGE 99!',
    menuBtn: 'MENU',
    skinsTitle: 'KABINEN',
    tasksTitle: 'AUFGABEN',
    locked: 'SPERR.',
    equipped: 'AKTIV',
    skins: { brass_90s: '90s Messing', arcade_neon: 'Arcade Neon', golden_vip: 'Gold VIP' },
    tasks: { climb: 'Etage', block: 'Blocken', combo: 'Kombo x' },
    traps: {
      shopping_cart: 'WAGEN',
      wet_floor: 'NASS',
      security_guard: '2X ZU',
      tray_volley: 'TABLETTS',
      fake_exit: 'FAKE 99',
      grease_flood: 'FETT',
      pinball_bumper: 'FLIPPER',
      reversed_buttons: 'GETAUSCHT',
      crosswind_gust: 'WIND',
      cable_snap: 'BREMSE!',
    },
  },
  fr: {
    closeBtn: 'FERMER',
    bestLabel: 'MAX',
    retry: 'REJOUER',
    cableSave: 'SAUVER CABLE',
    outOfOrder: 'EN PANNE',
    victoryTitle: 'ETAGE 99!',
    menuBtn: 'MENU',
    skinsTitle: 'CABINES',
    tasksTitle: 'DEFIS',
    locked: 'VERR.',
    equipped: 'ACTIVE',
    skins: { brass_90s: 'Laiton 90s', arcade_neon: 'Neon Arcade', golden_vip: 'VIP Or' },
    tasks: { climb: 'Etage', block: 'Bloquer', combo: 'Combo x' },
    traps: {
      shopping_cart: 'CHARIOT',
      wet_floor: 'SOL MOUILLE',
      security_guard: '2X FERMER',
      tray_volley: 'PLATEAUX',
      fake_exit: 'FAUX 99',
      grease_flood: 'GRAISSE',
      pinball_bumper: 'FLIPPER',
      reversed_buttons: 'INVERSE',
      crosswind_gust: 'VENT',
      cable_snap: 'FREIN!',
    },
  },
};

export function resolveLocale(rawLanguage: string): LocaleCode {
  const code = rawLanguage.trim().toLowerCase().slice(0, 2);
  if (code === 'es' || code === 'pt' || code === 'ru' || code === 'de' || code === 'fr') {
    return code;
  }
  return 'en';
}

export function getI18n(rawLanguage: string): I18nStrings {
  return STRINGS[resolveLocale(rawLanguage)];
}
