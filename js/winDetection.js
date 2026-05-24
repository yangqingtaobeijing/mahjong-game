import { FAN_TYPES, FAN_VALUES, FAN_NAMES } from './constants.js';
import { isNumberTile, isHonorTile, isFlowerTile } from './tile.js';

/**
 * 将手牌转换为频率表
 */
function tilesToMap(tiles) {
  const map = {};
  for (const tile of tiles) {
    if (isFlowerTile(tile)) continue;
    const key = `${tile.suit}_${tile.value}`;
    map[key] = (map[key] || 0) + 1;
  }
  return map;
}

/**
 * 检查是否可以形成4组面子+1对将（平胡）
 */
function checkBasicWin(tiles) {
  const map = tilesToMap(tiles);
  const keys = Object.keys(map).sort();

  return tryFormMelds(map, keys, 0, 0, false);
}

/**
 * 递归尝试分解面子
 * @param map 频率表
 * @param keys 所有牌的key
 * @param idx 当前处理的key索引
 * @param meldCount 已形成的面子数
 * @param hasPair 是否已有将
 */
function tryFormMelds(map, keys, idx, meldCount, hasPair) {
  // 找到下一个数量>0的牌
  while (idx < keys.length && (map[keys[idx]] || 0) === 0) {
    idx++;
  }

  // 所有牌都处理完了
  if (idx >= keys.length) {
    return meldCount === 4 && hasPair;
  }

  const key = keys[idx];
  const count = map[key];
  const [suit, valueStr] = key.split('_');
  const value = parseInt(valueStr);

  // 尝试作为将（对子）
  if (!hasPair && count >= 2) {
    map[key] -= 2;
    if (tryFormMelds(map, keys, idx, meldCount, true)) {
      map[key] += 2;
      return true;
    }
    map[key] += 2;
  }

  // 尝试作为刻子（三张相同）
  if (count >= 3) {
    map[key] -= 3;
    if (tryFormMelds(map, keys, idx, meldCount + 1, hasPair)) {
      map[key] += 3;
      return true;
    }
    map[key] += 3;
  }

  // 尝试作为顺子（仅数牌）
  if (suit === 'wan' || suit === 'tiao' || suit === 'tong') {
    const nextKey1 = `${suit}_${value + 1}`;
    const nextKey2 = `${suit}_${value + 2}`;

    if ((map[nextKey1] || 0) > 0 && (map[nextKey2] || 0) > 0) {
      map[key]--;
      map[nextKey1]--;
      map[nextKey2]--;

      if (tryFormMelds(map, keys, idx, meldCount + 1, hasPair)) {
        map[key]++;
        map[nextKey1]++;
        map[nextKey2]++;
        return true;
      }

      map[key]++;
      map[nextKey1]++;
      map[nextKey2]++;
    }
  }

  return false;
}

/**
 * 检查平胡（4面子+1将）
 */
function checkPingHu(tiles) {
  return checkBasicWin(tiles);
}

/**
 * 检查碰碰胡（全部刻子+1将）
 */
function checkPengPengHu(tiles, melds = []) {
  const map = tilesToMap(tiles);
  const keys = Object.keys(map).sort();

  // 检查副露中是否有非刻子（顺子）
  for (const meld of melds) {
    if (meld.type === 'chi') return false;
  }

  return tryFormPengPengHu(map, keys, 0, 0, false);
}

function tryFormPengPengHu(map, keys, idx, meldCount, hasPair) {
  while (idx < keys.length && (map[keys[idx]] || 0) === 0) {
    idx++;
  }

  if (idx >= keys.length) {
    return meldCount === 4 && hasPair;
  }

  const key = keys[idx];
  const count = map[key];

  // 尝试作为将
  if (!hasPair && count >= 2) {
    map[key] -= 2;
    if (tryFormPengPengHu(map, keys, idx, meldCount, true)) {
      map[key] += 2;
      return true;
    }
    map[key] += 2;
  }

  // 尝试作为刻子
  if (count >= 3) {
    map[key] -= 3;
    if (tryFormPengPengHu(map, keys, idx, meldCount + 1, hasPair)) {
      map[key] += 3;
      return true;
    }
    map[key] += 3;
  }

  return false;
}

