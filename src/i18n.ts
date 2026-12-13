import { loadLanguage, saveLanguage } from './save';

export type Language = 'en' | 'zh';

type Entry = { en: string; zh: string };

const STRINGS = {
  'app.title': { en: 'Hill Climb Dash', zh: '登山赛车 Dash' },
  'menu.eyebrow': { en: 'ENDLESS OFF-ROAD', zh: '无尽越野' },
  'menu.title': { en: 'HILL CLIMB', zh: '登山赛车' },
  'menu.subtitle': { en: 'D A S H', zh: '冲 刺' },
  'menu.tagline': { en: 'How far can you climb?', zh: '你能爬多远？' },
  'menu.play': { en: 'START ENGINE', zh: '发动引擎' },
  'menu.best': { en: 'BEST  {meters} m', zh: '最佳  {meters} 米' },
  'menu.noRuns': { en: 'NO RUNS YET', zh: '暂无记录' },
  'menu.controls': {
    en: 'ARROWS / A D  drive      P  pause      M  mute',
    zh: '方向键 / A D 驾驶      P 暂停      M 静音',
  },
  'hud.distance': { en: 'DISTANCE', zh: '距离' },
  'hud.best': { en: 'BEST  {meters} m', zh: '最佳  {meters} 米' },
  'hud.speed': { en: '{kmh} km/h', zh: '{kmh} 公里/时' },
  'hud.fuel': { en: 'FUEL', zh: '燃料' },
  'hud.points': { en: 'PTS {points}', zh: '积分 {points}' },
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
  'over.wrecked': { en: 'WRECKED', zh: '撞毁了' },
  'over.outOfFuel': { en: 'OUT OF FUEL', zh: '燃料耗尽' },
  'over.causeRoof': { en: 'The car landed on its roof.', zh: '车顶朝下落地了。' },
  'over.causeHead': { en: 'The driver hit the rocks.', zh: '车手撞上了岩石。' },
  'over.causeFlipped': { en: 'The car flipped over.', zh: '赛车翻了。' },
  'over.causeFuel': { en: 'The tank ran dry. Grab more cans next run.', zh: '油箱见底了。下一局多捡些油桶。' },
  'over.distance': { en: 'DISTANCE', zh: '距离' },
  'over.coins': { en: 'COINS', zh: '金币' },
  'over.points': { en: 'POINTS', zh: '积分' },
  'over.best': { en: 'BEST', zh: '最佳' },
  'over.newBest': { en: '{meters} m  NEW BEST', zh: '{meters} 米  新纪录' },
  'over.restart': { en: 'RESTART', zh: '重新开始' },
  'over.menu': { en: 'MAIN MENU', zh: '主菜单' },
  'over.hint': { en: 'ENTER / R restart', zh: 'ENTER / R 重新开始' },
  'unit.meters': { en: '{meters} m', zh: '{meters} 米' },
  'popup.flip': { en: 'FLIP!  +150', zh: '翻转！ +150' },
  'popup.air': { en: 'AIR {seconds}s  +{bonus}', zh: '滞空 {seconds} 秒  +{bonus}' },
  'popup.fuel': { en: '+FUEL', zh: '+燃料' },
} as const satisfies Record<string, Entry>;

export type TranslationKey = keyof typeof STRINGS;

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
