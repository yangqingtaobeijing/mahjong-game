// ============================================================
// 麻将游戏 - 合并版（所有模块合一）
// ============================================================

// ==================== constants.js ====================
const SUITS = { WAN: 'wan', TIAO: 'tiao', TONG: 'tong', FENG: 'feng', JIAN: 'jian' };
const SUIT_NAMES = { wan: '万', tiao: '条', tong: '筒', feng: '风', jian: '箭' };
const VALUE_NAMES = {
  wan: { 1: '一', 2: '二', 3: '三', 4: '四', 5: '五', 6: '六', 7: '七', 8: '八', 9: '九' },
  tiao: { 1: '一', 2: '二', 3: '三', 4: '四', 5: '五', 6: '六', 7: '七', 8: '八', 9: '九' },
  tong: { 1: '一', 2: '二', 3: '三', 4: '四', 5: '五', 6: '六', 7: '七', 8: '八', 9: '九' },
  feng: { 1: '东', 2: '南', 3: '西', 4: '北' },
  jian: { 1: '中', 2: '发', 3: '白' }
};
const SUIT_COLORS = {
  wan: '#cc0000', tiao: '#228b22', tong: '#1a5fb4', feng: '#333333',
  jian: { 1: '#cc0000', 2: '#228b22', 3: '#666666' }
};
const FAN_TYPES = {
  PING_HU: 'ping_hu', PENG_PENG_HU: 'peng_peng_hu',
  QING_YI_SE: 'qing_yi_se', QI_DUI: 'qi_dui', HUN_YI_SE: 'hun_yi_se'
};
const FAN_NAMES = { ping_hu: '平胡', peng_peng_hu: '碰碰胡', qing_yi_se: '清一色', qi_dui: '七对', hun_yi_se: '混一色' };
const FAN_VALUES = { ping_hu: 1, peng_peng_hu: 6, qing_yi_se: 8, qi_dui: 8, hun_yi_se: 4 };
const POSITION_NAMES = { 0: '你', 1: 'AI-东', 2: 'AI-南', 3: 'AI-西' };
const PHASES = { WAITING: 'waiting', DRAW: 'draw', DISCARD: 'discard', CLAIM: 'claim', GAME_OVER: 'gameover' };

// ==================== tile.js ====================
let nextTileId = 0;

function createTile(suit, value) {
  const id = nextTileId++;
  let name;
  if (suit === 'feng' || suit === 'jian') {
    name = VALUE_NAMES[suit][value];
  } else if (suit === 'hua') {
    const flowerNames = { 1: '梅', 2: '兰', 3: '竹', 4: '菊', 5: '春', 6: '夏', 7: '秋', 8: '冬' };
    name = flowerNames[value] || '花';
  } else {
    name = VALUE_NAMES[suit][value] + SUIT_NAMES[suit];
  }
  const suitOrder = { wan: 0, tiao: 1, tong: 2, feng: 3, jian: 4, hua: 5 };
  return { id, suit, value, name, sortKey: (suitOrder[suit] || 5) * 10 + value };
}

function createDeck() {
  nextTileId = 0;
  const deck = [];
  for (const suit of ['wan', 'tiao', 'tong']) {
    for (let v = 1; v <= 9; v++) {
      for (let c = 0; c < 4; c++) deck.push(createTile(suit, v));
    }
  }
  for (let v = 1; v <= 4; v++) {
    for (let c = 0; c < 4; c++) deck.push(createTile('feng', v));
  }
  for (let v = 1; v <= 3; v++) {
    for (let c = 0; c < 4; c++) deck.push(createTile('jian', v));
  }
  for (let v = 1; v <= 8; v++) deck.push(createTile('hua', v));
  return deck;
}

function shuffleDeck(deck) {
  const s = [...deck];
  for (let i = s.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [s[i], s[j]] = [s[j], s[i]];
  }
  return s;
}

function tileSortFn(a, b) { return a.sortKey - b.sortKey; }
function isSameTileType(a, b) { return a.suit === b.suit && a.value === b.value; }
function isNumberTile(t) { return ['wan', 'tiao', 'tong'].includes(t.suit); }
function isHonorTile(t) { return ['feng', 'jian'].includes(t.suit); }
function isFlowerTile(t) { return t.suit === 'hua'; }

// ==================== winDetection.js ====================
function tilesToMap(tiles) {
  const map = {};
  for (const t of tiles) {
    if (isFlowerTile(t)) continue;
    const key = `${t.suit}_${t.value}`;
    map[key] = (map[key] || 0) + 1;
  }
  return map;
}

function tryFormMelds(map, keys, idx, meldCount, hasPair) {
  while (idx < keys.length && (map[keys[idx]] || 0) === 0) idx++;
  if (idx >= keys.length) return meldCount === 4 && hasPair;

  const key = keys[idx];
  const count = map[key];
  const [suit, vs] = key.split('_');
  const value = parseInt(vs);

  if (!hasPair && count >= 2) {
    map[key] -= 2;
    if (tryFormMelds(map, keys, idx, meldCount, true)) { map[key] += 2; return true; }
    map[key] += 2;
  }
  if (count >= 3) {
    map[key] -= 3;
    if (tryFormMelds(map, keys, idx, meldCount + 1, hasPair)) { map[key] += 3; return true; }
    map[key] += 3;
  }
  if (suit === 'wan' || suit === 'tiao' || suit === 'tong') {
    const k1 = `${suit}_${value + 1}`, k2 = `${suit}_${value + 2}`;
    if ((map[k1] || 0) > 0 && (map[k2] || 0) > 0) {
      map[key]--; map[k1]--; map[k2]--;
      if (tryFormMelds(map, keys, idx, meldCount + 1, hasPair)) { map[key]++; map[k1]++; map[k2]++; return true; }
      map[key]++; map[k1]++; map[k2]++;
    }
  }
  return false;
}

