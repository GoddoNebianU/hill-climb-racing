# Hill Climb Dash · 登山赛车

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Bun](https://img.shields.io/badge/Bun-1.4-000000?logo=bun&logoColor=white)](https://bun.sh/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Phaser](https://img.shields.io/badge/Phaser-3.90-8E44AD)](https://phaser.io/)
[![Matter.js](https://img.shields.io/badge/Matter.js-0.20-4B5563)](https://brm.io/matter-js/)
[![Vite](https://img.shields.io/badge/Vite-7-646CFF?logo=vite&logoColor=white)](https://vite.dev/)

[English](README.md) · **简体中文**

一个用 Phaser 3、Matter.js 和 Vite 制作的无尽越野爬坡游戏。驾驶五辆长轴距越野车之一，穿越五张程序生成的关卡，收集金币和油桶，从跳台起飞，在空中完成空翻得分；在油箱耗尽或车手撞上岩石之前尽可能开得更远。结算金币可以带回车库，升级引擎、轮子和悬挂，逐步解锁草甸、沙丘、峡谷、雪岭与火山，并挑战每辆车的最远距离。所有美术和音频都在代码中生成，不依赖任何外部素材文件或网络资源。界面默认英文，并提供可见的 EN / 中文 切换和完整中文翻译。

**在线试玩：** <https://GoddoNebianU.github.io/hill-climb-racing/>

## 截图

![标题界面与 EN / 中文 切换](screenshots/menu.png)

![草甸行驶中的 HUD、金币与油量](screenshots/gameplay.png)

![手机宽视野、触屏踏板与前方油桶](screenshots/mobile.png)

![车库：金币余额、三条升级线与五台车](screenshots/garage.png)

![关卡选择：草甸与沙丘开放，后续关卡按距离解锁](screenshots/stages.png)

![结算页把本局金币计入总金币](screenshots/results-coins.png)

![390×844 手机尺寸下可操作的车库](screenshots/garage-mobile.png)

## 功能

- **五张关卡，各有无尽爬坡** — 草甸、沙丘、峡谷、雪岭与火山拥有不同的噪声频率、坡顶与跳台间距、断崖落差、地面摩擦和配色。每张关卡独立记录最佳距离；在上一关达到目标距离即可解锁下一关。
- **手机宽视野** — 跑图镜头在窄屏上保证约 760 个世界像素的横向视野（桌面保持 1:1），并对 HUD、浮层和背景做反向缩放，因此 390 px 屏幕能看到的道路比旧版宽一倍以上。
- **五台差异真实的车辆** — 吉普、皮卡、沙滩车、大脚车与拉力车在车身长宽、轮径、轴距、离地高度、质量、扭矩、极速、悬挂、抓地与空中控制上都不同。车库用动力 / 抓地 / 空中条展示差异。
- **真实的驾驶模型** — 长车身搭配三角弹簧车轴；扭矩驱动的牵引、打滑、滚动阻力、速度平方空气阻力、坡面稳定、悬挂行程与托底刮擦共同作用。落地反馈会按触地垂直速度缩放镜头震动、尘土、音效与奖励分。
- **可信的比例** — 156–196 px 的车身、切进车体的轮拱与 18–33 px 的车轮，取代旧版“短车身 + 超大轮胎”。
- **无尽程序化地形** — 每张关卡独立的 simplex 高度场，带坡顶、起跳台与断崖；地形在镜头前方生成，并在身后回收。
- **油量压力** — 油箱持续消耗，踩油门时消耗更快；油量耗尽会进入 `OUT OF FUEL` 结算，除非及时拾取油桶（+30）。
- **得分循环** — 距离（米）、实时速度、金币和积分；完成 360° 空翻奖励 `+150`，滞空超过 0.7 秒按 `24 × 秒数` 奖励。
- **车库经济** — 本局金币只在结算页入账一次；用 150 / 400 / 900 金币购买引擎扭矩（`×1.0 → ×1.45`）、轮径（`×1.0 → ×1.15`）和悬挂刚度（`+0 → +30%`）各三级。升级直接进入 Matter.js 物理参数，而不是只改 UI 数字。
- **金币不会重复入账** — 本局金币只结算一次；翻车与没油同帧触发、重试、进车库或回主菜单都不会把同一局金币再加一遍。
- **失焦暂停** — 窗口失焦或切标签页时暂停物理、停引擎音并显示暂停层；回到页面不会自动继续。
- **碰撞判定** — 车顶朝下落地、在地面倒扣、车手头部触地，或车身受到高速硬撞击都会结束本局。
- **持久化** — 金币、升级等级、所选车辆与关卡、每车与每关的最佳距离都保存在 `localStorage`；旧版 `hcd.bestDistance` 会并入吉普纪录且不删除。
- **英文 / 中文界面** — 主菜单、车库、关卡选择、HUD 和暂停/结算浮层都有可见的双段切换；切换会立即更新所有文案，持久化到 `localStorage`，并设置 `<html lang>`（`en` 或 `zh-CN`）。
- **键盘、鼠标和触屏** — 屏幕上的 GAS/BRAKE 踏板、暂停/重开/主菜单浮层、车库买入、整卡点击选车、关卡卡片和静音开关。
- **自包含的视觉与音频** — 天空、太阳、云、山丘、五台车、金币和地面全部由 canvas 生成；引擎声、撞击、刮擦与界面音效由 Howler.js 播放合成缓冲区。

## 操作

| 操作 | 键盘 | 鼠标 / 触屏 |
| --- | --- | --- |
| 油门 | `→` 或 `D` | 按住 **GAS** |
| 刹车 / 倒车 | `←` 或 `A` | 按住 **BRAKE** |
| 空中旋转 | `→` / `D`（后空翻），`←` / `A`（前空翻） | 同样的踏板 |
| 暂停 / 继续 | `P` 或 `Esc` | 右上角暂停按钮 |
| 静音 | `M` | 右上角喇叭按钮 |
| 打开车库 | `G`（主菜单） | 菜单或结算页的 **GARAGE** |
| 选择关卡 | `S`（主菜单） | 菜单的 **STAGES**，或车库的关卡按钮 |
| 切换语言 | — | **EN / 中文** 切换（菜单、车库、关卡、HUD、浮层） |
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

踩油门让车轮加速爬坡；同时松开两个踏板，车辆会自然回落。坡顶、跳台和断崖会把车弹起，空中按住方向键旋转车身即可完成空翻。注意油量：巡航每秒消耗 `0.45`，油门额外消耗 `2.4`，刹车额外消耗 `0.85`。油桶在镜头前方生成，每个补充 `30`。油量耗尽、车手头部触地、车顶朝下落地、车辆倒扣，或车身受到高速硬撞击时，本局结束。游戏没有胜利结算——每张关卡都会一直继续，直到上述任一结局发生。

金币只有在结算页出现时才入账。可以从主菜单或结算页进入车库，购买升级、更换车辆，或打开 STAGES 选择地形。在关卡上跑出目标距离即可解锁下一关：草甸 `120 m` 解锁沙丘，沙丘 `220 m` 解锁峡谷，峡谷 `320 m` 解锁雪岭，雪岭 `440 m` 解锁火山。旧版 `hcd.bestDistance` 会被迁移到吉普的纪录中，旧键本身不会被删除，因此老存档的最远距离不会丢失。

## 验证记录

本仓库实测（Bun 1.4.5，Chromium，2026-12-14）：

- `bun test` 通过：5 个测试文件、43 个测试、2,318 条断言，覆盖价格与等级、五车参数、关卡解锁链、关卡地形形状、视野缩放与屏幕层变换、落地反馈阈值、结算幂等、存档迁移与刷新持久化（`tests/progression.test.ts`、`tests/save.test.ts`、`tests/stages.test.ts`、`tests/viewport.test.ts`、`tests/impact.test.ts`）。
- `bun run typecheck` 通过（`tsc --noEmit`）。
- `bun run build` 通过：Vite 输出 `dist/`，JS 包 1,495.29 kB（gzip 427.00 kB），CSS 0.28 kB。
- Chromium 在 1280×800 与 390×844 下实际截取菜单、车库、关卡选择、跑图与结算页。点击沙丘卡片后存档 `stage: "dunes"` 生效；点击拉力车整张卡片后 `vehicle: "rally"` 生效。未观察到页面异常。
- 视野：390×844 计算为 `zoom 0.513` / 横向 760 世界像素；1280×800 保持 1:1。HUD、浮层与背景做了反向缩放，两种尺寸下的像素坐标保持不变。
- 驾驶遥测（60 Hz）：约 1 秒内从 0 加速到 9.3 px/step；25 m 内的正常行驶没有镜头震动或落地反馈；跳台落地会触发震动、尘土、音效与落地加分；持续空中翻转会以车顶落地进入结算。
- 预置一局把 23 枚金币结算进 1,000 金币余额（`totalCoins: 1023`），结算页正确显示本局金币、总金币、关卡最佳与车辆最佳。
- 上方截图均为真实运行截图，PNG 均小于 300 kB。
- 运行时没有任何图片、音频或字体素材；纹理和 WAV 缓冲区都在启动时生成。`screenshots/` 下的 PNG 只用于文档展示。

## 许可证

[MIT](LICENSE) © 2026 GoddoNebianU