/**
 * 检查清一色（全部为同一花色数牌）
 */
function checkQingYiSe(tiles, melds = []) {
  let suit = null;

  for (const tile of tiles) {
    if (isFlowerTile(tile)) continue;
    if (!isNumberTile(tile)) return false;
    if (suit === null) {
      suit = tile.suit;
    } else if (tile.suit !== suit) {
      return false;
    }
  }

  for (const meld of melds) {
    for (const tile of meld.tiles) {
      if (!isNumberTile(tile)) return false;
      if (suit === null) {
        suit = tile.suit;
      } else if (tile.suit !== suit) {
        return false;
      }
    }
  }

  return true;
}

/**
 * 检查混一色（一种数牌+字牌）
 */
function checkHunYiSe(tiles, melds = []) {
  let numberSuit = null;
  let hasHonor = false;

  for (const tile of tiles) {
    if (isFlowerTile(tile)) continue;
    if (isNumberTile(tile)) {
      if (numberSuit === null) {
        numberSuit = tile.suit;
      } else if (tile.suit !== numberSuit) {
        return false;
      }
    } else if (isHonorTile(tile)) {
      hasHonor = true;
    } else {
      return false;
    }
  }

  for (const meld of melds) {
    for (const tile of meld.tiles) {
      if (isNumberTile(tile)) {
        if (numberSuit === null) {
          numberSuit = tile.suit;
        } else if (tile.suit !== numberSuit) {
          return false;
        }
      } else if (isHonorTile(tile)) {
        hasHonor = true;
      } else {
        return false;
      }
    }
  }

  return numberSuit !== null && hasHonor;
}

/**
 * 检查七对（7个对子）
 */
function checkQiDui(tiles) {
  const map = tilesToMap(tiles);
  const keys = Object.keys(map);

  // 手牌必须是14张
  let total = 0;
  for (const key of keys) {
    total += map[key];
  }
  if (total !== 14) return false;

  // 每张牌必须是偶数张
  for (const key of keys) {
    if (map[key] % 2 !== 0) return false;
  }

  // 必须恰好是7种不同的牌
  return keys.length === 7;
}

/**
 * 主函数：检查是否胡牌，返回结果
 * @param tiles 手牌（不含副露）
 * @param melds 副露
 * @returns { isWin, pattern, fan, fanName }
 */
export function checkWin(tiles, melds = []) {
  // 七对特殊检查（只用手牌，不用副露）
  if (melds.length === 0 && checkQiDui(tiles)) {
    return {
      isWin: true,
      pattern: FAN_TYPES.QI_DUI,
      fan: FAN_VALUES[FAN_TYPES.QI_DUI],
      fanName: FAN_NAMES[FAN_TYPES.QI_DUI]
    };
  }

  // 基本胡牌检查（4面子+1将）
  if (!checkBasicWin(tiles)) {
    return { isWin: false };
  }

  // 检查各种番型
  // 清一色优先级最高
  if (checkQingYiSe(tiles, melds)) {
    return {
      isWin: true,
      pattern: FAN_TYPES.QING_YI_SE,
      fan: FAN_VALUES[FAN_TYPES.QING_YI_SE],
      fanName: FAN_NAMES[FAN_TYPES.QING_YI_SE]
    };
  }

  // 碰碰胡
  if (checkPengPengHu(tiles, melds)) {
    return {
      isWin: true,
      pattern: FAN_TYPES.PENG_PENG_HU,
      fan: FAN_VALUES[FAN_TYPES.PENG_PENG_HU],
      fanName: FAN_NAMES[FAN_TYPES.PENG_PENG_HU]
    };
  }

  // 混一色
  if (checkHunYiSe(tiles, melds)) {
    return {
      isWin: true,
      pattern: FAN_TYPES.HUN_YI_SE,
      fan: FAN_VALUES[FAN_TYPES.HUN_YI_SE],
      fanName: FAN_NAMES[FAN_TYPES.HUN_YI_SE]
    };
  }

  // 平胡
  return {
    isWin: true,
    pattern: FAN_TYPES.PING_HU,
    fan: FAN_VALUES[FAN_TYPES.PING_HU],
    fanName: FAN_NAMES[FAN_TYPES.PING_HU]
  };
}

