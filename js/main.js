import { GameEngine } from './gameEngine.js';
import { AIStrategy } from './ai.js';
import { UIController } from './uiController.js';
import { Tutorial } from './tutorial.js';
import { renderTable, renderActionButtons, hideActionButtons, showMessage, hideMessage, renderResult, renderRulesExamples } from './renderer.js';
import { animateWin, delay } from './animation.js';
import { PHASES } from './constants.js';
import { canAnGang, canJiaGang, getChiCombinations } from './winDetection.js';

/**
 * 应用主控制器
 */
class App {
  constructor() {
    this.engine = new GameEngine();
    this.ai = new AIStrategy();
    this.ui = null;
    this.tutorial = null;
    this.lastDrawnTileId = null;
    this.isPlayerTurn = false;

    this.init();
  }

  init() {
    // 初始化UI控制器
    this.ui = new UIController(this.engine);
    this.ui.onAction = (e) => this.handlePlayerAction(e);

    // 初始化教学系统
    this.tutorial = new Tutorial();
    this.tutorial.onSkip = () => this.showScreen('menu');

    // 绑定游戏引擎回调
    this.engine.onStateChange = (e) => this.handleStateChange(e);
    this.engine.onPlayerAction = (e) => this.handleClaimOptions(e);
    this.engine.onGameEnd = (e) => this.handleGameEnd(e);

    // 设置菜单按钮
    this.setupMenuButtons();

    // 渲染牌型说明
    renderRulesExamples();

    // 初始显示菜单
    this.showScreen('menu');
  }

  setupMenuButtons() {
    document.getElementById('btn-new-game').addEventListener('click', () => this.startNewGame());
    document.getElementById('btn-tutorial').addEventListener('click', () => this.startTutorial());
    document.getElementById('btn-rules').addEventListener('click', () => this.showRules());
    document.getElementById('btn-close-rules').addEventListener('click', () => this.hideRules());
    document.getElementById('btn-back-menu').addEventListener('click', () => {
      document.getElementById('result-screen').classList.remove('active');
      this.showScreen('menu');
    });
    document.getElementById('btn-play-again').addEventListener('click', () => {
      document.getElementById('result-screen').classList.remove('active');
      this.startNewGame();
    });
  }

  /**
   * 显示指定屏幕
   */
  showScreen(screen) {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    document.getElementById(`${screen}-screen`).classList.add('active');
  }

  /**
   * 开始新游戏
   */
  startNewGame() {
    this.showScreen('game');
    this.lastDrawnTileId = null;
    this.isPlayerTurn = false;

    // 初始化游戏
    this.engine.initGame();

    // 初始渲染
    this.render();
  }

  /**
   * 开始教学
   */
  startTutorial() {
    this.tutorial.start();
  }

  /**
   * 显示牌型说明
   */
  showRules() {
    document.getElementById('rules-overlay').style.display = 'flex';
  }

  /**
   * 隐藏牌型说明
   */
  hideRules() {
    document.getElementById('rules-overlay').style.display = 'none';
  }

  /**
   * 渲染当前游戏状态
   */
  render() {
    const state = this.engine.getState();
    renderTable(state, {
      selectedTileId: this.ui.selectedTileId,
      lastDrawnTileId: this.lastDrawnTileId,
      winTiles: state.gameResult ? state.gameResult.tiles : null
    });
  }

  /**
   * 处理游戏状态变化
   */
  async handleStateChange(event) {
    switch (event.type) {
      case 'draw':
        this.lastDrawnTileId = event.tile.id;
        this.render();

        if (event.player === 0) {
          // 人类玩家摸牌
          this.isPlayerTurn = true;
          this.ui.enable();

          // 检查自摸胡和暗杠
          const actions = this.engine.getAvailableActions(0);
          renderActionButtons(actions);
        } else {
          // AI玩家摸牌，延迟后决策
          await delay(this.ai.getThinkDelay());
          this.handleAITurn(event.player);
        }
        break;

      case 'discard':
        this.render();
        break;

      case 'chi':
      case 'peng':
      case 'gang':
        showMessage(event.type === 'chi' ? '吃！' : event.type === 'peng' ? '碰！' : '杠！');
        this.render();
        break;

      case 'next_turn':
        hideMessage();
        this.render();
        break;
    }
  }

