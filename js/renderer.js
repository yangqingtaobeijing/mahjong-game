import { SUIT_COLORS, SUIT_NAMES, VALUE_NAMES, POSITION_NAMES } from './constants.js';
import { getTileColor, isFlowerTile, isNumberTile, isHonorTile } from './tile.js';

/**
 * 创建单张牌的DOM元素
 */
export function createTileElement(tile, options = {}) {
  const {
    faceUp = true,
    small = false,
    horizontal = false,
    selected = false,
    disabled = false,
    winHighlight = false,
    isLastDrawn = false
  } = options;

  const div = document.createElement('div');
  div.className = 'tile';
  div.dataset.tileId = tile.id;

  if (!faceUp) {
    div.classList.add('face-down');
    return div;
  }

  // 花色样式
  div.classList.add(tile.suit);

  // 箭牌特殊样式
  if (tile.suit === 'jian') {
    if (tile.value === 1) div.classList.add('zhong');
    else if (tile.value === 2) div.classList.add('fa');
    else div.classList.add('bai');
  }

  if (small) div.classList.add('small');
  if (horizontal) div.classList.add('horizontal');
  if (selected) div.classList.add('selected');
  if (disabled) div.classList.add('disabled');
  if (winHighlight) div.classList.add('win-highlight');
  if (isLastDrawn) div.classList.add('last-drawn');

  // 牌面内容
  if (tile.suit === 'feng' || tile.suit === 'jian') {
    const valueSpan = document.createElement('span');
    valueSpan.className = 'tile-value';
    valueSpan.textContent = VALUE_NAMES[tile.suit][tile.value];
    div.appendChild(valueSpan);
  } else if (tile.suit === 'hua') {
    const flowerNames = { 1: '梅', 2: '兰', 3: '竹', 4: '菊', 5: '春', 6: '夏', 7: '秋', 8: '冬' };
    const valueSpan = document.createElement('span');
    valueSpan.className = 'tile-value';
    valueSpan.textContent = flowerNames[tile.value] || '花';
    div.appendChild(valueSpan);
    const suitSpan = document.createElement('span');
    suitSpan.className = 'tile-suit';
    suitSpan.textContent = '花';
    div.appendChild(suitSpan);
  } else {
    const valueSpan = document.createElement('span');
    valueSpan.className = 'tile-value';
    valueSpan.textContent = VALUE_NAMES[tile.suit][tile.value];
    div.appendChild(valueSpan);
    const suitSpan = document.createElement('span');
    suitSpan.className = 'tile-suit';
    suitSpan.textContent = SUIT_NAMES[tile.suit];
    div.appendChild(suitSpan);
  }

  return div;
}

/**
 * 渲染整个牌桌
 */
export function renderTable(state, options = {}) {
  const { selectedTileId, lastDrawnTileId, winTiles } = options;

  // 渲染各玩家手牌
  renderPlayerHand(state, 0, { selectedTileId, lastDrawnTileId, winTiles });
  renderAIHand(state, 1, 'right');
  renderAIHand(state, 2, 'top');
  renderAIHand(state, 3, 'left');

  // 渲染副露
  for (let p = 0; p < 4; p++) {
    renderMelds(state, p);
  }

  // 渲染弃牌
  renderDiscards(state);

  // 渲染中心弃牌池
  renderDiscardPool(state);

  // 渲染游戏信息
  renderGameInfo(state);
}

/**
 * 渲染人类玩家手牌
 */
function renderPlayerHand(state, playerIndex, options = {}) {
  const { selectedTileId, lastDrawnTileId, winTiles } = options;
  const player = state.players[playerIndex];
  const container = document.getElementById('tiles-bottom');
  container.innerHTML = '';

  for (const tile of player.tiles) {
    const isSelected = tile.id === selectedTileId;
    const isLastDrawn = tile.id === lastDrawnTileId;
    const isWin = winTiles && winTiles.some(t => t.id === tile.id);

    const el = createTileElement(tile, {
      selected: isSelected,
      isLastDrawn,
      winHighlight: isWin
    });
    el.dataset.playerIndex = playerIndex;
    container.appendChild(el);
  }
}

/**
 * 渲染AI玩家手牌（背面）
 */