function checkBasicWin(tiles) {
  const map = tilesToMap(tiles);
  return tryFormMelds(map, Object.keys(map).sort(), 0, 0, false);
}

function checkPengPengHu(tiles, melds = []) {
  for (const m of melds) { if (m.type === 'chi') return false; }
  const map = tilesToMap(tiles);
  return tryFormPengPengHu(map, Object.keys(map).sort(), 0, 0, false);
}

function tryFormPengPengHu(map, keys, idx, mc, hp) {
  while (idx < keys.length && (map[keys[idx]] || 0) === 0) idx++;
  if (idx >= keys.length) return mc === 4 && hp;
  const key = keys[idx], count = map[key];
  if (!hp && count >= 2) {
    map[key] -= 2;
    if (tryFormPengPengHu(map, keys, idx, mc, true)) { map[key] += 2; return true; }
    map[key] += 2;
  }
  if (count >= 3) {
    map[key] -= 3;
    if (tryFormPengPengHu(map, keys, idx, mc + 1, hp)) { map[key] += 3; return true; }
    map[key] += 3;
  }
  return false;
}

function checkQingYiSe(tiles, melds = []) {
  let suit = null;
  for (const t of tiles) {
    if (isFlowerTile(t)) continue;
    if (!isNumberTile(t)) return false;
    if (!suit) suit = t.suit; else if (t.suit !== suit) return false;
  }
  for (const m of melds) {
    for (const t of m.tiles) {
      if (!isNumberTile(t)) return false;
      if (!suit) suit = t.suit; else if (t.suit !== suit) return false;
    }
  }
  return true;
}

function checkHunYiSe(tiles, melds = []) {
  let ns = null, hasH = false;
  for (const t of tiles) {
    if (isFlowerTile(t)) continue;
    if (isNumberTile(t)) { if (!ns) ns = t.suit; else if (t.suit !== ns) return false; }
    else if (isHonorTile(t)) hasH = true; else return false;
  }
  for (const m of melds) {
    for (const t of m.tiles) {
      if (isNumberTile(t)) { if (!ns) ns = t.suit; else if (t.suit !== ns) return false; }
      else if (isHonorTile(t)) hasH = true; else return false;
    }
  }
  return ns !== null && hasH;
}

function checkQiDui(tiles) {
  const map = tilesToMap(tiles);
  const keys = Object.keys(map);
  let total = 0;
  for (const k of keys) { total += map[k]; if (map[k] % 2 !== 0) return false; }
  return total === 14 && keys.length === 7;
}

function checkWin(tiles, melds = []) {
  if (melds.length === 0 && checkQiDui(tiles)) {
    return { isWin: true, pattern: FAN_TYPES.QI_DUI, fan: FAN_VALUES.qi_dui, fanName: FAN_NAMES.qi_dui };
  }
  if (!checkBasicWin(tiles)) return { isWin: false };
  if (checkQingYiSe(tiles, melds)) return { isWin: true, pattern: FAN_TYPES.QING_YI_SE, fan: FAN_VALUES.qing_yi_se, fanName: FAN_NAMES.qing_yi_se };
  if (checkPengPengHu(tiles, melds)) return { isWin: true, pattern: FAN_TYPES.PENG_PENG_HU, fan: FAN_VALUES.peng_peng_hu, fanName: FAN_NAMES.peng_peng_hu };
  if (checkHunYiSe(tiles, melds)) return { isWin: true, pattern: FAN_TYPES.HUN_YI_SE, fan: FAN_VALUES.hun_yi_se, fanName: FAN_NAMES.hun_yi_se };
  return { isWin: true, pattern: FAN_TYPES.PING_HU, fan: FAN_VALUES.ping_hu, fanName: FAN_NAMES.ping_hu };
}

function canHu(tiles, tile, melds = []) { return checkWin([...tiles, tile], melds).isWin; }
function canPeng(tiles, tile) { return tiles.filter(t => isSameTileType(t, tile)).length >= 2; }
function canGang(tiles, tile) { return tiles.filter(t => isSameTileType(t, tile)).length >= 3; }

function canAnGang(tiles) {
  const map = {};
  for (const t of tiles) { const k = `${t.suit}_${t.value}`; map[k] = (map[k] || 0) + 1; }
  const gangs = [];
  for (const [k, c] of Object.entries(map)) {
    if (c >= 4) { const [s, v] = k.split('_'); gangs.push({ suit: s, value: parseInt(v) }); }
  }
  return gangs;
}

function canJiaGang(tiles, melds) {
  const res = [];
  for (let i = 0; i < melds.length; i++) {
    if (melds[i].type === 'peng') {
      const pt = melds[i].tiles[0];
      for (const t of tiles) {
        if (isSameTileType(t, pt)) { res.push({ meldIndex: i, tile: t }); break; }
      }
    }
  }
  return res;
}

function getChiCombinations(tiles, tile) {
  if (!isNumberTile(tile)) return [];
  const st = tiles.filter(t => t.suit === tile.suit);
  const v = tile.value, combos = [];
  if (v <= 7) {
    const a = st.find(t => t.value === v + 1), b = st.find(t => t.value === v + 2);
    if (a && b) combos.push([a, b]);
  }
  if (v >= 2 && v <= 8) {
    const a = st.find(t => t.value === v - 1), b = st.find(t => t.value === v + 1);
    if (a && b) combos.push([a, b]);
  }
  if (v >= 3) {
    const a = st.find(t => t.value === v - 2), b = st.find(t => t.value === v - 1);
    if (a && b) combos.push([a, b]);
  }
  return combos;
}

