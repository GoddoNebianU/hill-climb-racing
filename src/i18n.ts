import { loadLanguage, saveLanguage } from './save';
import type { StageId } from './stages';
import type { VehicleId } from './vehicles';
import type { WorldId } from './worlds';
import type { EnemyKind, NpcKind } from './enemies';

export type Language = 'en' | 'zh';

type Entry = { en: string; zh: string };

const STRINGS = {
  'app.title': { en: 'Hill Climb Dash', zh: '登山赛车 Dash' },
  'menu.eyebrow': { en: 'OFF-ROAD CAMPAIGN', zh: '越野征程' },
  'menu.title': { en: 'HILL CLIMB', zh: '登山赛车' },
  'menu.subtitle': { en: 'D A S H', zh: '冲 刺' },
  'menu.tagline': { en: 'How far can you climb?', zh: '你能爬多远？' },
  'menu.play': { en: 'START ENGINE', zh: '发动引擎' },
  'menu.stages': { en: 'STAGES', zh: '关卡' },
  'menu.garage': { en: 'GARAGE', zh: '车库' },
  'menu.best': { en: 'BEST  {meters} m', zh: '最佳  {meters} 米' },
  'menu.noRuns': { en: 'NO RUNS YET', zh: '暂无记录' },
  'menu.coins': { en: '{coins} COINS', zh: '{coins} 金币' },
  'menu.stageLine': { en: 'STAGE {number} · {name}', zh: '第 {number} 关 · {name}' },
  'menu.journey': { en: 'JOURNEY', zh: '旅程' },
  'menu.levelLine': { en: '{world} · LEVEL {level}', zh: '{world} · 第 {level} 关' },
  'menu.controls': {
    en: 'ARROWS / A D  drive      F  fire      T  transform      P  pause      M  mute',
    zh: '方向键 / A D 驾驶      F 攻击      T 变身      P 暂停      M 静音',
  },
  'journey.title': { en: 'JOURNEY', zh: '旅程' },
  'journey.subtitle': { en: 'Six worlds. Twenty-four runs. One climb.', zh: '六个世界。二十四段旅程。一次攀登。' },
  'journey.campaign': { en: 'CAMPAIGN', zh: '战役' },
  'journey.endless': { en: 'ENDLESS', zh: '无尽' },
  'journey.back': { en: 'BACK', zh: '返回' },
  'journey.locked': { en: 'LOCKED', zh: '未解锁' },
  'journey.goal': { en: 'GOAL {meters} m', zh: '目标 {meters} 米' },
  'journey.best': { en: 'BEST {meters} m', zh: '最佳 {meters} 米' },
  'journey.medalTimes': { en: 'GOLD {gold}s · SILVER {silver}s', zh: '金 {gold} 秒 · 银 {silver} 秒' },
  'journey.noBest': { en: 'NO RUNS YET', zh: '暂无记录' },
  'journey.level': { en: 'LEVEL {number}', zh: '第 {number} 关' },
  'journey.startLevel': { en: 'START LEVEL', zh: '开始关卡' },
  'journey.startStage': { en: 'START RUN', zh: '开始挑战' },
  'journey.chapterLocked': { en: 'Clear {chapter} to open this world', zh: '通关{chapter}后开放' },
  'journey.levelLocked': { en: 'Clear the previous run first', zh: '先通关上一关' },
  'journey.cleared': { en: '{done}/{total} CLEARED', zh: '已通关 {done}/{total}' },
  'journey.choose': { en: 'SELECT', zh: '选择' },
  'journey.selected': { en: 'SELECTED', zh: '已选择' },
  'medal.none': { en: '—', zh: '—' },
  'medal.bronze': { en: 'BRONZE', zh: '铜牌' },
  'medal.silver': { en: 'SILVER', zh: '银牌' },
  'medal.gold': { en: 'GOLD', zh: '金牌' },
  'world.earth': { en: 'EARTH', zh: '地球' },
  'world.moon': { en: 'MOON', zh: '月球' },
  'world.mars': { en: 'MARS', zh: '火星' },
  'world.space': { en: 'DEEP SPACE', zh: '深空' },
  'world.heaven': { en: 'HEAVEN', zh: '天界' },
  'world.hell': { en: 'HELL', zh: '地狱' },
  'world.earthDesc': { en: 'Green hills, gravity and goblins.', zh: '绿色丘陵，正常重力与哥布林。' },
  'world.moonDesc': { en: 'Low gravity. Long, floaty leaps.', zh: '低重力。漫长飘忽的跳跃。' },
  'world.marsDesc': { en: 'Thin air, dust storms, gunners.', zh: '稀薄空气、沙尘暴与炮手。' },
  'world.spaceDesc': { en: 'Almost weightless. Meteors incoming.', zh: '近乎失重。陨石来袭。' },
  'world.heavenDesc': { en: 'Updrafts and radiant guardians.', zh: '上升气流与光辉守卫。' },
  'world.hellDesc': { en: 'Heavy gravity, brimstone vents.', zh: '沉重重力与硫磺喷口。' },
  'hud.health': { en: 'HULL', zh: '船体' },
  'hud.goal': { en: 'GOAL {meters} m', zh: '目标 {meters} 米' },
  'hud.transform': { en: 'TRANSFORM', zh: '变身' },
  'hud.fire': { en: 'FIRE', zh: '攻击' },
  'hud.aether': { en: 'AETHER', zh: '灵体' },
  'hud.ground': { en: 'GROUND', zh: '地面' },
  'hud.hover': { en: 'HOVER', zh: '悬浮' },
  'hud.level': { en: '{world} · L{level}', zh: '{world} · 第{level}关' },
  'over.victory': { en: 'LEVEL CLEAR', zh: '关卡完成' },
  'over.level': { en: 'LEVEL', zh: '关卡' },
  'over.time': { en: 'TIME', zh: '用时' },
  'over.medal': { en: 'MEDAL', zh: '奖牌' },
  'over.nextLevel': { en: 'NEXT LEVEL', zh: '下一关' },
  'over.map': { en: 'JOURNEY', zh: '旅程' },
  'over.causeHull': { en: 'The hull was torn apart.', zh: '船体被击毁了。' },
  'over.causeLava': { en: 'The brimstone vents burned the driver.', zh: '硫磺喷口烧伤了车手。' },
  'over.causeMeteor': { en: 'A meteor smashed into the vehicle.', zh: '陨石砸中了车辆。' },
  'popup.transform': { en: 'AETHER FORM', zh: '灵体形态' },
  'popup.undoTransform': { en: 'GROUND FORM', zh: '地面形态' },
  'popup.kill': { en: '{name} DOWN  +{points}', zh: '击破{name}  +{points}' },
  'popup.npc': { en: '{name} BLESSING  +{fuel} FUEL', zh: '{name}的祝福  +{fuel} 燃料' },
  'popup.goal': { en: 'GOAL CLEARED', zh: '目标达成' },
  'unit.seconds': { en: '{seconds}s', zh: '{seconds} 秒' },
  'hud.distance': { en: 'DISTANCE', zh: '距离' },
  'hud.best': { en: 'BEST  {meters} m', zh: '最佳  {meters} 米' },
  'hud.speed': { en: '{kmh} km/h', zh: '{kmh} 公里/时' },
  'hud.fuel': { en: 'FUEL', zh: '燃料' },
  'hud.points': { en: 'PTS {points}', zh: '积分 {points}' },
  'hud.stage': { en: 'STAGE {number} · {name}', zh: '第 {number} 关 · {name}' },
  'hud.hint': {
    en: '→ / D  GAS   ·   ← / A  BRAKE   ·   F  FIRE   ·   T  TRANSFORM   ·   P  PAUSE',
    zh: '→ / D 油门   ·   ← / A 刹车   ·   F 攻击   ·   T 变身   ·   P 暂停',
  },
  'hud.gas': { en: 'GAS', zh: '油门' },
  'hud.brake': { en: 'BRAKE', zh: '刹车' },
  'pause.title': { en: 'PAUSED', zh: '已暂停' },
  'pause.subtitle': { en: 'The hills are not going anywhere.', zh: '山就在那里，不急。' },
  'pause.resume': { en: 'RESUME', zh: '继续' },
  'pause.restart': { en: 'RESTART RUN', zh: '重新开始' },
  'pause.menu': { en: 'MAIN MENU', zh: '主菜单' },
  'pause.hint': { en: 'P / ESC resume', zh: 'P / ESC 继续' },
  'garage.title': { en: 'GARAGE', zh: '车库' },
  'garage.coins': { en: '{coins} COINS', zh: '{coins} 金币' },
  'garage.upgrades': { en: 'UPGRADES', zh: '升级' },
  'garage.engine': { en: 'ENGINE', zh: '引擎' },
  'garage.wheels': { en: 'WHEELS', zh: '轮子' },
  'garage.suspension': { en: 'SUSPENSION', zh: '悬挂' },
  'garage.engineDesc': { en: 'Torque ×{current} → ×{next}', zh: '扭矩 ×{current} → ×{next}' },
  'garage.wheelsDesc': { en: 'Wheel radius ×{current} → ×{next}', zh: '轮径 ×{current} → ×{next}' },
  'garage.suspDesc': { en: 'Stiffness +{current}% → +{next}%', zh: '刚度 +{current}% → +{next}%' },
  'garage.level': { en: 'LV {level} / {max}', zh: '等级 {level} / {max}' },
  'garage.buy': { en: 'BUY {cost}', zh: '购买 {cost}' },
  'garage.max': { en: 'MAX', zh: '满级' },
  'garage.need': { en: 'NEED {coins} MORE', zh: '还差 {coins}' },
  'garage.vehicles': { en: 'VEHICLES', zh: '车辆' },
  'garage.jeep': { en: 'JEEP', zh: '吉普' },
  'garage.pickup': { en: 'PICKUP', zh: '皮卡' },
  'garage.buggy': { en: 'BUGGY', zh: '沙滩车' },
  'garage.monster': { en: 'MONSTER', zh: '大脚车' },
  'garage.rally': { en: 'RALLY', zh: '拉力车' },
  'garage.jeepDesc': { en: 'Light · balanced all-rounder', zh: '轻快 · 均衡全能' },
  'garage.pickupDesc': { en: 'Heavy · great grip · stable', zh: '更重 · 抓地强 · 稳健' },
  'garage.buggyDesc': { en: 'Featherweight · soft · spins freely', zh: '极轻 · 悬挂柔软 · 空中灵活' },
  'garage.monsterDesc': { en: 'Huge tyres · immense grip · slow', zh: '巨型轮胎 · 抓地极强 · 速度慢' },
  'garage.rallyDesc': { en: 'Fastest car · low · fragile', zh: '最快的车 · 车身低 · 易损' },
  'garage.spider': { en: 'SPIDER', zh: '蜘蛛' },
  'garage.horse': { en: 'HORSE', zh: '骏马' },
  'garage.cloud': { en: 'CLOUD', zh: '筋斗云' },
  'garage.alien': { en: 'ALIEN', zh: '外星飞碟' },
  'garage.broom': { en: 'BROOM', zh: '女巫扫帚' },
  'garage.rocket': { en: 'ROCKET', zh: '火箭车' },
  'garage.spiderDesc': { en: 'Walker · climbs anything · slow', zh: '步行者 · 攀爬无敌 · 缓慢' },
  'garage.horseDesc': { en: 'Gallops in bursts · loose grip', zh: '奔驰冲刺 · 抓地松散' },
  'garage.cloudDesc': { en: 'Hover · flies over the terrain', zh: '悬浮 · 飞越地形' },
  'garage.alienDesc': { en: 'Hover saucer · plasma cannon', zh: '悬浮飞碟 · 等离子炮' },
  'garage.broomDesc': { en: 'Fast hover · fragile hexes', zh: '高速悬浮 · 脆弱咒术' },
  'garage.rocketDesc': { en: 'Thrust · huge top speed', zh: '喷射 · 极速惊人' },
  'garage.kind.wheel': { en: 'WHEELS', zh: '车轮' },
  'garage.kind.walker': { en: 'WALKER', zh: '步行' },
  'garage.kind.gallop': { en: 'GALLOP', zh: '奔驰' },
  'garage.kind.hover': { en: 'HOVER', zh: '悬浮' },
  'garage.kind.thrust': { en: 'THRUST', zh: '喷射' },
  'garage.power': { en: 'PWR', zh: '动力' },
  'garage.grip': { en: 'GRP', zh: '抓地' },
  'garage.air': { en: 'AIR', zh: '空中' },
  'garage.stageLabel': { en: 'STAGE', zh: '关卡' },
  'garage.select': { en: 'SELECT', zh: '选择' },
  'garage.selected': { en: 'SELECTED', zh: '已选择' },
  'garage.best': { en: 'BEST {meters} m', zh: '最佳 {meters} 米' },
  'garage.noBest': { en: 'NO RUNS', zh: '暂无记录' },
  'garage.start': { en: 'START RUN', zh: '开始挑战' },
  'garage.back': { en: 'BACK', zh: '返回' },
  'garage.hint': { en: 'Upgrades apply to every stage and vehicle.', zh: '升级对所有关卡和车辆永久生效。' },
  'stage.title': { en: 'STAGES', zh: '关卡' },
  'stage.subtitle': { en: 'Pick your terrain', zh: '选择地形' },
  'stage.start': { en: 'START RUN', zh: '开始挑战' },
  'stage.back': { en: 'BACK', zh: '返回' },
  'stage.select': { en: 'SELECT', zh: '选择' },
  'stage.selected': { en: 'SELECTED', zh: '已选择' },
  'stage.locked': { en: 'LOCKED', zh: '未解锁' },
  'stage.unlockHint': { en: 'Reach {meters} m on {stage}', zh: '在{stage}达到 {meters} 米解锁' },
  'stage.best': { en: 'BEST {meters} m', zh: '最佳 {meters} 米' },
  'stage.noBest': { en: 'NO RUNS YET', zh: '暂无记录' },
  'stage.first': { en: 'OPEN FROM THE START', zh: '初始开放' },
  'stage.meadows': { en: 'MEADOW', zh: '草甸' },
  'stage.dunes': { en: 'DUNES', zh: '沙丘' },
  'stage.canyon': { en: 'CANYON', zh: '峡谷' },
  'stage.alpine': { en: 'ALPINE', zh: '雪岭' },
  'stage.volcano': { en: 'VOLCANO', zh: '火山' },
  'stage.meadowsDesc': { en: 'Rolling green hills, forgiving kickers.', zh: '绿色丘陵，跳台友好。' },
  'stage.dunesDesc': { en: 'Long smooth swells and wide launches.', zh: '绵长沙丘，宽阔起跳。' },
  'stage.canyonDesc': { en: 'Jagged rock shelves, short steep kickers.', zh: '崎岖岩壁，短陡跳台。' },
  'stage.alpineDesc': { en: 'Slippery snow and sharp crests.', zh: '湿滑雪面，锋利坡顶。' },
  'stage.volcanoDesc': { en: 'Steep black rock, relentless rhythm.', zh: '陡峭黑岩，节奏凶狠。' },
  'over.totalCoins': { en: 'TOTAL COINS', zh: '总金币' },
  'over.garage': { en: 'GARAGE', zh: '车库' },
  'over.wrecked': { en: 'WRECKED', zh: '撞毁了' },
  'over.outOfFuel': { en: 'OUT OF FUEL', zh: '燃料耗尽' },
  'over.causeRoof': { en: 'The car landed on its roof.', zh: '车顶朝下落地了。' },
  'over.causeHead': { en: 'The driver hit the rocks.', zh: '车手撞上了岩石。' },
  'over.causeFlipped': { en: 'The car flipped over.', zh: '赛车翻了。' },
  'over.causeCrash': { en: 'A hard impact broke the chassis.', zh: '猛烈撞击损坏了车身。' },
  'over.causeFuel': { en: 'The tank ran dry. Grab more cans next run.', zh: '油箱见底了。下一局多捡些油桶。' },
  'over.distance': { en: 'DISTANCE', zh: '距离' },
  'over.coins': { en: 'RUN COINS', zh: '本局金币' },
  'over.points': { en: 'POINTS', zh: '积分' },
  'over.best': { en: 'BEST', zh: '最佳' },
  'over.stageBest': { en: 'STAGE BEST', zh: '关卡最佳' },
  'over.levelBest': { en: 'LEVEL BEST', zh: '本关最佳' },
  'over.newBest': { en: '{meters} m  NEW BEST', zh: '{meters} 米  新纪录' },
  'over.newStage': { en: 'NEW STAGE UNLOCKED', zh: '解锁新关卡' },
  'over.restart': { en: 'RESTART', zh: '重新开始' },
  'over.menu': { en: 'MAIN MENU', zh: '主菜单' },
  'over.hint': { en: 'ENTER / R restart', zh: 'ENTER / R 重新开始' },
  'unit.meters': { en: '{meters} m', zh: '{meters} 米' },
  'popup.flip': { en: 'FLIP!  +150', zh: '翻转！ +150' },
  'popup.air': { en: 'AIR {seconds}s  +{bonus}', zh: '滞空 {seconds} 秒  +{bonus}' },
  'popup.fuel': { en: '+FUEL', zh: '+燃料' },
  'popup.landBonus': { en: 'LANDING +{bonus}', zh: '落地 +{bonus}' },
  'garage.crawler': { en: 'CRAWLER', zh: '爬虫' },
  'garage.wisp': { en: 'WISP', zh: '幽灵' },
  'garage.gunner': { en: 'GUNNER', zh: '炮手' },
  'garage.hound': { en: 'HOUND', zh: '恶犬' },
  'garage.drone': { en: 'DRONE', zh: '无人机' },
  'garage.seraph': { en: 'SERAPH', zh: '炽天使' },
  'garage.imp': { en: 'IMP', zh: '小恶魔' },
  'garage.herder': { en: 'HERDER', zh: '牧羊人' },
  'garage.astronaut': { en: 'ASTRONAUT', zh: '宇航员' },
  'garage.settler': { en: 'SETTLER', zh: '拓荒者' },
  'garage.trader': { en: 'TRADER', zh: '星商' },
  'garage.herald': { en: 'HERALD', zh: '天使' },
  'garage.soul': { en: 'LOST SOUL', zh: '亡魂' },
} as const satisfies Record<string, Entry>;