function renderAIHand(state, playerIndex, position) {
  const player = state.players[playerIndex];
  const container = document.getElementById(`tiles-${position}`);
  container.innerHTML = '';

  // AI显示背面牌（数量等于手牌数）
  for (let i = 0; i < player.tiles.length; i++) {
    const div = document.createElement('div');
    div.className = 'tile face-down';
    container.appendChild(div);
  }
}

/**
 * 渲染副露
 */
function renderMelds(state, playerIndex) {
  const player = state.players[playerIndex];
  const positions = ['bottom', 'right', 'top', 'left'];
  const container = document.getElementById(`melds-${positions[playerIndex]}`);
  container.innerHTML = '';

  for (const meld of player.melds) {
    const group = document.createElement('div');
    group.className = 'meld-group';

    for (const tile of meld.tiles) {
      const el = createTileElement(tile, { small: true });
      group.appendChild(el);
    }

    container.appendChild(group);
  }
}

/**
 * 渲染各玩家的弃牌（在各自区域）
 */
function renderDiscards(state) {
  const positions = ['bottom', 'right', 'top', 'left'];

  for (let p = 0; p < 4; p++) {
    const player = state.players[p];
    const container = document.getElementById(`discards-${positions[p]}`);
    container.innerHTML = '';

    for (const tile of player.discards) {
      const el = createTileElement(tile, { small: true });
      container.appendChild(el);
    }
  }
}

/**
 * 渲染中心弃牌池（最近打出的牌）
 */
function renderDiscardPool(state) {
  const pool = document.getElementById('discard-pool');
  pool.innerHTML = '';

  // 显示所有玩家的弃牌，按时间顺序
  const allDiscards = [];
  for (let p = 0; p < 4; p++) {
    for (const tile of state.players[p].discards) {
      allDiscards.push({ tile, player: p });
    }
  }

  for (const { tile, player } of allDiscards) {
    const el = createTileElement(tile, { small: true });
    el.title = `${POSITION_NAMES[player]} 打出`;
    pool.appendChild(el);
  }
}

/**
 * 渲染游戏信息
 */
function renderGameInfo(state) {
  const wallCount = document.getElementById('wall-count');
  const turnIndicator = document.getElementById('turn-indicator');

  wallCount.textContent = state.drawPile.length;

  const playerNames = ['你', 'AI-东', 'AI-南', 'AI-西'];
  turnIndicator.textContent = `${playerNames[state.currentTurn]} 的回合`;
}

/**
 * 渲染操作按钮
 */
export function renderActionButtons(actions) {
  const bar = document.getElementById('action-bar');
  const btnChi = document.getElementById('btn-chi');
  const btnPeng = document.getElementById('btn-peng');
  const btnGang = document.getElementById('btn-gang');
  const btnHu = document.getElementById('btn-hu');
  const btnGuo = document.getElementById('btn-guo');

  // 隐藏所有按钮
  btnChi.style.display = 'none';
  btnPeng.style.display = 'none';
  btnGang.style.display = 'none';
  btnHu.style.display = 'none';
  btnGuo.style.display = 'none';

  let hasAction = false;

  for (const action of actions) {
    switch (action.type) {
      case 'chi':
        btnChi.style.display = 'block';
        hasAction = true;
        break;
      case 'peng':
        btnPeng.style.display = 'block';
        hasAction = true;
        break;
      case 'gang':
      case 'angang':
      case 'jiagang':
        btnGang.style.display = 'block';
        hasAction = true;
        break;
      case 'hu':
        btnHu.style.display = 'block';
        hasAction = true;
        break;
    }
  }

  // 如果有任何非出牌动作，显示过按钮
  if (hasAction) {
    btnGuo.style.display = 'block';
    bar.style.display = 'flex';
  } else {
    bar.style.display = 'none';
  }
}

/**
 * 隐藏操作按钮
 */
export function hideActionButtons() {
  document.getElementById('action-bar').style.display = 'none';
}

/**
 * 显示游戏消息
 */
export function showMessage(text, duration = 2000) {
  const msg = document.getElementById('game-message');
  msg.textContent = text;
  msg.style.display = 'block';
  msg.className = 'game-message animate-message';

  if (duration > 0) {
    setTimeout(() => {
      msg.style.display = 'none';
    }, duration);
  }
}

