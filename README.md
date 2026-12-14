# Hill Climb Dash

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Bun](https://img.shields.io/badge/Bun-1.4-000000?logo=bun&logoColor=white)](https://bun.sh/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Phaser](https://img.shields.io/badge/Phaser-3.90-8E44AD)](https://phaser.io/)
[![Matter.js](https://img.shields.io/badge/Matter.js-0.20-4B5563)](https://brm.io/matter-js/)
[![Vite](https://img.shields.io/badge/Vite-7-646CFF?logo=vite&logoColor=white)](https://vite.dev/)

**English** · [简体中文](README.zh-CN.md)

A six-world off-road campaign built on Phaser 3, Matter.js and Vite. Drive, walk, gallop or hover eleven vehicles across 24 levels on Earth, the Moon, Mars, deep space, Heaven and Hell; shoot hostile creatures, meet travellers, transform into an aether form, and earn bronze/silver/gold medals. The original five-stage endless mode is still there for pure distance runs. All artwork and audio are generated in code, so the game ships with no external asset files or runtime network calls.

**Play online:** <https://GoddoNebianU.github.io/hill-climb-racing/>

## Screenshots

![Title screen with the continue level, Journey, Garage and the aether-capable Cloud](screenshots/menu.png)

![Journey: six chapters, four levels each, per-level medal and best records](screenshots/journey.png)

![Garage page 1: the original five cars with upgrades and per-vehicle stats](screenshots/garage-page1.png)

![Garage page 2: Spider, Horse, Cloud, Alien, Broom and Rocket](screenshots/garage.png)

![Earth on the Spider walker, with the HERDER NPC and a gunner](screenshots/world-earth.png)

![Moon on the Rocket: low gravity, star field and a planet on the horizon](screenshots/world-moon.png)

![Mars on the Horse: dust, red plateaus and hostile gunners](screenshots/world-mars.png)

![Deep space on the Alien saucer: near-weightless terrain and incoming meteors](screenshots/world-space.png)

![Heaven on the Cloud: updrafts, warm light and seraph guardians](screenshots/world-heaven.png)

![Hell on the Broom: heavy gravity, brimstone terrain and vent hazards](screenshots/world-hell.png)

![Combat: a bolt in flight, a gunner, an NPC and the hull bar](screenshots/combat.png)

![Aether transformation: wings out, wheels off the ground, energy orbs underneath](screenshots/transform.png)

![Level clear: medal, time, best and the next unlock](screenshots/results.png)

![Garage at 390×844 with four vehicles per page and touch-sized controls](screenshots/garage-mobile.png)

The 390×844 captures for every world are stored as `screenshots/world-*-mobile.png`; `journey-mobile.png` and `endless-mobile.png` cover the two select modes on a phone.

## What is in the expansion

- **Six worlds with real rule changes** — gravity, surface friction, drag, fuel burn and air control are per-world data. Moon jumps float; space is nearly weightless; Hell is heavy, hot and fast to drain the tank.
- **24 levels in six chapters** — four runs per world with increasing distance goals, faster medal targets, tighter enemy spacing and their own terrain seed. Bronze is a finish, silver and gold are time thresholds.
- **A branching endgame** — Earth → Moon → Mars → Space unlocks in order. After Space, **Heaven and Hell both open**: choose ascension or descent, each with a different hazard and roster.
- **Eleven vehicles, five locomotion families** — the original Jeep, Pickup, Buggy, Monster and Rally sit beside the Spider walker, Horse (stride bursts), Somersault Cloud (hover), Alien saucer (hover), Broom (fast hover) and Rocket (thrust-assisted wheels).
- **Aether transformation** — press `T` or the on-screen button in any campaign level to trade wheels for wings, hover at hull height, gain a faster star weapon and a different handling curve. Press again to return.
- **Combat, NPCs and projectiles** — every vehicle fires its own projectile (`F` or **FIRE**). Crawlers, hounds, wisps, gunners, drones, seraphs and imps chase, shoot or hold posts; friendly herders, astronauts, settlers, traders, heralds and lost souls restore fuel/hull on contact.
- **World hazards** — Mars dust storms push the car, space meteor showers fall on the run line, Hell's brimstone vents erupt under the wheels, Heaven's updrafts lift a held throttle. Moon and Earth are clean runs.
- **Hull and failure variety** — a 100-point hull bar joins the fuel bar; enemy shots, contact, vents and meteors can wreck the run, with specific game-over causes.
- **The original five stages remain** — Journey → **Endless** keeps Meadow, Dunes, Canyon, Alpine and Volcano with their noise profiles, palettes, distance unlock chain and per-stage bests.
- **Per-level records** — best distance, fastest finish and highest medal persist per level; chapter clearing is computed from those records and drives the next unlock.
- **Mobile viewport kept** — 390×844 keeps the inverse-scaled HUD, touch pedals, pause/mute/language controls and now adds FIRE/TRANSFORM above the pedals without covering the road.
- **Persistence and migration** — coins, upgrades, vehicle, stage, endless bests, selected level/chapter/mode and mission records live in `localStorage` (`hcd.progress.v1`). Older saves and `hcd.bestDistance` still migrate.
- **English / 中文** — the whole campaign UI, HUD, results, vehicle/world descriptions and hazards are translated; the switch stays visible on the menu, Journey, Garage, HUD and overlays.

## Worlds

| World | Gravity | Friction | Fuel burn | Hazard | Signature enemies |
| --- | ---: | ---: | ---: | --- | --- |
| Earth | 0.80 | 1.00 | 1.00 | — | crawler, wisp, gunner |
| Moon | 0.32 | 0.82 | 0.90 | — | wisp, crawler, drone |
| Mars | 0.62 | 0.90 | 1.08 | dust storm | gunner, hound, wisp |
| Deep Space | 0.20 | 0.68 | 0.78 | meteors | drone, wisp, gunner |
| Heaven | 0.44 | 0.96 | 0.82 | updraft | seraph, wisp, drone |
| Hell | 1.02 | 1.12 | 1.20 | brimstone vents | imp, hound, gunner |

Goals start at 250 m on Earth and reach 1100 m in the last Hell run. Gold and silver times scale with the goal; the results screen shows the exact thresholds.

## Vehicles

| Vehicle | Family | Weapon | Character |
| --- | --- | --- | --- |
| Jeep | wheels | bolt | balanced all-rounder |
| Pickup | wheels | bolt | heavy, stable, slower |
| Buggy | wheels | bolt | light, soft, air-happy |
| Monster | wheels | bolt | huge tyres, huge grip, slow |
| Rally | wheels | bolt | fastest car, low and fragile |
| Spider | walker | venom | climbs, slow, high grip |
| Horse | gallop | shard | stride bursts, loose grip |
| Cloud | hover | star | floats over terrain |
| Alien | hover | plasma | saucer with a heavy cannon |
| Broom | hover | hex | very fast, very light |
| Rocket | thrust | rocket | highest top speed, jet shove |

Every vehicle has its own chassis size, wheel/feet radius, axle, mass, torque, top speed, suspension, grip, air control, weapon and hover height. Garage upgrades (engine, wheels, suspension) multiply those numbers for every vehicle.

## Controls

| Action | Keyboard | Mouse / touch |
| --- | --- | --- |
| Throttle | `→` or `D` | Hold **GAS** |
| Brake / reverse | `←` or `A` | Hold **BRAKE** |
| Fire projectile | `F` | **FIRE** |
| Transform / revert | `T` | **TRANSFORM** |
| Rotate in mid-air | `→` / `D` (backflip), `←` / `A` (frontflip) | Same pedals |
| Pause / resume | `P` or `Esc` | Pause button |
| Mute | `M` | Speaker button |
| Journey / level select | — | **JOURNEY** on the menu or results |
| Open garage | `G` (menu) | **GARAGE** on the menu |
| Switch language | — | **EN / 中文** switch |
| Restart after a result | `Enter` or `R` | **RESTART** |
| Next level | — | **NEXT LEVEL** on a clear |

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

No new runtime dependency was added for the expansion. Phaser already covers rendering, particles, input and scenes; Matter covers constraints and collisions; Howler synthesizes the new shoot/hurt sounds; GSAP handles overlays; simplex-noise shapes the terrain. A second UI or particle library would duplicate code that already exists, so the expansion keeps the five-library stack.

## Architecture

- `src/vehicles.ts` — 11 vehicle definitions, five locomotion families, upgrade scaling, aether transformation spec.
- `src/worlds.ts` — gravity, friction, drag, fuel burn, palettes, hazards, enemy/NPC rosters and sky styles.
- `src/chapters.ts` — 24 level definitions, goals, medal thresholds, unlock rules and mission records.
- `src/enemies.ts` / `src/combat.ts` — creature stats, projectile maths, overlap checks, hull damage and rewards.
- `src/progression.ts` — garage economy, campaign state, endless stage state and run settlement.
- `src/scenes/GameScene.ts` — orchestration: terrain streaming, combat, hazards, transformation, HUD and results.
- `src/textures.ts` / `src/Backdrop.ts` — procedural vehicles, creatures, wings, projectiles, skies and parallax.

All balance rules, world physics, medal and unlock logic are pure and unit-tested without a browser.

## Quick start

Requires **Bun 1.4+**.

```bash
bun install
bun run dev
bun test        # 74 tests covering worlds, vehicles, chapters, combat, save and progression
```

Open <http://localhost:5173>. Click or tap the page once so the browser can start audio.

Production build and local preview:

```bash
bun run build     # tsc --noEmit && vite build
bun run preview
```

The Vite `base` is `./`, so `dist/` also works under a GitHub Pages subpath.

## How it plays

Pick a level in **JOURNEY** or press **START ENGINE** to continue the selected run. The tank drains continuously and much faster under throttle; fuel cans restore 30. Coins fund garage upgrades and are banked once at the result screen. Reach the level goal before the hull or tank empties to clear it; your time decides bronze, silver or gold. A finish writes the level's best distance, fastest time, medal and unlocks the next level. Clearing all four levels of a chapter opens the next world; after Space, Heaven and Hell both open.

Crashing, landing on the roof, losing the driver to the terrain, enemy fire, vents and meteors all end the run. Campaign results also keep the distance record even on a failed run.

The **Endless** tab keeps the original five-stage loop intact: Meadow, Dunes, Canyon, Alpine and Volcano each have their own noise, palette, friction and distance-gated unlock, with per-stage bests and no level goal.

## Verification notes

Measured on this checkout (Bun 1.4.5, Chromium, 2026-12-14):

- `bun test` passes: **74 tests / 3,044 assertions** across worlds, vehicles, chapters, combat, save migration, progression, stages, viewport and impact feedback.
- `bun run typecheck` passes (`tsc --noEmit`).
- `bun run build` passes: Vite emits `dist/` with a **1,557.36 kB** JS bundle (**444.66 kB** gzip) and a 0.28 kB CSS file.
- Chromium at 1280×720 and 390×844 captured every world plus combat and transformation; the 390×844 HUD keeps the goal, best, speed, fuel, hull and action buttons clear of the road.
- Earth level 1 was completed in a real run at **250 m / 13.8 s**, earned gold, saved the mission and showed the next-level unlock.
- **NEXT LEVEL** writes the next level id (`earth-2`) to `hcd.progress.v1` and restarts the run on it.
- Projectiles hit creatures: a gunner dropped from 4 HP to 3 on a bolt hit; enemy fire reduced the hull from 100 to 86 in the same run.
- Hazards fire: a meteor landed a 17-damage hit in Space; a brimstone vent dealt 13 damage and set a 2.6 s cooldown in Hell; Mars storms push the chassis.
- Transformation toggles the vehicle to hover, raises it to 78+ world pixels above the surface, shows wings/aura and switches the HUD label to AETHER; toggling back restores wheel contact.
- Save/reload preserves coins, vehicle, mode, chapter, level, per-level bests, medals and fastest times.
- No page exceptions were observed in the checked runs.
- Screenshots are real Chromium captures; the WebGL stills were captured with SwiftShader so world tints match the shipped renderer.

## Deliberately deferred

- No online leaderboard, accounts or backend; the brief forbids a runtime network dependency, so records stay local.
- No 3D worlds or rotating cameras; the game is a 2D side-view climber and the expansion keeps that readable silhouette.
- No new third-party library: the existing stack already covers physics, particles, audio, tweens and noise in less code than a second abstraction would save.

## License

[MIT](LICENSE) © 2026 GoddoNebianU