// ==================== gameEngine.js ====================
class GameEngine {
  constructor() {
    this.onStateChange = null;
    this.onPlayerAction = null;
    this.onGameEnd = null;
    this.reset();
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
    this.lastDrawnTile = null;
  }

  initGame() {
    this.reset();
    let deck = shuffleDeck(createDeck());
    this.drawPile = deck;

    for (let i = 0; i < 13; i++) {
      for (let p = 0; p < 4; p++) {
        let tile = this.drawPile.pop();
        if (isFlowerTile(tile)) {
          this.players[p].flowers.push(tile);
          tile = this.drawPile.pop();
        }
        this.players[p].tiles.push(tile);
      }
    }
    for (const p of this.players) p.tiles.sort(tileSortFn);

    this.currentTurn = this.dealer;
    this.phase = PHASES.DRAW;
    this.drawTile(this.dealer);
  }

  drawTile(pi) {
    if (this.drawPile.length === 0) { this.endGame('draw'); return null; }
    const tile = this.drawPile.pop();
    const player = this.players[pi];
    if (isFlowerTile(tile)) { player.flowers.push(tile); return this.drawTile(pi); }

    player.tiles.push(tile);
    const anGangs = canAnGang(player.tiles);
    const winResult = checkWin(player.tiles, player.melds);
    this.phase = PHASES.DISCARD;
    this.lastDrawnTile = tile;

    if (this.onStateChange) {
      this.onStateChange({ type: 'draw', player: pi, tile, anGangs, canHu: winResult.isWin, winResult });
    }
    return tile;
  }

  discardTile(pi, tileId) {
    const player = this.players[pi];
    const idx = player.tiles.findIndex(t => t.id === tileId);
    if (idx === -1) return false;

    const tile = player.tiles.splice(idx, 1)[0];
    player.discards.push(tile);
    player.tiles.sort(tileSortFn);
    this.lastDiscard = tile;
    this.lastDiscardPlayer = pi;
    this.phase = PHASES.CLAIM;

    if (this.onStateChange) this.onStateChange({ type: 'discard', player: pi, tile });
    this.checkClaims(tile, pi);
    return true;
  }

  checkClaims(tile, fromPlayer) {
    this.pendingActions = [];
    for (let p = 0; p < 4; p++) {
      if (p === fromPlayer) continue;
      const player = this.players[p];
      const actions = [];
      if (canHu(player.tiles, tile, player.melds)) actions.push({ type: 'hu' });
      if (canGang(player.tiles, tile)) actions.push({ type: 'gang' });
      if (canPeng(player.tiles, tile)) actions.push({ type: 'peng' });
      if (p === (fromPlayer + 1) % 4) {
        const cc = getChiCombinations(player.tiles, tile);
        if (cc.length > 0) actions.push({ type: 'chi', combinations: cc });
      }
      if (actions.length > 0) this.pendingActions.push({ player: p, actions, tile, fromPlayer });
    }

    if (this.pendingActions.length > 0) {
      this.pendingActions.sort((a, b) => {
        const pri = { hu: 4, gang: 3, peng: 3, chi: 1 };
        return Math.max(...b.actions.map(x => pri[x.type] || 0)) - Math.max(...a.actions.map(x => pri[x.type] || 0));
      });
      if (this.onPlayerAction) this.onPlayerAction({ type: 'claim_options', pendingActions: this.pendingActions, tile, fromPlayer });
    } else {
      this.nextTurn();
    }
  }

  executeChi(pi, chiTiles) {
    const player = this.players[pi];
    for (const ct of chiTiles) {
      const i = player.tiles.findIndex(t => t.id === ct.id);
      if (i !== -1) player.tiles.splice(i, 1);
    }
    player.melds.push({ type: 'chi', tiles: [this.lastDiscard, ...chiTiles], fromPlayer: this.lastDiscardPlayer });
    this.players[this.lastDiscardPlayer].discards.pop();
    player.tiles.sort(tileSortFn);
    this.currentTurn = pi;
    this.phase = PHASES.DISCARD;
    this.pendingActions = [];
    if (this.onStateChange) this.onStateChange({ type: 'chi', player: pi, tiles: [this.lastDiscard, ...chiTiles] });
  }

  executePeng(pi) {
    const player = this.players[pi], tile = this.lastDiscard;
    const pengTiles = [];
    for (let i = player.tiles.length - 1; i >= 0 && pengTiles.length < 2; i--) {
      if (isSameTileType(player.tiles[i], tile)) pengTiles.push(player.tiles.splice(i, 1)[0]);
    }
    player.melds.push({ type: 'peng', tiles: [tile, ...pengTiles], fromPlayer: this.lastDiscardPlayer });
    this.players[this.lastDiscardPlayer].discards.pop();
    player.tiles.sort(tileSortFn);
    this.currentTurn = pi;
    this.phase = PHASES.DISCARD;
    this.pendingActions = [];
    if (this.onStateChange) this.onStateChange({ type: 'peng', player: pi, tiles: [tile, ...pengTiles] });
  }