export type TranslationKey = keyof typeof STRINGS;

export const VEHICLE_NAME_KEYS: Record<VehicleId, TranslationKey> = {
  jeep: 'garage.jeep',
  pickup: 'garage.pickup',
  buggy: 'garage.buggy',
  monster: 'garage.monster',
  rally: 'garage.rally',
  spider: 'garage.spider',
  horse: 'garage.horse',
  cloud: 'garage.cloud',
  alien: 'garage.alien',
  broom: 'garage.broom',
  rocket: 'garage.rocket',
};

export const VEHICLE_DESC_KEYS: Record<VehicleId, TranslationKey> = {
  jeep: 'garage.jeepDesc',
  pickup: 'garage.pickupDesc',
  buggy: 'garage.buggyDesc',
  monster: 'garage.monsterDesc',
  rally: 'garage.rallyDesc',
  spider: 'garage.spiderDesc',
  horse: 'garage.horseDesc',
  cloud: 'garage.cloudDesc',
  alien: 'garage.alienDesc',
  broom: 'garage.broomDesc',
  rocket: 'garage.rocketDesc',
};

export const WORLD_NAME_KEYS: Record<WorldId, TranslationKey> = {
  earth: 'world.earth',
  moon: 'world.moon',
  mars: 'world.mars',
  space: 'world.space',
  heaven: 'world.heaven',
  hell: 'world.hell',
};

