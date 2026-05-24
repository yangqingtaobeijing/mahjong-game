import { isNumberTile, isHonorTile, isTerminalOrHonor, isFlowerTile, isSameTileType } from './tile.js';
import { checkWin, canPeng, canGang, canHu, getChiCombinations, canAnGang, canJiaGang } from './winDetection.js';

/**
 * AI策略类 - 管理AI玩家的决策
 */
export class AIStrategy {
  constructor() {
    this.thinkDelay = { min: 500, max: 1200 };
  }

  /**
   * 获取随机思考延迟
   */
  getThinkDelay() {
    return this.thinkDelay.min + Math.random() * (this.thinkDelay.max - this.thinkDelay.min);
  }

  /**
   * 评估单张牌的价值（越低越应该打出）
   */
  evaluateTile(tile, hand) {
    if (isFlowerTile(tile)) return -100;

    let score = 0;
    const sameSuitTiles = hand.filter(t => t.suit === tile.suit && t.id !== tile.id);

    if (isNumberTile(tile)) {
      const value = tile.value;

      // 基础价值：中间张 > 边张
      if (value >= 3 && value <= 7) {
        score += 3;
      } else if (value === 2 || value === 8) {
        score += 2;
      } else {
        score += 1; // 1 和 9
      }

      // 相邻牌加分
      const hasPrev = sameSuitTiles.some(t => t.value === value - 1);
      const hasNext = sameSuitTiles.some(t => t.value === value + 1);
      const hasPrev2 = sameSuitTiles.some(t => t.value === value - 2);
      const hasNext2 = sameSuitTiles.some(t => t.value === value + 2);

      if (hasPrev && hasNext) {
        score += 6; // 完整顺子潜力
      } else if (hasPrev || hasNext) {
        score += 3; // 半顺子
      } else if (hasPrev2 || hasNext2) {
        score += 1; // 间隔顺子
      }
    } else if (isHonorTile(tile)) {
      // 字牌
      const sameCount = hand.filter(t => isSameTileType(t, tile)).length;

      if (sameCount >= 3) {
        score += 10; // 刻子
      } else if (sameCount >= 2) {
        score += 5; // 对子
      } else {
        score += 0.5; // 孤张字牌
      }
    }

    // 对子加分
    const sameTypeCount = hand.filter(t => isSameTileType(t, tile)).length;
    if (sameTypeCount >= 3) score += 8;
    else if (sameTypeCount >= 2) score += 4;

    return score;
  }

  /**
   * 评估整手牌的强度
   */
  evaluateHand(hand, melds = []) {
    let strength = 0;

    // 已完成的面子
    strength += melds.length * 10;

    // 统计对子和潜在面子
    const map = {};
    for (const tile of hand) {
      if (isFlowerTile(tile)) continue;
      const key = `${tile.suit}_${tile.value}`;
      map[key] = (map[key] || 0) + 1;
    }

    let pairs = 0;
    let triplets = 0;

    for (const [key, count] of Object.entries(map)) {
      if (count >= 3) triplets++;
      else if (count >= 2) pairs++;
    }

    strength += triplets * 8;
    strength += pairs * 4;

    // 顺子潜力
    for (const suit of ['wan', 'tiao', 'tong']) {
      const suitTiles = hand.filter(t => t.suit === suit).map(t => t.value).sort((a, b) => a - b);
      const unique = [...new Set(suitTiles)];

      for (let i = 0; i < unique.length - 1; i++) {
        if (unique[i + 1] - unique[i] <= 2) {
          strength += 2;
        }
      }
    }

    return strength;
  }

  /**
   * 选择要打出的牌
   */
  selectDiscard(hand, melds = []) {
    let worstScore = Infinity;
    let worstIndex = 0;

    for (let i = 0; i < hand.length; i++) {
      const score = this.evaluateTile(hand[i], hand);
      if (score < worstScore) {
        worstScore = score;
        worstIndex = i;
      }
    }

    return worstIndex;
  }

  /**
   * 是否应该碰
   */
  shouldPeng(hand, tile, melds = []) {
    // 总是碰（简化策略）
    return true;
  }

  /**
   * 是否应该杠
   */
  shouldGang(hand, tile, melds = [], gangType = 'ming') {
    // 总是杠
    return true;
  }

  /**
   * 是否应该吃
   */
  shouldChi(hand, tile, melds = [], combinations = []) {
    if (combinations.length === 0) return null;

    // 简化策略：50%概率吃
    if (Math.random() < 0.4) {
      return combinations[0];
    }
    return null;
  }

  /**
   * 是否应该胡
   */
  shouldHu(hand, tile, melds = []) {
    // 总是胡
    return true;
  }

  /**
   * AI决策：在自己的回合选择动作
   * @returns { action: 'discard'|'angang'|'jiagang'|'hu', params }
   */
  decideTurn(hand, melds = []) {
    // 检查自摸胡
    const winResult = checkWin(hand, melds);
    if (winResult.isWin) {
      return { action: 'hu', result: winResult };
    }

    // 检查暗杠
    const anGangs = canAnGang(hand);
    if (anGangs.length > 0) {
      return { action: 'angang', gang: anGangs[0] };
    }

    // 检查加杠
    const jiaGangs = canJiaGang(hand, melds);
    if (jiaGangs.length > 0) {
      return { action: 'jiagang', gang: jiaGangs[0] };
    }

    // 选择出牌
    const discardIndex = this.selectDiscard(hand, melds);
    return { action: 'discard', tileIndex: discardIndex };
  }

  /**
   * AI决策：回应他人的出牌
   * @returns { action: 'hu'|'gang'|'peng'|'chi'|'guo', params }
   */
  decideResponse(hand, tile, melds = [], combinations = []) {
    // 检查胡
    if (canHu(hand, tile, melds)) {
      return { action: 'hu' };
    }

    // 检查杠
    if (canGang(hand, tile)) {
      return { action: 'gang' };
    }

    // 检查碰
    if (canPeng(hand, tile)) {
      return { action: 'peng' };
    }

    // 检查吃
    if (combinations.length > 0) {
      const chiChoice = this.shouldChi(hand, tile, melds, combinations);
      if (chiChoice) {
        return { action: 'chi', tiles: chiChoice };
      }
    }

    return { action: 'guo' };
  }
}
