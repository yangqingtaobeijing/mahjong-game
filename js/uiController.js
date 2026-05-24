import { PHASES, ACTIONS } from './constants.js';
import { renderActionButtons, hideActionButtons, showMessage, hideMessage, renderChiSelect } from './renderer.js';
import { canAnGang } from './winDetection.js';

/**
 * UI控制器 - 管理玩家输入和界面交互
 */
export class UIController {
  constructor(gameEngine) {
    this.engine = gameEngine;
    this.selectedTileId = null;
    this.enabled = false;
    this.onAction = null; // 回调：通知外部执行了什么动作

    this.setupEventListeners();
  }

  setupEventListeners() {
    // 手牌点击（事件委托）
    const tilesBottom = document.getElementById('tiles-bottom');
    tilesBottom.addEventListener('click', (e) => {
      if (!this.enabled) return;

      const tileEl = e.target.closest('.tile');
      if (!tileEl || tileEl.classList.contains('face-down')) return;

      const tileId = parseInt(tileEl.dataset.tileId);
      this.handleTileClick(tileId);
    });

    // 操作按钮
    document.getElementById('btn-chi').addEventListener('click', () => this.handleAction('chi'));
    document.getElementById('btn-peng').addEventListener('click', () => this.handleAction('peng'));
    document.getElementById('btn-gang').addEventListener('click', () => this.handleAction('gang'));
    document.getElementById('btn-hu').addEventListener('click', () => this.handleAction('hu'));
    document.getElementById('btn-guo').addEventListener('click', () => this.handleAction('guo'));
  }

  /**
   * 启用玩家输入
   */
  enable() {
    this.enabled = true;
    this.selectedTileId = null;
  }

  /**
   * 禁用玩家输入
   */
  disable() {
    this.enabled = false;
    this.selectedTileId = null;
    hideActionButtons();
  }

  /**
   * 处理牌点击
   */
  handleTileClick(tileId) {
    if (this.engine.currentTurn !== 0) return; // 不是玩家的回合
    if (this.engine.phase !== PHASES.DISCARD) return;

    if (this.selectedTileId === tileId) {
      // 第二次点击 = 出牌
      this.engine.discardTile(0, tileId);
      this.selectedTileId = null;
      if (this.onAction) this.onAction({ type: 'discard', tileId });
    } else {
      // 第一次点击 = 选中
      this.selectedTileId = tileId;
      if (this.onAction) this.onAction({ type: 'select', tileId });
    }
  }

  /**
   * 处理操作按钮点击
   */
  handleAction(action) {
    if (!this.enabled) return;

    switch (action) {
      case 'chi':
        this.handleChi();
        break;
      case 'peng':
        this.engine.executePeng(0);
        hideActionButtons();
        if (this.onAction) this.onAction({ type: 'peng' });
        break;
      case 'gang':
        this.handleGang();
        break;
      case 'hu':
        this.engine.executeHu(0);
        hideActionButtons();
        if (this.onAction) this.onAction({ type: 'hu' });
        break;
      case 'guo':
        this.engine.executeGuo(0);
        hideActionButtons();
        if (this.onAction) this.onAction({ type: 'guo' });
        break;
    }
  }

  /**
   * 处理吃牌（可能需要选择组合）
   */
  handleChi() {
    const pending = this.engine.pendingActions.find(a => a.player === 0 && a.actions.some(act => act.type === 'chi'));

    if (!pending) return;

    const chiAction = pending.actions.find(a => a.type === 'chi');
    if (!chiAction || !chiAction.combinations) return;

    if (chiAction.combinations.length === 1) {
      // 只有一种选择，直接吃
      this.engine.executeChi(0, chiAction.combinations[0]);
      hideActionButtons();
      if (this.onAction) this.onAction({ type: 'chi' });
    } else {
      // 多种选择，让玩家选择
      this.enabled = false;
      renderChiSelect(chiAction.combinations, (selected) => {
        this.enabled = true;
        if (selected) {
          this.engine.executeChi(0, selected);
          hideActionButtons();
          if (this.onAction) this.onAction({ type: 'chi' });
        }
      });
    }
  }

  /**
   * 处理杠牌
   */
  handleGang() {
    const state = this.engine.getState();

    // 判断杠的类型
    if (state.phase === PHASES.DISCARD && state.currentTurn === 0) {
      // 自己回合：暗杠或加杠
      const anGangs = canAnGang(state.players[0].tiles);
      if (anGangs.length > 0) {
        this.engine.executeGang(0, 'an');
      } else {
        this.engine.executeGang(0, 'jia');
      }
    } else {
      // 别人出牌：明杠
      this.engine.executeGang(0, 'ming');
    }

    hideActionButtons();
    if (this.onAction) this.onAction({ type: 'gang' });
  }

  /**
   * 显示当前可用的操作按钮
   */
  showAvailableActions() {
    const actions = this.engine.getAvailableActions(0);
    renderActionButtons(actions);
  }
}
