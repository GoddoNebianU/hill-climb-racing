import { loadLanguage, saveLanguage } from './save';
import type { StageId } from './stages';
import type { VehicleId } from './progression';

export type Language = 'en' | 'zh';

type Entry = { en: string; zh: string };

const STRINGS = {
  'app.title': { en: 'Hill Climb Dash', zh: '登山赛车 Dash' },
  'menu.eyebrow': { en: 'ENDLESS OFF-ROAD', zh: '无尽越野' },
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
  'menu.controls': {
    en: 'ARROWS / A D  drive      P  pause      M  mute      G  garage      S  stages',
    zh: '方向键 / A D 驾驶      P 暂停      M 静音      G 车库      S 关卡',
  },
  'hud.distance': { en: 'DISTANCE', zh: '距离' },
  'hud.best': { en: 'BEST  {meters} m', zh: '最佳  {meters} 米' },
  'hud.speed': { en: '{kmh} km/h', zh: '{kmh} 公里/时' },
  'hud.fuel': { en: 'FUEL', zh: '燃料' },
  'hud.points': { en: 'PTS {points}', zh: '积分 {points}' },
  'hud.stage': { en: 'STAGE {number} · {name}', zh: '第 {number} 关 · {name}' },
  'hud.hint': {
    en: 'HOLD PEDALS OR  → / D  ·  ← / A     P  PAUSE     M  MUTE',
    zh: '按住踏板或  → / D  ·  ← / A     P 暂停     M 静音',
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
  'garage.rallyDesc': { en: 'Fastest · low · fragile', zh: '极速最高 · 车身低 · 易损' },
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
} as const satisfies Record<string, Entry>;

export type TranslationKey = keyof typeof STRINGS;

export const VEHICLE_NAME_KEYS: Record<VehicleId, TranslationKey> = {
  jeep: 'garage.jeep',
  pickup: 'garage.pickup',
  buggy: 'garage.buggy',
  monster: 'garage.monster',
  rally: 'garage.rally',
};

export const VEHICLE_DESC_KEYS: Record<VehicleId, TranslationKey> = {
  jeep: 'garage.jeepDesc',
  pickup: 'garage.pickupDesc',
  buggy: 'garage.buggyDesc',
  monster: 'garage.monsterDesc',
  rally: 'garage.rallyDesc',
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
