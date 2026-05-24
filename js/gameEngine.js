import { PHASES, POSITIONS } from './constants.js';
import { createDeck, shuffleDeck, tileSortFn, isFlowerTile, isSameTileType } from './tile.js';
import { checkWin, canPeng, canGang, canAnGang, canJiaGang, canHu, getChiCombinations } from './winDetection.js';

/**
 * 游戏引擎 - 管理整个麻将游戏的状态和逻辑
 */
export class GameEngine {
  constructor() {
    this.reset();
    // 事件回调
    this.onStateChange = null;
    this.onPlayerAction = null;
    this.onGameEnd = null;
    this.onMessage = null;
  }

  reset() {
    this.players = [
      { tiles: [], melds: [], discards: [], flowers: [], name: '你' },
      { tiles: [], melds: [], discards: [], flowers: [], name: 'AI-东' },
      { tiles: [], melds: [], discards: [], flowers: [], name: 'AI-南' },
      { tiles: [], melds: [], discards: [], flowers: [], name: 'AI-西' }
    ];
    this.drawPile = [];
    this.currentTurn = 0;
    this.phase = PHASES.WAITING;
    this.dealer = 0;
    this.lastDiscard = null;
    this.lastDiscardPlayer = -1;
    this.turnCount = 0;
    this.pendingActions = [];
    this.gameResult = null;
  }

  /**
   * 初始化游戏：洗牌、发牌
   */
  initGame() {
    this.reset();

    // 创建并洗牌
    let deck = createDeck();
    deck = shuffleDeck(deck);

    // 分离花牌
    const flowers = [[], [], [], []];
    const normalTiles = [];

    for (const tile of deck) {
      if (isFlowerTile(tile)) {
        // 花牌稍后分配
        normalTiles.push(tile);
      } else {
        normalTiles.push(tile);
      }
    }

    // 重新洗牌（使用普通牌）
    this.drawPile = shuffleDeck(normalTiles);

    // 发牌：每人13张
    for (let i = 0; i < 13; i++) {
      for (let p = 0; p < 4; p++) {
        const tile = this.drawPile.pop();
        if (isFlowerTile(tile)) {
          this.players[p].flowers.push(tile);
          // 花牌自动补牌
          const replacement = this.drawPile.pop();
          this.players[p].tiles.push(replacement);
        } else {
          this.players[p].tiles.push(tile);
        }
      }
    }

    // 排序手牌
    for (const player of this.players) {
      player.tiles.sort(tileSortFn);
    }

    // 庄家摸第14张牌
    this.currentTurn = this.dealer;
    this.phase = PHASES.DRAW;
    this.drawTile(this.dealer);
  }

  /**
   * 摸牌
   */
  drawTile(playerIndex) {
    if (this.drawPile.length === 0) {
      this.endGame('draw');
      return null;
    }

    const tile = this.drawPile.pop();
    const player = this.players[playerIndex];

    if (isFlowerTile(tile)) {
      player.flowers.push(tile);
      // 花牌自动补牌
      return this.drawTile(playerIndex);
    }

    player.tiles.push(tile);

    // 检查暗杠
    const anGangs = canAnGang(player.tiles);

    // 检查自摸胡
    const winResult = checkWin(player.tiles, player.melds);

    this.phase = PHASES.DISCARD;
    this.lastDrawnTile = tile;

    if (this.onStateChange) {
      this.onStateChange({
        type: 'draw',
        player: playerIndex,
        tile,
        anGangs,
        canHu: winResult.isWin,
        winResult
      });
    }

    return tile;
  }

  /**
   * 出牌
   */
  discardTile(playerIndex, tileId) {
    const player = this.players[playerIndex];
    const tileIndex = player.tiles.findIndex(t => t.id === tileId);

    if (tileIndex === -1) {
      console.error('找不到要打出的牌');
      return false;
    }

    const tile = player.tiles.splice(tileIndex, 1)[0];
    player.discards.push(tile);
    player.tiles.sort(tileSortFn);

    this.lastDiscard = tile;
    this.lastDiscardPlayer = playerIndex;
    this.phase = PHASES.CLAIM;

    if (this.onStateChange) {
      this.onStateChange({
        type: 'discard',
        player: playerIndex,
        tile
      });
    }

    // 检查其他玩家是否可以吃碰杠胡
    this.checkClaims(tile, playerIndex);

    return true;
  }

