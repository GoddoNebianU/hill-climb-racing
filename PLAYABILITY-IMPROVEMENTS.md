# Hill Climb 可玩性改进 · Wave 1 / Stage A（车库经济）

日期：2026-12-13
项目：`Games/hill-climb-racing`（Phaser 3 + Matter.js + Vite）
范围：只做 `PLAYABILITY-AUDIT.md` §4.1 的改法 1、4 与第 6 条存档/暂停部分；地形难度、油桶重算、教学遮罩、手机提示留给 Stage B。

## 结果概览

| 目标 | 状态 | 证据 |
|---|---|---|
| 存档增加金币、三类升级、车辆、每车最远距离 | 完成 | `src/progression.ts`、`src/save.ts`；`tests/save.test.ts` |
| 旧 `hcd.bestDistance` 迁移且不清空 | 完成 | 旧键保留，最佳距离并入 Jeep；`tests/save.test.ts` |
| 本局金币结算入总金币，重试/退出不重复 | 完成 | `bankRunCoins` 的 `banked` 幂等守卫；`tests/progression.test.ts` |
| 结算页显示本局金币 + 总金币 | 完成 | `screenshots/results-coins.png` |
| 车库从菜单与结算页可进 | 完成 | 菜单 GARAGE 按钮、结算 GARAGE 按钮 |
| 三档升级价格 150 / 400 / 900 | 完成 | `UPGRADE_COSTS`；单测逐个等级断言 |
| 升级进入真实物理参数 | 完成 | `VehicleSpec` 注入 `Vehicle` 的车轮半径、密度、轴距、悬挂刚度、扭矩、极速、空中控制 |
| 两台车、Truck 更重更稳极速 −8% | 完成 | Truck 密度 ×1.22、轴距 36→40、悬挂 ×1.12、空中控制 ×0.82、驱动极速 ×0.92 |
| 每台车独立最远距离 | 完成 | `ProgressData.bests.{jeep,truck}` |
| 金币不足按钮禁用并提示 | 完成 | 禁用态按钮 + `NEED {n} MORE` 红字 |
| 失焦/切标签 1 秒内暂停、停引擎音、不自动继续 | 完成 | `visibilitychange` + `blur` → `pauseRun()` |
| 刷新后金币/升级/车辆/每车纪录保留 | 完成 | Playwright 真实刷新验证 |
| 390×844 车库可操作 | 完成 | Playwright 在 390×844 实际买入、选车 |
| 单测、typecheck、build | 通过 | 18 tests / `tsc --noEmit` / `vite build` |

## 1. 存档 schema

新键：`hcd.progress.v1`

```json
{
  "totalCoins": 0,
  "upgrades": { "engine": 0, "wheels": 0, "suspension": 0 },
  "vehicle": "jeep",
  "bests": { "jeep": 0, "truck": 0 }
}
```

- `totalCoins`：结算后累计的总金币，车库唯一货币。
- `upgrades`：三类升级各 0–3 级。
- `vehicle`：`"jeep" | "truck"`。
- `bests`：每台车独立的最远距离。
- 旧键 `hcd.bestDistance` 不删除；没有新存档时，它的值迁移为 `bests.jeep`。若新旧同时存在，取两者较大值，避免老玩家纪录丢失。
- 损坏或旧字段缺失的存档由 `normalizeProgress` 修复：等级夹到 0–3、金币/距离取非负整数、未知车辆回落到 Jeep。

## 2. 金币结算

- 本局拾取只写入 `RunTally.coins`；HUD 显示本局金币。
- 只有在 `endRun()` 调用的 `bankRunCoins(progress, tally)` 中才累加进 `totalCoins`。
- `tally.banked` 一旦为真，再次结算返回 `added: 0`，因此：
  - 翻车/没油同帧重复触发结算不会重复入账；
  - 结算页重试、进车库、回主菜单都不会再次入账；
  - 中途退出（暂停 → 主菜单）不结算本局金币，符合“结算时累加”的规则。
- 结算页显示 `RUN COINS`（本局）与 `TOTAL COINS`（总金币），并继续显示距离、积分、最佳。

## 3. GarageScene

`src/scenes/GarageScene.ts`：

- 入口：主菜单 `GARAGE` 按钮（键盘 `G` 也可）、结算页 `GARAGE` 按钮。
- 顶部：金币余额；右上角静音与 EN / 中文；`BACK` 回主菜单；底部 `START RUN` 直接开局。
- 三张升级卡：名称、当前 → 下一档倍率、等级点、`LV n / 3`、`BUY 150/400/900`。
- 金币不足：按钮透明禁用，右下红字 `NEED {n} MORE`；满级显示 `MAX`。
- 两张车辆卡：车辆预览（车体、轮子、车手）、名称、该车最佳距离、特性说明、选择按钮。已选车辆用绿色 `SELECTED` 徽章，不再用低对比度禁用按钮。
- 390×844 使用紧凑高度（卡片 78 / 车辆 112 px），所有操作都在首屏内，无需滚动。
- 语言切换会整页重建；重建延迟到点击事件结束后的下一 tick，避免在 Phaser 指针分发中销毁当前按钮。

## 4. 数值与物理接入

升级效果表（0 → 3 级）：