  executeGang(pi, type = 'ming') {
    const player = this.players[pi];
    if (type === 'ming') {
      const tile = this.lastDiscard;
      const gangTiles = [];
      for (let i = player.tiles.length - 1; i >= 0 && gangTiles.length < 3; i--) {
        if (isSameTileType(player.tiles[i], tile)) gangTiles.push(player.tiles.splice(i, 1)[0]);
      }
      player.melds.push({ type: 'gang', tiles: [tile, ...gangTiles], fromPlayer: this.lastDiscardPlayer });
      this.players[this.lastDiscardPlayer].discards.pop();
      this.pendingActions = [];
    } else if (type === 'an') {
      const gangs = canAnGang(player.tiles);
      if (gangs.length > 0) {
        const g = gangs[0];
        const gt = [];
        for (let i = player.tiles.length - 1; i >= 0 && gt.length < 4; i--) {
          if (player.tiles[i].suit === g.suit && player.tiles[i].value === g.value) gt.push(player.tiles.splice(i, 1)[0]);
        }
        player.melds.push({ type: 'angang', tiles: gt, fromPlayer: -1 });
      }
    } else if (type === 'jia') {
      const jg = canJiaGang(player.tiles, player.melds);
      if (jg.length > 0) {
        const { meldIndex, tile } = jg[0];
        const i = player.tiles.findIndex(t => t.id === tile.id);
        if (i !== -1) { player.tiles.splice(i, 1); player.melds[meldIndex].tiles.push(tile); player.melds[meldIndex].type = 'gang'; }
      }
    }
    player.tiles.sort(tileSortFn);
    this.drawTile(pi);
    if (this.onStateChange) this.onStateChange({ type: 'gang', player: pi, gangType: type });
  }

  executeHu(pi) {
    const player = this.players[pi];
    const winTiles = pi === this.lastDiscardPlayer ? [...player.tiles] : [...player.tiles, this.lastDiscard];
    const result = checkWin(winTiles, player.melds);
    this.gameResult = {
      winner: pi, pattern: result.pattern, fan: result.fan, fanName: result.fanName,
      tiles: winTiles, melds: player.melds, isZimo: pi === this.lastDiscardPlayer
    };
    this.endGame('win');
  }

  executeGuo(pi) {
    this.pendingActions = this.pendingActions.filter(a => a.player !== pi);
    if (this.pendingActions.length === 0) this.nextTurn();
    else if (this.onPlayerAction) this.onPlayerAction({ type: 'claim_options', pendingActions: this.pendingActions, tile: this.lastDiscard, fromPlayer: this.lastDiscardPlayer });
  }

  nextTurn() {
    this.currentTurn = (this.lastDiscardPlayer + 1) % 4;
    this.phase = PHASES.DRAW;
    this.pendingActions = [];
    this.turnCount++;
    if (this.onStateChange) this.onStateChange({ type: 'next_turn', player: this.currentTurn });
    this.drawTile(this.currentTurn);
  }

  endGame(reason) {
    this.phase = PHASES.GAME_OVER;
    if (this.onGameEnd) this.onGameEnd({ reason, result: this.gameResult });
  }

  getState() {
    return {
      players: this.players, drawPile: this.drawPile, currentTurn: this.currentTurn,
      phase: this.phase, lastDiscard: this.lastDiscard, lastDiscardPlayer: this.lastDiscardPlayer,
      turnCount: this.turnCount, pendingActions: this.pendingActions, gameResult: this.gameResult
    };
  }

  getAvailableActions(pi) {
    const player = this.players[pi];
    const actions = [];
    if (this.phase === PHASES.DISCARD && this.currentTurn === pi) {
      actions.push({ type: 'discard' });
      const ag = canAnGang(player.tiles);
      if (ag.length > 0) actions.push({ type: 'angang', gangs: ag });
      const jg = canJiaGang(player.tiles, player.melds);
      if (jg.length > 0) actions.push({ type: 'jiagang', gangs: jg });
      const wr = checkWin(player.tiles, player.melds);
      if (wr.isWin) actions.push({ type: 'hu', winResult: wr });
    }
    const pending = this.pendingActions.find(a => a.player === pi);
    if (pending) for (const a of pending.actions) actions.push(a);
    return actions;
  }
}

// ==================== ai.js ====================
class AIStrategy {
  constructor() { this.thinkDelay = { min: 500, max: 1200 }; }
  getThinkDelay() { return this.thinkDelay.min + Math.random() * (this.thinkDelay.max - this.thinkDelay.min); }

  evaluateTile(tile, hand) {
    if (isFlowerTile(tile)) return -100;
    let score = 0;
    const sameSuit = hand.filter(t => t.suit === tile.suit && t.id !== tile.id);
    if (isNumberTile(tile)) {
      const v = tile.value;
      score += (v >= 3 && v <= 7) ? 3 : (v === 2 || v === 8) ? 2 : 1;
      const hp = sameSuit.some(t => t.value === v - 1), hn = sameSuit.some(t => t.value === v + 1);
      if (hp && hn) score += 6; else if (hp || hn) score += 3;
      else if (sameSuit.some(t => t.value === v - 2) || sameSuit.some(t => t.value === v + 2)) score += 1;
    } else if (isHonorTile(tile)) {
      const sc = hand.filter(t => isSameTileType(t, tile)).length;
      score += sc >= 3 ? 10 : sc >= 2 ? 5 : 0.5;
    }
    const stc = hand.filter(t => isSameTileType(t, tile)).length;
    if (stc >= 3) score += 8; else if (stc >= 2) score += 4;
    return score;
  }

  selectDiscard(hand) {
    let best = Infinity, bi = 0;
    for (let i = 0; i < hand.length; i++) {
      const s = this.evaluateTile(hand[i], hand);
      if (s < best) { best = s; bi = i; }
    }
    return bi;
  }

  decideTurn(hand, melds = []) {
    const wr = checkWin(hand, melds);
    if (wr.isWin) return { action: 'hu', result: wr };
    const ag = canAnGang(hand);
    if (ag.length > 0) return { action: 'angang', gang: ag[0] };
    const jg = canJiaGang(hand, melds);
    if (jg.length > 0) return { action: 'jiagang', gang: jg[0] };
    return { action: 'discard', tileIndex: this.selectDiscard(hand) };
  }

