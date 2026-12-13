# Hill Climb Dash · 登山赛车

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Bun](https://img.shields.io/badge/Bun-1.4-000000?logo=bun&logoColor=white)](https://bun.sh/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Phaser](https://img.shields.io/badge/Phaser-3.90-8E44AD)](https://phaser.io/)
[![Matter.js](https://img.shields.io/badge/Matter.js-0.20-4B5563)](https://brm.io/matter-js/)
[![Vite](https://img.shields.io/badge/Vite-7-646CFF?logo=vite&logoColor=white)](https://vite.dev/)

[English](README.md) · **简体中文**

一个用 Phaser 3、Matter.js 和 Vite 制作的无尽越野爬坡游戏。驾驶一辆带弹簧车轴的越野车穿过程序生成的丘陵，收集金币和油桶，从跳台起飞，在空中完成空翻得分；在油箱耗尽或车手撞上岩石之前尽可能开得更远。结算金币可以带回车库，升级引擎、轮子和悬挂，并在轻快的吉普与更重、更稳的卡车之间选择下一局座驾。所有美术和音频都在代码中生成，不依赖任何外部素材文件或网络资源。界面默认英文，并提供可见的 EN / 中文 切换和完整中文翻译。

**在线试玩：** <https://GoddoNebianU.github.io/hill-climb-racing/>

## 截图

![标题界面与 EN / 中文 切换](screenshots/menu.png)

![行驶中的 HUD、金币与油量](screenshots/gameplay.png)

![手机尺寸下的触屏踏板与空翻加分](screenshots/mobile.png)

![车库：金币余额、三条升级线与两台车](screenshots/garage.png)

![结算页把本局金币计入总金币](screenshots/results-coins.png)

![390×844 手机尺寸下可操作的车库](screenshots/garage-mobile.png)

## 功能

- **无尽程序化地形** — 基于 simplex 噪声的高度场，带周期性坡顶和起跳台；地形在镜头前方生成，并在身后回收。
- **真实车辆物理** — Matter.js 车身、两个驱动轮和三角弹簧车轴；油门和刹车为车轮提供扭矩，在空中则用于旋转车身。
- **油量压力** — 油箱持续消耗，踩油门时消耗更快；油量耗尽会进入 `OUT OF FUEL` 结算，除非及时拾取油桶（+30）。
- **得分循环** — 距离（米）、实时速度、金币和积分；完成 360° 空翻奖励 `+150`，滞空超过 0.7 秒按 `24 × 秒数` 奖励。
- **车库经济** — 本局金币只在结算页入账一次；用 150 / 400 / 900 金币购买引擎扭矩（`×1.0 → ×1.45`）、轮径（`×1.0 → ×1.15`）和悬挂刚度（`+0 → +30%`）各三级。升级直接进入 Matter.js 物理参数，而不是只改 UI 数字。
- **两台车** — 吉普轻快均衡；卡车重 22%、轴距更宽、悬挂更硬、空中旋转权限更低，驱动极速低 8%。每台车独立保存最远距离。
- **金币不会重复入账** — 本局金币只结算一次；翻车与没油同帧触发、重试、进车库或回主菜单都不会把同一局金币再加一遍。
- **失焦暂停** — 窗口失焦或切标签页时暂停物理、停引擎音并显示暂停层；回到页面不会自动继续。
- **碰撞判定** — 车顶朝下落地、在地面倒扣，或车手头部触地都会结束本局。
- **最佳距离持久化** — 每台车的最远距离保存在 `localStorage` 中，并显示在标题界面、HUD、车库和结算页。
- **英文 / 中文界面** — 主菜单、车库、HUD 和暂停/结算浮层都有可见的双段切换；切换会立即更新所有文案，持久化到 `localStorage`，并设置 `<html lang>`（`en` 或 `zh-CN`）。
- **键盘、鼠标和触屏** — 屏幕上的 GAS/BRAKE 踏板、暂停/重开/主菜单浮层、车库买入与选车，以及静音开关。
- **自包含的视觉与音频** — 天空、太阳、云、山丘、车辆、金币和地面全部由 canvas 生成；引擎声和音效由 Howler.js 播放合成缓冲区。

## 操作

| 操作 | 键盘 | 鼠标 / 触屏 |
| --- | --- | --- |
| 油门 | `→` 或 `D` | 按住 **GAS** |
| 刹车 / 倒车 | `←` 或 `A` | 按住 **BRAKE** |
| 空中旋转 | `→` / `D`（后空翻），`←` / `A`（前空翻） | 同样的踏板 |
| 暂停 / 继续 | `P` 或 `Esc` | 右上角暂停按钮 |
| 静音 | `M` | 右上角喇叭按钮 |
| 打开车库 | `G`（主菜单） | 菜单或结算页的 **GARAGE** |
| 切换语言 | — | **EN / 中文** 切换（菜单、车库、HUD、浮层） |
| 撞毁后重开 | `Enter` 或 `R` | **RESTART** |
| 返回标题 | — | 暂停 / 结算界面的 **MAIN MENU** |

## 技术栈

| 层次 | 选择 |
| --- | --- |
| 运行时 / 包管理 | [Bun](https://bun.sh/) 1.4.5 |
| 游戏引擎 | [Phaser 3](https://phaser.io/) 3.90 |
| 物理 | [Matter.js](https://brm.io/matter-js/) 0.20 |
| 语言 | [TypeScript](https://www.typescriptlang.org/) 5.8（`tsc --noEmit`） |
| 构建 / 开发服务器 | [Vite](https://vite.dev/) 7.3 |
| 音频 | [Howler.js](https://howlerjs.com/) 2.2 |
| 补间与 UI 动效 | [GSAP](https://gsap.com/) 3.13 |
| 地形噪声 | [simplex-noise](https://github.com/jwagner/simplex-noise.js) 4 |
| 持久化 | `localStorage`（`hcd.progress.v1`、旧版 `hcd.bestDistance`、`hcd.muted`、`hcd.lang`） |
| 部署 | GitHub Actions + GitHub Pages |

## 快速开始

需要 **Bun 1.4+**。

```bash
bun install
bun run dev
bun test        # 进度、存档迁移与车库经济测试
```

打开 <http://localhost:5173>，点击 **START ENGINE**。先点击或触摸一次页面，浏览器才会允许播放声音。

生产构建与本地预览：

```bash
bun run build     # tsc --noEmit && vite build
bun run preview
```

Vite 的 `base` 设为 `./`，因此 `dist/` 也可以部署在 GitHub Pages 项目页这样的子路径下。

## 玩法

踩油门让车轮加速爬坡；同时松开两个踏板，车辆会自然回落。坡顶和跳台会把车弹起，空中按住方向键旋转车身即可完成空翻。注意油量：巡航每秒消耗 `0.5`，油门额外消耗 `2.6`，刹车额外消耗 `0.9`。油桶在镜头前方生成，每个补充 `30`。油量耗尽、车手头部触地、车顶朝下落地，或车辆倒扣停在地面时，本局结束。游戏没有胜利结算——它会一直继续，直到上述任一结局发生。

金币只有在结算页出现时才入账。可以从主菜单或结算页进入车库，购买升级、更换车辆，然后开始下一局。旧版 `hcd.bestDistance` 会被迁移到吉普的纪录中，旧键本身不会被删除，因此老存档的最远距离不会丢失。

## 验证记录

本仓库实测（Bun 1.4.5，Chromium 1234，2026-12-13）：

- `bun test` 通过：2 个测试文件、18 个测试、79 条断言，覆盖价格与等级、购买扣费与不足拒绝、升级倍率、Truck 参数、结算幂等、每车最佳、损坏存档修复、旧存档迁移与刷新持久化。
- `bun run typecheck` 通过（`tsc --noEmit`）。
- `bun run build` 通过：Vite 输出 `dist/`，JS 包 1,468.44 kB（gzip 418.95 kB），CSS 0.28 kB。
- Playwright/Chromium 在 1280×800 跑通真实经济闭环：预置 200 金币 → 进车库 → 买引擎 1 级（余额 50）→ 选卡车 → 跑出 51 m、拾取 11 金币 → 结算显示本局 11、总金币 61 → 刷新后金币 61、引擎 1 级、卡车与卡车最佳 51 m 全部保留 → 结算页 GARAGE 按钮回到车库。未观察到页面异常。
- Playwright 在 390×844 下真实点按车库：买引擎 1 级（200 → 50）并选中卡车；紧凑布局在一屏内完成。另实际切换到中文车库并截图。
- 运行中隐藏标签页（`document.hidden = true` + `visibilitychange`）后 0.5 秒内出现暂停层；随后间隔 1.1 秒的两张截图逐字节一致，说明物理与背景保持静止且没有自动继续。
- 浏览器冒烟还覆盖键盘驾驶、鼠标与触屏踏板、暂停/继续、静音、拾取油桶与油量耗尽、撞毁结算、重开、返回菜单、空翻与滞空奖励，以及所有界面的 EN / 中文 切换。
- 上方截图均为真实运行截图，PNG 均小于 300 kB。
- 运行时没有任何图片、音频或字体素材；纹理和 WAV 缓冲区都在启动时生成。`screenshots/` 下的 PNG 只用于文档展示。

## 许可证

[MIT](LICENSE) © 2026 GoddoNebianU
