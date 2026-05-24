import { SUITS, SUIT_NAMES, VALUE_NAMES, SUIT_COLORS } from './constants.js';

let nextId = 0;

/**
 * 创建一张牌
 */
export function createTile(suit, value) {
  const id = nextId++;
  let name;

  if (suit === 'feng' || suit === 'jian') {
    name = VALUE_NAMES[suit][value];
  } else {
    name = VALUE_NAMES[suit][value] + SUIT_NAMES[suit];
  }

  // sortKey: 花色*10 + 值，用于排序
  const suitOrder = { wan: 0, tiao: 1, tong: 2, feng: 3, jian: 4 };
  const sortKey = suitOrder[suit] * 10 + value;

  return { id, suit, value, name, sortKey };
}

/**
 * 创建完整144张牌组（含花牌）
 */
export function createDeck() {
  nextId = 0;
  const deck = [];

  // 万、条、筒: 1-9 各4张
  for (const suit of ['wan', 'tiao', 'tong']) {
    for (let value = 1; value <= 9; value++) {
      for (let copy = 0; copy < 4; copy++) {
        deck.push(createTile(suit, value));
      }
    }
  }

  // 风牌: 东南西北 各4张
  for (let value = 1; value <= 4; value++) {
    for (let copy = 0; copy < 4; copy++) {
      deck.push(createTile('feng', value));
    }
  }

  // 箭牌: 中发白 各4张
  for (let value = 1; value <= 3; value++) {
    for (let copy = 0; copy < 4; copy++) {
      deck.push(createTile('jian', value));
    }
  }

  // 花牌: 梅兰竹菊春夏秋冬 各1张
  for (let value = 1; value <= 8; value++) {
    deck.push(createTile('hua', value));
  }

  return deck;
}

/**
 * Fisher-Yates 洗牌算法
 */
export function shuffleDeck(deck) {
  const shuffled = [...deck];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

/**
 * 排序函数：按花色和值排序
 */
export function tileSortFn(a, b) {
  return a.sortKey - b.sortKey;
}

/**
 * 判断两张牌是否相同花色和值
 */
export function isSameTileType(a, b) {
  return a.suit === b.suit && a.value === b.value;
}

/**
 * 判断两张牌是否同一张（ID相同）
 */
export function isSameTile(a, b) {
  return a.id === b.id;
}

/**
 * 判断是否同花色
 */
export function isSameSuit(a, b) {
  return a.suit === b.suit;
}

/**
 * 获取花色颜色
 */
export function getTileColor(tile) {
  if (tile.suit === 'jian') {
    return SUIT_COLORS.jian[tile.value] || '#333333';
  }
  return SUIT_COLORS[tile.suit] || '#333333';
}

/**
 * 判断是否为数牌（万条筒）
 */
export function isNumberTile(tile) {
  return ['wan', 'tiao', 'tong'].includes(tile.suit);
}

/**
 * 判断是否为字牌（风牌和箭牌）
 */
export function isHonorTile(tile) {
  return ['feng', 'jian'].includes(tile.suit);
}

/**
 * 判断是否为花牌
 */
export function isFlowerTile(tile) {
  return tile.suit === 'hua';
}

/**
 * 判断是否为幺九牌（1或9的数牌，或字牌）
 */
export function isTerminalOrHonor(tile) {
  if (isNumberTile(tile)) {
    return tile.value === 1 || tile.value === 9;
  }
  return isHonorTile(tile);
}