  decideResponse(hand, tile, melds = []) {
    if (canHu(hand, tile, melds)) return { action: 'hu' };
    if (canGang(hand, tile)) return { action: 'gang' };
    if (canPeng(hand, tile)) return { action: 'peng' };
    const cc = getChiCombinations(hand, tile);
    if (cc.length > 0 && Math.random() < 0.4) return { action: 'chi', tiles: cc[0] };
    return { action: 'guo' };
  }
}

// ==================== renderer.js ====================
function createTileElement(tile, options = {}) {
  const { faceUp = true, small = false, selected = false, winHighlight = false, isLastDrawn = false } = options;
  const div = document.createElement('div');
  div.className = 'tile';
  div.dataset.tileId = tile.id;

  if (!faceUp) { div.classList.add('face-down'); return div; }

  div.classList.add(tile.suit);
  if (tile.suit === 'jian') {
    if (tile.value === 1) div.classList.add('zhong');
    else if (tile.value === 2) div.classList.add('fa');
    else div.classList.add('bai');
  }
  if (small) div.classList.add('small');
  if (selected) div.classList.add('selected');
  if (winHighlight) div.classList.add('win-highlight');
  if (isLastDrawn) div.classList.add('last-drawn');

  if (tile.suit === 'feng' || tile.suit === 'jian' || tile.suit === 'hua') {
    const vs = document.createElement('span');
    vs.className = 'tile-value';
    vs.textContent = tile.suit === 'hua' ? (['', '梅', '兰', '竹', '菊', '春', '夏', '秋', '冬'][tile.value]) : VALUE_NAMES[tile.suit][tile.value];
    div.appendChild(vs);
  } else {
    const vs = document.createElement('span');
    vs.className = 'tile-value';
    vs.textContent = VALUE_NAMES[tile.suit][tile.value];
    div.appendChild(vs);
    const ss = document.createElement('span');
    ss.className = 'tile-suit';
    ss.textContent = SUIT_NAMES[tile.suit];
    div.appendChild(ss);
  }
  return div;
}

function renderTable(state, options = {}) {
  const { selectedTileId, lastDrawnTileId, winTiles } = options;

  // 底部玩家手牌
  const bc = document.getElementById('tiles-bottom');
  bc.innerHTML = '';
  for (const tile of state.players[0].tiles) {
    const el = createTileElement(tile, {
      selected: tile.id === selectedTileId,
      isLastDrawn: tile.id === lastDrawnTileId,
      winHighlight: winTiles && winTiles.some(t => t.id === tile.id)
    });
    el.dataset.playerIndex = '0';
    bc.appendChild(el);
  }

  // AI手牌
  for (const [pi, pos] of [[1, 'right'], [2, 'top'], [3, 'left']]) {
    const c = document.getElementById(`tiles-${pos}`);
    c.innerHTML = '';
    for (let i = 0; i < state.players[pi].tiles.length; i++) {
      const d = document.createElement('div');
      d.className = 'tile face-down';
      c.appendChild(d);
    }
  }

  // 副露
  const positions = ['bottom', 'right', 'top', 'left'];
  for (let p = 0; p < 4; p++) {
    const mc = document.getElementById(`melds-${positions[p]}`);
    mc.innerHTML = '';
    for (const meld of state.players[p].melds) {
      const g = document.createElement('div');
      g.className = 'meld-group';
      for (const t of meld.tiles) g.appendChild(createTileElement(t, { small: true }));
      mc.appendChild(g);
    }
  }

  // 弃牌池
  const pool = document.getElementById('discard-pool');
  pool.innerHTML = '';
  for (let p = 0; p < 4; p++) {
    for (const tile of state.players[p].discards) {
      pool.appendChild(createTileElement(tile, { small: true }));
    }
  }

  // 游戏信息
  document.getElementById('wall-count').textContent = state.drawPile.length;
  const names = ['你', 'AI-东', 'AI-南', 'AI-西'];
  document.getElementById('turn-indicator').textContent = `${names[state.currentTurn]} 的回合`;
}

function renderActionButtons(actions) {
  const bar = document.getElementById('action-bar');
  const btns = { chi: document.getElementById('btn-chi'), peng: document.getElementById('btn-peng'), gang: document.getElementById('btn-gang'), hu: document.getElementById('btn-hu'), guo: document.getElementById('btn-guo') };
  Object.values(btns).forEach(b => b.style.display = 'none');

  let has = false;
  for (const a of actions) {
    switch (a.type) {
      case 'chi': btns.chi.style.display = 'block'; has = true; break;
      case 'peng': btns.peng.style.display = 'block'; has = true; break;
      case 'gang': case 'angang': case 'jiagang': btns.gang.style.display = 'block'; has = true; break;
      case 'hu': btns.hu.style.display = 'block'; has = true; break;
    }
  }
  if (has) { btns.guo.style.display = 'block'; bar.style.display = 'flex'; }
  else bar.style.display = 'none';
}

function hideActionButtons() { document.getElementById('action-bar').style.display = 'none'; }

function showMessage(text, duration = 2000) {
  const m = document.getElementById('game-message');
  m.textContent = text;
  m.style.display = 'block';
  m.className = 'game-message animate-message';
  if (duration > 0) setTimeout(() => m.style.display = 'none', duration);
}

function hideMessage() { document.getElementById('game-message').style.display = 'none'; }