/**
 * 隐藏游戏消息
 */
export function hideMessage() {
  document.getElementById('game-message').style.display = 'none';
}

/**
 * 渲染结算画面
 */
export function renderResult(result) {
  const resultScreen = document.getElementById('result-screen');
  const resultTitle = document.getElementById('result-title');
  const resultPattern = document.getElementById('result-pattern');
  const resultFan = document.getElementById('result-fan');
  const resultHand = document.getElementById('result-hand');

  if (result) {
    const isWinner = result.winner === 0;
    resultTitle.textContent = isWinner ? '你赢了！' : `${result.winner === 0 ? '你' : POSITION_NAMES[result.winner]}胡牌了`;
    resultTitle.className = `result-title ${isWinner ? 'win' : 'lose'}`;

    resultPattern.textContent = result.fanName || '';
    resultFan.textContent = result.fan ? `${result.fan} 番` : '';

    // 展示手牌
    resultHand.innerHTML = '';
    if (result.tiles) {
      for (const tile of result.tiles) {
        const el = createTileElement(tile, { winHighlight: true });
        resultHand.appendChild(el);
      }
    }
  }

  resultScreen.classList.add('active');
}

/**
 * 渲染吃牌选择弹窗
 */
export function renderChiSelect(combinations, callback) {
  // 创建遮罩
  const overlay = document.createElement('div');
  overlay.className = 'chi-select-overlay animate-slide-up';

  const title = document.createElement('div');
  title.className = 'chi-select-title';
  title.textContent = '选择吃的组合';
  overlay.appendChild(title);

  const options = document.createElement('div');
  options.className = 'chi-options';

  for (let i = 0; i < combinations.length; i++) {
    const combo = combinations[i];
    const option = document.createElement('div');
    option.className = 'chi-option';

    for (const tile of combo) {
      const el = createTileElement(tile, { small: true });
      option.appendChild(el);
    }

    option.addEventListener('click', () => {
      document.body.removeChild(overlay);
      callback(combo);
    });

    options.appendChild(option);
  }

  overlay.appendChild(options);

  // 取消按钮
  const cancelBtn = document.createElement('button');
  cancelBtn.className = 'btn btn-secondary';
  cancelBtn.textContent = '取消';
  cancelBtn.style.marginTop = '12px';
  cancelBtn.addEventListener('click', () => {
    document.body.removeChild(overlay);
    callback(null);
  });
  overlay.appendChild(cancelBtn);

  document.body.appendChild(overlay);
}

/**
 * 渲染牌型说明中的示例牌
 */
export function renderRulesExamples() {
  const numberContainer = document.getElementById('rules-number-tiles');
  const honorContainer = document.getElementById('rules-honor-tiles');

  if (numberContainer) {
    // 万子示例
    for (let v = 1; v <= 9; v++) {
      const tile = { id: -v, suit: 'wan', value: v, name: `${v}万` };
      numberContainer.appendChild(createTileElement(tile, { small: true }));
    }
    // 条子示例
    for (let v = 1; v <= 9; v++) {
      const tile = { id: -v - 10, suit: 'tiao', value: v, name: `${v}条` };
      numberContainer.appendChild(createTileElement(tile, { small: true }));
    }
    // 筒子示例
    for (let v = 1; v <= 9; v++) {
      const tile = { id: -v - 20, suit: 'tong', value: v, name: `${v}筒` };
      numberContainer.appendChild(createTileElement(tile, { small: true }));
    }
  }

  if (honorContainer) {
    // 风牌
    const winds = ['东', '南', '西', '北'];
    for (let v = 1; v <= 4; v++) {
      const tile = { id: -v - 30, suit: 'feng', value: v, name: winds[v - 1] };
      honorContainer.appendChild(createTileElement(tile, { small: true }));
    }
    // 箭牌
    const dragons = ['中', '发', '白'];
    for (let v = 1; v <= 3; v++) {
      const tile = { id: -v - 40, suit: 'jian', value: v, name: dragons[v - 1] };
      honorContainer.appendChild(createTileElement(tile, { small: true }));
    }
  }
}
