# Hill Climb Dash

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Bun](https://img.shields.io/badge/Bun-1.4-000000?logo=bun&logoColor=white)](https://bun.sh/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Phaser](https://img.shields.io/badge/Phaser-3.90-8E44AD)](https://phaser.io/)
[![Matter.js](https://img.shields.io/badge/Matter.js-0.20-4B5563)](https://brm.io/matter-js/)
[![Vite](https://img.shields.io/badge/Vite-7-646CFF?logo=vite&logoColor=white)](https://vite.dev/)

**English** · [简体中文](README.zh-CN.md)

An endless off-road hill climber built with Phaser 3, Matter.js and Vite. Drive one of five long-wheelbase off-roaders across five procedurally generated stages, collect coins and fuel, launch off kickers, and land flips for points before the tank runs dry or the driver hits the rocks. Bank run coins in the garage, spend them on engine, wheel and suspension upgrades, unlock Meadow, Dunes, Canyon, Alpine and Volcano, and chase each vehicle's best distance. All artwork and audio are generated in code, so the game ships with no external asset files or network dependencies. The UI is English by default, with a visible EN / 中文 switch and a full Chinese translation.

**Play online:** <https://GoddoNebianU.github.io/hill-climb-racing/>

## Screenshots

![Title screen with the EN / 中文 switch](screenshots/menu.png)

![Driving across the meadow with the HUD, coins and fuel bar](screenshots/gameplay.png)

![Wide phone view with touch pedals and a fuel can ahead](screenshots/mobile.png)

![Garage with the coin balance, three upgrades and five vehicles](screenshots/garage.png)

![Stage select: Meadow and Dunes open, later stages locked behind distance targets](screenshots/stages.png)

![Run results banking the run's coins into the total balance](screenshots/results-coins.png)

![Garage usable on a 390×844 phone viewport](screenshots/garage-mobile.png)

## Features

- **Five stages, one endless climb each** — Meadow, Dunes, Canyon, Alpine and Volcano have distinct noise octaves, crest and kicker spacing, cliff drop limits, ground friction and colour palettes. Each stage keeps its own best; the next unlocks with distance on the previous one.
- **Wide phone field of view** — the run camera targets about 760 world pixels across a phone screen (1:1 on desktop) and inverse-scales the HUD, overlays and backdrop, so a 390 px viewport shows more than twice the road of the old fixed view.
- **Five vehicles with real differences** — Jeep, Pickup, Buggy, Monster and Rally vary in chassis length and height, wheel radius, axle track, ride height, mass, torque, top speed, suspension, grip and air control. The garage previews each shape with power / grip / air pips.
- **Physical driving model** — long chassis on a triangulated spring axle; torque-scaled traction with wheelspin, rolling resistance, speed-squared drag, slope stabilisation, suspension travel and belly scraping. Landing feedback scales camera shake, dust, sound and bonus points with the vertical speed at touchdown.
- **Believable proportions** — 156–196 px chassis with wheel wells cut into the body and 18–33 px wheels, instead of a short body on oversized tyres.
- **Endless procedural terrain** — per-stage simplex heightfields with crests, launch kickers and cliff drops, generated ahead of the camera and pruned behind it.
- **Fuel pressure** — the tank drains continuously, drains much faster under throttle, and empties into an `OUT OF FUEL` game over unless you collect fuel cans (+30).
- **Score loop** — distance in metres, live speed, coins, points; a completed 360° flip awards `+150`, and airtime over 0.7 s awards `24 × seconds`.
- **Garage economy** — collected coins are banked once at the results screen; spend 150 / 400 / 900 coins on three levels each of engine torque (`×1.0 → ×1.45`), wheel radius (`×1.0 → ×1.15`) and suspension stiffness (`+0 → +30%`). Upgrade effects feed the Matter.js bodies, not just the UI numbers.
- **No double-counted coins** — the run tally is settled exactly once, so crashing on the fuel-out frame, restarting, opening the garage or returning to the menu cannot bank the same coins twice.
- **Focus pause** — losing window focus or switching tabs pauses Matter physics, stops the engine loop and shows the pause overlay; returning to the page never resumes the run automatically.
- **Crash detection** — landing on the roof, flipping over, the driver's head touching the terrain, or a hard chassis impact ends the run.
- **Persistence** — coins, upgrade levels, the selected vehicle and stage, and per-vehicle / per-stage bests live in `localStorage`; the pre-economy `hcd.bestDistance` value is folded into the Jeep record without being deleted.
- **English / 中文 UI** — a visible two-segment switch in the main menu, garage, stage select, HUD and pause/game-over overlays; switching updates every label immediately, persists in `localStorage`, and sets `<html lang>` (`en` or `zh-CN`).
- **Keyboard, mouse and touch** — on-screen GAS/BRAKE pedals, pause/restart/menu overlays, garage purchases, card-wide vehicle taps, stage cards and a mute toggle.
- **Self-contained presentation** — canvas-generated sky, sun, clouds, hills, five vehicles, coins and ground, plus synthesized Howler.js engine, impact, scrape and UI sound buffers.

## Controls

| Action | Keyboard | Mouse / touch |
| --- | --- | --- |
| Throttle | `→` or `D` | Hold **GAS** |
| Brake / reverse | `←` or `A` | Hold **BRAKE** |
| Rotate in mid-air | `→` / `D` (backflip), `←` / `A` (frontflip) | Same pedals |
| Pause / resume | `P` or `Esc` | Pause button (top right) |
| Mute | `M` | Speaker button (top right) |
| Open garage | `G` (main menu) | **GARAGE** on the menu or results screen |
| Choose stage | `S` (main menu) | **STAGES** on the menu, or the stage chip in the garage |
| Switch language | — | **EN / 中文** switch (menu, garage, stage select, HUD, overlays) |
| Restart after a crash | `Enter` or `R` | **RESTART** |
| Back to title | — | **MAIN MENU** on pause / game over |

## Tech stack

| Layer | Choice |
| --- | --- |
| Runtime / package manager | [Bun](https://bun.sh/) 1.4.5 |
| Game engine | [Phaser 3](https://phaser.io/) 3.90 |
| Physics | [Matter.js](https://brm.io/matter-js/) 0.20 |
| Language | [TypeScript](https://www.typescriptlang.org/) 5.8 (`tsc --noEmit`) |
| Build / dev server | [Vite](https://vite.dev/) 7.3 |
| Audio | [Howler.js](https://howlerjs.com/) 2.2 |
| Tweens and UI motion | [GSAP](https://gsap.com/) 3.13 |
| Terrain noise | [simplex-noise](https://github.com/jwagner/simplex-noise.js) 4 |
| Persistence | `localStorage` (`hcd.progress.v1`, legacy `hcd.bestDistance`, `hcd.muted`, `hcd.lang`) |
| Deployment | GitHub Actions + GitHub Pages |

## Quick start

Requires **Bun 1.4+**.

```bash
bun install
bun run dev
bun test        # progression, save migration and economy tests
```

Open <http://localhost:5173> and press **START ENGINE**. Click or tap the page once so the browser can start audio.

Production build and local preview:

```bash
bun run build     # tsc --noEmit && vite build
bun run preview
```

The Vite `base` is `./`, so `dist/` also works under a subpath such as the GitHub Pages project URL.

## How it plays

Throttle builds wheel speed and climbs hills; releasing both pedals lets the car settle. Crests, kickers and cliff lips launch the car, and holding a direction in the air rotates it for flips. Watch the fuel bar: cruising burns `0.45` units/s, throttle adds `2.4`, and braking adds `0.85`. Fuel cans spawn ahead of the camera and restore `30` units. The run ends when the tank empties, the driver's head hits the terrain, the car lands on its roof, it flips over, or a hard chassis impact breaks it. There is no victory screen — each stage is endless until one of those endings.

Coins are only banked when a run ends and the results panel appears. Open the garage from the menu or the results panel, buy upgrades, switch vehicles, or open STAGES to pick terrain. Distance on a stage unlocks the next: `120 m` on Meadow opens Dunes, then `220 m` on Dunes opens Canyon, `320 m` on Canyon opens Alpine and `440 m` on Alpine opens Volcano. The old `hcd.bestDistance` value is migrated into the Jeep record without being deleted, so existing saves keep their record.

## Verification notes

Measured on this checkout (Bun 1.4.5, Chromium, 2026-12-14):

- `bun test` passes: 43 tests / 2,318 assertions across `tests/progression.test.ts`, `tests/save.test.ts`, `tests/stages.test.ts`, `tests/viewport.test.ts` and `tests/impact.test.ts` (garage prices and levels, five-vehicle specs, stage unlock chain, stage profile shape, viewport zoom and layer transforms, landing-feedback thresholds, settlement idempotence, save migration and reload persistence).
- `bun run typecheck` passes (`tsc --noEmit`).
- `bun run build` passes: Vite emits `dist/` with a 1,495.29 kB JS bundle (427.00 kB gzip) and a 0.28 kB CSS file.
- Chromium at 1280×800 and 390×844 captured the menu, garage, stage select, a real run and the results overlay. Selecting Dunes through its stage card persisted `stage: "dunes"`; tapping the Rally card body persisted `vehicle: "rally"`. No page exceptions were observed.
- Field of view: 390×844 computes to `zoom 0.513` / `760 world px` across the screen, while 1280×800 stays at 1:1. HUD, overlays and the backdrop are inverse-scaled, so their pixel coordinates are unchanged at both sizes.
- Driving telemetry at 60 Hz: 0 → ~9.3 px/step in under a second; no camera shake or impact feedback below 25 m of normal driving; wheel-terrain impacts at kicker drops trigger shake, dust, sound and landing points; a held flip ends in a roof crash and the results overlay.
- A seeded run banked 23 coins into the 1,000-coin balance (`totalCoins: 1023`) and the results panel showed the run coins, total coins, stage best and vehicle best.
- Screenshots above are real captures from those runs, stored as PNGs under 300 kB each.
- The runtime contains no image, audio, or font assets; textures and WAV buffers are generated at boot. The PNGs under `screenshots/` exist only for documentation.

## License

[MIT](LICENSE) © 2026 GoddoNebianU