function renderResult(result) {
  const rs = document.getElementById('result-screen');
  if (result) {
    const isW = result.winner === 0;
    document.getElementById('result-title').textContent = isW ? '你赢了！' : `${POSITION_NAMES[result.winner]}胡牌了`;
    document.getElementById('result-title').className = `result-title ${isW ? 'win' : 'lose'}`;
    document.getElementById('result-pattern').textContent = result.fanName || '';
    document.getElementById('result-fan').textContent = result.fan ? `${result.fan} 番` : '';
    const rh = document.getElementById('result-hand');
    rh.innerHTML = '';
    if (result.tiles) for (const t of result.tiles) rh.appendChild(createTileElement(t, { winHighlight: true }));
  }
  rs.classList.add('active');
}

function renderChiSelect(combinations, callback) {
  const ov = document.createElement('div');
  ov.className = 'chi-select-overlay animate-slide-up';
  const title = document.createElement('div');
  title.className = 'chi-select-title';
  title.textContent = '选择吃的组合';
  ov.appendChild(title);
  const opts = document.createElement('div');
  opts.className = 'chi-options';
  for (const combo of combinations) {
    const opt = document.createElement('div');
    opt.className = 'chi-option';
    for (const t of combo) opt.appendChild(createTileElement(t, { small: true }));
    opt.addEventListener('click', () => { document.body.removeChild(ov); callback(combo); });
    opts.appendChild(opt);
  }
  ov.appendChild(opts);
  const cb = document.createElement('button');
  cb.className = 'btn btn-secondary';
  cb.textContent = '取消';
  cb.style.marginTop = '12px';
  cb.addEventListener('click', () => { document.body.removeChild(ov); callback(null); });
  ov.appendChild(cb);
  document.body.appendChild(ov);
}

function renderRulesExamples() {
  const nc = document.getElementById('rules-number-tiles');
  const hc = document.getElementById('rules-honor-tiles');
  if (nc) {
    for (const s of ['wan', 'tiao', 'tong']) {
      for (let v = 1; v <= 9; v++) nc.appendChild(createTileElement(createTile(s, v), { small: true }));
    }
  }
  if (hc) {
    for (let v = 1; v <= 4; v++) hc.appendChild(createTileElement(createTile('feng', v), { small: true }));
    for (let v = 1; v <= 3; v++) hc.appendChild(createTileElement(createTile('jian', v), { small: true }));
  }
}

// ==================== animation.js ====================
function createConfetti(count = 50) {
  for (let i = 0; i < count; i++) {
    const c = document.createElement('div');
    c.className = 'confetti';
    c.style.left = `${Math.random() * 100}vw`;
    c.style.animationDelay = `${Math.random() * 2}s`;
    c.style.animationDuration = `${2 + Math.random() * 2}s`;
    document.body.appendChild(c);
    setTimeout(() => { if (c.parentNode) c.parentNode.removeChild(c); }, 4000);
  }
}

function animateWin() { createConfetti(60); }
function delay(ms) { return new Promise(r => setTimeout(r, ms)); }

// ==================== tutorial.js ====================
class Tutorial {
  constructor() {
    this.currentStep = 0;
    this.steps = this.createSteps();
    this.overlay = document.getElementById('tutorial-overlay');
    this.content = document.getElementById('tutorial-content');
    this.progress = document.getElementById('tutorial-progress');
    document.getElementById('btn-tutorial-next').addEventListener('click', () => this.next());
    document.getElementById('btn-tutorial-skip').addEventListener('click', () => this.skip());
  }

  createSteps() {
    return [
      { title: '欢迎来到麻将！', content: `<p>麻将是一种经典的中国策略游戏，4人对战，使用144张牌。</p><p>在这个教程中，你将学习认识各种麻将牌、基本游戏规则、如何胡牌获胜。</p><div class="tip">准备好了吗？让我们开始吧！</div>` },
      { title: '认识麻将牌 - 数牌', content: `<p>麻将有三种<span class="highlight">数牌</span>，每种1-9各4张：</p><div class="example-tiles" id="tutorial-number-tiles"></div><ul><li><span style="color:#cc0000">万子</span>（红色）</li><li><span style="color:#228b22">条子</span>（绿色）</li><li><span style="color:#1a5fb4">筒子</span>（蓝色）</li></ul><p>数牌可以组成<span class="highlight">顺子</span>（连续3张同花色）或<span class="highlight">刻子</span>（3张相同）。</p>` },
      { title: '认识麻将牌 - 字牌', content: `<p>还有两种<span class="highlight">字牌</span>：</p><p><strong>风牌</strong>（各4张 = 16张）：</p><div class="example-tiles" id="tutorial-wind-tiles"></div><p><strong>箭牌</strong>（各4张 = 12张）：</p><div class="example-tiles" id="tutorial-dragon-tiles"></div><p>字牌只能组成<span class="highlight">刻子</span>（3张相同），不能组成顺子。</p><div class="tip">中、发、白是最容易认的牌！</div>` },
      { title: '基本规则', content: `<p>游戏开始时每人13张牌，庄家多1张（14张）。</p><p>每回合你需要<strong>摸牌</strong>然后<strong>出牌</strong>。</p><p>当别人出牌时，你可以：</p><ul><li><strong>吃</strong>：用手中2张牌与打出的牌组成顺子（只有下家可以吃）</li><li><strong>碰</strong>：手中有2张相同的牌，可以碰</li><li><strong>杠</strong>：手中有3张相同的牌，可以杠</li><li><strong>胡</strong>：牌型满足条件，直接获胜！</li></ul><div class="tip">吃碰杠后需要再打出一张牌。</div>` },
      { title: '胡牌条件', content: `<p>当你手中的牌满足以下条件之一，就可以<span class="highlight">胡牌</span>获胜：</p><h3>基本胡牌</h3><p>4组面子 + 1对将（对子）。面子可以是<strong>顺子</strong>或<strong>刻子</strong>。</p><h3>特殊牌型</h3><ul><li><strong>七对</strong>：7个对子</li><li><strong>碰碰胡</strong>：全是刻子</li><li><strong>清一色</strong>：全部同一花色</li></ul><div class="tip">最简单的胡牌方式：收集顺子和对子！</div>` },
      { title: '游戏界面说明', content: `<p>游戏界面各部分：</p><ul><li><strong>下方</strong>：你的手牌（点击选中，再点打出）</li><li><strong>上方/左/右</strong>：AI对手（背面牌）</li><li><strong>中央</strong>：弃牌池</li><li><strong>左上角</strong>：剩余牌数和当前回合</li></ul><p>当可以吃/碰/杠/胡时，底部会出现操作按钮。</p><div class="tip">准备好了吗？开始你的第一局麻将吧！</div>` }
    ];
  }

