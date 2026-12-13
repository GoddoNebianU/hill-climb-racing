# Hill Climb Dash · 登山赛车

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Bun](https://img.shields.io/badge/Bun-1.4-000000?logo=bun&logoColor=white)](https://bun.sh/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Phaser](https://img.shields.io/badge/Phaser-3.90-8E44AD)](https://phaser.io/)
[![Matter.js](https://img.shields.io/badge/Matter.js-0.20-4B5563)](https://brm.io/matter-js/)
[![Vite](https://img.shields.io/badge/Vite-7-646CFF?logo=vite&logoColor=white)](https://vite.dev/)

[English](README.md) · **简体中文**

一个用 Phaser 3、Matter.js 和 Vite 制作的无尽越野爬坡游戏。驾驶一辆带弹簧车轴的越野车穿过程序生成的丘陵，收集金币和油桶，从跳台起飞，在空中完成空翻得分；在油箱耗尽或车手撞上岩石之前尽可能开得更远。所有美术和音频都在代码中生成，不依赖任何外部素材文件或网络资源。界面默认英文，并提供可见的 EN / 中文 切换和完整中文翻译。

**在线试玩：** <https://GoddoNebianU.github.io/hill-climb-racing/>

## 截图

![标题界面与 EN / 中文 切换](screenshots/menu.png)

![行驶中的 HUD、金币与油量](screenshots/gameplay.png)

![手机尺寸下的触屏踏板与空翻加分](screenshots/mobile.png)

## 功能

- **无尽程序化地形** — 基于 simplex 噪声的高度场，带周期性坡顶和起跳台；地形在镜头前方生成，并在身后回收。
- **真实车辆物理** — Matter.js 车身、两个驱动轮和三角弹簧车轴；油门和刹车为车轮提供扭矩，在空中则用于旋转车身。
- **油量压力** — 油箱持续消耗，踩油门时消耗更快；油量耗尽会进入 `OUT OF FUEL` 结算，除非及时拾取油桶（+30）。
- **得分循环** — 距离（米）、实时速度、金币和积分；完成 360° 空翻奖励 `+150`，滞空超过 0.7 秒按 `24 × 秒数` 奖励。
- **碰撞判定** — 车顶朝下落地、在地面倒扣，或车手头部触地都会结束本局。
- **最佳距离持久化** — 保存在 `localStorage` 中，并显示在标题界面。
- **英文 / 中文界面** — 主菜单、HUD 和暂停/结算浮层都有可见的双段切换；切换会立即更新所有文案，持久化到 `localStorage`，并设置 `<html lang>`（`en` 或 `zh-CN`）。
- **键盘、鼠标和触屏** — 屏幕上的 GAS/BRAKE 踏板、暂停/重开/主菜单浮层，以及静音开关。
- **自包含的视觉与音频** — 天空、太阳、云、山丘、车辆、金币和地面全部由 canvas 生成；引擎声和音效由 Howler.js 播放合成缓冲区。

## 操作

| 操作 | 键盘 | 鼠标 / 触屏 |
| --- | --- | --- |
| 油门 | `→` 或 `D` | 按住 **GAS** |
| 刹车 / 倒车 | `←` 或 `A` | 按住 **BRAKE** |
| 空中旋转 | `→` / `D`（后空翻），`←` / `A`（前空翻） | 同样的踏板 |
| 暂停 / 继续 | `P` 或 `Esc` | 右上角暂停按钮 |
| 静音 | `M` | 右上角喇叭按钮 |
| 切换语言 | — | **EN / 中文** 切换（菜单、HUD、浮层） |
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
| 持久化 | `localStorage`（`hcd.bestDistance`、`hcd.muted`、`hcd.lang`） |
| 部署 | GitHub Actions + GitHub Pages |

## 快速开始

需要 **Bun 1.4+**。

```bash
bun install
bun run dev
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

## 验证记录

本仓库实测（Bun 1.4.5，Chromium，2026-12-13）：

- `bun run build` 通过：`tsc --noEmit` 无错误，Vite 输出 `dist/`，JS 包 1,454.47 kB（gzip 414.55 kB），CSS 0.28 kB。
- 在 1280×800 和 390×844 下完成浏览器冒烟测试，覆盖键盘驾驶、鼠标与触屏踏板、暂停/继续、静音、拾取油桶与油量耗尽、撞毁结算、重开、返回菜单、空翻与滞空奖励，以及刷新后保留最佳距离；控制台无报错。
- 在主菜单、HUD、暂停浮层和结算浮层都操作过语言切换。每次切换都会立即更新全部可见文案，持久化 `hcd.lang`，并把 `document.documentElement.lang` 设为 `en` 或 `zh-CN`；刷新后保留所选语言。
- 上方截图均为真实运行截图，PNG 均小于 300 kB。
- 运行时没有任何图片、音频或字体素材；纹理和 WAV 缓冲区都在启动时生成。`screenshots/` 下的 PNG 只用于文档展示。

## 许可证

[MIT](LICENSE) © 2026 GoddoNebianU