| 升级 | 倍率 | 价格 | 接入位置 |
|---|---|---|---|
| Engine | 扭矩 ×1.00 / 1.10 / 1.25 / 1.45 | 150 / 400 / 900 | `Vehicle.drive`：轮速目标与接近速率 |
| Wheels | 轮径 ×1.00 / 1.05 / 1.10 / 1.15 | 150 / 400 / 900 | Matter 车轮圆半径、轮胎贴图尺寸、`checkGrounded` 半径 |
| Suspension | 刚度 +0 / +10 / +20 / +30% | 150 / 400 / 900 | Matter 悬挂约束 `stiffness`：0.28 → 0.364 |

车辆参数：

| 车辆 | 质量 | 轴距 | 悬挂基线 | 空中控制 | 驱动极速 |
|---|---|---|---|---|---|
| Jeep | ×1.00 | ±36 px | ×1.00 | ×1.00 | ×1.00 |
| Truck | ×1.22 | ±40 px | ×1.12 | ×0.82 | ×0.92（低 8%） |

- 质量同时作用于车身与车轮密度，不是 UI 数字。
- Truck 更宽轴距、更硬悬挂、更低空中旋转权限 = 更稳；代价是重量与极速。
- 引擎倍率同时提升轮速目标与接近速率（`torqueToSpeed = 0.78 + 0.22 × torque`，`torqueBlend = 0.7 + 0.3 × torque`）。这是本游戏“给车轮设角速度”的驱动模型下，能直接体现扭矩加速度的方式。
- `VehicleSpec` 是纯函数 `vehicleSpec(progress)` 的输出，`Vehicle` 构造时一次性读取；测试直接断言倍率、密度、轴距和悬挂刚度。

## 5. 失焦暂停

- `GameScene` 注册 `window.blur` 与 `document.visibilitychange`；任一触发且状态为 `run` 时调用 `pauseRun()`。
- `pauseRun()` 会：清空键盘/触屏输入、`matter.world.pause()`、`audio.stopEngine()`、显示暂停层。
- 回到页面不会自动恢复；必须点 `RESUME` 或按 `P / ENTER`，符合“不自动继续”。
- 场景 `SHUTDOWN` 时移除两个全局监听，避免重开后重复注册。

## 6. 验证记录

本机实测（Bun 1.4.5、Chromium 1234、2026-12-13）：

- `bun test`：2 个测试文件、18 个测试、79 条断言全部通过。覆盖价格/等级、购买扣费与不足拒绝、倍率、Truck 参数、结算幂等、每车最佳、损坏存档修复、旧键迁移、刷新持久化。
- `bun run typecheck`：通过。
- `bun run build`：通过；`dist/assets/index-*.js` 为 1,468.44 kB（gzip 418.95 kB），CSS 0.28 kB。
- Playwright/Chromium 1280×800 实际流程：
  1. 预置 200 金币 → 菜单进入车库；
  2. 买 Engine 1 级（150）→ 余额 50，`upgrades.engine=1`；
  3. 选 Truck → `vehicle="truck"`；
  4. 开一局，Truck 跑出 51 m，结算 11 金币 → 总金币 61；
  5. 刷新页面：金币 61、Engine 1 级、Truck、Truck 最佳 51 m 全部保留；
  6. 从结算页点 GARAGE 成功返回车库。
- Playwright 390×844：车库完整可操作，实际买入 Engine（200→50）并选中 Truck；无页面异常。
- 切标签暂停：在运行中派发 `visibilitychange`（`document.hidden=true`）后，0.5 s 内出现暂停层；随后 1.1 s 两张截图逐字节一致，说明物理/背景完全静止且未自动恢复。
- 中文车库在 390×844 实际切换并截图检查，无页面异常。
- 截图：`screenshots/garage.png`、`screenshots/results-coins.png`、`screenshots/garage-mobile.png`；菜单图 `screenshots/menu.png` 已随之更新（新增金币与车库入口）。

## 7. 设计边界

- 金币只在本局结算时入账；暂停后直接回主菜单属于放弃本局，不结算。这是“重试/退出不重复计数”的最简一致模型。
- 引擎升级按“驱动扭矩”影响轮速目标与接近速度，不是 Matter 力积分意义上的扭矩；在现有物理结构里这是可感知且可测的实现。
- Truck 的 8% 是驱动轮速目标倍率；实际极速还会受重量、坡度和摩擦影响。
- 旧存档只迁移最远距离，不发放补偿金币；避免凭空改变老玩家经济。

## 8. Stage B 建议（本阶段未做）

1. 地形难度：`Terrain.profile` 振幅上限从 205 提到 260，crest/kicker 高度每 500 m +8%；400 m 后加入泥地（摩擦 0.55）与短陡岩台。
2. 油桶预算：改成“每米消耗 + 15% 余量”的间距，任意 1200 m 内至少 1 桶，油桶价值 35；25% 以下加低频提示与剩余秒数。
3. 首局教学：`bestDistance === 0` 时显示油门 → 空中翻转 → 吃油三步遮罩；手机保留一行 12 px 提示，腾空时 GAS 图标变翻转箭头。
4. 经济扩展：金币结算动画、每车专属涂装/部件、每日挑战或里程任务，避免 900 金币满级后再次失去出口。
5. 平衡复测：满升级 Jeep 与 Truck 在同一随机种子下的平均距离，目标满升级平均 ≥ 1.5× 无升级。