  start() { this.currentStep = 0; this.overlay.style.display = 'flex'; this.renderStep(); this.renderProgress(); }

  renderStep() {
    const step = this.steps[this.currentStep];
    this.content.innerHTML = `<h2>${step.title}</h2>${step.content}`;
    this.renderStepTiles();
    document.getElementById('btn-tutorial-next').textContent = this.currentStep === this.steps.length - 1 ? '开始游戏' : '下一步';
  }

  renderStepTiles() {
    const nc = document.getElementById('tutorial-number-tiles');
    if (nc) {
      for (const s of [{ n: 'wan', l: '万' }, { n: 'tiao', l: '条' }, { n: 'tong', l: '筒' }]) {
        for (let v = 1; v <= 9; v++) {
          const t = document.createElement('div');
          t.className = `tile small ${s.n}`;
          t.innerHTML = `<span class="tile-value">${v}</span><span class="tile-suit">${s.l}</span>`;
          nc.appendChild(t);
        }
      }
    }
    const wc = document.getElementById('tutorial-wind-tiles');
    if (wc) { for (const w of ['东', '南', '西', '北']) { const t = document.createElement('div'); t.className = 'tile small feng'; t.innerHTML = `<span class="tile-value">${w}</span>`; wc.appendChild(t); } }
    const dc = document.getElementById('tutorial-dragon-tiles');
    if (dc) { for (const d of [{ n: '中', c: 'zhong' }, { n: '发', c: 'fa' }, { n: '白', c: 'bai' }]) { const t = document.createElement('div'); t.className = `tile small jian ${d.c}`; t.innerHTML = `<span class="tile-value">${d.n}</span>`; dc.appendChild(t); } }
  }

  renderProgress() {
    this.progress.innerHTML = '';
    for (let i = 0; i < this.steps.length; i++) {
      const d = document.createElement('div');
      d.className = 'progress-dot' + (i === this.currentStep ? ' active' : i < this.currentStep ? ' completed' : '');
      this.progress.appendChild(d);
    }
  }

  next() { if (this.currentStep < this.steps.length - 1) { this.currentStep++; this.renderStep(); this.renderProgress(); } else this.complete(); }
  skip() { this.complete(); }
  complete() { this.overlay.style.display = 'none'; }
}

// ==================== main.js ====================
class App {
  constructor() {
    this.engine = new GameEngine();
    this.ai = new AIStrategy();
    this.tutorial = new Tutorial();
    this.lastDrawnTileId = null;
    this.isPlayerTurn = false;
    this.init();
  }

