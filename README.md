# Hill Climb Dash

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Bun](https://img.shields.io/badge/Bun-1.4-000000?logo=bun&logoColor=white)](https://bun.sh/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Phaser](https://img.shields.io/badge/Phaser-3.90-8E44AD)](https://phaser.io/)
[![Matter.js](https://img.shields.io/badge/Matter.js-0.20-4B5563)](https://brm.io/matter-js/)
[![Vite](https://img.shields.io/badge/Vite-7-646CFF?logo=vite&logoColor=white)](https://vite.dev/)

**English** · [简体中文](README.zh-CN.md)

An endless off-road hill climber built with Phaser 3, Matter.js and Vite. Drive a spring-axle buggy across procedurally generated hills, collect coins and fuel, launch off kickers, and land flips for points before the tank runs dry or the driver hits the rocks. Bank run coins in the garage, spend them on engine, wheel and suspension upgrades, then pick the balanced Jeep or the heavier, more stable Truck for the next climb. All artwork and audio are generated in code, so the game ships with no external asset files or network dependencies. The UI is English by default, with a visible EN / 中文 switch and a full Chinese translation.

**Play online:** <https://GoddoNebianU.github.io/hill-climb-racing/>

## Screenshots

![Title screen with the EN / 中文 switch](screenshots/menu.png)

![Driving across the hills with the HUD, coins and fuel bar](screenshots/gameplay.png)

![Touch pedals and a flip bonus on a phone-sized viewport](screenshots/mobile.png)

![Garage with the coin balance, three upgrade tracks and two vehicles](screenshots/garage.png)

![Run results banking the run's coins into the total balance](screenshots/results-coins.png)

![Garage usable on a 390×844 phone viewport](screenshots/garage-mobile.png)

## Features

- **Endless procedural terrain** — simplex-noise heightfield with periodic crests and launch kickers, generated ahead of the camera and pruned behind it.
- **Real vehicle physics** — Matter.js chassis, two driven wheels and a triangulated spring axle; throttle and brake apply wheel torque, while the same inputs rotate the car mid-air.
- **Fuel pressure** — the tank drains continuously, drains much faster under throttle, and empties into an `OUT OF FUEL` game over unless you collect fuel cans (+30).
- **Score loop** — distance in metres, live speed, coins, points; a completed 360° flip awards `+150`, and airtime over 0.7 s awards `24 × seconds`.
- **Garage economy** — collected coins are banked once at the results screen; spend 150 / 400 / 900 coins on three levels each of engine torque (`×1.0 → ×1.45`), wheel radius (`×1.0 → ×1.15`) and suspension stiffness (`+0 → +30%`). Upgrade effects feed the Matter.js bodies, not just the UI numbers.
- **Two vehicles** — the Jeep is light and balanced; the Truck is 22% heavier, has a wider axle, stiffer suspension, less mid-air rotation and an 8% lower top-speed target. Each vehicle keeps its own best distance.
- **No double-counted coins** — the run tally is settled exactly once, so crashing on the fuel-out frame, restarting, opening the garage or returning to the menu cannot bank the same coins twice.
- **Focus pause** — losing window focus or switching tabs pauses Matter physics, stops the engine loop and shows the pause overlay; returning to the page never resumes the run automatically.
- **Crash detection** — landing on the roof, flipping over on the ground, or the driver's head touching the terrain ends the run.
- **Per-vehicle best persistence** — Jeep and Truck bests live in `localStorage` and appear on the title screen, HUD, garage and results panel.
- **English / 中文 UI** — a visible two-segment switch in the main menu, garage, HUD and pause/game-over overlays; switching updates every label immediately, persists in `localStorage`, and sets `<html lang>` (`en` or `zh-CN`).
- **Keyboard, mouse and touch** — on-screen GAS/BRAKE pedals, pause/restart/menu overlays, garage purchases and vehicle selection, and a mute toggle.
- **Self-contained presentation** — canvas-generated sky, sun, clouds, hills, car, coins and ground, plus synthesized Howler.js engine and SFX buffers.

## Controls

| Action | Keyboard | Mouse / touch |
| --- | --- | --- |
| Throttle | `→` or `D` | Hold **GAS** |
| Brake / reverse | `←` or `A` | Hold **BRAKE** |
| Rotate in mid-air | `→` / `D` (backflip), `←` / `A` (frontflip) | Same pedals |
| Pause / resume | `P` or `Esc` | Pause button (top right) |
| Mute | `M` | Speaker button (top right) |
| Open garage | `G` (main menu) | **GARAGE** on the menu or results screen |
| Switch language | — | **EN / 中文** switch (menu, garage, HUD, overlays) |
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

Throttle builds wheel speed and climbs hills; releasing both pedals lets the car settle. Crests and kickers launch the car, and holding a direction in the air rotates it for flips. Watch the fuel bar: cruising burns `0.5` units/s, throttle adds `2.6`, and braking adds `0.9`. Fuel cans spawn ahead of the camera and restore `30` units. The run ends when the tank empties, the driver's head hits the terrain, the car lands on its roof, or it comes to rest upside down. There is no victory screen — the run is endless until one of those endings.

Coins are only banked when a run ends and the results panel appears. Open the garage from the menu or the results panel, buy upgrades, switch vehicles, then start the next run. The old `hcd.bestDistance` value is migrated into the Jeep record without being deleted, so existing saves keep their record.

## Verification notes

Measured on this checkout (Bun 1.4.5, Chromium 1234, 2026-12-13):

- `bun test` passes: 18 tests / 79 assertions across `tests/progression.test.ts` and `tests/save.test.ts` (prices and levels, purchase debit and rejection, upgrade multipliers, Truck specs, settlement idempotence, per-vehicle bests, corrupt-save repair, legacy migration, reload persistence).
- `bun run typecheck` passes (`tsc --noEmit`).
- `bun run build` passes: Vite emits `dist/` with a 1,468.44 kB JS bundle (418.95 kB gzip) and a 0.28 kB CSS file.
- Playwright/Chromium at 1280×800 exercised a real economy loop: seed 200 coins → open garage → buy engine level 1 (balance 50) → select Truck → run 51 m and collect 11 coins → results show 11 run coins and 61 total → reload keeps 61 coins, engine level 1, Truck and the 51 m Truck best → the results panel's GARAGE button returns to the garage. No page exceptions were observed.
- Playwright at 390×844 opened the garage, bought engine level 1 (200 → 50) and selected the Truck through real taps; the compact layout fits in one screen. The Chinese garage was also switched and captured.
- Hiding the tab during a run (`document.hidden = true` + `visibilitychange`) showed the pause overlay within 0.5 s; two screenshots 1.1 s apart were byte-identical, confirming the physics and backdrop stayed frozen and the run did not auto-resume.
- Browser smoke coverage also includes keyboard driving, mouse and touch pedals, pause/resume, mute, fuel pickup and fuel-out, crash game over, restart, return to menu, flip and airtime bonuses, and the EN / 中文 switch on every screen.
- Screenshots above are real captures from those runs, stored as PNGs under 300 kB each.
- The runtime contains no image, audio, or font assets; textures and WAV buffers are generated at boot. The PNGs under `screenshots/` exist only for documentation.

## License

[MIT](LICENSE) © 2026 GoddoNebianU
