import type { TrapKind } from '../core/types';

export const FLOOR_SVG =
  '<svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true">' +
  '<rect x="3" y="2" width="14" height="16" rx="2" fill="none" stroke="#f2d38a" stroke-width="1.8"/>' +
  '<path d="M10 6v8M7 9l3-3 3 3" fill="none" stroke="#f2d38a" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';

export const COMBO_SVG =
  '<svg viewBox="0 0 20 20" width="15" height="15" aria-hidden="true">' +
  '<path d="M11 2 4 11h5l-1 7 8-10h-5l0-6Z" fill="#ffca28" stroke="#162126" stroke-width="1.2" stroke-linejoin="round"/></svg>';

export const SOUND_ON_SVG =
  '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">' +
  '<path d="M4 9h4l5-4v14l-5-4H4V9Z" fill="#f2d38a"/>' +
  '<path d="M16 8.5a5 5 0 0 1 0 7M18.8 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="#f2d38a" stroke-width="2" stroke-linecap="round"/></svg>';

export const SOUND_OFF_SVG =
  '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">' +
  '<path d="M4 9h4l5-4v14l-5-4H4V9Z" fill="#9fb0b6"/>' +
  '<path d="m16 9 5 6m0-6-5 6" fill="none" stroke="#ff7059" stroke-width="2.2" stroke-linecap="round"/></svg>';

const WARN_SVG =
  '<svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true">' +
  '<path d="M10 2.5 18 17H2L10 2.5Z" fill="none" stroke="#ffca28" stroke-width="1.8" stroke-linejoin="round"/>' +
  '<path d="M10 8v4m0 2.5v.5" stroke="#ffca28" stroke-width="1.8" stroke-linecap="round"/></svg>';

export const TRAP_SVGS: Record<Exclude<TrapKind, 'none'>, string> = {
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
  tray_volley:
    '<svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true">' +
    '<rect x="2" y="8" width="16" height="6" rx="1.5" fill="none" stroke="#ff7043" stroke-width="1.8"/></svg>',
  fake_exit: WARN_SVG,
  grease_flood:
    '<svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true">' +
    '<path d="M2 12c2-2 4-2 6 0s4 2 6 0 4-2 4 0v5H2v-5Z" fill="#ffca28"/></svg>',
  pinball_bumper:
    '<svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true">' +
    '<circle cx="10" cy="10" r="6.5" fill="#ff4081" stroke="#40e0d0" stroke-width="2"/></svg>',
  reversed_buttons:
    '<svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true">' +
    '<path d="M4 7h12m0 0-3-3m3 3-3 3M16 13H4m0 0 3-3m-3 3 3 3" fill="none" stroke="#40e0d0" stroke-width="1.7" stroke-linecap="round"/></svg>',
  crosswind_gust:
    '<svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true">' +
    '<path d="M3 8h10a2 2 0 1 0-2-2M3 13h12a2 2 0 1 1-2 2" fill="none" stroke="#b3e5fc" stroke-width="1.8" stroke-linecap="round"/></svg>',
  cable_snap:
    '<svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true">' +
    '<path d="M10 2v10m0 0-4-4m4 4 4-4M4 17h12" fill="none" stroke="#ff5252" stroke-width="2" stroke-linecap="round"/></svg>',
};

export const TRAP_LABELS: Record<Exclude<TrapKind, 'none'>, string> = {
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
};
