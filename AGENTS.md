# Studio Constitution (Antigravity Remote Agent Rules)

## 1. Non-Negotiable Engineering Rules
- **Zero Comments in `src/`:** Never write `//`, `/* */`, or JSDoc comments anywhere inside `src/`. Express intent through strict TypeScript types, small single-responsibility functions, discriminated unions, and named constants.
- **Strict TypeScript:** Never use `any`, `@ts-ignore`, or `@ts-expect-error`. Must pass `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `noImplicitReturns`, `noUnusedLocals`, and `noUnusedParameters`.
- **Hard File Size Cap:** Keep every file in `src/` under 200 lines. Split modules cleanly before crossing the cap.
- **Zero-Allocation Hot Loops:** Pre-allocate object pools for particles, hazards, and vectors. Never allocate `new` objects or call `.filter()`/`.map()` inside the 60 FPS update loop.
- **Strict Layer Boundaries:**
  - `src/core/` — Pure deterministic simulation (state, physics, trap state machine, scoring). Forbidden imports: DOM (`window`, `document`), Canvas/WebGL, or `@playgama/bridge`.
  - `src/render/` — Visual rendering, interpolation, particles, camera trauma shake. Reads immutable snapshots from `core`.
  - `src/audio/` — Real `.ogg`/`.mp3` playback with pitch/gain variance and mute sync. Never synthesize SFX with Web Audio oscillators.
  - `src/platform/` — Thin Playgama Bridge v2 adapter with a clean local dev fallback.
  - `src/ui/` — Responsive HUD, mobile touch controls, `?debug=1` tuning drawer, and `?shorts=1` capture framing. Zero system emojis.

## 2. Mandatory Playgama & Multi-Portal Compliance
- Keep `playgama-bridge-config.json` at archive root next to `index.html`.
- Load Playgama Bridge SDK synchronously in `<head>` (handled by `@playgama/bridge/vite` in `mode: 'local'`).
- Await `bridge.initialize()` before creating canvas/loading assets, report progress via `setGameLoadingProgress()`, and call `platform.sendMessage('game_ready')` only when the first playable frame is visible and interactive.
- Never use `localStorage`, `sessionStorage`, `IndexedDB`, or cookies; persist save data strictly through batched Bridge Storage.
- Switch desktop vs. touch controls strictly via `bridge.device.type`, never screen width.
- Never bind `Escape` (reserved for exiting browser fullscreen).
- Pause simulation and mute audio immediately on pause, menu, tab-hide, or ad events.
- Dynamically hide unsupported features (`isRewardedSupported`, `payments.isSupported`, `leaderboards.type`, `isExternalLinksAllowed`).
- Keep total `dist/` initial download strictly under 5 MB.

## 3. Definition of Done (Run Before Every PR)
Never open a PR or mark a task complete until this command exits `0`:
`npm run check && npm run build`