  /**
   * 检查其他玩家的可执行动作
   */
  checkClaims(tile, fromPlayer) {
    this.pendingActions = [];

    for (let p = 0; p < 4; p++) {
      if (p === fromPlayer) continue;

      const player = this.players[p];
      const actions = [];

      // 检查胡
      if (canHu(player.tiles, tile, player.melds)) {
        actions.push({ type: 'hu' });
      }

      // 检查杠
      if (canGang(player.tiles, tile)) {
        actions.push({ type: 'gang' });
      }

      // 检查碰
      if (canPeng(player.tiles, tile)) {
        actions.push({ type: 'peng' });
      }

      // 检查吃（只有下家可以吃）
      const nextPlayer = (fromPlayer + 1) % 4;
      if (p === nextPlayer) {
        const chiCombinations = getChiCombinations(player.tiles, tile);
        if (chiCombinations.length > 0) {
          actions.push({ type: 'chi', combinations: chiCombinations });
        }
      }

      if (actions.length > 0) {
        this.pendingActions.push({
          player: p,
          actions,
          tile,
          fromPlayer
        });
      }
    }

    if (this.pendingActions.length > 0) {
      // 按优先级排序：胡 > 杠/碰 > 吃
      this.pendingActions.sort((a, b) => {
        const priority = { hu: 4, gang: 3, peng: 3, chi: 1 };
        const maxA = Math.max(...a.actions.map(act => priority[act.type] || 0));
        const maxB = Math.max(...b.actions.map(act => priority[act.type] || 0));
        return maxB - maxA;
      });

      if (this.onPlayerAction) {
        this.onPlayerAction({
          type: 'claim_options',
          pendingActions: this.pendingActions,
          tile,
          fromPlayer
        });
      }
    } else {
      // 无人可动作，下一位玩家摸牌
      this.nextTurn();
    }
  }

  /**
   * 执行吃
   */
  executeChi(playerIndex, chiTiles) {
    const player = this.players[playerIndex];
    const tile = this.lastDiscard;

    // 从手牌中移除吃的牌
    for (const chiTile of chiTiles) {
      const idx = player.tiles.findIndex(t => t.id === chiTile.id);
      if (idx !== -1) {
        player.tiles.splice(idx, 1);
      }
    }

    // 添加副露
    player.melds.push({
      type: 'chi',
      tiles: [tile, ...chiTiles],
      fromPlayer: this.lastDiscardPlayer
    });

    // 从弃牌池移除
    const discardPlayer = this.players[this.lastDiscardPlayer];
    discardPlayer.discards.pop();

    player.tiles.sort(tileSortFn);
    this.currentTurn = playerIndex;
    this.phase = PHASES.DISCARD;
    this.pendingActions = [];

    if (this.onStateChange) {
      this.onStateChange({
        type: 'chi',
        player: playerIndex,
        tiles: [tile, ...chiTiles]
      });
    }
  }

  /**
   * 执行碰
   */
  executePeng(playerIndex) {
    const player = this.players[playerIndex];
    const tile = this.lastDiscard;

    // 从手牌中找到2张相同的牌
    const pengTiles = [];
    for (let i = player.tiles.length - 1; i >= 0 && pengTiles.length < 2; i--) {
      if (isSameTileType(player.tiles[i], tile)) {
        pengTiles.push(player.tiles.splice(i, 1)[0]);
      }
    }

    // 添加副露
    player.melds.push({
      type: 'peng',
      tiles: [tile, ...pengTiles],
      fromPlayer: this.lastDiscardPlayer
    });

    // 从弃牌池移除
    const discardPlayer = this.players[this.lastDiscardPlayer];
    discardPlayer.discards.pop();

    player.tiles.sort(tileSortFn);
    this.currentTurn = playerIndex;
    this.phase = PHASES.DISCARD;
    this.pendingActions = [];

    if (this.onStateChange) {
      this.onStateChange({
        type: 'peng',
        player: playerIndex,
        tiles: [tile, ...pengTiles]
      });
    }
  }

  /**
   * 执行杠
   */
  executeGang(playerIndex, type = 'ming') {
    const player = this.players[playerIndex];

    if (type === 'ming') {
      // 明杠：从别人打出的牌杠
      const tile = this.lastDiscard;
      const gangTiles = [];

      for (let i = player.tiles.length - 1; i >= 0 && gangTiles.length < 3; i--) {
        if (isSameTileType(player.tiles[i], tile)) {
          gangTiles.push(player.tiles.splice(i, 1)[0]);
        }
      }

      player.melds.push({
        type: 'gang',
        tiles: [tile, ...gangTiles],
        fromPlayer: this.lastDiscardPlayer
      });

      // 从弃牌池移除
      const discardPlayer = this.players[this.lastDiscardPlayer];
      discardPlayer.discards.pop();

      this.pendingActions = [];
    } else if (type === 'an') {
      // 暗杠：自己摸到4张
      const gangs = canAnGang(player.tiles);
      if (gangs.length > 0) {
        const gang = gangs[0];
        const gangTiles = [];

        for (let i = player.tiles.length - 1; i >= 0 && gangTiles.length < 4; i--) {
          if (player.tiles[i].suit === gang.suit && player.tiles[i].value === gang.value) {
            gangTiles.push(player.tiles.splice(i, 1)[0]);
          }
        }

        player.melds.push({
          type: 'angang',
          tiles: gangTiles,
          fromPlayer: -1
        });
      }
    } else if (type === 'jia') {
      // 加杠：碰的牌再加一张
      const jiaGangs = canJiaGang(player.tiles, player.melds);
      if (jiaGangs.length > 0) {
        const { meldIndex, tile } = jiaGangs[0];
        const meld = player.melds[meldIndex];

        const idx = player.tiles.findIndex(t => t.id === tile.id);
        if (idx !== -1) {
          player.tiles.splice(idx, 1);
          meld.tiles.push(tile);
          meld.type = 'gang';
        }
      }
    }

    player.tiles.sort(tileSortFn);

    // 杠后补牌
    this.drawTile(playerIndex);

    if (this.onStateChange) {
      this.onStateChange({
        type: 'gang',
        player: playerIndex,
        gangType: type
      });
    }
  }