  /**
   * 处理AI回合
   */
  async handleAITurn(playerIndex) {
    const player = this.engine.players[playerIndex];
    const decision = this.ai.decideTurn(player.tiles, player.melds);

    switch (decision.action) {
      case 'hu':
        this.engine.executeHu(playerIndex);
        break;

      case 'angang':
        this.engine.executeGang(playerIndex, 'an');
        break;

      case 'jiagang':
        this.engine.executeGang(playerIndex, 'jia');
        break;

      case 'discard':
        const tile = player.tiles[decision.tileIndex];
        this.engine.discardTile(playerIndex, tile.id);
        break;
    }
  }

  /**
   * 处理吃碰杠胡选项（有人出牌后）
   */
  async handleClaimOptions(event) {
    const { pendingActions, tile, fromPlayer } = event;

    // 检查是否有人可以动作
    for (const pa of pendingActions) {
      if (pa.player === 0) {
        // 人类玩家有可选动作
        this.isPlayerTurn = true;
        this.ui.enable();
        const actions = this.engine.getAvailableActions(0);
        renderActionButtons(actions);
        return;
      }
    }

    // 只有AI有可选动作
    await delay(600);

    for (const pa of pendingActions) {
      if (pa.player !== 0) {
        const player = this.engine.players[pa.player];
        const combinations = pa.actions.find(a => a.type === 'chi')?.combinations || [];
        const decision = this.ai.decideResponse(player.tiles, tile, player.melds, combinations);

        switch (decision.action) {
          case 'hu':
            showMessage(`${player.name} 胡了！`);
            await delay(800);
            this.engine.executeHu(pa.player);
            return;

          case 'gang':
            showMessage(`${player.name} 杠！`);
            await delay(600);
            this.engine.executeGang(pa.player, 'ming');
            return;

          case 'peng':
            showMessage(`${player.name} 碰！`);
            await delay(600);
            this.engine.executePeng(pa.player);
            return;

          case 'chi':
            showMessage(`${player.name} 吃！`);
            await delay(600);
            this.engine.executeChi(pa.player, decision.tiles);
            return;

          case 'guo':
            // AI跳过
            break;
        }
      }
    }

    // 所有AI都跳过
    this.engine.nextTurn();
  }

  /**
   * 处理玩家动作
   */
  handlePlayerAction(event) {
    switch (event.type) {
      case 'select':
        // 重新渲染以显示选中状态
        this.render();
        break;

      case 'discard':
        this.isPlayerTurn = false;
        this.ui.disable();
        hideActionButtons();
        this.render();
        break;

      case 'chi':
      case 'peng':
      case 'gang':
        this.isPlayerTurn = false;
        this.ui.disable();
        hideMessage();
        this.render();

        // 吃碰杠后AI需要出牌
        if (this.engine.currentTurn === 0 && this.engine.phase === PHASES.DISCARD) {
          // 玩家需要出牌
          setTimeout(() => {
            this.isPlayerTurn = true;
            this.ui.enable();
          }, 300);
        }
        break;

      case 'hu':
        // 胡牌处理在引擎中完成
        break;

      case 'guo':
        this.isPlayerTurn = false;
        this.ui.disable();
        hideActionButtons();
        break;
    }
  }

  /**
   * 处理游戏结束
   */
  handleGameEnd(event) {
    this.ui.disable();
    hideActionButtons();

    if (event.reason === 'win' && event.result) {
      const isWinner = event.result.winner === 0;

      if (isWinner) {
        animateWin();
      }

      showMessage(isWinner ? '你赢了！' : `${this.engine.players[event.result.winner].name} 胡牌了`, 0);
    } else {
      showMessage('流局！', 0);
    }

    // 延迟后显示结算画面
    setTimeout(() => {
      hideMessage();
      renderResult(event.result);
    }, 2000);
  }
}

// 启动应用
window.addEventListener('DOMContentLoaded', () => {
  window.app = new App();
});