export const WORLD_DESC_KEYS: Record<WorldId, TranslationKey> = {
  earth: 'world.earthDesc',
  moon: 'world.moonDesc',
  mars: 'world.marsDesc',
  space: 'world.spaceDesc',
  heaven: 'world.heavenDesc',
  hell: 'world.hellDesc',
};

export const MEDAL_NAME_KEYS: Record<0 | 1 | 2 | 3, TranslationKey> = {
  0: 'medal.none',
  1: 'medal.bronze',
  2: 'medal.silver',
  3: 'medal.gold',
};

export const ENEMY_NAME_KEYS: Record<EnemyKind, TranslationKey> = {
  crawler: 'garage.crawler',
  wisp: 'garage.wisp',
  gunner: 'garage.gunner',
  hound: 'garage.hound',
  drone: 'garage.drone',
  seraph: 'garage.seraph',
  imp: 'garage.imp',
};

export const NPC_NAME_KEYS: Record<NpcKind, TranslationKey> = {
  herder: 'garage.herder',
  astronaut: 'garage.astronaut',
  settler: 'garage.settler',
  trader: 'garage.trader',
  herald: 'garage.herald',
  soul: 'garage.soul',
};

export const STAGE_NAME_KEYS: Record<StageId, TranslationKey> = {
  meadows: 'stage.meadows',
  dunes: 'stage.dunes',
  canyon: 'stage.canyon',
  alpine: 'stage.alpine',
  volcano: 'stage.volcano',
};

export const STAGE_DESC_KEYS: Record<StageId, TranslationKey> = {
  meadows: 'stage.meadowsDesc',
  dunes: 'stage.dunesDesc',
  canyon: 'stage.canyonDesc',
  alpine: 'stage.alpineDesc',
  volcano: 'stage.volcanoDesc',
};

type Params = Record<string, string | number>;
type Listener = () => void;

let current: Language = 'en';
const listeners = new Set<Listener>();

function applyDocumentLanguage(): void {
  document.documentElement.lang = current === 'zh' ? 'zh-CN' : 'en';
  document.title = t('app.title');
}

export function initLanguage(): void {
  current = loadLanguage();
  applyDocumentLanguage();
}

export function getLanguage(): Language {
  return current;
}

export function setLanguage(language: Language): void {
  if (language === current) return;
  current = language;
  saveLanguage(language);
  applyDocumentLanguage();
  for (const listener of [...listeners]) listener();
}

export function onLanguageChange(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function t(key: TranslationKey, params?: Params): string {
  let text: string = STRINGS[key][current];
  if (params) {
    for (const [name, value] of Object.entries(params)) {
      text = text.split(`{${name}}`).join(String(value));
    }
  }
  return text;
}