  init() {
    this.engine.onStateChange = (e) => this.handleStateChange(e);
    this.engine.onPlayerAction = (e) => this.handleClaimOptions(e);
    this.engine.onGameEnd = (e) => this.handleGameEnd(e);

    // 手牌点击（事件委托）
    document.getElementById('tiles-bottom').addEventListener('click', (e) => {
      if (!this.isPlayerTurn) return;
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

    // 菜单按钮
    document.getElementById('btn-new-game').addEventListener('click', () => this.startNewGame());
    document.getElementById('btn-tutorial').addEventListener('click', () => this.tutorial.start());
    document.getElementById('btn-rules').addEventListener('click', () => document.getElementById('rules-overlay').style.display = 'flex');
    document.getElementById('btn-close-rules').addEventListener('click', () => document.getElementById('rules-overlay').style.display = 'none');
    document.getElementById('btn-back-menu').addEventListener('click', () => { document.getElementById('result-screen').classList.remove('active'); this.showScreen('menu'); });
    document.getElementById('btn-play-again').addEventListener('click', () => { document.getElementById('result-screen').classList.remove('active'); this.startNewGame(); });

    renderRulesExamples();
    this.showScreen('menu');
  }

  showScreen(s) {
    document.querySelectorAll('.screen').forEach(el => el.classList.remove('active'));
    document.getElementById(`${s}-screen`).classList.add('active');
  }

  startNewGame() {
    this.showScreen('game');
    this.lastDrawnTileId = null;
    this.selectedTileId = null;
    this.isPlayerTurn = false;
    hideActionButtons();
    hideMessage();
    this.engine.initGame();
    this.render();
  }

  backToMenu() {
    this.isPlayerTurn = false;
    hideActionButtons();
    hideMessage();
    document.getElementById('result-screen').classList.remove('active');
    this.showScreen('menu');
  }

  restartGame() {
    this.startNewGame();
  }

  render() {
    const state = this.engine.getState();
    renderTable(state, { selectedTileId: this.selectedTileId, lastDrawnTileId: this.lastDrawnTileId, winTiles: state.gameResult ? state.gameResult.tiles : null });
  }

  async handleStateChange(event) {
    switch (event.type) {
      case 'draw':
        this.lastDrawnTileId = event.tile.id;
        this.render();
        if (event.player === 0) {
          this.isPlayerTurn = true;
          const actions = this.engine.getAvailableActions(0);
          renderActionButtons(actions);
        } else {
          await delay(this.ai.getThinkDelay());
          this.handleAITurn(event.player);
        }
        break;
      case 'discard':
        this.render();
        break;
      case 'chi': case 'peng': case 'gang':
        showMessage(event.type === 'chi' ? '吃！' : event.type === 'peng' ? '碰！' : '杠！');
        this.render();
        break;
      case 'next_turn':
        hideMessage();
        this.render();
        break;
    }
  }

  async handleAITurn(pi) {
    const player = this.engine.players[pi];
    const dec = this.ai.decideTurn(player.tiles, player.melds);
    switch (dec.action) {
      case 'hu': this.engine.executeHu(pi); break;
      case 'angang': this.engine.executeGang(pi, 'an'); break;
      case 'jiagang': this.engine.executeGang(pi, 'jia'); break;
      case 'discard': this.engine.discardTile(pi, player.tiles[dec.tileIndex].id); break;
    }
  }

  async handleClaimOptions(event) {
    const { pendingActions, tile, fromPlayer } = event;
    for (const pa of pendingActions) {
      if (pa.player === 0) {
        this.isPlayerTurn = true;
        renderActionButtons(this.engine.getAvailableActions(0));
        return;
      }
    }
    await delay(600);
    for (const pa of pendingActions) {
      if (pa.player !== 0) {
        const player = this.engine.players[pa.player];
        const cc = pa.actions.find(a => a.type === 'chi')?.combinations || [];
        const dec = this.ai.decideResponse(player.tiles, tile, player.melds);
        switch (dec.action) {
          case 'hu': showMessage(`${player.name} 胡了！`); await delay(800); this.engine.executeHu(pa.player); return;
          case 'gang': showMessage(`${player.name} 杠！`); await delay(600); this.engine.executeGang(pa.player, 'ming'); return;
          case 'peng': showMessage(`${player.name} 碰！`); await delay(600); this.engine.executePeng(pa.player); return;
          case 'chi': showMessage(`${player.name} 吃！`); await delay(600); this.engine.executeChi(pa.player, dec.tiles); return;
        }
      }
    }
    this.engine.nextTurn();
  }

  handleTileClick(tileId) {
    if (this.engine.currentTurn !== 0) return;
    if (this.engine.phase !== PHASES.DISCARD) return;

    if (this.selectedTileId === tileId) {
      this.engine.discardTile(0, tileId);
      this.selectedTileId = null;
      this.isPlayerTurn = false;
      hideActionButtons();
      this.render();
    } else {
      this.selectedTileId = tileId;
      this.render();
    }
  }

  handleAction(action) {
    if (!this.isPlayerTurn) return;
    switch (action) {
      case 'chi': this.handleChi(); break;
      case 'peng': this.engine.executePeng(0); this.isPlayerTurn = false; hideActionButtons(); this.render(); break;
      case 'gang': this.handleGang(); break;
      case 'hu': this.engine.executeHu(0); this.isPlayerTurn = false; hideActionButtons(); break;
      case 'guo': this.engine.executeGuo(0); this.isPlayerTurn = false; hideActionButtons(); this.render(); break;
    }
  }

  handleChi() {
    const pending = this.engine.pendingActions.find(a => a.player === 0 && a.actions.some(act => act.type === 'chi'));
    if (!pending) return;
    const chiAction = pending.actions.find(a => a.type === 'chi');
    if (!chiAction?.combinations) return;
    if (chiAction.combinations.length === 1) {
      this.engine.executeChi(0, chiAction.combinations[0]);
      this.isPlayerTurn = false; hideActionButtons(); this.render();
    } else {
      this.isPlayerTurn = false;
      renderChiSelect(chiAction.combinations, (sel) => {
        this.isPlayerTurn = true;
        if (sel) { this.engine.executeChi(0, sel); hideActionButtons(); this.render(); }
      });
    }
  }

  handleGang() {
    const state = this.engine.getState();
    if (state.phase === PHASES.DISCARD && state.currentTurn === 0) {
      const ag = canAnGang(state.players[0].tiles);
      if (ag.length > 0) this.engine.executeGang(0, 'an');
      else this.engine.executeGang(0, 'jia');
    } else {
      this.engine.executeGang(0, 'ming');
    }
    this.isPlayerTurn = false; hideActionButtons(); this.render();
  }

  handleGameEnd(event) {
    this.isPlayerTurn = false;
    hideActionButtons();
    if (event.reason === 'win' && event.result) {
      const isW = event.result.winner === 0;
      if (isW) animateWin();
      showMessage(isW ? '你赢了！' : `${this.engine.players[event.result.winner].name} 胡牌了`, 0);
    } else {
      showMessage('流局！', 0);
    }
    setTimeout(() => { hideMessage(); renderResult(event.result); }, 2000);
  }
}

// 启动（带错误处理和调试）
window.addEventListener('DOMContentLoaded', () => {
  const statusEl = document.getElementById('debug-status');
  try {
    console.log('[麻将] 页面加载完成，初始化中...');
    window.app = new App();
    console.log('[麻将] 初始化成功！');
    if (statusEl) statusEl.textContent = 'JS加载成功 ✓ 点击"开始游戏"试试';
    if (statusEl) statusEl.style.color = '#4caf50';
  } catch (e) {
    console.error('[麻将] 初始化失败:', e);
    if (statusEl) statusEl.textContent = '初始化失败: ' + e.message;
    if (statusEl) statusEl.style.color = '#f44336';
  }
});
