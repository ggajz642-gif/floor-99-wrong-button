# Floor 99: Wrong Button — Game Bible (`SPEC.md`)

## 1. Vision & Anti-Vision

### Vision
- **3-Second Visual Hook:** Bright, buzzing, slightly broken 1990s shopping-mall glass elevator climbing toward Floor 99. Every 6 seconds, the brass doors slide open onto an absurd prank trap or micro-challenge.
- **Two Physical Verbs:** Move/shove inside the compact cabin + mash/time the **Close Door** or **Emergency Brake** button before the hazard enters.
- **Kishōtenketsu Pacing:** Teach every trap without a single tutorial pop-up: *Safe Intro → Real Stakes → Subversive Twist → Mastery Payoff*.
- **Clippable Chaos:** Every 6-second floor opening is a built-in YouTube Shorts punchline (`?shorts=1` 9:16 capture mode).

### Anti-Vision (Hard Bans)
- **Zero Slop Visuals:** No dark muddy fog, no busy high-contrast backgrounds that hide hazards, no conflicting asset styles, and **zero system emojis** in UI (custom SVG/Canvas icons only).
- **Zero Synthesized Beeps:** Never use Web Audio API oscillators (`OscillatorNode`) for gameplay SFX. Use real CC0 `.ogg`/`.mp3` foley normalized to `-16 LUFS / -1 dBTP`.
- **Zero Premature Meta-Bloat:** Do not build an IAP shop, 4 biomes, or 30-item store before the 5-Day Verified Toy Test passes on `playgama.ai`.
- **Zero Sluggish Controls:** Never ship linear easing, unbuffered inputs, or raw `requestAnimationFrame` delta physics.

## 2. Core 3-Layer Loop
1. **Micro-Loop (6 Seconds / Per Floor):** Doors chime → 0.8s telegraph peek → Hazard triggers → Player dodges/shoves/mashes Close Door → Heavy mechanical *SLAM* + 50ms hit-stop + floor counter ticks up.
2. **Meso-Loop (1–3 Minutes / The Climb):** Floors 1–99 escalate across 4 mall zones. Surviving streaks builds a **Combo Multiplier**; getting knocked out or trapped triggers instant `< 0.5s` retry (or 1 Rewarded Ad *Emergency Cable Save* per run).
3. **Macro-Loop (Post-Validation Weeks 2–4):** Highest Floor Leaderboard, unlockable elevator cabin skins (90s Brass, Arcade Neon, Golden VIP), and 3 rotating Daily Mall Contracts.

## 3. Exact Game Feel & Timing Math (Non-Negotiable)
| Parameter | Production Target | Implementation Rule |
| :--- | :--- | :--- |
| **Simulation Step** | Fixed `1 / 60` s (`16.67 ms`) | Clamp raw frame `dt` to `0.25 s` max to prevent tab-switch tunneling |
| **Input Latency** | `< 50 ms` (next frame) | Poll inputs cleanly at start of fixed step |
| **Door-Close Input Buffer** | `120 ms` (7 frames) | Pressing Close Door slightly before cooldown ends still triggers cleanly |
| **Dodge / Ledge Grace** | `100 ms` (6 frames) | Forgiving hitbox edges; player hitbox is 15% smaller than visual silhouette |
| **Hit-Stop (Impact Freeze)** | `50–80 ms` (3–5 frames) | Freeze simulation on door slam / heavy shove using unscaled real-time |
| **Camera Shake** | `shake = trauma²` | Directional kick + smooth Perlin/sinusoidal offset, rapid decay |
| **Squash & Stretch** | Volume-preserving | `scaleY = 0.78`, `scaleX = 1 / 0.78 = 1.28`, spring ease-out |

## 4. Visual Hierarchy & Mobile Ergonomics
- **60–30–10 Value Split:** 60% low-saturation mall atrium background, 30% warm mid-contrast brass/tile elevator cabin, 10% high-contrast rim-lit player, hazards, and glowing red/green buttons.
- **Squint Test:** Grayscale + blur must still reveal the player, open doorway, and incoming hazard in `< 200 ms`.
- **Mobile Touch Layout:** Switch strictly via `bridge.device.type` (never screen width). Place floating left-thumb movement pad and right-thumb **CLOSE DOOR** button (`>= 48 dp` / `>= 56x56 CSS px`) inside the bottom-third thumb arc.

## 5. The 4 Mall Zones & 10-Trap Catalog (Kishōtenketsu Escalation)
- **Zone 1 (Floors 1–25 — Sunlit 90s Atrium):** Warm terrazzo tiles, potted palms, buzzing fluorescent hum.
  1. *Rogue Shopping Cart:* Rolls straight down the aisle; sidestep or slam doors early.
  2. *Wet Floor Slip:* Janitor mop puddle slides into cabin; reverses friction for 4 seconds.
  3. *Impatient Security Guard:* Reaches arm into closing doors to pry them back open—must double-tap Close Door.
- **Zone 2 (Floors 26–50 — Neon Food Court):** Magenta/cyan signage, sizzling fryers.
  4. *Flying Tray Volley:* High-speed cafeteria trays; duck/weave behind cabin handrail.
  5. *Fake "Floor 99" Cardboard Cutout:* Looks like the exit; stepping out drops you unless you spot the cardboard standee wobble and slam the door.
  6. *Grease Flood:* Rising floor hazard; hop onto the cabin bench rail.
- **Zone 3 (Floors 51–75 — Arcade & Cineplex):** CRT glow, vibrating bass.
  7. *Pinball Bumper Invader:* Bouncing mascot ball ricochets inside the cabin if doors close late.
  8. *Reversed Buttons Prank:* Close Door and Open Door swap glowing colors for 1 floor (telegraphed by flickering sparks).
- **Zone 4 (Floors 76–99 — Rooftop Maintenance):** High winds, thunderstorm flashes, rattling cables.
  9. *Crosswind Gust:* Violently pulls player toward the open shaft; hold opposite direction + slam door.
  10. *Cable Snap Fake-Out:* Cabin drops 3 floors in freefall; hit the flashing **Emergency Brake** inside the 400ms sweet spot.

## 6. Audio Engineering Spec
- **Format & Loudness:** Real CC0 `.ogg` + `.mp3` clips normalized via `ffmpeg` to **`-16 LUFS` integrated loudness** and **`-1 dBTP` true peak** (`loudnorm=I=-16:TP=-1.0:LRA=7`).
- **4-Tier Mix Hierarchy:** (1) Danger telegraphs & button clicks → (2) Door slams & impacts → (3) Elevator muzak loop (ducked `-4 dB` during alarms) → (4) Subtle cable hum.
- **Anti-Fatigue:** Apply `±6%` random pitch shift and `±1.5 dB` gain variance on every repeated SFX trigger.
