# Milestone Roadmap (`MILESTONES.md`)

Execute milestones strictly in order. Never start Milestone N+1 until Milestone N's PR is merged and GitHub Actions is green.

## Phase 1: The 5-Day Verified Toy Test (Days 1–5)
- [x] **M1 — Repo, Strict Tooling & Cloud Factory (Day 1)**
  - Scaffold all config files, `AGENTS.md`, `scripts/check-no-comments.ts`, `scripts/verify-build.ts`, `.github/workflows/ci.yml`, `.github/workflows/pack-assets.yml`, and minimal Playgama boot shell.
  - **Exit Gate:** GitHub Actions green, live GitHub Pages URL renders crisp 90s elevator boot frame on phone, `< 5 MB`, `0` console errors.
- [x] **M2 — Core Cabin Physics, 3Cs & `?debug=1` Drawer (Day 2)**
  - Lock `src/core/types.ts` and `src/core/constants.ts`.
  - Implement pure fixed-timestep cabin movement, brass door open/close state machine, `120 ms` input buffer, `50 ms` door-slam hit-stop, and `?debug=1` live slider drawer with Copy JSON.
  - **Exit Gate (Human Thumb-Test #1):** Moving and slamming the door feels snappy and weighty on phone at locked 60 FPS.
- [x] **M3 — First 3 Kishōtenketsu Traps & Instant Retry (Days 3–4)**
  - Implement Zone 1 traps (*Rogue Shopping Cart*, *Wet Floor Slip*, *Impatient Security Guard*), 0.8s door-peek telegraphs, trauma camera shake, object-pooled spark/dust particles, and `< 0.5s` instant retry.
  - Add `scripts/sim-bot.ts` to run 1,000 headless rounds in CI (0 soft-locks).
  - **Exit Gate:** 12-frame `.verify/contact-sheet.png` passes visual readability audit; bot telemetry shows smooth survival curve.
- [x] **M4 — Real CC0 Audio & Mobile Ergonomics Polish (Day 5)**
  - Upload 8–10 real CC0 `.wav` clips (elevator ding, brass door slam, cart rumble, button click, alarm buzz, upbeat muzak loop) to `raw-audio/` so `pack-assets.yml` builds `-16 LUFS` `.ogg`/`.mp3` assets.
  - Wire `src/audio/sound-manager.ts` with pitch variance and Playgama mute/pause sync.
  - **Exit Gate:** Zero synth audio, clean `-16 LUFS` mix, full Playgama Bridge compliance verified.

## Phase 2: The Real-Player Kill-or-Scale Gate (Days 6–7)
- [ ] **M5 — `playgama.ai` Qualification Upload & Cohort Read**
  - Download `playgama-build.zip` from GitHub Actions and upload to `playgama.ai` Qualification.
  - Evaluate First-60-Second Drop-Off and Average Session Playtime on a statistically meaningful cohort.
  - **Decision Gate:** If players clear minute 1 and click retry repeatedly → proceed to Phase 3. If retention stays flat after 2 feel-tuning passes → archive and pivot to Prototype #2 (*Fragile 99: Bridge Prank*) on the exact same repo template.

## Phase 3: Anti-Slop Scale & Multi-Portal Launch (Weeks 2–4)
- [ ] **M6 — Full 4 Mall Zones & 10-Trap Catalog (Week 2)**
  - Add Zones 2–4 and Traps 4–10 with distinct color palettes and escalating speed curves.
- [ ] **M7 — Hybrid Monetization, Localization & Save Sync (Week 3)**
  - Wire batched Bridge Storage (high floor, unlocked cabin skins, daily contracts), `platform.language` JSON localization, natural-pause interstitials (no custom cooldown timers), and 1-per-run Rewarded Ad (*Emergency Cable Save*).
- [ ] **M8 — CTR Packaging, Shorts & Multi-Portal Rollout (Week 4)**
  - Add `?shorts=1` 9:16 clean capture mode, record 10 vertical gameplay hooks on phone, generate 3–5 bright text-free cover art variants, and submit the same Bridge build to **Playgama Catalog / YouTube Playables**, **CrazyGames Basic Launch**, and **Poki**.