  /**
   * 执行胡牌
   */
  executeHu(playerIndex) {
    const player = this.players[playerIndex];
    let winTiles;

    if (playerIndex === this.lastDiscardPlayer) {
      // 自摸
      winTiles = [...player.tiles];
    } else {
      // 点炮
      winTiles = [...player.tiles, this.lastDiscard];
    }

    const result = checkWin(winTiles, player.melds);
    this.gameResult = {
      winner: playerIndex,
      pattern: result.pattern,
      fan: result.fan,
      fanName: result.fanName,
      tiles: winTiles,
      melds: player.melds,
      isZimo: playerIndex === this.lastDiscardPlayer || this.phase === PHASES.DISCARD
    };

    this.endGame('win');
  }

  /**
   * 跳过（不执行动作）
   */
  executeGuo(playerIndex) {
    // 移除该玩家的待处理动作
    this.pendingActions = this.pendingActions.filter(a => a.player !== playerIndex);

    if (this.pendingActions.length === 0) {
      // 所有人都跳过，下一位玩家摸牌
      this.nextTurn();
    } else if (this.onPlayerAction) {
      // 还有其他玩家有动作可选
      this.onPlayerAction({
        type: 'claim_options',
        pendingActions: this.pendingActions,
        tile: this.lastDiscard,
        fromPlayer: this.lastDiscardPlayer
      });
    }
  }

  /**
   * 下一个玩家回合
   */
  nextTurn() {
    this.currentTurn = (this.lastDiscardPlayer + 1) % 4;
    this.phase = PHASES.DRAW;
    this.pendingActions = [];
    this.turnCount++;

    if (this.onStateChange) {
      this.onStateChange({
        type: 'next_turn',
        player: this.currentTurn
      });
    }

    // 自动摸牌
    this.drawTile(this.currentTurn);
  }

  /**
   * 游戏结束
   */
  endGame(reason) {
    this.phase = PHASES.GAME_OVER;

    if (this.onGameEnd) {
      this.onGameEnd({
        reason,
        result: this.gameResult
      });
    }
  }

  /**
   * 获取当前游戏状态（供渲染使用）
   */
  getState() {
    return {
      players: this.players,
      drawPile: this.drawPile,
      currentTurn: this.currentTurn,
      phase: this.phase,
      lastDiscard: this.lastDiscard,
      lastDiscardPlayer: this.lastDiscardPlayer,
      turnCount: this.turnCount,
      pendingActions: this.pendingActions,
      gameResult: this.gameResult
    };
  }

  /**
   * 获取当前玩家可用的动作
   */
  getAvailableActions(playerIndex) {
    const player = this.players[playerIndex];
    const actions = [];

    if (this.phase === PHASES.DISCARD && this.currentTurn === playerIndex) {
      // 该玩家的回合，可以出牌
      actions.push({ type: 'discard' });

      // 检查暗杠
      const anGangs = canAnGang(player.tiles);
      if (anGangs.length > 0) {
        actions.push({ type: 'angang', gangs: anGangs });
      }

      // 检查加杠
      const jiaGangs = canJiaGang(player.tiles, player.melds);
      if (jiaGangs.length > 0) {
        actions.push({ type: 'jiagang', gangs: jiaGangs });
      }

      // 检查自摸胡
      const winResult = checkWin(player.tiles, player.melds);
      if (winResult.isWin) {
        actions.push({ type: 'hu', winResult });
      }
    }

    // 检查是否有待处理的吃碰杠胡动作
    const pending = this.pendingActions.find(a => a.player === playerIndex);
    if (pending) {
      for (const action of pending.actions) {
        actions.push(action);
      }
    }

    return actions;
  }
}
