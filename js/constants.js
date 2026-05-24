// 花色常量
export const SUITS = {
  WAN: 'wan',    // 万
  TIAO: 'tiao',  // 条
  TONG: 'tong',  // 筒
  FENG: 'feng',  // 风
  JIAN: 'jian'   // 箭
};

// 风牌值
export const WINDS = {
  DONG: 1,  // 东
  NAN: 2,   // 南
  XI: 3,    // 西
  BEI: 4    // 北
};

// 箭牌值
export const DRAGONS = {
  ZHONG: 1, // 中
  FA: 2,    // 发
  BAI: 3    // 白
};

// 花牌值
export const FLOWERS = {
  PLUM: 1,      // 梅
  ORCHID: 2,    // 兰
  BAMBOO: 3,    // 竹
  CHRYSANTHEMUM: 4, // 菊
  SPRING: 5,    // 春
  SUMMER: 6,    // 夏
  AUTUMN: 7,    // 秋
  WINTER: 8     // 冬
};

// 花色显示名称
export const SUIT_NAMES = {
  wan: '万',
  tiao: '条',
  tong: '筒',
  feng: '风',
  jian: '箭'
};

// 牌值显示名称
export const VALUE_NAMES = {
  wan: { 1: '一', 2: '二', 3: '三', 4: '四', 5: '五', 6: '六', 7: '七', 8: '八', 9: '九' },
  tiao: { 1: '一', 2: '二', 3: '三', 4: '四', 5: '五', 6: '六', 7: '七', 8: '八', 9: '九' },
  tong: { 1: '一', 2: '二', 3: '三', 4: '四', 5: '五', 6: '六', 7: '七', 8: '八', 9: '九' },
  feng: { 1: '东', 2: '南', 3: '西', 4: '北' },
  jian: { 1: '中', 2: '发', 3: '白' }
};

// 花色符号（用于牌面显示）
export const SUIT_SYMBOLS = {
  wan: '万',
  tiao: '条',
  tong: '筒'
};

// 花色颜色
export const SUIT_COLORS = {
  wan: '#cc0000',    // 红色
  tiao: '#228b22',   // 绿色
  tong: '#1a5fb4',   // 蓝色
  feng: '#333333',   // 黑色
  jian: {
    1: '#cc0000',    // 中 - 红
    2: '#228b22',    // 发 - 绿
    3: '#666666'     // 白 - 灰
  }
};

// 番型常量
export const FAN_TYPES = {
  PING_HU: 'ping_hu',           // 平胡
  PENG_PENG_HU: 'peng_peng_hu', // 碰碰胡
  QING_YI_SE: 'qing_yi_se',     // 清一色
  QI_DUI: 'qi_dui',             // 七对
  HUN_YI_SE: 'hun_yi_se'        // 混一色
};

// 番型名称
export const FAN_NAMES = {
  ping_hu: '平胡',
  peng_peng_hu: '碰碰胡',
  qing_yi_se: '清一色',
  qi_dui: '七对',
  hun_yi_se: '混一色'
};

// 番型番数
export const FAN_VALUES = {
  ping_hu: 1,
  peng_peng_hu: 6,
  qing_yi_se: 8,
  qi_dui: 8,
  hun_yi_se: 4
};

// 玩家位置
export const POSITIONS = {
  BOTTOM: 0,  // 人类玩家（下方）
  RIGHT: 1,   // AI 1（右方）
  TOP: 2,     // AI 2（上方）
  LEFT: 3     // AI 3（左方）
};

// 位置名称
export const POSITION_NAMES = {
  0: '你',
  1: 'AI-东',
  2: 'AI-南',
  3: 'AI-西'
};

// 游戏阶段
export const PHASES = {
  WAITING: 'waiting',
  DRAW: 'draw',
  DISCARD: 'discard',
  CLAIM: 'claim',
  GAME_OVER: 'gameover'
};

// 动作类型
export const ACTIONS = {
  CHI: 'chi',
  PENG: 'peng',
  GANG: 'gang',
  HU: 'hu',
  GUO: 'guo'
};