/**
 * 检查是否可以胡某张牌
 */
export function canHu(tiles, newTile, melds = []) {
  const allTiles = [...tiles, newTile];
  return checkWin(allTiles, melds).isWin;
}

/**
 * 检查是否可以碰
 */
export function canPeng(tiles, tile) {
  let count = 0;
  for (const t of tiles) {
    if (t.suit === tile.suit && t.value === tile.value) {
      count++;
    }
  }
  return count >= 2;
}

/**
 * 检查是否可以杠
 */
export function canGang(tiles, tile) {
  let count = 0;
  for (const t of tiles) {
    if (t.suit === tile.suit && t.value === tile.value) {
      count++;
    }
  }
  return count >= 3;
}

/**
 * 检查暗杠（摸牌后手中有4张相同）
 */
export function canAnGang(tiles) {
  const map = {};
  for (const tile of tiles) {
    const key = `${tile.suit}_${tile.value}`;
    map[key] = (map[key] || 0) + 1;
  }

  const gangs = [];
  for (const [key, count] of Object.entries(map)) {
    if (count >= 4) {
      const [suit, valueStr] = key.split('_');
      gangs.push({ suit, value: parseInt(valueStr) });
    }
  }
  return gangs;
}

/**
 * 检查加杠（副露的碰加第4张）
 */
export function canJiaGang(tiles, melds) {
  const results = [];
  for (let i = 0; i < melds.length; i++) {
    const meld = melds[i];
    if (meld.type === 'peng') {
      const pengTile = meld.tiles[0];
      for (const tile of tiles) {
        if (tile.suit === pengTile.suit && tile.value === pengTile.value) {
          results.push({ meldIndex: i, tile });
          break;
        }
      }
    }
  }
  return results;
}

/**
 * 获取所有可以吃的组合
 * @param tiles 手牌
 * @param tile 被吃的牌
 * @returns 吃牌组合数组，每个元素是 [tile1, tile2] 与tile组成顺子
 */
export function getChiCombinations(tiles, tile) {
  if (!isNumberTile(tile)) return [];

  const suit = tile.suit;
  const value = tile.value;
  const suitTiles = tiles.filter(t => t.suit === suit);
  const combinations = [];

  // tile作为顺子的最小值: tile, tile+1, tile+2
  if (value <= 7) {
    const has1 = suitTiles.find(t => t.value === value + 1);
    const has2 = suitTiles.find(t => t.value === value + 2);
    if (has1 && has2) {
      combinations.push([has1, has2]);
    }
  }

  // tile作为顺子的中间值: tile-1, tile, tile+1
  if (value >= 2 && value <= 8) {
    const has1 = suitTiles.find(t => t.value === value - 1);
    const has2 = suitTiles.find(t => t.value === value + 1);
    if (has1 && has2) {
      combinations.push([has1, has2]);
    }
  }

  // tile作为顺子的最大值: tile-2, tile-1, tile
  if (value >= 3) {
    const has1 = suitTiles.find(t => t.value === value - 2);
    const has2 = suitTiles.find(t => t.value === value - 1);
    if (has1 && has2) {
      combinations.push([has1, has2]);
    }
  }

  return combinations;
}
